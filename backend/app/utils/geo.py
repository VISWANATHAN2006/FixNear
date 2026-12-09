import math
from datetime import date, datetime, time, timedelta
from typing import List, Optional


def haversine_km(
    lat1: Optional[float],
    lng1: Optional[float],
    lat2: Optional[float],
    lng2: Optional[float],
) -> Optional[float]:
    """Calculate great-circle distance between two lat/lng coordinates in kilometers."""
    if lat1 is None or lng1 is None or lat2 is None or lng2 is None:
        return None
    earth_radius_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(earth_radius_km * c, 2)


def generate_time_slots(
    start_time: time,
    end_time: time,
    slot_duration_minutes: int = 60,
) -> List[str]:
    """Generate HH:MM slot start strings between start_time and end_time."""
    if slot_duration_minutes <= 0:
        slot_duration_minutes = 60
    base_date = date(2000, 1, 1)
    current = datetime.combine(base_date, start_time)
    limit = datetime.combine(base_date, end_time)
    slots: List[str] = []
    step = timedelta(minutes=slot_duration_minutes)
    while current + step <= limit:
        slots.append(current.strftime("%H:%M"))
        current += step
    return slots
