"""
Candidate routes for job browsing, applications, and profile management.
"""

from fastapi import APIRouter, HTTPException, Depends, Request, status, UploadFile, File, Query
from fastapi.responses import FileResponse
from datetime import datetime, timezone
from typing import Dict, Optional, List
import logging
import os
import re as re_module
import uuid

from app.models.user import User, UserRole, CandidateProfileUpdate
from app.models.job import (
    JobDescription, JobDescriptionResponse, PaginatedJobsFeedResponse,
    ApplicationMode, PUBLIC_JOB_FILTER,
)
from app.services.job_feed import build_job_response, get_paginated_jobs_feed
from app.models.resume import Resume, ResumeVersionResponse
from app.models.application import (
    Application, ApplicationStatus, StatusChange,
    ApplicationCreate, ApplicationResponse, ApplicationListResponse,
    ApplicationStatusUpdate, ApplicationNotesUpdate,
)
from app.models.screening import ScreeningResult
from app.routes.auth import get_current_user, require_candidate
from app.services.resume_parser import get_resume_parser
from app.services.matching import get_matching_service
from app.services.rag import get_rag_service
from app.config import settings
from app.models.notification import Notification, NotificationType
from app.models.job_alert import (
    JobAlert, JobAlertCreate, JobAlertUpdate, JobAlertResponse, JobAlertTestResponse
)
from app.services.alert_service import get_alert_service
from app.services.websocket_manager import get_connection_manager, EventType
from app.limiter import limiter
from app.utils import validate_file_magic
from beanie import PydanticObjectId

logger = logging.getLogger(__name__)

def _sanitize_filename(name: str) -> str:
    """Strip path components and replace unsafe characters."""
    return re_module.sub(r'[^\w.\-]', '_', os.path.basename(name))

def _to_object_ids(str_ids: list) -> list:
    """Convert a list of string IDs to PydanticObjectId, skipping invalid ones."""
    ids = []
    for sid in str_ids:
        try:
            ids.append(PydanticObjectId(sid))
        except Exception:
            pass
    return ids

router = APIRouter()
matching_service = get_matching_service()


async def _resolve_optional_user(request: Request) -> Optional[User]:
    """Resolve authenticated user from Bearer header or cookie without raising on guests."""
    auth_header = request.headers.get("authorization", "")
    bearer_token = auth_header[7:].strip() if auth_header.lower().startswith("bearer ") else ""
    try:
        return await get_current_user(request, token=bearer_token)
    except HTTPException:
        return None


# ==================== Job Browsing ====================

@router.get("/jobs", response_model=List[JobDescriptionResponse])
async def get_open_jobs(
    request: Request,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=200, ge=1, le=1000),
    search: Optional[str] = None,
    job_type: Optional[str] = None,
    location: Optional[str] = None,
    is_india: Optional[bool] = None,
    is_worldwide_remote: Optional[bool] = None,
    is_freelance: Optional[bool] = None,
):
    """
    Get open jobs for candidates to browse. Unauthenticated requests see external jobs only.
    """
    import re as re_module

    current_user = await _resolve_optional_user(request)
    query = PUBLIC_JOB_FILTER.copy()
    external_clause = {
        "$or": [
            {"is_external": True},
            {"source_platform": {"$nin": [None, ""]}},
            {"external_apply_url": {"$nin": [None, ""]}},
        ]
    }
    search_clause = None
    if search:
        search_regex = re_module.escape(search)
        search_clause = {
            "$or": [
                {"title": {"$regex": search_regex, "$options": "i"}},
                {"description": {"$regex": search_regex, "$options": "i"}},
                {"required_skills": {"$elemMatch": {"$regex": search_regex, "$options": "i"}}},
            ]
        }

    if current_user is None and search_clause is not None:
        query["$and"] = [external_clause, search_clause]
    elif current_user is None:
        query.update(external_clause)
    elif search_clause is not None:
        query.update(search_clause)
    
    if job_type:
        query["job_type"] = job_type
    
    if location:
        location_regex = re_module.escape(location)
        query["location"] = {"$regex": location_regex, "$options": "i"}

    if is_india is not None:
        query["is_india"] = is_india

    if is_worldwide_remote is not None:
        query["is_worldwide_remote"] = is_worldwide_remote

    if is_freelance is not None:
        query["is_freelance"] = is_freelance
    
    jobs = await JobDescription.find(query).skip(skip).limit(limit).to_list()
    
    return [build_job_response(job) for job in jobs]


@router.get("/jobs/feed", response_model=PaginatedJobsFeedResponse)
async def get_candidate_jobs_feed(
    request: Request,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=24, ge=1, le=100),
    search: Optional[str] = None,
    quick_filter: str = Query(default="all"),
    source_type: str = Query(default="all"),
    job_type: Optional[str] = None,
    location: Optional[str] = None,
    experience: Optional[str] = None,
    work_mode: str = Query(default="all"),
    salary_range: Optional[str] = None,
    saved_only: bool = False,
    sort_by: str = Query(default="match"),
    skills: Optional[str] = None,
):
    """
    Server-side paginated, faceted, and semantically ranked candidate jobs feed.
    Handles 10,000+ active roles by transferring only the requested page of full descriptions.
    """
    candidate_skills: List[str] = []
    if skills:
        candidate_skills = [s.strip() for s in skills.split(",") if s.strip()]

    saved_set = set()
    applied_set = set()

    # Optional authentication to hydrate personalized saved/applied/skills state
    current_user = await _resolve_optional_user(request)
    external_only = current_user is None
    if external_only:
        source_type = "external"
        saved_only = False
        if quick_filter in {"saved", "applied", "high_match"}:
            quick_filter = "all"

    candidate_title: Optional[str] = None
    candidate_location: Optional[str] = None
    candidate_experience_years: Optional[float] = None
    candidate_bio: Optional[str] = None

    if current_user:
        saved_set = set(current_user.saved_jobs or [])
        apps = await Application.find({"candidate_id": str(current_user.id)}).to_list()
        applied_set = {a.job_id for a in apps if a.job_id}
        candidate_title = getattr(current_user, "title", None)
        candidate_location = getattr(current_user, "location", None)
        candidate_experience_years = getattr(current_user, "experience_years", None)
        candidate_bio = getattr(current_user, "bio", None)

        resume = await Resume.find_one({"user_id": str(current_user.id), "is_primary": True})
        if not resume:
            latest_resumes = await Resume.find({"user_id": str(current_user.id)}).sort("-uploaded_at").limit(1).to_list()
            if latest_resumes:
                resume = latest_resumes[0]

        if not candidate_skills:
            combined = set(current_user.skills or [])
            if resume and getattr(resume, "parsed_data", None):
                parsed_skills = resume.parsed_data.get("skills") if isinstance(resume.parsed_data, dict) else getattr(resume.parsed_data, "skills", None)
                if parsed_skills:
                    combined.update(parsed_skills)
            elif resume and getattr(resume, "skills", None):
                combined.update(resume.skills)
            candidate_skills = list(combined)

        if candidate_experience_years is None and resume and getattr(resume, "parsed_data", None):
            exp_val = resume.parsed_data.get("experience_years") if isinstance(resume.parsed_data, dict) else getattr(resume.parsed_data, "experience_years", None)
            if exp_val is not None:
                try:
                    candidate_experience_years = float(exp_val)
                except (TypeError, ValueError):
                    pass

    return await get_paginated_jobs_feed(
        page=page,
        limit=limit,
        search=search,
        quick_filter=quick_filter,
        source_type=source_type,
        job_type=job_type,
        location=location,
        experience=experience,
        work_mode=work_mode,
        salary_range=salary_range,
        saved_only=saved_only,
        sort_by=sort_by,
        candidate_skills=candidate_skills,
        candidate_title=candidate_title,
        candidate_location=candidate_location,
        candidate_experience_years=candidate_experience_years,
        candidate_bio=candidate_bio,
        saved_job_ids=saved_set,
        applied_job_ids=applied_set,
        external_only=external_only,
    )


