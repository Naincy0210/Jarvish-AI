"""Voice assistant routes — STT, TTS, and full voice chat."""

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.voice import STTResponse, TTSRequest, TTSResponse, VoiceChatResponse
from app.voice.assistant import VoiceService

router = APIRouter(prefix="/voice", tags=["Voice"])
settings = get_settings()
MAX_AUDIO_BYTES = settings.max_upload_size_mb * 1024 * 1024


async def _read_audio(file: UploadFile) -> bytes:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty audio upload")
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Audio exceeds {settings.max_upload_size_mb} MB limit",
        )
    return data


@router.post(
    "/stt",
    response_model=STTResponse,
    summary="Speech-to-text (Whisper)",
)
async def speech_to_text(
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="Audio file (webm/wav/mp3/m4a)")],
    language: Annotated[Optional[str], Form()] = None,
) -> STTResponse:
    _ = current_user
    audio = await _read_audio(file)
    try:
        result = VoiceService.speech_to_text(
            audio,
            filename=file.filename or "audio.webm",
            language=language,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    return STTResponse(**result)


@router.post(
    "/tts",
    response_model=TTSResponse,
    summary="Text-to-speech (Google TTS)",
)
def text_to_speech(
    payload: TTSRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> TTSResponse:
    _ = current_user
    try:
        audio = VoiceService.text_to_speech(
            payload.text,
            language=payload.language,
            slow=payload.slow,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    import base64

    lang = payload.language or settings.tts_language
    return TTSResponse(
        audio_base64=base64.b64encode(audio).decode("ascii"),
        audio_format="mp3",
        text=payload.text,
        language=lang,
    )


@router.post(
    "/tts/raw",
    summary="Text-to-speech returning raw MP3 bytes",
    response_class=Response,
)
def text_to_speech_raw(
    payload: TTSRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> Response:
    _ = current_user
    try:
        audio = VoiceService.text_to_speech(
            payload.text,
            language=payload.language,
            slow=payload.slow,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    return Response(content=audio, media_type="audio/mpeg")


@router.post(
    "/chat",
    response_model=VoiceChatResponse,
    summary="Voice chat: STT → LangGraph tutor → TTS",
)
async def voice_chat(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="Spoken question audio")],
    session_id: Annotated[Optional[uuid.UUID], Form()] = None,
    language: Annotated[Optional[str], Form()] = None,
    return_audio: Annotated[bool, Form()] = True,
) -> VoiceChatResponse:
    audio = await _read_audio(file)
    try:
        result = VoiceService.voice_chat(
            db,
            current_user,
            audio,
            filename=file.filename or "audio.webm",
            session_id=session_id,
            language=language,
            return_audio=return_audio,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    return VoiceChatResponse(**result)
