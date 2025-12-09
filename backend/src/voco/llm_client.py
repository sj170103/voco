from __future__ import annotations

import os
import json
import re
from typing import List, Tuple, Optional

import google.generativeai as genai
from .config import load_settings
from .schemas import AnalysisResult

DEFAULT_FALLBACK_MESSAGE = "LLM feedback is not configured. Please set GEMINI_API_KEY."


def get_feedback_and_tags(result: AnalysisResult, filename: str = "audio.wav") -> Tuple[str, List[str]]:
    """
    Generate vocal coaching feedback and tags using Gemini.
    Returns (feedback_text, tags_list).
    """
    settings = load_settings()
    if not settings.gemini_api_key:
        return DEFAULT_FALLBACK_MESSAGE, []

    prompt = f"""
            당신은 친절하고 경험 많은 보컬 트레이너입니다. 제공된 분석 데이터를 바탕으로 수강생에게 1:1 레슨을 하듯이 구체적이고 실질적인 피드백을 작성해 주세요.
            '{filename}' 오디오 분석 데이터를 참고하여 노래에 대한 종합적인 피드백과 추천 태그를 JSON 형식으로 작성해주세요.

            [입력 정보]
            - 파일명: {filename}
            - 종합 등급(Grade): {result.grade}
            - GOOD 확률 평균: {result.prob:.2f}
            - 점수: {result.score}

            [분석 대상]
            1. 보컬이 있는 구간(GOOD/SOSO/BAD)만 평가하고, 'Instrumental' 또는 'No Vocal' 구간은 완전히 무시합니다.

            [피드백 작성 규칙]
            1. 한국어로 2~4문장, 문장마다 줄 바꿈하고, 전체 길이 약 300자 이내로 작성하되 구체적이고 실질적인 피드백을 작성해 주세요.
            2. 시간 표현이 필요할 때만 "20초 구간에서"처럼 자연스러운 한국어 표현으로 언급합니다. 분은 초로 변환하여 언급
            3. 아래 용어는 사람 말로 풀어서 사용합니다.
            - RMS → 성량, 볼륨
            - Chroma → 음정, 음정 안정성
            - Mel → 음색, 음색 변화
            - dB → 소리 크기, 소리의 균일함
            4. 톤은 Grade에 따라 조절합니다.
            - Grade가 GOOD에 가까울수록: 장점과 강점을 먼저 칭찬하고, 유지해야 할 포인트를 짧게 짚어줍니다.
            - Grade가 SOSO 또는 BAD에 가까울수록: 위로와 격려를 먼저 주고, 지금 바로 할 수 있는 개선 포인트를 1~2개 제시합니다.
            5. 실제 레슨처럼 부드럽고 현실적인 조언을 해 주되, 과한 기술 용어 나열은 피합니다.
            6. 노래의 전체적인 흐름(도입–전개–클라이맥스–엔딩)을 고려해, 어디에서 힘을 잘 썼는지, 어디에서 감정·호흡 흐름이 끊겼는지를 중심으로 피드백을 작성합니다.

            [태그 선택 규칙]
            - 아래 네 가지 태그 중에서 상황에 맞는 1~2개만 선택합니다.
            - "Pitch": 음정이 자주 흔들리거나 정확도가 부족할 때
            - "Breath": 호흡이 짧거나 불규칙하고 숨소리가 두드러질 때
            - "Rhythm": 박자가 밀리거나 서두르는 등 리듬 문제가 있을 때
            - "Expression": 감정 표현이나 다이내믹(세기 변화)이 장점이거나 아쉬울 때
            - 태그 문자열은 반드시 위 네 단어 중에서 정확히 선택하고, 다른 단어나 철자/대소문자 변형은 사용하지 마세요.

            [출력 형식]
            반드시 아래 형식의 유효한 JSON만 출력합니다.
            JSON 외의 텍스트, 설명, 코드 블록(예: ```json) 표시는 절대 포함하지 마세요.

            {{
            "feedback": "여기에 한국어 피드백 문장을 작성합니다.",
            "tags": ["Pitch", "Breath"]
            }}

            위 JSON 구조를 그대로 유지하고, "feedback"과 "tags" 값만 현재 분석 결과에 맞게 한 번만 채워서 출력하세요.
            """


    for chunk in result.chunk_summary:
        if chunk.label == 'NO_VOCAL':
            prompt += f"- 청크 {chunk.chunk_id} ({chunk.start_time:.0f}~{chunk.end_time:.0f}초): 간주 (노래 없음)\n"
            continue

        # Extract stats safely
        stats = chunk.stats or {}
        rms_mean = stats.get('rms_mean', 0.0)
        chroma_mean = stats.get('chroma_mean', 0.0)
        mel_mean = stats.get('mel_mean', 0.0)
        
        # Attention score
        attention_score = chunk.attention[0] if chunk.attention else 0.0

        prompt += f"- 청크 {chunk.chunk_id} ({chunk.start_time:.0f}~{chunk.end_time:.0f}초, 예측: {chunk.label}, 확률: {chunk.confidence:.2f})\n"
        prompt += f"  - 주목도: {attention_score:.4f}, 음량 평균: {rms_mean:.2f}, 음정 평균: {chroma_mean:.2f}, 음색: {mel_mean:.2f}\n"

    try:
        genai.configure(api_key=settings.gemini_api_key)
        # Using gemini-2.5-flash for JSON mode support
        model = genai.GenerativeModel("gemini-2.5-flash", generation_config={"response_mime_type": "application/json"})
        
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean up markdown code blocks if present
        if text.startswith("```json"):
            text = text[7:]
        if text.endswith("```"):
            text = text[:-3]
            
        data = json.loads(text)
        return data.get("feedback", ""), data.get("tags", [])
    except Exception as e:
        print(f"LLM Error: {e}")
        # Fallback: try to extract text if JSON parsing failed but we got some text
        # Or just return error message
        return f"피드백 생성 중 오류가 발생했습니다. ({str(e)})", []
