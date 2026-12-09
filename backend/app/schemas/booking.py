from datetime import date, datetime, time
from typing import List, Optional
from pydantic import BaseModel, Field


class BookingCreate(BaseModel):
    provider_id: int
    provider_service_id: int
    scheduled_date: date
    scheduled_time: time
    service_address: str = Field(..., min_length=5, max_length=300)
    service_city: Optional[str] = Field(None, max_length=120)
    service_lat: Optional[float] = None
    service_lng: Optional[float] = None
    problem_description: str = Field(..., min_length=5, max_length=2000)
    payment_method: str = Field("demo_online", pattern="^(cash|demo_online|razorpay_test)$")


class BookingRejectRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class BookingCancelRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class BookingStatusUpdateRequest(BaseModel):
    status: str = Field(..., pattern="^(Accepted|Rejected|In Progress|Completed|Cancelled)$")
    note: Optional[str] = Field(None, max_length=500)


class StatusHistoryItem(BaseModel):
    status: str
    changed_by: str
    note: Optional[str] = None
    timestamp: str


class BookingOut(BaseModel):
    id: int
    booking_code: str
    customer_id: int
    customer_name: str
    customer_phone: Optional[str] = None
    provider_id: int
    provider_name: str
    provider_business_name: str
    provider_phone: Optional[str] = None
    provider_service_id: int
    service_title: str
    category_id: int
    category_name: str
    scheduled_date: date
    scheduled_time: time
    service_address: str
    service_city: Optional[str] = None
    problem_description: str
    quoted_amount: float
    status: str
    rejection_reason: Optional[str] = None
    cancellation_reason: Optional[str] = None
    cancelled_by_role: Optional[str] = None
    status_history: List[StatusHistoryItem] = []
    payment_status: Optional[str] = None
    payment_method: Optional[str] = None
    payment_id: Optional[int] = None
    transaction_ref: Optional[str] = None
    has_review: bool = False
    created_at: datetime
    updated_at: datetime


class PaymentConfirmRequest(BaseModel):
    payment_method: Optional[str] = Field(None, pattern="^(cash|demo_online|razorpay_test)$")
    simulate_failure: bool = False
    gateway_payment_id: Optional[str] = None
    gateway_order_id: Optional[str] = None


class PaymentOut(BaseModel):
    id: int
    booking_id: int
    booking_code: Optional[str] = None
    customer_id: int
    customer_name: Optional[str] = None
    provider_id: int
    provider_business_name: Optional[str] = None
    service_title: Optional[str] = None
    amount: float
    payment_method: str
    payment_status: str
    transaction_ref: str
    gateway_order_id: Optional[str] = None
    gateway_payment_id: Optional[str] = None
    is_simulated: bool
    paid_at: Optional[datetime] = None
    created_at: datetime


class ReviewCreate(BaseModel):
    booking_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=1500)


class ReviewModerationUpdate(BaseModel):
    is_visible: bool
    moderation_note: Optional[str] = Field(None, max_length=500)


class ReviewOut(BaseModel):
    id: int
    booking_id: int
    booking_code: Optional[str] = None
    customer_id: int
    customer_name: str
    provider_id: int
    provider_business_name: Optional[str] = None
    service_title: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    is_visible: bool
    moderation_note: Optional[str] = None
    created_at: datetime


class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    related_booking_id: Optional[int] = None
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
