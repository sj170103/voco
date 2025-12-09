import os
import sys
from pathlib import Path
import numpy as np

# Add backend to sys.path
backend_path = Path(__file__).parent.parent / "backend" / "src"
sys.path.append(str(backend_path))

from voco.inference import predict_with_attention_output
from voco.config import Settings

def test_comparative_analysis():
    # Create a dummy audio file (sine wave)
    import soundfile as sf
    sr = 22050
    duration = 5.0
    t = np.linspace(0, duration, int(sr * duration))
    # A4 (440Hz) sine wave
    y = 0.5 * np.sin(2 * np.pi * 440 * t)
    
    # Save to temp file
    temp_dir = Path(os.environ["TEMP"]) if "TEMP" in os.environ else Path("/tmp")
    audio_path = temp_dir / "test_comparative.wav"
    sf.write(audio_path, y, sr)
    
    print(f"Created dummy audio at: {audio_path}")
    
    # Run inference
    # We need to mock separate_audio to return the same file for both vocal and accompaniment
    # so that accompaniment also has the same signal (and thus beats/chroma can be extracted)
    # Actually, if we use the real separate_audio, it might try to run Spleeter.
    # Spleeter is slow and might fail in this test env if not set up perfectly or if we want speed.
    # But we just fixed Spleeter, so let's try to use it?
    # Or better, mock it to avoid overhead and dependency on Spleeter for this logic test.
    
    # Mock dependencies
    from unittest.mock import MagicMock, patch
    
    # Mock Model
    mock_model = MagicMock()
    # predict returns [vocal_prob]
    # We need to simulate batch prediction
    # Input: [mel, chroma, rms]
    # Output: [prob] * batch_size
    mock_model.predict.return_value = np.array([0.9] * 10) # 10 chunks, high prob
    
    # Mock Attention Extractor
    # We can just mock _find_attention_layer to return None or a mock
    # If we return a mock, we need to mock its predict too
    mock_att_layer = MagicMock()
    mock_att_layer.predict.return_value = np.zeros((10, 100, 1)) # batch, time, units
    
    # Mock preprocess_audio_and_get_stats
    # We need to return a dict with "chunks" and "mr_beat_times"
    # Let's create dummy chunks with stats
    
    # MR Beat Times: every 0.5s (120 BPM)
    mr_beat_times = np.arange(0.0, 5.0, 0.5)
    
    # MR Chroma: C Major (C, E, G dominant) -> indices 0, 4, 7
    mr_chroma_vector = [0.0] * 12
    mr_chroma_vector[0] = 1.0 # C
    mr_chroma_vector[4] = 0.8 # E
    mr_chroma_vector[7] = 0.8 # G
    
    # Vocal Stats
    # Chunk 1: Perfect Pitch (C4 = 261.6Hz), Perfect Rhythm (Onset at 0.0)
    # Chunk 2: Bad Pitch (C#4), Bad Rhythm (Onset at 0.25 - off beat)
    
    chunks = []
    for i in range(2):
        start = i * 2.0
        end = start + 2.0
        
        stats = {
            "f0_mean": 261.6 if i == 0 else 277.2, # C4 vs C#4
            "rms_mean": 0.1,
            "onset_count": 1,
            "onset_times": [0.0] if i == 0 else [0.25], # Relative to start. 
            # Chunk 1 start=0.0, onset=0.0 -> Abs=0.0 (Match beat 0.0)
            # Chunk 2 start=2.0, onset=0.25 -> Abs=2.25 (Midway between 2.0 and 2.5)
            "mr_chroma_vector": mr_chroma_vector
        }
        
        chunks.append({
            "chunk_id": i,
            "start_time": start,
            "end_time": end,
            "inputs": (np.zeros((128, 128)), np.zeros((12, 128)), np.zeros((1, 128))),
            "stats": stats
        })
        
    mock_pre_data = {
        "chunks": chunks,
        "mr_beat_times": mr_beat_times,
        "y": np.zeros(22050*5),
        "sr": 22050
    }
    
    with patch("voco.inference.load_model", return_value=mock_model), \
         patch("voco.inference._find_attention_layer", return_value=mock_att_layer), \
         patch("voco.inference.preprocess_audio_and_get_stats", return_value=mock_pre_data), \
         patch("voco.inference.torch.hub.load") as mock_hub: # Mock VAD
         
        # Mock VAD utils
        mock_get_timestamps = MagicMock(return_value=[])
        mock_hub.return_value = (MagicMock(), (mock_get_timestamps, MagicMock(), MagicMock(), MagicMock(), MagicMock()))
        
        print("Running prediction with MOCKS...")
        result = predict_with_attention_output(str(audio_path))
        
        print(f"Analysis complete. Grade: {result.grade}")
        
        for chunk in result.chunk_summary:
            print(f"Chunk {chunk.chunk_id}: Pitch Acc={chunk.pitch_accuracy}, Rhythm Acc={chunk.rhythm_accuracy}")
            
            if chunk.chunk_id == 0:
                # Expect High Accuracy
                if chunk.pitch_accuracy is not None and chunk.pitch_accuracy > 0.9:
                    print("  -> Chunk 0 Pitch Accuracy: OK (High)")
                else:
                    print(f"  -> Chunk 0 Pitch Accuracy: FAIL (Expected High, got {chunk.pitch_accuracy})")
                    
                if chunk.rhythm_accuracy is not None and chunk.rhythm_accuracy > 0.9:
                    print("  -> Chunk 0 Rhythm Accuracy: OK (High)")
                else:
                    print(f"  -> Chunk 0 Rhythm Accuracy: FAIL (Expected High, got {chunk.rhythm_accuracy})")

            if chunk.chunk_id == 1:
                # Expect Low Accuracy
                # C# (index 1) in C Major chroma is 0.0
                if chunk.pitch_accuracy is not None and chunk.pitch_accuracy < 0.1:
                    print("  -> Chunk 1 Pitch Accuracy: OK (Low)")
                else:
                    print(f"  -> Chunk 1 Pitch Accuracy: FAIL (Expected Low, got {chunk.pitch_accuracy})")
                    
                # Rhythm off beat (0.25s diff from 0.5s beat grid? No, 2.25 is exactly middle of 2.0 and 2.5)
                # Dist = 0.25. Tolerance = 0.15. Score should be 0.0.
                if chunk.rhythm_accuracy is not None and chunk.rhythm_accuracy < 0.1:
                    print("  -> Chunk 1 Rhythm Accuracy: OK (Low)")
                else:
                    print(f"  -> Chunk 1 Rhythm Accuracy: FAIL (Expected Low, got {chunk.rhythm_accuracy})")

    # Cleanup
    if audio_path.exists():
        try:
            os.remove(audio_path)
        except:
            pass

if __name__ == "__main__":
    test_comparative_analysis()
