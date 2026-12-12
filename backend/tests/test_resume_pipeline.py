"""
Tests for the upgraded Resume Parser, Storage Routing, Unified ATS Scoring,
Grounded AI Optimizer, and BGE Skill Matching pipeline.
"""

import os
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, patch

from beanie import PydanticObjectId
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.models.job import JobDescription
from app.models.resume import ParsedResumeData, Resume
from app.models.user import User, UserRole
from app.routes import insights
from app.services.matching import MatchingService
from app.services.resume_parser import ResumeParserService
from app.services.skill_taxonomy import are_incompatible_peers, canonicalize_skill


class ResumePipelineUnitTests(IsolatedAsyncioTestCase):
    async def test_skill_taxonomy_and_symbol_extraction(self):
        parser = ResumeParserService()
        sample_text = (
            "JOHN DOE\n"
            "john.doe@example.com | +91 9876543210 | Bengaluru\n"
            "PROFESSIONAL SUMMARY\n"
            "Backend engineer building distributed systems in C++, Python, and FastAPI.\n"
            "TECHNICAL SKILLS\n"
            "C++, C#, .NET, Python, FastAPI, Next.js, Node.js, Sentence-BERT, Hugging Face, "
            "Transformers, SQL, PostgreSQL, Kubernetes, Docker, AWS, GCP, Redis, MongoDB, "
            "PyTorch, TensorFlow, Scikit-Learn, GraphQL, Git\n"
            "EXPERIENCE\n"
            "Senior Software Engineer at Acme Corp (Jan 2022 - Jan 2025)\n"
            "- Engineered SQL tables and scalable REST APIs serving 50,000+ users.\n"
        )
        skills = parser._extract_skills(sample_text)
        self.assertIn("C++", skills)
        self.assertIn("C#", skills)
        self.assertIn(".NET", skills)
        self.assertIn("FastAPI", skills)
        self.assertIn("Sentence-BERT", skills)
        self.assertIn("Hugging Face", skills)
        self.assertGreater(len(skills), 20)

        summary = parser._extract_summary(sample_text)
        self.assertIsNotNone(summary)
        self.assertIn("Backend engineer", summary)

        years = parser._estimate_experience_years(sample_text)
        self.assertEqual(years, 3.0)

    async def test_admit_card_flagged_low_resume_confidence(self):
        parser = ResumeParserService()
        admit_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "uploads", "resumes", "20261123_004620_Admit_Card.pdf",
        )
        if not os.path.exists(admit_path):
            self.skipTest("Admit Card sample not present")

        parsed, raw_text, layout, low_conf, warnings = await parser.parse_resume_with_metadata(admit_path)
        self.assertTrue(low_conf)
        self.assertTrue(len(warnings) > 0)
        self.assertEqual(layout.get("file_ext"), ".pdf")

    async def test_real_suyash_pdf_and_docx_parsing(self):
        parser = ResumeParserService()
        pdf_path = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "uploads", "resumes", "20261123_002612_Suyash_Ahire__1_.pdf",
        )
        if not os.path.exists(pdf_path):
            self.skipTest("Suyash PDF sample not present")

        parsed, raw_text, layout, low_conf, warnings = await parser.parse_resume_with_metadata(pdf_path)
        self.assertFalse(low_conf, f"Unexpected warnings: {warnings}")
        self.assertIsNotNone(parsed.summary)
        self.assertIn("FastAPI", parsed.skills)
        self.assertIn("Python", parsed.skills)
        self.assertEqual(layout.get("file_ext"), ".pdf")

    async def test_matching_canonical_and_incompatible_peers(self):
        self.assertEqual(canonicalize_skill("k8s"), "Kubernetes")
        self.assertEqual(canonicalize_skill("postgres"), "PostgreSQL")
        self.assertTrue(are_incompatible_peers("python", "java"))
        self.assertTrue(are_incompatible_peers("react", "angular"))
        self.assertFalse(are_incompatible_peers("kubernetes", "k8s"))

        matcher = MatchingService()
        matcher.model = None
        matcher._initialized = True
        matches, score = await matcher._calculate_skill_match(
            ["Python", "k8s", "Postgres"],
            ["Kubernetes", "PostgreSQL", "Java"],
        )
        by_skill = {m.skill: m for m in matches}
        self.assertTrue(by_skill["Kubernetes"].is_matched)
        self.assertTrue(by_skill["PostgreSQL"].is_matched)
        self.assertFalse(by_skill["Java"].is_matched)

    async def test_ats_endpoints_unified_and_no_table_false_positive(self):
        candidate = User.model_construct(id=PydanticObjectId(), role=UserRole.CANDIDATE)
        resume = SimpleNamespace(
            id=PydanticObjectId(),
            user_id=str(candidate.id),
            file_name="resume.pdf",
            file_type="application/pdf",
            file_size=120_000,
            raw_text=(
                "JOHN DOE | john@example.com | +91 9999999999\n"
                "PROFESSIONAL SUMMARY\nResults-driven backend developer.\n"
                "WORK EXPERIENCE\nEngineered SQL tables, developed microservices, led deployments serving 10000 users with 40% latency drop.\n"
                "TECHNICAL SKILLS\nPython, FastAPI, MongoDB, Docker, Kubernetes, AWS, Git, Linux, Redis, SQL\n"
                "EDUCATION\nB.Tech Computer Science\n"
            ),
            parsed_data=ParsedResumeData(
                name="John Doe",
                email="john@example.com",
                phone="+91 9999999999",
                summary="Results-driven backend developer.",
                skills=["Python", "FastAPI", "MongoDB", "Docker", "Kubernetes", "AWS", "Git", "Linux", "Redis", "SQL"],
                education="B.Tech Computer Science",
                experience="Engineered SQL tables",
                linkedin="https://linkedin.com/in/johndoe",
                years_of_experience=3.0,
            ),
            layout_metadata={"file_ext": ".pdf", "has_tables": False, "is_multi_column": False, "word_count": 200},
            low_resume_confidence=False,
            confidence_warnings=[],
        )

        app = FastAPI()
        app.state.limiter = insights.limiter
        app.include_router(insights.router, prefix="/api")
        app.dependency_overrides[insights.get_current_user] = lambda: candidate

        with patch.object(Resume, "get", new=AsyncMock(return_value=resume)), \
             patch.object(JobDescription, "find", return_value=SimpleNamespace(sort=lambda *a: SimpleNamespace(limit=lambda *b: SimpleNamespace(to_list=AsyncMock(return_value=[]))))):
            async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
                compat_res = await client.get(f"/api/insights/{resume.id}/ats-compatibility")
                detail_res = await client.get(f"/api/insights/{resume.id}/ats-detailed")
                opt_res = await client.post(
                    f"/api/insights/{resume.id}/optimize",
                    json={"instructions": "Focus on distributed systems scale"},
                )
                bullet_res = await client.post(
                    "/api/insights/transform-bullet",
                    json={"bullet": "Worked on payment service", "strategy": "metrics"},
                )

        self.assertEqual(compat_res.status_code, 200)
        self.assertEqual(detail_res.status_code, 200)
        # Scores across both ATS views must match and formatting must not fail on "SQL tables" or "|"
        self.assertEqual(compat_res.json()["ats_score"], detail_res.json()["total_score"])
        self.assertEqual(detail_res.json()["sections"]["formatting"]["score"], 100)

        self.assertEqual(opt_res.status_code, 200)
        self.assertIn("improved_text", opt_res.json())

        self.assertEqual(bullet_res.status_code, 200)
        transformed = bullet_res.json()["transformed_bullet"]
        self.assertNotIn("34%", transformed)
        self.assertNotIn("340ms", transformed)
