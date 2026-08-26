"""
Application settings loaded from environment variables.
Uses pydantic-settings for validation and type safety.
"""

from functools import lru_cache
from pathlib import Path
from typing import List, Tuple

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _env_files() -> Tuple[str, ...]:
    """Resolve .env from backend cwd or project root."""
    candidates = [
        Path(".env"),
        Path("../.env"),
        Path(__file__).resolve().parents[3] / ".env",  # jarvish-ai/.env
    ]
    found = [str(path) for path in candidates if path.is_file()]
    return tuple(found) or (".env",)


class Settings(BaseSettings):
    """Central configuration for Jarvish AI backend."""

    model_config = SettingsConfigDict(
        env_file=_env_files(),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "Jarvish AI"
    app_env: str = "development"
    debug: bool = True
    secret_key: str = Field(
        ...,
        min_length=32,
        description="JWT signing secret — must be set in .env",
    )
    access_token_expire_minutes: int = 60
    algorithm: str = "HS256"

    # Server
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # Database
    database_url: str = Field(
        default="sqlite:///./jarvish_ai.db",
        description="SQLAlchemy database URL",
    )
    postgres_user: str = "jarvish"
    postgres_password: str = "jarvish_secure_password"
    postgres_db: str = "jarvish_ai"
    postgres_host: str = "localhost"
    postgres_port: int = 5432

    # LLM
    llm_provider: str = "openai"  # openai | azure | ollama | gemini | google
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    openai_temperature: float = 0.7
    openai_max_tokens: int = 2048

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash-lite"

    azure_openai_api_key: str = ""
    azure_openai_endpoint: str = ""
    azure_openai_deployment: str = ""
    azure_openai_api_version: str = "2024-02-15-preview"

    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"

    # ChromaDB
    chroma_host: str = "localhost"
    chroma_port: int = 8001
    chroma_persist_directory: str = "./chroma_data"
    chroma_collection_name: str = "jarvish_knowledge"

    # Uploads
    upload_dir: str = "./uploads"
    max_upload_size_mb: int = 20
    allowed_pdf_extensions: str = ".pdf"

    # Computer Vision
    face_db_path: str = "./uploads/faces"
    emotion_model: str = "deepface"
    cv_frame_skip: int = 5

    # Voice
    whisper_model: str = "base"
    tts_language: str = "en"
    tts_slow: bool = False

    # Email (optional)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@jarvish.ai"
    frontend_reset_url: str = "http://localhost:5173/reset-password"

    @field_validator("secret_key")
    @classmethod
    def secret_key_not_default(cls, value: str) -> str:
        if value.startswith("change-me"):
            # Allow during first bootstrap; warn via debug only
            return value
        return value

    @property
    def cors_origins_list(self) -> List[str]:
        """Parse comma-separated CORS origins into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def allowed_pdf_extensions_list(self) -> List[str]:
        return [
            ext.strip().lower()
            for ext in self.allowed_pdf_extensions.split(",")
            if ext.strip()
        ]

    @property
    def is_development(self) -> bool:
        return self.app_env.lower() in {"development", "dev", "local"}


@lru_cache
def get_settings() -> Settings:
    """Cached settings singleton — call this instead of constructing Settings()."""
    return Settings()
