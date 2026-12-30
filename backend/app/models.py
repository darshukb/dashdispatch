from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
)
from sqlalchemy.orm import relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    role = Column(String(40), default="Operations Lead", nullable=False)
    phone = Column(String(40), default="", nullable=True)
    avatar_initials = Column(String(4), default="AD", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Rider(Base):
    __tablename__ = "riders"

    id = Column(Integer, primary_key=True, index=True)
    rider_code = Column(String(20), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    phone = Column(String(40), nullable=False)
    vehicle_type = Column(String(40), default="Bike", nullable=False)  # Bike, E-Scooter, Van
    current_lat = Column(Float, nullable=False)
    current_lng = Column(Float, nullable=False)
    current_location_name = Column(String(180), default="City Center", nullable=False)
    availability_status = Column(String(20), default="Available", nullable=False)  # Available, Busy, Offline
    current_workload = Column(Integer, default=0, nullable=False)
    max_workload = Column(Integer, default=3, nullable=False)
    completed_deliveries = Column(Integer, default=0, nullable=False)
    rating = Column(Float, default=4.8, nullable=False)
    speed_kmh = Column(Float, default=28.0, nullable=False)
    active_target_lat = Column(Float, nullable=True)
    active_target_lng = Column(Float, nullable=True)
    active_order_id = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    assignments = relationship("Assignment", back_populates="rider")
    delivery_history = relationship("DeliveryHistory", back_populates="rider")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(24), unique=True, index=True, nullable=False)
    customer_name = Column(String(120), nullable=False)
    customer_contact = Column(String(40), nullable=False)
    pickup_location = Column(String(200), nullable=False)
    pickup_lat = Column(Float, nullable=False)
    pickup_lng = Column(Float, nullable=False)
    delivery_address = Column(String(240), nullable=False)
    delivery_lat = Column(Float, nullable=False)
    delivery_lng = Column(Float, nullable=False)
    order_type = Column(String(30), default="Food", nullable=False)  # Food, Hospitality, Event
    priority = Column(String(20), default="Normal", nullable=False)  # Normal, High, Urgent
    status = Column(String(30), default="Pending", nullable=False)  # Pending, Assigned, In Transit, Delivered, Cancelled
    notes = Column(Text, default="", nullable=True)
    assigned_rider_id = Column(Integer, ForeignKey("riders.id", ondelete="SET NULL"), nullable=True)
    estimated_time_min = Column(Float, nullable=True)
    actual_time_min = Column(Float, nullable=True)
    distance_km = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    assigned_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    assigned_rider = relationship("Rider", foreign_keys=[assigned_rider_id])
    assignments = relationship("Assignment", back_populates="order", cascade="all, delete-orphan")


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    rider_id = Column(Integer, ForeignKey("riders.id", ondelete="SET NULL"), nullable=True)
    distance_km = Column(Float, nullable=False)
    eta_minutes = Column(Float, nullable=False)
    suitability_score = Column(Float, nullable=False)
    distance_score = Column(Float, default=0.0, nullable=False)
    eta_score = Column(Float, default=0.0, nullable=False)
    workload_score = Column(Float, default=0.0, nullable=False)
    rating_score = Column(Float, default=0.0, nullable=False)
    assignment_method = Column(String(20), default="Auto", nullable=False)  # Auto, Manual Override
    explanation = Column(Text, default="", nullable=False)
    status = Column(String(30), default="Active", nullable=False)  # Active, Completed, Reassigned, Cancelled
    assigned_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("Order", back_populates="assignments")
    rider = relationship("Rider", back_populates="assignments")


class DeliveryHistory(Base):
    __tablename__ = "delivery_history"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(24), nullable=False, index=True)
    rider_id = Column(Integer, ForeignKey("riders.id", ondelete="SET NULL"), nullable=True)
    rider_name = Column(String(120), nullable=False)
    order_type = Column(String(30), nullable=False)
    priority = Column(String(20), nullable=False)
    pickup_location = Column(String(200), nullable=False)
    delivery_address = Column(String(240), nullable=False)
    distance_km = Column(Float, nullable=False)
    estimated_time_min = Column(Float, nullable=False)
    actual_time_min = Column(Float, nullable=False)
    status = Column(String(30), nullable=False)  # Delivered, Cancelled
    assignment_method = Column(String(20), default="Auto", nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    rider = relationship("Rider", back_populates="delivery_history")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(140), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(30), default="info", nullable=False)  # order, assignment, delivery, warning, rider
    is_read = Column(Boolean, default=False, nullable=False)
    related_order_code = Column(String(24), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AppSettings(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, index=True)
    weight_distance = Column(Float, default=0.40, nullable=False)
    weight_eta = Column(Float, default=0.30, nullable=False)
    weight_workload = Column(Float, default=0.20, nullable=False)
    weight_rating = Column(Float, default=0.10, nullable=False)
    avg_speed_kmh = Column(Float, default=28.0, nullable=False)
    max_workload = Column(Integer, default=3, nullable=False)
    auto_assign_enabled = Column(Boolean, default=True, nullable=False)
    simulation_enabled = Column(Boolean, default=True, nullable=False)
    priority_boost_urgent = Column(Float, default=1.20, nullable=False)
    priority_boost_high = Column(Float, default=1.10, nullable=False)
    priority_boost_normal = Column(Float, default=1.00, nullable=False)
    theme_mode = Column(String(20), default="light", nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
