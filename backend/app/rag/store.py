import os
import chromadb
from app.core.config import get_settings

settings = get_settings()

class RAGStore:
    def __init__(self):
        os.makedirs(settings.chroma_persist_directory, exist_ok=True)
        self.client = chromadb.PersistentClient(path=settings.chroma_persist_directory)
        self.collection = self.client.get_or_create_collection(name="jarvish_knowledge")

    def add_document(self, doc_id: str, text: str, metadata: dict = None):
        self.collection.upsert(
            documents=[text],
            ids=[doc_id],
            metadatas=[metadata or {"source": "user"}]
        )

    def query(self, query_text: str, n_results: int = 2):
        try:
            results = self.collection.query(
                query_texts=[query_text],
                n_results=n_results
            )
            documents = results.get("documents", [[]])[0]
            return documents
        except Exception as e:
            print(f"RAG query error: {e}")
            return []

rag_store = RAGStore()

