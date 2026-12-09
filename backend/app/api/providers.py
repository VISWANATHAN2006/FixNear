from datetime import date, datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional, require_role
from app.database.session import get_db
from app.models.booking import Booking, Payment, Review, SavedProvider
from app.models.provider import (
    ProviderAvailability,
    ProviderDocument,
    ProviderProfile,
    ProviderService,
    ServiceCategory,
)
from app.models.user import User
from app.schemas.provider import (
    AvailabilitySlotIn,
    AvailabilitySlotOut,
    ProviderDetailOut,
    ProviderDocumentOut,
    ProviderProfileUpdate,
    ProviderPublicSummary,
    ProviderReviewSnippet,
    ProviderServiceCreate,
    ProviderServiceOut,
    ProviderServiceUpdate,
)
from app.utils.files import save_upload_file
from app.utils.geo import generate_time_slots, haversine_km

router = APIRouter(prefix="/api/providers", tags=["Providers"])


def _serialize_service(s: ProviderService) -> ProviderServiceOut:
    return ProviderServiceOut(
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


def _get_provider_profile(db: Session, user: User) -> ProviderProfile:
    if not user.provider_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Provider profile not found for this account.",
        )
    return user.provider_profile


@router.get("")
def search_providers(
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    category_slug: Optional[str] = None,
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    max_distance_km: Optional[float] = Query(None, ge=1, le=500),
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    available_only: bool = False,
    sort_by: str = Query("rating", pattern="^(nearest|rating|price_low|price_high|experience)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    providers = (
        db.query(ProviderProfile)
        .join(User, ProviderProfile.user_id == User.id)
        .filter(
            ProviderProfile.verification_status == "approved",
            User.is_active.is_(True),
        )
        .all()
    )

    saved_ids = set()
    if current_user and current_user.role == "customer":
        saved_ids = {
            row.provider_id
            for row in db.query(SavedProvider)
            .filter(SavedProvider.customer_id == current_user.id)
            .all()
        }

    matched: List[ProviderPublicSummary] = []
    q_lower = q.strip().lower() if q else None
    city_lower = city.strip().lower() if city else None

    for prov in providers:
        if available_only and not prov.is_available:
            continue
        if min_rating is not None and prov.avg_rating < min_rating:
            continue
        if city_lower and (not prov.base_city or city_lower not in prov.base_city.lower()):
            continue

        active_services = [s for s in prov.services if s.is_active]
        if not active_services:
            continue

        if category_id is not None:
            active_services_for_cat = [s for s in active_services if s.category_id == category_id]
            if not active_services_for_cat:
                continue
        elif category_slug:
            active_services_for_cat = [
                s for s in active_services if s.category and s.category.slug == category_slug
            ]
            if not active_services_for_cat:
                continue
        else:
            active_services_for_cat = active_services

        prices = [float(s.price) for s in active_services_for_cat]
        prov_min_price = min(prices) if prices else None
        if min_price is not None and (prov_min_price is None or prov_min_price < min_price):
            continue
        if max_price is not None and (prov_min_price is None or prov_min_price > max_price):
            continue

        if q_lower:
            haystack = " ".join(
                [
                    prov.user.full_name or "",
                    prov.business_name or "",
                    prov.bio or "",
                    prov.base_city or "",
                    " ".join(s.title for s in active_services),
                    " ".join(s.category.name for s in active_services if s.category),
                ]
            ).lower()
            if q_lower not in haystack:
                continue

        distance = haversine_km(lat, lng, prov.latitude, prov.longitude)
        if lat is not None and lng is not None:
            if distance is None:
                continue
            effective_limit = (
                min(max_distance_km, prov.coverage_radius_km)
                if max_distance_km is not None
                else prov.coverage_radius_km
            )
            if max_distance_km is not None:
                if distance > max_distance_km:
                    continue
            elif distance > prov.coverage_radius_km:
                continue
            _ = effective_limit

        cats = sorted({s.category.name for s in active_services if s.category})
        matched.append(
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
                min_price=prov_min_price,
                distance_km=distance,
                categories=cats,
                services=[_serialize_service(s) for s in active_services],
                is_saved=prov.id in saved_ids,
            )
        )

    if sort_by == "nearest" and lat is not None and lng is not None:
        matched.sort(key=lambda p: (p.distance_km if p.distance_km is not None else 99999, -p.avg_rating))
    elif sort_by == "price_low":
        matched.sort(key=lambda p: (p.min_price if p.min_price is not None else 999999, -p.avg_rating))
    elif sort_by == "price_high":
        matched.sort(key=lambda p: -(p.min_price if p.min_price is not None else 0))
    elif sort_by == "experience":
        matched.sort(key=lambda p: (-p.experience_years, -p.avg_rating))
    else:
        matched.sort(key=lambda p: (-p.avg_rating, -p.total_reviews, -p.total_completed_jobs))

    total = len(matched)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "items": matched[start:end],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/me/profile")
