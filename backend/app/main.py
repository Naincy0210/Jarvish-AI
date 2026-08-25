from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import engine, Base
from app.auth.router import router as auth_router
from app.api.router import api_router


# ============================================================
# Database
# ============================================================

Base.metadata.create_all(bind=engine)


# ============================================================
# FastAPI Application
# ============================================================

app = FastAPI(
    title="Jarvish AI",
    description=(
        "Human-like AI Personal Assistant with "
        "Avatar, Chat, Voice and Vision capabilities."
    ),
    version="1.0.0",
)


# ============================================================
# CORS
# ============================================================

# Frontend development URLs
ALLOWED_ORIGINS = [
    # Local development
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",

    # Vercel production
    "https://jarvish-ai-jet.vercel.app",
    "https://jarvish-ji207ihpg-naincys-projects-51f36758.vercel.app",
    "https://jarvish-mkh2cr9s6-naincys-projects-51f36758.vercel.app",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],

)


# ============================================================
# Routers
# ============================================================

app.include_router(auth_router)
app.include_router(api_router)


# ============================================================
# Health Check
# ============================================================

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": "Jarvish AI",
        "env": "development",
    }


# ============================================================
# Run directly
# ============================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
