import sys
import os

# Add backend to path
sys.path.append(os.path.abspath("backend/src"))
sys.path.append(os.path.abspath("backend")) # For api module if it's in backend/api

try:
    from voco.api import analyze_file
    from voco.inference import predict_with_attention_output
    from api.main import app
    print("Backend imports successful")
except ImportError as e:
    print(f"Import failed: {e}")
    sys.exit(1)