def get_my_provider_profile(
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    return {
        "id": prov.id,
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "business_name": prov.business_name,
        "bio": prov.bio,
        "avatar_url": prov.avatar_url,
        "experience_years": prov.experience_years,
        "base_city": prov.base_city,
        "base_state": prov.base_state,
        "address_line": prov.address_line,
        "latitude": prov.latitude,
        "longitude": prov.longitude,
        "coverage_radius_km": prov.coverage_radius_km,
        "verification_status": prov.verification_status,
        "rejection_reason": prov.rejection_reason,
        "is_available": prov.is_available,
        "avg_rating": round(prov.avg_rating, 2),
        "total_reviews": prov.total_reviews,
        "total_completed_jobs": prov.total_completed_jobs,
    }


@router.put("/me/profile")
def update_my_provider_profile(
    payload: ProviderProfileUpdate,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone
    for field in (
        "business_name",
        "bio",
        "experience_years",
        "base_city",
        "base_state",
        "address_line",
        "latitude",
        "longitude",
        "coverage_radius_km",
        "is_available",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(prov, field, val)

    db.commit()
    db.refresh(prov)
    return get_my_provider_profile(current_user=current_user, db=db)


@router.post("/me/avatar")
async def upload_provider_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    url = await save_upload_file(file, subfolder="avatars", allow_pdf=False)
    prov.avatar_url = url
    db.commit()
    return {"avatar_url": url}


@router.get("/me/documents", response_model=List[ProviderDocumentOut])
def list_my_documents(
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    return (
        db.query(ProviderDocument)
        .filter(ProviderDocument.provider_id == prov.id)
        .order_by(ProviderDocument.created_at.desc())
        .all()
    )


@router.post("/me/documents", response_model=ProviderDocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_provider_document(
    document_type: str = Form(...),
    document_name: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    if document_type not in ("id_proof", "license", "certificate", "address_proof"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid document_type. Allowed: id_proof, license, certificate, address_proof.",
        )
    prov = _get_provider_profile(db, current_user)
    url = await save_upload_file(file, subfolder="documents", allow_pdf=True)
    doc = ProviderDocument(
        provider_id=prov.id,
        document_type=document_type,
        document_name=document_name.strip(),
        file_url=url,
        status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@router.get("/me/services", response_model=List[ProviderServiceOut])
def list_my_services(
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    services = (
        db.query(ProviderService)
        .filter(ProviderService.provider_id == prov.id)
        .order_by(ProviderService.created_at.desc())
        .all()
    )
    return [_serialize_service(s) for s in services]


@router.post("/me/services", response_model=ProviderServiceOut, status_code=status.HTTP_201_CREATED)
def create_my_service(
    payload: ProviderServiceCreate,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    cat = (
        db.query(ServiceCategory)
        .filter(ServiceCategory.id == payload.category_id, ServiceCategory.is_active.is_(True))
        .first()
    )
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Service category not found or inactive."
        )

    svc = ProviderService(
        provider_id=prov.id,
        category_id=payload.category_id,
        title=payload.title.strip(),
        description=payload.description,
        price=payload.price,
        price_unit=payload.price_unit,
        duration_minutes=payload.duration_minutes,
        is_active=payload.is_active,
    )
    db.add(svc)
    db.commit()
    db.refresh(svc)
    return _serialize_service(svc)


@router.put("/me/services/{service_id}", response_model=ProviderServiceOut)
def update_my_service(
    service_id: int,
    payload: ProviderServiceUpdate,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    svc = (
        db.query(ProviderService)
        .filter(ProviderService.id == service_id, ProviderService.provider_id == prov.id)
        .first()
    )
    if not svc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found.")

    if payload.category_id is not None:
        cat = db.query(ServiceCategory).filter(ServiceCategory.id == payload.category_id).first()
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
        svc.category_id = payload.category_id
    if payload.title is not None:
        svc.title = payload.title.strip()
    if payload.description is not None:
        svc.description = payload.description
    if payload.price is not None:
        svc.price = payload.price
    if payload.price_unit is not None:
        svc.price_unit = payload.price_unit
    if payload.duration_minutes is not None:
        svc.duration_minutes = payload.duration_minutes
    if payload.is_active is not None:
        svc.is_active = payload.is_active

    db.commit()
    db.refresh(svc)
    return _serialize_service(svc)


@router.delete("/me/services/{service_id}")
def delete_my_service(
    service_id: int,
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    svc = (
        db.query(ProviderService)
        .filter(ProviderService.id == service_id, ProviderService.provider_id == prov.id)
        .first()
    )
    if not svc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found.")
    has_bookings = db.query(Booking).filter(Booking.provider_service_id == service_id).count()
    if has_bookings > 0:
        svc.is_active = False
        db.commit()
        return {"message": "Service has existing bookings and was deactivated."}
    db.delete(svc)
    db.commit()
    return {"message": "Service deleted successfully."}


@router.get("/me/availability", response_model=List[AvailabilitySlotOut])
def get_my_availability(
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    return (
        db.query(ProviderAvailability)
        .filter(ProviderAvailability.provider_id == prov.id)
        .order_by(ProviderAvailability.day_of_week.asc())
        .all()
    )


@router.put("/me/availability", response_model=List[AvailabilitySlotOut])
def update_my_availability(
    slots: List[AvailabilitySlotIn],
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    for slot in slots:
        if slot.is_available and slot.start_time >= slot.end_time:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Day {slot.day_of_week}: start_time must be before end_time.",
            )
        existing = (
            db.query(ProviderAvailability)
            .filter(
                ProviderAvailability.provider_id == prov.id,
                ProviderAvailability.day_of_week == slot.day_of_week,
            )
            .first()
        )
        if existing:
            existing.start_time = slot.start_time
            existing.end_time = slot.end_time
            existing.slot_duration_minutes = slot.slot_duration_minutes
            existing.is_available = slot.is_available
        else:
            db.add(
                ProviderAvailability(
                    provider_id=prov.id,
                    day_of_week=slot.day_of_week,
                    start_time=slot.start_time,
                    end_time=slot.end_time,
                    slot_duration_minutes=slot.slot_duration_minutes,
                    is_available=slot.is_available,
                )
            )
    db.commit()
    return get_my_availability(current_user=current_user, db=db)


@router.get("/me/dashboard")
def get_my_provider_dashboard(
    current_user: User = Depends(require_role("provider")),
    db: Session = Depends(get_db),
):
    prov = _get_provider_profile(db, current_user)
    bookings = db.query(Booking).filter(Booking.provider_id == prov.id).all()
    payments = db.query(Payment).filter(Payment.provider_id == prov.id).all()

    paid_earnings = sum(float(p.amount) for p in payments if p.payment_status == "paid")
    pending_earnings = sum(
        float(p.amount)
        for p in payments
        if p.payment_status == "pending" and p.booking and p.booking.status in ("Accepted", "In Progress", "Completed")
    )

    monthly_map = {}
    for p in payments:
        if p.payment_status == "paid":
            dt = p.paid_at or p.created_at
            key = dt.strftime("%Y-%m")
            monthly_map[key] = monthly_map.get(key, 0.0) + float(p.amount)

    monthly_series = [
        {"month": k, "earnings": round(v, 2)} for k, v in sorted(monthly_map.items())
    ]

    return {
        "verification_status": prov.verification_status,
        "rejection_reason": prov.rejection_reason,
        "is_available": prov.is_available,
        "total_bookings": len(bookings),
        "pending_requests": sum(1 for b in bookings if b.status == "Pending"),
        "active_jobs": sum(1 for b in bookings if b.status in ("Accepted", "In Progress")),
        "completed_jobs": sum(1 for b in bookings if b.status == "Completed"),
        "cancelled_or_rejected": sum(1 for b in bookings if b.status in ("Cancelled", "Rejected")),
        "avg_rating": round(prov.avg_rating, 2),
        "total_reviews": prov.total_reviews,
        "total_earnings": round(paid_earnings, 2),
        "pending_earnings": round(pending_earnings, 2),
        "monthly_earnings": monthly_series,
    }


@router.get("/{provider_id}", response_model=ProviderDetailOut)
def get_provider_detail(
    provider_id: int,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    prov = (
        db.query(ProviderProfile)
        .join(User, ProviderProfile.user_id == User.id)
        .filter(ProviderProfile.id == provider_id, User.is_active.is_(True))
        .first()
    )
    if not prov:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Provider not found.")

    # Only allow viewing unapproved providers if admin or the provider themselves
    if prov.verification_status != "approved":
        if not current_user or (
            current_user.role != "admin" and current_user.id != prov.user_id
        ):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Provider is not publicly available.",
            )

    active_services = [s for s in prov.services if s.is_active]
    prices = [float(s.price) for s in active_services]
    cats = sorted({s.category.name for s in active_services if s.category})

    is_saved = False
    if current_user and current_user.role == "customer":
        is_saved = (
            db.query(SavedProvider)
            .filter(
                SavedProvider.customer_id == current_user.id,
                SavedProvider.provider_id == prov.id,
            )
            .first()
            is not None
        )

    visible_reviews = (
        db.query(Review)
        .filter(Review.provider_id == prov.id, Review.is_visible.is_(True))
        .order_by(Review.created_at.desc())
        .all()
    )

    availability = (
        db.query(ProviderAvailability)
        .filter(ProviderAvailability.provider_id == prov.id)
        .order_by(ProviderAvailability.day_of_week.asc())
        .all()
    )

    return ProviderDetailOut(
        id=prov.id,
        user_id=prov.user_id,
        full_name=prov.user.full_name,
        business_name=prov.business_name,
        bio=prov.bio,
        avatar_url=prov.avatar_url,
        experience_years=prov.experience_years,
        base_city=prov.base_city,
        base_state=prov.base_state,
        address_line=prov.address_line,
        phone=prov.user.phone,
        latitude=prov.latitude,
        longitude=prov.longitude,
        coverage_radius_km=prov.coverage_radius_km,
        verification_status=prov.verification_status,
        is_available=prov.is_available,
        avg_rating=round(prov.avg_rating, 2),
        total_reviews=prov.total_reviews,
        total_completed_jobs=prov.total_completed_jobs,
        min_price=min(prices) if prices else None,
        distance_km=haversine_km(lat, lng, prov.latitude, prov.longitude),
        categories=cats,
        services=[_serialize_service(s) for s in active_services],
        is_saved=is_saved,
        availability=availability,
        reviews=[
            ProviderReviewSnippet(
                id=r.id,
                customer_name=r.customer.full_name if r.customer else "Verified Customer",
                rating=r.rating,
                comment=r.comment,
                created_at=r.created_at,
            )
            for r in visible_reviews
        ],
    )


@router.get("/{provider_id}/slots")
def get_provider_available_slots(
    provider_id: int,
    target_date: date = Query(..., alias="date"),
    db: Session = Depends(get_db),
):
    prov = db.query(ProviderProfile).filter(ProviderProfile.id == provider_id).first()
    if not prov or prov.verification_status != "approved":
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Provider not found.")

    if not prov.is_available:
        return {"date": str(target_date), "is_working_day": False, "slots": []}

    weekday = target_date.weekday()
    avail = (
        db.query(ProviderAvailability)
        .filter(
            ProviderAvailability.provider_id == provider_id,
            ProviderAvailability.day_of_week == weekday,
        )
        .first()
    )
    if not avail or not avail.is_available:
        return {"date": str(target_date), "is_working_day": False, "slots": []}

    all_slots = generate_time_slots(avail.start_time, avail.end_time, avail.slot_duration_minutes)

    booked_rows = (
        db.query(Booking)
        .filter(
            Booking.provider_id == provider_id,
            Booking.scheduled_date == target_date,
            Booking.status.in_(["Pending", "Accepted", "In Progress"]),
        )
        .all()
    )
    booked_times = {b.scheduled_time.strftime("%H:%M") for b in booked_rows}

    now = datetime.now()
    slot_items = []
    for slot_str in all_slots:
        is_past = target_date == now.date() and slot_str <= now.strftime("%H:%M")
        is_booked = slot_str in booked_times
        slot_items.append(
            {
                "time": slot_str,
                "available": (not is_booked) and (not is_past) and (target_date >= now.date()),
                "reason": "Booked" if is_booked else ("Past" if is_past else None),
            }
        )

    return {"date": str(target_date), "is_working_day": True, "slots": slot_items}
