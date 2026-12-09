import os
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = "sqlite:///./test_fixnear.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-suite-only-12345"

from app.core.security import hash_password
from app.database.session import Base, get_db
from app.models import ServiceCategory, User
from main import app

TEST_DB_URL = "sqlite:///./test_fixnear.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        admin = User(
            email="admin@test.example.com",
            password_hash=hash_password("AdminPass!1"),
            full_name="Test Admin",
            role="admin",
            is_active=True,
            is_verified_email=True,
        )
        db.add(admin)
        cat = ServiceCategory(
            name="Electricians",
            slug="electricians",
            description="Electrical services",
            icon_name="Zap",
            is_active=True,
        )
        db.add(cat)
        db.commit()
    finally:
        db.close()

    yield

    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    db_file = BACKEND_DIR / "test_fixnear.db"
    if db_file.exists():
        db_file.unlink()


client = TestClient(app)


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def next_working_date() -> date:
    d = date.today() + timedelta(days=1)
    while d.weekday() == 6:  # skip Sunday
        d += timedelta(days=1)
    return d


def test_unauthorized_api_access():
    assert client.get("/api/bookings").status_code == 401
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/customers/profile").status_code == 401
    assert client.get("/api/providers/me/dashboard").status_code == 401


def test_registration_login_invalid_login_and_password_reset():
    # Register customer 1
    res_c1 = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Alice Customer",
            "email": "alice@test.example.com",
            "password": "Password123",
            "phone": "9999900001",
            "city": "Bengaluru",
            "latitude": 12.9352,
            "longitude": 77.6245,
        },
    )
    assert res_c1.status_code == 201
    assert res_c1.json()["user"]["role"] == "customer"

    # Duplicate email blocked
    dup_reg = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Alice Dup",
            "email": "alice@test.example.com",
            "password": "Password123",
        },
    )
    assert dup_reg.status_code == 400

    # Register customer 2
    res_c2 = client.post(
        "/api/auth/register/customer",
        json={
            "full_name": "Bob Customer",
            "email": "bob@test.example.com",
            "password": "Password123",
        },
    )
    assert res_c2.status_code == 201

    # Register provider
    res_p = client.post(
        "/api/auth/register/provider",
        json={
            "full_name": "Ravi Electrician",
            "email": "ravi@test.example.com",
            "password": "Password123",
            "phone": "9999900002",
            "business_name": "Ravi VoltWorks",
            "bio": "Licensed electrician",
            "experience_years": 5,
            "base_city": "Bengaluru",
            "latitude": 12.9345,
            "longitude": 77.6190,
            "coverage_radius_km": 15,
        },
    )
    assert res_p.status_code == 201
    assert res_p.json()["user"]["provider_verification_status"] == "pending"

    # Valid login
    login_ok = client.post(
        "/api/auth/login",
        json={"email": "alice@test.example.com", "password": "Password123"},
    )
    assert login_ok.status_code == 200
    assert "access_token" in login_ok.json()

    # Invalid login
    login_bad = client.post(
        "/api/auth/login",
        json={"email": "alice@test.example.com", "password": "WrongPassword"},
    )
    assert login_bad.status_code == 401

    # Forgot & reset password flow (bob)
    fp = client.post("/api/auth/forgot-password", json={"email": "bob@test.example.com"})
    assert fp.status_code == 200
    demo_tok = fp.json().get("demo_reset_token")
    assert demo_tok
    rp = client.post(
        "/api/auth/reset-password",
        json={"token": demo_tok, "new_password": "NewPassword123"},
    )
    assert rp.status_code == 200
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "bob@test.example.com", "password": "NewPassword123"},
        ).status_code
        == 200
    )


