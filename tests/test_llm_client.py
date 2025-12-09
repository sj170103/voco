import sys
import os
import unittest
from unittest.mock import MagicMock, patch

# Add backend/src to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend/src')))

from voco.llm_client import get_feedback_and_tags
from voco.schemas import AnalysisResult, ChunkSummary

class TestLLMClient(unittest.TestCase):
    def setUp(self):
        self.mock_result = AnalysisResult(
            grade="GOOD",
            score=95,
            prob=0.9,
            feedback="",
            chunk_summary=[
                ChunkSummary(
                    chunk_id=1,
                    start_time=0,
                    end_time=10,
                    label="GOOD",
                    confidence=0.9,
                    attention=[0.5],
                    stats={"rms_mean": 0.1}
                )
            ]
        )

    @patch('voco.llm_client.genai')
    @patch('voco.llm_client.load_settings')
    def test_valid_json_response(self, mock_load_settings, mock_genai):
        # Setup mocks
        mock_settings = MagicMock()
        mock_settings.gemini_api_key = "fake_key"
        mock_load_settings.return_value = mock_settings

        mock_model = MagicMock()
        mock_response = MagicMock()
        mock_response.text = '{"feedback": "Great job!", "tags": ["Pitch", "Rhythm"]}'
        mock_model.generate_content.return_value = mock_response
        mock_genai.GenerativeModel.return_value = mock_model

        # Execute
        feedback, tags = get_feedback_and_tags(self.mock_result)

        # Verify
        self.assertEqual(feedback, "Great job!")
        self.assertEqual(tags, ["Pitch", "Rhythm"])

    @patch('voco.llm_client.genai')
    @patch('voco.llm_client.load_settings')
    def test_markdown_json_response(self, mock_load_settings, mock_genai):
        # Setup mocks
        mock_settings = MagicMock()
        mock_settings.gemini_api_key = "fake_key"
        mock_load_settings.return_value = mock_settings

        mock_model = MagicMock()
        mock_response = MagicMock()
        # LLM often returns markdown code blocks
        mock_response.text = '```json\n{"feedback": "Good!", "tags": ["Breath"]}\n```'
        mock_model.generate_content.return_value = mock_response
        mock_genai.GenerativeModel.return_value = mock_model

        # Execute
        feedback, tags = get_feedback_and_tags(self.mock_result)

        # Verify
        self.assertEqual(feedback, "Good!")
        self.assertEqual(tags, ["Breath"])

    @patch('voco.llm_client.genai')
    @patch('voco.llm_client.load_settings')
    def test_malformed_json_response(self, mock_load_settings, mock_genai):
        # Setup mocks
        mock_settings = MagicMock()
        mock_settings.gemini_api_key = "fake_key"
        mock_load_settings.return_value = mock_settings

        mock_model = MagicMock()
        mock_response = MagicMock()
        mock_response.text = 'Not a JSON string'
        mock_model.generate_content.return_value = mock_response
        mock_genai.GenerativeModel.return_value = mock_model

        # Execute
        feedback, tags = get_feedback_and_tags(self.mock_result)

        # Verify fallback
        self.assertTrue("오류가 발생했습니다" in feedback or "Error" in feedback)
        self.assertEqual(tags, [])

    @patch('voco.llm_client.load_settings')
    def test_no_api_key(self, mock_load_settings):
        # Setup mocks
        mock_settings = MagicMock()
        mock_settings.gemini_api_key = None
        mock_load_settings.return_value = mock_settings

        # Execute
        feedback, tags = get_feedback_and_tags(self.mock_result)

        # Verify
        self.assertIn("not configured", feedback)
        self.assertEqual(tags, [])

if __name__ == '__main__':
    unittest.main()
