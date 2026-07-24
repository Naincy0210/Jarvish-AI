"""Text-to-speech via Google TTS (gTTS)."""

from __future__ import annotations

import io
import logging

from fastapi import HTTPException, status

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def synthesize_speech(text: str, language: str | None = None, slow: bool | None = None) -> bytes:
    """
    Convert text to MP3 audio bytes using gTTS.
    """
    cleaned = (text or "").strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text is required for speech synthesis",
        )
    if len(cleaned) > 5000:
        cleaned = cleaned[:5000]

    lang = language or settings.tts_language
    use_slow = settings.tts_slow if slow is None else slow

    try:
        from gtts import gTTS

        buffer = io.BytesIO()
        tts = gTTS(text=cleaned, lang=lang, slow=use_slow)
        tts.write_to_fp(buffer)
        buffer.seek(0)
        return buffer.read()
    except Exception as exc:
        logger.exception("gTTS failed")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Text-to-speech unavailable: {exc}",
        ) from exc
