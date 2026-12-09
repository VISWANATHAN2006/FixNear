"""
FixNear Development Database Seed Script.
Creates:
- 1 admin account (from env ADMIN_EMAIL / ADMIN_PASSWORD)
- 10 customer accounts
- 10 service providers (8 approved, 2 pending verification)
- 8 service categories
- 20 provider service listings
- Availability schedules, sample documents, bookings across all statuses, payments, reviews, notifications, saved providers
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

        # 10 Customers (around Bengaluru neighborhoods)
        customer_specs = [
            ("Aarav Sharma", "customer1@fixnear.com", "+91-9810000001", "12, 4th Cross, Koramangala", "Bengaluru", 12.9352, 77.6245),
            ("Priya Nair", "customer2@fixnear.com", "+91-9810000002", "88, 12th Main, Indiranagar", "Bengaluru", 12.9716, 77.6412),
            ("Rohan Verma", "customer3@fixnear.com", "+91-9810000003", "21, HSR Sector 2", "Bengaluru", 12.9116, 77.6389),
            ("Sneha Kulkarni", "customer4@fixnear.com", "+91-9810000004", "45, Jayanagar 4th Block", "Bengaluru", 12.9250, 77.5938),
            ("Vikram Reddy", "customer5@fixnear.com", "+91-9810000005", "19, Whitefield Main Rd", "Bengaluru", 12.9698, 77.7500),
            ("Ananya Iyer", "customer6@fixnear.com", "+91-9810000006", "7, Malleshwaram 8th Cross", "Bengaluru", 13.0035, 77.5710),
            ("Karthik Menon", "customer7@fixnear.com", "+91-9810000007", "34, BTM Layout 2nd Stage", "Bengaluru", 12.9166, 77.6101),
            ("Meera Joshi", "customer8@fixnear.com", "+91-9810000008", "62, Marathahalli Bridge", "Bengaluru", 12.9591, 77.6974),
            ("Siddharth Rao", "customer9@fixnear.com", "+91-9810000009", "104, Electronic City Phase 1", "Bengaluru", 12.8452, 77.6602),
            ("Divya Kapoor", "customer10@fixnear.com", "+91-9810000010", "51, Banashankari Stage 2", "Bengaluru", 12.9255, 77.5468),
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
                    state="Karnataka",
                    postal_code="560034",
                    latitude=lat,
                    longitude=lng,
                )
            )
            customers.append(u)

        # 10 Service Providers (8 approved, 2 pending)
        provider_specs = [
            ("Rajesh Kumar", "provider1@fixnear.com", "+91-9900000001", "VoltCare Electricals", "Licensed residential & commercial electrician specializing in MCB panels, inverter wiring, and fault diagnostics.", 9, "Bengaluru", "14, Koramangala 5th Block", 12.9345, 77.6190, 18.0, "approved"),
            ("Suresh Babu", "provider2@fixnear.com", "+91-9900000002", "FlowFix Plumbing Pro", "Expert plumber for concealed leak detection, bathroom remodeling, and motor pump servicing.", 11, "Bengaluru", "22, Indiranagar 100ft Rd", 12.9784, 77.6408, 20.0, "approved"),
            ("Imran Shaikh", "provider3@fixnear.com", "+91-9900000003", "RapidWrench Auto Care", "Mobile car & two-wheeler mechanic offering battery jumpstarts, brake service, and periodic tune-ups.", 7, "Bengaluru", "9, HSR Layout Sector 1", 12.9121, 77.6446, 22.0, "approved"),
            ("Manoj Gowda", "provider4@fixnear.com", "+91-9900000004", "CoolBreeze HVAC Solutions", "Certified split & window AC technician for jet wash, gas charging, and compressor checks.", 8, "Bengaluru", "40, BTM 1st Stage", 12.9196, 77.6105, 16.0, "approved"),
            ("Prakash Vishwakarma", "provider5@fixnear.com", "+91-9900000005", "TimberCraft Carpentry", "Custom carpentry, modular kitchen hinge fixes, door locks, and furniture assembly.", 12, "Bengaluru", "18, Jayanagar 3rd Block", 12.9299, 77.5848, 15.0, "approved"),
            ("Dinesh Shetty", "provider6@fixnear.com", "+91-9900000006", "ColorShield Painters", "Dust-free interior painting, damp-proof coating, and wall putty finishing.", 10, "Bengaluru", "76, Whitefield ITPL Rd", 12.9850, 77.7360, 25.0, "approved"),
            ("Lakshmi Devi", "provider7@fixnear.com", "+91-9900000007", "SparkleNest Home Care", "Eco-friendly deep home cleaning, bathroom sanitization, and kitchen degreasing specialists.", 6, "Bengaluru", "31, Malleshwaram West", 13.0068, 77.5690, 20.0, "approved"),
            ("Arjun Deshmukh", "provider8@fixnear.com", "+91-9900000008", "TechFix & Appliances", "Washing machine, refrigerator, laptop SSD/RAM upgrades, and smartphone screen replacements.", 8, "Bengaluru", "55, Marathahalli Outer Ring", 12.9562, 77.7019, 22.0, "approved"),
            ("Nikhil Patel", "provider9@fixnear.com", "+91-9900000009", "BrightSpark Solutions", "New electrical & smart-home automation specialist awaiting admin verification.", 4, "Bengaluru", "11, Electronic City Phase 2", 12.8399, 77.6770, 15.0, "pending"),
            ("Farhan Ali", "provider10@fixnear.com", "+91-9900000010", "Metro Cool & Repair", "AC and refrigerator maintenance technician awaiting document review.", 5, "Bengaluru", "28, Banashankari 3rd Stage", 12.9280, 77.5510, 14.0, "pending"),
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
                base_state="Karnataka",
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

            # Verification document record
            db.add(
                ProviderDocument(
                    provider_id=p.id,
                    document_type="id_proof",
                    document_name=f"{biz} - Trade ID & Certification",
                    file_url="/uploads/sample-verification-doc.pdf",
                    status="approved" if ver_status == "approved" else "pending",
                    admin_notes="Verified during onboarding" if ver_status == "approved" else None,
                )
            )
            providers.append(p)

        # 20 Provider Services across the 8 categories & 10 providers
        services_spec = [
            (0, "electricians", "MCB & Fuse Board Repair", "Troubleshooting tripped breakers, replacing faulty MCBs, and load balancing.", 499.00, "visit", 60),
            (0, "electricians", "Ceiling Fan & Light Installation", "Safe installation of ceiling fans, chandeliers, and LED fixtures.", 349.00, "fixed", 45),
            (0, "appliance-tech-repair", "Home Inverter & UPS Setup", "Complete inverter wiring and battery terminal check.", 799.00, "fixed", 90),
            (1, "plumbers", "Tap, Mixer & Valve Replacement", "Quick replacement of leaking bathroom/kitchen faucets and angle valves.", 399.00, "fixed", 45),
            (1, "plumbers", "Concealed Pipe & Drain Unclogging", "High-pressure drain clearing and leak inspection.", 649.00, "visit", 60),
            (2, "mechanics", "Two-Wheeler Doorstep Servicing", "Engine oil change, chain lubrication, spark plug & brake adjustment.", 599.00, "fixed", 60),
            (2, "mechanics", "Car Breakdown & Battery Jumpstart", "On-spot diagnostics, battery jumpstart, and alternator check.", 749.00, "visit", 60),
            (3, "ac-technicians", "Split AC Foam-Jet Deep Service", "Indoor & outdoor coil jet wash, drain line flush, and cooling check.", 699.00, "fixed", 60),
            (3, "ac-technicians", "AC Gas Refill & Leak Test", "Nitrogen pressure test and refrigerant top-up (R32/R410A).", 1899.00, "fixed", 90),
            (4, "carpenters", "Furniture Assembly & Hinge Repair", "Wardrobe sliding channel, hydraulic hinges, and bed assembly.", 549.00, "hourly", 60),
            (4, "carpenters", "Door Lock & Latch Replacement", "Precision fitting of mortise locks, deadbolts, and door stoppers.", 449.00, "fixed", 45),
            (5, "painters", "Single Room Repainting (Labor)", "Two coats of emulsion paint with surface sanding and masking.", 2499.00, "fixed", 240),
            (5, "painters", "Waterproofing & Damp Wall Treatment", "Crack filling and anti-fungal waterproof primer coat.", 1499.00, "visit", 120),
            (6, "house-cleaning", "2BHK Deep Home Cleaning", "Floor scrubbing, bathroom descaling, cobweb removal, and dusting.", 2999.00, "fixed", 240),
            (6, "house-cleaning", "Kitchen Chimney & Degreasing", "Complete oil/grease removal from tiles, cabinets, and hood.", 1199.00, "fixed", 120),
            (7, "appliance-tech-repair", "Washing Machine Repair & Service", "Drum spin issue, inlet valve, and drainage pump diagnostics.", 499.00, "visit", 60),
            (7, "appliance-tech-repair", "Laptop OS, SSD & Thermal Cleanup", "Doorstep SSD upgrade, fan cleaning, and OS optimization.", 699.00, "fixed", 60),
            (7, "electricians", "Smart Wi-Fi Switch Installation", "Retrofit smart switches and configure home Wi-Fi control.", 599.00, "fixed", 60),
            (8, "electricians", "Smart Home Switchboard Setup", "Modular smart switch panel installation.", 799.00, "fixed", 60),
            (9, "ac-technicians", "Window AC General Servicing", "Filter wash, coil cleaning, and thermostat calibration.", 549.00, "fixed", 60),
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

        # Sample Bookings across all statuses
        today = date.today()
        booking_specs = [
            # (cust_idx, svc_idx, day_offset, time_hr, status, pay_method, pay_status, rating, review_text)
            (0, 0, -10, 10, "Completed", "demo_online", "paid", 5, "Rajesh arrived on time and fixed our tripped MCB panel in 30 minutes. Super neat work!"),
            (1, 3, -8, 11, "Completed", "cash", "paid", 5, "Very polite and fixed the kitchen mixer leak cleanly."),
            (2, 7, -6, 14, "Completed", "demo_online", "paid", 4, "Good AC jet service, cooling improved noticeably."),
            (3, 9, -5, 10, "Completed", "demo_online", "paid", 5, "Prakash aligned our wardrobe doors perfectly."),
            (4, 13, -4, 9, "Completed", "demo_online", "paid", 5, "SparkleNest team left our 2BHK spotless."),
            (5, 15, -3, 15, "Completed", "cash", "paid", 4, "Diagnosed washing machine drain pump quickly."),
            (6, 5, -2, 11, "Completed", "demo_online", "paid", 5, "Doorstep bike service was super convenient."),
            (0, 7, 1, 10, "Accepted", "demo_online", "paid", None, None),
            (1, 1, 2, 12, "Pending", "cash", "pending", None, None),
            (2, 16, 1, 15, "In Progress", "demo_online", "paid", None, None),
            (7, 11, 3, 10, "Pending", "demo_online", "pending", None, None),
            (8, 4, -1, 16, "Cancelled", "demo_online", "refunded", None, None),
            (9, 6, 2, 14, "Rejected", "cash", "failed", None, None),
        ]

        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        for idx, (c_idx, s_idx, d_off, hr, st, pm, ps, rating, rev_txt) in enumerate(booking_specs, start=1):
            cust = customers[c_idx]
            svc = created_services[s_idx]
            prov = db.query(ProviderProfile).filter(ProviderProfile.id == svc.provider_id).first()
            b_date = today + timedelta(days=d_off)
            # Ensure scheduled_date for Completed/Cancelled/Rejected stays readable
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
            elif st == "Rejected":
                hist.append(
                    {
                        "status": "Rejected",
                        "changed_by": "provider",
                        "note": "Out of parts for this vehicle model",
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
                service_address=cust.customer_profile.address_line or "Bengaluru",
                service_city="Bengaluru",
                service_lat=cust.customer_profile.latitude,
                service_lng=cust.customer_profile.longitude,
                problem_description=f"Need {svc.title.lower()} at residence.",
                quoted_amount=svc.price,
                status=st,
                rejection_reason="Out of parts for this vehicle model" if st == "Rejected" else None,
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

        # Recalculate provider average ratings & review counts
        for prov in providers:
            revs = db.query(Review).filter(Review.provider_id == prov.id, Review.is_visible.is_(True)).all()
            prov.total_reviews = len(revs)
            prov.avg_rating = round(sum(r.rating for r in revs) / len(revs), 2) if revs else 0.0

        # Sample Saved Providers
        db.add(SavedProvider(customer_id=customers[0].id, provider_id=providers[0].id))
        db.add(SavedProvider(customer_id=customers[0].id, provider_id=providers[3].id))
        db.add(SavedProvider(customer_id=customers[1].id, provider_id=providers[1].id))

        # Sample Notifications
        db.add(
            Notification(
                user_id=customers[0].id,
                title="Booking Accepted",
                message="CoolBreeze HVAC Solutions accepted your upcoming AC service booking.",
                type="booking_accepted",
                is_read=False,
            )
        )
        db.add(
            Notification(
                user_id=providers[0].user_id,
                title="New Booking Request",
                message="Priya Nair requested Ceiling Fan & Light Installation.",
                type="booking_new",
                is_read=False,
            )
        )
        db.add(
            Notification(
                user_id=admin.id,
                title="Pending Provider Approvals",
                message="2 new service providers (BrightSpark Solutions, Metro Cool & Repair) await verification.",
                type="verification",
                is_read=False,
            )
        )

        db.commit()
        print("FixNear database seeded successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
