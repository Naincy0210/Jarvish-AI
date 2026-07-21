"""Chat and chat history routes."""

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.chat import ChatHistoryResponse, ChatRequest, ChatResponse
from app.services.chat_service import ChatService

router = APIRouter(tags=["Chat"])


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a message and receive an AI tutor reply",
)
def send_chat_message(
    payload: ChatRequest,
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> ChatResponse:
    return ChatService.send_message(db, current_user, payload)


@router.get(
    "/chat-history",
    response_model=ChatHistoryResponse,
    summary="Retrieve paginated chat message history",
)
def get_chat_history(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 50,
    session_id: Annotated[Optional[uuid.UUID], Query()] = None,
) -> ChatHistoryResponse:
    return ChatService.get_history(
        db,
        current_user,
        page=page,
        page_size=page_size,
        session_id=session_id,
    )
