from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# --- Auth ---
class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=4)


class AdminResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    phone: Optional[str] = ""
    avatar_initials: str
    created_at: datetime


class AdminProfileUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, max_length=40)
    role: Optional[str] = Field(None, max_length=40)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    admin: AdminResponse


# --- Riders ---
class RiderCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=6, max_length=40)
    vehicle_type: str = Field("Bike", pattern="^(Bike|E-Scooter|Van)$")
    current_lat: float = Field(..., ge=-90, le=90)
    current_lng: float = Field(..., ge=-180, le=180)
    current_location_name: str = Field("Indiranagar Hub", max_length=180)
    availability_status: str = Field("Available", pattern="^(Available|Busy|Offline)$")
    max_workload: int = Field(3, ge=1, le=10)
    rating: float = Field(4.8, ge=1.0, le=5.0)
    speed_kmh: float = Field(28.0, ge=5.0, le=80.0)


class RiderUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, min_length=6, max_length=40)
    vehicle_type: Optional[str] = Field(None, pattern="^(Bike|E-Scooter|Van)$")
    current_lat: Optional[float] = Field(None, ge=-90, le=90)
    current_lng: Optional[float] = Field(None, ge=-180, le=180)
    current_location_name: Optional[str] = Field(None, max_length=180)
    availability_status: Optional[str] = Field(None, pattern="^(Available|Busy|Offline)$")
    max_workload: Optional[int] = Field(None, ge=1, le=10)
    rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    speed_kmh: Optional[float] = Field(None, ge=5.0, le=80.0)


class RiderStatusToggle(BaseModel):
    availability_status: str = Field(..., pattern="^(Available|Busy|Offline)$")


class RiderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    rider_code: str
    name: str
    phone: str
    vehicle_type: str
    current_lat: float
    current_lng: float
    current_location_name: str
    availability_status: str
    current_workload: int
    max_workload: int
    completed_deliveries: int
    rating: float
    speed_kmh: float
    active_order_id: Optional[int] = None
    created_at: datetime


# --- Orders ---
class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=120)
    customer_contact: str = Field(..., min_length=6, max_length=40)
    pickup_location: str = Field(..., min_length=2, max_length=200)
    pickup_lat: float = Field(..., ge=-90, le=90)
    pickup_lng: float = Field(..., ge=-180, le=180)
    delivery_address: str = Field(..., min_length=2, max_length=240)
    delivery_lat: float = Field(..., ge=-90, le=90)
    delivery_lng: float = Field(..., ge=-180, le=180)
    order_type: str = Field("Food", pattern="^(Food|Hospitality|Event)$")
    priority: str = Field("Normal", pattern="^(Normal|High|Urgent)$")
    notes: Optional[str] = ""
    auto_assign: bool = True


class OrderUpdate(BaseModel):
    customer_name: Optional[str] = Field(None, min_length=2, max_length=120)
    customer_contact: Optional[str] = Field(None, min_length=6, max_length=40)
    pickup_location: Optional[str] = Field(None, min_length=2, max_length=200)
    pickup_lat: Optional[float] = Field(None, ge=-90, le=90)
    pickup_lng: Optional[float] = Field(None, ge=-180, le=180)
    delivery_address: Optional[str] = Field(None, min_length=2, max_length=240)
    delivery_lat: Optional[float] = Field(None, ge=-90, le=90)
    delivery_lng: Optional[float] = Field(None, ge=-180, le=180)
    order_type: Optional[str] = Field(None, pattern="^(Food|Hospitality|Event)$")
    priority: Optional[str] = Field(None, pattern="^(Normal|High|Urgent)$")
    status: Optional[str] = Field(None, pattern="^(Pending|Assigned|In Transit|Delivered|Cancelled)$")
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    order_code: str
    customer_name: str
    customer_contact: str
    pickup_location: str
    pickup_lat: float
    pickup_lng: float
    delivery_address: str
    delivery_lat: float
    delivery_lng: float
    order_type: str
    priority: str
    status: str
    notes: Optional[str] = ""
    assigned_rider_id: Optional[int] = None
    assigned_rider_name: Optional[str] = None
    estimated_time_min: Optional[float] = None
    actual_time_min: Optional[float] = None
    distance_km: Optional[float] = None
    created_at: datetime
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


# --- Assignment Engine ---
class RiderRecommendation(BaseModel):
    rider_id: int
    rider_code: str
    name: str
    phone: str
    vehicle_type: str
    current_location_name: str
    current_lat: float
    current_lng: float
    availability_status: str
    current_workload: int
    max_workload: int
    rating: float
    distance_to_pickup_km: float
    pickup_to_delivery_km: float
    total_distance_km: float
    eta_to_pickup_min: float
    estimated_delivery_min: float
    distance_score: float
    eta_score: float
    workload_score: float
    rating_score: float
    suitability_score: float
    rank: int
    explanation: str


class RecommendationResponse(BaseModel):
    order_id: int
    order_code: str
    priority: str
    order_type: str
    pickup_location: str
    delivery_address: str
    eligible_count: int
    filtered_out_count: int
    weights_used: dict
    top_recommendations: List[RiderRecommendation]


class ManualAssignRequest(BaseModel):
    order_id: int
    rider_id: int
    reason: Optional[str] = "Manual admin override"


class AssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    order_id: int
    order_code: Optional[str] = None
    rider_id: Optional[int] = None
    rider_name: Optional[str] = None
    rider_code: Optional[str] = None
    pickup_location: Optional[str] = None
    delivery_address: Optional[str] = None
    order_type: Optional[str] = None
    priority: Optional[str] = None
    distance_km: float
    eta_minutes: float
    suitability_score: float
    distance_score: float
    eta_score: float
    workload_score: float
    rating_score: float
    assignment_method: str
    explanation: str
    status: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None


# --- Notifications ---
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    message: str
    category: str
    is_read: bool
    related_order_code: Optional[str] = None
    created_at: datetime


# --- Settings ---
class SettingsUpdate(BaseModel):
    weight_distance: Optional[float] = Field(None, ge=0.0, le=1.0)
    weight_eta: Optional[float] = Field(None, ge=0.0, le=1.0)
    weight_workload: Optional[float] = Field(None, ge=0.0, le=1.0)
    weight_rating: Optional[float] = Field(None, ge=0.0, le=1.0)
    avg_speed_kmh: Optional[float] = Field(None, ge=5.0, le=80.0)
    max_workload: Optional[int] = Field(None, ge=1, le=10)
    auto_assign_enabled: Optional[bool] = None
    simulation_enabled: Optional[bool] = None
    priority_boost_urgent: Optional[float] = Field(None, ge=1.0, le=2.0)
    priority_boost_high: Optional[float] = Field(None, ge=1.0, le=2.0)
    priority_boost_normal: Optional[float] = Field(None, ge=0.5, le=1.5)
    theme_mode: Optional[str] = Field(None, pattern="^(light|dark)$")


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    weight_distance: float
    weight_eta: float
    weight_workload: float
    weight_rating: float
    avg_speed_kmh: float
    max_workload: int
    auto_assign_enabled: bool
    simulation_enabled: bool
    priority_boost_urgent: float
    priority_boost_high: float
    priority_boost_normal: float
    theme_mode: str
    updated_at: datetime
