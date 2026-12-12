"""
Unit tests for free ($0) internship & fresher job ingestion, prioritization,
feed filtering, and fallback behavior.
"""

from datetime import datetime, timezone
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, MagicMock, patch

from beanie import PydanticObjectId

from app.models.job import JobDescriptionResponse
from app.services.job_feed import _is_intern_or_fresher_doc, get_paginated_jobs_feed
from app.services.job_ingestion import JobIngestionService


def _mock_http_response(status_code: int, payload=None):
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = payload if payload is not None else {}
    return resp


class InternshipFresherExpansionTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.svc = JobIngestionService()

    def test_infer_job_type_and_fresher_domain_gate(self):
        self.assertEqual(self.svc._infer_job_type("full-time", "Software Engineer Intern"), "internship")
        self.assertEqual(self.svc._infer_job_type(None, "SWE Co-op (Summer 2026)"), "internship")
        self.assertEqual(self.svc._infer_job_type("full-time", "Summer Analyst - Engineering"), "internship")
        self.assertEqual(self.svc._infer_job_type("Full-time", "Backend Apprentice"), "internship")
        self.assertEqual(self.svc._infer_job_type("full-time", "Graduate Engineer Trainee"), "full-time")
        self.assertEqual(self.svc._infer_job_type("full-time", "SDE-1 Backend"), "full-time")
        self.assertEqual(self.svc._infer_job_type("contract", "Full Stack Engineer"), "contract")
        self.assertEqual(self.svc._infer_job_type("part-time", "QA Engineer"), "part-time")

        # Domain gate allows fresher / trainee / SDE-1 titles even without department
        self.assertTrue(self.svc._is_tech_product_data_design("Graduate Engineer Trainee", ""))
        self.assertTrue(self.svc._is_tech_product_data_design("Software Trainee", "Engineering"))
        self.assertTrue(self.svc._is_tech_product_data_design("SDE-1", ""))
        self.assertTrue(self.svc._is_tech_product_data_design("Campus Hire - Backend", ""))
        self.assertFalse(self.svc._is_tech_product_data_design("Account Executive Intern", ""))

    def test_select_prioritized_items_preserves_early_career_before_senior_cap(self):
        india_senior_items = [
            {"title": f"Senior Software Engineer {i}", "loc": "Bengaluru, India", "desc": "Build systems", "dept": "Engineering"}
            for i in range(40)
        ]
        foreign_onsite_items = [
            {"title": "Software Engineer Intern", "loc": "New York, NY", "desc": "Summer intern", "dept": "Engineering"},
            {"title": "Backend Engineer", "loc": "San Francisco, CA", "desc": "SF onsite", "dept": "Engineering"},
            {"title": "Remote US Engineer", "loc": "Remote - US", "desc": "US remote only", "dept": "Engineering"},
        ]
        early_eligible_items = [
            {"title": "Software Engineer Intern", "loc": "Bengaluru, India", "desc": "Summer intern", "dept": "Engineering"},
            {"title": "Backend Co-op", "loc": "Worldwide (Remote)", "desc": "6 month co-op", "dept": "Engineering"},
            {"title": "New Grad Software Engineer", "loc": "Hyderabad, India", "desc": "University grad", "dept": "Engineering"},
            {"title": "SDE-1 Frontend", "loc": "Remote", "desc": "React UI anywhere", "dept": "Engineering"},
        ]
        all_items = india_senior_items + foreign_onsite_items + early_eligible_items

        selected = self.svc._select_prioritized_items(
            all_items,
            get_title=lambda x: x["title"],
            get_loc=lambda x: x["loc"],
            get_desc=lambda x: x["desc"],
            get_dept=lambda x: x["dept"],
            limit=20,
        )
        selected_pairs = {(x["title"], x["loc"]) for x in selected}
        for e in early_eligible_items:
            self.assertIn((e["title"], e["loc"]), selected_pairs)
        for f in foreign_onsite_items:
            self.assertNotIn((f["title"], f["loc"]), selected_pairs)

    async def test_fetch_github_internship_feeds_200_and_404(self):
        intern_payload = [
            {
                "id": "gh-1",
                "title": "Software Engineering Intern",
                "company_name": "Acme Tech",
                "locations": ["Bengaluru, India"],
                "category": "Software",
                "url": "https://acme.example/intern",
                "active": True,
                "is_visible": True,
                "terms": ["Summer 2026"],
                "date_updated": 1750000000,
            },
            {
                "id": "gh-inactive",
                "title": "Old Software Intern",
                "company_name": "OldCo",
                "locations": ["Remote"],
                "category": "Software",
                "url": "https://old.example/intern",
                "active": False,
                "is_visible": True,
            },
        ]
        newgrad_payload = [
            {
                "id": "ng-1",
                "title": "New Grad Backend Engineer",
                "company_name": "ScaleLab",
                "locations": ["Remote"],
                "category": "Software",
                "url": "https://scale.example/newgrad",
                "active": True,
                "is_visible": True,
                "date_updated": 1750000100,
            }
        ]

        mock_client = AsyncMock()
        mock_client.get.side_effect = [
            _mock_http_response(200, intern_payload),
            _mock_http_response(200, newgrad_payload),
        ]

        jobs = await self.svc.fetch_github_internship_feeds(limit=50, client=mock_client)
        self.assertEqual(len(jobs), 2)
        by_id = {j["external_id"]: j for j in jobs}
        self.assertEqual(by_id["gh-1"]["job_type"], "internship")
        self.assertEqual(by_id["gh-1"]["source_platform"], "github_simplify")
        self.assertEqual(by_id["ng-1"]["job_type"], "full-time")

        # Graceful 404 handling
        mock_404 = AsyncMock()
        mock_404.get.return_value = _mock_http_response(404)
        self.assertEqual(await self.svc.fetch_github_internship_feeds(limit=50, client=mock_404), [])

    async def test_fetch_themuse_early_career_jobs_200_and_404(self):
        mock_client = AsyncMock()
        mock_client.get.side_effect = [
            _mock_http_response(
                200,
                {
                    "results": [
                        {
                            "id": 101,
                            "name": "Software Engineer Intern",
                            "company": {"name": "MuseCorp"},
                            "categories": [{"name": "Software Engineering"}],
                            "locations": [{"name": "Bengaluru, India"}],
                            "contents": "<p>Join our core engineering team.</p>",
                            "refs": {"landing_page": "https://themuse.com/jobs/101"},
                        },
                        {
                            "id": 102,
                            "name": "Social Media Intern",
                            "company": {"name": "NonTechCo"},
                            "categories": [{"name": "Marketing"}],
                            "locations": [{"name": "Remote"}],
                            "contents": "<p>Manage social accounts.</p>",
                            "refs": {"landing_page": "https://themuse.com/jobs/102"},
                        },
                    ]
                },
            ),
            _mock_http_response(200, {"results": []}),
            _mock_http_response(
                200,
                {
                    "results": [
                        {
                            "id": 103,
                            "name": "Entry Level Data Analyst",
                            "company": {"name": "DataHub"},
                            "categories": [{"name": "Data Science"}],
                            "locations": [],
                            "contents": "<p>Work with Python and SQL pipelines.</p>",
                            "refs": {"landing_page": "https://themuse.com/jobs/103"},
                        }
                    ]
                },
            ),
            _mock_http_response(200, {"results": []}),
        ]

        jobs = await self.svc.fetch_themuse_early_career_jobs(limit=50, client=mock_client)
        self.assertEqual(len(jobs), 2)
        self.assertEqual(jobs[0]["job_type"], "internship")
        self.assertEqual(jobs[1]["job_type"], "full-time")

        mock_404 = AsyncMock()
        mock_404.get.return_value = _mock_http_response(404)
        self.assertEqual(await self.svc.fetch_themuse_early_career_jobs(limit=50, client=mock_404), [])

    async def test_job_feed_intern_fresher_quick_filter_and_experience_preset(self):
        now = datetime.now(timezone.utc)
        oid_intern = PydanticObjectId()
        oid_fresher = PydanticObjectId()
        oid_zero_yr = PydanticObjectId()
        oid_senior = PydanticObjectId()

        raw_docs = [
            {
                "_id": oid_intern,
                "title": "Backend Intern",
                "company": "Alpha",
                "location": "Bengaluru, India",
                "job_type": "internship",
                "experience_required": "Not specified",
                "required_skills": ["Python"],
                "is_india": True,
                "created_at": now,
            },
            {
                "_id": oid_fresher,
                "title": "Graduate Engineer Trainee",
                "company": "Beta",
                "location": "Hyderabad, India",
                "job_type": "full-time",
                "experience_required": "Not specified",
                "required_skills": ["Java"],
                "is_india": True,
                "created_at": now,
            },
            {
                "_id": oid_zero_yr,
                "title": "Software Engineer",
                "company": "Gamma",
                "location": "Remote",
                "job_type": "full-time",
                "experience_required": "0-1 years",
                "required_skills": ["React"],
                "is_worldwide_remote": True,
                "created_at": now,
            },
            {
                "_id": oid_senior,
                "title": "Staff Backend Engineer",
                "company": "Delta",
                "location": "Bengaluru, India",
                "job_type": "full-time",
                "experience_required": "6+ years",
                "required_skills": ["Go"],
                "is_india": True,
                "created_at": now,
            },
        ]

        self.assertTrue(_is_intern_or_fresher_doc(raw_docs[0]))
        self.assertTrue(_is_intern_or_fresher_doc(raw_docs[1]))
        self.assertTrue(_is_intern_or_fresher_doc(raw_docs[2]))
        self.assertFalse(_is_intern_or_fresher_doc(raw_docs[3]))

        hydrated = [
            JobDescriptionResponse(
                id=str(d["_id"]),
                title=d["title"],
                description="Test role",
                required_skills=d["required_skills"],
                preferred_skills=[],
                experience_required=d["experience_required"],
                education_required="B.Tech",
                location=d["location"],
                salary_range=None,
                job_type=d["job_type"],
                is_active=True,
                candidates_screened=0,
                company=d["company"],
                created_at=now,
            )
            for d in raw_docs[:3]
        ]

        mock_query = MagicMock()
        mock_query.to_list = AsyncMock(
            return_value=[
                MagicMock(id=d["_id"]) for d in raw_docs[:3]
            ]
        )

        with patch("app.services.job_feed._load_public_job_metadata", new=AsyncMock(return_value=raw_docs)), \
             patch("app.services.job_feed.JobDescription.find", return_value=mock_query), \
             patch("app.services.job_feed.build_job_response", side_effect=lambda doc, match_score=None: next(h for h in hydrated if h.id == str(doc.id))):
            quick_res = await get_paginated_jobs_feed(quick_filter="intern_fresher")
            self.assertEqual(quick_res.counts["intern_fresher"], 3)
            self.assertEqual(quick_res.total, 3)

            exp_res = await get_paginated_jobs_feed(experience="fresher")
            self.assertEqual(exp_res.total, 3)
