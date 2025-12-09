import time
import subprocess
import torch
import openunmix.utils
import soundfile as sf
import numpy as np
from pathlib import Path

def create_dummy_audio(filename="benchmark_audio.wav", duration=30):
    sr = 44100
    t = np.linspace(0, duration, sr * duration)
    y = 0.5 * np.sin(2 * np.pi * 440 * t)
    sf.write(filename, y, sr)
    return filename

def benchmark_demucs(audio_path):
    print(f"Benchmarking Demucs on {audio_path}...")
    start = time.time()
    cmd = ["demucs", "-n", "htdemucs", "--two-stems=vocals", audio_path, "-o", "demucs_out"]
    subprocess.run(cmd, check=True, capture_output=True)
    end = time.time()
    print(f"Demucs took: {end - start:.2f}s")
    return end - start

def benchmark_openunmix(audio_path):
    print(f"Benchmarking OpenUnmix on {audio_path}...")
    start = time.time()
    # OpenUnmix CLI: umx input_file --outdir output_dir --targets vocals
    cmd = ["umx", audio_path, "--outdir", "umx_out", "--targets", "vocals"]
    subprocess.run(cmd, check=True, capture_output=True)
    end = time.time()
    print(f"OpenUnmix took: {end - start:.2f}s")
    return end - start

if __name__ == "__main__":
    audio = create_dummy_audio()
    
    try:
        t_demucs = benchmark_demucs(audio)
    except Exception as e:
        print(f"Demucs failed: {e}")
        t_demucs = float('inf')

    try:
        t_umx = benchmark_openunmix(audio)
    except Exception as e:
        print(f"OpenUnmix failed: {e}")
        t_umx = float('inf')
        
    print("\n--- Results ---")
    print(f"Demucs: {t_demucs:.2f}s")
    print(f"OpenUnmix: {t_umx:.2f}s")
    
    if t_umx < t_demucs:
        print("Winner: OpenUnmix")
    else:
        print("Winner: Demucs")
