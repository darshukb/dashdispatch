from datetime import datetime, timedelta, timezone
import random
from sqlalchemy.orm import Session

from .models import (
    Admin,
    Rider,
    Order,
    Assignment,
    DeliveryHistory,
    Notification,
    AppSettings,
)
from .auth import hash_password
from .assignment_engine import haversine_km


def seed_database(db: Session):
    """Populate realistic food, hospitality, and event logistics data if empty."""
    # Ensure default settings
    if not db.query(AppSettings).first():
        db.add(AppSettings())
        db.commit()

    # Ensure default admin account
    if not db.query(Admin).filter(Admin.email == "admin@dashdispatch.io").first():
        admin = Admin(
            name="Aarav Mehta",
            email="admin@dashdispatch.io",
            password_hash=hash_password("admin123"),
            role="Lead Dispatch Manager",
            phone="+91 98450 11223",
            avatar_initials="AM",
        )
        db.add(admin)
        db.commit()

    # Seed riders only if none exist
    if db.query(Rider).count() > 0:
        return

    now = datetime.now(timezone.utc)

    riders_data = [
        ("RDR-101", "Rohan Sharma", "+91 98451 22001", "Bike", 12.9716, 77.5946, "MG Road Hub", "Available", 0, 3, 148, 4.9, 32.0),
        ("RDR-102", "Priya Nair", "+91 98451 22002", "E-Scooter", 12.9784, 77.6408, "Indiranagar 100ft Rd", "Available", 0, 3, 124, 4.8, 28.0),
        ("RDR-103", "Vikram Patel", "+91 98451 22003", "Van", 12.9352, 77.6245, "Koramangala 4th Block", "Available", 0, 4, 210, 4.9, 26.0),
        ("RDR-104", "Ananya Reddy", "+91 98451 22004", "Bike", 12.9698, 77.6115, "Ulsoor Lake Point", "Available", 0, 3, 96, 4.7, 30.0),
        ("RDR-105", "Karthik Rao", "+91 98451 22005", "E-Scooter", 12.9279, 77.6271, "HSR Layout Sec 2", "Available", 0, 3, 132, 4.6, 27.0),
        ("RDR-106", "Sneha Kulkarni", "+91 98451 22006", "Bike", 12.9901, 77.5525, "Malleshwaram Circle", "Busy", 1, 3, 175, 4.8, 31.0),
        ("RDR-107", "Arjun Verma", "+91 98451 22007", "Van", 12.9592, 77.6974, "Marathahalli Bridge", "Available", 0, 4, 164, 4.7, 25.0),
        ("RDR-108", "Meera Iyer", "+91 98451 22008", "Bike", 12.9141, 77.6412, "BTM Layout Stage 2", "Busy", 1, 3, 118, 4.5, 29.0),
        ("RDR-109", "Devansh Joshi", "+91 98451 22009", "E-Scooter", 12.9569, 77.5806, "Shanti Nagar Hub", "Offline", 0, 3, 89, 4.4, 26.0),
        ("RDR-110", "Nisha Kapoor", "+91 98451 22010", "Bike", 13.0068, 77.5813, "Sadashivanagar", "Available", 0, 3, 142, 4.9, 30.0),
    ]

    riders = []
    for row in riders_data:
        r = Rider(
            rider_code=row[0],
            name=row[1],
            phone=row[2],
            vehicle_type=row[3],
            current_lat=row[4],
            current_lng=row[5],
            current_location_name=row[6],
            availability_status=row[7],
            current_workload=row[8],
            max_workload=row[9],
            completed_deliveries=row[10],
            rating=row[11],
            speed_kmh=row[12],
        )
        db.add(r)
        riders.append(r)
    db.commit()
    for r in riders:
        db.refresh(r)

    # Active & Pending sample orders across Food, Hospitality & Event
    orders_data = [
        ("ORD-2041", "Grand Taj Banquet", "+91 99001 10001", "Royal Orchid Kitchen, MG Road", 12.9735, 77.6062, "Palace Grounds Gate 3", 12.9988, 77.5921, "Event", "Urgent", "Pending", "VIP wedding catering desserts, keep chilled", None),
        ("ORD-2042", "Riya Deshmukh", "+91 99001 10002", "Truffles Bistro, Indiranagar", 12.9788, 77.6380, "Domlur Layout 2nd Stage", 12.9609, 77.6387, "Food", "High", "Pending", "Hot gourmet order, priority delivery", None),
        ("ORD-2043", "Oberoi Executive Suite", "+91 99001 10003", "Spice Route Kitchen, Lavelle Rd", 12.9712, 77.5998, "Oberoi Hotel Concierge, MG Rd", 12.9731, 77.6194, "Hospitality", "High", "Pending", "Room service hospitality tray", None),
        ("ORD-2044", "TechSummit Expo Hall", "+91 99001 10004", "Artisan Bakery, Koramangala", 12.9365, 77.6261, "Whitefield Convention Center", 12.9698, 77.7499, "Event", "Normal", "Pending", "150 boxed lunches for keynote break", None),
        ("ORD-2045", "Siddharth Malhotra", "+91 99001 10005", "MTR Heritage, Lalbagh Rd", 12.9552, 77.5855, "Malleshwaram 8th Cross", 12.9966, 77.5713, "Food", "Normal", "In Transit", "Deliver to security gate", riders[5].id),
        ("ORD-2046", "Zest Boutique Hotel", "+91 99001 10006", "FreshPress Cold Kitchen, HSR", 12.9121, 77.6446, "Silk Board Business Suites", 12.9176, 77.6238, "Hospitality", "High", "Assigned", "Welcome hospitality hampers for guests", riders[7].id),
    ]

    for idx, row in enumerate(orders_data):
        dist = haversine_km(row[4], row[5], row[7], row[8])
        o = Order(
            order_code=row[0],
            customer_name=row[1],
            customer_contact=row[2],
            pickup_location=row[3],
            pickup_lat=row[4],
            pickup_lng=row[5],
            delivery_address=row[6],
            delivery_lat=row[7],
            delivery_lng=row[8],
            order_type=row[9],
            priority=row[10],
            status=row[11],
            notes=row[12],
            assigned_rider_id=row[13],
            distance_km=round(dist + 1.4, 2) if row[13] else None,
            estimated_time_min=round(14 + dist * 2.8, 1) if row[13] else None,
            created_at=now - timedelta(minutes=38 - idx * 5),
            assigned_at=(now - timedelta(minutes=28 - idx * 4)) if row[13] else None,
        )
        db.add(o)
        db.commit()
        db.refresh(o)

        if row[13]:
            assigned_rider = db.query(Rider).filter(Rider.id == row[13]).first()
            if assigned_rider:
                assigned_rider.active_order_id = o.id
                assigned_rider.active_target_lat = o.delivery_lat if o.status == "In Transit" else o.pickup_lat
                assigned_rider.active_target_lng = o.delivery_lng if o.status == "In Transit" else o.pickup_lng
                assignment = Assignment(
                    order_id=o.id,
                    rider_id=assigned_rider.id,
                    distance_km=o.distance_km or 3.5,
                    eta_minutes=o.estimated_time_min or 18.0,
                    suitability_score=round(88.4 - idx * 1.3, 1),
                    distance_score=91.0,
                    eta_score=86.5,
                    workload_score=82.0,
                    rating_score=92.5,
                    assignment_method="Auto",
                    explanation="Selected automatically as nearest available rider with optimal ETA and high service rating.",
                    status="Active",
                    assigned_at=o.assigned_at or now,
                )
                db.add(assignment)
                db.commit()

    # Historical completed/cancelled deliveries for rich analytics (last 30 days)
    sample_pickups = [
        ("Royal Orchid Kitchen, MG Road", "Indiranagar 12th Main"),
        ("Truffles Bistro, Indiranagar", "Koramangala 6th Block"),
        ("Spice Route Kitchen, Lavelle Rd", "JW Marriott Hospitality Desk"),
        ("Artisan Bakery, Koramangala", "Palace Grounds Pavilion"),
        ("MTR Heritage, Lalbagh Rd", "Jayanagar 4th Block"),
        ("Taj West End Kitchen", "Windsor Manor Suites"),
        ("Leela Palace Catering", "Embassy GolfLinks Ballroom"),
        ("Dakshin Express, Brigade Rd", "Residency Road Apartments"),
    ]
    order_types = ["Food", "Hospitality", "Event"]
    priorities = ["Normal", "High", "Urgent"]

    rng = random.Random(42)
    for i in range(42):
        days_ago = rng.randint(0, 29)
        rider = riders[rng.randint(0, len(riders) - 1)]
        pickup, drop = sample_pickups[i % len(sample_pickups)]
        dist_km = round(rng.uniform(1.8, 9.5), 2)
        est_min = round(10 + dist_km * 3.1, 1)
        status = "Cancelled" if i in (7, 23) else "Delivered"
        actual_min = round(est_min + rng.uniform(-3.0, 4.5), 1) if status == "Delivered" else 0.0
        otype = order_types[i % 3]
        prio = priorities[i % 3]
        completed_time = now - timedelta(days=days_ago, hours=rng.randint(1, 12))

        history = DeliveryHistory(
            order_code=f"ORD-{1990 + i}",
            rider_id=rider.id,
            rider_name=rider.name,
            order_type=otype,
            priority=prio,
            pickup_location=pickup,
            delivery_address=drop,
            distance_km=dist_km,
            estimated_time_min=est_min,
            actual_time_min=max(5.0, actual_min) if status == "Delivered" else 0.0,
            status=status,
            assignment_method="Manual Override" if i % 6 == 0 else "Auto",
            completed_at=completed_time,
        )
        db.add(history)

    # Initial notifications
    notifs = [
        ("New Urgent Event Order", "Order ORD-2041 from Grand Taj Banquet awaits immediate nearest-rider assignment.", "order", "ORD-2041", False),
        ("Rider Auto-Assigned", "Sneha Kulkarni (RDR-106) assigned to ORD-2045 • Optimal score 88.4/100.", "assignment", "ORD-2045", False),
        ("High Priority Hospitality Order", "Order ORD-2043 from Oberoi Executive Suite queued in Assignment Engine.", "order", "ORD-2043", False),
        ("Rider Went Offline", "Devansh Joshi (RDR-109) switched status to Offline at Shanti Nagar Hub.", "rider", None, True),
        ("Delivery Completed", "Order ORD-2031 delivered on time by Vikram Patel (RDR-103) in 21.4 mins.", "delivery", "ORD-2031", True),
    ]
    for idx, (title, msg, cat, code, is_read) in enumerate(notifs):
        db.add(
            Notification(
                title=title,
                message=msg,
                category=cat,
                related_order_code=code,
                is_read=is_read,
                created_at=now - timedelta(minutes=idx * 18 + 3),
            )
        )

    db.commit()
