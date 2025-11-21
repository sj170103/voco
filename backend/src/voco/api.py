from __future__ import annotations

from pathlib import Path

from .inference import load_model, predict_with_attention_output
from .schemas import AnalysisResult


_MODEL_CACHE = None


def get_model():
    global _MODEL_CACHE
    if _MODEL_CACHE is None:
        _MODEL_CACHE = load_model()
    return _MODEL_CACHE


def analyze_file(file_path: str | Path) -> AnalysisResult:
    model = get_model()
    return predict_with_attention_output(str(file_path), model)
