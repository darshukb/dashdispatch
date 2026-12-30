from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, Assignment
from ..schemas import (
    RecommendationResponse,
    ManualAssignRequest,
    AssignmentResponse,
)
from ..assignment_engine import score_candidates, perform_assignment
from ..websocket_manager import manager

router = APIRouter(prefix="/api/assignments", tags=["Assignment Engine"])


def serialize_assignment(a: Assignment) -> dict:
    return {
        "id": a.id,
        "order_id": a.order_id,
        "order_code": a.order.order_code if a.order else None,
        "rider_id": a.rider_id,
        "rider_name": a.rider.name if a.rider else "Unassigned",
        "rider_code": a.rider.rider_code if a.rider else None,
        "pickup_location": a.order.pickup_location if a.order else None,
        "delivery_address": a.order.delivery_address if a.order else None,
        "order_type": a.order.order_type if a.order else None,
        "priority": a.order.priority if a.order else None,
        "distance_km": a.distance_km,
        "eta_minutes": a.eta_minutes,
        "suitability_score": a.suitability_score,
        "distance_score": a.distance_score,
        "eta_score": a.eta_score,
        "workload_score": a.workload_score,
        "rating_score": a.rating_score,
        "assignment_method": a.assignment_method,
        "explanation": a.explanation,
        "status": a.status,
        "assigned_at": a.assigned_at,
        "completed_at": a.completed_at,
    }


@router.get("/recommendations/{order_id}", response_model=RecommendationResponse)
def get_recommendations(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return score_candidates(db, order, top_n=3)


@router.post("/auto/{order_id}", response_model=AssignmentResponse)
async def auto_assign(order_id: int, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    assignment, error = perform_assignment(db, order, method="Auto")
    if error or not assignment:
        raise HTTPException(status_code=400, detail=error or "Auto-assignment failed")
    await manager.broadcast(
        "assignment_created",
        {
            "order_id": order.id,
            "order_code": order.order_code,
            "rider_id": assignment.rider_id,
            "method": "Auto",
            "score": assignment.suitability_score,
        },
    )
    return serialize_assignment(assignment)


@router.post("/manual", response_model=AssignmentResponse)
async def manual_assign(payload: ManualAssignRequest, db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == payload.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    assignment, error = perform_assignment(
        db,
        order,
        rider_id=payload.rider_id,
        method="Manual Override",
        override_reason=payload.reason,
    )
    if error or not assignment:
        raise HTTPException(status_code=400, detail=error or "Manual assignment failed")
    await manager.broadcast(
        "assignment_created",
        {
            "order_id": order.id,
            "order_code": order.order_code,
            "rider_id": assignment.rider_id,
            "method": "Manual Override",
            "score": assignment.suitability_score,
        },
    )
    return serialize_assignment(assignment)


@router.post("/auto-assign-all")
async def auto_assign_all_pending(db: Session = Depends(get_db)):
    pending_orders = (
        db.query(Order)
        .filter(Order.status == "Pending")
        .all()
    )
    # Process Urgent first, then High, then Normal
    prio_rank = {"Urgent": 0, "High": 1, "Normal": 2}
    pending_orders.sort(key=lambda o: (prio_rank.get(o.priority, 3), o.created_at))

    assigned = []
    failed = []
    for order in pending_orders:
        assignment, error = perform_assignment(db, order, method="Auto")
        if assignment:
            assigned.append(order.order_code)
        else:
            failed.append({"order_code": order.order_code, "reason": error})

    await manager.broadcast("batch_assigned", {"assigned": assigned, "failed": len(failed)})
    return {"assigned_count": len(assigned), "assigned_orders": assigned, "failed": failed}


@router.get("/history", response_model=List[AssignmentResponse])
def get_assignment_history(db: Session = Depends(get_db)):
    records = db.query(Assignment).order_by(Assignment.assigned_at.desc()).all()
    return [serialize_assignment(a) for a in records]
