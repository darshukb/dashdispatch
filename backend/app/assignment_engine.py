"""
DashDispatch Intelligent Nearest-Rider Assignment Engine.

Uses the Haversine formula to compute great-circle geographical distance
and scores eligible riders using a configurable weighted multi-criteria model:
  - Distance to Pickup:        40% (default)
  - Estimated Arrival Time:    30% (default)
  - Availability & Workload:   20% (default)
  - Performance Rating:        10% (default)
"""

import math
from datetime import datetime, timezone
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session

from .models import Rider, Order, Assignment, Notification, AppSettings

EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Calculate the great-circle distance in kilometers between two lat/lng points."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(EARTH_RADIUS_KM * c, 2)


def get_or_create_settings(db: Session) -> AppSettings:
    settings = db.query(AppSettings).first()
    if not settings:
        settings = AppSettings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def estimate_eta_minutes(distance_km: float, speed_kmh: float, current_workload: int, priority: str) -> float:
    """
    Estimate arrival time in minutes combining:
    - Travel time from road-adjusted distance (1.28x urban winding factor)
    - Pickup/handoff buffer
    - Minor queue delay per active workload task
    - Priority dispatch fast-lane factor
    """
    effective_speed = max(8.0, speed_kmh or 28.0)
    road_distance = distance_km * 1.28
    travel_min = (road_distance / effective_speed) * 60.0
    handoff_buffer = 3.0
    workload_delay = current_workload * 2.5
    priority_factor = 0.88 if priority == "Urgent" else (0.94 if priority == "High" else 1.0)
    return round(max(2.0, (travel_min + handoff_buffer + workload_delay) * priority_factor), 1)


def check_conflict(db: Session, rider: Rider, order: Order) -> Tuple[bool, str]:
    """Check database-level active assignments for conflicts."""
    active_assignments = (
        db.query(Assignment)
        .filter(
            Assignment.rider_id == rider.id,
            Assignment.status == "Active",
            Assignment.order_id != order.id,
        )
        .all()
    )
    if rider.availability_status == "Offline":
        return True, "Rider is offline"
    if len(active_assignments) >= rider.max_workload:
        return True, f"Rider has reached max active deliveries ({len(active_assignments)}/{rider.max_workload})"

    # Check if rider already has an Urgent or Event active order
    for active in active_assignments:
        other_order = active.order
        if other_order and order.priority == "Urgent" and other_order.priority == "Urgent":
            return True, f"Conflict: rider is already handling Urgent order {other_order.order_code}"
        if other_order and order.order_type == "Event" and other_order.order_type == "Event":
            return True, f"Conflict: rider is already dedicated to Event order {other_order.order_code}"
    return False, ""


