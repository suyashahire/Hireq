"""
Tests for unauthenticated (guest) candidate job access:
- Guests on /jobs/feed receive ONLY external jobs and counts['direct'] == 0
- Guests on /jobs/{id} can inspect external jobs (200) and are blocked on HireQ Direct jobs (401)
"""

from datetime import datetime, timezone
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, MagicMock, patch

from beanie import PydanticObjectId
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.models.job import ApplicationMode, JobDescription, JobDescriptionResponse
from app.models.user import User, UserRole
from app.routes import candidate as candidate_routes


class GuestExternalJobsTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.app = FastAPI()
        self.app.include_router(candidate_routes.router, prefix="/api/candidate")

    async def test_feed_forces_external_only_for_unauthenticated_guests(self):
        now = datetime.now(timezone.utc)
        oid_ext = PydanticObjectId()
        oid_dir = PydanticObjectId()

        raw_docs = [
            {
                "_id": oid_ext,
                "title": "Software Engineer Intern",
                "company": "Stripe",
                "location": "Remote",
                "job_type": "internship",
                "experience_required": "0-1 years",
                "required_skills": ["Python"],
                "is_external": True,
                "source_platform": "greenhouse",
                "external_apply_url": "https://boards.greenhouse.io/stripe/1",
                "created_at": now,
            },
            {
                "_id": oid_dir,
                "title": "HireQ Direct Backend Role",
                "company": "HireQ Corp",
                "location": "Bengaluru, India",
                "job_type": "full-time",
                "experience_required": "2-4 years",
                "required_skills": ["FastAPI"],
                "is_external": False,
                "source_platform": None,
                "external_apply_url": None,
                "created_at": now,
            },
        ]

        ext_resp = JobDescriptionResponse(
            id=str(oid_ext),
            title="Software Engineer Intern",
            description="External internship",
            required_skills=["Python"],
            preferred_skills=[],
            experience_required="0-1 years",
            education_required="Bachelor's",
            location="Remote",
            salary_range=None,
            job_type="internship",
            is_active=True,
            candidates_screened=0,
            company="Stripe",
            is_external=True,
            source_platform="greenhouse",
            external_apply_url="https://boards.greenhouse.io/stripe/1",
            created_at=now,
        )

        mock_query = MagicMock()
        mock_query.to_list = AsyncMock(return_value=[MagicMock(id=oid_ext)])

        with patch("app.services.job_feed._load_public_job_metadata", new=AsyncMock(return_value=raw_docs)), \
             patch("app.services.job_feed.JobDescription.find", return_value=mock_query), \
             patch("app.services.job_feed.build_job_response", return_value=ext_resp):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                # Even if caller asks for source_type=direct or saved quick_filter, guest gets external only
                res = await client.get("/api/candidate/jobs/feed?source_type=direct&quick_filter=saved")
                self.assertEqual(res.status_code, 200)
                body = res.json()
                self.assertEqual(body["total"], 1)
                self.assertEqual(body["counts"]["direct"], 0)
                self.assertEqual(body["counts"]["external"], 1)
                self.assertEqual(body["counts"]["all"], 1)
                self.assertEqual(body["jobs"][0]["id"], str(oid_ext))

    async def test_job_detail_allows_external_and_blocks_direct_for_guests(self):
        now = datetime.now(timezone.utc)
        ext_job = JobDescription.model_construct(
            id=PydanticObjectId(),
            user_id="system",
            title="Frontend Intern",
            description="Build React UI",
            required_skills=["React"],
            preferred_skills=[],
            experience_required="0-1 years",
            education_required="Bachelor's",
            location="Remote",
            salary_range=None,
            job_type="internship",
            status="open",
            is_active=True,
            candidates_screened=0,
            company="Vercel",
            is_external=True,
            source_platform="greenhouse",
            external_apply_url="https://boards.greenhouse.io/vercel/1",
            application_mode=ApplicationMode.AUTO_INCLUDE,
            created_at=now,
        )
        direct_job = JobDescription.model_construct(
            id=PydanticObjectId(),
            user_id="hr-1",
            title="Direct HireQ Staff Engineer",
            description="Private HireQ direct role",
            required_skills=["Python"],
            preferred_skills=[],
            experience_required="5+ years",
            education_required="Bachelor's",
            location="Bengaluru",
            salary_range=None,
            job_type="full-time",
            status="open",
            is_active=True,
            candidates_screened=2,
            company="HireQ Internal",
            is_external=False,
            source_platform=None,
            external_apply_url=None,
            application_mode=ApplicationMode.REQUIRE_APPROVAL,
            created_at=now,
        )

        async def _fake_get(job_id: str):
            if str(job_id) == str(ext_job.id):
                return ext_job
            if str(job_id) == str(direct_job.id):
                return direct_job
            return None

        with patch.object(JobDescription, "get", side_effect=_fake_get):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                r_ext = await client.get(f"/api/candidate/jobs/{ext_job.id}")
                self.assertEqual(r_ext.status_code, 200)
                self.assertTrue(r_ext.json()["is_external"])

                r_dir_guest = await client.get(f"/api/candidate/jobs/{direct_job.id}")
                self.assertEqual(r_dir_guest.status_code, 401)

                authed_user = User.model_construct(id=PydanticObjectId(), name="Alex", email="a@test.dev", role=UserRole.CANDIDATE)
                with patch("app.routes.candidate._resolve_optional_user", new=AsyncMock(return_value=authed_user)):
                    r_dir_auth = await client.get(f"/api/candidate/jobs/{direct_job.id}")
                    self.assertEqual(r_dir_auth.status_code, 200)
                    self.assertFalse(r_dir_auth.json()["is_external"])
