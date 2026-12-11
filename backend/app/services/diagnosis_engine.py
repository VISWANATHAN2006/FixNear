import re
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app.models.provider import ProviderProfile, ProviderService, ServiceCategory
from app.models.user import User
from app.services.diagnosis_rules import (
    DIAGNOSIS_RULES,
    HAZARD_GAS_KEYWORDS,
    HAZARD_GAS_WARNINGS,
    DiagnosisRule,
)

PRELIMINARY_DISCLAIMER = (
    "Preliminary rule-based guidance only (not a trained ML model or guaranteed "
    "professional diagnosis). Always have a qualified technician inspect the issue on-site."
)
COST_DISCLAIMER = (
    "Approximate estimate only, not a guaranteed quote. Final charges depend on on-site "
    "inspection, spare parts required, and complexity."
)


def _normalize_text(text: str) -> Tuple[str, set]:
    cleaned = re.sub(r"[^a-z0-9\s\-]", " ", text.lower())
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    tokens = set(cleaned.split())
    return cleaned, tokens


def _score_rule(rule: DiagnosisRule, normalized_text: str, tokens: set) -> Tuple[float, List[str]]:
    score = 0.0
    matched_signals: List[str] = []

    for phrase in rule.phrases:
        if phrase in normalized_text:
            score += 3.0
            matched_signals.append(phrase)

    for kw in rule.keywords:
        if kw in tokens or (len(kw) >= 4 and f" {kw}" in f" {normalized_text}"):
            if kw not in matched_signals:
                score += 1.2
                matched_signals.append(kw)

    return score, matched_signals


def _estimate_cost_for_rule(
    db: Session,
    rule: DiagnosisRule,
    category_id: Optional[int],
    severity: str,
) -> Dict[str, Any]:
    min_cost = rule.base_min_cost
    max_cost = rule.base_max_cost
    basis_parts = ["Rule-based issue baseline"]

    if category_id is not None:
        live_services = (
            db.query(ProviderService)
            .join(ProviderProfile, ProviderService.provider_id == ProviderProfile.id)
            .join(User, ProviderProfile.user_id == User.id)
            .filter(
                ProviderService.category_id == category_id,
                ProviderService.is_active.is_(True),
                ProviderProfile.verification_status == "approved",
                User.is_active.is_(True),
            )
            .all()
        )
        if live_services:
            cat_prices = [float(s.price) for s in live_services]
            matching_kw_prices = [
                float(s.price)
                for s in live_services
                if any(
                    kw in (s.title + " " + (s.description or "")).lower()
                    for kw in rule.service_keywords
                )
            ]
            ref_prices = matching_kw_prices if matching_kw_prices else cat_prices
            if ref_prices:
                live_min = min(ref_prices)
                live_max = max(ref_prices)
                # Blend rule baseline with observed local service rates conservatively
                min_cost = round(min(min_cost, live_min) if matching_kw_prices else (min_cost + live_min) / 2.0, -1)
                max_cost = round(max(max_cost, live_max * 1.15), -1)
                basis_parts.append(
                    f"aligned with {len(ref_prices)} active local service listing(s)"
                )

    if severity == "High":
        max_cost = round(max_cost * 1.15, -1)
        basis_parts.append("includes high-severity diagnostic buffer")

    min_cost = max(150.0, float(min_cost))
    max_cost = max(min_cost + 200.0, float(max_cost))

    return {
        "is_approximate": True,
        "currency": "INR",
        "estimated_min_cost": min_cost,
        "estimated_max_cost": max_cost,
        "price_range_text": f"INR {int(min_cost)} - {int(max_cost)} (approx.)",
        "estimation_basis": "; ".join(basis_parts),
        "cost_disclaimer": COST_DISCLAIMER,
    }


