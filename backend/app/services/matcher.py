from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.provider import ProviderAvailability, ProviderProfile, ProviderService
from app.models.user import User
from app.utils.geo import generate_time_slots, haversine_km


def _check_provider_slot_readiness(
    db: Session,
    provider: ProviderProfile,
    target_date: date,
) -> Dict[str, Any]:
    if not provider.is_available:
        return {
            "has_open_slots": False,
            "open_slot_count": 0,
            "next_open_slot": None,
            "reason": "Provider is currently marked unavailable",
        }

    avail = (
        db.query(ProviderAvailability)
        .filter(
            ProviderAvailability.provider_id == provider.id,
            ProviderAvailability.day_of_week == target_date.weekday(),
            ProviderAvailability.is_available.is_(True),
        )
        .first()
    )
    if not avail:
        return {
            "has_open_slots": False,
            "open_slot_count": 0,
            "next_open_slot": None,
            "reason": f"Not working on {target_date.strftime('%A')}",
        }

    all_slots = generate_time_slots(avail.start_time, avail.end_time, avail.slot_duration_minutes)
    booked_rows = (
        db.query(Booking)
        .filter(
            Booking.provider_id == provider.id,
            Booking.scheduled_date == target_date,
            Booking.status.in_(["Pending", "Accepted", "In Progress"]),
        )
        .all()
    )
    booked_times = {b.scheduled_time.strftime("%H:%M") for b in booked_rows}

    now = datetime.now()
    open_slots = [
        s
        for s in all_slots
        if s not in booked_times
        and (target_date > now.date() or (target_date == now.date() and s > now.strftime("%H:%M")))
    ]
    return {
        "has_open_slots": len(open_slots) > 0,
        "open_slot_count": len(open_slots),
        "next_open_slot": open_slots[0] if open_slots else None,
        "reason": (
            f"{len(open_slots)} open slot(s) on {target_date.isoformat()}"
            if open_slots
            else f"No open slots on {target_date.isoformat()}"
        ),
    }


def _select_best_service(
    services: List[ProviderService],
    target_category_id: Optional[int],
    service_keywords: List[str],
) -> Tuple[Optional[ProviderService], int]:
    """Return best matching active service and a raw keyword match count."""
    if not services:
        return None, 0

    best_svc: Optional[ProviderService] = None
    best_rank = -1.0
    best_kw_hits = 0

    for svc in services:
        cat_match = 1 if (target_category_id is not None and svc.category_id == target_category_id) else 0
        if target_category_id is not None and cat_match == 0:
            continue

        text = f"{svc.title} {svc.description or ''}".lower()
        kw_hits = sum(1 for kw in service_keywords if kw in text)
        rank = (cat_match * 10.0) + (kw_hits * 2.5) - (float(svc.price) * 0.0001)
        if rank > best_rank:
            best_rank = rank
            best_svc = svc
            best_kw_hits = kw_hits

    return best_svc, best_kw_hits


