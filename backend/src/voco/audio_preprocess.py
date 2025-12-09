import subprocess
import os
from pathlib import Path
from typing import Any, Dict, List, Tuple

import librosa
import numpy as np

from .config import Settings, load_settings


def _pad_feature(x: np.ndarray, target_frames: int) -> np.ndarray:
    if x.shape[1] < target_frames:
        return np.pad(x, ((0, 0), (0, target_frames - x.shape[1])), mode="constant")
    return x[:, :target_frames]


def separate_audio(audio_path: str) -> Tuple[str, str]:
    """
    Separate audio into vocals and accompaniment using Spleeter (Python 3.10 venv).
    Returns paths to (vocals_path, accompaniment_path).
    If separation fails, returns (audio_path, audio_path).
    """
    input_path = Path(audio_path)
    out_dir = input_path.parent / "separated"
    out_dir.mkdir(exist_ok=True)
    
    # Spleeter output: out_dir / track_name / vocals.wav
    track_name = input_path.stem
    track_out_dir = out_dir / track_name
    vocals_path = track_out_dir / "vocals.wav"
    accompaniment_path = track_out_dir / "accompaniment.wav"
    
    if vocals_path.exists() and accompaniment_path.exists():
        print(f"Using cached separation for: {track_name}")
        return str(vocals_path), str(accompaniment_path)

    print(f"Separating audio with Spleeter (Python 3.10): {audio_path}...")
    print("Check server console for progress...")
    
    # Path to Spleeter executable in the venv
    # We assume the venv is at c:\voco\backend\.venv-spleeter
    backend_root = Path(__file__).parent.parent.parent
    spleeter_exe = backend_root / ".venv-spleeter" / "Scripts" / "spleeter.exe"
    
    if not spleeter_exe.exists():
        print(f"Spleeter executable not found at: {spleeter_exe}")
        # Fallback to original audio if Spleeter is missing
        return audio_path, audio_path

    # spleeter separate -p spleeter:2stems -o <out_dir> <input_path>
    cmd = [
        str(spleeter_exe),
        "separate",
        "-p", "spleeter:2stems",
        "-o", str(out_dir),
        str(input_path)
    ]
    
    # Set MODEL_PATH to absolute path to avoid [WinError 3] with relative paths
    env = os.environ.copy()
    env["MODEL_PATH"] = str(backend_root / "pretrained_models")
    
    try:
        # Run Spleeter with real-time output logging
        process = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            encoding='utf-8',
            errors='replace',
            env=env,
            cwd=str(backend_root) # Ensure cwd is correct
        )
        
        # Stream output
        if process.stdout:
            for line in process.stdout:
                print(f"[Spleeter] {line}", end='')
        
        process.wait()
        
        if process.returncode != 0:
            print(f"Spleeter process failed with return code {process.returncode}")
            return audio_path, audio_path
            
        return str(vocals_path), str(accompaniment_path)

    except Exception as e:
        print(f"An error occurred during separation: {e}")
        return audio_path, audio_path


