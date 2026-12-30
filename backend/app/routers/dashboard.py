from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, Rider, DeliveryHistory, Notification

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_active_orders = db.query(Order).count()
    history_delivered = db.query(DeliveryHistory).filter(DeliveryHistory.status == "Delivered").count()
    history_cancelled = db.query(DeliveryHistory).filter(DeliveryHistory.status == "Cancelled").count()

    active_deliveries = db.query(Order).filter(Order.status.in_(["Assigned", "In Transit"])).count()
    pending_assignments = db.query(Order).filter(Order.status == "Pending").count()
    delivered_orders = db.query(Order).filter(Order.status == "Delivered").count()
    cancelled_orders = db.query(Order).filter(Order.status == "Cancelled").count()

    available_riders = db.query(Rider).filter(Rider.availability_status == "Available").count()
    busy_riders = db.query(Rider).filter(Rider.availability_status == "Busy").count()
    offline_riders = db.query(Rider).filter(Rider.availability_status == "Offline").count()
    total_riders = db.query(Rider).count()

    completed_total = history_delivered + delivered_orders
    cancelled_total = history_cancelled + cancelled_orders
    total_orders = total_active_orders + history_delivered + history_cancelled

    denominator = completed_total + cancelled_total
    success_rate = round((completed_total / denominator) * 100.0, 1) if denominator > 0 else 100.0

    # Average delivery time from DeliveryHistory + delivered orders
    hist_times = [
        h.actual_time_min
        for h in db.query(DeliveryHistory).filter(
            DeliveryHistory.status == "Delivered", DeliveryHistory.actual_time_min > 0
        ).all()
    ]
    order_times = [
        o.actual_time_min
        for o in db.query(Order).filter(
            Order.status == "Delivered", Order.actual_time_min.isnot(None)
        ).all()
    ]
    all_times = hist_times + order_times
    avg_delivery_time = round(sum(all_times) / len(all_times), 1) if all_times else 21.5

    # 7-day live delivery activity chart
    now = datetime.now(timezone.utc)
    activity = []
    for days_ago in range(6, -1, -1):
        day = (now - timedelta(days=days_ago)).date()
        label = day.strftime("%a")
        d_count = (
            db.query(DeliveryHistory)
            .filter(DeliveryHistory.completed_at >= datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc))
            .filter(DeliveryHistory.completed_at < datetime.combine(day + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc))
            .count()
        )
        # Include live orders created today
        if days_ago == 0:
            d_count += db.query(Order).filter(
                Order.created_at >= datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)
            ).count()
        activity.append(
            {
                "day": label,
                "date": day.isoformat(),
                "orders": d_count,
                "completed": max(0, d_count - (pending_assignments if days_ago == 0 else 0)),
            }
        )

    unread_notifications = db.query(Notification).filter(Notification.is_read == False).count()

    return {
        "total_orders": total_orders,
        "active_deliveries": active_deliveries,
        "available_riders": available_riders,
        "busy_riders": busy_riders,
        "offline_riders": offline_riders,
        "total_riders": total_riders,
        "completed_deliveries": completed_total,
        "pending_assignments": pending_assignments,
        "cancelled_orders": cancelled_total,
        "avg_delivery_time_min": avg_delivery_time,
        "delivery_success_rate": success_rate,
        "unread_notifications": unread_notifications,
        "activity_chart": activity,
    }
