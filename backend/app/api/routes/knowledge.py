"""Knowledge base API — PDF upload, list, search, delete."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import JSONResponse

from app.ai.knowledge import knowledge_base
from app.core.deps import get_current_active_user
from app.models.user import User
from app.schemas.knowledge import (
    KnowledgeDocumentItem,
    KnowledgeListResponse,
    KnowledgeSearchRequest,
    KnowledgeSearchHit,
    KnowledgeSearchResponse,
    KnowledgeUploadResponse,
    MessageOnlyResponse,
)

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])


@router.post(
    "/upload",
    response_model=KnowledgeUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a PDF into the user's knowledge base",
)
async def upload_pdf(
    current_user: Annotated[User, Depends(get_current_active_user)],
    file: Annotated[UploadFile, File(description="PDF document")],
) -> KnowledgeUploadResponse:
    result = await knowledge_base.ingest_pdf(current_user.id, file)
    return KnowledgeUploadResponse(**result)


@router.get(
    "/documents",
    response_model=KnowledgeListResponse,
    summary="List uploaded knowledge documents",
)
def list_documents(
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> KnowledgeListResponse:
    docs = knowledge_base.list_documents(current_user.id)
    items = [KnowledgeDocumentItem(**d) for d in docs]
    return KnowledgeListResponse(total=len(items), documents=items)


@router.post(
    "/search",
    response_model=KnowledgeSearchResponse,
    summary="Search the knowledge base for relevant chunks",
)
def search_knowledge(
    payload: KnowledgeSearchRequest,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> KnowledgeSearchResponse:
    hits = knowledge_base.search(current_user.id, payload.query, top_k=payload.top_k)
    return KnowledgeSearchResponse(
        query=payload.query,
        hits=[KnowledgeSearchHit(**h) for h in hits],
    )


@router.delete(
    "/documents/{document_id}",
    response_model=MessageOnlyResponse,
    summary="Delete a document and its vectors from the knowledge base",
)
def delete_document(
    document_id: str,
    current_user: Annotated[User, Depends(get_current_active_user)],
) -> MessageOnlyResponse | JSONResponse:
    deleted = knowledge_base.delete_document(current_user.id, document_id)
    if not deleted:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={"message": "Document not found", "detail": document_id},
        )
    return MessageOnlyResponse(message="Document deleted successfully")