@router.get("/jobs/saved")
async def get_saved_jobs(
    current_user: User = Depends(require_candidate),
):
    """
    Get list of saved job IDs for the current candidate.
    """
    return {"saved_jobs": current_user.saved_jobs}


@router.get("/jobs/{job_id}", response_model=JobDescriptionResponse)
async def get_job_detail(job_id: str, request: Request):
    """
    Get detailed information about a specific job.
    Guests may inspect external jobs; HireQ Direct roles require authentication.
    """
    job = await JobDescription.get(job_id)

    if not job or job.status != "open" or not job.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or no longer accepting applications"
        )

    is_external = bool(
        getattr(job, "is_external", False)
        or getattr(job, "source_platform", None)
        or getattr(job, "external_apply_url", None)
    )
    if not is_external:
        current_user = await _resolve_optional_user(request)
        if current_user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sign in to view HireQ Direct roles",
            )

    return build_job_response(job)


# ==================== Job Applications ====================

def _build_application_response(
    application: Application,
    job: Optional[JobDescription],
    score: Optional[float] = None,
    score_visible: bool = True,
    feedback: Optional[str] = None,
    feedback_at: Optional[datetime] = None,
) -> ApplicationResponse:
    """Serialize an Application document along with linked job/external metadata."""
    return ApplicationResponse(
        id=str(application.id),
        candidate_id=application.candidate_id,
        job_id=application.job_id,
        job_title=job.title if job else "Unknown Job",
        company=getattr(job, 'company', None) if job else None,
        resume_id=application.resume_id,
        status=application.status,
        status_history=application.status_history,
        screening_result_id=application.screening_result_id,
        applied_at=application.applied_at,
        updated_at=application.updated_at,
        score=score,
        score_visible=score_visible,
        feedback=feedback,
        feedback_at=feedback_at,
        is_external=bool(getattr(job, 'is_external', False)) if job else str(getattr(application, 'source', '')).startswith('external_'),
        source_platform=getattr(job, 'source_platform', None) if job else None,
        external_apply_url=getattr(job, 'external_apply_url', None) if job else None,
        location=getattr(job, 'location', None) if job else None,
        source=getattr(application, 'source', 'candidate_portal'),
        candidate_notes=getattr(application, 'candidate_notes', None),
    )


