from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class AdminProviderVerificationDecision(BaseModel):
    status: str = Field(..., pattern="^(approved|rejected|pending)$")
    rejection_reason: Optional[str] = Field(None, max_length=1000)


class AdminDocumentDecision(BaseModel):
    status: str = Field(..., pattern="^(approved|rejected)$")
    admin_notes: Optional[str] = Field(None, max_length=500)


class RecentActivityItem(BaseModel):
    type: str
    title: str
    description: str
    timestamp: datetime


class AdminDashboardStats(BaseModel):
    total_customers: int
    total_providers: int
    pending_provider_approvals: int
    approved_providers: int
    total_bookings: int
    completed_bookings: int
    cancelled_bookings: int
    active_bookings: int
    total_revenue: float
    total_reviews: int
    recent_activities: List[RecentActivityItem] = []
