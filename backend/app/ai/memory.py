"""PostgreSQL-backed conversational memory for LangGraph."""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import asc
from sqlalchemy.orm import Session

from app.models.chat_history import ChatHistory, ChatRole


def load_conversation_memory(
    db: Session,
    user_id: uuid.UUID,
    session_id: uuid.UUID,
    limit: int = 12,
) -> list[dict[str, str]]:
    """
    Load recent messages for a chat session from PostgreSQL.

    Returns a list of {role, content} dicts suitable for LLM prompts.
    """
    rows = (
        db.query(ChatHistory)
        .filter(
            ChatHistory.user_id == user_id,
            ChatHistory.session_id == session_id,
        )
        .order_by(asc(ChatHistory.created_at))
        .limit(limit)
        .all()
    )
    return [{"role": row.role.value, "content": row.message} for row in rows]


def format_memory_for_prompt(messages: list[dict[str, str]]) -> str:
    """Render conversation history as a readable prompt block."""
    if not messages:
        return "No prior messages in this session."

    lines: list[str] = []
    for msg in messages:
        role = msg["role"].upper()
        lines.append(f"{role}: {msg['content']}")
    return "\n".join(lines)


def memory_summary(messages: list[dict[str, str]]) -> dict[str, Any]:
    """Compact metadata describing loaded memory."""
    return {
        "message_count": len(messages),
        "has_history": len(messages) > 0,
        "roles": sorted({m["role"] for m in messages}),
    }
