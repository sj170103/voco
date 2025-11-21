from voco import audio_preprocess


def test_audio_preprocess_placeholder():
    assert hasattr(audio_preprocess, "preprocess_audio_and_get_stats")
