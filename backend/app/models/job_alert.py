"""
Job Alert model for candidate notification subscriptions.
"""

from beanie import Document
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone


class JobAlert(Document):
    """Candidate job alert subscription."""

    candidate_id: str = Field(...)
    email: str = Field(...)
    title: str = Field(...)
    keywords: List[str] = Field(default_factory=list)
    tracks: List[str] = Field(default_factory=list)  # "india", "remote", "freelance"
    min_match_score: int = Field(default=75)
    is_active: bool = Field(default=True)
    matches_count: int = Field(default=0)
    notified_job_ids: List[str] = Field(default_factory=list)
    last_evaluated_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "job_alerts"
        indexes = [
            "candidate_id",
            "is_active",
            "created_at",
        ]


# ─── API Schemas ────────────────────────────────────────────────

class JobAlertCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=100)
    keywords: List[str] = Field(default_factory=list)
    tracks: List[str] = Field(default_factory=list)
    min_match_score: int = Field(default=75, ge=40, le=100)
    is_active: bool = Field(default=True)


class JobAlertUpdate(BaseModel):
    title: Optional[str] = None
    keywords: Optional[List[str]] = None
    tracks: Optional[List[str]] = None
    min_match_score: Optional[int] = None
    is_active: Optional[bool] = None


class JobAlertResponse(BaseModel):
    id: str
    candidate_id: str
    title: str
    keywords: List[str]
    tracks: List[str]
    min_match_score: int
    is_active: bool
    matches_count: int
    last_evaluated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class JobAlertPreviewItem(BaseModel):
    id: str
    title: str
    company: Optional[str] = None
    location: Optional[str] = None
    is_india: Optional[bool] = None
    is_worldwide_remote: Optional[bool] = None
    is_freelance: Optional[bool] = None
    source_platform: Optional[str] = None
    estimated_match: int


class JobAlertTestResponse(BaseModel):
    total_matching_jobs: int
    preview_jobs: List[JobAlertPreviewItem]
