# voco – 나만의 보컬코치 AI

휴대폰에 있는 노래 파일을 업로드하면,
미리 학습된 보컬 품질 모델로 **GOOD / SOSO / BAD + 점수 + 코칭 멘트**를 돌려주는 개인 프로젝트입니다.

이번 1차 목표(2주)는 다음과 같습니다.

> “폰에서 파일 선택 → 서버에 업로드 → JSON(등급/점수/피드백) 받기 → 앱에서 보여주기”

---

## 1. 전체 디렉터리 구조

프로젝트 루트 예시는 다음과 같습니다.

```text
voco/
├─ backend/        # 모델 + API 서버 (우선 개발 대상)
├─ mobile/         # 모바일 앱(React Native/Expo) – 추후 작업
├─ docs/           # API 스펙, 설계 메모
├─ data/           # 샘플 오디오, 개발용 결과물
└─ tools/          # 추후 배치 분석/변환 스크립트
```

---

## 2. backend 구조 (목표)

```text
backend/
├─ models/
│  └─ best_model.h5            # 최종 보컬 품질 모델
├─ src/
│  └─ voco/
│      ├─ __init__.py
│      ├─ config.py            # 경로, 환경변수 설정
│      ├─ audio_preprocess.py  # librosa 전처리 + 청크 나누기
│      ├─ inference.py         # 모델 로딩 + 청크별 예측
│      ├─ scoring.py           # GOOD/SOSO/BAD + 점수 계산 규칙
│      ├─ llm_client.py        # Gemini 등 LLM 호출 래퍼
│      ├─ schemas.py           # 요청/응답/내부 데이터 구조 정의
│      └─ api.py               # "파일 1개 → 분석 결과 1개" 함수
├─ api/
│  └─ main.py                  # FastAPI 엔트리포인트 (/api/analyze)
├─ tests/
│  └─ ...                      # 간단 유닛테스트 (선택)
├─ .env.example                # GEMINI_API_KEY 예시 등
└─ README.md                   # backend 전용 설명
```

### backend 역할 요약

- `models/best_model.h5`  
  - 코랩에서 학습한 최종 보컬 품질 모델.

- `audio_preprocess.py`  
  - 오디오 파일 로드, mel/chroma/RMS 추출, 10초 단위 청크 분리, 청크별 통계 계산.

- `inference.py`  
  - 모델 로딩, 청크별 예측, Attention score 추출, NO_VOCAL 판단까지 포함한 전체 추론 파이프라인.

- `scoring.py`  
  - 청크별 예측을 평균 내고,
    - GOOD / SOSO / BAD 최종 라벨,
    - 0~100 노래방 점수
    를 계산하는 규칙 모듈.

- `llm_client.py`  
  - Gemini 등 LLM에 프롬프트를 보내서 한국어 코칭 멘트를 생성하는 모듈.
  - API 키는 `.env`에서 읽어 사용.

- `schemas.py`  
  - 내부에서 사용하는 데이터 구조(예: AnalysisResult, ChunkSummary)를 타입/딕셔너리 형태로 정의.

- `api.py`  
  - 서버 입장에서의 핵심 함수:
    - 입력: 오디오 파일 경로 1개
    - 출력: 분석 결과(grade, score, prob, feedback, chunkSummary)가 담긴 딕셔너리.

- `api/main.py`  
  - FastAPI 서버 엔트리 포인트.
  - `/api/analyze` 엔드포인트에서 파일을 받아 임시 저장 후 `voco.api`의 분석 함수를 호출하고 JSON으로 응답.

---

## 3. mobile 구조 (예정)

React Native / Expo 기반 예시입니다.

