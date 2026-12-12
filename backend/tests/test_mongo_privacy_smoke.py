import os
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase, skipUnless
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from beanie import init_beanie
from httpx import ASGITransport, AsyncClient
from pymongo import AsyncMongoClient

from app.models.application import Application
from app.models.conversation import CHAT_CONTEXT_VERSION, Conversation
from app.models.job import JobDescription
from app.models.resume import ParsedResumeData, Resume
from app.models.user import User, UserRole
from app.routes import chat, insights
from app.routes.auth import get_password_hash
from app.services.chatbot import ChatbotService


TEST_MONGODB_URI = os.getenv("HIREQ_TEST_MONGODB_URI")


@skipUnless(TEST_MONGODB_URI, "HIREQ_TEST_MONGODB_URI is required for the MongoDB smoke test")
class MongoPrivacySmokeTest(IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        from app.main import app

        mongo = AsyncMongoClient(TEST_MONGODB_URI, serverSelectionTimeoutMS=5000)
        self.addAsyncCleanup(mongo.close)
        await mongo.admin.command("ping")

        database = mongo[f"hireq_privacy_smoke_{uuid4().hex}"]
        self.addAsyncCleanup(mongo.drop_database, database.name)
        await init_beanie(
            database=database,
            document_models=[User, Conversation, Application, JobDescription, Resume],
        )
        self.database = database
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

        chatbot = object.__new__(ChatbotService)
        chatbot.client = None
        chatbot.model_name = None
        self.enterContext(patch.object(chatbot, "_initialize", new_callable=AsyncMock))
        self.enterContext(patch.object(chat, "get_chatbot_service", return_value=chatbot))

    async def create_account(self, label, role, password, password_hash):
        user = User(
            name=f"Smoke {label}",
            email=f"{label}@example.com",
            password_hash=password_hash,
            role=role,
        )
        await user.insert()
        login = await self.client.post("/api/auth/login/json", json={"email": user.email, "password": password})
        self.assertEqual(login.status_code, 200)
        self.client.cookies.clear()
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        return user, headers

    async def test_privacy_fixes_through_http_with_real_mongo(self):
        password = f"Smoke9-{uuid4().hex}"
        password_hash = get_password_hash(password)
        accounts = {}
        for label, role in (
            ("candidate-a", UserRole.CANDIDATE),
            ("candidate-b", UserRole.CANDIDATE),
            ("recruiter-a", UserRole.HR_MANAGER),
            ("recruiter-b", UserRole.HR_MANAGER),
        ):
            user, headers = await self.create_account(label, role, password, password_hash)
            resume = Resume(
                user_id=str(user.id),
                file_name="synthetic.pdf",
                file_path="synthetic.pdf",
                parsed_data=ParsedResumeData(skills=[f"{label}-skill"]),
                is_parsed=True,
            )
            await resume.insert()
            accounts[label] = user, headers, resume

        for label, (_, headers, _) in accounts.items():
            reply = await self.client.post("/api/chat/message", headers=headers, json={"message": "Show my resume skills"})
            self.assertEqual(reply.status_code, 200)
            body = reply.json()
            self.assertIn(f"{label}-skill", body["message"])
            for other in accounts.keys() - {label}:
                self.assertNotIn(f"{other}-skill", body["message"])
            self.assertEqual(body["sources"], [])

        guest = await self.client.post("/api/chat/message/anonymous", json={"message": "Show resume skills", "context": "hr"})
        self.assertEqual(guest.status_code, 200)
        for label in accounts:
            self.assertNotIn(f"{label}-skill", guest.json()["message"])

        candidate, candidate_headers, resume = accounts["candidate-a"]
        legacy = await Conversation.get_pymongo_collection().insert_one({
            "user_id": str(candidate.id),
            "is_active": True,
            "title": "Legacy smoke title",
            "messages": [{"role": "assistant", "content": "legacy-private-marker"}],
        })
        legacy_url = f"/api/chat/conversations/{legacy.inserted_id}"
        history = await self.client.get("/api/chat/conversations", headers=candidate_headers)
        self.assertEqual(history.status_code, 200)
        self.assertNotIn(str(legacy.inserted_id), [item["id"] for item in history.json()])
        self.assertEqual((await self.client.get(legacy_url, headers=candidate_headers)).status_code, 404)
        reset = await self.client.post(
            "/api/chat/message",
            headers=candidate_headers,
            json={"conversation_id": str(legacy.inserted_id), "message": "Show my resume skills"},
        )
        self.assertEqual(reset.status_code, 200)
        self.assertTrue(reset.json()["conversation_reset"])
        replacement = await Conversation.get(reset.json()["conversation_id"])
        self.assertEqual(replacement.context_version, CHAT_CONTEXT_VERSION)
        self.assertEqual(len(replacement.messages), 2)
        self.assertNotIn("legacy-private-marker", reset.text)

        recruiter = accounts["recruiter-a"][0]
        jobs = {}
        for status, active in (("open", True), ("open", False), ("closed", True)):
            label = f"{status}-{active}"
            job = JobDescription(
                user_id=str(recruiter.id),
                title=f"Smoke {label}",
                description="Synthetic posting for MongoDB visibility verification.",
                required_skills=["candidate-a-skill"] if status == "open" and active else [f"hidden-{label}"],
                status=status,
                is_active=active,
            )
            await job.insert()
            jobs[label] = job

        public_job = jobs["open-True"]
        hidden_jobs = [jobs["open-False"], jobs["closed-True"]]
        rag = SimpleNamespace(
            _initialize=AsyncMock(),
            is_available=lambda: True,
            search=AsyncMock(return_value=[{"id": str(job.id)} for job in [*hidden_jobs, public_job]]),
        )
        matcher = SimpleNamespace(_initialize=AsyncMock(), _calculate_skill_match=AsyncMock(return_value=([], 100)))
        with patch.object(insights, "get_rag_service", return_value=rag), patch.object(insights, "get_matching_service", return_value=matcher):
            url = f"/api/insights/{resume.id}"
            response = await self.client.get(url, headers=candidate_headers)
            self.assertEqual(response.status_code, 200)
            self.assertEqual([job["job_id"] for job in response.json()["matched_jobs"]], [str(public_job.id)])
            self.assertEqual(response.json()["keyword_coverage"], 100)
            for job in hidden_jobs:
                self.assertEqual((await self.client.get(f"{url}/ats-job/{job.id}", headers=candidate_headers)).status_code, 404)
