try:
    from fastapi import FastAPI, File, HTTPException, UploadFile
    from fastapi.responses import JSONResponse
except ImportError:  # pragma: no cover - placeholder for environments without FastAPI
    FastAPI = None

from voco.api import analyze_file


if FastAPI:
    app = FastAPI(title="voco-backend")


    @app.post("/api/analyze")
    async def analyze(file: UploadFile = File(...)):
        try:
            raw_bytes = await file.read()
            temp_path = f"/tmp/{file.filename or 'upload'}"
            with open(temp_path, "wb") as f:
                f.write(raw_bytes)
            result = analyze_file(temp_path)
            return JSONResponse(result.__dict__)
        except NotImplementedError as exc:
            raise HTTPException(status_code=501, detail=str(exc))
else:
    app = None
