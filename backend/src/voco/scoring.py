from __future__ import annotations

from typing import Dict, Iterable

# Colab legacy thresholds
GRADE_THRESHOLDS = (
    (0.60, "GOOD"),
    (0.25, "SOSO"),
    (0.00, "BAD"),
)


def grade_from_probability(prob: float) -> str:
    for threshold, label in GRADE_THRESHOLDS:
        if prob >= threshold:
            return label
    return "BAD"


def karaoke_score(avg_prob: float, good_ratio: float = 0.0) -> int:
    """Map average probability to a 0~100 karaoke-style score."""
    if avg_prob >= 0.60:
        min_score, max_score = 80, 100
        norm = (avg_prob - 0.60) / 0.40
    elif avg_prob >= 0.20:
        min_score, max_score = 60, 80
        norm = (avg_prob - 0.20) / 0.40
    else:
        min_score, max_score = 50, 60
        norm = avg_prob / 0.20

    norm = max(0.0, min(1.0, norm))
    bonus = int(max(0.0, min(1.0, good_ratio)) * 5)  # up to +5 for GOOD ratio
    score = min_score + norm * (max_score - min_score) + bonus
    return int(round(max(0.0, min(100.0, score))))


def summarize_probabilities(probs: Iterable[float], good_ratio: float = 0.0) -> Dict[str, object]:
    values = list(probs)
    avg = sum(values) / len(values) if values else 0.0
    return {
        "avg_prob": avg,
        "grade": grade_from_probability(avg),
        "score": karaoke_score(avg, good_ratio),
    }
