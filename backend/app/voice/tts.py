"""Text-to-speech using Google TTS (gTTS)."""

from __future__ import annotations

import io
import logging
from typing import Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def synthesize_speech(
    text: str,
    *,
    language: Optional[str] = None,
    slow: Optional[bool] = None,
) -> bytes:
    """
    Convert text to MP3 audio bytes via Google TTS.
    """
    cleaned = (text or "").strip()
    if not cleaned:
        raise ValueError("Empty text for TTS")

    # gTTS has practical length limits — truncate safely for tutor replies
    if len(cleaned) > 4500:
        cleaned = cleaned[:4490] + "…"

    lang = language or settings.tts_language
    use_slow = settings.tts_slow if slow is None else slow

    try:
        from gtts import gTTS
    except ImportError as exc:
        raise RuntimeError("gTTS is not installed. Run: pip install gTTS") from exc

    buffer = io.BytesIO()
    tts = gTTS(text=cleaned, lang=lang, slow=use_slow)
    tts.write_to_fp(buffer)
    buffer.seek(0)
    audio = buffer.read()
    if not audio:
        raise RuntimeError("TTS produced empty audio")
    return audio
