from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import torch

try:
    import tensorflow as tf  # type: ignore
    from tensorflow.keras.models import Model  # type: ignore
except ImportError as e:  # pragma: no cover - optional dependency guard
    print(f"TensorFlow import failed: {e}")
    tf = None  # type: ignore
    Model = None  # type: ignore
except Exception as e:
    print(f"TensorFlow import failed with unexpected error: {e}")
    tf = None
    Model = None

from .audio_preprocess import preprocess_audio_and_get_stats
from .config import DEFAULT_MODEL_PATH, Settings, load_settings
from .llm_client import DEFAULT_FALLBACK_MESSAGE, get_feedback_and_tags
from .schemas import AnalysisResult, ChunkSummary
from .scoring import grade_from_probability, karaoke_score
from .visualization import plot_user_friendly_dashboard
from .routines import build_practice_routine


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


def _decide_label(pred_value: float, stats: Dict[str, float], settings: Settings) -> Tuple[str, bool, Optional[str]]:
    """Return (label, is_vocal_present, reason)."""
    rms_mean = stats.get("rms_mean", 0.0)
    chroma_std = stats.get("chroma_std", 0.0)
    zcr_mean = stats.get("zcr_mean", 1.0) # Default high to avoid false negative if missing
    # If it's too noisy (high flatness) and low confidence, it's likely noise.
    # if flatness_mean > settings.flatness_threshold and pred_value < 0.3: # Relaxed from 0.4
    #      return "NO_VOCAL", False, "HIGH_FLATNESS"

    if pred_value >= settings.good_threshold:
        return "GOOD", True, None
    if pred_value >= settings.soso_threshold:
        return "SOSO", True, None
    return "BAD", True, None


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

    # Prepare batch inputs
    mel_batch = []
    chroma_batch = []
    rms_batch = []
    chunk_stats = []
    
    # --- VAD Integration ---
    try:
        # Load Silero VAD
        # We use a global cache or load it here. For simplicity and to avoid reloading every time if possible,
        # but since this function is called once per file, loading here is okay for now.
        # Ideally, we should cache it.
        vad_model, utils = torch.hub.load(repo_or_dir='snakers4/silero-vad',
                                          model='silero_vad',
                                          force_reload=False,
                                          onnx=False) # Use PyTorch version
        (get_speech_timestamps, _, read_audio, _, _) = utils
        
        # Prepare audio for VAD (requires 16k sample rate)
        y = pre["y"]
        sr = pre["sr"]
        
        # Convert to tensor
        wav = torch.from_numpy(y).float()
        
        # Resample if needed
        if sr != 16000:
            import torchaudio.transforms as T
            resampler = T.Resample(sr, 16000)
            wav_16k = resampler(wav)
        else:
            wav_16k = wav

        # Get speech timestamps
        # min_speech_duration_ms: minimum duration of speech chunk to be considered speech (Lowered to 250ms for sensitivity)
        # min_silence_duration_ms: minimum duration of silence to separate speech chunks (Increased to 500ms to group speech better)
        speech_timestamps = get_speech_timestamps(wav_16k, vad_model, sampling_rate=16000, min_speech_duration_ms=250, min_silence_duration_ms=500)
        
        # Helper to check overlap
        def is_speech(start_sec, end_sec):
            # start_sec, end_sec are in seconds
            # speech_timestamps is list of dicts {'start': sample_idx, 'end': sample_idx} in 16k
            start_sample = int(start_sec * 16000)
            end_sample = int(end_sec * 16000)
            
            # Check overlap
            chunk_start = int(start_sec * 16000)
            chunk_end = int(end_sec * 16000)
            chunk_dur = chunk_end - chunk_start
            
            total_overlap = 0
            for ts in speech_timestamps:
                ts_start = ts['start']
                ts_end = ts['end']
                
                overlap_start = max(chunk_start, ts_start)
                overlap_end = min(chunk_end, ts_end)
                
                if overlap_start < overlap_end:
                    total_overlap += (overlap_end - overlap_start)
            
            # If overlap is more than 30% of the chunk (relaxed from 70%), consider it speech
            if chunk_dur > 0:
                return (total_overlap / chunk_dur) > 0.3
            return False
            
    except Exception as e:
        print(f"VAD Error: {e}")
        # Fallback to always True (let other checks decide) or False?
        # Let's define a dummy is_speech that returns True so we fallback to threshold logic
        def is_speech(s, e): return True

    for chunk in chunks:
        mel, chroma, rms = chunk["inputs"]
        mel_batch.append(mel)
        chroma_batch.append(chroma)
        rms_batch.append(rms)
        
        # Update stats with VAD result
        # We calculate it here and store it in stats so _decide_label can use it
        is_speech_chunk = is_speech(chunk["start_time"], chunk["end_time"])
        chunk["stats"]["is_speech_vad"] = 1.0 if is_speech_chunk else 0.0
        
        chunk_stats.append(chunk["stats"])

    # Convert to numpy arrays for batch processing
    # Inputs shape: (batch_size, height, width, channels)
    # We need to stack them: [batch_mel, batch_chroma, batch_rms]
    X_mel = np.array(mel_batch)
    X_chroma = np.array(chroma_batch)
    X_rms = np.array(rms_batch)
    
    # Batch prediction
    # model.predict expects a list of inputs if the model has multiple inputs
    # Batch size 32 is a safe default
    batch_size = 32
    predictions = model.predict([X_mel, X_chroma, X_rms], batch_size=batch_size, verbose=0)
    
    # Handle output shape: model.predict might return (N, 1) or (N,)
    predictions = np.squeeze(predictions)
    if predictions.ndim == 0:
        predictions = np.array([predictions])

    # Attention extraction (if applicable)
    attention_scores = [None] * len(chunks)
    if attention_extractor is not None:
        try:
            # We only need attention for chunks that are likely vocal, but for batching simplicity
            # we can run it on all and filter later, OR mask it. 
            # Running on all is faster than selective batching usually, unless vocal ratio is very low.
            # Let's run on all for simplicity and speed of implementation.
            att_outputs = attention_extractor.predict([X_mel, X_chroma, X_rms], batch_size=batch_size, verbose=0)
            # att_outputs shape: (batch_size, time_steps, units) or similar
            # We want mean absolute attention per sample
            # axis=(1, 2) if 3D, axis=1 if 2D. 
            # Let's check the shape safely.
            if att_outputs.ndim == 3:
                # (batch, time, units) -> mean over time and units
                att_means = np.mean(np.abs(att_outputs), axis=(1, 2))
            elif att_outputs.ndim == 2:
                att_means = np.mean(np.abs(att_outputs), axis=1)
            else:
                att_means = np.mean(np.abs(att_outputs))
                
            attention_scores = [float(x) for x in att_means]
        except Exception as e:
            print(f"Batch attention extraction failed: {e}")
            # Fallback to None
            pass

    # --- Comparative Analysis Helpers ---
    mr_beat_times = np.array(pre.get("mr_beat_times", []))

    def calculate_pitch_accuracy(f0: float, chroma_vector: List[float]) -> Optional[float]:
        if f0 <= 0 or not chroma_vector:
            return None
        # Convert Hz to Chroma Index (0=C, 1=C#, ..., 11=B)
        # A4 = 440Hz = MIDI 69. C4 = MIDI 60.
        # midi = 12 * log2(f0/440) + 69
        try:
            midi_note = 12 * np.log2(f0 / 440.0) + 69
            chroma_idx = int(round(midi_note)) % 12
            # Get the strength of this note in the MR chroma vector
            # Normalize vector max to 1.0 if not already
            max_val = max(chroma_vector)
            if max_val > 0:
                normalized_vector = [x / max_val for x in chroma_vector]
                return float(normalized_vector[chroma_idx])
            return 0.0
        except Exception:
            return None

    def calculate_rhythm_accuracy(chunk_start: float, onset_times: List[float], beat_times: np.ndarray) -> Optional[float]:
        if not onset_times or beat_times.size == 0:
            return None
        
        total_score = 0.0
        count = 0
        
        for rel_onset in onset_times:
            abs_onset = chunk_start + rel_onset
            # Find closest beat
            # We can use searchsorted or just abs diff
            # Since beat_times is sorted, searchsorted is fast
            idx = np.searchsorted(beat_times, abs_onset)
            
            dist = float('inf')
            if idx < len(beat_times):
                dist = min(dist, abs(beat_times[idx] - abs_onset))
            if idx > 0:
                dist = min(dist, abs(beat_times[idx-1] - abs_onset))
            
            # Score: 1.0 if dist=0, 0.0 if dist >= 0.2s (200ms tolerance)
            # Linear decay? or Gaussian? Let's use simple linear for interpretability.
            # tolerance = 0.15s (150ms is standard for "tight" rhythm)
            tolerance = 0.15
            if dist <= tolerance:
                score = 1.0 - (dist / tolerance)
            else:
                score = 0.0
            
            total_score += score
            count += 1
            
        return total_score / count if count > 0 else 0.0

    # Process results
    for i, chunk in enumerate(chunks):
        pred_value = float(predictions[i])
        stats = chunk_stats[i]
        
        label, is_vocal, reason = _decide_label(pred_value, stats, settings)
        
        att_score = attention_scores[i] if is_vocal else None

        if is_vocal:
            vocal_probs.append(pred_value)
            
        # Comparative Analysis
        pitch_acc = None
        rhythm_acc = None
        
        if is_vocal:
            # Pitch Accuracy
            f0 = stats.get("f0_mean", 0.0)
            mr_chroma = stats.get("mr_chroma_vector", [])
            pitch_acc = calculate_pitch_accuracy(f0, mr_chroma)
            
            # Rhythm Accuracy
            onsets = stats.get("onset_times", [])
            rhythm_acc = calculate_rhythm_accuracy(chunk["start_time"], onsets, mr_beat_times)

        chunk_summaries.append(
            ChunkSummary(
                chunk_id=chunk["chunk_id"],
                start_time=chunk["start_time"],
                end_time=chunk["end_time"],
                label=label,
                confidence=pred_value if is_vocal else 0.0,
                attention=[att_score] if att_score is not None else None,
                stats=stats,
                no_vocal_reason=reason,
                pitch_accuracy=pitch_acc,
                rhythm_accuracy=rhythm_acc
            )
        )

    # --- Log NO_VOCAL reasons for debugging ---
    no_vocal_details = {}
    for c in chunk_summaries:
        if c.label == "NO_VOCAL" and c.no_vocal_reason:
            if c.no_vocal_reason not in no_vocal_details:
                no_vocal_details[c.no_vocal_reason] = []
            no_vocal_details[c.no_vocal_reason].append(f"#{c.chunk_id}({c.start_time:.1f}s)")
    
    if no_vocal_details:
        print("\n[NO_VOCAL Analysis Report]")
        for reason, details in no_vocal_details.items():
            count = len(details)
            details_str = ", ".join(details[:10]) # Show max 10 to avoid clutter
            if count > 10:
                details_str += f", ... (+{count-10} more)"
            print(f"  - {reason}: {count} chunks -> {details_str}")
    else:
        print("\n[NO_VOCAL Analysis Report] No chunks were classified as NO_VOCAL.")
    # ------------------------------------------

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

    # Smoothing Helper
    def smooth_data(data: list, window_size: int = 3) -> list:
        if not data: return []
        smoothed = []
        for i in range(len(data)):
            start = max(0, i - window_size // 2)
            end = min(len(data), i + window_size // 2 + 1)
            window = data[start:end]
            smoothed.append(sum(window) / len(window))
        return smoothed

    # Apply smoothing to raw values before stats calculation if possible
    # However, we need to smooth per chunk sequence.
    # Let's extract raw sequences, smooth them, and put them back.
    
    # Extract sequences (preserving order)
    f0_seq = [c.stats.get("f0_mean", 0.0) for c in chunk_summaries]
    rms_seq = [c.stats.get("rms_mean", 0.0) for c in chunk_summaries]
    onset_seq = [c.stats.get("onset_count", 0.0) for c in chunk_summaries]
    
    # Smooth sequences
    f0_smooth = smooth_data(f0_seq)
    rms_smooth = smooth_data(rms_seq)
    onset_smooth = smooth_data(onset_seq)
    
    # Re-calculate global stats based on smoothed data (filtering out zeros for pitch)
    valid_f0 = [x for x in f0_smooth if x > 0]
    
    f0_mean_global = np.mean(valid_f0) if valid_f0 else 0.0
    f0_std_global = np.std(valid_f0) if valid_f0 else 0.0
    
    rms_mean_global = np.mean(rms_smooth) if rms_smooth else 0.0
    rms_std_global = np.std(rms_smooth) if rms_smooth else 0.0
    
    onset_mean_global = np.mean(onset_smooth) if onset_smooth else 0.0
    onset_std_global = np.std(onset_smooth) if onset_smooth else 0.0

    def categorize_level(v: float, mean: float, std: float) -> str:
        if v <= mean - 1.5 * std: return "VERY_LOW"
        if v <= mean - 0.5 * std: return "LOW"
        if v <= mean + 0.5 * std: return "MID"
        if v <= mean + 1.5 * std: return "HIGH"
        return "VERY_HIGH"

    for i, c in enumerate(chunk_summaries):
        # Use smoothed values for categorization
        c.pitch_level = categorize_level(f0_smooth[i], f0_mean_global, f0_std_global)
        c.volume_level = categorize_level(rms_smooth[i], rms_mean_global, rms_std_global)
            # We want mean absolute attention per sample
            # axis=(1, 2) if 3D, axis=1 if 2D. 
            # Let's check the shape safely.
            if att_outputs.ndim == 3:
                # (batch, time, units) -> mean over time and units
                att_means = np.mean(np.abs(att_outputs), axis=(1, 2))
            elif att_outputs.ndim == 2:
                att_means = np.mean(np.abs(att_outputs), axis=1)
            else:
                att_means = np.mean(np.abs(att_outputs))
                
            attention_scores = [float(x) for x in att_means]
        except Exception as e:
            print(f"Batch attention extraction failed: {e}")
            # Fallback to None
            pass

    # --- Comparative Analysis Helpers ---
    mr_beat_times = np.array(pre.get("mr_beat_times", []))

    def calculate_pitch_accuracy(f0: float, chroma_vector: List[float]) -> Optional[float]:
        if f0 <= 0 or not chroma_vector:
            return None
        # Convert Hz to Chroma Index (0=C, 1=C#, ..., 11=B)
        # A4 = 440Hz = MIDI 69. C4 = MIDI 60.
        # midi = 12 * log2(f0/440) + 69
        try:
            midi_note = 12 * np.log2(f0 / 440.0) + 69
            chroma_idx = int(round(midi_note)) % 12
            # Get the strength of this note in the MR chroma vector
            # Normalize vector max to 1.0 if not already
            max_val = max(chroma_vector)
            if max_val > 0:
                normalized_vector = [x / max_val for x in chroma_vector]
                return float(normalized_vector[chroma_idx])
            return 0.0
        except Exception:
            return None

    def calculate_rhythm_accuracy(chunk_start: float, onset_times: List[float], beat_times: np.ndarray) -> Optional[float]:
        if not onset_times or beat_times.size == 0:
            return None
        
        total_score = 0.0
        count = 0
        
        for rel_onset in onset_times:
            abs_onset = chunk_start + rel_onset
            # Find closest beat
            # We can use searchsorted or just abs diff
            # Since beat_times is sorted, searchsorted is fast
            idx = np.searchsorted(beat_times, abs_onset)
            
            dist = float('inf')
            if idx < len(beat_times):
                dist = min(dist, abs(beat_times[idx] - abs_onset))
            if idx > 0:
                dist = min(dist, abs(beat_times[idx-1] - abs_onset))
            
            # Score: 1.0 if dist=0, 0.0 if dist >= 0.2s (200ms tolerance)
            # Linear decay? or Gaussian? Let's use simple linear for interpretability.
            # tolerance = 0.15s (150ms is standard for "tight" rhythm)
            tolerance = 0.15
            if dist <= tolerance:
                score = 1.0 - (dist / tolerance)
            else:
                score = 0.0
            
            total_score += score
            count += 1
            
        return total_score / count if count > 0 else 0.0

    # Process results
    for i, chunk in enumerate(chunks):
        pred_value = float(predictions[i])
        stats = chunk_stats[i]
        
        label, is_vocal, reason = _decide_label(pred_value, stats, settings)
        
        att_score = attention_scores[i] if is_vocal else None

        if is_vocal:
            vocal_probs.append(pred_value)
            
        # Comparative Analysis
        pitch_acc = None
        rhythm_acc = None
        
        if is_vocal:
            # Pitch Accuracy
            f0 = stats.get("f0_mean", 0.0)
            mr_chroma = stats.get("mr_chroma_vector", [])
            pitch_acc = calculate_pitch_accuracy(f0, mr_chroma)
            
            # Rhythm Accuracy
            onsets = stats.get("onset_times", [])
            rhythm_acc = calculate_rhythm_accuracy(chunk["start_time"], onsets, mr_beat_times)

        chunk_summaries.append(
            ChunkSummary(
                chunk_id=chunk["chunk_id"],
                start_time=chunk["start_time"],
                end_time=chunk["end_time"],
                label=label,
                confidence=pred_value if is_vocal else 0.0,
                attention=[att_score] if att_score is not None else None,
                stats=stats,
                no_vocal_reason=reason,
                pitch_accuracy=pitch_acc,
                rhythm_accuracy=rhythm_acc
            )
        )

    # --- Log NO_VOCAL reasons for debugging ---
    no_vocal_details = {}
    for c in chunk_summaries:
        if c.label == "NO_VOCAL" and c.no_vocal_reason:
            if c.no_vocal_reason not in no_vocal_details:
                no_vocal_details[c.no_vocal_reason] = []
            no_vocal_details[c.no_vocal_reason].append(f"#{c.chunk_id}({c.start_time:.1f}s)")
    
    if no_vocal_details:
        print("\n[NO_VOCAL Analysis Report]")
        for reason, details in no_vocal_details.items():
            count = len(details)
            details_str = ", ".join(details[:10]) # Show max 10 to avoid clutter
            if count > 10:
                details_str += f", ... (+{count-10} more)"
            print(f"  - {reason}: {count} chunks -> {details_str}")
    else:
        print("\n[NO_VOCAL Analysis Report] No chunks were classified as NO_VOCAL.")
    # ------------------------------------------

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

    # Smoothing Helper
    def smooth_data(data: list, window_size: int = 3) -> list:
        if not data: return []
        smoothed = []
        for i in range(len(data)):
            start = max(0, i - window_size // 2)
            end = min(len(data), i + window_size // 2 + 1)
            window = data[start:end]
            smoothed.append(sum(window) / len(window))
        return smoothed

    # Apply smoothing to raw values before stats calculation if possible
    # However, we need to smooth per chunk sequence.
    # Let's extract raw sequences, smooth them, and put them back.
    
    # Extract sequences (preserving order)
    f0_seq = [c.stats.get("f0_mean", 0.0) for c in chunk_summaries]
    rms_seq = [c.stats.get("rms_mean", 0.0) for c in chunk_summaries]
    onset_seq = [c.stats.get("onset_count", 0.0) for c in chunk_summaries]
    
    # Smooth sequences
    f0_smooth = smooth_data(f0_seq)
    rms_smooth = smooth_data(rms_seq)
    onset_smooth = smooth_data(onset_seq)
    
    # Re-calculate global stats based on smoothed data (filtering out zeros for pitch)
    valid_f0 = [x for x in f0_smooth if x > 0]
    
    f0_mean_global = np.mean(valid_f0) if valid_f0 else 0.0
    f0_std_global = np.std(valid_f0) if valid_f0 else 0.0
    
    rms_mean_global = np.mean(rms_smooth) if rms_smooth else 0.0
    rms_std_global = np.std(rms_smooth) if rms_smooth else 0.0
    
    onset_mean_global = np.mean(onset_smooth) if onset_smooth else 0.0
    onset_std_global = np.std(onset_smooth) if onset_smooth else 0.0

    def categorize_level(v: float, mean: float, std: float) -> str:
        if v <= mean - 1.5 * std: return "VERY_LOW"
        if v <= mean - 0.5 * std: return "LOW"
        if v <= mean + 0.5 * std: return "MID"
        if v <= mean + 1.5 * std: return "HIGH"
        return "VERY_HIGH"

    for i, c in enumerate(chunk_summaries):
        # Use smoothed values for categorization
        c.pitch_level = categorize_level(f0_smooth[i], f0_mean_global, f0_std_global)
        c.volume_level = categorize_level(rms_smooth[i], rms_mean_global, rms_std_global)
        c.tempo_level = categorize_level(onset_smooth[i], onset_mean_global, onset_std_global)

    # Visualization generation disabled for client-side rendering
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

    # Generate feedback and tags using the result object
    # We pass the filename part of the path for the prompt
    filename = Path(audio_path).name
    
    # Filter out NO_VOCAL chunks for feedback generation to avoid confusion
    vocal_chunks = [c for c in chunk_summaries if c.label != "NO_VOCAL"]
    feedback_result = AnalysisResult(
        grade=result.grade,
        score=result.score,
        prob=result.prob,
        feedback="",
        dashboard_url=result.dashboard_url,
        chunk_summary=vocal_chunks,
    )
    
    feedback, tags = get_feedback_and_tags(feedback_result, filename)
    
    # Generate practice routine based on tags
    practice_routine = build_practice_routine(tags)

    # Update result
    result.feedback = feedback
    result.tags = tags
    result.practice_routine = practice_routine

    return result