def score_candidates(
    db: Session,
    order: Order,
    top_n: int = 3,
) -> dict:
    """
    Evaluate all riders in the database against the given order.
    Returns metadata and top ranked eligible candidates with detailed breakdowns & explanations.
    """
    settings = get_or_create_settings(db)
    riders = db.query(Rider).all()

    w_dist = settings.weight_distance
    w_eta = settings.weight_eta
    w_work = settings.weight_workload
    w_rate = settings.weight_rating

    # Normalize weights safely in case custom values don't sum strictly to 1.0
    total_w = w_dist + w_eta + w_work + w_rate
    if total_w <= 0:
        w_dist, w_eta, w_work, w_rate = 0.40, 0.30, 0.20, 0.10
        total_w = 1.0
    w_dist /= total_w
    w_eta /= total_w
    w_work /= total_w
    w_rate /= total_w

    pickup_to_delivery = haversine_km(
        order.pickup_lat, order.pickup_lng, order.delivery_lat, order.delivery_lng
    )

    eligible_raw = []
    filtered_out = 0

    for rider in riders:
        has_conflict, _ = check_conflict(db, rider, order)
        if has_conflict:
            filtered_out += 1
            continue

        dist_to_pickup = haversine_km(
            rider.current_lat, rider.current_lng, order.pickup_lat, order.pickup_lng
        )
        eta_to_pickup = estimate_eta_minutes(
            dist_to_pickup, rider.speed_kmh or settings.avg_speed_kmh, rider.current_workload, order.priority
        )
        trip_eta = estimate_eta_minutes(
            pickup_to_delivery, rider.speed_kmh or settings.avg_speed_kmh, 0, order.priority
        )
        estimated_delivery_min = round(eta_to_pickup + trip_eta, 1)

        # Component scores (0 to 100)
        # Distance score: 100 at 0 km, decays smoothly down to 0 at >= 15 km
        distance_score = max(0.0, min(100.0, (1.0 - (dist_to_pickup / 15.0)) * 100.0))

        # ETA score: 100 at <= 4 min, decays smoothly down to 0 at >= 45 min
        eta_score = max(0.0, min(100.0, (1.0 - ((eta_to_pickup - 2.0) / 43.0)) * 100.0))

        # Availability & workload score
        cap = max(1, rider.max_workload)
        load_ratio = rider.current_workload / cap
        availability_bonus = 100.0 if rider.availability_status == "Available" else 72.0
        workload_score = max(0.0, min(100.0, availability_bonus * (1.0 - 0.65 * load_ratio)))

        # Rating score: maps 1.0..5.0 -> 0..100
        rating_score = max(0.0, min(100.0, ((rider.rating - 1.0) / 4.0) * 100.0))

        # Priority multiplier effect for display transparency
        base_score = (
            distance_score * w_dist
            + eta_score * w_eta
            + workload_score * w_work
            + rating_score * w_rate
        )
        # Slight bonus for dedicated idle riders on Urgent/Event orders
        if order.priority == "Urgent" and rider.current_workload == 0:
            base_score = min(100.0, base_score + 4.0)
        if order.order_type == "Event" and rider.vehicle_type == "Van":
            base_score = min(100.0, base_score + 5.0)

        suitability_score = round(base_score, 1)

        reasons = []
        if dist_to_pickup <= 2.0:
            reasons.append(f"very close to pickup ({dist_to_pickup:.2f} km)")
        else:
            reasons.append(f"{dist_to_pickup:.2f} km from pickup")
        reasons.append(f"~{eta_to_pickup:.0f} min ETA")
        if rider.current_workload == 0:
            reasons.append("zero active load")
        else:
            reasons.append(f"{rider.current_workload}/{rider.max_workload} active tasks")
        if rider.rating >= 4.7:
            reasons.append(f"top-rated ({rider.rating:.1f}★)")
        if order.order_type == "Event" and rider.vehicle_type == "Van":
            reasons.append("van suited for Event logistics")

        explanation = (
            f"Selected for being {', '.join(reasons)}. "
            f"Weighted score {suitability_score}/100 "
            f"(Dist {distance_score:.0f}×{int(round(w_dist*100))}%, "
            f"ETA {eta_score:.0f}×{int(round(w_eta*100))}%, "
            f"Load {workload_score:.0f}×{int(round(w_work*100))}%, "
            f"Rating {rating_score:.0f}×{int(round(w_rate*100))}%)."
        )

        eligible_raw.append(
            {
                "rider_id": rider.id,
                "rider_code": rider.rider_code,
                "name": rider.name,
                "phone": rider.phone,
                "vehicle_type": rider.vehicle_type,
                "current_location_name": rider.current_location_name,
                "current_lat": rider.current_lat,
                "current_lng": rider.current_lng,
                "availability_status": rider.availability_status,
                "current_workload": rider.current_workload,
                "max_workload": rider.max_workload,
                "rating": round(rider.rating, 2),
                "distance_to_pickup_km": dist_to_pickup,
                "pickup_to_delivery_km": pickup_to_delivery,
                "total_distance_km": round(dist_to_pickup + pickup_to_delivery, 2),
                "eta_to_pickup_min": eta_to_pickup,
                "estimated_delivery_min": estimated_delivery_min,
                "distance_score": round(distance_score, 1),
                "eta_score": round(eta_score, 1),
                "workload_score": round(workload_score, 1),
                "rating_score": round(rating_score, 1),
                "suitability_score": suitability_score,
                "explanation": explanation,
            }
        )

    # Sort highest suitability score first, break ties by shortest distance
    eligible_raw.sort(key=lambda r: (-r["suitability_score"], r["distance_to_pickup_km"]))

    top_list = []
    for idx, item in enumerate(eligible_raw[:top_n], start=1):
        item["rank"] = idx
        top_list.append(item)

    return {
        "order_id": order.id,
        "order_code": order.order_code,
        "priority": order.priority,
        "order_type": order.order_type,
        "pickup_location": order.pickup_location,
        "delivery_address": order.delivery_address,
        "eligible_count": len(eligible_raw),
        "filtered_out_count": filtered_out,
        "weights_used": {
            "distance": round(w_dist, 2),
            "eta": round(w_eta, 2),
            "workload": round(w_work, 2),
            "rating": round(w_rate, 2),
        },
        "top_recommendations": top_list,
    }


