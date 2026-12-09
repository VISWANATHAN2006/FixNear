from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional, require_role
from app.database.session import get_db
from app.models.booking import Booking, Review
from app.models.provider import ProviderProfile
from app.models.user import User
from app.schemas.booking import ReviewCreate, ReviewOut
from app.services.notifications import create_notification

router = APIRouter(prefix="/api/reviews", tags=["Reviews"])


def recalculate_provider_rating(db: Session, provider_id: int) -> None:
    provider = db.query(ProviderProfile).filter(ProviderProfile.id == provider_id).first()
    if not provider:
        return
    visible = (
        db.query(Review)
        .filter(Review.provider_id == provider_id, Review.is_visible.is_(True))
        .all()
    )
    provider.total_reviews = len(visible)
    provider.avg_rating = (
        round(sum(r.rating for r in visible) / len(visible), 2) if visible else 0.0
    )


def serialize_review(r: Review) -> ReviewOut:
    return ReviewOut(
        id=r.id,
        booking_id=r.booking_id,
        booking_code=r.booking.booking_code if r.booking else None,
        customer_id=r.customer_id,
        customer_name=r.customer.full_name if r.customer else "Customer",
        provider_id=r.provider_id,
        provider_business_name=r.provider.business_name if r.provider else None,
        service_title=r.booking.provider_service.title
        if (r.booking and r.booking.provider_service)
        else None,
        rating=r.rating,
        comment=r.comment,
        is_visible=r.is_visible,
        moderation_note=r.moderation_note,
        created_at=r.created_at,
    )


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def submit_review(
    payload: ReviewCreate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")
    if booking.status != "Completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You can only review a completed booking.",
        )
    if booking.review is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A review has already been submitted for this booking.",
        )

    review = Review(
        booking_id=booking.id,
        customer_id=current_user.id,
        provider_id=booking.provider_id,
        rating=payload.rating,
        comment=payload.comment.strip() if payload.comment else None,
        is_visible=True,
    )
    db.add(review)
    db.flush()

    recalculate_provider_rating(db, booking.provider_id)
    create_notification(
        db,
        user_id=booking.provider.user_id,
        title="New Customer Review",
        message=f"{current_user.full_name} rated your service {payload.rating}/5 stars on {booking.booking_code}.",
        notif_type="new_review",
        related_booking_id=booking.id,
    )
    db.commit()
    db.refresh(review)
    return serialize_review(review)


@router.get("")
def list_reviews(
    provider_id: Optional[int] = None,
    mine: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    query = db.query(Review)
    if mine and current_user:
        if current_user.role == "provider" and current_user.provider_profile:
            query = query.filter(Review.provider_id == current_user.provider_profile.id)
        elif current_user.role == "customer":
            query = query.filter(Review.customer_id == current_user.id)
    elif provider_id is not None:
        query = query.filter(Review.provider_id == provider_id, Review.is_visible.is_(True))
    elif not current_user or current_user.role != "admin":
        query = query.filter(Review.is_visible.is_(True))

    rows = query.order_by(Review.created_at.desc()).all()
    total = len(rows)
    start = (page - 1) * page_size
    return {
        "items": [serialize_review(r) for r in rows[start : start + page_size]],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }
