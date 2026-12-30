import asyncio
import math
import random
from datetime import datetime, timezone
from .database import SessionLocal
from .models import Rider, Order, AppSettings
from .websocket_manager import manager


async def simulate_rider_movement():
    """
    Background loop that smoothly moves active riders along their delivery route
    (Pickup -> Delivery) and broadcasts simulated telemetry via WebSockets.
    Clearly tagged with tracking_mode='simulated'.
    """
    while True:
        await asyncio.sleep(3.5)
        db = SessionLocal()
        try:
            settings = db.query(AppSettings).first()
            if settings and not settings.simulation_enabled:
                continue

            riders = db.query(Rider).filter(Rider.availability_status != "Offline").all()
            rider_updates = []

            for rider in riders:
                if rider.active_order_id:
                    order = db.query(Order).filter(Order.id == rider.active_order_id).first()
                    if order and order.status in ("Assigned", "In Transit"):
                        # Choose target: pickup if Assigned, delivery if In Transit
                        target_lat = order.pickup_lat if order.status == "Assigned" else order.delivery_lat
                        target_lng = order.pickup_lng if order.status == "Assigned" else order.delivery_lng

                        dlat = target_lat - rider.current_lat
                        dlng = target_lng - rider.current_lng
                        dist = math.sqrt(dlat ** 2 + dlng ** 2)

                        step = 0.0022  # ~240m per tick
                        if dist <= step:
                            rider.current_lat = target_lat
                            rider.current_lng = target_lng
                            if order.status == "Assigned":
                                order.status = "In Transit"
                                rider.active_target_lat = order.delivery_lat
                                rider.active_target_lng = order.delivery_lng
                            else:
                                # Hover smoothly near destination until admin marks Delivered
                                rider.current_lat += random.uniform(-0.00015, 0.00015)
                                rider.current_lng += random.uniform(-0.00015, 0.00015)
                        else:
                            rider.current_lat = round(rider.current_lat + (dlat / dist) * step, 6)
                            rider.current_lng = round(rider.current_lng + (dlng / dist) * step, 6)
                else:
                    # Subtle idle patrol drift around current hub
                    rider.current_lat = round(rider.current_lat + random.uniform(-0.00025, 0.00025), 6)
                    rider.current_lng = round(rider.current_lng + random.uniform(-0.00025, 0.00025), 6)

                rider_updates.append(
                    {
                        "id": rider.id,
                        "rider_code": rider.rider_code,
                        "name": rider.name,
                        "current_lat": rider.current_lat,
                        "current_lng": rider.current_lng,
                        "availability_status": rider.availability_status,
                        "current_workload": rider.current_workload,
                        "active_order_id": rider.active_order_id,
                    }
                )

            db.commit()
            if rider_updates and manager.active_connections:
                await manager.broadcast(
                    "rider_locations",
                    {
                        "tracking_mode": "simulated",
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "riders": rider_updates,
                    },
                )
        except Exception:
            db.rollback()
        finally:
            db.close()
