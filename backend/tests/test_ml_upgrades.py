"""
Unit tests for project-wide ML & AI model upgrades:
- Centralized Gemini 3.x config routing & shared client
- faster-whisper CTranslate2 INT8 transcription (distil-small.en default)
- Batched sentiment analysis + neutral confidence deadband
- Batched candidate-skill embedding in MatchingService
- Symbol-safe job skill extraction & canonical taxonomy alignment
"""

import os
import tempfile
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import MagicMock, patch

import torch

from app.config import settings
from app.services import chatbot, resume_parser
from app.services.job_parser import JobParserService
from app.services.matching import MatchingService
from app.services.sentiment import SentimentAnalysisService
from app.services.transcription import TranscriptionService


class MLModelUpgradesTests(IsolatedAsyncioTestCase):
    def test_centralized_gemini_3x_config_no_retired_2_0_models(self):
        reasoning = settings.GEMINI_REASONING_MODELS
        fast = settings.GEMINI_FAST_MODELS
        self.assertTrue(len(reasoning) >= 3)
        self.assertTrue(len(fast) >= 3)
        for m in reasoning + fast:
            self.assertFalse(m.startswith("gemini-2.0"), f"Retired model found: {m}")
        self.assertEqual(chatbot.GEMINI_MODELS, reasoning)
        self.assertEqual(resume_parser.GEMINI_PARSER_MODELS, fast)

    async def test_faster_whisper_int8_initialization_and_transcription(self):
        svc = TranscriptionService()
        self.assertEqual(svc._model_name, settings.WHISPER_MODEL)

        fake_model = MagicMock()
        fake_model.transcribe.return_value = (
            [
                SimpleNamespace(text=" We built distributed "),
                SimpleNamespace(text=" fault tolerant services. "),
            ],
            SimpleNamespace(language="en", duration=4.2),
        )

        with patch("faster_whisper.WhisperModel", return_value=fake_model) as mock_cls:
            with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
                text = await svc.transcribe(tmp.name)

        mock_cls.assert_called_once_with(
            svc._model_name,
            device="cpu",
            compute_type="int8",
        )
        fake_model.transcribe.assert_called_once_with(
            tmp.name,
            language="en",
            vad_filter=True,
            beam_size=1,
        )
        self.assertEqual(text, "We built distributed fault tolerant services.")

    async def test_sentiment_batched_inference_and_neutral_band(self):
        svc = SentimentAnalysisService()
        svc._initialized = True
        calls = []

        def fake_pipeline(texts, batch_size=16, truncation=True):
            calls.append((texts, batch_size, truncation))
            return [
                {"label": "POSITIVE", "score": 0.96},
                {"label": "POSITIVE", "score": 0.58},  # Low confidence -> neutral
                {"label": "NEGATIVE", "score": 0.91},
                {"label": "NEUTRAL", "score": 0.95},
            ]

        svc.sentiment_analyzer = fake_pipeline
        sentences = [
            "I successfully delivered high throughput microservices ahead of schedule.",
            "The service uses PostgreSQL with read replicas.",
            "We suffered severe outages and failed to recover cleanly.",
            "Latency averaged twelve milliseconds.",
        ]

        score, overall, pos_phrases, neg_phrases = await svc._analyze_sentiment(sentences)
        self.assertEqual(len(calls), 1, "Expected a single batched pipeline call")
        self.assertEqual(calls[0][1], 16)
        self.assertTrue(calls[0][2])
        # 1 pos (100), 2 neutral (2 * 50), 1 neg (0) -> 200 / 4 = 50.0
        self.assertEqual(score, 50.0)
        self.assertEqual(overall, "neutral")
        self.assertEqual(len(pos_phrases), 1)
        self.assertEqual(len(neg_phrases), 1)

    async def test_matching_encodes_candidate_skills_once_per_call(self):
        matcher = MatchingService()
        matcher._initialized = True
        encoded_inputs = []

        class FakeModel:
            def encode(self, texts, convert_to_tensor=True, normalize_embeddings=True):
                encoded_inputs.append(texts)
                if isinstance(texts, list):
                    return torch.tensor([[1.0, 0.0], [0.0, 1.0]])
                if "Kubernetes" in texts or "Docker" in texts:
                    return torch.tensor([1.0, 0.0])
                return torch.tensor([0.5, 0.5])

        matcher.model = FakeModel()
        matches, _score = await matcher._calculate_skill_match(
            candidate_skills=["Container Orchestration", "Cloud Networking"],
            required_skills=["Kubernetes", "Docker", "Terraform"],
        )

        # Candidate skill batch should be encoded once despite 3 unmatched required skills
        cand_batch_calls = [item for item in encoded_inputs if isinstance(item, list)]
        self.assertEqual(len(cand_batch_calls), 1)
        self.assertEqual(len(matches), 3)
        self.assertTrue(matches[0].is_matched)
        self.assertTrue(matches[1].is_matched)

    async def test_job_parser_symbol_skills_and_canonical_aliases(self):
        parser = JobParserService()
        parser._initialized = True
        parser.nlp = None

        text = "Looking for engineers strong in C++, C#, .NET, k8s, and postgres databases."
        fast_skills = parser.extract_skills_fast(text)
        full_skills = await parser.extract_skills(text)

        for skill in ("C++", "C#", ".NET", "Kubernetes", "PostgreSQL"):
            self.assertIn(skill, fast_skills, f"Missing {skill} in extract_skills_fast: {fast_skills}")
            self.assertIn(skill, full_skills, f"Missing {skill} in extract_skills: {full_skills}")