@router.post("/jobs/{job_id}/apply", response_model=ApplicationResponse)
async def apply_to_job(
    job_id: str,
    resume_id: Optional[str] = None,
    current_user: User = Depends(require_candidate),
):
    """
    Apply to a job.
    
    Optionally include a resume_id if the candidate has uploaded a resume.
    The application flow depends on the job's application_mode:
    - AUTO_INCLUDE: Automatically screen and include in results
    - REQUIRE_APPROVAL: HR must approve before candidate is screened
    """
    # Check if job exists and is open
    job = await JobDescription.get(job_id)
    if not job or job.status != "open" or not job.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found or no longer accepting applications"
        )
    
    # Check if already applied
    existing = await Application.find_one({
        "candidate_id": str(current_user.id),
        "job_id": job_id
    })
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already applied to this job"
        )
    
    # Get resume - use provided or primary resume 
    resume = None
    if resume_id:
        resume = await Resume.get(resume_id)
        if not resume or resume.user_id != str(current_user.id):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resume not found"
            )
    else:
        # Try to get primary resume first, then fall back to most recent
        resume = await Resume.find_one({
            "user_id": str(current_user.id),
            "is_primary": True
        })
        if not resume:
            # Fall back to most recent resume
            resumes = await Resume.find(
                {"user_id": str(current_user.id)}
            ).sort("-uploaded_at").limit(1).to_list()
            if resumes:
                resume = resumes[0]
        if resume:
            resume_id = str(resume.id)
    
    # Determine initial status based on external vs internal application mode
    is_external = bool(getattr(job, 'is_external', False))
    application_mode = getattr(job, 'application_mode', ApplicationMode.REQUIRE_APPROVAL)

    if is_external:
        initial_status = ApplicationStatus.APPLIED
        is_approved = True
        platform_label = getattr(job, 'source_platform', None) or "Company Site"
        status_note = f"Marked as applied externally via {platform_label}"
        source_value = f"external_{platform_label.lower().replace(' ', '_')}"
    elif application_mode == ApplicationMode.AUTO_INCLUDE:
        initial_status = ApplicationStatus.APPLIED
        is_approved = True
        status_note = "Application submitted - auto-approved for screening"
        source_value = "candidate_portal"
    else:
        initial_status = ApplicationStatus.PENDING_APPROVAL
        is_approved = False
        status_note = "Application submitted - pending HR approval"
        source_value = "candidate_portal"
    
    # Create application
    application = Application(
        candidate_id=str(current_user.id),
        job_id=job_id,
        resume_id=resume_id,
        status=initial_status,
        is_approved_for_screening=is_approved,
        source=source_value,
        status_history=[
            StatusChange(
                to_status=initial_status.value,
                changed_at=datetime.now(timezone.utc),
                note=status_note
            )
        ]
    )
    
    await application.insert()
    
    # Auto-screen only for internal HireQ jobs with AUTO_INCLUDE mode
    screening_result = None
    if not is_external and application_mode == ApplicationMode.AUTO_INCLUDE and resume and resume.is_parsed:
        try:
            # Perform matching for this single candidate
            results = await matching_service.match_candidates([resume], job)
            
            if results and len(results) > 0:
                result = results[0]
                
                # Check if screening result already exists
                existing_screening = await ScreeningResult.find_one(
                    ScreeningResult.job_id == str(job.id),
                    ScreeningResult.resume_id == str(resume.id)
                )
                
                if existing_screening:
                    # Update existing
                    existing_screening.overall_score = result["score"]
                    existing_screening.score_breakdown = result["score_breakdown"]
                    existing_screening.skill_matches = result["skill_matches"]
                    existing_screening.matched_skills_count = result["matched_skills_count"]
                    existing_screening.total_required_skills = len(job.required_skills)
                    existing_screening.recommendation = result["recommendation"]
                    existing_screening.application_id = str(application.id)
                    await existing_screening.save()
                    screening_result = existing_screening
                else:
                    # Create new screening result
                    screening_result = ScreeningResult(
                        user_id=job.user_id,  # HR user who owns the job
                        job_id=str(job.id),
                        resume_id=str(resume.id),
                        overall_score=result["score"],
                        score_breakdown=result["score_breakdown"],
                        skill_matches=result["skill_matches"],
                        matched_skills_count=result["matched_skills_count"],
                        total_required_skills=len(job.required_skills),
                        recommendation=result["recommendation"],
                        application_id=str(application.id),
                    )
                    await screening_result.insert()
                
                # Update application with screening result
                application.screening_result_id = str(screening_result.id)
                application.status = ApplicationStatus.SCREENING
                application.status_history.append(
                    StatusChange(
                        from_status=ApplicationStatus.APPLIED.value,
                        to_status=ApplicationStatus.SCREENING.value,
                        changed_at=datetime.now(timezone.utc),
                        note=f"Auto-screened with score: {result['score']:.1f}"
                    )
                )
                await application.save()
                
                # Update job candidates count
                job.candidates_screened = await ScreeningResult.find(
                    ScreeningResult.job_id == str(job.id)
                ).count()
                await job.save()
                
        except Exception as e:
            logger.warning("Auto-screening failed for application %s: %s", application.id, e)

    # ── Notify the HR user who created this job (internal jobs only) ──
    if not is_external and job.user_id and job.user_id != "system_ingestion":
        try:
            candidate_name = current_user.name or current_user.email
            
            if application_mode == ApplicationMode.AUTO_INCLUDE:
                notification_type = NotificationType.NEW_APPLICATION
                notification_title = "New Candidate Screened"
                if screening_result:
                    notification_message = f"{candidate_name} applied for {job.title} and was auto-screened (Score: {screening_result.overall_score:.1f})"
                else:
                    notification_message = f"{candidate_name} applied for {job.title} (auto-included)"
            else:
                notification_type = NotificationType.APPLICATION_APPROVAL_REQUIRED
                notification_title = "Application Needs Approval"
                notification_message = f"{candidate_name} applied for {job.title}. Review and approve to include in screening."
            
            notification = Notification(
                recipient_id=job.user_id,
                type=notification_type,
                title=notification_title,
                message=notification_message,
                job_id=job_id,
                application_id=str(application.id),
                candidate_id=str(current_user.id),
                candidate_name=candidate_name,
                job_title=job.title,
            )
            await notification.insert()

            # Real-time push via WebSocket
            ws_manager = get_connection_manager()
            await ws_manager.broadcast_event(
                EventType.NEW_APPLICATION,
                {
                    "notification_id": str(notification.id),
                    "candidate_name": candidate_name,
                    "job_title": job.title,
                    "job_id": job_id,
                    "application_id": str(application.id),
                    "requires_approval": application_mode == ApplicationMode.REQUIRE_APPROVAL,
                    "score": screening_result.overall_score if screening_result else None,
                },
                user_id=job.user_id,  # Only send to the HR who owns this job
            )
        except Exception as e:
            # Don't fail the application if notification fails
            logger.warning("Failed to send application notification: %s", e)

    return _build_application_response(application, job)


