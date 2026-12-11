from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterCustomerRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    phone: Optional[str] = Field(None, max_length=30)
    city: Optional[str] = Field(None, max_length=120)
    state: Optional[str] = Field("Tamil Nadu", max_length=120)
    address_line: Optional[str] = Field(None, max_length=255)
    postal_code: Optional[str] = Field(None, max_length=20)
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class RegisterProviderRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    phone: str = Field(..., min_length=7, max_length=30)
    business_name: str = Field(..., min_length=2, max_length=180)
    bio: Optional[str] = None
    experience_years: int = Field(0, ge=0, le=70)
    base_city: str = Field(..., min_length=2, max_length=120)
    base_state: Optional[str] = Field("Tamil Nadu", max_length=120)
    address_line: Optional[str] = Field(None, max_length=255)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    coverage_radius_km: float = Field(15.0, ge=1.0, le=200.0)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    is_verified_email: bool
    avatar_url: Optional[str] = None
    provider_verification_status: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
