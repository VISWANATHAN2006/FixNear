import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.database.session import get_db
from app.models.provider import ProviderAvailability, ProviderProfile
from app.models.user import CustomerProfile, User
from app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterCustomerRequest,
    RegisterProviderRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserOut,
)
from app.services.notifications import create_notification
from app.utils.email import send_email_notification

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def build_user_out(user: User) -> UserOut:
    avatar_url = None
    verification_status = None
    if user.role == "customer" and user.customer_profile:
        avatar_url = user.customer_profile.avatar_url
    elif user.role == "provider" and user.provider_profile:
        avatar_url = user.provider_profile.avatar_url
        verification_status = user.provider_profile.verification_status

    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        role=user.role,
        is_active=user.is_active,
        is_verified_email=user.is_verified_email,
        avatar_url=avatar_url,
        provider_verification_status=verification_status,
        created_at=user.created_at,
    )


@router.post("/register/customer", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterCustomerRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="customer",
        is_active=True,
    )
    db.add(user)
    db.flush()

    profile = CustomerProfile(
        user_id=user.id,
        address_line=payload.address_line,
        city=payload.city,
        state=payload.state,
        postal_code=payload.postal_code,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(profile)

    create_notification(
        db,
        user_id=user.id,
        title="Welcome to FixNear!",
        message="Your customer account is ready. Browse verified local service professionals near you.",
        notif_type="welcome",
        send_email=False,
    )

    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=build_user_out(user))


@router.post("/register/provider", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_provider(payload: RegisterProviderRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="provider",
        is_active=True,
    )
    db.add(user)
    db.flush()

    provider = ProviderProfile(
        user_id=user.id,
        business_name=payload.business_name.strip(),
        bio=payload.bio,
        experience_years=payload.experience_years,
        base_city=payload.base_city,
        base_state=payload.base_state,
        address_line=payload.address_line,
        latitude=payload.latitude,
        longitude=payload.longitude,
        coverage_radius_km=payload.coverage_radius_km,
        verification_status="pending",
    )
    db.add(provider)
    db.flush()

    # Create default Mon-Sat 09:00-18:00 schedule so provider is ready once approved
    from datetime import time as dt_time

    for day in range(6):
        db.add(
            ProviderAvailability(
                provider_id=provider.id,
                day_of_week=day,
                start_time=dt_time(9, 0),
                end_time=dt_time(18, 0),
                slot_duration_minutes=60,
                is_available=True,
            )
        )

    create_notification(
        db,
        user_id=user.id,
        title="Provider Application Received",
        message="Upload your verification documents and services. An admin will review your profile shortly.",
        notif_type="verification",
        send_email=False,
    )

    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=build_user_out(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Contact administrator.",
        )

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=build_user_out(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return build_user_out(current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if user:
        token = secrets.token_urlsafe(24)
        user.reset_token = token
        user.reset_token_expires_at = (
            datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=30)
        )
        db.commit()
        sent = send_email_notification(
            user.email,
            "FixNear Password Reset Code",
            f"Use this reset token within 30 minutes to reset your password: {token}",
        )
        # In development / non-SMTP environments, return demo_token for testing
        if not sent:
            return {
                "message": "Password reset token generated (SMTP disabled: use demo_reset_token below in development).",
                "demo_reset_token": token,
            }
    return {
        "message": "If an account exists for that email, password reset instructions have been sent."
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = (
        db.query(User)
        .filter(
            User.reset_token == payload.token,
            User.reset_token_expires_at >= now,
        )
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )

    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires_at = None
    db.commit()
    return {"message": "Password has been reset successfully. You may now log in."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
