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
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database.session import Base
from app.models.base import utcnow


class ProviderProfile(Base):
    __tablename__ = "provider_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    business_name = Column(String(180), nullable=False)
    bio = Column(Text, nullable=True)
    avatar_url = Column(String(500), nullable=True)
    experience_years = Column(Integer, default=0, nullable=False)
    base_city = Column(String(120), nullable=True, index=True)
    base_state = Column(String(120), nullable=True)
    address_line = Column(String(255), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    coverage_radius_km = Column(Float, default=15.0, nullable=False)
    verification_status = Column(
        String(30), default="pending", nullable=False, index=True
    )  # pending | approved | rejected
    rejection_reason = Column(Text, nullable=True)
    is_available = Column(Boolean, default=True, nullable=False)
    avg_rating = Column(Float, default=0.0, nullable=False)
    total_reviews = Column(Integer, default=0, nullable=False)
    total_completed_jobs = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="provider_profile")
    services = relationship(
        "ProviderService", back_populates="provider", cascade="all, delete-orphan"
    )
    availability_slots = relationship(
        "ProviderAvailability", back_populates="provider", cascade="all, delete-orphan"
    )
    documents = relationship(
        "ProviderDocument", back_populates="provider", cascade="all, delete-orphan"
    )
    bookings = relationship("Booking", back_populates="provider")
    reviews = relationship("Review", back_populates="provider")
    saved_by = relationship(
        "SavedProvider", back_populates="provider", cascade="all, delete-orphan"
    )

    __table_args__ = (
        Index("idx_provider_verification_avail", "verification_status", "is_available"),
        Index("idx_provider_coords", "latitude", "longitude"),
    )


class ServiceCategory(Base):
    __tablename__ = "service_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    icon_name = Column(String(80), default="Wrench", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    provider_services = relationship("ProviderService", back_populates="category")


class ProviderService(Base):
    __tablename__ = "provider_services"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id = Column(
        Integer, ForeignKey("service_categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    title = Column(String(180), nullable=False)
    description = Column(Text, nullable=True)
    price = Column(Numeric(10, 2), nullable=False)
    price_unit = Column(String(30), default="fixed", nullable=False)  # fixed | hourly | visit
    duration_minutes = Column(Integer, default=60, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    provider = relationship("ProviderProfile", back_populates="services")
    category = relationship("ServiceCategory", back_populates="provider_services")
    bookings = relationship("Booking", back_populates="provider_service")

    __table_args__ = (
        Index("idx_provider_service_cat_active", "category_id", "is_active"),
    )


class ProviderAvailability(Base):
    __tablename__ = "provider_availability"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    day_of_week = Column(Integer, nullable=False)  # 0=Monday .. 6=Sunday
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot_duration_minutes = Column(Integer, default=60, nullable=False)
    is_available = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    provider = relationship("ProviderProfile", back_populates="availability_slots")

    __table_args__ = (
        UniqueConstraint("provider_id", "day_of_week", name="uq_provider_day"),
    )


class ProviderDocument(Base):
    __tablename__ = "provider_documents"

    id = Column(Integer, primary_key=True, index=True)
    provider_id = Column(
        Integer, ForeignKey("provider_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    document_type = Column(String(50), nullable=False)  # id_proof | license | certificate | address_proof
    document_name = Column(String(200), nullable=False)
    file_url = Column(String(500), nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending | approved | rejected
    admin_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    provider = relationship("ProviderProfile", back_populates="documents")
