import sys
import os
from pathlib import Path

# Add backend/src to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend/src')))

from voco.audio_preprocess import separate_audio

def test_separation():
    # Create a dummy wav file if not exists
    dummy_wav = Path("dummy_test.wav")
    if not dummy_wav.exists():
        import numpy as np
        import scipy.io.wavfile as wav
        sr = 22050
        t = np.linspace(0, 5, sr * 5)
        y = 0.5 * np.sin(2 * np.pi * 440 * t)
        wav.write(str(dummy_wav), sr, (y * 32767).astype(np.int16))
        print(f"Created dummy wav: {dummy_wav}")

    print("Running separation...")
    vocals, accomp = separate_audio(str(dummy_wav))
    
    print(f"Vocals: {vocals}")
    print(f"Accomp: {accomp}")
    
    if os.path.exists(vocals) and os.path.exists(accomp):
        print("SUCCESS: Separation output files exist.")
    else:
        print("FAILURE: Separation output files missing.")

if __name__ == "__main__":
    test_separation()