def test_role_based_access_provider_approval_search_booking_and_review():
    cust1_token = client.post(
        "/api/auth/login", json={"email": "alice@test.example.com", "password": "Password123"}
    ).json()["access_token"]
    cust2_token = client.post(
        "/api/auth/login", json={"email": "bob@test.example.com", "password": "NewPassword123"}
    ).json()["access_token"]
    prov_token = client.post(
        "/api/auth/login", json={"email": "ravi@test.example.com", "password": "Password123"}
    ).json()["access_token"]
    admin_token = client.post(
        "/api/auth/login", json={"email": "admin@test.example.com", "password": "AdminPass!1"}
    ).json()["access_token"]

    # Role-based access check
    assert client.get("/api/admin/dashboard", headers=auth_headers(cust1_token)).status_code == 403
    assert client.get("/api/providers/me/dashboard", headers=auth_headers(cust1_token)).status_code == 403
    assert client.get("/api/admin/dashboard", headers=auth_headers(prov_token)).status_code == 403
    assert client.get("/api/customers/profile", headers=auth_headers(prov_token)).status_code == 403

    # Provider adds & updates a service
    cats = client.get("/api/categories").json()
    cat_id = cats[0]["id"]
    svc_res = client.post(
        "/api/providers/me/services",
        headers=auth_headers(prov_token),
        json={
            "category_id": cat_id,
            "title": "Switchboard Repair",
            "description": "Replace faulty switches and MCBs",
            "price": 450,
            "price_unit": "fixed",
            "duration_minutes": 60,
        },
    )
    assert svc_res.status_code == 201
    svc_data = svc_res.json()
    provider_id = svc_data["provider_id"]
    service_id = svc_data["id"]

    # Unapproved provider must NOT appear in public search
    search_before = client.get("/api/providers").json()
    assert all(p["id"] != provider_id for p in search_before["items"])

    # Admin approves provider
    approve_res = client.post(
        f"/api/admin/providers/{provider_id}/verify",
        headers=auth_headers(admin_token),
        json={"status": "approved"},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["verification_status"] == "approved"

    # Now provider appears in search with Haversine distance & slots endpoint works
    search_after = client.get("/api/providers?lat=12.9352&lng=77.6245&sort_by=nearest").json()
    assert any(p["id"] == provider_id and p["distance_km"] is not None for p in search_after["items"])

    target_date = next_working_date()
    slots_res = client.get(f"/api/providers/{provider_id}/slots?date={target_date}")
    assert slots_res.status_code == 200
    assert slots_res.json()["is_working_day"] is True
    assert len(slots_res.json()["slots"]) > 0

    # Save & unsave provider
    assert (
        client.post(
            f"/api/customers/saved-providers/{provider_id}",
            headers=auth_headers(cust1_token),
        ).status_code
        == 201
    )
    assert len(client.get("/api/customers/saved-providers", headers=auth_headers(cust1_token)).json()) == 1

    # Customer 1 creates a booking
    bk_res = client.post(
        "/api/bookings",
        headers=auth_headers(cust1_token),
        json={
            "provider_id": provider_id,
            "provider_service_id": service_id,
            "scheduled_date": str(target_date),
            "scheduled_time": "10:00:00",
            "service_address": "12 Koramangala, Bengaluru",
            "service_city": "Bengaluru",
            "problem_description": "Main bedroom switchboard sparking",
            "payment_method": "demo_online",
        },
    )
    assert bk_res.status_code == 201
    booking_id = bk_res.json()["id"]
    assert bk_res.json()["status"] == "Pending"

    # Duplicate slot booking should be blocked (409)
    dup_res = client.post(
        "/api/bookings",
        headers=auth_headers(cust2_token),
        json={
            "provider_id": provider_id,
            "provider_service_id": service_id,
            "scheduled_date": str(target_date),
            "scheduled_time": "10:00:00",
            "service_address": "99 Indiranagar",
            "problem_description": "Fan regulator issue",
            "payment_method": "cash",
        },
    )
    assert dup_res.status_code == 409

    # Customer 2 cannot view Customer 1's booking (403)
    assert client.get(f"/api/bookings/{booking_id}", headers=auth_headers(cust2_token)).status_code == 403

    # Invalid state transition: cannot complete directly from Pending
    assert client.post(f"/api/bookings/{booking_id}/complete", headers=auth_headers(prov_token)).status_code == 400

    # Review before completion must fail
    early_rev = client.post(
        "/api/reviews",
        headers=auth_headers(cust1_token),
        json={"booking_id": booking_id, "rating": 5, "comment": "Too early"},
    )
    assert early_rev.status_code == 400

    # Provider accepts -> starts -> completes booking
    assert client.post(f"/api/bookings/{booking_id}/accept", headers=auth_headers(prov_token)).json()["status"] == "Accepted"
    assert client.post(f"/api/bookings/{booking_id}/start", headers=auth_headers(prov_token)).json()["status"] == "In Progress"
    assert client.post(f"/api/bookings/{booking_id}/complete", headers=auth_headers(prov_token)).json()["status"] == "Completed"

    # Simulate payment failure then success
    fail_pay = client.post(
        f"/api/payments/{booking_id}/confirm",
        headers=auth_headers(cust1_token),
        json={"payment_method": "demo_online", "simulate_failure": True},
    )
    assert fail_pay.status_code == 200
    assert fail_pay.json()["payment_status"] == "failed"

    pay_res = client.post(
        f"/api/payments/{booking_id}/confirm",
        headers=auth_headers(cust1_token),
        json={"payment_method": "demo_online"},
    )
    assert pay_res.status_code == 200
    assert pay_res.json()["payment_status"] == "paid"

    # Customer submits review
    rev_res = client.post(
        "/api/reviews",
        headers=auth_headers(cust1_token),
        json={"booking_id": booking_id, "rating": 5, "comment": "Excellent quick work!"},
    )
    assert rev_res.status_code == 201
    review_id = rev_res.json()["id"]

    # Duplicate review for same booking blocked
    dup_rev = client.post(
        "/api/reviews",
        headers=auth_headers(cust1_token),
        json={"booking_id": booking_id, "rating": 4, "comment": "Second review"},
    )
    assert dup_rev.status_code == 409

    # Admin hides review -> recalculates provider rating to 0.0
    mod_res = client.patch(
        f"/api/admin/reviews/{review_id}",
        headers=auth_headers(admin_token),
        json={"is_visible": False, "moderation_note": "Test moderation"},
    )
    assert mod_res.status_code == 200
    assert mod_res.json()["is_visible"] is False

    # Notifications check & mark-all-read
    notifs = client.get("/api/notifications", headers=auth_headers(cust1_token)).json()
    assert notifs["unread_count"] >= 1
    assert client.post("/api/notifications/read-all", headers=auth_headers(cust1_token)).status_code == 200

    # Create a second booking at 11:00 and test cancellation
    bk2 = client.post(
        "/api/bookings",
        headers=auth_headers(cust1_token),
        json={
            "provider_id": provider_id,
            "provider_service_id": service_id,
            "scheduled_date": str(target_date),
            "scheduled_time": "11:00:00",
            "service_address": "12 Koramangala",
            "problem_description": "Check kitchen socket",
            "payment_method": "cash",
        },
    ).json()
    cancel_res = client.post(
        f"/api/bookings/{bk2['id']}/cancel",
        headers=auth_headers(cust1_token),
        json={"reason": "Issue resolved on its own"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"

    # Admin dashboard & reports check
    dash = client.get("/api/admin/dashboard", headers=auth_headers(admin_token))
    assert dash.status_code == 200
    assert dash.json()["completed_bookings"] == 1
    assert dash.json()["cancelled_bookings"] == 1
    assert dash.json()["total_revenue"] == 450.0
