from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.base import utcnow


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    booking_code = Column(String(40), unique=True, nullable=False, index=True)
    customer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider_service_id = Column(
        Integer, ForeignKey("provider_services.id", ondelete="RESTRICT"), nullable=False
    )
    category_id = Column(
        Integer, ForeignKey("service_categories.id", ondelete="RESTRICT"), nullable=False
    )
    scheduled_date = Column(Date, nullable=False, index=True)
    scheduled_time = Column(Time, nullable=False)
    service_address = Column(String(300), nullable=False)
    service_city = Column(String(120), nullable=True)
    service_lat = Column(Float, nullable=True)
    service_lng = Column(Float, nullable=True)
    problem_description = Column(Text, nullable=False)
    quoted_amount = Column(Numeric(10, 2), nullable=False)
    status = Column(
        String(30), default="Pending", nullable=False, index=True
    )  # Pending | Accepted | Rejected | In Progress | Completed | Cancelled
    rejection_reason = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    cancelled_by_role = Column(String(30), nullable=True)
    status_history_json = Column(Text, default="[]", nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("User", back_populates="customer_bookings", foreign_keys=[customer_id])
    provider = relationship("ProviderProfile", back_populates="bookings")
    provider_service = relationship("ProviderService", back_populates="bookings")
    category = relationship("ServiceCategory")
    payment = relationship(
        "Payment", back_populates="booking", uselist=False, cascade="all, delete-orphan"
    )
    review = relationship(
        "Review", back_populates="booking", uselist=False, cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("idx_booking_provider_slot", "provider_id", "scheduled_date", "scheduled_time"),
        Index("idx_booking_customer_status", "customer_id", "status"),
    )


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(
        Integer, ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    customer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(40), nullable=False)  # cash | demo_online | razorpay_test
    payment_status = Column(
        String(30), default="pending", nullable=False, index=True
    )  # pending | paid | failed | refunded
    transaction_ref = Column(String(120), unique=True, nullable=False, index=True)
    gateway_order_id = Column(String(120), nullable=True)
    gateway_payment_id = Column(String(120), nullable=True)
    is_simulated = Column(Boolean, default=True, nullable=False)
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    booking = relationship("Booking", back_populates="payment")
    customer = relationship("User", foreign_keys=[customer_id])
    provider = relationship("ProviderProfile")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(
        Integer, ForeignKey("bookings.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    customer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rating = Column(Integer, nullable=False)  # 1 to 5
    comment = Column(Text, nullable=True)
    is_visible = Column(Boolean, default=True, nullable=False)
    moderation_note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    booking = relationship("Booking", back_populates="review")
    customer = relationship("User", back_populates="reviews_written", foreign_keys=[customer_id])
    provider = relationship("ProviderProfile", back_populates="reviews")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="system", nullable=False)
    related_booking_id = Column(
        Integer, ForeignKey("bookings.id", ondelete="SET NULL"), nullable=True
    )
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
    related_booking = relationship("Booking")


class SavedProvider(Base):
    __tablename__ = "saved_providers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    customer = relationship("User", back_populates="saved_providers")
    provider = relationship("ProviderProfile", back_populates="saved_by")

    __table_args__ = (
        UniqueConstraint("customer_id", "provider_id", name="uq_saved_customer_provider"),
    )
