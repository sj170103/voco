# Repository Guidelines

## Project Structure & Module Organization
- Root dirs: `backend` (model/API), `mobile` (React Native/Expo app shell), `docs` (plans/specs), `data` (sample audio/results), `tools` (future scripts).
- Backend: `models/best_model.h5`, `src/voco/` (config, preprocessing, inference, scoring, schemas, LLM client, API helper), `api/main.py` (FastAPI entrypoint), `tests/` (pytest stubs).
- Mobile: `mobile/voco-app/src/` with `screens/`, `api/`, `types/`, `storage/` plus `app.json`, `package.json`, `README.md`.

## Build, Test, and Development Commands
- Backend dev server (FastAPI): `cd backend && uvicorn api.main:app --reload` (install `fastapi uvicorn` first if missing). Currently returns 501 until inference is implemented.
- Backend tests: `cd backend && pytest` (extend stubs as functionality lands).
- Mobile app (once initialized with Expo): `cd mobile/voco-app && npm install && npm run start` (replace placeholder script in `package.json` after Expo init).

## Coding Style & Naming Conventions
- Python: 4-space indents; type hints required for public functions; small, pure helpers where possible. Place config in `config.py`, scoring rules in `scoring.py`, IO-bound steps in `audio_preprocess.py`/`inference.py`. Keep functions/vars `snake_case`; classes `PascalCase`.
- API shapes: centralize schema updates in `src/voco/schemas.py`; return plain dataclasses/serializable dicts from `api.py`.
- TypeScript/React Native: components `PascalCase`, hooks/utilities `camelCase`. Keep network calls in `src/api`, data shapes in `src/types`, UI in `src/screens`.

## Testing Guidelines
- Framework: pytest. Name files `test_*.py`; prefer arranging fixtures near tests or under `tests/fixtures`. Start with regression cases for preprocessing and inference; add integration tests for `/api/analyze` once implemented.
- Use small sample audio in `data/` for deterministic tests; clean any temp files created during tests.

## Commit & Pull Request Guidelines
- Commits: short, imperative subjects (e.g., `Add chunk scoring rules`, `Fix analyze path handling`). Limit subjects to ~72 chars; wrap bodies at ~72 chars. Prefer English; one area per commit; avoid bundling formatting with logic. If touching models/configs, mention it explicitly in the body.
- PRs: include summary of changes, test evidence (`pytest`, manual check notes), and screenshots/GIFs for UI updates. Link to relevant plans/tasks. Call out breaking changes or config/model updates explicitly.

## Security & Configuration Tips
- Never commit secrets; load keys via `.env` (`backend/.env.example` shows expected names). Keep model weights under `backend/models/`; avoid committing large binaries unless using LFS. Delete uploaded audio after processing in production.***
