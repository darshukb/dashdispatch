from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, Rider, Assignment, DeliveryHistory, Notification
from ..schemas import OrderCreate, OrderUpdate, OrderResponse
from ..assignment_engine import perform_assignment, haversine_km
from ..websocket_manager import manager

router = APIRouter(prefix="/api/orders", tags=["Orders"])


def serialize_order(order: Order) -> dict:
    return {
        "id": order.id,
        "order_code": order.order_code,
        "customer_name": order.customer_name,
        "customer_contact": order.customer_contact,
        "pickup_location": order.pickup_location,
        "pickup_lat": order.pickup_lat,
        "pickup_lng": order.pickup_lng,
        "delivery_address": order.delivery_address,
        "delivery_lat": order.delivery_lat,
        "delivery_lng": order.delivery_lng,
        "order_type": order.order_type,
        "priority": order.priority,
        "status": order.status,
        "notes": order.notes or "",
        "assigned_rider_id": order.assigned_rider_id,
        "assigned_rider_name": order.assigned_rider.name if order.assigned_rider else None,
        "estimated_time_min": order.estimated_time_min,
        "actual_time_min": order.actual_time_min,
        "distance_km": order.distance_km,
        "created_at": order.created_at,
        "assigned_at": order.assigned_at,
        "completed_at": order.completed_at,
    }


def _generate_order_code(db: Session) -> str:
    last = db.query(Order).order_by(Order.id.desc()).first()
    next_num = 2047 if not last else max(2047, 2040 + last.id + 1)
    code = f"ORD-{next_num}"
    while db.query(Order).filter(Order.order_code == code).first():
        next_num += 1
        code = f"ORD-{next_num}"
    return code


@router.get("", response_model=List[OrderResponse])
def list_orders(
    status: Optional[str] = Query(None),
    order_type: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Order)
    if status and status != "All":
        q = q.filter(Order.status == status)
    if order_type and order_type != "All":
        q = q.filter(Order.order_type == order_type)
    if priority and priority != "All":
        q = q.filter(Order.priority == priority)
    if search:
        s = f"%{search.strip()}%"
        q = q.filter(
            (Order.order_code.ilike(s))
            | (Order.customer_name.ilike(s))
            | (Order.pickup_location.ilike(s))
            | (Order.delivery_address.ilike(s))
        )
    orders = q.order_by(Order.created_at.desc()).all()
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return serialize_order(order)


