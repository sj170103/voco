from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

from .config import DEFAULT_MODEL_PATH, load_settings
from .schemas import AnalysisResult


def load_model(model_path: Optional[Path] = None) -> Any:
    """Load the trained model into memory."""
    path = model_path or DEFAULT_MODEL_PATH
    raise NotImplementedError(f"Replace with model loader for {path}.")


def predict_with_attention_output(audio_path: str, model: Any) -> AnalysisResult:
    """
    Run inference on a single audio file and return an AnalysisResult.

    This should cover chunk-level predictions, attention (if available),
    and any auxiliary statistics needed for scoring.
    """
    _ = load_settings()  # noqa: F841 - placeholder to show config usage
    raise NotImplementedError("Implement inference pipeline.")
