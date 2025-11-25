from __future__ import annotations

import os
from typing import Optional

from .config import load_settings


DEFAULT_FALLBACK_MESSAGE = "LLM feedback is not configured. Please set GEMINI_API_KEY."


import google.generativeai as genai
from .config import load_settings


DEFAULT_FALLBACK_MESSAGE = "LLM feedback is not configured. Please set GEMINI_API_KEY."


from .schemas import AnalysisResult

def get_llm_feedback(result: AnalysisResult, filename: str = "audio.wav") -> str:
    """
    Generate vocal coaching feedback using Gemini with detailed chunk analysis.
    """
    settings = load_settings()
    if not settings.gemini_api_key:
        return DEFAULT_FALLBACK_MESSAGE

    prompt = f"""
                당신은 친절하고 경험 많은 **보컬 트레이너**입니다.
                '{filename}' 오디오 분석 데이터를 참고하여 노래에 대한 종합적인 피드백을 작성해주세요.

                **지침 요약:**
                - **'간주 (노래 없음)' 구간은 가수가 쉬는 구간이므로 노래 실력을 평가하지 마세요.**
                - 보컬이 감지된 구간(GOOD, SOSO, BAD)에 대해서만 피드백을 제공하세요.
                - 전체 피드백은 최대 500토큰 내에서 자연스럽게 마무리되도록 작성해 주세요.
                - 시간 구간은 기계적으로 나열하지 말고, 필요할 경우 "30초~40초 구간"처럼 자연스럽게 언급하세요.
                - 전체 예측결과에 따라 GOOD은 칭찬 중심, BAD는 따뜻한 조언 중심, SOSO는 균형 있게 작성해주세요.
                - 너무 길게 쓰지 말아주세요.
                - 아래 용어는 사람 말처럼 바꿔 써 주세요:
                - RMS → 소리의 크기 또는 음량
                - Chroma → 음정 정확도 또는 흔들림
                - Mel → 음색 변화
                - dB → 소리 크기 또는 균일함

                🎧 예측 결과: {result.grade} (GOOD 확률 평균: {result.prob:.2f})
                🎤 노래방 점수: {result.score}점
                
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

    prompt += "\n✏️ 피드백:"

    try:
        genai.configure(api_key=settings.gemini_api_key)
        # Using gemini-pro as it is the stable text model
        model = genai.GenerativeModel("gemini-2.5-flash")
        
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"LLM Error: {e}")
        return f"LLM Error: {str(e)}"
