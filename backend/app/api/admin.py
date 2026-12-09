from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.api.payments import _serialize_payment
from app.api.reviews import recalculate_provider_rating, serialize_review
from app.database.session import get_db
from app.models.booking import Booking, Payment, Review
from app.models.provider import ProviderDocument, ProviderProfile, ServiceCategory
from app.models.user import User
from app.schemas.admin import (
    AdminDashboardStats,
    AdminDocumentDecision,
    AdminProviderVerificationDecision,
    RecentActivityItem,
)
from app.schemas.booking import ReviewModerationUpdate
from app.schemas.user import AccountStatusUpdate
from app.services.notifications import create_notification

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard", response_model=AdminDashboardStats)
def get_admin_dashboard(
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    total_customers = db.query(User).filter(User.role == "customer").count()
    total_providers = db.query(ProviderProfile).count()
    pending_approvals = (
        db.query(ProviderProfile).filter(ProviderProfile.verification_status == "pending").count()
    )
    approved_providers = (
        db.query(ProviderProfile).filter(ProviderProfile.verification_status == "approved").count()
    )

    bookings = db.query(Booking).all()
    total_bookings = len(bookings)
    completed_bookings = sum(1 for b in bookings if b.status == "Completed")
    cancelled_bookings = sum(1 for b in bookings if b.status == "Cancelled")
    active_bookings = sum(1 for b in bookings if b.status in ("Pending", "Accepted", "In Progress"))

    paid_payments = db.query(Payment).filter(Payment.payment_status == "paid").all()
    total_revenue = round(sum(float(p.amount) for p in paid_payments), 2)
    total_reviews = db.query(Review).count()

    activities = []
    for b in db.query(Booking).order_by(Booking.created_at.desc()).limit(5).all():
        activities.append(
            RecentActivityItem(
                type="booking",
                title=f"Booking {b.booking_code} ({b.status})",
                description=f"{b.customer.full_name if b.customer else 'Customer'} booked {b.provider.business_name if b.provider else 'Provider'}",
                timestamp=b.created_at,
            )
        )
    for p in db.query(ProviderProfile).order_by(ProviderProfile.created_at.desc()).limit(4).all():
        activities.append(
            RecentActivityItem(
                type="provider",
                title=f"Provider: {p.business_name}",
                description=f"Verification status: {p.verification_status}",
                timestamp=p.created_at,
            )
        )
    activities.sort(key=lambda x: x.timestamp, reverse=True)

    return AdminDashboardStats(
        total_customers=total_customers,
        total_providers=total_providers,
        pending_provider_approvals=pending_approvals,
        approved_providers=approved_providers,
        total_bookings=total_bookings,
        completed_bookings=completed_bookings,
        cancelled_bookings=cancelled_bookings,
        active_bookings=active_bookings,
        total_revenue=total_revenue,
        total_reviews=total_reviews,
        recent_activities=activities[:8],
    )


@router.get("/reports")
def get_admin_reports(
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    bookings = db.query(Booking).all()
    status_counts = {}
    category_counts = {}
    monthly_map = {}

    for b in bookings:
        status_counts[b.status] = status_counts.get(b.status, 0) + 1
        cat_name = b.category.name if b.category else "Other"
        category_counts[cat_name] = category_counts.get(cat_name, 0) + 1

        month_key = b.created_at.strftime("%Y-%m")
        if month_key not in monthly_map:
            monthly_map[month_key] = {"month": month_key, "bookings": 0, "revenue": 0.0}
        monthly_map[month_key]["bookings"] += 1
        if b.payment and b.payment.payment_status == "paid":
            monthly_map[month_key]["revenue"] = round(
                monthly_map[month_key]["revenue"] + float(b.payment.amount), 2
            )

    top_providers = (
        db.query(ProviderProfile)
        .filter(ProviderProfile.verification_status == "approved")
        .order_by(ProviderProfile.avg_rating.desc(), ProviderProfile.total_completed_jobs.desc())
        .limit(5)
        .all()
    )

    return {
        "bookings_by_status": [{"status": k, "count": v} for k, v in status_counts.items()],
        "bookings_by_category": [{"category": k, "count": v} for k, v in category_counts.items()],
        "monthly_trends": [monthly_map[k] for k in sorted(monthly_map.keys())],
        "top_providers": [
            {
                "id": p.id,
                "business_name": p.business_name,
                "city": p.base_city,
                "avg_rating": round(p.avg_rating, 2),
                "total_reviews": p.total_reviews,
                "completed_jobs": p.total_completed_jobs,
            }
            for p in top_providers
        ],
    }


@router.get("/customers")
def list_customers(
    q: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(User).filter(User.role == "customer")
    if is_active is not None:
        query = query.filter(User.is_active.is_(is_active))
    rows = query.order_by(User.created_at.desc()).all()
    if q:
        ql = q.strip().lower()
        rows = [
            u
            for u in rows
            if ql in u.full_name.lower()
            or ql in u.email.lower()
            or (u.phone and ql in u.phone.lower())
        ]
    total = len(rows)
    start = (page - 1) * page_size
    items = []
    for u in rows[start : start + page_size]:
        booking_count = db.query(Booking).filter(Booking.customer_id == u.id).count()
        items.append(
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "phone": u.phone,
                "role": u.role,
                "is_active": u.is_active,
                "city": u.customer_profile.city if u.customer_profile else None,
                "address_line": u.customer_profile.address_line if u.customer_profile else None,
                "total_bookings": booking_count,
                "created_at": u.created_at,
            }
        )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.patch("/users/{user_id}/status")
def update_user_account_status(
    user_id: int,
    payload: AccountStatusUpdate,
    admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own account.",
        )
    user.is_active = payload.is_active
    db.commit()
    return {"id": user.id, "is_active": user.is_active, "message": "Account status updated."}


@router.get("/providers")
def list_admin_providers(
    verification_status: Optional[str] = None,
    q: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(ProviderProfile).join(User, ProviderProfile.user_id == User.id)
    if verification_status:
        query = query.filter(ProviderProfile.verification_status == verification_status)
    rows = query.order_by(ProviderProfile.created_at.desc()).all()
    if q:
        ql = q.strip().lower()
        rows = [
            p
            for p in rows
            if ql in p.business_name.lower()
            or ql in p.user.full_name.lower()
            or ql in p.user.email.lower()
            or (p.base_city and ql in p.base_city.lower())
        ]
    total = len(rows)
    start = (page - 1) * page_size
    items = [
        {
            "id": p.id,
            "user_id": p.user_id,
            "full_name": p.user.full_name,
            "email": p.user.email,
            "phone": p.user.phone,
            "is_active": p.user.is_active,
            "business_name": p.business_name,
            "experience_years": p.experience_years,
            "base_city": p.base_city,
            "coverage_radius_km": p.coverage_radius_km,
            "verification_status": p.verification_status,
            "rejection_reason": p.rejection_reason,
            "avg_rating": round(p.avg_rating, 2),
            "total_reviews": p.total_reviews,
            "total_completed_jobs": p.total_completed_jobs,
            "services_count": len(p.services),
            "documents": [
                {
                    "id": d.id,
                    "document_type": d.document_type,
                    "document_name": d.document_name,
                    "file_url": d.file_url,
                    "status": d.status,
                    "admin_notes": d.admin_notes,
                    "created_at": d.created_at,
                }
                for d in p.documents
            ],
            "created_at": p.created_at,
        }
        for p in rows[start : start + page_size]
    ]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.post("/providers/{provider_id}/verify")
def verify_provider(
    provider_id: int,
    payload: AdminProviderVerificationDecision,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    provider = db.query(ProviderProfile).filter(ProviderProfile.id == provider_id).first()
    if not provider:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Provider not found.")

    if payload.status == "rejected" and not payload.rejection_reason:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a rejection reason when rejecting a provider.",
        )

    provider.verification_status = payload.status
    provider.rejection_reason = payload.rejection_reason if payload.status == "rejected" else None

    if payload.status == "approved":
        for d in provider.documents:
            if d.status == "pending":
                d.status = "approved"
        msg = f"Congratulations! Your provider profile '{provider.business_name}' has been approved and is now live in customer search."
    elif payload.status == "rejected":
        msg = f"Your provider verification was rejected. Reason: {payload.rejection_reason}"
    else:
        msg = f"Your provider verification status was updated to {payload.status}."

    create_notification(
        db,
        user_id=provider.user_id,
        title=f"Provider Verification: {payload.status.title()}",
        message=msg,
        notif_type="verification_result",
    )
    db.commit()
    return {
        "id": provider.id,
        "verification_status": provider.verification_status,
        "rejection_reason": provider.rejection_reason,
        "message": f"Provider {payload.status}.",
    }


@router.post("/documents/{doc_id}/verify")
def verify_document(
    doc_id: int,
    payload: AdminDocumentDecision,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    doc = db.query(ProviderDocument).filter(ProviderDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    doc.status = payload.status
    doc.admin_notes = payload.admin_notes
    db.commit()
    return {"id": doc.id, "status": doc.status, "admin_notes": doc.admin_notes}


@router.get("/payments")
def admin_list_payments(
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Payment)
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


@router.get("/reviews")
def admin_list_reviews(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(Review).order_by(Review.created_at.desc()).all()
    total = len(rows)
    start = (page - 1) * page_size
    return {
        "items": [serialize_review(r) for r in rows[start : start + page_size]],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.patch("/reviews/{review_id}")
def moderate_review(
    review_id: int,
    payload: ReviewModerationUpdate,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")
    review.is_visible = payload.is_visible
    review.moderation_note = payload.moderation_note
    db.flush()
    recalculate_provider_rating(db, review.provider_id)
    db.commit()
    return serialize_review(review)


@router.delete("/reviews/{review_id}")
def delete_review(
    review_id: int,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")
    provider_id = review.provider_id
    db.delete(review)
    db.flush()
    recalculate_provider_rating(db, provider_id)
    db.commit()
    return {"message": "Review deleted permanently."}
