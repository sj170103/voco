import sys
import os
from pathlib import Path
import soundfile as sf
import numpy as np

# Add backend to sys.path
backend_path = Path(__file__).parent.parent / "backend" / "src"
sys.path.append(str(backend_path))

from voco.audio_preprocess import separate_audio

def create_dummy_audio(filename="debug_audio.wav", duration=5):
    sr = 44100
    t = np.linspace(0, duration, sr * duration)
    y = 0.5 * np.sin(2 * np.pi * 440 * t)
    # Save to temp dir to mimic real usage
    temp_dir = Path(os.environ["TEMP"])
    file_path = temp_dir / filename
    sf.write(file_path, y, sr)
    return str(file_path)

if __name__ == "__main__":
    print("Creating dummy audio...")
    audio_path = create_dummy_audio()
    print(f"Audio path: {audio_path}")
    
    print("Running separate_audio...")
    try:
        vocals, accomp = separate_audio(audio_path)
        print(f"Result: vocals={vocals}, accomp={accomp}")
    except Exception as e:
        print(f"Caught exception: {e}")
        import traceback
        traceback.print_exc()
