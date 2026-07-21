"""Voice API schemas."""

from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class STTResponse(BaseModel):
    text: str
    language: Optional[str] = None
    engine: Optional[str] = None
    duration_estimate: Optional[float] = None


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4500)
    language: Optional[str] = Field(default=None, max_length=10)
    slow: Optional[bool] = None


class TTSResponse(BaseModel):
    audio_base64: str
    audio_format: str = "mp3"
    text: str
    language: str


class VoiceChatResponse(BaseModel):
    transcript: str
    stt_engine: Optional[str] = None
    stt_language: Optional[str] = None
    session_id: UUID
    reply: str
    model_used: Optional[str] = None
    tokens_used: Optional[int] = None
    context_sources: Optional[list[dict[str, Any]]] = None
    audio_base64: Optional[str] = None
    audio_format: Optional[str] = None
