# Repository Guidelines

## 프로젝트 구조 및 모듈 구성
- 루트: `backend/`(FastAPI 진입점 `api/main.py`, 핵심 로직 `src/voco/`, 모델 `models/`, 테스트 `tests/`), `mobile/voco-app/`(Expo React Native 앱), `docs/`(기획/스펙), `data/`(샘플 오디오·결과), `tools/`(추가 스크립트).
- 모바일: 화면은 `app/`(Expo Router), 네트워크 호출 `api/`, UI 조각 `components/`, 상수 `constants/`, 훅 `hooks/`, 로컬 스토리지 `storage/`, 타입 `types/`, 미디어 `assets/`. 새 UI는 `app/`/`components/`에, 공유 로직은 `hooks/` 또는 `storage/`에 둡니다.
- 백엔드: 설정 `src/voco/config.py`, 점수 규칙 `src/voco/scoring.py`, I/O 중심 단계 `src/voco/audio_preprocess.py`·`src/voco/inference.py`, 스키마 `src/voco/schemas.py`; 헬퍼는 작고 순수하게 유지합니다.

## 빌드, 테스트, 개발 명령
- 백엔드 개발 서버: `cd backend && uvicorn api.main:app --reload` (추론 연결 전까지 501 응답).
- 백엔드 테스트: `cd backend && pytest`.
- 모바일: `cd mobile/voco-app && npm install && npm run start`로 Expo 실행. 플랫폼 별: `npm run android|ios|web`. 린트: `npm run lint`. 캐시 정리: `npm run reset-project`.

## 코딩 스타일 및 네이밍 규칙
- Python: 스페이스 4칸, 공개 함수에 타입 힌트, 함수/변수는 snake_case, 클래스는 PascalCase. API 헬퍼는 dataclass나 직렬화 가능한 dict를 반환. 설정은 분리하고, 헬퍼는 단일 책임으로 작성합니다.
- TypeScript/React Native: 컴포넌트는 PascalCase, 훅·유틸은 camelCase. 네트워크 호출은 `api/`, 데이터 타입은 `types/`, UI는 `app/`/`components/`에 위치. 린트는 `npm run lint`(expo/TS 설정 사용).

## 테스트 가이드라인
- 백엔드: pytest, 파일명 `test_*.py`. 픽스처는 테스트 인접 또는 `tests/fixtures`. 결정적 테스트를 위해 `data/`의 소형 샘플 사용 후 임시 파일은 정리.
- 모바일: 자동화 테스트 도입 전까지 `npm run lint`와 Expo 수동 확인(`npm run start`)을 기본으로 합니다.

## 커밋 및 PR 가이드라인
- 커밋: 짧고 명령형 주제(~72자), 한 번에 한 영역; 포매팅과 로직을 섞지 않습니다. 모델/설정 변경 시 본문에 명시.
- PR: 요약, 테스트 근거(`pytest`, 린트, 수동 확인, UI 변경 시 스크린샷/GIF), 관련 태스크/이슈 링크를 포함하고, 깨지는 변경이나 모델/설정 업데이트는 별도 언급합니다.

## 보안 및 설정 팁
- 비밀키는 커밋 금지; `.env`로 주입(예: `backend/.env.example`). 모델 가중치는 `backend/models/`에 두고, 대형 바이너리는 필요 시 LFS 사용.
- 프로덕션에서는 업로드 오디오를 처리 후 삭제하고, 사용자 데이터는 필요한 기간만 보관합니다.
