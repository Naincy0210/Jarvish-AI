"""
Speech-to-text using OpenAI Whisper.

Tries local whisper package first, then OpenAI Whisper API if configured.
"""

from __future__ import annotations

import logging
import tempfile
from pathlib import Path
from typing import Any, Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_whisper_model = None


def _load_local_whisper():
    global _whisper_model
    if _whisper_model is not None:
        return _whisper_model
    import whisper

    _whisper_model = whisper.load_model(settings.whisper_model)
    return _whisper_model


def _has_openai_key() -> bool:
    key = settings.openai_api_key or ""
    return bool(key) and not key.startswith("sk-your")


def transcribe_audio(
    audio_bytes: bytes,
    *,
    filename: str = "audio.webm",
    language: Optional[str] = None,
) -> dict[str, Any]:
    """
    Convert speech audio to text.

    Returns: { text, language, engine, duration_estimate }
    """
    if not audio_bytes:
        raise ValueError("Empty audio payload")

    suffix = Path(filename).suffix or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = Path(tmp.name)

    try:
        # Prefer OpenAI API when available (lighter on local CPU)
        if _has_openai_key():
            try:
                return _transcribe_openai_api(tmp_path, language=language)
            except Exception as exc:
                logger.warning("OpenAI Whisper API failed, trying local: %s", exc)

        try:
            return _transcribe_local(tmp_path, language=language)
        except Exception as exc:
            logger.warning("Local Whisper failed: %s", exc)
            raise RuntimeError(
                "Speech-to-text unavailable. Install openai-whisper / ffmpeg "
                "or configure OPENAI_API_KEY for Whisper API."
            ) from exc
    finally:
        tmp_path.unlink(missing_ok=True)


def _transcribe_openai_api(path: Path, language: Optional[str] = None) -> dict[str, Any]:
    from openai import OpenAI

    client = OpenAI(api_key=settings.openai_api_key)
    with path.open("rb") as audio_file:
        kwargs: dict[str, Any] = {"model": "whisper-1", "file": audio_file}
        if language:
            kwargs["language"] = language
        result = client.audio.transcriptions.create(**kwargs)

    text = getattr(result, "text", None) or str(result)
    return {
        "text": text.strip(),
        "language": language or settings.tts_language,
        "engine": "openai-whisper-api",
        "duration_estimate": None,
    }


def _transcribe_local(path: Path, language: Optional[str] = None) -> dict[str, Any]:
    model = _load_local_whisper()
    options: dict[str, Any] = {"fp16": False}
    if language:
        options["language"] = language

    result = model.transcribe(str(path), **options)
    text = (result.get("text") or "").strip()
    return {
        "text": text,
        "language": result.get("language") or language or settings.tts_language,
        "engine": f"whisper-local:{settings.whisper_model}",
        "duration_estimate": None,
    }
