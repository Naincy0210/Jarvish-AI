"""
Configurable LLM and embedding providers.

Supports: openai | azure | ollama
Falls back to a lightweight educational response when no API key is configured.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Any, Optional

from app.core.config import get_settings

settings = get_settings()


class LLMUnavailableError(RuntimeError):
    """Raised when the configured LLM provider cannot be used."""


def _has_openai_credentials() -> bool:
    return bool(settings.openai_api_key and not settings.openai_api_key.startswith("sk-your"))


def get_chat_model():
    """
    Return a LangChain chat model for the configured provider.
    Raises LLMUnavailableError if credentials are missing.
    """
    provider = settings.llm_provider.lower().strip()

    if provider == "openai":
        if not _has_openai_credentials():
            raise LLMUnavailableError(
                "OPENAI_API_KEY is not configured. Set it in .env or switch LLM_PROVIDER."
            )
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(
            api_key=settings.openai_api_key,
            model=settings.openai_model,
            temperature=settings.openai_temperature,
            max_tokens=settings.openai_max_tokens,
        )

    if provider == "azure":
        if not settings.azure_openai_api_key or not settings.azure_openai_endpoint:
            raise LLMUnavailableError("Azure OpenAI credentials are not configured.")
        from langchain_openai import AzureChatOpenAI

        return AzureChatOpenAI(
            api_key=settings.azure_openai_api_key,
            azure_endpoint=settings.azure_openai_endpoint,
            azure_deployment=settings.azure_openai_deployment or settings.openai_model,
            api_version=settings.azure_openai_api_version,
            temperature=settings.openai_temperature,
            max_tokens=settings.openai_max_tokens,
        )

    if provider == "ollama":
        from langchain_community.chat_models import ChatOllama

        return ChatOllama(
            base_url=settings.ollama_base_url,
            model=settings.ollama_model,
            temperature=settings.openai_temperature,
        )

    raise LLMUnavailableError(f"Unsupported LLM_PROVIDER: {provider}")


def get_embeddings():
    """
    Return a LangChain embeddings model for the configured provider.
    For Ollama without OpenAI, uses a simple hash-based fallback embedding
    only when OpenAI credentials are absent (dev mode).
    """
    provider = settings.llm_provider.lower().strip()

    if provider == "azure" and settings.azure_openai_api_key:
        from langchain_openai import AzureOpenAIEmbeddings

        return AzureOpenAIEmbeddings(
            api_key=settings.azure_openai_api_key,
            azure_endpoint=settings.azure_openai_endpoint,
            azure_deployment=settings.openai_embedding_model,
            api_version=settings.azure_openai_api_version,
        )

    if _has_openai_credentials() or provider == "openai":
        if not _has_openai_credentials():
            raise LLMUnavailableError("OPENAI_API_KEY required for embeddings.")
        from langchain_openai import OpenAIEmbeddings

        return OpenAIEmbeddings(
            api_key=settings.openai_api_key,
            model=settings.openai_embedding_model,
        )

    if provider == "ollama":
        from langchain_community.embeddings import OllamaEmbeddings

        return OllamaEmbeddings(
            base_url=settings.ollama_base_url,
            model=settings.ollama_model,
        )

    raise LLMUnavailableError(f"No embeddings backend for LLM_PROVIDER={provider}")


def invoke_llm(system_prompt: str, user_prompt: str) -> dict[str, Any]:
    """
    Invoke the chat model and return {content, model, tokens_estimate}.
    Falls back to a rule-based educational reply when the LLM is unavailable.
    """
    try:
        model = get_chat_model()
        from langchain_core.messages import HumanMessage, SystemMessage

        response = model.invoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ]
        )
        content = response.content if isinstance(response.content, str) else str(response.content)
        model_name = getattr(model, "model_name", None) or getattr(model, "model", None) or settings.openai_model
        usage = getattr(response, "usage_metadata", None) or {}
        tokens = usage.get("total_tokens") if isinstance(usage, dict) else None
        if tokens is None:
            tokens = len(content.split()) + len(user_prompt.split())

        return {
            "content": content.strip(),
            "model": str(model_name),
            "tokens_used": int(tokens),
            "fallback": False,
        }
    except Exception as exc:
        return {
            "content": _educational_fallback(user_prompt, reason=str(exc)),
            "model": "jarvish-fallback",
            "tokens_used": len(user_prompt.split()),
            "fallback": True,
            "error": str(exc),
        }


def _educational_fallback(question: str, reason: str = "") -> str:
    """Deterministic educational reply when LLM/API is unavailable."""
    q = question.strip()
    hint = f" (Provider note: {reason[:120]})" if reason and settings.debug else ""
    return (
        f"I'm Jarvish AI in offline tutoring mode{hint}. "
        f"Regarding \"{q[:220]}\": break the topic into definitions, cause-and-effect, "
        "and a short example from everyday life. When your LLM API key is configured, "
        "I'll ground answers in your uploaded PDFs and conversation memory."
    )


@lru_cache
def provider_status() -> dict[str, Any]:
    """Lightweight status used by health/diagnostics."""
    return {
        "provider": settings.llm_provider,
        "openai_configured": _has_openai_credentials(),
        "model": settings.openai_model if settings.llm_provider == "openai" else settings.ollama_model,
    }
