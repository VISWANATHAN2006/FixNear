import os
import sys
from datetime import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_diagnosis.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-pytest-suite-only-12345")

from app.core.security import hash_password
from app.database.session import Base, get_db
from app.models import (
    ProviderAvailability,
    ProviderProfile,
    ProviderService,
    ServiceCategory,
    User,
)
from main import app

TEST_DB_URL = "sqlite:///./test_diagnosis.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_diag_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="module", autouse=True)
def setup_diagnosis_test_db():
    prev_override = app.dependency_overrides.get(get_db)
    app.dependency_overrides[get_db] = override_diag_get_db

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        cat_elec = ServiceCategory(
            name="Electricians",
            slug="electricians",
            description="Electrical repair",
            icon_name="Zap",
            is_active=True,
        )
        cat_ac = ServiceCategory(
            name="AC Technicians",
            slug="ac-technicians",
            description="AC repair",
            icon_name="Wind",
            is_active=True,
        )
        db.add_all([cat_elec, cat_ac])
        db.flush()

        # Customers
        c1 = User(
            email="diag_c1@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="Karthik Cust",
            role="customer",
            is_active=True,
        )
        c2 = User(
            email="diag_c2@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="Priya Cust",
            role="customer",
            is_active=True,
        )
        # Providers
        p1_u = User(
            email="diag_p1@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="Murugan Pro",
            role="provider",
            is_active=True,
        )
        p2_u = User(
            email="diag_p2@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="FarAway Pro",
            role="provider",
            is_active=True,
        )
        p3_u = User(
            email="diag_p3@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="Unavailable Pro",
            role="provider",
            is_active=True,
        )
        p4_u = User(
            email="diag_p4@example.com",
            password_hash=hash_password("Pass1234"),
            full_name="Pending Pro",
            role="provider",
            is_active=True,
        )
        db.add_all([c1, c2, p1_u, p2_u, p3_u, p4_u])
        db.flush()

        # Provider 1: Close to Perambalur Town, high rating, matching MCB service
        p1 = ProviderProfile(
            user_id=p1_u.id,
            business_name="Perambalur VoltCare",
            experience_years=8,
            base_city="Perambalur",
            base_state="Tamil Nadu",
            latitude=11.2342,
            longitude=78.8807,
            coverage_radius_km=25.0,
            verification_status="approved",
            is_available=True,
            avg_rating=4.9,
            total_reviews=10,
            total_completed_jobs=20,
        )
        # Provider 2: Further away, lower rating, missing coordinates edge case on service
        p2 = ProviderProfile(
            user_id=p2_u.id,
            business_name="Kunnam PowerWorks",
            experience_years=2,
            base_city="Kunnam",
            base_state="Tamil Nadu",
            latitude=11.2356,
            longitude=79.0273,
            coverage_radius_km=20.0,
            verification_status="approved",
            is_available=True,
            avg_rating=3.5,
            total_reviews=2,
            total_completed_jobs=3,
        )
        # Provider 3: Unavailable
        p3 = ProviderProfile(
            user_id=p3_u.id,
            business_name="Offline Electricals",
            experience_years=6,
            base_city="Perambalur",
            base_state="Tamil Nadu",
            latitude=11.2342,
            longitude=78.8807,
            coverage_radius_km=15.0,
            verification_status="approved",
            is_available=False,
            avg_rating=5.0,
            total_reviews=5,
        )
        # Provider 4: Pending approval
        p4 = ProviderProfile(
            user_id=p4_u.id,
            business_name="Unapproved Sparks",
            experience_years=4,
            base_city="Perambalur",
            base_state="Tamil Nadu",
            latitude=11.2342,
            longitude=78.8807,
            coverage_radius_km=15.0,
            verification_status="pending",
            is_available=True,
        )
        db.add_all([p1, p2, p3, p4])
        db.flush()

        for p in (p1, p2, p3, p4):
            for day in range(7):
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

        db.add_all(
            [
                ProviderService(
                    provider_id=p1.id,
                    category_id=cat_elec.id,
                    title="MCB & Short Circuit Repair",
                    description="Fix tripping MCB, fuse board, and switch sparks.",
                    price=499.0,
                    price_unit="visit",
                    duration_minutes=60,
                    is_active=True,
                ),
                ProviderService(
                    provider_id=p2.id,
                    category_id=cat_elec.id,
                    title="General Light Fitting",
                    description="Basic tube light check.",
                    price=350.0,
                    price_unit="fixed",
                    duration_minutes=45,
                    is_active=True,
                ),
                ProviderService(
                    provider_id=p3.id,
                    category_id=cat_elec.id,
                    title="MCB Repair",
                    description="MCB check",
                    price=400.0,
                    price_unit="fixed",
                    duration_minutes=60,
                    is_active=True,
                ),
                ProviderService(
                    provider_id=p4.id,
                    category_id=cat_elec.id,
                    title="MCB Repair",
                    description="MCB check",
                    price=400.0,
                    price_unit="fixed",
                    duration_minutes=60,
                    is_active=True,
                ),
            ]
        )
        db.commit()
    finally:
        db.close()

    yield

    if prev_override is not None:
        app.dependency_overrides[get_db] = prev_override
    else:
        app.dependency_overrides.pop(get_db, None)

    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    db_file = BACKEND_DIR / "test_diagnosis.db"
    if db_file.exists():
        db_file.unlink()


