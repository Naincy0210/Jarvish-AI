"""Emotion detection log model (DeepFace / webcam)."""

import enum
import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, Enum, Float, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class EmotionType(str, enum.Enum):
    """Supported emotion labels from the CV pipeline."""

    HAPPY = "happy"
    NEUTRAL = "neutral"
    SAD = "sad"
    ANGRY = "angry"
    SURPRISED = "surprised"


class EmotionSource(str, enum.Enum):
    """Input channel for emotion detection."""

    WEBCAM = "webcam"
    UPLOAD = "upload"
    FACE_RECOGNITION = "face_recognition"


class EmotionLog(Base):
    """
    Timestamped emotion snapshot for analytics and adaptive tutoring.

    raw_scores stores the full DeepFace probability distribution.
    """

    __tablename__ = "emotion_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    session_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        index=True,
        nullable=True,
    )
    emotion: Mapped[EmotionType] = mapped_column(
        Enum(EmotionType, name="emotion_type", native_enum=False),
        nullable=False,
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    source: Mapped[EmotionSource] = mapped_column(
        Enum(EmotionSource, name="emotion_source", native_enum=False),
        default=EmotionSource.WEBCAM,
        nullable=False,
    )
    image_path: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    raw_scores: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    detected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship("User", back_populates="emotion_logs")

    def __repr__(self) -> str:
        return (
            f"<EmotionLog id={self.id} user_id={self.user_id} "
            f"emotion={self.emotion.value} confidence={self.confidence:.2f}>"
        )
