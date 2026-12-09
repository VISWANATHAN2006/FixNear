from datetime import datetime, timezone
from sqlalchemy import DateTime


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class TimestampMixin:
    created_at = None
    updated_at = None
