
import requests
import numpy as np
import soundfile as sf
import io

def test_server_analysis():
    # 1. Check Health
    try:
        resp = requests.get("http://127.0.0.1:8000/health", timeout=5)
        if resp.status_code == 200:
            print("Server is healthy!")
        else:
            print(f"Server returned status {resp.status_code}")
            return
    except Exception as e:
        print(f"Could not connect to server: {e}")
        return

    # 2. Create dummy audio (silence to trigger NO_VOCAL)
    sr = 16000
    duration = 5 # seconds
    y = np.zeros(int(sr * duration))
    
    # Save to memory buffer
    buf = io.BytesIO()
    sf.write(buf, y, sr, format='WAV')
    buf.seek(0)
    
    # 3. Send to API
    files = {'file': ('test_silence.wav', buf, 'audio/wav')}
    print("Sending analysis request...")
    try:
        resp = requests.post("http://127.0.0.1:8000/api/analyze", files=files, timeout=10)
        if resp.status_code == 200:
            result = resp.json()
            print("Analysis successful!")
            print(f"Grade: {result.get('grade')}")
            
            # Check for no_vocal_reason in chunks
            chunks = result.get('chunk_summary', [])
            if chunks:
                print(f"First chunk label: {chunks[0].get('label')}")
                print(f"First chunk reason: {chunks[0].get('no_vocal_reason')}")
            else:
                print("No chunks returned.")
        else:
            print(f"Analysis failed with status {resp.status_code}")
            print(resp.text)
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    test_server_analysis()