@router.delete("/jobs/{job_id}/apply")
async def unmark_job_applied(
    job_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Remove/unmark a tracked application by job ID (primarily for toggling external applications).
    """
    existing = await Application.find_one({
        "candidate_id": str(current_user.id),
        "job_id": job_id
    })
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application tracking record not found"
        )

    if existing.screening_result_id:
        screening = await ScreeningResult.get(existing.screening_result_id)
        if screening:
            await screening.delete()

    await existing.delete()
    return {"message": "Application tracking removed", "job_id": job_id}


@router.get("/applications", response_model=ApplicationListResponse)
async def get_my_applications(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    sort: Optional[str] = Query(default="newest"),
    current_user: User = Depends(require_candidate),
):
    """
    Get applications for the current candidate with server-side filtering, sorting, and pagination.
    """
    all_apps = await Application.find({"candidate_id": str(current_user.id)}).sort("-applied_at").to_list()

    status_counts: Dict[str, int] = {}
    for app in all_apps:
        st_val = app.status.value if hasattr(app.status, "value") else str(app.status)
        status_counts[st_val] = status_counts.get(st_val, 0) + 1

    # Batch-fetch all referenced jobs so cross-page search & company sorting work accurately
    job_ids = list({app.job_id for app in all_apps if app.job_id})
    if job_ids:
        jobs_list = await JobDescription.find({"_id": {"$in": _to_object_ids(job_ids)}}).to_list()
        job_map = {str(j.id): j for j in jobs_list}
    else:
        job_map = {}

    filtered_apps = []
    search_q = (search or "").strip().lower()
    normalized_status = (status_filter or "").strip().lower()

    for app in all_apps:
        st_val = app.status.value if hasattr(app.status, "value") else str(app.status)
        if normalized_status and st_val != normalized_status:
            continue
        job = job_map.get(app.job_id)
        title = ((job.title if job else None) or getattr(app, "job_title", None) or "").lower()
        company = ((job.company if job else None) or getattr(app, "company", None) or "").lower()
        if search_q and search_q not in title and search_q not in company:
            continue
        filtered_apps.append((app, job, title, company, st_val))

    stage_order = {
        "offer": 1,
        "hired": 2,
        "interview": 3,
        "screening": 4,
        "applied": 5,
        "withdrawn": 6,
        "rejected": 7,
    }
    if sort == "oldest":
        filtered_apps.sort(key=lambda item: item[0].applied_at or datetime.min.replace(tzinfo=timezone.utc))
    elif sort == "company":
        filtered_apps.sort(key=lambda item: item[3])
    elif sort == "active":
        filtered_apps.sort(
            key=lambda item: (
                stage_order.get(item[4], 99),
                -(item[0].applied_at.timestamp() if item[0].applied_at else 0.0),
            )
        )

    total_count = len(filtered_apps)
    page_slice = filtered_apps[skip : skip + limit]
    applications = [item[0] for item in page_slice]

    # Batch-fetch screening results for current page slice only
    screening_ids = list({app.screening_result_id for app in applications if app.screening_result_id})
    if screening_ids:
        sr_list = await ScreeningResult.find({"_id": {"$in": _to_object_ids(screening_ids)}}).to_list()
        sr_map = {str(sr.id): sr for sr in sr_list}
    else:
        sr_map = {}

    result = []
    for app in applications:
        job = job_map.get(app.job_id)

        score = None
        score_visible = True
        feedback = None
        feedback_at = None

        if app.screening_result_id:
            screening = sr_map.get(app.screening_result_id)
            if screening:
                score_visible = screening.score_visible_to_candidate
                if score_visible:
                    score = screening.overall_score
                feedback = screening.candidate_feedback
                feedback_at = screening.feedback_sent_at

        result.append(_build_application_response(
            app,
            job,
            score=score,
            score_visible=score_visible,
            feedback=feedback,
            feedback_at=feedback_at,
        ))

    return ApplicationListResponse(
        applications=result,
        total=total_count,
        status_counts=status_counts,
    )


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
async def get_application_detail(
    application_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Get detailed information about a specific application.
    """
    application = await Application.get(application_id)
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Verify ownership
    if application.candidate_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own applications"
        )
    
    job = await JobDescription.get(application.job_id)
    
    # Get screening result if available
    score = None
    score_visible = True
    feedback = None
    feedback_at = None
    
    if application.screening_result_id:
        screening = await ScreeningResult.get(application.screening_result_id)
        if screening:
            score_visible = screening.score_visible_to_candidate
            if score_visible:
                score = screening.overall_score
            feedback = screening.candidate_feedback
            feedback_at = screening.feedback_sent_at
    
    return _build_application_response(
        application,
        job,
        score=score,
        score_visible=score_visible,
        feedback=feedback,
        feedback_at=feedback_at,
    )


@router.patch("/applications/{application_id}/status", response_model=ApplicationResponse)
async def update_external_application_status(
    application_id: str,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(require_candidate),
):
    """
    Allow candidates to self-track pipeline progression for external job applications.
    """
    application = await Application.get(application_id)
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    if application.candidate_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own applications")

    job = await JobDescription.get(application.job_id) if application.job_id else None
    is_external = (bool(getattr(job, "is_external", False)) if job else False) or str(
        getattr(application, "source", "")
    ).startswith("external_")

    if not is_external:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Status updates are managed by the hiring team for internal positions",
        )

    allowed_statuses = {
        ApplicationStatus.APPLIED,
        ApplicationStatus.SCREENING,
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.OFFER,
        ApplicationStatus.HIRED,
        ApplicationStatus.REJECTED,
    }
    if payload.status not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid stage for self-tracked external application",
        )

    prev_status = application.status.value if hasattr(application.status, "value") else str(application.status)
    next_status = payload.status.value

    if prev_status != next_status or payload.note:
        application.status = payload.status
        application.updated_at = datetime.now(timezone.utc)
        application.status_history.append(
            StatusChange(
                from_status=prev_status,
                to_status=next_status,
                changed_at=datetime.now(timezone.utc),
                changed_by=str(current_user.id),
                note=payload.note or f"Updated self-tracked stage to {next_status}",
            )
        )
        await application.save()

    return _build_application_response(application, job)


@router.patch("/applications/{application_id}/notes", response_model=ApplicationResponse)
async def update_application_notes(
    application_id: str,
    payload: ApplicationNotesUpdate,
    current_user: User = Depends(require_candidate),
):
    """Save candidate's private notes for their own application."""
    application = await Application.get(application_id)
    if not application:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    if application.candidate_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own applications")

    application.candidate_notes = payload.notes
    application.updated_at = datetime.now(timezone.utc)
    await application.save()

    job = await JobDescription.get(application.job_id) if application.job_id else None
    return _build_application_response(application, job)


@router.post("/applications/{application_id}/withdraw")
async def withdraw_application(
    application_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Withdraw an application.
    
    This permanently deletes the application and any associated
    screening result from the database.
    """
    application = await Application.get(application_id)
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Verify ownership
    if application.candidate_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only withdraw your own applications"
        )
    
    # Check if can be withdrawn (hired cannot be withdrawn)
    if application.status == ApplicationStatus.HIRED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This application cannot be withdrawn"
        )
    
    # Delete associated screening result if exists
    if application.screening_result_id:
        screening = await ScreeningResult.get(application.screening_result_id)
        if screening:
            await screening.delete()
    
    # Delete the application record
    await application.delete()
    
    return {"message": "Application withdrawn and deleted successfully"}


@router.delete("/applications/{application_id}")
async def delete_application(
    application_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Delete an application permanently.
    
    Removes the application and any associated screening result.
    """
    application = await Application.get(application_id)
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    # Verify ownership
    if application.candidate_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own applications"
        )
    
    # Delete associated screening result if exists
    if application.screening_result_id:
        screening = await ScreeningResult.get(application.screening_result_id)
        if screening:
            await screening.delete()
    
    # Delete the application record
    await application.delete()
    
    return {"message": "Application deleted successfully"}


# ==================== Resume Management ====================

ALLOWED_RESUME_EXTENSIONS = {".pdf", ".docx"}
MAX_RESUME_VERSIONS = 3


def _get_resume_upload_dir() -> str:
    """Resolve absolute directory for storing uploaded resume files."""
    base_dir = settings.UPLOAD_DIR
    if not os.path.isabs(base_dir):
        backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        base_dir = os.path.join(backend_root, base_dir)
    upload_dir = os.path.join(base_dir, "resumes")
    os.makedirs(upload_dir, exist_ok=True)
    return upload_dir


def _resolve_resume_file_path(stored_path: Optional[str]) -> Optional[str]:
    """Resolve stored file path across absolute, relative, and upload-dir locations."""
    if not stored_path:
        return None
    if os.path.exists(stored_path):
        return stored_path
    backend_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    rel_candidate = os.path.join(backend_root, stored_path)
    if os.path.exists(rel_candidate):
        return rel_candidate
    basename_candidate = os.path.join(_get_resume_upload_dir(), os.path.basename(stored_path))
    if os.path.exists(basename_candidate):
        return basename_candidate
    return None


