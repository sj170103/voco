import sys
from pathlib import Path

# Add src to path so we can import voco
sys.path.append(str(Path(__file__).resolve().parent.parent / "src"))

import shutil
import tempfile
import os

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from voco.api import analyze_file
from voco.schemas import AnalysisResult

from fastapi.staticfiles import StaticFiles
from voco.config import BASE_DIR

app = FastAPI(title="voco-backend")

# Mount static files
static_dir = BASE_DIR / "static"
static_dir.mkdir(exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/api/analyze", response_model=AnalysisResult)
async def analyze(file: UploadFile = File(...)):
    """
    Accept an audio file upload and return analysis.
    """
    # Validate file extension
    filename = file.filename or "temp.wav"
    suffix = Path(filename).suffix.lower()
    if suffix not in [".wav", ".mp3", ".m4a", ".flac", ".ogg"]:
        raise HTTPException(status_code=400, detail="Unsupported file format")

    # Save to temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = Path(tmp.name)

    try:
        # Run analysis
        result = analyze_file(tmp_path)
        return result
    except Exception as e:
        # In a real app, log the error
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # Cleanup
        if tmp_path.exists():
            os.remove(tmp_path)
