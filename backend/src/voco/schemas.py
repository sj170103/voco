from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChunkSummary(BaseModel):
    chunk_id: int
    start_time: float
    end_time: float
    label: str
    confidence: float
    attention: Optional[List[Optional[float]]] = None
    stats: Optional[Dict[str, Any]] = None
    pitch_level: Optional[str] = None
    volume_level: Optional[str] = None
    tempo_level: Optional[str] = None
    no_vocal_reason: Optional[str] = None
    
    # Comparative Analysis Fields
    pitch_accuracy: Optional[float] = None # 0.0 to 1.0 (Vocal f0 vs MR Chroma)
    rhythm_accuracy: Optional[float] = None # 0.0 to 1.0 (Vocal Onset vs MR Beat)


class PracticeStep(BaseModel):
    title: str
    description: str
    duration_minutes: Optional[int] = None
    tags: List[str] = Field(default_factory=list)


class AnalysisResult(BaseModel):
    grade: str
    score: float
    prob: float
    feedback: str
    dashboard_url: Optional[str] = None
    chunk_summary: List[ChunkSummary] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    practice_routine: List[PracticeStep] = Field(default_factory=list)
