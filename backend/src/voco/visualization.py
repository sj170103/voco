from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List

import matplotlib
import matplotlib.pyplot as plt
import librosa.display
import numpy as np
from matplotlib.patches import Patch

from .config import Settings, load_settings

# Use non-interactive backend for server environment
matplotlib.use('Agg')

# Configure font for Korean support (Windows)
plt.rc('font', family='Malgun Gothic')
plt.rc('axes', unicode_minus=False)


def plot_user_friendly_dashboard(
    chunk_info: List[Dict[str, Any]],
    overall_score: float,
    output_path: str | Path,
    settings: Settings | None = None,
) -> None:
    """
    일반 사용자가 보기 쉬운 요약 이미지 생성.
    - 상단: 총점, 레벨, 한줄 요약, GOOD/SOSO/BAD 개수
    - 하단: 시간축 위에 색 블록으로 구간별 평가
    """
    settings = settings or load_settings()

    fig, axes = plt.subplots(
        nrows=2,
        ncols=1,
        figsize=(12, 6),
        gridspec_kw={"height_ratios": [1.2, 1]},
    )
    plt.style.use("ggplot")

    ax_summary, ax_timeline = axes
    ax_summary.axis("off")

    # 레벨 분류와 한줄 코멘트
    if overall_score >= 80:
        level = "상급"
        msg = "대부분 구간에서 안정적으로 잘 부르고 있습니다."
    elif overall_score >= 60:
        level = "중급"
        msg = "전체적으로 무난하지만 특정 구간에서 아쉬운 부분이 있습니다."
    else:
        level = "초급"
        msg = "음정과 호흡을 조금 더 연습하면 훨씬 좋아질 수 있습니다."

    num_good = sum(1 for d in chunk_info if d.get("label") == "GOOD")
    num_soso = sum(1 for d in chunk_info if d.get("label") == "SOSO")
    num_bad = sum(1 for d in chunk_info if d.get("label") == "BAD")

    ax_summary.text(
        0.02,
        0.70,
        f"{overall_score:.0f}점",
        fontsize=40,
        fontweight="bold",
        ha="left",
        va="center",
    )
    ax_summary.text(
        0.02,
        0.45,
        f"레벨: {level}",
        fontsize=16,
        ha="left",
        va="center",
    )
    ax_summary.text(
        0.02,
        0.25,
        msg,
        fontsize=12,
        ha="left",
        va="center",
    )
    ax_summary.text(
        0.55,
        0.55,
        f"좋은 구간: {num_good}개\n보통 구간: {num_soso}개\n아쉬운 구간: {num_bad}개",
        fontsize=12,
        ha="left",
        va="center",
    )

    # 시간축 타임라인
    ax_timeline.set_title("노래 진행 구간별 평가")
    ax_timeline.set_xlabel("시간 (초)")
    ax_timeline.set_yticks([])

    if not chunk_info:
        ax_timeline.text(
            0.5,
            0.5,
            "분석된 구간이 없습니다.",
            transform=ax_timeline.transAxes,
            ha="center",
            va="center",
        )
    else:
        total_end = max(float(d["end_time"]) for d in chunk_info)
        ax_timeline.set_xlim(0, total_end)

        label_to_style = {
            "GOOD": ("#4caf50", "좋음"),
            "SOSO": ("#ffb300", "보통"),
            "BAD": ("#e53935", "아쉬움"),
            "NO_VOCAL": ("#eeeeee", "간주중"),
        }

        for d in chunk_info:
            start = float(d["start_time"])
            end = float(d["end_time"])
            label = d.get("label", "NO_VOCAL")
            color, label_ko = label_to_style.get(label, ("#bdbdbd", "기타"))

            ax_timeline.axvspan(start, end, color=color, alpha=0.6)
            ax_timeline.text(
                (start + end) / 2,
                0.5,
                label_ko,
                ha="center",
                va="center",
                fontsize=9,
                color="black",
                transform=ax_timeline.get_xaxis_transform(),
            )

        legend_handles: List[Patch] = []
        for key, (color, label_ko) in label_to_style.items():
            if any(d.get("label") == key for d in chunk_info):
                legend_handles.append(Patch(facecolor=color, label=label_ko))

        if legend_handles:
            ax_timeline.legend(
                handles=legend_handles,
                loc="upper center",
                bbox_to_anchor=(0.5, 1.25),
                ncol=len(legend_handles),
            )

    plt.tight_layout()
    plt.savefig(output_path, dpi=200, bbox_inches="tight")
    plt.close(fig)