async def _index_resume_safely(resume: Resume) -> None:
    """Best-effort index of a resume into ChromaDB RAG without blocking upload."""
    try:
        rag = get_rag_service()
        await rag._initialize()
        if rag.is_available():
            await rag.index_resume(
                str(resume.id),
                {
                    "parsed_data": resume.parsed_data.model_dump() if resume.parsed_data else {},
                    "raw_text": resume.raw_text or "",
                },
            )
    except Exception as exc:
        logger.warning("Failed to index resume %s in RAG: %s", resume.id, exc)


async def _save_and_parse_candidate_resume(
    file: UploadFile, user_id: str, max_mb: int = 10
):
    """Validate, persist, and parse an uploaded candidate PDF/DOCX resume."""
    file_ext = os.path.splitext(file.filename or "")[1].lower()
    if file_ext not in ALLOWED_RESUME_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Allowed formats: PDF, DOCX.",
        )

    content = await file.read()
    if len(content) > max_mb * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds {max_mb}MB limit",
        )

    if not validate_file_magic(content, file_ext):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the expected format",
        )

    upload_dir = _get_resume_upload_dir()
    unique_id = uuid.uuid4().hex[:8]
    safe_filename = f"{user_id}_{unique_id}_{_sanitize_filename(file.filename or 'resume' + file_ext)}"
    file_path = os.path.join(upload_dir, safe_filename)

    with open(file_path, "wb") as f:
        f.write(content)

    parser = get_resume_parser()
    try:
        parsed_data, raw_text, layout_metadata, low_confidence, warnings = (
            await parser.parse_resume_with_metadata(file_path)
        )
    except Exception as exc:
        if os.path.exists(file_path):
            os.remove(file_path)
        logger.warning("Resume parse failed for user %s: %s", user_id, exc)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to parse resume. Please ensure the file is a readable PDF or DOCX.",
        )

    return file_path, len(content), parsed_data, raw_text, layout_metadata, low_confidence, warnings


def _serialize_resume_version(r: Resume) -> ResumeVersionResponse:
    return ResumeVersionResponse(
        id=str(r.id),
        file_name=r.file_name,
        file_size=r.file_size,
        version_label=r.version_label,
        is_primary=r.is_primary,
        version_number=r.version_number,
        parsed_data=r.parsed_data,
        is_parsed=r.is_parsed,
        low_resume_confidence=getattr(r, "low_resume_confidence", False),
        confidence_warnings=getattr(r, "confidence_warnings", []) or [],
        layout_metadata=getattr(r, "layout_metadata", {}) or {},
        created_at=r.created_at,
        updated_at=r.updated_at,
    )


@router.get("/resume")
async def get_my_resume(
    current_user: User = Depends(require_candidate),
):
    """
    Get the candidate's active/primary resume (prioritizing is_primary=True).
    """
    uid = str(current_user.id)
    resume = await Resume.find_one({"user_id": uid, "is_primary": True})
    if not resume:
        recent = await Resume.find({"user_id": uid}).sort("-updated_at").limit(1).to_list()
        resume = recent[0] if recent else None

    if not resume:
        resume = await Resume.find_one({"parsed_data.email": current_user.email})

    if not resume:
        return {"message": "No resume found", "resume": None}

    return {
        "message": "Resume found",
        "resume": _serialize_resume_version(resume).model_dump(),
    }


@router.post("/resume")
@limiter.limit("5/minute")
async def upload_my_resume(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(require_candidate),
):
    """
    Upload or update the candidate's primary resume.
    """
    file_path, file_size, parsed_data, raw_text, layout_meta, low_conf, warnings = (
        await _save_and_parse_candidate_resume(file, str(current_user.id), max_mb=5)
    )

    uid = str(current_user.id)
    existing_resume = await Resume.find_one({"user_id": uid, "is_primary": True})
    if not existing_resume:
        existing_resume = await Resume.find_one({"user_id": uid})

    if existing_resume:
        old_path = _resolve_resume_file_path(existing_resume.file_path)
        if old_path and old_path != file_path and os.path.exists(old_path):
            os.remove(old_path)
        existing_resume.file_name = file.filename
        existing_resume.file_path = file_path
        existing_resume.file_size = file_size
        existing_resume.file_type = file.content_type or "application/octet-stream"
        existing_resume.parsed_data = parsed_data
        existing_resume.raw_text = raw_text
        existing_resume.is_parsed = True
        existing_resume.parse_error = None
        existing_resume.low_resume_confidence = low_conf
        existing_resume.confidence_warnings = warnings
        existing_resume.layout_metadata = layout_meta
        existing_resume.updated_at = datetime.now(timezone.utc)
        await existing_resume.save()
        resume = existing_resume
    else:
        resume = Resume(
            user_id=uid,
            file_name=file.filename,
            file_path=file_path,
            file_size=file_size,
            file_type=file.content_type or "application/octet-stream",
            parsed_data=parsed_data,
            raw_text=raw_text,
            is_parsed=True,
            is_primary=True,
            low_resume_confidence=low_conf,
            confidence_warnings=warnings,
            layout_metadata=layout_meta,
        )
        await resume.insert()

    await _index_resume_safely(resume)

    return {
        "message": "Resume uploaded successfully",
        "resume": _serialize_resume_version(resume).model_dump(),
    }


# ==================== Multi-Version Resume Management ====================


@router.get("/resumes", response_model=List[ResumeVersionResponse])
async def get_all_my_resumes(
    current_user: User = Depends(require_candidate),
):
    """
    Get all resume versions for the candidate (up to 3).
    """
    resumes = await Resume.find({"user_id": str(current_user.id)}).sort("version_number").to_list()
    return [_serialize_resume_version(r) for r in resumes]


