from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class DiagnosisAnalyzeRequest(BaseModel):
    problem_description: str = Field(..., min_length=5, max_length=2000)
    city: Optional[str] = Field(None, max_length=120)
    latitude: Optional[float] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(None, ge=-180.0, le=180.0)
    preferred_date: Optional[date] = None
    max_results: int = Field(5, ge=1, le=20)
    save_history: bool = True

    @field_validator("problem_description")
    @classmethod
    def strip_and_validate_description(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Problem description must contain at least 5 meaningful characters.")
        return cleaned


class DiagnosisIssueOut(BaseModel):
    issue_code: str
    title: str
    category_slug: Optional[str] = None
    category_id: Optional[int] = None
    category_name: str
    severity: str
    confidence_score: float
    possible_causes: List[str] = []
    matched_signals: List[str] = []
    service_keywords: List[str] = []


class CostEstimateOut(BaseModel):
    is_approximate: bool = True
    currency: str = "INR"
    estimated_min_cost: Optional[float] = None
    estimated_max_cost: Optional[float] = None
    price_range_text: str
    estimation_basis: str
    cost_disclaimer: str


class MatchedServiceOut(BaseModel):
    id: int
    title: str
    category_id: int
    category_name: Optional[str] = None
    price: float
    price_unit: str
    duration_minutes: int


class ScoreBreakdownOut(BaseModel):
    skill_score: float
    distance_score: float
    rating_score: float
    availability_score: float
    price_score: float


class RecommendedProviderOut(BaseModel):
    provider_id: int
    user_id: int
    business_name: str
    provider_name: str
    base_city: Optional[str] = None
    base_state: Optional[str] = None
    experience_years: int
    avg_rating: float
    total_reviews: int
    total_completed_jobs: int
    distance_km: Optional[float] = None
    is_available: bool
    open_slots_on_date: int
    next_open_slot: Optional[str] = None
    matched_service: MatchedServiceOut
    match_score: float
    score_breakdown: ScoreBreakdownOut
    explanation_reasons: List[str] = []


class DiagnosisAnalyzeResponse(BaseModel):
    history_id: Optional[int] = None
    saved_to_history: bool = False
    analysis_method: str
    is_preliminary_guidance: bool = True
    disclaimer: str
    insufficient_info: bool = False
    follow_up_questions: List[str] = []
    primary_issue: DiagnosisIssueOut
    alternative_issues: List[DiagnosisIssueOut] = []
    safety_warnings: List[str] = []
    cost_estimate: CostEstimateOut
    target_date: str
    total_candidates_evaluated: int
    skipped_unavailable_count: int = 0
    matching_note: Optional[str] = None
    recommendations: List[RecommendedProviderOut] = []


class DiagnosisHistoryItemOut(BaseModel):
    id: int
    problem_description: str
    location_city: Optional[str] = None
    primary_category_id: Optional[int] = None
    primary_category_name: Optional[str] = None
    primary_issue_title: str
    severity: str
    confidence_score: float
    insufficient_info: bool
    estimated_min_cost: Optional[float] = None
    estimated_max_cost: Optional[float] = None
    linked_booking_id: Optional[int] = None
    recommendation_count: int = 0
    created_at: datetime


class DiagnosisHistoryDetailOut(DiagnosisHistoryItemOut):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    diagnosis_result: dict
    recommendations: List[RecommendedProviderOut] = []


class LinkBookingRequest(BaseModel):
    booking_id: int
