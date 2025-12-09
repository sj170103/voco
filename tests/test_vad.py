import torch
import torchaudio
import numpy as np

def test_vad():
    print("Testing VAD loading...")
    try:
        model, utils = torch.hub.load(repo_or_dir='snakers4/silero-vad',
                                      model='silero_vad',
                                      force_reload=True,
                                      onnx=False)
        (get_speech_timestamps, save_audio, read_audio, VADIterator, collect_chunks) = utils
        print("VAD loaded successfully.")
        
        # Create dummy audio (16k, 1 sec)
        wav = torch.zeros(16000)
        
        timestamps = get_speech_timestamps(wav, model, sampling_rate=16000)
        print(f"VAD run successful. Timestamps: {timestamps}")
        
    except Exception as e:
        print(f"VAD Failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_vad()