client = TestClient(app)


def _login(email: str, password: str = "Pass1234") -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_guest_electrical_diagnosis_safety_warning_and_cost_estimate():
    res = client.post(
        "/api/diagnosis/analyze",
        json={
            "problem_description": "My main MCB keeps tripping and there are sparks and burning smell near the switchboard.",
            "latitude": 11.2350,
            "longitude": 78.8810,
            "city": "Perambalur",
        },
    )
    assert res.status_code == 200
    data = res.json()

    assert data["saved_to_history"] is False
    assert data["history_id"] is None
    assert data["analysis_method"] == "rule_based_keyword_and_phrase_engine"
    assert data["is_preliminary_guidance"] is True
    assert "not a trained ml" in data["disclaimer"].lower()
    assert data["insufficient_info"] is False

    primary = data["primary_issue"]
    assert primary["category_slug"] == "electricians"
    assert primary["severity"] == "High"
    assert primary["confidence_score"] >= 50.0
    assert any("ELECTRICAL HAZARD" in w for w in data["safety_warnings"])

    cost = data["cost_estimate"]
    assert cost["is_approximate"] is True
    assert cost["estimated_min_cost"] is not None
    assert cost["estimated_max_cost"] > cost["estimated_min_cost"]
    assert "approximate" in cost["cost_disclaimer"].lower()


def test_gas_hazard_and_insufficient_input_handling():
    # Gas hazard warning triggered even in short multi-word prompt
    gas_res = client.post(
        "/api/diagnosis/analyze",
        json={"problem_description": "Strong LPG gas leak smell in kitchen cylinder area"},
    )
    assert gas_res.status_code == 200
    gas_data = gas_res.json()
    assert gas_data["primary_issue"]["severity"] == "High"
    assert any("CRITICAL GAS SAFETY" in w for w in gas_data["safety_warnings"])

    # Insufficient/vague description handled gracefully without inventing prices
    vague_res = client.post(
        "/api/diagnosis/analyze",
        json={"problem_description": "please help fix something"},
    )
    assert vague_res.status_code == 200
    vague_data = vague_res.json()
    assert vague_data["insufficient_info"] is True
    assert vague_data["cost_estimate"]["estimated_min_cost"] is None
    assert vague_data["cost_estimate"]["estimated_max_cost"] is None
    assert len(vague_data["follow_up_questions"]) >= 1


def test_diagnosis_invalid_inputs():
    assert client.post("/api/diagnosis/analyze", json={"problem_description": "   "}).status_code == 422
    assert client.post("/api/diagnosis/analyze", json={"problem_description": "hi"}).status_code == 422
    assert (
        client.post(
            "/api/diagnosis/analyze",
            json={"problem_description": "AC not cooling", "latitude": 200.0, "longitude": 78.8},
        ).status_code
        == 422
    )


