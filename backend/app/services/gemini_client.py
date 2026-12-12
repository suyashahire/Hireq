"""
Shared Gemini SDK initialization helper.

Centralizes `google.genai` import handling and client construction across
chatbot, resume parsing, and insights endpoints.
"""

import logging
from typing import Any, Optional

from app.config import settings

logger = logging.getLogger(__name__)

try:
    from google import genai
    from google.genai import types
    HAS_GEMINI = True
except ImportError:
    genai = None  # type: ignore[assignment]
    types = None  # type: ignore[assignment]
    HAS_GEMINI = False


def get_gemini_client() -> Optional[Any]:
    """Create and return a configured `google.genai.Client`, or None if unavailable."""
    api_key = (getattr(settings, "GEMINI_API_KEY", "") or "").strip()
    if not HAS_GEMINI or not api_key:
        return None
    try:
        http_opts = types.HttpOptions(timeout=15000) if types is not None else None
        return genai.Client(api_key=api_key, http_options=http_opts)
    except Exception as exc:
        logger.warning("Gemini client initialization failed: %s", exc)
        return None
