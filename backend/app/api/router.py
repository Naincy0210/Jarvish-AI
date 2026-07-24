"""Aggregate API routers."""

from fastapi import APIRouter

from app.api.routes import attendance, auth, chat, emotion, face, knowledge, voice

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(chat.router)
api_router.include_router(emotion.router)
api_router.include_router(face.router)
api_router.include_router(knowledge.router)
api_router.include_router(attendance.router)
api_router.include_router(voice.router)