```text
mobile/
└─ voco-app/
    ├─ src/
    │   ├─ screens/
    │   │   ├─ FileSelectScreen.tsx   # 파일 선택 + 업로드 버튼
    │   │   └─ ResultScreen.tsx       # grade/score/feedback 표시
    │   ├─ api/
    │   │   └─ analyzeClient.ts       # /api/analyze 호출 전담
    │   ├─ types/
    │   │   └─ analyzeTypes.ts        # 서버 JSON 응답 타입 정의
    │   └─ storage/
    │       └─ historyStore.ts        # 최근 결과 로컬 저장(선택)
    ├─ app.json
    ├─ package.json
    └─ README.md
```

1차 2주 목표에서는 **FileSelectScreen + ResultScreen + analyzeClient** 정도까지만 완성해도 충분합니다.

---

## 4. API 설계 (초안)

### 4.1. 분석 엔드포인트

- URL: `/api/analyze`  
- 메서드: `POST`  
- 요청 형식: `multipart/form-data`
  - 필드 이름: `file`
  - 내용: 오디오 파일 (예: `.wav`, `.mp3`)

### 4.2. 성공 응답 예시

```json
{
  "grade": "GOOD",
  "score": 86,
  "prob": 0.66,
  "feedback": "고음에서 음정이 안정적이고, 중간 구간의 리듬도 일정합니다. 다만 후반부 코러스에서 호흡이 살짝 짧아지는 부분을 반복 연습해 보세요.",
  "chunkSummary": [
    {
      "chunkId": 1,
      "startTime": 0.0,
      "endTime": 10.0,
      "label": "GOOD",
      "confidence": 0.78,
      "attention": 0.034,
      "rmsMean": 0.063,
      "chromaMean": 0.42
    }
  ]
}
```

### 4.3. 에러 응답 예시

```json
{
  "errorCode": "INVALID_AUDIO",
  "message": "지원하지 않는 오디오 형식입니다."
}
```

예상 에러 타입:

- `FILE_NOT_FOUND` – 파일이 전송되지 않았을 때  
- `INVALID_AUDIO` – 너무 짧거나 디코딩 실패 등  
- `NO_VOCAL_DETECTED` – 보컬 청크가 감지되지 않을 때  
- `INTERNAL_ERROR` – 예측/LLM 호출 중 내부 오류

---

## 5. 환경 변수 (.env) 예시

`backend/.env` (실제 파일, Git에 올리지 않음):

```dotenv
GEMINI_API_KEY=실제_API_키
MODEL_PATH=./models/best_model.h5
```

`backend/.env.example`에는 키 없이 형식만 남깁니다.

---

## 6. 2주 개발 로드맵 (요약)

### 1주차 – 모델/서버 파이프라인 정리

- [ ] `best_model.h5` + 기존 코랩 코드 로컬에서 다시 추론 확인
- [ ] `audio_preprocess.py` / `inference.py` / `scoring.py` / `llm_client.py` 역할 분리
- [ ] "파일 경로 1개 → 분석 결과 딕셔너리 1개" 함수 설계 완료
- [ ] `/api/analyze` 요청/응답 스키마 확정 (위 JSON 기준)

### 2주차 – API 서버 + 모바일 클라이언트

- [ ] FastAPI로 `/api/analyze` 구현 (파일 업로드 → 분석 → JSON 응답)
- [ ] 로컬에서 curl/REST 클라이언트로 테스트
- [ ] `mobile/`에 RN/Expo 앱 골격 생성 (파일 선택 화면 + 결과 화면)
- [ ] 앱에서 `/api/analyze` 호출 → 결과 표시까지 연결
- [ ] 기본 에러 처리 및 로딩 UX 정리

---

## 7. 주의사항

- **API 키 하드코딩 금지**  
  - 기존 코랩 코드에 있던 키는 비활성/교체하고 `.env`로만 관리합니다.
- **모델/데이터 용량 관리**  
  - `best_model.h5`는 `backend/models`에서만 관리하고 Git에는 올리지 않거나, 필요시 Git LFS/별도 스토리지 사용을 고려합니다.
- **오디오 파일 보관 정책**  
  - 1차 MVP에서는 서버에 업로드된 파일을 분석 후 바로 삭제하는 방향으로 설계합니다.
