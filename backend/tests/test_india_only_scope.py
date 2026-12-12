"""
Unit tests verifying India-first catalog scope:
- _INDIA_LOC_RE rejects US 'Indiana'/'Indianapolis' false positives
- cleanup_catalog_quality deactivates outside-India onsite & US-locked remote roles
  while preserving India (all work modes) and Worldwide Remote roles
"""

from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, MagicMock, patch

from beanie import PydanticObjectId

from app.database import get_collection
from app.services.job_feed import _is_india_doc
from app.services.job_ingestion import JobIngestionService


class _AsyncCursor:
    def __init__(self, docs):
        self._docs = list(docs)
        self._idx = 0

    def __aiter__(self):
        return self

    async def __anext__(self):
        if self._idx >= len(self._docs):
            raise StopAsyncIteration
        item = self._docs[self._idx]
        self._idx += 1
        return item


class IndiaOnlyScopeTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.svc = JobIngestionService()

    def test_indiana_is_not_matched_as_india(self):
        self.assertFalse(_is_india_doc({"location": "Indianapolis, Indiana"}))
        self.assertFalse(_is_india_doc({"location": "Indianapolis, IN"}))
        self.assertTrue(_is_india_doc({"location": "Bengaluru, India"}))
        self.assertTrue(_is_india_doc({"location": "Remote, India"}))
        self.assertTrue(_is_india_doc({"location": "Hybrid - Mumbai"}))

    async def test_cleanup_deactivates_outside_india_onsite_and_locked_remote(self):
        docs = [
            {
                "_id": PydanticObjectId(),
                "title": "Software Engineer",
                "description": "Build distributed Python backend services in Bengaluru.",
                "location": "Bengaluru, India",
                "required_skills": ["Python"],
                "is_india": True,
                "is_worldwide_remote": False,
                "city": "Bengaluru",
                "country": "India",
                "job_type": "full-time",
                "source_platform": "greenhouse",
                "salary_range": "₹30L",
            },
            {
                "_id": PydanticObjectId(),
                "title": "Backend Engineer",
                "description": "Work remotely from anywhere across the globe.",
                "location": "Worldwide (Remote)",
                "required_skills": ["Go"],
                "is_india": False,
                "is_worldwide_remote": True,
                "city": "Remote",
                "country": "Remote",
                "job_type": "full-time",
                "source_platform": "himalayas",
                "salary_range": "$140k",
            },
            {
                "_id": PydanticObjectId(),
                "title": "Staff Backend Engineer",
                "description": "On-site software role in San Francisco.",
                "location": "San Francisco, CA",
                "required_skills": ["Python"],
                "is_india": False,
                "is_worldwide_remote": False,
                "city": "San Francisco",
                "country": "United States",
                "job_type": "full-time",
                "source_platform": "greenhouse",
                "salary_range": "$200k",
            },
            {
                "_id": PydanticObjectId(),
                "title": "Solution Engineer",
                "description": "Remote inside USA only, Indianapolis, Indiana base.",
                "location": "Remote - USA",
                "required_skills": ["Java"],
                "is_india": False,
                "is_worldwide_remote": False,
                "city": "Remote",
                "country": "Remote",
                "job_type": "full-time",
                "source_platform": "greenhouse",
                "salary_range": "$120k",
            },
        ]

        mock_col = MagicMock()
        mock_col.find.return_value = _AsyncCursor(docs)
        mock_col.bulk_write = AsyncMock()

        with patch("app.services.job_ingestion.get_collection", return_value=mock_col):
            stats = await self.svc.cleanup_catalog_quality()

        self.assertEqual(stats["deactivated_outside_region"], 2)
        ops = mock_col.bulk_write.call_args[0][0]
        deactivated_ids = {op._filter["_id"] for op in ops if op._doc.get("$set", {}).get("is_active") is False}
        self.assertEqual(deactivated_ids, {docs[2]["_id"], docs[3]["_id"]})

    def test_get_collection_supports_beanie_1_and_2(self):
        class BeanieV2Model:
            @classmethod
            def get_pymongo_collection(cls):
                return "pymongo_col"

        class BeanieV1Model:
            @classmethod
            def get_motor_collection(cls):
                return "motor_col"

        self.assertEqual(get_collection(BeanieV2Model), "pymongo_col")
        self.assertEqual(get_collection(BeanieV1Model), "motor_col")
