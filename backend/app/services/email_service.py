"""Email utilities for password reset and notifications."""

import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    """Send a password reset link to the configured SMTP server."""
    if not settings.smtp_host:
        logger.info("SMTP is not configured. Password reset link for %s: %s", recipient, reset_url)
        return

    message = EmailMessage()
    message["Subject"] = f"{settings.app_name} password reset request"
    message["From"] = settings.smtp_from
    message["To"] = recipient
    message.set_content(
        f"Hello,\n\n"
        f"We received a request to reset the password for your {settings.app_name} account. "
        f"If you did not request this, you can ignore this message.\n\n"
        f"Reset your password using the link below:\n{reset_url}\n\n"
        "This link will expire in one hour.\n\n"
        f"If you need help, contact support at {settings.smtp_from}.\n\n"
        "Best regards,\n"
        f"{settings.app_name} Team"
    )

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as smtp:
        if settings.smtp_port == 587 or settings.smtp_user:
            smtp.starttls()
        if settings.smtp_user and settings.smtp_password:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.send_message(message)
