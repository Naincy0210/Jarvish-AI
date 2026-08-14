"""Helpers for normalizing multimodal content returned by LLM providers."""

from __future__ import annotations

from typing import Any


def normalize_visuals(raw_visuals: Any) -> list[dict[str, Any]]:
    """Normalize multimodal outputs from different providers into a common shape.

    Supported shapes:
    - list[dict] where each item contains type/url/data/title/description/alt
    - dict with a single visual payload
    - list of strings (treated as simple text descriptions for future rendering)
    """
    if raw_visuals is None:
        return []

    if isinstance(raw_visuals, dict):
        raw_visuals = [raw_visuals]
    elif not isinstance(raw_visuals, list):
        return []

    normalized: list[dict[str, Any]] = []
    for item in raw_visuals:
        if not isinstance(item, dict):
            continue

        visual_type = item.get("type") or item.get("kind") or "image"
        normalized_item: dict[str, Any] = {
            "id": item.get("id") or f"visual-{len(normalized)+1}",
            "type": str(visual_type).lower(),
        }

        for key in ("url", "data", "title", "description", "alt", "mime_type", "svg"):
            if key in item:
                normalized_item[key] = item[key]

        if item.get("metadata"):
            normalized_item["metadata"] = item["metadata"]

        normalized.append(normalized_item)

    return normalized
