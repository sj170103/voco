from fastapi import FastAPI, File, HTTPException, UploadFile

from voco.api import analyze_file  # to be wired in later

app = FastAPI(title="voco-backend")


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)):
    """
    Accept an audio file upload and return analysis.

    Implementation will save temp file, call analyze_file, and return JSON.
    """
    raise HTTPException(status_code=501, detail="Analysis pipeline not implemented yet.")
