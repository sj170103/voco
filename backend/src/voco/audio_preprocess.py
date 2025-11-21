from __future__ import annotations

from typing import Any, Dict, List

import librosa
import numpy as np

from .config import Settings, load_settings


def _pad_feature(x: np.ndarray, target_frames: int) -> np.ndarray:
    if x.shape[1] < target_frames:
        return np.pad(x, ((0, 0), (0, target_frames - x.shape[1])), mode="constant")
    return x[:, :target_frames]


def preprocess_audio_and_get_stats(audio_path: str, settings: Settings | None = None) -> Dict[str, Any]:
    """
    Load audio, extract mel/chroma/RMS features, and split into fixed-length chunks.

    Returns:
        Dict with keys:
            y: waveform
            sr: sample rate
            mel_db_full: full-length mel-spectrogram (dB)
            chunks: list of dicts with inputs/stats/start_time/end_time
    """
    settings = settings or load_settings()
    sr = settings.sample_rate
    hop_length = settings.hop_length
    n_mels = settings.n_mels
    chunk_frames = int(sr * settings.chunk_duration / hop_length)

    y, sr_loaded = librosa.load(audio_path, sr=sr)
    total_frames = int(np.floor(len(y) / hop_length))
    num_chunks = int(np.ceil(total_frames / chunk_frames)) if total_frames > 0 else 0

    mel_full = librosa.feature.melspectrogram(y=y, sr=sr_loaded, n_mels=n_mels, hop_length=hop_length)
    mel_db_full = librosa.power_to_db(mel_full, ref=np.max)
    chroma_full = librosa.feature.chroma_stft(y=y, sr=sr_loaded, hop_length=hop_length)
    rms_full = librosa.feature.rms(y=y, hop_length=hop_length)

    chunks: List[Dict[str, Any]] = []
    for i in range(num_chunks):
        s_frame = i * chunk_frames
        e_frame = min((i + 1) * chunk_frames, total_frames)

        mel_chunk_raw = mel_db_full[:, s_frame:e_frame]
        chroma_chunk_raw = chroma_full[:, s_frame:e_frame]
        rms_chunk_raw = rms_full[:, s_frame:e_frame]

        stats = {
            "mel_mean": float(np.mean(mel_chunk_raw)),
            "mel_std": float(np.std(mel_chunk_raw)),
            "chroma_mean": float(np.mean(chroma_chunk_raw)),
            "chroma_std": float(np.std(chroma_chunk_raw)),
            "rms_mean": float(np.mean(rms_chunk_raw)),
            "rms_std": float(np.std(rms_chunk_raw)),
        }

        mel_padded = np.expand_dims(_pad_feature(mel_chunk_raw, chunk_frames), -1).astype(np.float32)
        chroma_padded = np.expand_dims(_pad_feature(chroma_chunk_raw, chunk_frames), -1).astype(np.float32)
        rms_padded = np.expand_dims(_pad_feature(rms_chunk_raw, chunk_frames), -1).astype(np.float32)

        chunks.append(
            {
                "chunk_id": i + 1,
                "inputs": (mel_padded, chroma_padded, rms_padded),
                "stats": stats,
                "start_time": s_frame * hop_length / sr_loaded,
                "end_time": e_frame * hop_length / sr_loaded,
            }
        )

    return {
        "y": y,
        "sr": sr_loaded,
        "mel_db_full": mel_db_full,
        "chunks": chunks,
    }