def plot_analysis_dashboard(
    y: np.ndarray,
    sr: int,
    mel_db_full: np.ndarray,
    chunk_info: List[Dict[str, Any]],
    overall_score: float,
    output_path: str | Path,
    settings: Settings | None = None
) -> None:
    """
    Generate and save the analysis dashboard image.
    """
    settings = settings or load_settings()
    
    # Create figure
    fig, axes = plt.subplots(nrows=3, ncols=1, figsize=(15, 14), gridspec_kw={'height_ratios': [3, 1.2, 1.4]})
    plt.style.use('ggplot')

    # ─────────────────────────────
    # 1. Mel Spectrogram + Prediction Overlays
    ax0 = axes[0]
    ax0.text(0.5, 1.10, "Singing power and flow",
            transform=ax0.transAxes, fontsize=12, ha='center', va='bottom')
    
    librosa.display.specshow(mel_db_full, sr=sr, x_axis='time', y_axis='mel',
                             hop_length=settings.hop_length, ax=ax0, cmap='viridis')
    ax0.set(title=f'Mel Spectrogram with Prediction Overlays (Score: {overall_score})')
    ax0.set_ylim(bottom=0, top=settings.n_mels)
    ax0.set_ylabel('Mel Freq')

    for i, d in enumerate(chunk_info):
        start_time = d['start_time']
        end_time = d['end_time']
        label = d['label']  # Changed from 'prediction' to 'label' to match schema

        if label == 'GOOD':
            color = 'limegreen'
            alpha = 0.2
            text_color = 'black'
        elif label == 'SOSO':
            color = 'gold'
            alpha = 0.25
            text_color = 'black'
        elif label == 'BAD':
            color = 'salmon'
            alpha = 0.3
            text_color = 'white'
        else:  # NO_VOCAL
            color = 'lightgray'
            alpha = 0.4
            text_color = 'black'
            label = "Interlude"

        ax0.axvspan(start_time, end_time, color=color, alpha=alpha, lw=0)
        ax0.axvline(start_time, color=color, linestyle='--', linewidth=1)
        if i == len(chunk_info) - 1:
            ax0.axvline(end_time, color=color, linestyle='--', linewidth=1)

        ax0.text((start_time + end_time) / 2, ax0.get_ylim()[1] * 0.95, f'Chunk {d["chunk_id"]}',
                 ha='center', va='top', color=text_color,
                 bbox=dict(facecolor=color, alpha=0.7, edgecolor='none', boxstyle='round,pad=0.2'),
                 fontsize=8)

        ax0.text((start_time + end_time) / 2, ax0.get_ylim()[1] * 0.05, label,
                 ha='center', va='bottom', color=text_color,
                 bbox=dict(facecolor=color, alpha=0.7, edgecolor='none', boxstyle='round,pad=0.2'),
                 fontsize=9, fontweight='bold')

    # ─────────────────────────────
    # 2. Attention Score Visualization
    ax1 = axes[1]
    ax1.text(0.5, 1.10, "Important parts detected by model",
            transform=ax1.transAxes, fontsize=12, ha='center', va='bottom')

    vocal_chunks = [d for d in chunk_info if d['label'] != 'NO_VOCAL']
    
    # Handle attention scores safely (might be None or list)
    attention_scores = []
    for d in vocal_chunks:
        att = d.get('attention')
        if isinstance(att, list) and att:
            attention_scores.append(att[0])
        elif isinstance(att, (float, int)):
            attention_scores.append(att)
        else:
            attention_scores.append(0.0)

    mid_times = [(d['start_time'] + d['end_time']) / 2 for d in vocal_chunks]

    if mid_times and attention_scores:
        ax1.bar(mid_times, attention_scores, width=settings.chunk_duration * 0.8, color='skyblue', edgecolor='darkblue')
        if max(attention_scores) > 0:
            ax1.set_ylim(bottom=0, top=max(attention_scores) * 1.2)
        else:
            ax1.set_ylim(0, 1)
    else:
        ax1.text(0.5, 0.5, 'No vocal chunks to display Attention Score',
                 horizontalalignment='center', verticalalignment='center', transform=ax1.transAxes, fontsize=12)
        ax1.set_ylim(0, 1)

    ax1.set(title='Attention Activation Score per Vocal Chunk', ylabel='Score')
    ax1.set_xlim(ax0.get_xlim())
    ax1.set_xlabel('Time (s)')

    # ─────────────────────────────
    # 3. Statistics Comparison (Bar Chart)
    ax2 = axes[2]
    ax2.text(0.5, 1.10, "Volume, pitch, and tone balance",
            transform=ax2.transAxes, fontsize=12, ha='center', va='bottom')

    chunk_ids = [d['chunk_id'] for d in chunk_info]
    
    # Extract stats safely
    mel_means = []
    chroma_means = []
    rms_means = []
    
    for d in chunk_info:
        stats = d.get('stats') or {}
        mel_means.append(stats.get('mel_mean', 0.0))
        chroma_means.append(stats.get('chroma_mean', 0.0))
        rms_means.append(stats.get('rms_mean', 0.0))

    bar_width = 0.25
    r1 = np.arange(len(chunk_ids))
    r2 = [x + bar_width for x in r1]
    r3 = [x + bar_width * 2 for x in r1]

    ax2.bar(r1, mel_means, color='purple', width=bar_width, edgecolor='grey', label='Mel Mean (dB)')
    ax2.bar(r2, chroma_means, color='orange', width=bar_width, edgecolor='grey', label='Chroma Mean')
    ax2.bar(r3, rms_means, color='green', width=bar_width, edgecolor='grey', label='RMS Mean')

    ax2.set_xlabel('Chunk ID')
    ax2.set_ylabel('Value')
    ax2.set_title('Audio Feature Statistics per Chunk')
    ax2.set_xticks([r + bar_width for r in range(len(chunk_ids))])
    ax2.set_xticklabels(chunk_ids)
    ax2.legend()

    plt.tight_layout()
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    plt.close(fig)
