"""Voice assistant orchestration — STT → Chat → TTS."""

from __future__ import annotations

import base64
import uuid
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.chat import ChatRequest
from app.services.chat_service import ChatService
from app.voice.stt import transcribe_audio
from app.voice.tts import synthesize_speech


class VoiceService:
    @staticmethod
    def speech_to_text(
        audio_bytes: bytes,
        *,
        filename: str = "audio.webm",
        language: Optional[str] = None,
    ) -> dict[str, Any]:
        return transcribe_audio(audio_bytes, filename=filename, language=language)

    @staticmethod
    def text_to_speech(
        text: str,
        *,
        language: Optional[str] = None,
        slow: Optional[bool] = None,
    ) -> bytes:
        return synthesize_speech(text, language=language, slow=slow)

    @staticmethod
    def voice_chat(
        db: Session,
        user: User,
        audio_bytes: bytes,
        *,
        filename: str = "audio.webm",
        session_id: Optional[uuid.UUID] = None,
        language: Optional[str] = None,
        return_audio: bool = True,
    ) -> dict[str, Any]:
        """
        Full voice loop:
          1. Transcribe speech
          2. Run LangGraph chat
          3. Optionally synthesize AI reply as MP3
        """
        stt = VoiceService.speech_to_text(
            audio_bytes,
            filename=filename,
            language=language,
        )
        transcript = stt["text"]
        if not transcript:
            raise ValueError("Could not understand audio — empty transcript")

        chat = ChatService.send_message(
            db,
            user,
            ChatRequest(message=transcript, session_id=session_id),
        )

        audio_b64 = None
        if return_audio:
            mp3 = VoiceService.text_to_speech(chat.reply, language=language)
            audio_b64 = base64.b64encode(mp3).decode("ascii")

        return {
            "transcript": transcript,
            "stt_engine": stt.get("engine"),
            "stt_language": stt.get("language"),
            "session_id": str(chat.session_id),
            "reply": chat.reply,
            "model_used": chat.model_used,
            "tokens_used": chat.tokens_used,
            "context_sources": chat.context_sources or [],
            "audio_base64": audio_b64,
            "audio_format": "mp3" if audio_b64 else None,
        }
