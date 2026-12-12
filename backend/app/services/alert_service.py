"""
Service for evaluating candidate job alerts against open and newly ingested jobs.
"""

from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
import re
import logging

from app.models.job import JobDescription, PUBLIC_JOB_FILTER
from app.models.job_alert import JobAlert, JobAlertPreviewItem, JobAlertTestResponse
from app.models.notification import Notification, NotificationType
from app.models.resume import Resume
from app.services.websocket_manager import get_connection_manager, EventType

logger = logging.getLogger(__name__)


def _matches_tracks(job: JobDescription, tracks: List[str]) -> bool:
    """Check if a job matches any of the requested alert tracks."""
    if not tracks:
        return True

    for t in tracks:
        t_clean = t.lower().strip()
        if t_clean in ("india", "india_tech"):
            if getattr(job, "is_india", False):
                return True
            if job.country and job.country.lower() == "in":
                return True
            if job.location and re.search(r"\b(india|bengaluru|bangalore|hyderabad|gurgaon|gurugram|noida|delhi|mumbai|pune|chennai)\b", job.location, re.IGNORECASE):
                return True
        elif t_clean in ("remote", "worldwide_remote"):
            if getattr(job, "is_worldwide_remote", False):
                return True
            if getattr(job, "remote", False):
                return True
            if job.location and re.search(r"\b(remote|worldwide|anywhere|global)\b", job.location, re.IGNORECASE):
                return True
        elif t_clean in ("freelance", "contracts", "contract", "gig"):
            if getattr(job, "is_freelance", False):
                return True
            if job.job_type and job.job_type.lower() in ("contract", "freelance", "part-time", "temporary"):
                return True
            if job.title and re.search(r"\b(contract|freelance|gig)\b", job.title, re.IGNORECASE):
                return True

    return False


def _compute_match_score(job: JobDescription, keywords: List[str], candidate_skills: List[str]) -> int:
    """
    Compute an estimated match percentage (0-100) based on title, skills, and keywords.
    """
    clean_keywords = set(k.lower().strip() for k in keywords if k.strip())
    all_query_terms = set(clean_keywords)
    for s in candidate_skills:
        all_query_terms.add(s.lower().strip())

    if not all_query_terms:
        return 75

    title_text = (job.title or "").lower()
    desc_text = (job.description or "").lower()[:2000]
    job_skills = set(s.lower().strip() for s in (job.required_skills or []))

    hits = 0.0
    term_matches = 0

    for term in all_query_terms:
        matched = False
        if term in title_text:
            hits += 2.0
            matched = True
        elif any(term in js or js in term for js in job_skills):
            hits += 1.5
            matched = True
        elif term in desc_text:
            hits += 1.0
            matched = True

        if matched:
            term_matches += 1

    if term_matches == 0:
        return 0

    term_coverage = term_matches / len(all_query_terms)
    hit_density = min(hits / max(len(all_query_terms) * 1.5, 1.0), 1.0)
    score = int(round((term_coverage * 0.4 + hit_density * 0.6) * 100))

    # Give a baseline boost if job title has direct keyword match
    if clean_keywords and any(k in title_text for k in clean_keywords):
        score = max(score, 80)

    return max(0, min(100, score))


def _get_track_badge(job: JobDescription) -> str:
    """Format short track badge label for notifications."""
    if getattr(job, "is_india", False):
        return "🇮🇳 India Tech"
    if getattr(job, "is_worldwide_remote", False):
        return "🌍 Worldwide Remote"
    if getattr(job, "is_freelance", False):
        return "⚡ Freelance & Gig"
    return "External Role"


