from typing import Optional
from sqlalchemy.orm import Session

from app.models.booking import Notification
from app.models.user import User
from app.utils.email import send_email_notification


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "system",
    related_booking_id: Optional[int] = None,
    send_email: bool = True,
) -> Notification:
    """Create an in-app notification and optionally dispatch an SMTP email."""
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type,
        related_booking_id=related_booking_id,
    )
    db.add(notif)
    db.flush()

    if send_email:
        user = db.query(User).filter(User.id == user_id).first()
        if user and user.email:
            send_email_notification(user.email, title, message)

    return notif
