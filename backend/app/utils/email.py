import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger("fixnear.email")


def send_email_notification(to_email: str, subject: str, body: str) -> bool:
    """Send an email via SMTP when configured; otherwise log safely and return False."""
    settings = get_settings()
    if not settings.SMTP_ENABLED or not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.info("SMTP disabled/unconfigured; skipping email to %s (%s)", to_email, subject)
        return False

    msg = EmailMessage()
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email
    msg["Subject"] = f"[FixNear] {subject}"
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_USE_TLS:
                server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("Failed to send SMTP email to %s: %s", to_email, exc)
        return False
