"""Pydantic schemas for request/response validation."""

from app.schemas.attendance import (
    AttendanceCheckInRequest,
    AttendanceItem,
    AttendanceListResponse,
    AttendanceSummaryResponse,
)
from app.schemas.auth import LoginRequest, MessageResponse, RegisterRequest, TokenResponse
from app.schemas.chat import ChatHistoryResponse, ChatMessageItem, ChatRequest, ChatResponse
from app.schemas.emotion import EmotionRequest, EmotionResponse
from app.schemas.face import FaceEnrollRequest, FaceRecognitionResponse
from app.schemas.knowledge import (
    KnowledgeListResponse,
    KnowledgeSearchRequest,
    KnowledgeSearchResponse,
    KnowledgeUploadResponse,
)
from app.schemas.user import UserProfileUpdate, UserResponse

__all__ = [
    "RegisterRequest",
    "LoginRequest",
    "TokenResponse",
    "MessageResponse",
    "UserResponse",
    "UserProfileUpdate",
    "ChatRequest",
    "ChatResponse",
    "ChatMessageItem",
    "ChatHistoryResponse",
    "EmotionRequest",
    "EmotionResponse",
    "FaceRecognitionResponse",
    "FaceEnrollRequest",
    "KnowledgeUploadResponse",
    "KnowledgeListResponse",
    "KnowledgeSearchRequest",
    "KnowledgeSearchResponse",
    "AttendanceCheckInRequest",
    "AttendanceItem",
    "AttendanceListResponse",
    "AttendanceSummaryResponse",
]
