"""Knowledge base request/response schemas."""

from typing import Any, Optional

from pydantic import BaseModel, Field


class KnowledgeUploadResponse(BaseModel):
    document_id: str
    filename: str
    chunks: int
    characters: int
    path: str
    message: str


class KnowledgeDocumentItem(BaseModel):
    document_id: str
    filename: Optional[str] = None
    source_path: Optional[str] = None


class KnowledgeListResponse(BaseModel):
    total: int
    documents: list[KnowledgeDocumentItem]


class KnowledgeSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    top_k: int = Field(default=4, ge=1, le=10)


class KnowledgeSearchHit(BaseModel):
    content: str
    filename: Optional[str] = None
    document_id: Optional[str] = None
    chunk_index: Optional[int] = None
    score: float = 0.0


class KnowledgeSearchResponse(BaseModel):
    query: str
    hits: list[KnowledgeSearchHit]


class MessageOnlyResponse(BaseModel):
    message: str
    detail: Optional[Any] = None
