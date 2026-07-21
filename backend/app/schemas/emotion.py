"""Emotion detection API schemas."""

import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class EmotionResponse(BaseModel):
    id: uuid.UUID
    emotion: str
    confidence: float
    source: str
    session_id: Optional[uuid.UUID] = None
    raw_scores: Optional[dict[str, Any]] = None
    face_detected: bool
    detected_at: datetime
    bbox: Optional[dict[str, int]] = None
    method: Optional[str] = None
    annotated_image_base64: Optional[str] = None
    method: Optional[str] = None
    bbox: Optional[dict[str, int]] = None
    annotated_image_base64: Optional[str] = None


class EmotionRequest(BaseModel):
    """Optional JSON body fields when not using multipart upload."""

    session_id: Optional[uuid.UUID] = None
    source: str = Field(default="webcam", pattern="^(webcam|upload|face_recognition)$")
