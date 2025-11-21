from __future__ import annotations

import os
from typing import Optional

from .config import load_settings


DEFAULT_FALLBACK_MESSAGE = "LLM feedback is not configured. Please set GEMINI_API_KEY."


def get_llm_feedback(transcript: str, prompt: Optional[str] = None) -> str:
    """Return feedback string from Gemini (or other LLM).

    This is a stub; wire up your preferred LLM client here.
    """
    settings = load_settings()
    if not settings.gemini_api_key and not os.getenv("GEMINI_API_KEY"):
        return DEFAULT_FALLBACK_MESSAGE
    raise NotImplementedError("Implement Gemini/LLM call here.")
