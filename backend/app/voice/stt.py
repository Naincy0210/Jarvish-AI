"""Speech-to-text via OpenAI Whisper API or local openai-whisper."""

from __future__ import annotations

import logging
import tempfile
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, status

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_local_model = None


def _has_openai_credentials() -> bool:
    return bool(
        settings.openai_api_key and not settings.openai_api_key.startswith("sk-your")
    )


def _transcribe_openai_api(audio_path: Path) -> str:
    from openai import OpenAI

    client = OpenAI(api_key=settings.openai_api_key)
    with audio_path.open("rb") as audio_file:
        result = client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file,
        )
    return (result.text or "").strip()


def _transcribe_local(audio_path: Path) -> str:
    global _local_model
    import whisper

    if _local_model is None:
        logger.info("Loading local Whisper model: %s", settings.whisper_model)
        _local_model = whisper.load_model(settings.whisper_model)

    result = _local_model.transcribe(str(audio_path))
    return (result.get("text") or "").strip()


def transcribe_audio_bytes(audio_bytes: bytes, filename: str = "audio.webm") -> str:
    """
    Transcribe audio bytes to text.

    Prefer OpenAI Whisper API when configured; fall back to local Whisper.
    """
    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty audio upload",
        )

    suffix = Path(filename).suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = Path(tmp.name)

    try:
        if _has_openai_credentials():
            try:
                return _transcribe_openai_api(tmp_path)
            except Exception as exc:
                logger.warning("OpenAI Whisper API failed, trying local: %s", exc)

        try:
            return _transcribe_local(tmp_path)
        except Exception as exc:
            logger.exception("Local Whisper failed")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "Speech-to-text unavailable. Configure OPENAI_API_KEY "
                    f"or install openai-whisper. ({exc})"
                ),
            ) from exc
    finally:
        tmp_path.unlink(missing_ok=True)
