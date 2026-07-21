"""
Knowledge base — PDF ingestion, chunking, embeddings, and ChromaDB retrieval.
"""

from __future__ import annotations

import logging
import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

CHUNK_SIZE = 800
CHUNK_OVERLAP = 150
DEFAULT_TOP_K = 4


def _pdf_dir() -> Path:
    path = Path(settings.upload_dir) / "pdfs"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _chroma_persist_dir() -> Path:
    path = Path(settings.chroma_persist_directory)
    path.mkdir(parents=True, exist_ok=True)
    return path


def _split_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Simple recursive character splitter (no langchain dependency required at import)."""
    text = " ".join(text.split())
    if not text:
        return []
    if len(text) <= chunk_size:
        return [text]

    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(0, end - overlap)
    return chunks


def extract_text_from_pdf(path: Path) -> str:
    """Extract plain text from a PDF file."""
    reader = PdfReader(str(path))
    pages: list[str] = []
    for page in reader.pages:
        page_text = page.extract_text() or ""
        if page_text.strip():
            pages.append(page_text)
    return "\n\n".join(pages)


class KnowledgeBaseService:
    """
    Manages per-user PDF knowledge in ChromaDB.

    Uses persistent local Chroma (bypass HTTP client fragility in Docker).
    Each user's documents are filtered by metadata user_id.
    """

    def __init__(self) -> None:
        self._collection = None

    def _get_collection(self):
        if self._collection is not None:
            return self._collection

        import chromadb
        from chromadb.config import Settings as ChromaSettings

        client = chromadb.PersistentClient(
            path=str(_chroma_persist_dir()),
            settings=ChromaSettings(anonymized_telemetry=False, allow_reset=False),
        )
        self._collection = client.get_or_create_collection(
            name=settings.chroma_collection_name,
            metadata={"hnsw:space": "cosine"},
        )
        return self._collection

    def _embed_texts(self, texts: list[str]) -> list[list[float]]:
        from app.ai.llm import get_embeddings

        embeddings = get_embeddings()
        return embeddings.embed_documents(texts)

    def _embed_query(self, query: str) -> list[float]:
        from app.ai.llm import get_embeddings

        embeddings = get_embeddings()
        return embeddings.embed_query(query)

    async def ingest_pdf(
        self,
        user_id: uuid.UUID,
        file: UploadFile,
    ) -> dict[str, Any]:
        """Save PDF, chunk text, embed, and store vectors in ChromaDB."""
        filename = file.filename or "document.pdf"
        extension = Path(filename).suffix.lower()
        if extension not in settings.allowed_pdf_extensions_list:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Only PDF uploads are allowed ({settings.allowed_pdf_extensions})",
            )

        data = await file.read()
        max_bytes = settings.max_upload_size_mb * 1024 * 1024
        if not data:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty PDF upload")
        if len(data) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds {settings.max_upload_size_mb} MB limit",
            )

        doc_id = uuid.uuid4()
        safe_name = f"{user_id}_{doc_id.hex}_{Path(filename).name}"
        dest = _pdf_dir() / safe_name
        dest.write_bytes(data)

        try:
            text = extract_text_from_pdf(dest)
        except Exception as exc:
            dest.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Could not read PDF: {exc}",
            ) from exc

        if not text.strip():
            dest.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="PDF contains no extractable text",
            )

        chunks = _split_text(text)
        if not chunks:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="PDF produced zero text chunks",
            )

        try:
            vectors = self._embed_texts(chunks)
        except Exception as exc:
            dest.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Embedding failed: {exc}",
            ) from exc

        collection = self._get_collection()
        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        metadatas = [
            {
                "user_id": str(user_id),
                "document_id": str(doc_id),
                "filename": filename,
                "chunk_index": i,
                "source_path": str(dest),
            }
            for i in range(len(chunks))
        ]

        collection.add(
            ids=ids,
            embeddings=vectors,
            documents=chunks,
            metadatas=metadatas,
        )

        return {
            "document_id": str(doc_id),
            "filename": filename,
            "chunks": len(chunks),
            "characters": len(text),
            "path": str(dest),
            "message": "PDF ingested into knowledge base successfully",
        }

    def search(
        self,
        user_id: uuid.UUID,
        query: str,
        top_k: int = DEFAULT_TOP_K,
    ) -> list[dict[str, Any]]:
        """Retrieve relevant chunks for a user query from ChromaDB."""
        query = query.strip()
        if not query:
            return []

        try:
            collection = self._get_collection()
            if collection.count() == 0:
                return []

            query_vector = self._embed_query(query)
            results = collection.query(
                query_embeddings=[query_vector],
                n_results=min(top_k, max(collection.count(), 1)),
                where={"user_id": str(user_id)},
                include=["documents", "metadatas", "distances"],
            )
        except Exception as exc:
            logger.warning("Knowledge search failed: %s", exc)
            return []

        documents = (results.get("documents") or [[]])[0]
        metadatas = (results.get("metadatas") or [[]])[0]
        distances = (results.get("distances") or [[]])[0]

        sources: list[dict[str, Any]] = []
        for doc, meta, dist in zip(documents, metadatas, distances):
            # Cosine distance → similarity score
            score = max(0.0, 1.0 - float(dist)) if dist is not None else 0.0
            sources.append(
                {
                    "content": doc,
                    "filename": (meta or {}).get("filename"),
                    "document_id": (meta or {}).get("document_id"),
                    "chunk_index": (meta or {}).get("chunk_index"),
                    "score": round(score, 4),
                }
            )
        return sources

    def format_context(self, sources: list[dict[str, Any]]) -> str:
        """Format retrieved chunks for the LLM prompt."""
        if not sources:
            return "No relevant documents found in the knowledge base."

        blocks: list[str] = []
        for i, src in enumerate(sources, start=1):
            name = src.get("filename") or "document"
            blocks.append(
                f"[Source {i}: {name} | score={src.get('score', 0)}]\n{src.get('content', '')}"
            )
        return "\n\n".join(blocks)

    def list_documents(self, user_id: uuid.UUID) -> list[dict[str, Any]]:
        """List distinct uploaded documents for a user from Chroma metadata."""
        try:
            collection = self._get_collection()
            raw = collection.get(where={"user_id": str(user_id)}, include=["metadatas"])
        except Exception:
            return []

        seen: dict[str, dict[str, Any]] = {}
        for meta in raw.get("metadatas") or []:
            if not meta:
                continue
            doc_id = meta.get("document_id")
            if not doc_id or doc_id in seen:
                continue
            seen[doc_id] = {
                "document_id": doc_id,
                "filename": meta.get("filename"),
                "source_path": meta.get("source_path"),
            }
        return list(seen.values())

    def delete_document(self, user_id: uuid.UUID, document_id: str) -> bool:
        """Delete all chunks for a document owned by the user."""
        collection = self._get_collection()
        try:
            existing = collection.get(
                where={
                    "$and": [
                        {"user_id": str(user_id)},
                        {"document_id": document_id},
                    ]
                },
                include=["metadatas"],
            )
            ids = existing.get("ids") or []
            if not ids:
                return False
            collection.delete(ids=ids)

            # Best-effort delete of stored PDF
            metas = existing.get("metadatas") or []
            if metas and metas[0].get("source_path"):
                Path(metas[0]["source_path"]).unlink(missing_ok=True)
            return True
        except Exception as exc:
            logger.warning("Failed to delete document %s: %s", document_id, exc)
            return False


# Shared singleton for route handlers and LangGraph nodes
knowledge_base = KnowledgeBaseService()
