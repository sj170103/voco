from __future__ import annotations

from typing import Dict, Iterable, Tuple


GRADE_THRESHOLDS = (
    (0.67, "GOOD"),
    (0.40, "SOSO"),
    (0.00, "BAD"),
)


def grade_from_probability(prob: float) -> str:
    for threshold, label in GRADE_THRESHOLDS:
        if prob >= threshold:
            return label
    return "BAD"


def score_from_probability(prob: float) -> int:
    return round(max(0.0, min(1.0, prob)) * 100)


def summarize_probabilities(probs: Iterable[float]) -> Dict[str, object]:
    values = list(probs)
    avg = sum(values) / len(values) if values else 0.0
    return {
        "avg_prob": avg,
        "grade": grade_from_probability(avg),
        "score": score_from_probability(avg),
    }
