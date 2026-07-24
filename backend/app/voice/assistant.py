"""Voice assistant orchestration — STT → chat → TTS."""

from __future__ import annotations

import base64
import uuid
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.chat import ChatRequest
from app.services.chat_service import ChatService
from app.voice.stt import transcribe_audio_bytes
from app.voice.tts import synthesize_speech


def voice_chat(
    db: Session,
    user: User,
    audio_bytes: bytes,
    filename: str = "audio.webm",
    session_id: Optional[uuid.UUID] = None,
    speak_reply: bool = True,
) -> dict[str, Any]:
    """
    Transcribe audio, run LangGraph chat, optionally synthesize the reply.
    """
    transcript = transcribe_audio_bytes(audio_bytes, filename=filename)
    if not transcript:
        return {
            "transcript": "",
            "reply": "I could not hear any speech. Please try again.",
            "session_id": session_id,
            "audio_base64": None,
            "content_type": "audio/mpeg",
        }

    chat_result = ChatService.send_message(
        db,
        user,
        ChatRequest(message=transcript, session_id=session_id),
    )

    audio_b64 = None
    if speak_reply and chat_result.reply:
        mp3 = synthesize_speech(chat_result.reply)
        audio_b64 = base64.b64encode(mp3).decode("ascii")

    return {
        "transcript": transcript,
        "reply": chat_result.reply,
        "session_id": chat_result.session_id,
        "user_message_id": chat_result.user_message_id,
        "assistant_message_id": chat_result.assistant_message_id,
        "model_used": chat_result.model_used,
        "audio_base64": audio_b64,
        "content_type": "audio/mpeg",
    }
