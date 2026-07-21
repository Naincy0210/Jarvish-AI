"""Database utilities — seed data and maintenance scripts."""

from datetime import date, datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    Attendance,
    AttendanceSource,
    AttendanceStatus,
    ChatHistory,
    ChatRole,
    EmotionLog,
    EmotionSource,
    EmotionType,
    User,
)


def seed_demo_data(db: Session) -> None:
    """
    Insert a demo user with sample chat, attendance, and emotion records.
    Safe to call multiple times — skips if demo email already exists.
    """
    demo_email = "demo@jarvish.ai"
    existing = db.query(User).filter(User.email == demo_email).first()
    if existing:
        return

    user = User(
        id=uuid4(),
        email=demo_email,
        hashed_password=hash_password("DemoPass123!"),
        full_name="Demo Student",
        is_active=True,
        is_verified=True,
        preferences={"theme": "light", "voice_enabled": True},
    )
    db.add(user)
    db.flush()

    session_id = uuid4()
    db.add_all(
        [
            ChatHistory(
                user_id=user.id,
                session_id=session_id,
                role=ChatRole.USER,
                message="Explain photosynthesis in simple terms.",
            ),
            ChatHistory(
                user_id=user.id,
                session_id=session_id,
                role=ChatRole.ASSISTANT,
                message=(
                    "Photosynthesis is how plants use sunlight, water, and CO₂ "
                    "to make food (glucose) and release oxygen."
                ),
                model_used="gpt-4o-mini",
                tokens_used=120,
            ),
        ]
    )

    today = date.today()
    db.add(
        Attendance(
            user_id=user.id,
            attendance_date=today,
            check_in_time=datetime.now(timezone.utc),
            status=AttendanceStatus.PRESENT,
            source=AttendanceSource.SYSTEM,
            notes="Demo check-in",
        )
    )

    db.add(
        EmotionLog(
            user_id=user.id,
            session_id=session_id,
            emotion=EmotionType.HAPPY,
            confidence=0.87,
            source=EmotionSource.WEBCAM,
            raw_scores={
                "happy": 0.87,
                "neutral": 0.08,
                "sad": 0.02,
                "angry": 0.01,
                "surprised": 0.02,
            },
        )
    )

    db.commit()