@router.post("/resumes", response_model=ResumeVersionResponse)
@limiter.limit("5/minute")
async def upload_resume_version(
    request: Request,
    file: UploadFile = File(...),
    version_label: Optional[str] = None,
    current_user: User = Depends(require_candidate),
):
    """
    Upload a new resume version. Candidates can have up to 3 versions.
    The first uploaded resume is automatically set as primary.
    """
    uid = str(current_user.id)
    existing_resumes = await Resume.find({"user_id": uid}).to_list()

    if len(existing_resumes) >= MAX_RESUME_VERSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum {MAX_RESUME_VERSIONS} resume versions allowed. Replace or delete one first.",
        )

    file_path, file_size, parsed_data, raw_text, layout_meta, low_conf, warnings = (
        await _save_and_parse_candidate_resume(file, uid, max_mb=10)
    )

    next_version = max([r.version_number for r in existing_resumes], default=0) + 1
    is_primary = len(existing_resumes) == 0

    resume = Resume(
        user_id=uid,
        file_name=file.filename,
        file_path=file_path,
        file_size=file_size,
        file_type=file.content_type or "application/octet-stream",
        parsed_data=parsed_data,
        raw_text=raw_text,
        is_parsed=True,
        version_label=version_label,
        is_primary=is_primary,
        version_number=next_version,
        low_resume_confidence=low_conf,
        confidence_warnings=warnings,
        layout_metadata=layout_meta,
    )
    await resume.insert()
    await _index_resume_safely(resume)

    return _serialize_resume_version(resume)


@router.put("/resumes/{resume_id}/replace", response_model=ResumeVersionResponse)
@limiter.limit("5/minute")
async def replace_resume_version(
    request: Request,
    resume_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(require_candidate),
):
    """
    Replace the document inside an existing resume version slot without exceeding the version limit.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only modify your own resumes")

    file_path, file_size, parsed_data, raw_text, layout_meta, low_conf, warnings = (
        await _save_and_parse_candidate_resume(file, str(current_user.id), max_mb=10)
    )

    old_path = _resolve_resume_file_path(resume.file_path)
    if old_path and old_path != file_path and os.path.exists(old_path):
        os.remove(old_path)

    resume.file_name = file.filename
    resume.file_path = file_path
    resume.file_size = file_size
    resume.file_type = file.content_type or "application/octet-stream"
    resume.parsed_data = parsed_data
    resume.raw_text = raw_text
    resume.is_parsed = True
    resume.parse_error = None
    resume.low_resume_confidence = low_conf
    resume.confidence_warnings = warnings
    resume.layout_metadata = layout_meta
    resume.updated_at = datetime.now(timezone.utc)
    await resume.save()

    await _index_resume_safely(resume)
    return _serialize_resume_version(resume)


@router.put("/resumes/{resume_id}/set-primary")
async def set_resume_as_primary(
    resume_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Set a resume version as the primary (active) resume for applications.
    """
    resume = await Resume.get(resume_id)
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )
    
    if resume.user_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only modify your own resumes"
        )
    
    # Unset current primary
    await Resume.find({"user_id": str(current_user.id), "is_primary": True}).update(
        {"$set": {"is_primary": False, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Set new primary
    resume.is_primary = True
    resume.updated_at = datetime.now(timezone.utc)
    await resume.save()
    
    return {
        "message": "Resume set as primary successfully",
        "resume_id": str(resume.id)
    }


@router.put("/resumes/{resume_id}")
async def update_resume_version(
    resume_id: str,
    version_label: Optional[str] = None,
    current_user: User = Depends(require_candidate),
):
    """
    Update a resume version's label/metadata.
    """
    resume = await Resume.get(resume_id)
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )
    
    if resume.user_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only modify your own resumes"
        )
    
    if version_label is not None:
        resume.version_label = version_label
    
    resume.updated_at = datetime.now(timezone.utc)
    await resume.save()
    
    return {
        "message": "Resume updated successfully",
        "resume": {
            "id": str(resume.id),
            "version_label": resume.version_label,
        }
    }


@router.delete("/resumes/{resume_id}")
async def delete_resume_version(
    resume_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Delete a resume version. Cannot delete if it's the only resume.
    If deleting the primary, another version becomes primary automatically.
    """
    resume = await Resume.get(resume_id)
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )
    
    if resume.user_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own resumes"
        )
    
    # Check if it's the only resume
    resume_count = await Resume.find({"user_id": str(current_user.id)}).count()
    
    if resume_count <= 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your only resume. Upload a new version first."
        )
    
    was_primary = resume.is_primary
    
    # Delete file from disk if present
    resolved = _resolve_resume_file_path(resume.file_path)
    if resolved and os.path.exists(resolved):
        os.remove(resolved)
    
    await resume.delete()

    try:
        rag = get_rag_service()
        await rag._initialize()
        await rag.remove_resume(resume_id)
    except Exception:
        pass
    
    # If was primary, set another resume as primary
    if was_primary:
        other_resume = await Resume.find_one({"user_id": str(current_user.id)})
        if other_resume:
            other_resume.is_primary = True
            other_resume.updated_at = datetime.now(timezone.utc)
            await other_resume.save()
    
    return {"message": "Resume deleted successfully"}


@router.get("/resumes/{resume_id}/download")
async def download_candidate_resume(
    resume_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Download a resume file for viewing.
    Returns the PDF or DOCX file that was originally uploaded.
    """
    resume = await Resume.get(resume_id)
    
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )
    
    if resume.user_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own resumes"
        )
    
    resolved_path = _resolve_resume_file_path(resume.file_path)
    if not resolved_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Original document file is no longer available on disk. Please replace this version to re-upload the file.",
        )
    
    # Determine media type based on file extension
    ext = os.path.splitext(resolved_path)[1].lower()
    media_type = "application/pdf" if ext == ".pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    
    return FileResponse(
        path=resolved_path,
        filename=resume.file_name,
        media_type=media_type
    )


# ==================== Dashboard Stats ====================

@router.get("/dashboard/stats")
async def get_dashboard_stats(
    current_user: User = Depends(require_candidate),
):
    """
    Get aggregated dashboard statistics for the current candidate.
    Returns counts by application status plus upcoming interviews.
    """
    candidate_id = str(current_user.id)
    
    # Count applications by status using aggregation
    all_apps = await Application.find(
        {"candidate_id": candidate_id}
    ).to_list()

    total = len(all_apps)
    counts = {
        "applied": 0,
        "screening": 0,
        "interview": 0,
        "offer": 0,
        "hired": 0,
        "rejected": 0,
    }
    
    upcoming_interviews = []
    
    # Collect job_ids for interview-stage apps to batch-fetch
    interview_app_job_ids = []
    for app in all_apps:
        status_val = app.status.value if hasattr(app.status, 'value') else str(app.status)
        if status_val in counts:
            counts[status_val] += 1
        if status_val == "interview" and app.job_id:
            interview_app_job_ids.append(app.job_id)
    
    # Batch-fetch jobs for interview-stage applications
    if interview_app_job_ids:
        jobs_list = await JobDescription.find({"_id": {"$in": _to_object_ids(list(set(interview_app_job_ids)))}}).to_list()
        job_map = {str(j.id): j for j in jobs_list}
    else:
        job_map = {}
    
    for app in all_apps:
        status_val = app.status.value if hasattr(app.status, 'value') else str(app.status)
        
        # Collect apps in interview stage for "upcoming interviews"
        if status_val == "interview":
            # Try to get job title from batch-fetched map
            job_title = app.job_title if hasattr(app, 'job_title') and app.job_title else None
            company = app.company if hasattr(app, 'company') and app.company else None
            if not job_title and app.job_id:
                job = job_map.get(app.job_id)
                if job:
                    job_title = job.title
                    company = job.company
            
            upcoming_interviews.append({
                "application_id": str(app.id),
                "job_id": app.job_id,
                "job_title": job_title or "Unknown Position",
                "company": company,
                "applied_at": app.applied_at.isoformat() if app.applied_at else None,
                "updated_at": app.updated_at.isoformat() if app.updated_at else None,
            })

    return {
        "total": total,
        "pending": counts["applied"],
        "screening": counts["screening"],
        "interview": counts["interview"],
        "offers": counts["offer"],
        "hired": counts["hired"],
        "rejected": counts["rejected"],
        "upcoming_interviews": upcoming_interviews,
    }


