from typing import List
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.database.session import get_db
from app.models.booking import Booking, SavedProvider
from app.models.provider import ProviderProfile
from app.models.user import CustomerProfile, User
from app.schemas.provider import ProviderPublicSummary, ProviderServiceOut
from app.schemas.user import CustomerProfileOut, CustomerProfileUpdate
from app.utils.files import save_upload_file

router = APIRouter(prefix="/api/customers", tags=["Customers"])


def _get_or_create_customer_profile(db: Session, user: User) -> CustomerProfile:
    if user.customer_profile:
        return user.customer_profile
    profile = CustomerProfile(user_id=user.id)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.get("/profile", response_model=CustomerProfileOut)
def get_customer_profile(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    profile = _get_or_create_customer_profile(db, current_user)
    return CustomerProfileOut(
        id=profile.id,
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone=current_user.phone,
        avatar_url=profile.avatar_url,
        address_line=profile.address_line,
        city=profile.city,
        state=profile.state,
        postal_code=profile.postal_code,
        latitude=profile.latitude,
        longitude=profile.longitude,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.put("/profile", response_model=CustomerProfileOut)
def update_customer_profile(
    payload: CustomerProfileUpdate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    profile = _get_or_create_customer_profile(db, current_user)
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone
    for field in ("address_line", "city", "state", "postal_code", "latitude", "longitude"):
        val = getattr(payload, field)
        if val is not None:
            setattr(profile, field, val)

    db.commit()
    db.refresh(profile)
    db.refresh(current_user)
    return CustomerProfileOut(
        id=profile.id,
        user_id=current_user.id,
        full_name=current_user.full_name,
        email=current_user.email,
        phone=current_user.phone,
        avatar_url=profile.avatar_url,
        address_line=profile.address_line,
        city=profile.city,
        state=profile.state,
        postal_code=profile.postal_code,
        latitude=profile.latitude,
        longitude=profile.longitude,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


@router.post("/profile/avatar")
async def upload_customer_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    profile = _get_or_create_customer_profile(db, current_user)
    url = await save_upload_file(file, subfolder="avatars", allow_pdf=False)
    profile.avatar_url = url
    db.commit()
    return {"avatar_url": url}


@router.get("/saved-providers", response_model=List[ProviderPublicSummary])
def list_saved_providers(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    saved_rows = (
        db.query(SavedProvider)
        .filter(SavedProvider.customer_id == current_user.id)
        .order_by(SavedProvider.created_at.desc())
        .all()
    )
    results: List[ProviderPublicSummary] = []
    for row in saved_rows:
        prov = row.provider
        if not prov or not prov.user or not prov.user.is_active:
            continue
        active_services = [s for s in prov.services if s.is_active]
        prices = [float(s.price) for s in active_services]
        cats = sorted({s.category.name for s in active_services if s.category})
        results.append(
            ProviderPublicSummary(
                id=prov.id,
                user_id=prov.user_id,
                full_name=prov.user.full_name,
                business_name=prov.business_name,
                bio=prov.bio,
                avatar_url=prov.avatar_url,
                experience_years=prov.experience_years,
                base_city=prov.base_city,
                base_state=prov.base_state,
                latitude=prov.latitude,
                longitude=prov.longitude,
                coverage_radius_km=prov.coverage_radius_km,
                verification_status=prov.verification_status,
                is_available=prov.is_available,
                avg_rating=round(prov.avg_rating, 2),
                total_reviews=prov.total_reviews,
                total_completed_jobs=prov.total_completed_jobs,
                min_price=min(prices) if prices else None,
                categories=cats,
                services=[
                    ProviderServiceOut(
                        id=s.id,
                        provider_id=s.provider_id,
                        category_id=s.category_id,
                        category_name=s.category.name if s.category else None,
                        title=s.title,
                        description=s.description,
                        price=float(s.price),
                        price_unit=s.price_unit,
                        duration_minutes=s.duration_minutes,
                        is_active=s.is_active,
                        created_at=s.created_at,
                    )
                    for s in active_services
                ],
                is_saved=True,
            )
        )
    return results


@router.post("/saved-providers/{provider_id}", status_code=status.HTTP_201_CREATED)
def save_provider(
    provider_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    prov = db.query(ProviderProfile).filter(ProviderProfile.id == provider_id).first()
    if not prov:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Provider not found.")
    existing = (
        db.query(SavedProvider)
        .filter(
            SavedProvider.customer_id == current_user.id,
            SavedProvider.provider_id == provider_id,
        )
        .first()
    )
    if existing:
        return {"message": "Provider already saved.", "is_saved": True}

    db.add(SavedProvider(customer_id=current_user.id, provider_id=provider_id))
    db.commit()
    return {"message": "Provider saved to favorites.", "is_saved": True}


@router.delete("/saved-providers/{provider_id}")
def unsave_provider(
    provider_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    row = (
        db.query(SavedProvider)
        .filter(
            SavedProvider.customer_id == current_user.id,
            SavedProvider.provider_id == provider_id,
        )
        .first()
    )
    if row:
        db.delete(row)
        db.commit()
    return {"message": "Provider removed from favorites.", "is_saved": False}


@router.get("/dashboard")
def customer_dashboard_stats(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    bookings = db.query(Booking).filter(Booking.customer_id == current_user.id).all()
    saved_count = (
        db.query(SavedProvider).filter(SavedProvider.customer_id == current_user.id).count()
    )
    total_spent = sum(
        float(b.quoted_amount)
        for b in bookings
        if b.payment and b.payment.payment_status == "paid"
    )
    return {
        "total_bookings": len(bookings),
        "active_bookings": sum(1 for b in bookings if b.status in ("Pending", "Accepted", "In Progress")),
        "completed_bookings": sum(1 for b in bookings if b.status == "Completed"),
        "cancelled_bookings": sum(1 for b in bookings if b.status in ("Cancelled", "Rejected")),
        "saved_providers_count": saved_count,
        "total_spent": round(total_spent, 2),
    }
