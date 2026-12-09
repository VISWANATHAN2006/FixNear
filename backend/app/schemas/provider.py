from datetime import datetime, time
from typing import List, Optional
from pydantic import BaseModel, Field


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    slug: Optional[str] = Field(None, max_length=120)
    description: Optional[str] = None
    icon_name: str = Field("Wrench", max_length=80)
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = None
    icon_name: Optional[str] = Field(None, max_length=80)
    is_active: Optional[bool] = None


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    icon_name: str
    is_active: bool
    service_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class ProviderProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)
    business_name: Optional[str] = Field(None, min_length=2, max_length=180)
    bio: Optional[str] = None
    experience_years: Optional[int] = Field(None, ge=0, le=70)
    base_city: Optional[str] = Field(None, max_length=120)
    base_state: Optional[str] = Field(None, max_length=120)
    address_line: Optional[str] = Field(None, max_length=255)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    coverage_radius_km: Optional[float] = Field(None, ge=1.0, le=200.0)
    is_available: Optional[bool] = None


class ProviderServiceCreate(BaseModel):
    category_id: int
    title: str = Field(..., min_length=2, max_length=180)
    description: Optional[str] = None
    price: float = Field(..., gt=0)
    price_unit: str = Field("fixed", pattern="^(fixed|hourly|visit)$")
    duration_minutes: int = Field(60, ge=15, le=480)
    is_active: bool = True


class ProviderServiceUpdate(BaseModel):
    category_id: Optional[int] = None
    title: Optional[str] = Field(None, min_length=2, max_length=180)
    description: Optional[str] = None
    price: Optional[float] = Field(None, gt=0)
    price_unit: Optional[str] = Field(None, pattern="^(fixed|hourly|visit)$")
    duration_minutes: Optional[int] = Field(None, ge=15, le=480)
    is_active: Optional[bool] = None


class ProviderServiceOut(BaseModel):
    id: int
    provider_id: int
    category_id: int
    category_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    price: float
    price_unit: str
    duration_minutes: int
    is_active: bool
    created_at: datetime


class AvailabilitySlotIn(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)
    start_time: time
    end_time: time
    slot_duration_minutes: int = Field(60, ge=15, le=240)
    is_available: bool = True


class AvailabilitySlotOut(BaseModel):
    id: int
    provider_id: int
    day_of_week: int
    start_time: time
    end_time: time
    slot_duration_minutes: int
    is_available: bool

    model_config = {"from_attributes": True}


class ProviderDocumentOut(BaseModel):
    id: int
    provider_id: int
    document_type: str
    document_name: str
    file_url: str
    status: str
    admin_notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ProviderPublicSummary(BaseModel):
    id: int
    user_id: int
    full_name: str
    business_name: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    experience_years: int
    base_city: Optional[str] = None
    base_state: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    coverage_radius_km: float
    verification_status: str
    is_available: bool
    avg_rating: float
    total_reviews: int
    total_completed_jobs: int
    min_price: Optional[float] = None
    distance_km: Optional[float] = None
    categories: List[str] = []
    services: List[ProviderServiceOut] = []
    is_saved: bool = False


class ProviderReviewSnippet(BaseModel):
    id: int
    customer_name: str
    rating: int
    comment: Optional[str] = None
    created_at: datetime


class ProviderDetailOut(ProviderPublicSummary):
    address_line: Optional[str] = None
    phone: Optional[str] = None
    availability: List[AvailabilitySlotOut] = []
    reviews: List[ProviderReviewSnippet] = []