# ==================== Profile ====================

_VALID_AVAILABILITY = {"active", "open", "unavailable"}
_VALID_MODALITY = {"remote", "hybrid", "onsite"}
_VALID_NOTICE = {"immediate", "2weeks", "30days", "exploring"}


def _normalize_slug(raw: str) -> str:
    cleaned = re_module.sub(r"[^a-z0-9]+", "-", (raw or "").lower().strip()).strip("-")
    return cleaned or "candidate"


async def _ensure_unique_slug(base_slug: str, user_id: PydanticObjectId) -> str:
    candidate = _normalize_slug(base_slug)
    existing = await User.find_one({"public_slug": candidate, "_id": {"$ne": user_id}})
    if not existing:
        return candidate
    suffix = str(user_id)[-6:]
    return f"{candidate}-{suffix}"


def _build_profile_user_dict(user: User, include_private: bool = True) -> dict:
    payload = {
        "name": user.name,
        "location": user.location,
        "title": user.title,
        "bio": user.bio,
        "website": user.website,
        "linkedin": user.linkedin,
        "github": user.github,
        "experience_years": user.experience_years,
        "education": user.education,
        "skills": user.skills or [],
        "availability_status": getattr(user, "availability_status", "active") or "active",
        "work_modality": getattr(user, "work_modality", "remote") or "remote",
        "open_to_relocate": getattr(user, "open_to_relocate", True),
        "notice_period": getattr(user, "notice_period", "2weeks") or "2weeks",
        "is_public_profile": bool(getattr(user, "is_public_profile", False)),
        "public_slug": getattr(user, "public_slug", None),
    }
    if include_private:
        payload.update({
            "id": str(user.id),
            "email": user.email,
            "phone": user.phone,
            "target_compensation": getattr(user, "target_compensation", None),
            "created_at": user.created_at,
        })
    return payload


@router.get("/profile")
async def get_profile(
    current_user: User = Depends(require_candidate),
):
    """Get the candidate's profile and application stats."""
    total_applications = await Application.find(
        {"candidate_id": str(current_user.id)}
    ).count()

    pending_applications = await Application.find({
        "candidate_id": str(current_user.id),
        "status": {"$in": [
            ApplicationStatus.APPLIED.value,
            ApplicationStatus.SCREENING.value,
            ApplicationStatus.INTERVIEW.value
        ]}
    }).count()

    return {
        "user": _build_profile_user_dict(current_user, include_private=True),
        "stats": {
            "total_applications": total_applications,
            "pending_applications": pending_applications,
        }
    }


@router.put("/profile")
async def update_profile(
    data: CandidateProfileUpdate,
    current_user: User = Depends(require_candidate),
):
    """Update the candidate's profile, career preferences, and public share settings."""
    for field in (
        "name", "phone", "location", "title", "bio",
        "website", "linkedin", "github", "experience_years",
        "education", "skills", "target_compensation",
    ):
        val = getattr(data, field)
        if val is not None:
            setattr(current_user, field, val)

    if data.availability_status is not None:
        val = data.availability_status.strip().lower()
        if val not in _VALID_AVAILABILITY:
            raise HTTPException(status_code=400, detail="Invalid availability_status")
        current_user.availability_status = val

    if data.work_modality is not None:
        val = data.work_modality.strip().lower()
        if val not in _VALID_MODALITY:
            raise HTTPException(status_code=400, detail="Invalid work_modality")
        current_user.work_modality = val

    if data.open_to_relocate is not None:
        current_user.open_to_relocate = bool(data.open_to_relocate)

    if data.notice_period is not None:
        val = data.notice_period.strip().lower()
        if val not in _VALID_NOTICE:
            raise HTTPException(status_code=400, detail="Invalid notice_period")
        current_user.notice_period = val

    if data.public_slug is not None:
        norm = _normalize_slug(data.public_slug)
        collision = await User.find_one({"public_slug": norm, "_id": {"$ne": current_user.id}})
        if collision:
            raise HTTPException(status_code=409, detail="This public profile URL slug is already taken")
        current_user.public_slug = norm

    if data.is_public_profile is not None:
        current_user.is_public_profile = bool(data.is_public_profile)
        if current_user.is_public_profile and not current_user.public_slug:
            current_user.public_slug = await _ensure_unique_slug(current_user.name, current_user.id)

    current_user.updated_at = datetime.now(timezone.utc)
    await current_user.save()

    return {
        "message": "Profile updated successfully",
        "user": _build_profile_user_dict(current_user, include_private=True),
    }


@router.get("/public/{slug}")
async def get_public_candidate_profile(slug: str):
    """Read-only public candidate profile (strictly opt-in; omits PII like email and phone)."""
    clean_slug = _normalize_slug(slug)
    user = await User.find_one({
        "public_slug": clean_slug,
        "role": UserRole.CANDIDATE,
        "is_public_profile": True,
    })
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Public candidate profile not found",
        )
    return _build_profile_user_dict(user, include_private=False)


# ==================== Saved / Bookmarked Jobs ====================

