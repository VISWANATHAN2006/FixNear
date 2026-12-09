import re
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.database.session import get_db
from app.models.provider import ProviderService, ServiceCategory
from app.models.user import User
from app.schemas.provider import CategoryCreate, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/api/categories", tags=["Service Categories"])


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "category"


@router.get("", response_model=List[CategoryOut])
def list_categories(include_inactive: bool = False, db: Session = Depends(get_db)):
    query = db.query(ServiceCategory)
    if not include_inactive:
        query = query.filter(ServiceCategory.is_active.is_(True))
    cats = query.order_by(ServiceCategory.name.asc()).all()
    results: List[CategoryOut] = []
    for c in cats:
        svc_count = (
            db.query(ProviderService)
            .filter(ProviderService.category_id == c.id, ProviderService.is_active.is_(True))
            .count()
        )
        results.append(
            CategoryOut(
                id=c.id,
                name=c.name,
                slug=c.slug,
                description=c.description,
                icon_name=c.icon_name,
                is_active=c.is_active,
                service_count=svc_count,
                created_at=c.created_at,
            )
        )
    return results


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    slug = _slugify(payload.slug or payload.name)
    if db.query(ServiceCategory).filter(
        (ServiceCategory.name == payload.name.strip()) | (ServiceCategory.slug == slug)
    ).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A category with this name or slug already exists.",
        )

    cat = ServiceCategory(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        icon_name=payload.icon_name,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        icon_name=cat.icon_name,
        is_active=cat.is_active,
        service_count=0,
        created_at=cat.created_at,
    )


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    if payload.name is not None:
        cat.name = payload.name.strip()
        cat.slug = _slugify(payload.name)
    if payload.description is not None:
        cat.description = payload.description
    if payload.icon_name is not None:
        cat.icon_name = payload.icon_name
    if payload.is_active is not None:
        cat.is_active = payload.is_active

    db.commit()
    db.refresh(cat)
    svc_count = (
        db.query(ProviderService)
        .filter(ProviderService.category_id == cat.id, ProviderService.is_active.is_(True))
        .count()
    )
    return CategoryOut(
        id=cat.id,
        name=cat.name,
        slug=cat.slug,
        description=cat.description,
        icon_name=cat.icon_name,
        is_active=cat.is_active,
        service_count=svc_count,
        created_at=cat.created_at,
    )


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(ServiceCategory).filter(ServiceCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    in_use = db.query(ProviderService).filter(ProviderService.category_id == category_id).count()
    if in_use > 0:
        cat.is_active = False
        db.commit()
        return {"message": "Category has linked services and was deactivated instead of deleted."}

    db.delete(cat)
    db.commit()
    return {"message": "Category deleted successfully."}
