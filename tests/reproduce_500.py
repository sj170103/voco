
import requests
import numpy as np
import soundfile as sf
import io

def reproduce_500():
    # Create dummy audio
    sr = 16000
    duration = 1 # seconds
    y = np.zeros(int(sr * duration))
    
    # Save to memory buffer
    buf = io.BytesIO()
    sf.write(buf, y, sr, format='WAV')
    buf.seek(0)
    
    # Send to API
    files = {'file': ('test_error.wav', buf, 'audio/wav')}
    print("Sending analysis request...")
    try:
        resp = requests.post("http://127.0.0.1:8000/api/analyze", files=files, timeout=30)
        print(f"Status Code: {resp.status_code}")
        print("Response Body:")
        print(resp.text)
    except Exception as e:
        print(f"Request failed: {e}")

if __name__ == "__main__":
    reproduce_500()
