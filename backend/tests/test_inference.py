from voco import inference


def test_inference_placeholder():
    assert hasattr(inference, "predict_with_attention_output")
