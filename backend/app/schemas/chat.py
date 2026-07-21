"""Chat API schemas."""

import uuid
from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=8000)
    session_id: Optional[uuid.UUID] = None


class ChatResponse(BaseModel):
    session_id: uuid.UUID
    user_message_id: uuid.UUID
    assistant_message_id: uuid.UUID
    reply: str
    model_used: Optional[str] = None
    tokens_used: Optional[int] = None
    context_sources: Optional[list[dict[str, Any]]] = None


class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    session_id: uuid.UUID
    role: str
    message: str
    model_used: Optional[str] = None
    tokens_used: Optional[int] = None
    context_sources: Optional[dict[str, Any]] = None
    created_at: datetime


class ChatHistoryResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[ChatMessageItem]
