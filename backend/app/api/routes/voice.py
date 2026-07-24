"""Voice assistant routes — Whisper STT and Google TTS."""

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.voice import STTResponse, TTSRequest, VoiceChatResponse
from app.voice.assistant import voice_chat
from app.voice.stt import transcribe_audio_bytes
from app.voice.tts import synthesize_speech

router = APIRouter(prefix="/voice", tags=["Voice"])
settings = get_settings()
MAX_BYTES = settings.max_upload_size_mb * 1024 * 1024


async def _read_audio(file: UploadFile) -> bytes:
    data = await file.read()
    if not data:
        from fastapi import HTTPException, status

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty audio upload")
    if len(data) > MAX_BYTES:
        from fastapi import HTTPException, status

        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Audio exceeds {settings.max_upload_size_mb} MB limit",
        )
    return data


@router.post(
    "/stt",
    response_model=STTResponse,
    summary="Convert speech audio to text (Whisper)",
)
async def speech_to_text(
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="Audio file (webm/wav/mp3)")],
) -> STTResponse:
    audio = await _read_audio(file)
    text = transcribe_audio_bytes(audio, filename=file.filename or "audio.webm")
    return STTResponse(text=text)


@router.post(
    "/tts",
    summary="Convert text to speech audio (Google TTS)",
    response_class=Response,
)
async def text_to_speech(
    payload: TTSRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> Response:
    audio = synthesize_speech(
        payload.text,
        language=payload.language,
        slow=payload.slow,
    )
    return Response(content=audio, media_type="audio/mpeg")


@router.post(
    "/chat",
    response_model=VoiceChatResponse,
    summary="Voice chat: STT → LangGraph chat → TTS",
)
async def voice_assistant_chat(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="Spoken question audio")],
    session_id: Annotated[Optional[uuid.UUID], Form()] = None,
    speak_reply: Annotated[bool, Form()] = True,
) -> VoiceChatResponse:
    audio = await _read_audio(file)
    result = voice_chat(
        db,
        current_user,
        audio,
        filename=file.filename or "audio.webm",
        session_id=session_id,
        speak_reply=speak_reply,
    )
    return VoiceChatResponse(**result)
