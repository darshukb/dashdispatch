from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Rider, Notification
from ..schemas import RiderCreate, RiderUpdate, RiderStatusToggle, RiderResponse
from ..websocket_manager import manager

router = APIRouter(prefix="/api/riders", tags=["Riders"])


def _generate_rider_code(db: Session) -> str:
    last = db.query(Rider).order_by(Rider.id.desc()).first()
    num = 111 if not last else max(111, 101 + last.id + 1)
    code = f"RDR-{num}"
    while db.query(Rider).filter(Rider.rider_code == code).first():
        num += 1
        code = f"RDR-{num}"
    return code


@router.get("", response_model=List[RiderResponse])
def list_riders(
    status: Optional[str] = Query(None),
    vehicle_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Rider)
    if status and status != "All":
        q = q.filter(Rider.availability_status == status)
    if vehicle_type and vehicle_type != "All":
        q = q.filter(Rider.vehicle_type == vehicle_type)
    if search:
        s = f"%{search.strip()}%"
        q = q.filter(
            (Rider.name.ilike(s))
            | (Rider.rider_code.ilike(s))
            | (Rider.current_location_name.ilike(s))
        )
    return q.order_by(Rider.id.asc()).all()


@router.post("", response_model=RiderResponse, status_code=201)
async def create_rider(payload: RiderCreate, db: Session = Depends(get_db)):
    rider = Rider(
        rider_code=_generate_rider_code(db),
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        vehicle_type=payload.vehicle_type,
        current_lat=payload.current_lat,
        current_lng=payload.current_lng,
        current_location_name=payload.current_location_name.strip(),
        availability_status=payload.availability_status,
        max_workload=payload.max_workload,
        rating=payload.rating,
        speed_kmh=payload.speed_kmh,
    )
    db.add(rider)
    db.commit()
    db.refresh(rider)

    db.add(
        Notification(
            title="New Rider Onboarded",
            message=f"{rider.name} ({rider.rider_code}) joined the fleet at {rider.current_location_name}.",
            category="rider",
        )
    )
    db.commit()
    await manager.broadcast("rider_updated", {"rider_id": rider.id})
    return rider


@router.put("/{rider_id}", response_model=RiderResponse)
async def update_rider(rider_id: int, payload: RiderUpdate, db: Session = Depends(get_db)):
    rider = db.query(Rider).filter(Rider.id == rider_id).first()
    if not rider:
        raise HTTPException(status_code=404, detail="Rider not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rider, field, value)
    db.commit()
    db.refresh(rider)
    await manager.broadcast("rider_updated", {"rider_id": rider.id})
    return rider


@router.patch("/{rider_id}/status", response_model=RiderResponse)
async def toggle_rider_status(rider_id: int, payload: RiderStatusToggle, db: Session = Depends(get_db)):
    rider = db.query(Rider).filter(Rider.id == rider_id).first()
    if not rider:
        raise HTTPException(status_code=404, detail="Rider not found")
    old_status = rider.availability_status
    rider.availability_status = payload.availability_status
    db.commit()
    db.refresh(rider)

    db.add(
        Notification(
            title="Rider Availability Changed",
            message=f"{rider.name} ({rider.rider_code}) changed status from {old_status} to {rider.availability_status}.",
            category="rider",
        )
    )
    db.commit()
    await manager.broadcast("rider_updated", {"rider_id": rider.id, "status": rider.availability_status})
    return rider


@router.delete("/{rider_id}", status_code=204)
async def delete_rider(rider_id: int, db: Session = Depends(get_db)):
    rider = db.query(Rider).filter(Rider.id == rider_id).first()
    if not rider:
        raise HTTPException(status_code=404, detail="Rider not found")
    if rider.current_workload > 0:
        raise HTTPException(
            status_code=400,
            detail="Cannot remove a rider who currently has active deliveries. Complete or reassign their orders first.",
        )
    db.delete(rider)
    db.commit()
    await manager.broadcast("rider_updated", {"rider_id": rider_id, "deleted": True})
    return None