@router.post("/jobs/{job_id}/save")
async def save_job(
    job_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Save/bookmark a job for later.
    """
    job = await JobDescription.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if job_id not in current_user.saved_jobs:
        current_user.saved_jobs.append(job_id)
        current_user.updated_at = datetime.now(timezone.utc)
        await current_user.save()

    return {"message": "Job saved", "saved_jobs": current_user.saved_jobs}


@router.delete("/jobs/{job_id}/save")
async def unsave_job(
    job_id: str,
    current_user: User = Depends(require_candidate),
):
    """
    Remove a saved/bookmarked job.
    """
    if job_id in current_user.saved_jobs:
        current_user.saved_jobs.remove(job_id)
        current_user.updated_at = datetime.now(timezone.utc)
        await current_user.save()

    return {"message": "Job unsaved", "saved_jobs": current_user.saved_jobs}


@router.get("/sync-status")
async def get_candidate_job_sync_status(
    current_user: User = Depends(require_candidate),
):
    """
    Retrieve real-time health and volume metrics for the external job ingestion pipeline.
    """
    try:
        from app.services.job_ingestion import job_ingestion_service
    except ImportError:
        from backend.app.services.job_ingestion import job_ingestion_service

    result = await job_ingestion_service.get_sync_status()
    return result


# ==================== Job Alerts ====================

@router.get("/alerts", response_model=List[JobAlertResponse])
async def get_candidate_job_alerts(
    current_user: User = Depends(require_candidate),
):
    """List all job alert subscriptions for the current candidate."""
    alerts = await JobAlert.find({"candidate_id": str(current_user.id)}).sort("-created_at").to_list()
    return [
        JobAlertResponse(
            id=str(a.id),
            candidate_id=a.candidate_id,
            title=a.title,
            keywords=a.keywords,
            tracks=a.tracks,
            min_match_score=a.min_match_score,
            is_active=a.is_active,
            matches_count=a.matches_count,
            last_evaluated_at=a.last_evaluated_at,
            created_at=a.created_at,
            updated_at=a.updated_at,
        )
        for a in alerts
    ]


@router.post("/alerts", response_model=JobAlertResponse)
async def create_candidate_job_alert(
    payload: JobAlertCreate,
    current_user: User = Depends(require_candidate),
):
    """Create a new job alert subscription for candidate."""
    existing_count = await JobAlert.find({"candidate_id": str(current_user.id)}).count()
    if existing_count >= 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum limit of 10 active job alerts reached. Please remove an older alert."
        )

    alert = JobAlert(
        candidate_id=str(current_user.id),
        email=current_user.email,
        title=payload.title,
        keywords=payload.keywords,
        tracks=payload.tracks,
        min_match_score=payload.min_match_score,
        is_active=payload.is_active,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc),
    )
    await alert.insert()

    alert_service = get_alert_service()
    try:
        preview = await alert_service.preview_matches(alert, limit=50)
        alert.matches_count = preview.total_matching_jobs
        alert.notified_job_ids = [pj.id for pj in preview.preview_jobs]
        alert.last_evaluated_at = datetime.now(timezone.utc)
        await alert.save()

        # Deliver 1 welcome notification confirming the alert is live
        first_job = preview.preview_jobs[0] if preview.preview_jobs else None
        welcome_notif = Notification(
            recipient_id=str(current_user.id),
            type=NotificationType.JOB_ALERT_MATCH,
            title=f"🎯 Job Alert Active: {alert.title}",
            message=f"Found {preview.total_matching_jobs} matching roles ready to browse in your candidate feed.",
            job_id=first_job.id if first_job else None,
            job_title=first_job.title if first_job else None,
        )
        await welcome_notif.insert()
    except Exception as e:
        logger.warning("Initial alert eval warning: %s", e)

    return JobAlertResponse(
        id=str(alert.id),
        candidate_id=alert.candidate_id,
        title=alert.title,
        keywords=alert.keywords,
        tracks=alert.tracks,
        min_match_score=alert.min_match_score,
        is_active=alert.is_active,
        matches_count=alert.matches_count,
        last_evaluated_at=alert.last_evaluated_at,
        created_at=alert.created_at,
        updated_at=alert.updated_at,
    )


@router.put("/alerts/{alert_id}", response_model=JobAlertResponse)
async def update_candidate_job_alert(
    alert_id: str,
    payload: JobAlertUpdate,
    current_user: User = Depends(require_candidate),
):
    """Update or toggle a candidate job alert."""
    alert = await JobAlert.get(alert_id)
    if not alert or alert.candidate_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job alert not found")

    if payload.title is not None:
        alert.title = payload.title
    if payload.keywords is not None:
        alert.keywords = payload.keywords
    if payload.tracks is not None:
        alert.tracks = payload.tracks
    if payload.min_match_score is not None:
        alert.min_match_score = payload.min_match_score
    if payload.is_active is not None:
        alert.is_active = payload.is_active

    alert.updated_at = datetime.now(timezone.utc)
    await alert.save()

    return JobAlertResponse(
        id=str(alert.id),
        candidate_id=alert.candidate_id,
        title=alert.title,
        keywords=alert.keywords,
        tracks=alert.tracks,
        min_match_score=alert.min_match_score,
        is_active=alert.is_active,
        matches_count=alert.matches_count,
        last_evaluated_at=alert.last_evaluated_at,
        created_at=alert.created_at,
        updated_at=alert.updated_at,
    )


@router.delete("/alerts/{alert_id}")
async def delete_candidate_job_alert(
    alert_id: str,
    current_user: User = Depends(require_candidate),
):
    """Delete a candidate job alert."""
    alert = await JobAlert.get(alert_id)
    if not alert or alert.candidate_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job alert not found")

    await alert.delete()
    return {"message": "Job alert removed successfully"}


@router.post("/alerts/{alert_id}/test", response_model=JobAlertTestResponse)
async def test_candidate_job_alert(
    alert_id: str,
    current_user: User = Depends(require_candidate),
):
    """Test an existing candidate job alert against live pool."""
    alert = await JobAlert.get(alert_id)
    if not alert or alert.candidate_id != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job alert not found")

    alert_service = get_alert_service()
    result = await alert_service.preview_matches(alert, limit=6)
    alert.matches_count = result.total_matching_jobs
    alert.last_evaluated_at = datetime.now(timezone.utc)
    await alert.save()
    return result


@router.post("/alerts/preview", response_model=JobAlertTestResponse)
async def preview_candidate_job_alert(
    payload: JobAlertCreate,
    current_user: User = Depends(require_candidate),
):
    """Preview job matches for draft alert settings before saving."""
    temp_alert = JobAlert(
        candidate_id=str(current_user.id),
        email=current_user.email,
        title=payload.title,
        keywords=payload.keywords,
        tracks=payload.tracks,
        min_match_score=payload.min_match_score,
        is_active=payload.is_active,
    )
    alert_service = get_alert_service()
    return await alert_service.preview_matches(temp_alert, limit=6)