def analyze_problem_description(
    db: Session,
    problem_description: str,
) -> Dict[str, Any]:
    """Run local rule-based repair diagnosis and approximate cost estimation."""
    normalized_text, tokens = _normalize_text(problem_description)

    categories = db.query(ServiceCategory).filter(ServiceCategory.is_active.is_(True)).all()
    cat_by_slug = {c.slug: c for c in categories}

    # Check critical gas hazards across any description
    gas_hazard_detected = any(gk in normalized_text for gk in HAZARD_GAS_KEYWORDS)

    scored_rules: List[Tuple[float, DiagnosisRule, List[str]]] = []
    for rule in DIAGNOSIS_RULES:
        raw_score, signals = _score_rule(rule, normalized_text, tokens)
        if raw_score > 0:
            scored_rules.append((raw_score, rule, signals))

    scored_rules.sort(key=lambda item: item[0], reverse=True)

    # Handle insufficient or unrecognized description gracefully
    if not scored_rules or (scored_rules[0][0] < 1.2 and len(tokens) < 3):
        safety_warnings = list(HAZARD_GAS_WARNINGS) if gas_hazard_detected else []
        if "spark" in tokens or "smoke" in tokens or "fire" in tokens:
            safety_warnings.append(
                "SAFETY WARNING: If you notice sparks, smoke, or burning smell, switch off the main power supply immediately."
            )

        return {
            "analysis_method": "rule_based_keyword_and_phrase_engine",
            "is_preliminary_guidance": True,
            "disclaimer": PRELIMINARY_DISCLAIMER,
            "insufficient_info": True,
            "follow_up_questions": [
                "Which appliance, fixture, or vehicle is affected (e.g., split AC, kitchen tap, MCB panel, bike)?",
                "What exact symptom are you seeing (e.g., leaking, not cooling, tripping breaker, strange noise)?",
                "How urgent is the issue or are there any warning signs like sparks, smoke, or heavy water leak?",
            ],
            "primary_issue": {
                "issue_code": "general_inspection_needed",
                "title": "Insufficient Details — General On-Site Inspection Recommended",
                "category_slug": None,
                "category_id": None,
                "category_name": "General Inspection",
                "severity": "High" if gas_hazard_detected else "Medium",
                "confidence_score": 15.0,
                "possible_causes": [
                    "Problem description does not contain enough specific symptom or appliance keywords."
                ],
                "matched_signals": [],
                "service_keywords": [],
            },
            "alternative_issues": [],
            "safety_warnings": safety_warnings,
            "cost_estimate": {
                "is_approximate": True,
                "currency": "INR",
                "estimated_min_cost": None,
                "estimated_max_cost": None,
                "price_range_text": "Insufficient information for an approximate estimate",
                "estimation_basis": "More symptom or category details are needed before estimating a repair cost range.",
                "cost_disclaimer": COST_DISCLAIMER,
            },
        }

    top_score, top_rule, top_signals = scored_rules[0]
    top_cat = cat_by_slug.get(top_rule.category_slug)

    # Confidence calculation bounded cleanly to [35%, 95%] for rule-based matching
    confidence = round(min(95.0, max(35.0, 32.0 + (top_score * 13.5))), 1)
    severity = "High" if gas_hazard_detected else top_rule.severity

    safety_warnings = list(top_rule.safety_warnings)
    if gas_hazard_detected:
        for w in HAZARD_GAS_WARNINGS:
            if w not in safety_warnings:
                safety_warnings.insert(0, w)
    if "battery" in tokens and "swollen" in tokens:
        sw_msg = "BATTERY HAZARD: Keep a swollen battery away from heat and do not charge or puncture it."
        if sw_msg not in safety_warnings:
            safety_warnings.append(sw_msg)

    alternatives = []
    for alt_score, alt_rule, alt_signals in scored_rules[1:3]:
        if alt_score >= 1.2:
            alt_cat = cat_by_slug.get(alt_rule.category_slug)
            alternatives.append(
                {
                    "issue_code": alt_rule.issue_code,
                    "title": alt_rule.title,
                    "category_slug": alt_rule.category_slug,
                    "category_id": alt_cat.id if alt_cat else None,
                    "category_name": alt_cat.name if alt_cat else alt_rule.category_slug,
                    "severity": alt_rule.severity,
                    "confidence_score": round(min(85.0, max(25.0, 28.0 + (alt_score * 12.0))), 1),
                    "possible_causes": alt_rule.possible_causes,
                    "matched_signals": alt_signals,
                    "service_keywords": alt_rule.service_keywords,
                }
            )

    cost_estimate = _estimate_cost_for_rule(
        db=db,
        rule=top_rule,
        category_id=top_cat.id if top_cat else None,
        severity=severity,
    )

    follow_ups = []
    if confidence < 55.0:
        follow_ups.append(
            "Adding the exact appliance/fixture name or error symptom can improve diagnosis accuracy."
        )

    return {
        "analysis_method": "rule_based_keyword_and_phrase_engine",
        "is_preliminary_guidance": True,
        "disclaimer": PRELIMINARY_DISCLAIMER,
        "insufficient_info": False,
        "follow_up_questions": follow_ups,
        "primary_issue": {
            "issue_code": top_rule.issue_code,
            "title": top_rule.title,
            "category_slug": top_rule.category_slug,
            "category_id": top_cat.id if top_cat else None,
            "category_name": top_cat.name if top_cat else top_rule.category_slug,
            "severity": severity,
            "confidence_score": confidence,
            "possible_causes": top_rule.possible_causes,
            "matched_signals": top_signals,
            "service_keywords": top_rule.service_keywords,
        },
        "alternative_issues": alternatives,
        "safety_warnings": safety_warnings,
        "cost_estimate": cost_estimate,
    }
