from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.admin import get_admin_dashboard
from app.api.auth import build_user_out
from app.api.customers import customer_dashboard_stats
from app.api.deps import get_current_user
from app.api.providers import get_my_provider_dashboard
from app.database.session import get_db
from app.models.user import User

users_router = APIRouter(prefix="/api/users", tags=["Users"])
dashboard_router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@users_router.get("/me")
def get_current_user_details(current_user: User = Depends(get_current_user)):
    return build_user_out(current_user)


@dashboard_router.get("")
def get_role_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == "admin":
        return {"role": "admin", "stats": get_admin_dashboard(_admin=current_user, db=db)}
    if current_user.role == "provider":
        return {"role": "provider", "stats": get_my_provider_dashboard(current_user=current_user, db=db)}
    return {"role": "customer", "stats": customer_dashboard_stats(current_user=current_user, db=db)}
