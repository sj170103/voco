from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_MODEL_PATH = BASE_DIR / "models" / "best_model.h5"


@dataclass
class Settings:
    model_path: Path = DEFAULT_MODEL_PATH
    gemini_api_key: Optional[str] = None


def load_settings() -> Settings:
    return Settings(
        model_path=Path(os.getenv("MODEL_PATH", DEFAULT_MODEL_PATH)),
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
    )
