import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional, require_role
from app.database.session import get_db
from app.models.booking import Booking
from app.models.diagnosis import RepairDiagnosis
from app.models.user import User
from app.schemas.diagnosis import (
    DiagnosisAnalyzeRequest,
    DiagnosisAnalyzeResponse,
    DiagnosisHistoryDetailOut,
    DiagnosisHistoryItemOut,
    LinkBookingRequest,
)
from app.services.diagnosis_engine import analyze_problem_description
from app.services.matcher import recommend_providers

router = APIRouter(prefix="/api/diagnosis", tags=["Smart Repair Diagnosis"])


@router.post("/analyze", response_model=DiagnosisAnalyzeResponse)
def analyze_repair_problem(
    payload: DiagnosisAnalyzeRequest,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    # Use saved customer location defaults if customer omitted explicit coords/city
    lat = payload.latitude
    lng = payload.longitude
    city = payload.city
    if current_user and current_user.role == "customer" and current_user.customer_profile:
        prof = current_user.customer_profile
        if lat is None and lng is None and prof.latitude is not None and prof.longitude is not None:
            lat = prof.latitude
            lng = prof.longitude
        if not city and prof.city:
            city = prof.city

    diag = analyze_problem_description(db, payload.problem_description)
    primary = diag["primary_issue"]
    cost = diag["cost_estimate"]

    match_result = recommend_providers(
        db=db,
        category_id=primary.get("category_id"),
        service_keywords=primary.get("service_keywords", []),
        estimated_min_cost=cost.get("estimated_min_cost"),
        estimated_max_cost=cost.get("estimated_max_cost"),
        customer_lat=lat,
        customer_lng=lng,
        customer_city=city,
        preferred_date=payload.preferred_date,
        max_results=payload.max_results,
    )

    history_id = None
    saved_to_history = False
    if current_user and current_user.role == "customer" and payload.save_history:
        record = RepairDiagnosis(
            customer_id=current_user.id,
            problem_description=payload.problem_description,
            location_city=city,
            latitude=lat,
            longitude=lng,
            primary_category_id=primary.get("category_id"),
            primary_category_name=primary.get("category_name"),
            primary_issue_title=primary["title"],
            severity=primary["severity"],
            confidence_score=primary["confidence_score"],
            insufficient_info=diag["insufficient_info"],
            estimated_min_cost=cost.get("estimated_min_cost"),
            estimated_max_cost=cost.get("estimated_max_cost"),
            diagnosis_result_json=json.dumps(diag),
            recommendations_json=json.dumps(match_result["recommendations"]),
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        history_id = record.id
        saved_to_history = True

    return DiagnosisAnalyzeResponse(
        history_id=history_id,
        saved_to_history=saved_to_history,
        analysis_method=diag["analysis_method"],
        is_preliminary_guidance=diag["is_preliminary_guidance"],
        disclaimer=diag["disclaimer"],
        insufficient_info=diag["insufficient_info"],
        follow_up_questions=diag["follow_up_questions"],
        primary_issue=primary,
        alternative_issues=diag["alternative_issues"],
        safety_warnings=diag["safety_warnings"],
        cost_estimate=cost,
        target_date=match_result["target_date"],
        total_candidates_evaluated=match_result["total_candidates_evaluated"],
        skipped_unavailable_count=match_result["skipped_unavailable_count"],
        matching_note=match_result["matching_note"],
        recommendations=match_result["recommendations"],
    )


@router.get("/history")
def list_diagnosis_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=50),
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(RepairDiagnosis)
        .filter(RepairDiagnosis.customer_id == current_user.id)
        .order_by(RepairDiagnosis.created_at.desc())
        .all()
    )
    total = len(rows)
    start = (page - 1) * page_size
    items = []
    for r in rows[start : start + page_size]:
        try:
            recs = json.loads(r.recommendations_json or "[]")
        except json.JSONDecodeError:
            recs = []
        items.append(
            DiagnosisHistoryItemOut(
                id=r.id,
                problem_description=r.problem_description,
                location_city=r.location_city,
                primary_category_id=r.primary_category_id,
                primary_category_name=r.primary_category_name,
                primary_issue_title=r.primary_issue_title,
                severity=r.severity,
                confidence_score=r.confidence_score,
                insufficient_info=r.insufficient_info,
                estimated_min_cost=float(r.estimated_min_cost)
                if r.estimated_min_cost is not None
                else None,
                estimated_max_cost=float(r.estimated_max_cost)
                if r.estimated_max_cost is not None
                else None,
                linked_booking_id=r.linked_booking_id,
                recommendation_count=len(recs),
                created_at=r.created_at,
            )
        )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/history/{diagnosis_id}", response_model=DiagnosisHistoryDetailOut)
def get_diagnosis_history_detail(
    diagnosis_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    record = db.query(RepairDiagnosis).filter(RepairDiagnosis.id == diagnosis_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diagnosis record not found.")
    if record.customer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this diagnosis record.",
        )

    try:
        diag_result = json.loads(record.diagnosis_result_json or "{}")
    except json.JSONDecodeError:
        diag_result = {}
    try:
        recs = json.loads(record.recommendations_json or "[]")
    except json.JSONDecodeError:
        recs = []

    return DiagnosisHistoryDetailOut(
        id=record.id,
        problem_description=record.problem_description,
        location_city=record.location_city,
        latitude=record.latitude,
        longitude=record.longitude,
        primary_category_id=record.primary_category_id,
        primary_category_name=record.primary_category_name,
        primary_issue_title=record.primary_issue_title,
        severity=record.severity,
        confidence_score=record.confidence_score,
        insufficient_info=record.insufficient_info,
        estimated_min_cost=float(record.estimated_min_cost)
        if record.estimated_min_cost is not None
        else None,
        estimated_max_cost=float(record.estimated_max_cost)
        if record.estimated_max_cost is not None
        else None,
        linked_booking_id=record.linked_booking_id,
        recommendation_count=len(recs),
        diagnosis_result=diag_result,
        recommendations=recs,
        created_at=record.created_at,
    )


@router.delete("/history/{diagnosis_id}")
def delete_diagnosis_history_item(
    diagnosis_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    record = db.query(RepairDiagnosis).filter(RepairDiagnosis.id == diagnosis_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diagnosis record not found.")
    if record.customer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this diagnosis record.",
        )
    db.delete(record)
    db.commit()
    return {"message": "Diagnosis history entry deleted."}


@router.patch("/history/{diagnosis_id}/link-booking")
def link_diagnosis_to_booking(
    diagnosis_id: int,
    payload: LinkBookingRequest,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    record = db.query(RepairDiagnosis).filter(RepairDiagnosis.id == diagnosis_id).first()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Diagnosis record not found.")
    if record.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    booking = db.query(Booking).filter(Booking.id == payload.booking_id).first()
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found.")

    record.linked_booking_id = booking.id
    db.commit()
    return {"id": record.id, "linked_booking_id": record.linked_booking_id}
