import sys
import os
from pathlib import Path

# Add backend/src to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend/src')))

from voco.visualization import plot_user_friendly_dashboard, plot_analysis_dashboard
from voco.config import Settings
import numpy as np

def test_visualization():
    # Mock chunk info
    chunk_info = [
        {
            "chunk_id": 1,
            "start_time": 0.0,
            "end_time": 5.0,
            "label": "GOOD",
            "stats": {"f0_mean": 200.0, "rms_mean": 0.05, "onset_count": 5},
            "pitch_level": "MID",
            "volume_level": "MID",
            "tempo_level": "MID"
        },
        {
            "chunk_id": 2,
            "start_time": 5.0,
            "end_time": 10.0,
            "label": "SOSO",
            "stats": {"f0_mean": 150.0, "rms_mean": 0.02, "onset_count": 2},
            "pitch_level": "LOW",
            "volume_level": "LOW",
            "tempo_level": "LOW"
        },
        {
            "chunk_id": 3,
            "start_time": 10.0,
            "end_time": 15.0,
            "label": "BAD",
            "stats": {"f0_mean": 300.0, "rms_mean": 0.1, "onset_count": 10},
            "pitch_level": "HIGH",
            "volume_level": "HIGH",
            "tempo_level": "HIGH"
        },
        {
            "chunk_id": 4,
            "start_time": 15.0,
            "end_time": 20.0,
            "label": "NO_VOCAL",
            "stats": {"f0_mean": 0.0, "rms_mean": 0.01, "onset_count": 0},
            "pitch_level": "LOW",
            "volume_level": "LOW",
            "tempo_level": "LOW"
        }
    ]

    settings = Settings()
    output_dir = Path("test_outputs")
    output_dir.mkdir(exist_ok=True)

    # Test User Friendly Dashboard
    print("Generating User Friendly Dashboard...")
    plot_user_friendly_dashboard(
        chunk_info=chunk_info,
        overall_score=85,
        output_path=output_dir / "user_dashboard_test.png",
        settings=settings
    )
    print(f"Saved to {output_dir / 'user_dashboard_test.png'}")

    # Test Analysis Dashboard
    # Need to mock mel_db_full
    sr = 22050
    mel_db_full = np.random.rand(128, 1000) * 80 - 80 # Random spectrogram
    y = np.zeros(1000) # Dummy waveform

    print("Generating Analysis Dashboard...")
    plot_analysis_dashboard(
        y=y,
        sr=sr,
        mel_db_full=mel_db_full,
        chunk_info=chunk_info,
        overall_score=85,
        output_path=output_dir / "analysis_dashboard_test.png",
        settings=settings
    )
    print(f"Saved to {output_dir / 'analysis_dashboard_test.png'}")

if __name__ == "__main__":
    test_visualization()
