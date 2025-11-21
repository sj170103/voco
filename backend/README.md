# voco backend skeleton

This folder mirrors the planned layout for the audio analysis backend.

- `models/best_model.h5`: drop the final trained model here.
- `src/voco`: core code (config, preprocessing, inference, scoring, schemas, API helper, LLM client).
- `api/main.py`: FastAPI entrypoint exposing `/api/analyze` (currently stubbed).
- `tests`: placeholders for preprocessing/inference/API tests.
- `.env.example`: sample environment values.

Next steps
- Wire up `audio_preprocess.py`, `inference.py`, `scoring.py`, `llm_client.py` with real logic.
- Replace the placeholder FastAPI handler with actual save/upload flow.
- Add real tests once sample audio files are available.
