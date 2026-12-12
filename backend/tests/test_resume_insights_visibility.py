from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock, patch

from beanie import PydanticObjectId
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.models.job import JobDescription
from app.models.resume import ParsedResumeData, Resume
from app.models.user import User, UserRole
from app.routes import insights


def matches_mongo_filter(job, criteria):
    for field, expected in criteria.items():
        if field == "$or":
            if not any(matches_mongo_filter(job, option) for option in expected):
                return False
        elif field == "_id" and isinstance(expected, dict):
            if job.id not in expected["$in"]:
                return False
        elif getattr(job, "id" if field == "_id" else field) != expected:
            return False
    return True


class ResumeInsightsVisibilityTests(IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.candidate = User.model_construct(id=PydanticObjectId(), role=UserRole.CANDIDATE)
        self.resume = SimpleNamespace(
            id=PydanticObjectId(),
            user_id=str(self.candidate.id),
            parsed_data=ParsedResumeData(skills=["Python", "Git"]),
            raw_text="Skills, experience and education",
            file_type="application/pdf",
            file_size=1000,
        )

        def job(title, skill, status="open", is_active=True):
            return SimpleNamespace(
                id=PydanticObjectId(),
                user_id=str(PydanticObjectId()),
                title=title,
                status=status,
                is_active=is_active,
                required_skills=[skill],
                preferred_skills=[],
                experience_required="",
            )

        self.public_python = job("Public Python job", "Python")
        self.public_git = job("Public Git job", "Git")
        self.public_sql = job("Public SQL job", "SQL")
        self.closed = job("Closed role", "Closed-only skill", status="closed")
        self.inactive = job("Inactive role", "Inactive-only skill", is_active=False)
        self.draft = job("Draft role", "Draft-only skill", status="draft")
        self.deleted_id = PydanticObjectId()
        self.jobs = [self.inactive, self.closed, self.draft, self.public_git, self.public_python, self.public_sql]

        self.rag = SimpleNamespace(
            _initialize=AsyncMock(),
            is_available=Mock(return_value=True),
            search=AsyncMock(return_value=[]),
        )
        self.matcher = SimpleNamespace(
            model=None,
            _initialize=AsyncMock(),
            _calculate_skill_match=AsyncMock(side_effect=self.calculate_match),
        )
        self.find = self.enterContext(patch.object(JobDescription, "find", side_effect=self.find_jobs))
        self.enterContext(patch.object(JobDescription, "find_one", side_effect=self.find_job))
        self.enterContext(patch.object(Resume, "get", new=AsyncMock(return_value=self.resume)))
        self.enterContext(patch.object(insights, "get_rag_service", return_value=self.rag))
        self.enterContext(patch.object(insights, "get_matching_service", return_value=self.matcher))

        app = FastAPI()
        app.state.limiter = insights.limiter
        app.include_router(insights.router, prefix="/api")
        app.dependency_overrides[insights.get_current_user] = lambda: self.candidate
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )
        self.url = f"/api/insights/{self.resume.id}"

    @staticmethod
    async def calculate_match(resume_skills, required_skills):
        matches = set(resume_skills).intersection(required_skills)
        return [], 100 * len(matches) / len(required_skills)

    def find_jobs(self, criteria):
        result = Mock()
        result.sort.return_value = result
        result.limit.return_value = result
        result.to_list = AsyncMock(return_value=[job for job in self.jobs if matches_mongo_filter(job, criteria)])
        return result

    async def find_job(self, criteria):
        return next((job for job in self.jobs if matches_mongo_filter(job, criteria)), None)

    async def test_rechecks_index_visibility_and_preserves_rank_for_scoring(self):
        self.rag.search.return_value = [
            {"id": f"job_{self.public_python.id}", "content": "Old indexed title"},
            {"id": str(self.closed.id)},
            {"id": str(self.inactive.id)},
            {"id": str(self.public_git.id)},
            {"id": str(self.public_python.id)},
        ]

        response = await self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual([job["title"] for job in body["matched_jobs"]], [self.public_python.title, self.public_git.title])
        self.assertEqual(body["match_score"], 100)
        self.assertEqual(body["keyword_coverage"], 100)
        self.assertEqual(self.matcher._calculate_skill_match.await_count, 2)
        self.find.assert_called_once_with({
            "status": "open",
            "is_active": True,
            "_id": {"$in": [self.public_python.id, self.closed.id, self.inactive.id, self.public_git.id]},
        })

    async def test_falls_back_to_public_jobs_when_index_hits_are_stale_or_invalid(self):
        self.rag.search.return_value = [
            {"id": str(self.closed.id)},
            {"id": str(self.inactive.id)},
            {"id": str(self.deleted_id)},
            {"id": "job_invalid"},
            {"id": 7},
        ]

        response = await self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(
            [job["title"] for job in body["matched_jobs"]],
            [self.public_git.title, self.public_python.title, self.public_sql.title],
        )
        self.assertEqual(body["keyword_coverage"], 67)
        self.assertEqual(body["match_score"], 66.7)
        self.find.assert_called_with({"status": "open", "is_active": True})

    async def test_index_failure_still_returns_current_public_jobs(self):
        self.rag.search.side_effect = RuntimeError("index temporarily offline")
        response = await self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["matched_jobs"]), 3)
        self.find.assert_called_once_with({"status": "open", "is_active": True})

    async def test_no_public_jobs_uses_existing_heuristics(self):
        self.jobs = [self.closed, self.inactive, self.draft]
        response = await self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["matched_jobs"], [])
        self.assertEqual(body["match_score"], 16)
        self.assertEqual(body["keyword_coverage"], 20)
        self.matcher._calculate_skill_match.assert_not_awaited()

    async def test_job_specific_ats_hides_private_jobs_from_other_users(self):
        for job_id in (self.closed.id, self.inactive.id, self.draft.id, self.deleted_id, "invalid"):
            with self.subTest(job_id=job_id):
                response = await self.client.get(f"{self.url}/ats-job/{job_id}")
                self.assertEqual(response.status_code, 404)
                self.assertEqual(response.json(), {"detail": "Job not found"})
        self.matcher._calculate_skill_match.assert_not_awaited()

        response = await self.client.get(f"{self.url}/ats-job/{self.public_python.id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["job_title"], self.public_python.title)

        self.candidate.role = UserRole.HR_MANAGER
        self.closed.user_id = str(self.candidate.id)
        response = await self.client.get(f"{self.url}/ats-job/{self.closed.id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["job_title"], self.closed.title)

    async def test_optimizer_gets_skill_suggestions_only_from_public_jobs(self):
        response = await self.client.post(f"{self.url}/optimize")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["skills_added"], ["SQL"])
        self.find.assert_called_once_with({"status": "open", "is_active": True})
