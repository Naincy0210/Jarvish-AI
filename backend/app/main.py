"""
Jarvish AI — FastAPI application entry point.

Module 1 provides health/root endpoints and middleware.
Auth, chat, vision, and voice routes are registered in later modules.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.database import check_database_connection, init_db
from app.api.router import api_router

settings = get_settings()


def ensure_runtime_directories() -> None:
    """Create upload and data directories if they do not exist."""
    directories = [
        Path(settings.upload_dir),
        Path(settings.upload_dir) / "pdfs",
        Path(settings.upload_dir) / "faces",
        Path(settings.chroma_persist_directory),
        Path(settings.face_db_path),
    ]
    for directory in directories:
        directory.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle hooks."""
    ensure_runtime_directories()
    # Ensure tables exist (Alembic migrations are preferred in production)
    try:
        if check_database_connection():
            init_db()
    except Exception:
        pass  # Health endpoint will report degraded DB until Postgres is ready
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        "AI-powered educational assistant with chat, RAG knowledge base, "
        "emotion detection, face recognition, and voice interaction."
    ),
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/", tags=["Root"])
async def root() -> dict:
    """Welcome endpoint."""
    return {
        "name": settings.app_name,
        "version": "0.1.0",
        "status": "online",
        "docs": "/docs",
        "message": "Welcome to Jarvish AI — your intelligent educational assistant.",
    }


@app.get("/health", tags=["Health"])
async def health_check() -> JSONResponse:
    """
    Liveness / readiness probe.
    Reports database connectivity without failing the whole service
    (useful during early bootstrap before Postgres is ready).
    """
    db_ok = check_database_connection()
    llm_info = {"provider": settings.llm_provider}
    try:
        from app.ai.llm import provider_status

        llm_info = provider_status()
    except Exception:
        pass

    payload = {
        "status": "healthy" if db_ok else "degraded",
        "app": settings.app_name,
        "environment": settings.app_env,
        "database": "connected" if db_ok else "unavailable",
        "llm": llm_info,
        "knowledge": {
            "collection": settings.chroma_collection_name,
            "persist_directory": settings.chroma_persist_directory,
        },
    }
    status_code = 200 if db_ok else 503
    return JSONResponse(content=payload, status_code=status_code)
