# 🎤 voco: Your Personal AI Vocal Coach

> **"남들에게 보여주긴 싫지만, 노래는 잘하고 싶어."**  
> 혼자 연습하는 당신을 위한 프라이빗 AI 보컬 코치, **voco**입니다.

---

## 📖 Project Overview

**voco**는 사용자의 노래를 AI가 정밀 분석하여 객관적인 피드백과 맞춤형 트레이닝을 제공하는 모바일 애플리케이션입니다.  
고비용의 보컬 레슨이나 타인에게 평가받는 부담 없이, 집에서 편안하게 실력을 키울 수 있도록 돕습니다.

### 🎯 Key Values
- **🔒 Privacy First:** 업로드된 오디오는 분석 즉시 삭제되며, 누구와도 공유되지 않습니다.
- **🤖 Objective Analysis:** 딥러닝 모델이 음정, 박자, 호흡을 객관적인 수치로 분석합니다.
- **💬 Generative Feedback:** LLM(Large Language Model)이 마치 실제 트레이너처럼 구체적인 개선점을 코칭합니다.

---

## ✨ Key Features

### 1. AI 보컬 분석 (Vocal Analysis)
- **종합 등급 평가:** GOOD / SOSO / BAD 등급 및 100점 만점 환산 점수 제공
- **세부 지표 시각화:**
  - 🎵 **Pitch Accuracy:** 반주(MR) 대비 사용자의 음정 정확도 분석
  - ⏱️ **Rhythm & Tempo:** 박자 밀림/당겨짐 정밀 탐지
  - 🌬️ **Breath Stability:** 호흡의 안정성 및 발성 구간 분석
- **VAD (Voice Activity Detection):** 반주 구간을 제외하고 오직 '목소리'만 정확히 추출하여 분석

### 2. 맞춤형 AI 코칭 (AI Coaching)
- 분석 데이터를 바탕으로 생성형 AI가 자연어 피드백 제공
- *"고음 부분에서 음정이 샵(#)되는 경향이 있습니다. 호흡을 좀 더 깊게 가져가 보세요."*

### 3. 트레이닝 도구 (Practice Tools)
- **Breathing Guide:** 시각적 가이드에 맞춘 복식 호흡 트레이닝 (Inhale-Hold-Exhale)
- **Pitch Tuner:** 실시간 마이크 입력을 피아노 건반에 시각화하여 음감 훈련 지원

---

## 🛠️ Tech Stack

| Category | Technology | Description |
| --- | --- | --- |
| **Mobile (App)** | ![React Native](https://img.shields.io/badge/React_Native-20232A?style=flat&logo=react&logoColor=61DAFB) ![Expo](https://img.shields.io/badge/Expo-000020?style=flat&logo=expo&logoColor=white) | Cross-platform (iOS/Android) application |
| **Backend (Server)** | ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white) ![Python](https://img.shields.io/badge/Python-3776AB?style=flat&logo=python&logoColor=white) | Async API server & AI pipeline orchestration |
| **AI & ML** | ![TensorFlow](https://img.shields.io/badge/TensorFlow-FF6F00?style=flat&logo=tensorflow&logoColor=white) ![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat&logo=pytorch&logoColor=white) | Vocal quality model, Silero VAD, Spleeter |
| **Audio Processing** | **Librosa, NumPy** | Mel-spectrogram, Chroma feature extraction |
| **Generative AI** | **Gemini / OpenAI API** | Natural language feedback generation |

---

## 🏗️ System Architecture

```mermaid
graph LR
    User[User App] -->|Upload Audio| API[FastAPI Server]
    API -->|Preprocess| VAD[Silero VAD]
    VAD -->|Vocal Chunks| Model[Quality Model]
    Model -->|Scores & Stats| LLM[Generative AI]
    LLM -->|Coaching Text| API
    API -->|JSON Result| User
```

---

## 🚀 Getting Started

### Backend
```bash
cd backend
# Create virtual environment & Install dependencies
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Run Server
uvicorn api.main:app --reload
```

### Mobile
```bash
cd mobile/voco-app
# Install dependencies
npm install

# Run App
npx expo start
```

---

## 📝 License
This project is for educational/portfolio purposes.