def test_intelligent_provider_matching_and_missing_location_safety():
    # With coordinates near Perambalur Town
    res = client.post(
        "/api/diagnosis/analyze",
        json={
            "problem_description": "MCB tripping and short circuit in switchboard",
            "latitude": 11.2345,
            "longitude": 78.8805,
        },
    )
    assert res.status_code == 200
    recs = res.json()["recommendations"]

    # Only the 2 approved & available providers should appear (unavailable & pending excluded)
    biz_names = [r["business_name"] for r in recs]
    assert "Perambalur VoltCare" in biz_names
    assert "Kunnam PowerWorks" in biz_names
    assert "Offline Electricals" not in biz_names
    assert "Unapproved Sparks" not in biz_names

    # Perambalur VoltCare should rank #1 (closer, higher rating, exact MCB keyword match)
    assert recs[0]["business_name"] == "Perambalur VoltCare"
    assert recs[0]["match_score"] > recs[1]["match_score"]
    assert len(recs[0]["explanation_reasons"]) >= 3
    assert recs[0]["distance_km"] is not None

    # Without customer coordinates -> must succeed safely without crashing
    no_loc_res = client.post(
        "/api/diagnosis/analyze",
        json={"problem_description": "MCB tripping and short circuit in switchboard"},
    )
    assert no_loc_res.status_code == 200
    no_loc_recs = no_loc_res.json()["recommendations"]
    assert len(no_loc_recs) == 2
    assert no_loc_recs[0]["distance_km"] is None


def test_diagnosis_history_auth_isolation_and_crud():
    # Unauthenticated history endpoints -> 401
    assert client.get("/api/diagnosis/history").status_code == 401
    assert client.get("/api/diagnosis/history/1").status_code == 401
    assert client.delete("/api/diagnosis/history/1").status_code == 401

    c1_tok = _login("diag_c1@example.com")
    c2_tok = _login("diag_c2@example.com")
    p1_tok = _login("diag_p1@example.com")

    # Provider cannot access customer diagnosis history -> 403
    assert (
        client.get("/api/diagnosis/history", headers={"Authorization": f"Bearer {p1_tok}"}).status_code
        == 403
    )

    # Customer 1 runs diagnosis -> saved automatically
    ana = client.post(
        "/api/diagnosis/analyze",
        headers={"Authorization": f"Bearer {c1_tok}"},
        json={"problem_description": "MCB tripping and sparks in bedroom"},
    )
    assert ana.status_code == 200
    assert ana.json()["saved_to_history"] is True
    hist_id = ana.json()["history_id"]
    assert hist_id is not None

    # Customer 1 sees it in history list and detail
    list_res = client.get(
        "/api/diagnosis/history", headers={"Authorization": f"Bearer {c1_tok}"}
    )
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1
    assert list_res.json()["items"][0]["id"] == hist_id

    det_res = client.get(
        f"/api/diagnosis/history/{hist_id}",
        headers={"Authorization": f"Bearer {c1_tok}"},
    )
    assert det_res.status_code == 200
    assert len(det_res.json()["recommendations"]) == 2

    # Customer 2 sees empty history and gets 403 accessing/deleting Customer 1's record
    c2_list = client.get(
        "/api/diagnosis/history", headers={"Authorization": f"Bearer {c2_tok}"}
    )
    assert c2_list.status_code == 200
    assert c2_list.json()["total"] == 0

    assert (
        client.get(
            f"/api/diagnosis/history/{hist_id}",
            headers={"Authorization": f"Bearer {c2_tok}"},
        ).status_code
        == 403
    )
    assert (
        client.delete(
            f"/api/diagnosis/history/{hist_id}",
            headers={"Authorization": f"Bearer {c2_tok}"},
        ).status_code
        == 403
    )

    # Customer 1 deletes own record
    del_res = client.delete(
        f"/api/diagnosis/history/{hist_id}",
        headers={"Authorization": f"Bearer {c1_tok}"},
    )
    assert del_res.status_code == 200
    assert (
        client.get(
            f"/api/diagnosis/history/{hist_id}",
            headers={"Authorization": f"Bearer {c1_tok}"},
        ).status_code
        == 404
    )