class AlertService:
    """Manages candidate job alert evaluations and notification dispatch."""

    async def preview_matches(self, alert: JobAlert, limit: int = 6) -> JobAlertTestResponse:
        """
        Evaluate candidate alert rules against current open job pool for live preview.
        """
        # Fetch open jobs
        query = PUBLIC_JOB_FILTER.copy()
        candidate_skills: List[str] = []

        # Try to fetch candidate skills from primary resume
        if alert.candidate_id:
            try:
                resume = await Resume.find_one({"user_id": alert.candidate_id, "is_primary": True})
                if not resume:
                    resumes = await Resume.find({"user_id": alert.candidate_id}).sort("-uploaded_at").limit(1).to_list()
                    if resumes:
                        resume = resumes[0]
                if resume:
                    parsed = getattr(resume, "parsed_data", None)
                    if parsed and getattr(parsed, "skills", None):
                        candidate_skills = [str(s) for s in parsed.skills if s]
                    elif getattr(resume, "skills", None):
                        candidate_skills = [str(s) for s in resume.skills if s]
            except Exception as e:
                logger.debug("Could not fetch candidate resume skills: %s", e)

        # Pull candidate open jobs from MongoDB
        jobs = await JobDescription.find(query).limit(1000).to_list()

        matching_items: List[JobAlertPreviewItem] = []
        total_matching = 0

        for job in jobs:
            # Check track filter
            if alert.tracks and not _matches_tracks(job, alert.tracks):
                continue

            score = _compute_match_score(job, alert.keywords, candidate_skills)
            if score >= alert.min_match_score:
                total_matching += 1
                if len(matching_items) < limit:
                    matching_items.append(
                        JobAlertPreviewItem(
                            id=str(job.id),
                            title=job.title,
                            company=job.company,
                            location=job.location,
                            is_india=getattr(job, "is_india", False),
                            is_worldwide_remote=getattr(job, "is_worldwide_remote", False),
                            is_freelance=getattr(job, "is_freelance", False),
                            source_platform=getattr(job, "source_platform", "external"),
                            estimated_match=score,
                        )
                    )

        # Sort preview by estimated match descending
        matching_items.sort(key=lambda x: x.estimated_match, reverse=True)

        return JobAlertTestResponse(
            total_matching_jobs=total_matching,
            preview_jobs=matching_items,
        )

    async def evaluate_alerts_for_jobs(self, job_ids: Optional[List[str]] = None, max_notifications_per_alert: int = 3) -> Dict[str, Any]:
        """
        Evaluate all active candidate job alerts against specified jobs (or latest open jobs).
        Dispatches in-app notifications and updates match stats.
        """
        active_alerts = await JobAlert.find({"is_active": True}).to_list()
        if not active_alerts:
            return {"alerts_evaluated": 0, "notifications_created": 0}

        # Load target jobs
        query = PUBLIC_JOB_FILTER.copy()
        if job_ids:
            from beanie import PydanticObjectId
            obj_ids = []
            for jid in job_ids:
                try:
                    obj_ids.append(PydanticObjectId(jid))
                except Exception:
                    pass
            if obj_ids:
                query["_id"] = {"$in": obj_ids}

        jobs = await JobDescription.find(query).sort("-updated_at").limit(600).to_list()
        if not jobs:
            return {"alerts_evaluated": len(active_alerts), "notifications_created": 0}

        manager = get_connection_manager()
        total_notifications = 0

        for alert in active_alerts:
            try:
                candidate_skills: List[str] = []
                if alert.candidate_id:
                    try:
                        resume = await Resume.find_one({"user_id": alert.candidate_id, "is_primary": True})
                        if not resume:
                            resumes = await Resume.find({"user_id": alert.candidate_id}).sort("-uploaded_at").limit(1).to_list()
                            if resumes:
                                resume = resumes[0]
                        if resume:
                            parsed = getattr(resume, "parsed_data", None)
                            if parsed and getattr(parsed, "skills", None):
                                candidate_skills = [str(s) for s in parsed.skills if s]
                            elif getattr(resume, "skills", None):
                                candidate_skills = [str(s) for s in resume.skills if s]
                    except Exception:
                        pass

                alert_notified_set = set(alert.notified_job_ids or [])
                new_notifications_count = 0
                matching_count = 0

                for job in jobs:
                    job_id_str = str(job.id)
                    if alert.tracks and not _matches_tracks(job, alert.tracks):
                        continue

                    score = _compute_match_score(job, alert.keywords, candidate_skills)
                    if score >= alert.min_match_score:
                        matching_count += 1

                        # If not already notified for this job and within throttle limit
                        if job_id_str not in alert_notified_set and new_notifications_count < max_notifications_per_alert:
                            track_label = _get_track_badge(job)
                            company_label = job.company or "Verified Tech Board"
                            
                            notification = Notification(
                                recipient_id=alert.candidate_id,
                                type=NotificationType.JOB_ALERT_MATCH,
                                title=f"🎯 New {score}% Match: {job.title}",
                                message=f"{company_label} posted '{job.title}' ({track_label}) matching your '{alert.title}' alert.",
                                job_id=job_id_str,
                                job_title=job.title,
                            )
                            await notification.insert()

                            # Send realtime event if candidate is connected
                            try:
                                await manager.broadcast_to_user(
                                    alert.candidate_id,
                                    {
                                        "type": "job_alert_match",
                                        "message": notification.message,
                                        "data": {
                                            "notification_db_id": str(notification.id),
                                            "job_id": job_id_str,
                                            "job_title": job.title,
                                            "company": company_label,
                                            "match_score": score,
                                        },
                                        "timestamp": datetime.now(timezone.utc).isoformat(),
                                    },
                                )
                            except Exception as ws_err:
                                logger.debug("Realtime dispatch to %s failed: %s", alert.candidate_id, ws_err)

                            alert_notified_set.add(job_id_str)
                            new_notifications_count += 1
                            total_notifications += 1

                # Update alert metadata (keep latest 200 notified ids to bound size)
                alert.notified_job_ids = list(alert_notified_set)[-200:]
                alert.matches_count = matching_count
                alert.last_evaluated_at = datetime.now(timezone.utc)
                alert.updated_at = datetime.now(timezone.utc)
                await alert.save()

            except Exception as alert_err:
                logger.error("Error evaluating alert %s: %s", alert.id, alert_err)

        logger.info(
            "Alert evaluation complete: %d alerts evaluated, %d notifications created",
            len(active_alerts),
            total_notifications,
        )
        return {
            "alerts_evaluated": len(active_alerts),
            "notifications_created": total_notifications,
        }


alert_service = AlertService()


def get_alert_service() -> AlertService:
    return alert_service
