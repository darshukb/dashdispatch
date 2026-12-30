import csv
import io
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, Rider, Assignment, DeliveryHistory

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/summary")
def get_analytics_summary(db: Session = Depends(get_db)):
    history = db.query(DeliveryHistory).all()
    riders = db.query(Rider).all()
    orders = db.query(Order).all()
    assignments = db.query(Assignment).all()

    now = datetime.now(timezone.utc)

    # Daily orders (last 7 days)
    daily_map = defaultdict(lambda: {"orders": 0, "delivered": 0, "cancelled": 0})
    for h in history:
        d_key = h.completed_at.date().isoformat()
        daily_map[d_key]["orders"] += 1
        if h.status == "Delivered":
            daily_map[d_key]["delivered"] += 1
        elif h.status == "Cancelled":
            daily_map[d_key]["cancelled"] += 1
    for o in orders:
        d_key = o.created_at.date().isoformat()
        daily_map[d_key]["orders"] += 1
        if o.status == "Delivered":
            daily_map[d_key]["delivered"] += 1
        elif o.status == "Cancelled":
            daily_map[d_key]["cancelled"] += 1

    daily_orders = []
    for i in range(6, -1, -1):
        d = (now - timedelta(days=i)).date()
        k = d.isoformat()
        daily_orders.append(
            {
                "date": d.strftime("%b %d"),
                "orders": daily_map[k]["orders"],
                "delivered": daily_map[k]["delivered"],
                "cancelled": daily_map[k]["cancelled"],
            }
        )

    # Weekly deliveries (last 4 weeks)
    weekly_deliveries = []
    for w in range(3, -1, -1):
        start = now - timedelta(days=(w + 1) * 7)
        end = now - timedelta(days=w * 7)
        count = sum(
            1 for h in history if start <= h.completed_at.replace(tzinfo=timezone.utc if h.completed_at.tzinfo is None else h.completed_at.tzinfo) < end and h.status == "Delivered"
        )
        weekly_deliveries.append({"week": f"Week {4 - w}", "deliveries": count})

    # Monthly performance by order type
    type_counts = defaultdict(int)
    for h in history:
        type_counts[h.order_type] += 1
    for o in orders:
        type_counts[o.order_type] += 1
    order_type_breakdown = [
        {"name": k, "value": v} for k, v in type_counts.items()
    ]

    # Rider performance comparison
    rider_perf = [
        {
            "name": r.name.split()[0],
            "full_name": r.name,
            "completed": r.completed_deliveries,
            "rating": r.rating,
            "workload": r.current_workload,
        }
        for r in sorted(riders, key=lambda x: -x.completed_deliveries)[:8]
    ]

    # Average assignment time (seconds -> mock/computed from created_at -> assigned_at)
    assign_diffs = []
    for o in orders:
        if o.assigned_at and o.created_at:
            c = o.created_at.replace(tzinfo=timezone.utc) if o.created_at.tzinfo is None else o.created_at
            a = o.assigned_at.replace(tzinfo=timezone.utc) if o.assigned_at.tzinfo is None else o.assigned_at
            diff_sec = max(1.2, (a - c).total_seconds())
            assign_diffs.append(min(diff_sec, 600.0))
    avg_assignment_sec = round(sum(assign_diffs) / len(assign_diffs), 1) if assign_diffs else 4.2

    delivered_total = sum(1 for h in history if h.status == "Delivered") + sum(1 for o in orders if o.status == "Delivered")
    cancelled_total = sum(1 for h in history if h.status == "Cancelled") + sum(1 for o in orders if o.status == "Cancelled")
    completion_pct = round((delivered_total / max(1, delivered_total + cancelled_total)) * 100.0, 1)

    unassigned_orders = [
        {"order_code": o.order_code, "priority": o.priority, "order_type": o.order_type}
        for o in orders
        if o.status == "Pending"
    ]
    unassigned_by_priority = defaultdict(int)
    for u in unassigned_orders:
        unassigned_by_priority[u["priority"]] += 1

    auto_count = sum(1 for a in assignments if a.assignment_method == "Auto")
    manual_count = sum(1 for a in assignments if a.assignment_method != "Auto")

    return {
        "daily_orders": daily_orders,
        "weekly_deliveries": weekly_deliveries,
        "order_type_breakdown": order_type_breakdown,
        "rider_performance": rider_perf,
        "avg_assignment_time_sec": avg_assignment_sec,
        "completion_percentage": completion_pct,
        "total_completed": delivered_total,
        "total_cancelled": cancelled_total,
        "unassigned_count": len(unassigned_orders),
        "unassigned_by_priority": [
            {"priority": p, "count": unassigned_by_priority[p]} for p in ("Urgent", "High", "Normal")
        ],
        "assignment_methods": [
            {"name": "Auto Engine", "value": auto_count},
            {"name": "Manual Override", "value": manual_count},
        ],
    }


@router.get("/export/csv")
def export_report_csv(db: Session = Depends(get_db)):
    history = db.query(DeliveryHistory).order_by(DeliveryHistory.completed_at.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Order Code",
            "Rider Name",
            "Order Type",
            "Priority",
            "Pickup Location",
            "Delivery Address",
            "Distance (km)",
            "Estimated Time (min)",
            "Actual Time (min)",
            "Assignment Method",
            "Status",
            "Completed At",
        ]
    )
    for h in history:
        writer.writerow(
            [
                h.order_code,
                h.rider_name,
                h.order_type,
                h.priority,
                h.pickup_location,
                h.delivery_address,
                h.distance_km,
                h.estimated_time_min,
                h.actual_time_min,
                h.assignment_method,
                h.status,
                h.completed_at.isoformat(),
            ]
        )
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=dashdispatch_delivery_report.csv"},
    )
