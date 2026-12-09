import json
import uuid
from datetime import date, datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_role
from app.database.session import get_db
from app.models.booking import Booking, Payment
from app.models.provider import ProviderAvailability, ProviderProfile, ProviderService
from app.models.user import User
from app.schemas.booking import (
    BookingCancelRequest,
    BookingCreate,
    BookingOut,
    BookingRejectRequest,
    StatusHistoryItem,
)
from app.services.notifications import create_notification

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])

VALID_TRANSITIONS = {
    "Pending": {"Accepted", "Rejected", "Cancelled"},
    "Accepted": {"In Progress", "Cancelled"},
    "In Progress": {"Completed"},
    "Rejected": set(),
    "Completed": set(),
    "Cancelled": set(),
}


def _append_history(booking: Booking, new_status: str, changed_by: str, note: Optional[str] = None):
    try:
        history = json.loads(booking.status_history_json or "[]")
    except json.JSONDecodeError:
        history = []
    history.append(
        {
            "status": new_status,
            "changed_by": changed_by,
            "note": note,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )
    booking.status_history_json = json.dumps(history)


def serialize_booking(b: Booking, include_customer_phone: bool = True) -> BookingOut:
    try:
        raw_hist = json.loads(b.status_history_json or "[]")
        history = [StatusHistoryItem(**item) for item in raw_hist]
    except Exception:
        history = []

    show_customer_phone = include_customer_phone and b.status in ("Accepted", "In Progress", "Completed")
    return BookingOut(
        id=b.id,
        booking_code=b.booking_code,
        customer_id=b.customer_id,
        customer_name=b.customer.full_name if b.customer else "Customer",
        customer_phone=b.customer.phone if (b.customer and show_customer_phone) else None,
        provider_id=b.provider_id,
        provider_name=b.provider.user.full_name if (b.provider and b.provider.user) else "Provider",
        provider_business_name=b.provider.business_name if b.provider else "Provider",
        provider_phone=b.provider.user.phone if (b.provider and b.provider.user) else None,
        provider_service_id=b.provider_service_id,
        service_title=b.provider_service.title if b.provider_service else "Service",
        category_id=b.category_id,
        category_name=b.category.name if b.category else "General",
        scheduled_date=b.scheduled_date,
        scheduled_time=b.scheduled_time,
        service_address=b.service_address,
        service_city=b.service_city,
        problem_description=b.problem_description,
        quoted_amount=float(b.quoted_amount),
        status=b.status,
        rejection_reason=b.rejection_reason,
        cancellation_reason=b.cancellation_reason,
        cancelled_by_role=b.cancelled_by_role,
        status_history=history,
        payment_status=b.payment.payment_status if b.payment else None,
        payment_method=b.payment.payment_method if b.payment else None,
        payment_id=b.payment.id if b.payment else None,
        transaction_ref=b.payment.transaction_ref if b.payment else None,
        has_review=b.review is not None,
        created_at=b.created_at,
        updated_at=b.updated_at,
    )


def _get_booking_with_access(db: Session, booking_id: int, user: User) -> Booking:
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if user.role == "admin":
        return booking
    if user.role == "customer" and booking.customer_id == user.id:
        return booking
    if user.role == "provider" and user.provider_profile and booking.provider_id == user.provider_profile.id:
        return booking
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this booking.",
    )


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ProviderProfile)
        .join(User, ProviderProfile.user_id == User.id)
        .filter(
            ProviderProfile.id == payload.provider_id,
            ProviderProfile.verification_status == "approved",
            User.is_active.is_(True),
        )
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Approved service provider not found.",
        )
    if not provider.is_available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This provider is currently marked unavailable for new bookings.",
        )

    service = (
        db.query(ProviderService)
        .filter(
            ProviderService.id == payload.provider_service_id,
            ProviderService.provider_id == provider.id,
            ProviderService.is_active.is_(True),
        )
        .first()
    )
    if not service:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected service is not offered by this provider.",
        )

    today = date.today()
    if payload.scheduled_date < today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking date cannot be in the past.",
        )
    if payload.scheduled_date == today and payload.scheduled_time <= datetime.now().time():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking time for today must be in the future.",
        )

    weekday = payload.scheduled_date.weekday()
    avail = (
        db.query(ProviderAvailability)
        .filter(
            ProviderAvailability.provider_id == provider.id,
            ProviderAvailability.day_of_week == weekday,
            ProviderAvailability.is_available.is_(True),
        )
        .first()
    )
    if not avail:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provider does not work on the selected day.",
        )
    if not (avail.start_time <= payload.scheduled_time < avail.end_time):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Selected time is outside provider working hours ({avail.start_time.strftime('%H:%M')} - {avail.end_time.strftime('%H:%M')}).",
        )

    conflict = (
        db.query(Booking)
        .filter(
            Booking.provider_id == provider.id,
            Booking.scheduled_date == payload.scheduled_date,
            Booking.scheduled_time == payload.scheduled_time,
            Booking.status.in_(["Pending", "Accepted", "In Progress"]),
        )
        .first()
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot is already booked. Please choose another slot.",
        )

    booking_code = f"FN-{payload.scheduled_date.strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    booking = Booking(
        booking_code=booking_code,
        customer_id=current_user.id,
        provider_id=provider.id,
        provider_service_id=service.id,
        category_id=service.category_id,
        scheduled_date=payload.scheduled_date,
        scheduled_time=payload.scheduled_time,
        service_address=payload.service_address.strip(),
        service_city=payload.service_city,
        service_lat=payload.service_lat,
        service_lng=payload.service_lng,
        problem_description=payload.problem_description.strip(),
        quoted_amount=service.price,
        status="Pending",
        status_history_json="[]",
    )
    _append_history(booking, "Pending", "customer", "Booking request created")
    db.add(booking)
    db.flush()

    tx_ref = f"TXN-{uuid.uuid4().hex[:10].upper()}"
    payment = Payment(
        booking_id=booking.id,
        customer_id=current_user.id,
        provider_id=provider.id,
        amount=service.price,
        payment_method=payload.payment_method,
        payment_status="pending",
        transaction_ref=tx_ref,
        is_simulated=(payload.payment_method != "razorpay_test"),
    )
    db.add(payment)

    create_notification(
        db,
        user_id=provider.user_id,
        title="New Booking Request",
        message=f"{current_user.full_name} requested '{service.title}' for {payload.scheduled_date} at {payload.scheduled_time.strftime('%H:%M')} ({booking_code}).",
        notif_type="booking_new",
        related_booking_id=booking.id,
    )

    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=False)


