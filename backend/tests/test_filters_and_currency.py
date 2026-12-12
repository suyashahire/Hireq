"""
Unit tests for:
- Hacker News pipe parser & sanitized location facets
- Consolidated experience filter bands (0 years, 0-2 years, 2-5 years, 5+ years)
- Regional currency normalization (India -> ₹, Outside India -> $)
- Smart Rupee compensation range filtering & unified salary sorting
"""

from datetime import datetime, timezone
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, MagicMock, patch

from beanie import PydanticObjectId

from app.models.job import JobDescriptionResponse
from app.services.job_feed import _normalize_exp_bucket, _normalize_location_facet, get_paginated_jobs_feed
from app.services.job_ingestion import JobIngestionService
from app.services.salary_utils import (
    extract_salary_from_text,
    format_salary_for_region,
    get_matching_compensation_buckets,
    match_compensation_bucket,
    parse_max_salary_inr,
)


class FiltersAndCurrencyTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.svc = JobIngestionService()

    def test_hn_header_parser_and_city_sanitization(self):
        # Role placed before Location
        p1 = self.svc._parse_hn_header_parts(
            "Distru ( https://www.distru.com ) | AI Product Engineer | REMOTE (Americas & Europe) | Full-Time"
        )
        self.assertEqual(p1["company"], "Distru")
        self.assertEqual(p1["title"], "AI Product Engineer")
        self.assertEqual(p1["location"], "REMOTE (Americas & Europe)")

        p2 = self.svc._parse_hn_header_parts(
            "Watershed | AI engineers (senior/staff) | London, Onsite, 4 days/week | Full-time"
        )
        self.assertEqual(p2["title"], "AI engineers (senior/staff)")
        self.assertIn("London", p2["location"])

        # Comp-only string should never pollute city
        meta = self.svc._detect_location_metadata("50% rev share")
        self.assertIsNone(meta["city"])

        meta_dash = self.svc._detect_location_metadata("-REMOTE")
        self.assertEqual(meta_dash["country"], "Remote")

        self.assertIsNone(_normalize_location_facet({"city": "AI Product Engineer", "location": "AI Product Engineer"}))
        self.assertEqual(_normalize_location_facet({"city": "Bengaluru", "location": "Bengaluru, India"}), "Bengaluru")

    def test_canonical_experience_buckets(self):
        self.assertEqual(_normalize_exp_bucket({"job_type": "internship", "experience_required": "Not specified"}), "0 years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "title": "Graduate Engineer Trainee", "experience_required": "Not specified"}), "0 years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "experience_required": "0 to 2 years"}), "0-2 years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "experience_required": "1+  years"}), "0-2 years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "experience_required": "3+  years"}), "2-5 years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "experience_required": "8+ years"}), "5+ years")
        self.assertEqual(_normalize_exp_bucket({"job_type": "full-time", "title": "Staff Backend Engineer", "experience_required": "Not specified"}), "Not specified")

    def test_currency_normalization_and_text_extraction(self):
        # India jobs -> Rupees
        self.assertEqual(format_salary_for_region("2000000 - 3500000 INR/annual", is_india=True), "₹20L - ₹35L")
        self.assertEqual(format_salary_for_region("$100k USD", is_india=True), "₹85L")
        self.assertEqual(
            extract_salary_from_text("Total pay (equity and bonus): ₹4,408,400 — ₹4,408,400 INR", is_india=True),
            "₹44.1L",
        )
        self.assertEqual(extract_salary_from_text("CTC: 15 - 22 LPA in Bengaluru", is_india=True), "₹15L - ₹22L")

        # Outside-India jobs -> Dollars
        self.assertEqual(format_salary_for_region("65000 - 115000 EUR/annual", is_india=False), "$70k - $124k")
        self.assertEqual(format_salary_for_region("50 - 100 USD/hourly", is_india=False), "$50 - $100/hr")
        self.assertEqual(format_salary_for_region("2000000 - 3500000 INR/annual", is_india=False), "$24k - $41k")

    def test_smart_rupee_compensation_buckets_and_sort_scale(self):
        self.assertIn("10l_25l", get_matching_compensation_buckets("₹18L - ₹30L"))
        self.assertIn("25l_50l", get_matching_compensation_buckets("₹18L - ₹30L"))
        self.assertTrue(match_compensation_bucket("₹18L - ₹30L", "₹10L – ₹25L"))
        self.assertTrue(match_compensation_bucket("$140k - $160k", "₹1Cr+"))
        self.assertFalse(match_compensation_bucket("₹6L - ₹9L", "₹25L – ₹50L"))

        # Unified INR upper-bound sort compares $180k cleanly above 140000 USD and ₹44L
        self.assertGreater(parse_max_salary_inr("$180k - $210k"), parse_max_salary_inr("140000 - 160000 USD/annual"))
        self.assertGreater(parse_max_salary_inr("140000 - 160000 USD/annual"), parse_max_salary_inr("₹44L"))

    async def test_feed_clean_facets_and_smart_filters(self):
        now = datetime.now(timezone.utc)
        raw_docs = [
            {
                "_id": PydanticObjectId(),
                "title": "Backend Engineer",
                "company": "Razorpay",
                "location": "Bengaluru, India",
                "city": "Bengaluru",
                "job_type": "full-time",
                "experience_required": "2+  years",
                "salary_range": "₹20L - ₹35L",
                "required_skills": ["Python"],
                "is_india": True,
                "is_external": True,
                "created_at": now,
            },
            {
                "_id": PydanticObjectId(),
                "title": "AI Product Engineer",
                "company": "Distru",
                "location": "AI Product Engineer",
                "city": "AI Product Engineer",
                "job_type": "full-time",
                "experience_required": "6+ years",
                "salary_range": "$140k - $160k",
                "required_skills": ["TypeScript"],
                "is_india": False,
                "is_external": True,
                "created_at": now,
            },
            {
                "_id": PydanticObjectId(),
                "title": "Software Engineer Intern",
                "company": "SanCo",
                "location": "San Francisco, CA",
                "city": "San Francisco",
                "job_type": "internship",
                "experience_required": "Not specified",
                "salary_range": "₹40k/mo",
                "required_skills": ["React"],
                "is_india": False,
                "is_external": True,
                "created_at": now,
            },
        ]

        hydrated = [
            JobDescriptionResponse(
                id=str(d["_id"]),
                title=d["title"],
                description="Test",
                required_skills=d["required_skills"],
                preferred_skills=[],
                experience_required=d["experience_required"],
                education_required="B.Tech",
                location=d["location"],
                salary_range=d["salary_range"],
                job_type=d["job_type"],
                is_active=True,
                candidates_screened=0,
                company=d["company"],
                city=d["city"],
                is_external=True,
                created_at=now,
            )
            for d in raw_docs
        ]

        mock_query = MagicMock()
        mock_query.to_list = AsyncMock(return_value=[MagicMock(id=raw_docs[0]["_id"])])

        with patch("app.services.job_feed._load_public_job_metadata", new=AsyncMock(return_value=raw_docs)), \
             patch("app.services.job_feed.JobDescription.find", return_value=mock_query), \
             patch("app.services.job_feed.build_job_response", return_value=hydrated[0]):
            feed = await get_paginated_jobs_feed(
                experience="2-5 years",
                salary_range="₹10L – ₹25L",
                location="Bengaluru",
            )
            self.assertNotIn("AI Product Engineer", feed.facets["locations"])
            self.assertIn("Bengaluru", feed.facets["locations"])
            self.assertIn("San Francisco", feed.facets["locations"])
            self.assertEqual(feed.facets["experience_options"], ["0 years", "2-5 years", "5+ years"])
            self.assertEqual(feed.facets["salary_options"], ["Under ₹10L", "₹10L – ₹25L", "₹25L – ₹50L", "₹1Cr+"])
            self.assertEqual(feed.total, 1)
