from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.base import utcnow


class RepairDiagnosis(Base):
    """Stores customer repair diagnosis results, approximate cost estimates, and provider recommendations."""

    __tablename__ = "repair_diagnoses"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    problem_description = Column(Text, nullable=False)
    location_city = Column(String(120), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    primary_category_id = Column(
        Integer, ForeignKey("service_categories.id", ondelete="SET NULL"), nullable=True
    )
    primary_category_name = Column(String(120), nullable=True)
    primary_issue_title = Column(String(200), nullable=False)
    severity = Column(String(30), default="Medium", nullable=False)
    confidence_score = Column(Float, default=0.0, nullable=False)
    insufficient_info = Column(Boolean, default=False, nullable=False)
    estimated_min_cost = Column(Numeric(10, 2), nullable=True)
    estimated_max_cost = Column(Numeric(10, 2), nullable=True)
    diagnosis_result_json = Column(Text, default="{}", nullable=False)
    recommendations_json = Column(Text, default="[]", nullable=False)
    linked_booking_id = Column(
        Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True
    )
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("User", foreign_keys=[customer_id])
    primary_category = relationship("ServiceCategory", foreign_keys=[primary_category_id])
    linked_booking = relationship("Booking", foreign_keys=[linked_booking_id])

    __table_args__ = (
        Index("idx_diag_customer_created", "customer_id", "created_at"),
    )