def perform_assignment(
    db: Session,
    order: Order,
    rider_id: Optional[int] = None,
    method: str = "Auto",
    override_reason: Optional[str] = None,
) -> Tuple[Optional[Assignment], Optional[str]]:
    """
    Assign a rider to an order (either automatically using the top-scored rider
    or manually via admin override). Handles reassigning safely if already assigned.
    """
    if order.status in ("Delivered", "Cancelled"):
        return None, f"Cannot assign order {order.order_code} because it is {order.status}."

    scoring = score_candidates(db, order, top_n=50)
    chosen = None

    if rider_id is not None:
        rider = db.query(Rider).filter(Rider.id == rider_id).first()
        if not rider:
            return None, "Selected rider not found."
        # Find scored metrics even if rider was near capacity for manual override
        for cand in scoring["top_recommendations"]:
            if cand["rider_id"] == rider_id:
                chosen = cand
                break
        if chosen is None:
            # Compute fallback metrics for manual override
            dist_to_pickup = haversine_km(
                rider.current_lat, rider.current_lng, order.pickup_lat, order.pickup_lng
            )
            pickup_to_delivery = haversine_km(
                order.pickup_lat, order.pickup_lng, order.delivery_lat, order.delivery_lng
            )
            eta_pickup = estimate_eta_minutes(dist_to_pickup, rider.speed_kmh, rider.current_workload, order.priority)
            trip_eta = estimate_eta_minutes(pickup_to_delivery, rider.speed_kmh, 0, order.priority)
            chosen = {
                "rider_id": rider.id,
                "distance_to_pickup_km": dist_to_pickup,
                "total_distance_km": round(dist_to_pickup + pickup_to_delivery, 2),
                "eta_to_pickup_min": eta_pickup,
                "estimated_delivery_min": round(eta_pickup + trip_eta, 1),
                "distance_score": round(max(0.0, (1.0 - dist_to_pickup / 15.0) * 100.0), 1),
                "eta_score": round(max(0.0, (1.0 - (eta_pickup - 2.0) / 43.0) * 100.0), 1),
                "workload_score": 50.0,
                "rating_score": round(((rider.rating - 1.0) / 4.0) * 100.0, 1),
                "suitability_score": 60.0,
                "explanation": f"Manual override by admin. {override_reason or 'Prioritized dispatch.'}",
            }
        else:
            if method == "Manual Override":
                chosen["explanation"] = f"Manual override by admin ({override_reason or 'Admin selection'}). " + chosen["explanation"]
    else:
        if not scoring["top_recommendations"]:
            # Notify about unassigned order
            notif = Notification(
                title="No Rider Available",
                message=f"Order {order.order_code} ({order.priority}) could not be auto-assigned. All riders are offline or at capacity.",
                category="warning",
                related_order_code=order.order_code,
            )
            db.add(notif)
            db.commit()
            return None, "No eligible available riders found."
        chosen = scoring["top_recommendations"][0]

    new_rider = db.query(Rider).filter(Rider.id == chosen["rider_id"]).first()
    if not new_rider:
        return None, "Target rider does not exist."

    # Release previous rider if reassigning
    previous_active = (
        db.query(Assignment)
        .filter(Assignment.order_id == order.id, Assignment.status == "Active")
        .all()
    )
    for prev in previous_active:
        prev.status = "Reassigned"
        prev.completed_at = datetime.now(timezone.utc)
        if prev.rider_id and prev.rider_id != new_rider.id:
            old_rider = db.query(Rider).filter(Rider.id == prev.rider_id).first()
            if old_rider:
                old_rider.current_workload = max(0, old_rider.current_workload - 1)
                if old_rider.active_order_id == order.id:
                    old_rider.active_order_id = None
                    old_rider.active_target_lat = None
                    old_rider.active_target_lng = None
                if old_rider.current_workload == 0 and old_rider.availability_status == "Busy":
                    old_rider.availability_status = "Available"

    # Update order
    now = datetime.now(timezone.utc)
    order.assigned_rider_id = new_rider.id
    order.status = "Assigned"
    order.distance_km = chosen["total_distance_km"]
    order.estimated_time_min = chosen["estimated_delivery_min"]
    order.assigned_at = now

    # Update rider workload & simulation target (move toward pickup first)
    if not any(p.rider_id == new_rider.id for p in previous_active):
        new_rider.current_workload += 1
    new_rider.availability_status = "Busy"
    new_rider.active_order_id = order.id
    new_rider.active_target_lat = order.pickup_lat
    new_rider.active_target_lng = order.pickup_lng

    assignment = Assignment(
        order_id=order.id,
        rider_id=new_rider.id,
        distance_km=chosen["total_distance_km"],
        eta_minutes=chosen["estimated_delivery_min"],
        suitability_score=chosen["suitability_score"],
        distance_score=chosen["distance_score"],
        eta_score=chosen["eta_score"],
        workload_score=chosen["workload_score"],
        rating_score=chosen["rating_score"],
        assignment_method=method,
        explanation=chosen["explanation"],
        status="Active",
        assigned_at=now,
    )
    db.add(assignment)

    notif = Notification(
        title=f"Rider Assigned ({method})",
        message=(
            f"{new_rider.name} ({new_rider.rider_code}) assigned to {order.order_code} "
            f"• {chosen['distance_to_pickup_km']} km to pickup • Score {chosen['suitability_score']}/100."
        ),
        category="assignment",
        related_order_code=order.order_code,
    )
    db.add(notif)
    db.commit()
    db.refresh(assignment)
    return assignment, None
