import uuid
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.core.config import get_settings
from app.database.session import get_db
from app.models.booking import Booking, Payment
from app.models.user import User
from app.schemas.booking import PaymentConfirmRequest, PaymentOut
from app.services.notifications import create_notification

router = APIRouter(prefix="/api/payments", tags=["Payments"])


def _serialize_payment(p: Payment) -> PaymentOut:
    return PaymentOut(
        id=p.id,
        booking_id=p.booking_id,
        booking_code=p.booking.booking_code if p.booking else None,
        customer_id=p.customer_id,
        customer_name=p.customer.full_name if p.customer else None,
        provider_id=p.provider_id,
        provider_business_name=p.provider.business_name if p.provider else None,
        service_title=p.booking.provider_service.title
        if (p.booking and p.booking.provider_service)
        else None,
        amount=float(p.amount),
        payment_method=p.payment_method,
        payment_status=p.payment_status,
        transaction_ref=p.transaction_ref,
        gateway_order_id=p.gateway_order_id,
        gateway_payment_id=p.gateway_payment_id,
        is_simulated=p.is_simulated,
        paid_at=p.paid_at,
        created_at=p.created_at,
    )


@router.get("/config")
def get_payment_config():
    settings = get_settings()
    razorpay_ready = bool(
        settings.RAZORPAY_ENABLED and settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET
    )
    return {
        "razorpay_enabled": razorpay_ready,
        "razorpay_key_id": settings.RAZORPAY_KEY_ID if razorpay_ready else None,
        "demo_mode": not razorpay_ready,
        "notice": (
            "Razorpay Test Mode active."
            if razorpay_ready
            else "Demo Payment Simulation active (no real money is charged)."
        ),
    }


@router.get("")
def list_payments(
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Payment)
    if current_user.role == "customer":
        query = query.filter(Payment.customer_id == current_user.id)
    elif current_user.role == "provider":
        if not current_user.provider_profile:
            return {"items": [], "total": 0, "page": page, "page_size": page_size, "total_pages": 1}
        query = query.filter(Payment.provider_id == current_user.provider_profile.id)

    if status_filter:
        query = query.filter(Payment.payment_status == status_filter)

    rows = query.order_by(Payment.created_at.desc()).all()
    total = len(rows)
    start = (page - 1) * page_size
    return {
        "items": [_serialize_payment(p) for p in rows[start : start + page_size]],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.post("/{booking_id}/create-order")
def create_payment_order(
    booking_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if booking.status in ("Rejected", "Cancelled"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create payment order for cancelled or rejected booking.",
        )

    payment = booking.payment
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment record missing.")
    if payment.payment_status == "paid":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking is already paid.")

    settings = get_settings()
    if settings.RAZORPAY_ENABLED and settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
        try:
            import razorpay

            client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
            order = client.order.create(
                {
                    "amount": int(float(payment.amount) * 100),
                    "currency": "INR",
                    "receipt": booking.booking_code,
                    "payment_capture": 1,
                }
            )
            payment.gateway_order_id = order["id"]
            payment.payment_method = "razorpay_test"
            payment.is_simulated = False
            db.commit()
            return {
                "mode": "razorpay_test",
                "order_id": order["id"],
                "amount_paise": order["amount"],
                "currency": order["currency"],
                "key_id": settings.RAZORPAY_KEY_ID,
            }
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Razorpay test order error: {exc}",
            )

    demo_order_id = f"DEMO-ORD-{uuid.uuid4().hex[:10].upper()}"
    payment.gateway_order_id = demo_order_id
    payment.is_simulated = True
    db.commit()
    return {
        "mode": "demo_simulation",
        "order_id": demo_order_id,
        "amount": float(payment.amount),
        "currency": "INR",
        "notice": "Simulated Demo Payment Order (no real transaction).",
    }


@router.post("/{booking_id}/confirm", response_model=PaymentOut)
def confirm_payment(
    booking_id: int,
    payload: PaymentConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking or not booking.payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking payment not found.")

    payment = booking.payment
    is_customer = current_user.role == "customer" and booking.customer_id == current_user.id
    is_provider = (
        current_user.role == "provider"
        and current_user.provider_profile
        and booking.provider_id == current_user.provider_profile.id
    )
    if not (is_customer or is_provider or current_user.role == "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    if booking.status in ("Rejected", "Cancelled"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot process payment for cancelled or rejected booking.",
        )

    if payment.payment_status == "paid":
        return _serialize_payment(payment)

    method = payload.payment_method or payment.payment_method
    if is_provider and method != "cash":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Providers can only confirm cash payment collection.",
        )

    if payload.simulate_failure:
        payment.payment_status = "failed"
        payment.payment_method = method
        db.commit()
        db.refresh(payment)
        return _serialize_payment(payment)

    payment.payment_method = method
    payment.payment_status = "paid"
    payment.is_simulated = method != "razorpay_test"
    payment.gateway_order_id = payload.gateway_order_id or payment.gateway_order_id or f"DEMO-ORD-{uuid.uuid4().hex[:8].upper()}"
    payment.gateway_payment_id = payload.gateway_payment_id or (
        f"CASH-{uuid.uuid4().hex[:8].upper()}"
        if method == "cash"
        else f"DEMO-PAY-{uuid.uuid4().hex[:8].upper()}"
    )
    payment.paid_at = datetime.now(timezone.utc).replace(tzinfo=None)

    create_notification(
        db,
        user_id=booking.provider.user_id,
        title="Payment Recorded",
        message=f"Payment of INR {float(payment.amount):.2f} ({method}) recorded for booking {booking.booking_code}.",
        notif_type="payment_received",
        related_booking_id=booking.id,
        send_email=False,
    )
    db.commit()
    db.refresh(payment)
    return _serialize_payment(payment)
