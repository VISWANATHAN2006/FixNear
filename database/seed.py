"""
FixNear Development Database Seed Script.
Creates:
- 1 admin account (from env ADMIN_EMAIL / ADMIN_PASSWORD)
- 5 customer accounts (Perambalur & surrounding Tamil Nadu locations)
- 5 demo service providers (approved, around Perambalur, Tamil Nadu)
- 8 service categories
- 12 provider service listings across the 5 demo providers
- Availability schedules, sample documents, bookings across statuses, payments, reviews, notifications, saved providers
"""

import json
import os
import sys
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.core.security import hash_password
from app.database.init_db import init_database
from app.database.session import SessionLocal
from app.models import (
    Booking,
    CustomerProfile,
    Notification,
    Payment,
    ProviderAvailability,
    ProviderDocument,
    ProviderProfile,
    ProviderService,
    Review,
    SavedProvider,
    ServiceCategory,
    User,
)


def seed_data() -> None:
    settings = get_settings()
    init_database()
    db = SessionLocal()

    try:
        if db.query(User).count() > 0:
            print("Database already contains data. Skipping seed.")
            return

        admin_email = (os.getenv("ADMIN_EMAIL") or settings.ADMIN_EMAIL or "admin@fixnear.com").lower()
        admin_password = os.getenv("ADMIN_PASSWORD") or settings.ADMIN_PASSWORD or "Admin@1234"
        admin_name = os.getenv("ADMIN_NAME") or settings.ADMIN_NAME or "FixNear System Admin"

        admin = User(
            email=admin_email,
            password_hash=hash_password(admin_password),
            full_name=admin_name,
            phone="+91-9000000000",
            role="admin",
            is_active=True,
            is_verified_email=True,
        )
        db.add(admin)

        # 8 Service Categories
        categories_spec = [
            ("Electricians", "electricians", "Wiring, switchboards, inverter setup, and electrical repairs.", "Zap"),
            ("Plumbers", "plumbers", "Pipe leaks, tap installations, drainage, and bathroom fittings.", "Droplets"),
            ("Car & Bike Mechanics", "mechanics", "Doorstep two-wheeler & car diagnostics, battery, and servicing.", "Car"),
            ("AC Technicians", "ac-technicians", "AC gas refill, deep jet cleaning, installation, and PCB repair.", "Wind"),
            ("Carpenters", "carpenters", "Furniture assembly, door locks, wardrobe hinges, and woodwork.", "Hammer"),
            ("Painters", "painters", "Interior/exterior wall painting, waterproofing, and texture finishes.", "Paintbrush"),
            ("House Cleaning", "house-cleaning", "Deep home cleaning, kitchen degreasing, and sofa sanitization.", "Sparkles"),
            ("Appliance & Tech Repair", "appliance-tech-repair", "Washing machine, refrigerator, laptop, and mobile repairs.", "Cpu"),
        ]
        categories = {}
        for name, slug, desc, icon in categories_spec:
            cat = ServiceCategory(
                name=name,
                slug=slug,
                description=desc,
                icon_name=icon,
                is_active=True,
            )
            db.add(cat)
            db.flush()
            categories[slug] = cat

        # 5 Customers (Perambalur & surrounding Tamil Nadu areas)
        customer_specs = [
            ("Karthikeyan S", "customer1@fixnear.com", "+91-9810000001", "12, Kamarajar Salai, Perambalur", "Perambalur", 11.2342, 78.8807),
            ("Priya Dharshini", "customer2@fixnear.com", "+91-9810000002", "45, Thuraimangalam Main Rd", "Perambalur", 11.2448, 78.8752),
            ("Vigneshwaran R", "customer3@fixnear.com", "+91-9810000003", "18, Bazaar Street, Veppanthattai", "Veppanthattai", 11.3472, 78.8286),
            ("Nandhini M", "customer4@fixnear.com", "+91-9810000004", "7, Trichy-Chennai NH, Padalur", "Padalur", 11.0908, 78.8220),
            ("Sathish Kumar", "customer5@fixnear.com", "+91-9810000005", "22, Bus Stand Rd, Kunnam", "Kunnam", 11.2356, 79.0273),
        ]
        customers = []
        cust_pw = hash_password("Customer@1234")
        for name, email, phone, addr, city, lat, lng in customer_specs:
            u = User(
                email=email,
                password_hash=cust_pw,
                full_name=name,
                phone=phone,
                role="customer",
                is_active=True,
                is_verified_email=True,
            )
            db.add(u)
            db.flush()
            db.add(
                CustomerProfile(
                    user_id=u.id,
                    address_line=addr,
                    city=city,
                    state="Tamil Nadu",
                    postal_code="621212",
                    latitude=lat,
                    longitude=lng,
                )
            )
            customers.append(u)

        # 5 Demo Service Providers (Perambalur & surrounding Tamil Nadu)
        provider_specs = [
            ("Muruganandham K", "provider1@fixnear.com", "+91-9900000001", "VoltCare Electricals", "Licensed residential & commercial electrician in Perambalur specializing in MCB panels, inverter wiring, and fault diagnostics.", 9, "Perambalur", "14, Sungu Pettai, Perambalur", 11.2342, 78.8807, 25.0, "approved"),
            ("Selvakumar P", "provider2@fixnear.com", "+91-9900000002", "FlowFix Plumbing Pro", "Expert plumber serving Thuraimangalam & Perambalur for leak detection, bathroom fittings, and borewell motor servicing.", 11, "Perambalur", "22, Thuraimangalam, Perambalur", 11.2448, 78.8752, 25.0, "approved"),
            ("Aravindh Raj", "provider3@fixnear.com", "+91-9900000003", "RapidWrench Auto Care", "Doorstep two-wheeler & car mechanic covering Veppanthattai and Perambalur highway for battery jumpstarts and periodic service.", 7, "Veppanthattai", "9, Main Rd, Veppanthattai", 11.3472, 78.8286, 30.0, "approved"),
            ("Senthil Nathan", "provider4@fixnear.com", "+91-9900000004", "CoolBreeze HVAC Solutions", "Certified split & window AC technician covering Padalur, Chettikulam, and Perambalur for jet wash and gas refilling.", 8, "Padalur", "40, NH-38 Service Rd, Padalur", 11.0908, 78.8220, 30.0, "approved"),
            ("Prakashraj V", "provider5@fixnear.com", "+91-9900000005", "TimberCraft & TechFix", "Carpentry, door locks, washing machine, refrigerator, and home appliance repair across Arumbavur & Perambalur.", 10, "Arumbavur", "18, Gandhi Nagar, Arumbavur", 11.3375, 78.7310, 30.0, "approved"),
        ]
        providers = []
        prov_pw = hash_password("Provider@1234")
        for (
            name,
            email,
            phone,
            biz,
            bio,
            exp,
            city,
            addr,
            lat,
            lng,
            radius,
            ver_status,
        ) in provider_specs:
            u = User(
                email=email,
                password_hash=prov_pw,
                full_name=name,
                phone=phone,
                role="provider",
                is_active=True,
                is_verified_email=True,
            )
            db.add(u)
            db.flush()
            p = ProviderProfile(
                user_id=u.id,
                business_name=biz,
                bio=bio,
                experience_years=exp,
                base_city=city,
                base_state="Tamil Nadu",
                address_line=addr,
                latitude=lat,
                longitude=lng,
                coverage_radius_km=radius,
                verification_status=ver_status,
                is_available=True,
            )
            db.add(p)
            db.flush()

            # Mon-Sat 09:00-18:00 availability
            for day in range(6):
                db.add(
                    ProviderAvailability(
                        provider_id=p.id,
                        day_of_week=day,
                        start_time=time(9, 0),
                        end_time=time(18, 0),
                        slot_duration_minutes=60,
                        is_available=True,
                    )
                )

            db.add(
                ProviderDocument(
                    provider_id=p.id,
                    document_type="id_proof",
                    document_name=f"{biz} - Trade ID & Certification",
                    file_url="/uploads/sample-verification-doc.pdf",
                    status="approved",
                    admin_notes="Verified during onboarding",
                )
            )
            providers.append(p)

        # 12 Demo Services across the 5 providers
        services_spec = [
            (0, "electricians", "MCB & Fuse Board Repair", "Troubleshooting tripped breakers, replacing faulty MCBs, and load balancing.", 499.00, "visit", 60),
            (0, "electricians", "Ceiling Fan & Light Installation", "Safe installation of ceiling fans, tube lights, and LED fixtures.", 349.00, "fixed", 45),
            (0, "appliance-tech-repair", "Home Inverter & UPS Setup", "Complete inverter wiring and battery terminal check.", 799.00, "fixed", 90),
            (1, "plumbers", "Tap, Mixer & Valve Replacement", "Quick replacement of leaking bathroom/kitchen faucets and angle valves.", 399.00, "fixed", 45),
            (1, "plumbers", "Concealed Pipe & Motor Pump Service", "High-pressure drain clearing, leak inspection, and borewell motor check.", 649.00, "visit", 60),
            (2, "mechanics", "Two-Wheeler Doorstep Servicing", "Engine oil change, chain lubrication, spark plug & brake adjustment.", 599.00, "fixed", 60),
            (2, "mechanics", "Car Breakdown & Battery Jumpstart", "On-spot diagnostics, battery jumpstart, and alternator check.", 749.00, "visit", 60),
            (3, "ac-technicians", "Split AC Foam-Jet Deep Service", "Indoor & outdoor coil jet wash, drain line flush, and cooling check.", 699.00, "fixed", 60),
            (3, "ac-technicians", "AC Gas Refill & Leak Test", "Nitrogen pressure test and refrigerant top-up (R32/R410A).", 1899.00, "fixed", 90),
            (4, "carpenters", "Furniture Assembly & Hinge Repair", "Wardrobe sliding channel, hydraulic hinges, and bed assembly.", 549.00, "hourly", 60),
            (4, "carpenters", "Door Lock & Latch Replacement", "Precision fitting of mortise locks, deadbolts, and door stoppers.", 449.00, "fixed", 45),
            (4, "appliance-tech-repair", "Washing Machine & Fridge Repair", "Drum spin issue, inlet valve, and refrigerator cooling diagnostics.", 499.00, "visit", 60),
        ]

        created_services = []
        for prov_idx, cat_slug, title, desc, price, unit, dur in services_spec:
            svc = ProviderService(
                provider_id=providers[prov_idx].id,
                category_id=categories[cat_slug].id,
                title=title,
                description=desc,
                price=price,
                price_unit=unit,
                duration_minutes=dur,
                is_active=True,
            )
            db.add(svc)
            db.flush()
            created_services.append(svc)

        # Sample Bookings across statuses
        today = date.today()
        booking_specs = [
            (0, 0, -8, 10, "Completed", "demo_online", "paid", 5, "Arrived on time in Perambalur and fixed our tripped MCB panel cleanly."),
            (1, 3, -6, 11, "Completed", "cash", "paid", 5, "Very polite and fixed the kitchen mixer leak quickly."),
            (2, 7, -4, 14, "Completed", "demo_online", "paid", 4, "Good AC jet service, cooling improved noticeably."),
            (3, 9, -3, 10, "Completed", "demo_online", "paid", 5, "Aligned our wardrobe hinges and door lock perfectly."),
            (4, 5, -2, 11, "Completed", "cash", "paid", 5, "Doorstep bike servicing in Kunnam was super convenient."),
            (0, 7, 1, 10, "Accepted", "demo_online", "paid", None, None),
            (1, 1, 2, 12, "Pending", "cash", "pending", None, None),
            (2, 11, 1, 15, "In Progress", "demo_online", "paid", None, None),
            (3, 4, -1, 16, "Cancelled", "demo_online", "refunded", None, None),
        ]

        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        for idx, (c_idx, s_idx, d_off, hr, st, pm, ps, rating, rev_txt) in enumerate(booking_specs, start=1):
            cust = customers[c_idx]
            svc = created_services[s_idx]
            prov = db.query(ProviderProfile).filter(ProviderProfile.id == svc.provider_id).first()
            b_date = today + timedelta(days=d_off)
            if b_date.weekday() == 6:
                b_date = b_date + timedelta(days=1)

            hist = [
                {
                    "status": "Pending",
                    "changed_by": "customer",
                    "note": "Booking request created",
                    "timestamp": (now_utc - timedelta(days=abs(d_off) + 1)).isoformat(),
                }
            ]
            if st in ("Accepted", "In Progress", "Completed"):
                hist.append(
                    {
                        "status": "Accepted",
                        "changed_by": "provider",
                        "note": "Provider accepted booking",
                        "timestamp": (now_utc - timedelta(days=abs(d_off))).isoformat(),
                    }
                )
            if st in ("In Progress", "Completed"):
                hist.append(
                    {
                        "status": "In Progress",
                        "changed_by": "provider",
                        "note": "Service started",
                        "timestamp": now_utc.isoformat(),
                    }
                )
            if st == "Completed":
                hist.append(
                    {
                        "status": "Completed",
                        "changed_by": "provider",
                        "note": "Service completed",
                        "timestamp": now_utc.isoformat(),
                    }
                )
                prov.total_completed_jobs += 1
            elif st == "Cancelled":
                hist.append(
                    {
                        "status": "Cancelled",
                        "changed_by": "customer",
                        "note": "Schedule changed",
                        "timestamp": now_utc.isoformat(),
                    }
                )

            booking = Booking(
                booking_code=f"FN-{b_date.strftime('%Y%m%d')}-{1000 + idx}",
                customer_id=cust.id,
                provider_id=prov.id,
                provider_service_id=svc.id,
                category_id=svc.category_id,
                scheduled_date=b_date,
                scheduled_time=time(hr, 0),
                service_address=cust.customer_profile.address_line or "Perambalur, Tamil Nadu",
                service_city=cust.customer_profile.city or "Perambalur",
                service_lat=cust.customer_profile.latitude,
                service_lng=cust.customer_profile.longitude,
                problem_description=f"Need {svc.title.lower()} at residence.",
                quoted_amount=svc.price,
                status=st,
                cancellation_reason="Schedule changed by customer" if st == "Cancelled" else None,
                cancelled_by_role="customer" if st == "Cancelled" else None,
                status_history_json=json.dumps(hist),
            )
            db.add(booking)
            db.flush()

            payment = Payment(
                booking_id=booking.id,
                customer_id=cust.id,
                provider_id=prov.id,
                amount=svc.price,
                payment_method=pm,
                payment_status=ps,
                transaction_ref=f"TXN-SEED-{1000 + idx}",
                gateway_order_id=f"DEMO-ORD-{1000 + idx}",
                gateway_payment_id=f"DEMO-PAY-{1000 + idx}" if ps == "paid" else None,
                is_simulated=True,
                paid_at=now_utc - timedelta(days=max(0, -d_off)) if ps == "paid" else None,
            )
            db.add(payment)

            if rating is not None:
                db.add(
                    Review(
                        booking_id=booking.id,
                        customer_id=cust.id,
                        provider_id=prov.id,
                        rating=rating,
                        comment=rev_txt,
                        is_visible=True,
                    )
                )

        db.flush()

        for prov in providers:
            revs = db.query(Review).filter(Review.provider_id == prov.id, Review.is_visible.is_(True)).all()
            prov.total_reviews = len(revs)
            prov.avg_rating = round(sum(r.rating for r in revs) / len(revs), 2) if revs else 0.0

        db.add(SavedProvider(customer_id=customers[0].id, provider_id=providers[0].id))
        db.add(SavedProvider(customer_id=customers[0].id, provider_id=providers[3].id))

        db.add(
            Notification(
                user_id=customers[0].id,
                title="Booking Accepted",
                message="CoolBreeze HVAC Solutions accepted your upcoming AC service booking in Perambalur.",
                type="booking_accepted",
                is_read=False,
            )
        )
        db.add(
            Notification(
                user_id=providers[0].user_id,
                title="New Booking Request",
                message="Priya Dharshini requested Ceiling Fan & Light Installation.",
                type="booking_new",
                is_read=False,
            )
        )
        db.add(
            Notification(
                user_id=admin.id,
                title="FixNear Perambalur Ready",
                message="5 verified demo service providers are live in Perambalur, Tamil Nadu.",
                type="system",
                is_read=False,
            )
        )

        db.commit()
        print("FixNear Tamil Nadu (Perambalur) database seeded successfully with 5 demo providers!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
