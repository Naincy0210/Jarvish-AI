"""Voice API schemas."""

from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class STTResponse(BaseModel):
    text: str


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    language: Optional[str] = Field(None, max_length=10)
    slow: Optional[bool] = None


class VoiceChatResponse(BaseModel):
    transcript: str
    reply: str
    session_id: Optional[UUID] = None
    user_message_id: Optional[UUID] = None
    assistant_message_id: Optional[UUID] = None
    model_used: Optional[str] = None
    audio_base64: Optional[str] = None
    content_type: str = "audio/mpeg"
