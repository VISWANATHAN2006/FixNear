from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.provider import ProviderProfile, ProviderService, ServiceCategory
from app.models.user import User

router = APIRouter(prefix="/api/services", tags=["Services"])


@router.get("")
def list_public_services(
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    min_price: Optional[float] = Query(None, ge=0),
    max_price: Optional[float] = Query(None, ge=0),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    query = (
        db.query(ProviderService)
        .join(ProviderProfile, ProviderService.provider_id == ProviderProfile.id)
        .join(User, ProviderProfile.user_id == User.id)
        .join(ServiceCategory, ProviderService.category_id == ServiceCategory.id)
        .filter(
            ProviderService.is_active.is_(True),
            ProviderProfile.verification_status == "approved",
            User.is_active.is_(True),
            ServiceCategory.is_active.is_(True),
        )
    )

    if category_id is not None:
        query = query.filter(ProviderService.category_id == category_id)
    if min_price is not None:
        query = query.filter(ProviderService.price >= min_price)
    if max_price is not None:
        query = query.filter(ProviderService.price <= max_price)

    services = query.order_by(ProviderProfile.avg_rating.desc(), ProviderService.price.asc()).all()
    if q:
        ql = q.strip().lower()
        services = [
            s
            for s in services
            if ql in s.title.lower()
            or (s.description and ql in s.description.lower())
            or ql in s.provider.business_name.lower()
            or ql in s.category.name.lower()
        ]

    total = len(services)
    start = (page - 1) * page_size
    items = [
        {
            "id": s.id,
            "provider_id": s.provider_id,
            "provider_name": s.provider.user.full_name,
            "provider_business_name": s.provider.business_name,
            "provider_city": s.provider.base_city,
            "provider_state": s.provider.base_state,
            "provider_rating": round(s.provider.avg_rating, 2),
            "provider_avatar": s.provider.avatar_url,
            "category_id": s.category_id,
            "category_name": s.category.name,
            "title": s.title,
            "description": s.description,
            "price": float(s.price),
            "price_unit": s.price_unit,
            "duration_minutes": s.duration_minutes,
        }
        for s in services[start : start + page_size]
    ]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }
