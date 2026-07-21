"""Face recognition API schemas."""

import uuid
from typing import Any, Optional

from pydantic import BaseModel, Field


class FaceRecognitionResponse(BaseModel):
    recognized: bool
    user_id: Optional[uuid.UUID] = None
    matched_user_email: Optional[str] = None
    confidence: float
    face_detected: bool
    enrolled: bool = False
    image_path: Optional[str] = None
    message: str
    annotated_image_base64: Optional[str] = None
    attendance: Optional[dict[str, Any]] = None


class FaceEnrollRequest(BaseModel):
    """Optional metadata for face enrollment."""

    replace_existing: bool = Field(default=True)