@router.get("")
def list_bookings(
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Booking)
    if current_user.role == "customer":
        query = query.filter(Booking.customer_id == current_user.id)
    elif current_user.role == "provider":
        if not current_user.provider_profile:
            return {"items": [], "total": 0, "page": page, "page_size": page_size, "total_pages": 1}
        query = query.filter(Booking.provider_id == current_user.provider_profile.id)

    if status_filter:
        query = query.filter(Booking.status == status_filter)

    rows = query.order_by(Booking.created_at.desc()).all()
    if search:
        sl = search.strip().lower()
        rows = [
            b
            for b in rows
            if sl in b.booking_code.lower()
            or (b.customer and sl in b.customer.full_name.lower())
            or (b.provider and sl in b.provider.business_name.lower())
            or (b.provider_service and sl in b.provider_service.title.lower())
        ]

    total = len(rows)
    start = (page - 1) * page_size
    include_phone = current_user.role in ("provider", "admin")
    items = [serialize_booking(b, include_customer_phone=include_phone) for b in rows[start : start + page_size]]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    return serialize_booking(booking, include_customer_phone=(current_user.role in ("provider", "admin")))


@router.post("/{booking_id}/accept", response_model=BookingOut)
def accept_booking(
    booking_id: int,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    if "Accepted" not in VALID_TRANSITIONS.get(booking.status, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot accept a booking currently in '{booking.status}' state.",
        )

    booking.status = "Accepted"
    _append_history(booking, "Accepted", "provider", "Provider accepted the request")
    create_notification(
        db,
        user_id=booking.customer_id,
        title="Booking Accepted",
        message=f"{booking.provider.business_name} accepted your booking {booking.booking_code}.",
        notif_type="booking_accepted",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=True)


@router.post("/{booking_id}/reject", response_model=BookingOut)
def reject_booking(
    booking_id: int,
    payload: BookingRejectRequest,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    if "Rejected" not in VALID_TRANSITIONS.get(booking.status, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject a booking currently in '{booking.status}' state.",
        )

    booking.status = "Rejected"
    booking.rejection_reason = payload.reason.strip()
    _append_history(booking, "Rejected", "provider", payload.reason.strip())
    if booking.payment and booking.payment.payment_status == "pending":
        booking.payment.payment_status = "failed"

    create_notification(
        db,
        user_id=booking.customer_id,
        title="Booking Rejected",
        message=f"Your booking {booking.booking_code} was declined. Reason: {booking.rejection_reason}",
        notif_type="booking_rejected",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=False)


@router.post("/{booking_id}/start", response_model=BookingOut)
def start_booking(
    booking_id: int,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    if "In Progress" not in VALID_TRANSITIONS.get(booking.status, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot start service from '{booking.status}' state. Must be Accepted first.",
        )

    booking.status = "In Progress"
    _append_history(booking, "In Progress", "provider", "Provider started the service")
    create_notification(
        db,
        user_id=booking.customer_id,
        title="Service In Progress",
        message=f"Provider has started working on booking {booking.booking_code}.",
        notif_type="booking_in_progress",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=True)


@router.post("/{booking_id}/complete", response_model=BookingOut)
def complete_booking(
    booking_id: int,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    if "Completed" not in VALID_TRANSITIONS.get(booking.status, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot complete booking from '{booking.status}' state. Must be In Progress.",
        )

    booking.status = "Completed"
    _append_history(booking, "Completed", "provider", "Service marked completed")
    booking.provider.total_completed_jobs += 1

    create_notification(
        db,
        user_id=booking.customer_id,
        title="Service Completed",
        message=f"Booking {booking.booking_code} is completed. Complete payment if pending and share your review!",
        notif_type="booking_completed",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=True)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    payload: BookingCancelRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    booking = _get_booking_with_access(db, booking_id, current_user)
    if "Cancelled" not in VALID_TRANSITIONS.get(booking.status, set()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Bookings in '{booking.status}' status cannot be cancelled.",
        )
    if current_user.role == "provider" and booking.status != "Accepted":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Providers should reject Pending bookings instead of cancelling.",
        )

    booking.status = "Cancelled"
    booking.cancellation_reason = payload.reason.strip()
    booking.cancelled_by_role = current_user.role
    _append_history(booking, "Cancelled", current_user.role, payload.reason.strip())

    if booking.payment and booking.payment.payment_status == "paid":
        booking.payment.payment_status = "refunded"
    elif booking.payment and booking.payment.payment_status == "pending":
        booking.payment.payment_status = "failed"

    target_user_id = (
        booking.provider.user_id if current_user.role == "customer" else booking.customer_id
    )
    create_notification(
        db,
        user_id=target_user_id,
        title="Booking Cancelled",
        message=f"Booking {booking.booking_code} was cancelled by {current_user.role}. Reason: {booking.cancellation_reason}",
        notif_type="booking_cancelled",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(booking)
    return serialize_booking(booking, include_customer_phone=(current_user.role in ("provider", "admin")))
