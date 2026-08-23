"""Authentication and profile routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.auth import LoginRequest, MessageResponse, RegisterRequest, TokenResponse
from app.schemas.user import UserResponse
from app.services.auth_service import AuthService

router = APIRouter(tags=["Auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
def register(
    payload: RegisterRequest,
    db: Annotated[Session, Depends(get_db)],
) -> User:
    return AuthService.register(db, payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Login and receive a JWT access token",
)
def login(
    payload: LoginRequest,
    db: Annotated[Session, Depends(get_db)],
) -> TokenResponse:
    return AuthService.login(db, payload)


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Revoke the current JWT access token",
)
def logout(
    token: Annotated[str, Depends(oauth2_scheme)],
) -> MessageResponse:
    AuthService.logout(token)
    return MessageResponse(message="Logged out successfully")


@router.get(
    "/profile",
    response_model=UserResponse,
    summary="Get the authenticated user's profile",
)
def get_profile(
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> User:
    return current_user
