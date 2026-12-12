"""
Tests for Candidate Portal persistence, cross-page application filtering,
and opt-in /u/[slug] public profile privacy contracts.
"""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock, patch

from beanie import PydanticObjectId
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.models.application import Application, ApplicationStatus
from app.models.job import JobDescription
from app.models.user import User, UserRole
from app.routes import candidate as candidate_routes


def _make_query(items):
    query = Mock()
    query.sort.return_value = query
    query.skip.return_value = query
    query.limit.return_value = query
    query.to_list = AsyncMock(return_value=items)
    query.count = AsyncMock(return_value=len(items))
    return query


class CandidatePortalUpgradeTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.app = FastAPI()
        self.app.include_router(candidate_routes.router, prefix="/api/candidate")

    async def test_profile_preferences_and_public_profile_privacy(self):
        cand = User.model_construct(
            id=PydanticObjectId(),
            name="Jane Doe",
            email="jane@private.test",
            role=UserRole.CANDIDATE,
            phone="+1 555 0100",
            location="Bengaluru",
            title="Staff Engineer",
            bio="Distributed systems and ML infrastructure.",
            skills=["Python", "FastAPI", "Kubernetes"],
            availability_status="active",
            work_modality="remote",
            open_to_relocate=True,
            notice_period="2weeks",
            target_compensation="$180k - $210k",
            is_public_profile=False,
            public_slug=None,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        self.app.dependency_overrides[candidate_routes.require_candidate] = lambda: cand

        with patch.object(User, "save", new=AsyncMock()), \
             patch.object(User, "find_one", new=AsyncMock(return_value=None)), \
             patch.object(Application, "find", return_value=_make_query([])):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                # Private before opt-in
                priv_res = await client.get("/api/candidate/public/jane-doe")
                self.assertEqual(priv_res.status_code, 404)

                # Invalid modality rejected cleanly
                bad_res = await client.put(
                    "/api/candidate/profile",
                    json={"work_modality": "mars-office"},
                )
                self.assertEqual(bad_res.status_code, 400)

                # Persist preferences and opt into public shareable link
                upd_res = await client.put(
                    "/api/candidate/profile",
                    json={
                        "availability_status": "open",
                        "work_modality": "hybrid",
                        "open_to_relocate": False,
                        "notice_period": "30days",
                        "target_compensation": "$200k - $240k",
                        "is_public_profile": True,
                    },
                )
                self.assertEqual(upd_res.status_code, 200)
                body = upd_res.json()["user"]
                self.assertEqual(body["availability_status"], "open")
                self.assertEqual(body["work_modality"], "hybrid")
                self.assertFalse(body["open_to_relocate"])
                self.assertEqual(body["notice_period"], "30days")
                self.assertEqual(body["target_compensation"], "$200k - $240k")
                self.assertTrue(body["is_public_profile"])
                self.assertEqual(body["public_slug"], "jane-doe")

        # Opted-in public fetch omits PII
        with patch.object(User, "find_one", new=AsyncMock(return_value=cand)):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                pub_res = await client.get("/api/candidate/public/jane-doe")
                self.assertEqual(pub_res.status_code, 200)
                pub = pub_res.json()
                self.assertEqual(pub["name"], "Jane Doe")
                self.assertEqual(pub["work_modality"], "hybrid")
                self.assertNotIn("email", pub)
                self.assertNotIn("phone", pub)
                self.assertNotIn("id", pub)
                self.assertNotIn("target_compensation", pub)

    async def test_applications_cross_page_search_and_status_counts(self):
        cand_id = PydanticObjectId()
        cand = User.model_construct(id=cand_id, name="Jane", email="jane@example.com", role=UserRole.CANDIDATE)
        self.app.dependency_overrides[candidate_routes.require_candidate] = lambda: cand

        base_dt = datetime.now(timezone.utc)
        jobs = []
        apps = []
        for idx in range(12):
            jid = PydanticObjectId()
            company = "NeedleCorp" if idx == 11 else f"Org{idx}"
            title = "Principal Rust Engineer" if idx == 11 else f"Backend Engineer {idx}"
            jobs.append(SimpleNamespace(id=jid, title=title, company=company, is_external=False, source_platform=None, external_apply_url=None, location="Remote"))
            apps.append(
                SimpleNamespace(
                    id=PydanticObjectId(),
                    candidate_id=str(cand_id),
                    job_id=str(jid),
                    resume_id=str(PydanticObjectId()),
                    status=ApplicationStatus.INTERVIEW if idx in (2, 11) else ApplicationStatus.APPLIED,
                    applied_at=base_dt - timedelta(days=idx),
                    updated_at=base_dt - timedelta(days=idx),
                    screening_result_id=None,
                    status_history=[],
                    candidate_notes=None,
                    is_external=False,
                    source_platform=None,
                    external_apply_url=None,
                    job_title=title,
                    company=company,
                )
            )

        with patch.object(Application, "find", return_value=_make_query(apps)), \
             patch.object(JobDescription, "find", return_value=_make_query(jobs)):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                # Searching for record on "page 2" (index 11) with limit=10 still finds it!
                res = await client.get("/api/candidate/applications?skip=0&limit=10&search=NeedleCorp&status=interview")
                self.assertEqual(res.status_code, 200)
                data = res.json()
                self.assertEqual(data["total"], 1)
                self.assertEqual(len(data["applications"]), 1)
                self.assertEqual(data["applications"][0]["company"], "NeedleCorp")
                # Global counts across all 12 items preserved regardless of filter
                self.assertEqual(data["status_counts"]["interview"], 2)
                self.assertEqual(data["status_counts"]["applied"], 10)

    async def test_application_private_notes_ownership_and_persistence(self):
        cand_id = PydanticObjectId()
        other_id = PydanticObjectId()
        app_id = PydanticObjectId()
        job_id = PydanticObjectId()

        cand = User.model_construct(id=cand_id, name="Jane", email="jane@example.com", role=UserRole.CANDIDATE)
        self.app.dependency_overrides[candidate_routes.require_candidate] = lambda: cand

        own_app = Application.model_construct(
            id=app_id,
            candidate_id=str(cand_id),
            job_id=str(job_id),
            resume_id=None,
            status=ApplicationStatus.APPLIED,
            status_history=[],
            candidate_notes=None,
            applied_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        other_app = Application.model_construct(
            id=PydanticObjectId(),
            candidate_id=str(other_id),
            job_id=str(job_id),
            resume_id=None,
            status=ApplicationStatus.APPLIED,
            status_history=[],
            candidate_notes="Other secret",
            applied_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        job = SimpleNamespace(
            id=job_id,
            title="Staff Systems Engineer",
            company="HireQ",
            is_external=False,
            source_platform=None,
            external_apply_url=None,
            location="Remote",
        )

        with patch.object(Application, "save", new=AsyncMock()), \
             patch.object(JobDescription, "get", new=AsyncMock(return_value=job)):
            # 1. Missing application -> 404
            with patch.object(Application, "get", new=AsyncMock(return_value=None)):
                async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                    res = await client.patch(f"/api/candidate/applications/{app_id}/notes", json={"notes": "Hello"})
                    self.assertEqual(res.status_code, 404)

            # 2. Another candidate's application -> 403
            with patch.object(Application, "get", new=AsyncMock(return_value=other_app)):
                async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                    res = await client.patch(f"/api/candidate/applications/{other_app.id}/notes", json={"notes": "Steal"})
                    self.assertEqual(res.status_code, 403)

            # 3. Own application -> 200 and saves notes cleanly
            with patch.object(Application, "get", new=AsyncMock(return_value=own_app)):
                async with AsyncClient(transport=ASGITransport(app=self.app), base_url="http://testserver") as client:
                    res = await client.patch(
                        f"/api/candidate/applications/{app_id}/notes",
                        json={"notes": "Ask about on-call rotation and staff equity band."},
                    )
                    self.assertEqual(res.status_code, 200)
                    body = res.json()
                    self.assertEqual(body["candidate_notes"], "Ask about on-call rotation and staff equity band.")
                    self.assertEqual(own_app.candidate_notes, "Ask about on-call rotation and staff equity band.")