def preprocess_audio_and_get_stats(audio_path: str, settings: Settings | None = None) -> Dict[str, Any]:
    """
    Load audio, separate sources, extract features, and split into chunks.
    
    Pipeline:
    1. Separate -> Vocals, Accompaniment
    2. Vocals -> Mel, RMS, F0, Onset, ZCR, Flatness
    3. Accompaniment -> Chroma
    """
    settings = settings or load_settings()
    sr = settings.sample_rate
    hop_length = settings.hop_length
    n_mels = settings.n_mels
    chunk_frames = int(sr * settings.chunk_duration / hop_length)

    # 1. Source Separation
    vocals_path, accomp_path = separate_audio(audio_path)
    
    # 2. Load Audio
    # Load Vocals (for most features)
    y_vocals, _ = librosa.load(vocals_path, sr=sr)
    
    # Load Accompaniment (for Chroma)
    # If separation failed (paths are same), this is just the original audio
    y_accomp, _ = librosa.load(accomp_path, sr=sr)

    total_frames = int(np.floor(len(y_vocals) / hop_length))
    num_chunks = int(np.ceil(total_frames / chunk_frames)) if total_frames > 0 else 0

    # 3. Feature Extraction
    # From Vocals
    mel_full = librosa.feature.melspectrogram(y=y_vocals, sr=sr, n_mels=n_mels, hop_length=hop_length)
    mel_db_full = librosa.power_to_db(mel_full, ref=np.max)
    rms_full = librosa.feature.rms(y=y_vocals, hop_length=hop_length)
    zcr_full = librosa.feature.zero_crossing_rate(y=y_vocals, hop_length=hop_length)
    flatness_full = librosa.feature.spectral_flatness(y=y_vocals, hop_length=hop_length)
    
    # From Accompaniment (Chroma represents harmony/key)
    chroma_full = librosa.feature.chroma_stft(y=y_accomp, sr=sr, hop_length=hop_length)
    
    # Extract MR Beats
    try:
        tempo, beat_frames = librosa.beat.beat_track(y=y_accomp, sr=sr, hop_length=hop_length)
        beat_times = librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop_length)
    except Exception as e:
        print(f"Beat tracking failed: {e}")
        beat_times = np.array([])

    chunks: List[Dict[str, Any]] = []
    for i in range(num_chunks):
        s_frame = i * chunk_frames
        e_frame = min((i + 1) * chunk_frames, total_frames)

        mel_chunk_raw = mel_db_full[:, s_frame:e_frame]
        chroma_chunk_raw = chroma_full[:, s_frame:e_frame]
        rms_chunk_raw = rms_full[:, s_frame:e_frame]
        zcr_chunk_raw = zcr_full[:, s_frame:e_frame]
        flatness_chunk_raw = flatness_full[:, s_frame:e_frame]

        s_sample = s_frame * hop_length
        e_sample = e_frame * hop_length
        y_chunk_vocals = y_vocals[s_sample:e_sample]

        # f0 (pitch) - from Vocals
        f0 = librosa.yin(
            y=y_chunk_vocals,
            fmin=librosa.note_to_hz("C2"),
            fmax=librosa.note_to_hz("C7"),
            sr=sr,
        )
        f0_valid = f0[~np.isnan(f0)]
        if len(f0_valid) == 0:
            f0_mean = 0.0
            f0_std = 0.0
        else:
            f0_mean = float(np.mean(f0_valid))
            f0_std = float(np.std(f0_valid))

        # Onset (rhythm) - from Vocals
        onset_env = librosa.onset.onset_strength(y=y_chunk_vocals, sr=sr)
        onset_frames = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr)
        # Convert onset frames to time for this chunk
        onset_times_chunk = librosa.frames_to_time(onset_frames, sr=sr) # Relative to chunk start? No, onset_detect returns frames relative to input y
        # Wait, onset_detect on y_chunk_vocals returns frames relative to the start of y_chunk_vocals.
        # We need absolute times for comparison with global beats, OR relative times.
        # Let's store the count for stats, but maybe we need exact onset times for accuracy?
        # inference.py will need onset times.
        # Let's add onset_times (relative to chunk start) to stats?
        # Or better, just store onset_count here as before, and let inference re-calculate if needed?
        # Re-calculating in inference is expensive/redundant.
        # Let's store `onset_times` (list of floats) in stats.
        
        onset_times_relative = librosa.frames_to_time(onset_frames, sr=sr)
        onset_count = float(len(onset_frames))
        
        # MR Chroma Vector (Mean over time for this chunk) -> 12 values
        mr_chroma_vector = np.mean(chroma_chunk_raw, axis=1).tolist() if chroma_chunk_raw.size > 0 else [0.0]*12

        stats = {
            "mel_mean": float(np.mean(mel_chunk_raw)),
            "mel_std": float(np.std(mel_chunk_raw)),
            "chroma_mean": float(np.mean(chroma_chunk_raw)),
            "chroma_std": float(np.std(chroma_chunk_raw)),
            "rms_mean": float(np.mean(rms_chunk_raw)),
            "rms_std": float(np.std(rms_chunk_raw)),
            "zcr_mean": float(np.mean(zcr_chunk_raw)),
            "flatness_mean": float(np.mean(flatness_chunk_raw)),
            "f0_mean": f0_mean,
            "f0_std": f0_std,
            "onset_count": onset_count,
            "onset_times": onset_times_relative.tolist(), # List of times in seconds relative to chunk start
            "mr_chroma_vector": mr_chroma_vector, # List of 12 floats
        }

        mel_padded = np.expand_dims(_pad_feature(mel_chunk_raw, chunk_frames), -1).astype(np.float32)
        chroma_padded = np.expand_dims(_pad_feature(chroma_chunk_raw, chunk_frames), -1).astype(np.float32)
        rms_padded = np.expand_dims(_pad_feature(rms_chunk_raw, chunk_frames), -1).astype(np.float32)

        chunks.append(
            {
                "chunk_id": i + 1,
                "inputs": (mel_padded, chroma_padded, rms_padded),
                "stats": stats,
                "start_time": s_frame * hop_length / sr,
                "end_time": e_frame * hop_length / sr,
            }
        )

    return {
        "y": y_vocals, # Return vocals as primary waveform
        "sr": sr,
        "mel_db_full": mel_db_full,
        "chunks": chunks,
        "mr_beat_times": beat_times.tolist(), # Global beat times
    }
