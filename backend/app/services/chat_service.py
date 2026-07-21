"""Chat message persistence and LangGraph-powered assistant replies."""

import uuid
from typing import Optional

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.ai.graph import run_chat_graph
from app.models.chat_history import ChatHistory, ChatRole
from app.models.user import User
from app.schemas.chat import ChatHistoryResponse, ChatMessageItem, ChatRequest, ChatResponse


class ChatService:
    """
    Persists chat turns to PostgreSQL and generates replies via LangGraph:

    Planner → Memory (Postgres) → Knowledge Search (ChromaDB) → LLM → Response
    """

    @staticmethod
    def send_message(db: Session, user: User, payload: ChatRequest) -> ChatResponse:
        session_id = payload.session_id or uuid.uuid4()
        user_message = payload.message.strip()

        user_row = ChatHistory(
            user_id=user.id,
            session_id=session_id,
            role=ChatRole.USER,
            message=user_message,
        )
        db.add(user_row)
        db.flush()

        graph_result = run_chat_graph(
            db,
            user_id=user.id,
            session_id=session_id,
            question=user_message,
        )

        context_payload = {
            "sources": graph_result.get("context_sources") or [],
            "plan_intent": graph_result.get("plan_intent"),
            "memory": graph_result.get("memory_meta") or {},
        }

        assistant_row = ChatHistory(
            user_id=user.id,
            session_id=session_id,
            role=ChatRole.ASSISTANT,
            message=graph_result["reply"],
            model_used=graph_result.get("model_used"),
            tokens_used=graph_result.get("tokens_used"),
            planner_notes=graph_result.get("planner_notes"),
            context_sources=context_payload,
            extra_metadata={
                "pipeline": "langgraph",
                "fallback": graph_result.get("fallback", False),
                "error": graph_result.get("error"),
            },
        )
        db.add(assistant_row)
        db.commit()
        db.refresh(user_row)
        db.refresh(assistant_row)

        sources_list = graph_result.get("context_sources") or []
        return ChatResponse(
            session_id=session_id,
            user_message_id=user_row.id,
            assistant_message_id=assistant_row.id,
            reply=graph_result["reply"],
            model_used=assistant_row.model_used,
            tokens_used=assistant_row.tokens_used,
            context_sources=sources_list,
        )

    @staticmethod
    def get_history(
        db: Session,
        user: User,
        page: int = 1,
        page_size: int = 50,
        session_id: Optional[uuid.UUID] = None,
    ) -> ChatHistoryResponse:
        page = max(page, 1)
        page_size = min(max(page_size, 1), 100)

        query = db.query(ChatHistory).filter(ChatHistory.user_id == user.id)
        if session_id:
            query = query.filter(ChatHistory.session_id == session_id)

        total = query.with_entities(func.count(ChatHistory.id)).scalar() or 0
        rows = (
            query.order_by(desc(ChatHistory.created_at))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        items = [
            ChatMessageItem(
                id=row.id,
                session_id=row.session_id,
                role=row.role.value,
                message=row.message,
                model_used=row.model_used,
                tokens_used=row.tokens_used,
                context_sources=row.context_sources,
                created_at=row.created_at,
            )
            for row in rows
        ]

        return ChatHistoryResponse(
            total=total,
            page=page,
            page_size=page_size,
            items=items,
        )
