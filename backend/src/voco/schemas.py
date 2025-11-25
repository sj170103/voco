from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, List, Optional


@dataclass
class ChunkSummary:
    chunk_id: int
    start_time: float
    end_time: float
    label: str
    confidence: float
    attention: Optional[List[float]] = None
    stats: Optional[Dict[str, float]] = None


@dataclass
class AnalysisResult:
    grade: str
    score: float
    prob: float
    feedback: str
    dashboard_url: Optional[str] = None
    chunk_summary: List[ChunkSummary] = field(default_factory=list)
