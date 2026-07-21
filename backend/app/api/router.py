"""Aggregate API routers."""

from fastapi import APIRouter

from app.api.routes import auth, chat, emotion, face, knowledge, vision, voice

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(chat.router)
api_router.include_router(emotion.router)
api_router.include_router(face.router)
api_router.include_router(knowledge.router)
api_router.include_router(vision.router)
api_router.include_router(voice.router)
