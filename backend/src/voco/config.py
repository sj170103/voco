from pathlib import Path
from typing import Optional
import os
from dataclasses import dataclass

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

print(f"Loading settings from {BASE_DIR}")
print(f"GEMINI_API_KEY present: {bool(os.getenv('GEMINI_API_KEY'))}")

DEFAULT_MODEL_PATH = BASE_DIR / "models" / "best_model.h5"

# Audio defaults (Colab-legacy parity)
DEFAULT_SAMPLE_RATE = 22050
DEFAULT_N_MELS = 128
DEFAULT_HOP_LENGTH = 512
DEFAULT_CHUNK_DURATION = 10  # seconds

# Detection thresholds
DEFAULT_RMS_NO_VOCAL_THRESHOLD = 0.015
DEFAULT_CHROMA_STD_BACKGROUND_THRESHOLD = 0.15

# Grade thresholds
DEFAULT_GOOD_THRESHOLD = 0.6
DEFAULT_SOSO_THRESHOLD = 0.25


@dataclass
class Settings:
    base_dir: Path = BASE_DIR
    model_path: Path = DEFAULT_MODEL_PATH
    gemini_api_key: Optional[str] = None
    sample_rate: int = DEFAULT_SAMPLE_RATE
    n_mels: int = DEFAULT_N_MELS
    hop_length: int = DEFAULT_HOP_LENGTH
    chunk_duration: int = DEFAULT_CHUNK_DURATION
    rms_no_vocal_threshold: float = DEFAULT_RMS_NO_VOCAL_THRESHOLD
    chroma_std_background_threshold: float = DEFAULT_CHROMA_STD_BACKGROUND_THRESHOLD
    good_threshold: float = DEFAULT_GOOD_THRESHOLD
    soso_threshold: float = DEFAULT_SOSO_THRESHOLD


def _int_env(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except (TypeError, ValueError):
        return default


def _float_env(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, default))
    except (TypeError, ValueError):
        return default


def load_settings() -> Settings:
    return Settings(
        model_path=Path(os.getenv("MODEL_PATH", DEFAULT_MODEL_PATH)),
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        sample_rate=_int_env("AUDIO_SAMPLE_RATE", DEFAULT_SAMPLE_RATE),
        n_mels=_int_env("AUDIO_N_MELS", DEFAULT_N_MELS),
        hop_length=_int_env("AUDIO_HOP_LENGTH", DEFAULT_HOP_LENGTH),
        chunk_duration=_int_env("AUDIO_CHUNK_DURATION", DEFAULT_CHUNK_DURATION),
        rms_no_vocal_threshold=_float_env("RMS_NO_VOCAL_THRESHOLD", DEFAULT_RMS_NO_VOCAL_THRESHOLD),
        chroma_std_background_threshold=_float_env(
            "CHROMA_STD_BACKGROUND_THRESHOLD", DEFAULT_CHROMA_STD_BACKGROUND_THRESHOLD
        ),
        good_threshold=_float_env("GOOD_THRESHOLD", DEFAULT_GOOD_THRESHOLD),
        soso_threshold=_float_env("SOSO_THRESHOLD", DEFAULT_SOSO_THRESHOLD),
    )