def recommend_providers(
    db: Session,
    category_id: Optional[int],
    service_keywords: List[str],
    estimated_min_cost: Optional[float],
    estimated_max_cost: Optional[float],
    customer_lat: Optional[float] = None,
    customer_lng: Optional[float] = None,
    customer_city: Optional[str] = None,
    preferred_date: Optional[date] = None,
    max_results: int = 5,
) -> Dict[str, Any]:
    """Rank approved providers using weighted skill, distance, availability, rating, and price signals."""
    target_date = preferred_date or (date.today() + timedelta(days=1))

    providers = (
        db.query(ProviderProfile)
        .join(User, ProviderProfile.user_id == User.id)
        .filter(
            ProviderProfile.verification_status == "approved",
            User.is_active.is_(True),
        )
        .all()
    )

    recommendations: List[Dict[str, Any]] = []
    skipped_unavailable = 0

    for prov in providers:
        if not prov.is_available:
            skipped_unavailable += 1
            continue

        active_services = [s for s in prov.services if s.is_active]
        if not active_services:
            continue

        matched_service, kw_hits = _select_best_service(
            active_services, category_id, service_keywords
        )

        # If a specific category was diagnosed and provider doesn't cover it at all, skip
        if category_id is not None and matched_service is None:
            continue
        if matched_service is None:
            matched_service = min(active_services, key=lambda s: float(s.price))

        explanations: List[str] = []

        # 1. Skill & Service Relevance (0 - 35 points)
        if category_id is not None:
            skill_score = 24.0
            if kw_hits > 0:
                skill_score = min(35.0, 26.0 + kw_hits * 3.5)
                explanations.append(
                    f"Offers '{matched_service.title}' matching your diagnosed repair need"
                )
            else:
                cat_name = matched_service.category.name if matched_service.category else "this category"
                explanations.append(f"Verified specialist in {cat_name}")
        else:
            skill_score = 18.0
            explanations.append(f"Offers general service '{matched_service.title}' for inspection")

        # Bonus for hands-on experience
        if prov.experience_years >= 5:
            skill_score = min(35.0, skill_score + 2.0)

        # 2. Distance & Coverage (0 - 25 points)
        distance_km = haversine_km(customer_lat, customer_lng, prov.latitude, prov.longitude)
        if distance_km is not None:
            if distance_km <= prov.coverage_radius_km:
                ratio = max(0.0, 1.0 - (distance_km / max(prov.coverage_radius_km, 1.0)))
                distance_score = round(10.0 + (15.0 * ratio), 1)
                explanations.append(
                    f"{distance_km} km away (within {int(prov.coverage_radius_km)} km service radius)"
                )
            else:
                distance_score = 4.0
                explanations.append(
                    f"{distance_km} km away (slightly outside standard {int(prov.coverage_radius_km)} km radius)"
                )
        elif customer_city and prov.base_city and customer_city.strip().lower() in prov.base_city.lower():
            distance_score = 18.0
            explanations.append(f"Located in {prov.base_city}, {prov.base_state or 'Tamil Nadu'}")
        else:
            distance_score = 12.5
            explanations.append(
                f"Based in {prov.base_city or 'local area'} (exact GPS distance unavailable)"
            )

        # 3. Rating & Completed Jobs (0 - 20 points)
        if prov.total_reviews > 0:
            rating_norm = min(5.0, max(0.0, prov.avg_rating)) / 5.0
            confidence_factor = min(1.0, prov.total_reviews / 3.0)
            rating_score = round((rating_norm * 16.0) + (confidence_factor * 4.0), 1)
            explanations.append(
                f"Rated {round(prov.avg_rating, 1)}/5 across {prov.total_reviews} review(s)"
            )
        else:
            rating_score = 10.0
            explanations.append("Newly onboarded approved provider (no customer reviews yet)")

        # 4. Availability Readiness (0 - 10 points)
        slot_info = _check_provider_slot_readiness(db, prov, target_date)
        if slot_info["has_open_slots"]:
            availability_score = 10.0
            explanations.append(
                f"Available on {target_date.isoformat()} (next open slot: {slot_info['next_open_slot']})"
            )
        else:
            availability_score = 3.0
            explanations.append(slot_info["reason"])

        # 5. Price Fit vs Approximate Estimate (0 - 10 points)
        svc_price = float(matched_service.price)
        if estimated_min_cost is not None and estimated_max_cost is not None:
            if svc_price <= estimated_max_cost:
                price_score = 10.0 if svc_price >= estimated_min_cost * 0.7 else 8.5
                explanations.append(
                    f"Listed rate INR {int(svc_price)} fits within approximate estimate"
                )
            else:
                overage = (svc_price - estimated_max_cost) / max(estimated_max_cost, 1.0)
                price_score = round(max(2.0, 7.0 - overage * 5.0), 1)
        else:
            price_score = 7.0

        total_score = round(
            min(100.0, skill_score + distance_score + rating_score + availability_score + price_score),
            1,
        )

        recommendations.append(
            {
                "provider_id": prov.id,
                "user_id": prov.user_id,
                "business_name": prov.business_name,
                "provider_name": prov.user.full_name,
                "base_city": prov.base_city,
                "base_state": prov.base_state,
                "experience_years": prov.experience_years,
                "avg_rating": round(prov.avg_rating, 2),
                "total_reviews": prov.total_reviews,
                "total_completed_jobs": prov.total_completed_jobs,
                "distance_km": distance_km,
                "is_available": prov.is_available,
                "open_slots_on_date": slot_info["open_slot_count"],
                "next_open_slot": slot_info["next_open_slot"],
                "matched_service": {
                    "id": matched_service.id,
                    "title": matched_service.title,
                    "category_id": matched_service.category_id,
                    "category_name": matched_service.category.name if matched_service.category else None,
                    "price": svc_price,
                    "price_unit": matched_service.price_unit,
                    "duration_minutes": matched_service.duration_minutes,
                },
                "match_score": total_score,
                "score_breakdown": {
                    "skill_score": round(skill_score, 1),
                    "distance_score": round(distance_score, 1),
                    "rating_score": round(rating_score, 1),
                    "availability_score": round(availability_score, 1),
                    "price_score": round(price_score, 1),
                },
                "explanation_reasons": explanations,
            }
        )

    recommendations.sort(key=lambda r: (-r["match_score"], -(r["avg_rating"])))
    top_recommendations = recommendations[:max_results]

    matching_note = None
    if not top_recommendations:
        matching_note = (
            "No approved and currently available providers matched this category right now."
            if skipped_unavailable == 0
            else "Matching providers exist in this category but are currently marked unavailable."
        )

    return {
        "target_date": target_date.isoformat(),
        "total_candidates_evaluated": len(recommendations),
        "skipped_unavailable_count": skipped_unavailable,
        "matching_note": matching_note,
        "recommendations": top_recommendations,
    }