@router.post("", response_model=OrderResponse, status_code=201)
async def create_order(payload: OrderCreate, db: Session = Depends(get_db)):
    code = _generate_order_code(db)
    order = Order(
        order_code=code,
        customer_name=payload.customer_name.strip(),
        customer_contact=payload.customer_contact.strip(),
        pickup_location=payload.pickup_location.strip(),
        pickup_lat=payload.pickup_lat,
        pickup_lng=payload.pickup_lng,
        delivery_address=payload.delivery_address.strip(),
        delivery_lat=payload.delivery_lat,
        delivery_lng=payload.delivery_lng,
        order_type=payload.order_type,
        priority=payload.priority,
        status="Pending",
        notes=(payload.notes or "").strip(),
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    db.add(
        Notification(
            title=f"New {order.priority} {order.order_type} Order",
            message=f"Order {order.order_code} created for {order.customer_name} ({order.pickup_location} → {order.delivery_address}).",
            category="order",
            related_order_code=order.order_code,
        )
    )
    db.commit()

    if payload.auto_assign:
        perform_assignment(db, order, method="Auto")
        db.refresh(order)

    await manager.broadcast("order_updated", {"order_id": order.id, "order_code": order.order_code, "status": order.status})
    return serialize_order(order)


@router.put("/{order_id}", response_model=OrderResponse)
async def update_order(order_id: int, payload: OrderUpdate, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    prev_status = order.status
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(order, field, value)

    if payload.status == "Delivered" and prev_status != "Delivered":
        await _finalize_delivery(db, order, "Delivered")
    elif payload.status == "Cancelled" and prev_status != "Cancelled":
        await _finalize_delivery(db, order, "Cancelled")
    else:
        db.commit()

    db.refresh(order)
    await manager.broadcast("order_updated", {"order_id": order.id, "order_code": order.order_code, "status": order.status})
    return serialize_order(order)


@router.post("/{order_id}/complete", response_model=OrderResponse)
async def complete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == "Delivered":
        return serialize_order(order)
    await _finalize_delivery(db, order, "Delivered")
    db.refresh(order)
    await manager.broadcast("order_updated", {"order_id": order.id, "order_code": order.order_code, "status": order.status})
    return serialize_order(order)


@router.post("/{order_id}/cancel", response_model=OrderResponse)
async def cancel_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status == "Cancelled":
        return serialize_order(order)
    await _finalize_delivery(db, order, "Cancelled")
    db.refresh(order)
    await manager.broadcast("order_updated", {"order_id": order.id, "order_code": order.order_code, "status": order.status})
    return serialize_order(order)


@router.delete("/{order_id}", status_code=204)
async def delete_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    # Release rider workload if active
    if order.assigned_rider_id and order.status in ("Assigned", "In Transit"):
        rider = db.query(Rider).filter(Rider.id == order.assigned_rider_id).first()
        if rider:
            rider.current_workload = max(0, rider.current_workload - 1)
            if rider.active_order_id == order.id:
                rider.active_order_id = None
                rider.active_target_lat = None
                rider.active_target_lng = None
            if rider.current_workload == 0 and rider.availability_status == "Busy":
                rider.availability_status = "Available"
    db.delete(order)
    db.commit()
    await manager.broadcast("order_updated", {"order_id": order_id, "deleted": True})
    return None


async def _finalize_delivery(db: Session, order: Order, final_status: str):
    now = datetime.now(timezone.utc)
    order.status = final_status
    order.completed_at = now

    rider_name = "Unassigned"
    rider_id = order.assigned_rider_id
    method = "Auto"

    active_assignments = (
        db.query(Assignment)
        .filter(Assignment.order_id == order.id, Assignment.status == "Active")
        .all()
    )
    for a in active_assignments:
        a.status = "Completed" if final_status == "Delivered" else "Cancelled"
        a.completed_at = now
        method = a.assignment_method

    if rider_id:
        rider = db.query(Rider).filter(Rider.id == rider_id).first()
        if rider:
            rider_name = rider.name
            rider.current_workload = max(0, rider.current_workload - 1)
            if rider.active_order_id == order.id:
                rider.active_order_id = None
                rider.active_target_lat = None
                rider.active_target_lng = None
            if rider.current_workload == 0 and rider.availability_status == "Busy":
                rider.availability_status = "Available"
            if final_status == "Delivered":
                rider.completed_deliveries += 1

    dist_km = order.distance_km or haversine_km(
        order.pickup_lat, order.pickup_lng, order.delivery_lat, order.delivery_lng
    )
    est_min = order.estimated_time_min or round(10 + dist_km * 2.9, 1)
    if final_status == "Delivered":
        if order.assigned_at:
            elapsed = (now - order.assigned_at).total_seconds() / 60.0
            actual_min = round(max(4.0, elapsed if elapsed > 3 else est_min * 0.96), 1)
        else:
            actual_min = est_min
        order.actual_time_min = actual_min
    else:
        actual_min = 0.0

    # Record in delivery history if not already present
    existing = db.query(DeliveryHistory).filter(DeliveryHistory.order_code == order.order_code).first()
    if not existing:
        db.add(
            DeliveryHistory(
                order_code=order.order_code,
                rider_id=rider_id,
                rider_name=rider_name,
                order_type=order.order_type,
                priority=order.priority,
                pickup_location=order.pickup_location,
                delivery_address=order.delivery_address,
                distance_km=round(dist_km, 2),
                estimated_time_min=round(est_min, 1),
                actual_time_min=actual_min,
                status=final_status,
                assignment_method=method,
                completed_at=now,
            )
        )

    db.add(
        Notification(
            title=f"Order {final_status}",
            message=(
                f"Order {order.order_code} marked as {final_status}"
                + (f" by {rider_name} in {actual_min} mins." if final_status == "Delivered" else ".")
            ),
            category="delivery" if final_status == "Delivered" else "warning",
            related_order_code=order.order_code,
        )
    )
    db.commit()
