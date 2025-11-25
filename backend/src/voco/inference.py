from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

try:
    import tensorflow as tf  # type: ignore
    from tensorflow.keras.models import Model  # type: ignore
except ImportError:  # pragma: no cover - optional dependency guard
    tf = None  # type: ignore
    Model = None  # type: ignore

from .audio_preprocess import preprocess_audio_and_get_stats
from .config import DEFAULT_MODEL_PATH, Settings, load_settings
from .llm_client import DEFAULT_FALLBACK_MESSAGE, get_llm_feedback
from .schemas import AnalysisResult, ChunkSummary
from .scoring import grade_from_probability, karaoke_score
from .visualization import plot_user_friendly_dashboard


def _custom_objects() -> Dict[str, object]:
    if tf is None:
        raise ImportError("TensorFlow is required for custom object registration.")
    def match_time_axis_transform(input_tensor):
        batch_size = tf.shape(input_tensor)[0]
        h_dim = tf.shape(input_tensor)[1]
        w_dim = tf.shape(input_tensor)[2]
        c_dim = tf.shape(input_tensor)[3]
        x_permuted = tf.transpose(input_tensor, perm=(0, 2, 1, 3))
        return tf.reshape(x_permuted, (batch_size, w_dim, h_dim * c_dim))

    def get_match_time_axis_output_shape(input_shape):
        return (input_shape[0], input_shape[2], input_shape[1] * input_shape[3])

    return {
        "match_time_axis_transform": match_time_axis_transform,
        "get_match_time_axis_output_shape": get_match_time_axis_output_shape,
        "Lambda": tf.keras.layers.Lambda,
    }


def load_model(model_path: Optional[Path] = None) -> Any:
    """Load the trained model into memory with Colab-era custom objects."""
    if tf is None:
        raise ImportError("TensorFlow is required for inference; install tensorflow>=2.0.")
    path = Path(model_path or DEFAULT_MODEL_PATH)
    if not path.exists():
        raise FileNotFoundError(f"Model file not found: {path}")
    model = tf.keras.models.load_model(path, custom_objects=_custom_objects())
    model.trainable = False
    return model


def _find_attention_layer(model: Any) -> Optional[Model]:
    if Model is None:
        return None
    for layer in reversed(model.layers):
        if "multi_head_attention" in layer.name.lower():
            try:
                return Model(inputs=model.inputs, outputs=layer.output)
            except Exception:
                return None
    return None


def _decide_label(prob: float, rms_mean: float, chroma_std: float, settings: Settings) -> Tuple[str, bool]:
    """Return (label, is_vocal_present)."""
    if rms_mean < settings.rms_no_vocal_threshold:
        return "NO_VOCAL", False
    if chroma_std < settings.chroma_std_background_threshold:
        return "NO_VOCAL", False
    if prob >= settings.good_threshold:
        return "GOOD", True
    if prob >= settings.soso_threshold:
        return "SOSO", True
    return "BAD", True


def predict_with_attention_output(
    audio_path: str,
    model: Optional[Any] = None,
    settings: Optional[Settings] = None,
) -> AnalysisResult:
    """
    Run inference on a single audio file and return structured results.
    Removes plotting/Drive/Colab dependencies from the legacy code.
    """
    settings = settings or load_settings()
    if model is None:
        model = load_model(settings.model_path)

    pre = preprocess_audio_and_get_stats(audio_path, settings=settings)
    chunks = pre["chunks"]
    if not chunks:
        return AnalysisResult(
            grade="NO_VOCAL",
            score=0,
            prob=0.0,
            feedback=DEFAULT_FALLBACK_MESSAGE,
            chunk_summary=[],
        )

    attention_extractor = _find_attention_layer(model)
    chunk_summaries: List[ChunkSummary] = []
    vocal_probs: List[float] = []

    for chunk in chunks:
        mel, chroma, rms = chunk["inputs"]
        stats = chunk["stats"]
        inputs = [np.expand_dims(mel, 0), np.expand_dims(chroma, 0), np.expand_dims(rms, 0)]

        pred_value = float(np.squeeze(model.predict(inputs, verbose=0)))
        label, is_vocal = _decide_label(pred_value, stats["rms_mean"], stats["chroma_std"], settings)

        attention_score = None
        if is_vocal and attention_extractor is not None:
            try:
                attention_output = attention_extractor.predict(inputs, verbose=0)
                attention_score = float(np.mean(np.abs(attention_output)))
            except Exception:
                attention_score = None

        if is_vocal:
            vocal_probs.append(pred_value)

        chunk_summaries.append(
            ChunkSummary(
                chunk_id=chunk["chunk_id"],
                start_time=chunk["start_time"],
                end_time=chunk["end_time"],
                label=label,
                confidence=pred_value if is_vocal else 0.0,
                attention=[attention_score] if attention_score is not None else None,
                stats=stats,
            )
        )

    if vocal_probs:
        avg_prob = float(np.mean(vocal_probs))
        good_ratio = (
            sum(1 for c in chunk_summaries if c.label == "GOOD") /
            max(1, sum(1 for c in chunk_summaries if c.label != "NO_VOCAL"))
        )
        grade = grade_from_probability(avg_prob)
        score = karaoke_score(avg_prob, good_ratio)
    else:
        avg_prob = 0.0
        grade = "NO_VOCAL"
        score = 0

        # Generate user-friendly dashboard image
    import uuid

    static_dir = settings.base_dir / "static" / "dashboards"
    static_dir.mkdir(parents=True, exist_ok=True)

    dashboard_filename = f"user_dashboard_{uuid.uuid4()}.png"
    dashboard_path = static_dir / dashboard_filename

    # ChunkSummary -> dict 로 변환
    chunk_info_dicts = [
        {
            "chunk_id": c.chunk_id,
            "start_time": c.start_time,
            "end_time": c.end_time,
            "label": c.label,
            "attention": c.attention,
            "stats": c.stats,
        }
        for c in chunk_summaries
    ]

    try:
        plot_user_friendly_dashboard(
            chunk_info=chunk_info_dicts,
            overall_score=score,
            output_path=dashboard_path,
            settings=settings,
        )
        dashboard_url: Optional[str] = f"/static/dashboards/{dashboard_filename}"
    except Exception as e:
        print(f"Visualization Error: {e}")
        dashboard_url = None


    # Create result object with placeholder feedback
    result = AnalysisResult(
        grade=grade,
        score=score,
        prob=avg_prob,
        feedback="",
        dashboard_url=dashboard_url,
        chunk_summary=chunk_summaries,
    )

    # Generate feedback using the result object
    # We pass the filename part of the path for the prompt
    filename = Path(audio_path).name
    feedback = get_llm_feedback(result, filename)
    
    # Update feedback
    result.feedback = feedback

    return result
