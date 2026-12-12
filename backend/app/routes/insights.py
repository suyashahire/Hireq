"""
Resume Insights API endpoints for ATS compatibility, match score, keyword coverage,
cohort percentile, and Gemini-grounded AI resume optimization.
"""

import asyncio
import json
import logging
import re
import time
from typing import Dict, List, Literal, Optional

from beanie import PydanticObjectId
from fastapi import APIRouter, Body, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from app.config import settings
from app.limiter import limiter
from app.models.job import JobDescription, PUBLIC_JOB_FILTER
from app.models.resume import Resume
from app.models.user import User
from app.routes.auth import get_current_user
from app.services.gemini_client import get_gemini_client, types
from app.services.matching import get_matching_service
from app.services.rag import get_rag_service
from app.services.skill_taxonomy import canonicalize_skill

router = APIRouter()
logger = logging.getLogger(__name__)

# Short-lived in-memory cohort score cache (TTL 300s) to avoid full-table Mongo scans per request
_PERCENTILE_CACHE: Dict[str, object] = {"ts": 0.0, "scores": []}
_PERCENTILE_CACHE_TTL = 300.0


class OptimizeRequest(BaseModel):
    instructions: Optional[str] = None
    target_job_id: Optional[str] = None


class BulletTransformRequest(BaseModel):
    bullet: str = Field(..., min_length=3, max_length=1000)
    strategy: Literal["metrics", "leadership", "scale"] = "metrics"


class _GeminiOptimizeChange(BaseModel):
    section: str
    type: str
    detail: str


class _GeminiOptimizeSchema(BaseModel):
    improved_text: str
    summary: str
    changes: List[_GeminiOptimizeChange] = []


def _compute_formatting_assessment(resume: Resume) -> tuple[int, List[str]]:
    """Evaluate formatting health using real PDF/DOCX layout signals instead of naive word matching."""
    text = resume.raw_text or ""
    layout = getattr(resume, "layout_metadata", None) or {}
    file_type = (resume.file_type or "").lower()
    file_ext = (layout.get("file_ext") or "").lower()

    formatting_score = 100
    formatting_issues: List[str] = []

    is_supported_fmt = (
        file_ext in (".pdf", ".docx")
        or file_type.endswith("pdf")
        or "wordprocessingml" in file_type
        or resume.file_name.lower().endswith((".pdf", ".docx"))
    )
    if not is_supported_fmt:
        formatting_score -= 25
        formatting_issues.append("Use standard PDF or DOCX format for universal ATS compatibility")

    if layout.get("has_tables"):
        formatting_score -= 15
        formatting_issues.append("Structured tables detected in document — convert to plain text bullets for safer ATS parsing")

    if layout.get("is_multi_column"):
        formatting_score -= 10
        formatting_issues.append("Multi-column layout detected — single-column chronology parses more reliably across older ATS engines")

    if resume.file_size > 2 * 1024 * 1024:
        formatting_score -= 15
        formatting_issues.append("File size exceeds 2MB — compress embedded graphics to stay under ATS size limits")

    word_count = layout.get("word_count") or len(text.split())
    if word_count < 150:
        formatting_score -= 20
        formatting_issues.append("Resume appears very short (<150 words) — expand role accomplishments and technical context")
    elif word_count > 1500:
        formatting_score -= 10
        formatting_issues.append("Resume exceeds 1,500 words — trim older or repetitive bullets for sharper recruiter scanning")

    return max(0, formatting_score), formatting_issues


def _compute_ats_detailed_data(resume: Resume) -> Dict:
    """Single source of truth for section-by-section ATS compatibility scoring."""
    text = resume.raw_text or ""
    text_lower = text.lower()
    pd = resume.parsed_data

    sections: Dict[str, Dict] = {}
    issues: List[str] = []

    # 1. Contact Information (0-100)
    contact_score = 0
    contact_issues: List[str] = []
    if pd and pd.email:
        contact_score += 35
    else:
        contact_issues.append("Add a clearly formatted email address")
    if pd and pd.phone:
        contact_score += 35
    else:
        contact_issues.append("Add a phone number")
    if pd and (pd.linkedin or pd.github):
        contact_score += 20
    else:
        contact_issues.append("Include a LinkedIn or GitHub profile URL")
    if pd and pd.name and pd.name != "Unknown":
        contact_score += 10
    else:
        contact_issues.append("Ensure full name appears clearly at the top header")
    sections["contact"] = {"score": contact_score, "issues": contact_issues}
    issues.extend(contact_issues)

    # 2. Experience Section (0-100)
    experience_score = 0
    experience_issues: List[str] = []
    has_exp_header = any(
        h in text_lower for h in ("experience", "employment", "work history", "internship", "projects")
    )
    if has_exp_header:
        experience_score += 40
    else:
        experience_issues.append("Missing Work Experience / Projects section header")

    action_verbs = [
        "managed", "developed", "led", "created", "implemented", "designed",
        "achieved", "improved", "built", "launched", "engineered", "architected", "delivered",
    ]
    action_verb_count = sum(1 for v in action_verbs if re.search(rf"\b{v}\b", text_lower))
    experience_score += min(action_verb_count * 6, 30)
    if action_verb_count < 3:
        experience_issues.append("Start bullet points with strong action verbs (Engineered, Developed, Led)")

    numbers = re.findall(r"\d+%|\$[\d,]+|\d+\+?\s*(?:users|team|projects|clients|ms|requests|rps)", text_lower)
    experience_score += min(len(numbers) * 10, 30)
    if len(numbers) < 2:
        experience_issues.append("Add quantifiable metrics (%, latency, scale, or team impact)")

    sections["experience"] = {"score": min(100, experience_score), "issues": experience_issues}
    issues.extend(experience_issues)

    # 3. Skills Section (0-100)
    skills_score = 0
    skills_issues: List[str] = []
    if any(h in text_lower for h in ("skills", "technical skills", "core competencies", "technologies")):
        skills_score += 30
    else:
        skills_issues.append("Missing Technical Skills section header")

    skill_count = len(pd.skills) if pd and pd.skills else 0
    skills_score += min(skill_count * 7, 70)
    if skill_count < 6:
        skills_issues.append("List more specific technical tools and frameworks (aim for 8–20)")

    sections["skills"] = {"score": min(100, skills_score), "issues": skills_issues}
    issues.extend(skills_issues)

    # 4. Education Section (0-100)
    education_score = 0
    education_issues: List[str] = []
    if any(h in text_lower for h in ("education", "academic", "qualification")):
        education_score += 50
    else:
        education_issues.append("Missing Education section header")

    if pd and pd.education:
        education_score += 50
    else:
        education_issues.append("Education credentials not detected cleanly")

    sections["education"] = {"score": education_score, "issues": education_issues}
    issues.extend(education_issues)

    # 5. Formatting (0-100)
    formatting_score, formatting_issues = _compute_formatting_assessment(resume)
    sections["formatting"] = {"score": formatting_score, "issues": formatting_issues}
    issues.extend(formatting_issues)

    # Weighted total
    total_score = round(
        sections["contact"]["score"] * 0.15
        + sections["experience"]["score"] * 0.30
        + sections["skills"]["score"] * 0.25
        + sections["education"]["score"] * 0.15
        + sections["formatting"]["score"] * 0.15
    )

    if getattr(resume, "low_resume_confidence", False):
        total_score = min(total_score, 35)
        for w in getattr(resume, "confidence_warnings", []) or []:
            if w not in issues:
                issues.insert(0, w)

    # Prioritize quick wins by impact
    all_issues_with_impact = (
        [(issue, 3) for issue in sections["experience"]["issues"]]
        + [(issue, 2) for issue in sections["skills"]["issues"]]
        + [(issue, 1.5) for issue in sections["contact"]["issues"]]
        + [(issue, 1) for issue in sections["education"]["issues"] + sections["formatting"]["issues"]]
    )
    all_issues_with_impact.sort(key=lambda x: x[1], reverse=True)
    quick_wins = [i[0] for i in all_issues_with_impact[:3]]

    return {
        "total_score": total_score,
        "sections": sections,
        "issues": issues[:10],
        "quick_wins": quick_wins,
    }


@router.get("/insights/{resume_id}/ats-compatibility")
async def check_ats_compatibility(resume_id: str, current_user: User = Depends(get_current_user)):
    """
    Unified ATS compatibility endpoint aligned with ats-detailed so all dashboard & studio cards match.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    detailed = _compute_ats_detailed_data(resume)
    return {
        "ats_score": detailed["total_score"],
        "issues": detailed["issues"] or ["No major ATS issues detected."],
    }


@router.post("/insights/transform-bullet")
@limiter.limit("20/minute")
async def transform_bullet_point(
    request: Request,
    payload: BulletTransformRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Transform a single resume bullet point into STAR format grounded strictly in user input
    without inventing fabricated metrics.
    """
    strategy_guides = {
        "metrics": "Focus on measurable outcomes. Keep all facts true to the input; if no metric is provided, use realistic placeholders like [X%] or [N users] so the user can fill in real numbers.",
        "leadership": "Emphasize ownership, architectural leadership, mentoring, and cross-functional impact without fabricating headcount numbers.",
        "scale": "Emphasize reliability, throughput, latency, or scalability phrasing grounded strictly in the user's bullet, using [X ms] / [N RPS] placeholders where numbers aren't provided.",
    }

    client = get_gemini_client()
    if client:
        prompt = (
            "Rewrite this single resume bullet point using the STAR (Situation-Task-Action-Result) style "
            "with a strong executive action verb in <= 35 words.\n"
            f"Strategy: {strategy_guides[payload.strategy]}\n"
            "STRICT RULE: Do NOT invent fake numbers (like 34% or $4M). Use bracketed placeholders like [X%] only when metrics are absent.\n"
            "Return ONLY the rewritten bullet string without quotes or preamble.\n\n"
            f"Original bullet: {payload.bullet}"
        )

        def call_gemini():
            for model_name in settings.GEMINI_FAST_MODELS:
                try:
                    resp = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(temperature=0.3, max_output_tokens=150),
                    )
                    text = (resp.text or "").strip().strip('"').lstrip("•- ").strip()
                    if text:
                        return text
                except Exception as exc:
                    logger.warning("Bullet transform failed on %s: %s", model_name, exc)
            return None

        try:
            rewritten = await asyncio.wait_for(
                asyncio.get_event_loop().run_in_executor(None, call_gemini),
                timeout=10.0,
            )
            if rewritten:
                return {"transformed_bullet": rewritten, "grounded": True}
        except Exception:
            pass

    # Clean non-fabricating fallback
    clean_base = re.sub(
        r"^(worked on|helped with|responsible for|helped|did|assisted with|handled|was involved in)\s+",
        "",
        payload.bullet.strip(),
        flags=re.IGNORECASE,
    ).rstrip(".")
    if payload.strategy == "leadership":
        fallback = f"Spearheaded end-to-end delivery of {clean_base}, aligning engineering execution and improving release reliability by [X%]."
    elif payload.strategy == "scale":
        fallback = f"Engineered and scaled {clean_base} for production resilience, improving response latency by [X%] under peak load."
    else:
        fallback = f"Architected and delivered {clean_base}, resulting in a [X%] improvement in throughput and [Y%] reduction in operational overhead."
    return {"transformed_bullet": fallback, "grounded": False}


@router.post("/insights/{resume_id}/optimize")
@limiter.limit("10/minute")
async def optimize_resume_with_ai(
    request: Request,
    resume_id: str,
    payload: Optional[OptimizeRequest] = Body(None),
    current_user: User = Depends(get_current_user),
):
    """
    Optimize a resume using Gemini 2.5 Flash grounded in the candidate's actual resume
    and market/target-job skill gaps (with heuristic fallback).
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    instructions = (payload.instructions or "").strip() if payload else ""
    target_job_id = payload.target_job_id if payload else None

    parsed = resume.parsed_data
    raw = resume.raw_text or ""
    resume_skills = list(parsed.skills) if parsed and parsed.skills else []
    resume_skills_lower = {canonicalize_skill(s).lower() for s in resume_skills}

    # Discover relevant missing skills (from target job if provided, else recent public roles)
    missing_skills: List[str] = []
    target_job_context = ""
    try:
        matching = get_matching_service()
        await matching._initialize()
        target_jobs: List[JobDescription] = []
        if target_job_id and PydanticObjectId.is_valid(target_job_id):
            tj = await JobDescription.get(target_job_id)
            if tj:
                target_jobs = [tj]
                target_job_context = f"Target Role: {tj.title} at {tj.company or 'Company'} (Required: {', '.join(tj.required_skills or [])})"
        if not target_jobs:
            target_jobs = await JobDescription.find(PUBLIC_JOB_FILTER).sort("-created_at").limit(12).to_list()

        market_skills: Dict[str, int] = {}
        for job in target_jobs:
            for skill in (job.required_skills or []):
                c_low = canonicalize_skill(skill).lower()
                market_skills[c_low] = market_skills.get(c_low, 0) + 1

        for skill_lower, _ in sorted(market_skills.items(), key=lambda x: x[1], reverse=True):
            if skill_lower not in resume_skills_lower:
                if matching.model and resume_skills:
                    sem = await matching._semantic_skill_match(skill_lower, resume_skills)
                    if sem and sem["confidence"] >= 0.75:
                        continue
                missing_skills.append(canonicalize_skill(skill_lower))
            if len(missing_skills) >= 8:
                break
    except Exception:
        logger.exception("Error discovering missing skills for resume optimization")

    # Try Gemini Grounded Optimization (3.x reasoning chain)
    client = get_gemini_client()
    if client and raw.strip():
        prompt = (
            "You are an expert ATS Resume Editor. Rewrite and polish the candidate's resume text below.\n"
            "STRICT GROUNDING RULES:\n"
            "1. Use ONLY companies, degrees, projects, tools, and roles present in the candidate's actual resume.\n"
            "2. NEVER fabricate experience, employers, degrees, or fake percentages. Use `[X%]` placeholders only if suggesting where to quantify.\n"
            "3. Organize into crisp ATS-friendly sections: PROFESSIONAL SUMMARY, TECHNICAL SKILLS, EXPERIENCE / PROJECTS, EDUCATION.\n"
            "4. Strengthen weak verbs using STAR phrasing.\n"
            f"5. Custom focus instructions: {instructions or 'General senior-level ATS polish and clarity'}\n"
            f"6. {target_job_context or ('Trending market skills to consider adding only if candidate has exposure: ' + ', '.join(missing_skills[:6]))}\n\n"
            f"Candidate Resume Text:\n{raw[:10000]}"
        )

        def call_gemini_opt():
            for model_name in settings.GEMINI_REASONING_MODELS:
                try:
                    resp = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            response_schema=_GeminiOptimizeSchema,
                            temperature=0.25,
                            max_output_tokens=3072,
                        ),
                    )
                    return json.loads(resp.text)
                except Exception as exc:
                    logger.warning("Gemini resume optimize failed on %s: %s", model_name, exc)
            return None

        try:
            g_res = await asyncio.wait_for(
                asyncio.get_event_loop().run_in_executor(None, call_gemini_opt),
                timeout=20.0,
            )
            if g_res and g_res.get("improved_text"):
                return {
                    "original_text": raw,
                    "improved_text": g_res["improved_text"],
                    "changes": g_res.get("changes") or [],
                    "summary": g_res.get("summary") or "Grounded AI optimization applied.",
                    "skills_added": missing_skills[:6],
                    "skills_total": len(resume_skills),
                }
        except Exception as exc:
            logger.warning("Gemini resume optimize timed out (%s); falling back to heuristic", exc)

    # Heuristic fallback (never loses capability offline)
    changes = []
    improved_summary = (parsed.summary if parsed else None) or ""
    if not improved_summary:
        parts = []
        if parsed and parsed.years_of_experience is not None:
            parts.append(f"Software Engineer with {parsed.years_of_experience:g}+ years of hands-on experience")
        if resume_skills[:4]:
            parts.append(f"specializing in {', '.join(resume_skills[:4])}")
        if parts:
            improved_summary = ". ".join(parts) + "."
            changes.append({
                "section": "Summary",
                "type": "generated",
                "detail": "Generated professional summary from parsed skills and experience",
            })

    improved_experience = (parsed.experience if parsed else "") or ""
    if improved_experience and "-" not in improved_experience and "•" not in improved_experience:
        lines = [l.strip() for l in re.split(r"\n|\s*\|\s*", improved_experience) if l.strip()]
        improved_experience = "\n".join(f"• {l}" for l in lines)
        changes.append({
            "section": "Experience",
            "type": "formatting",
            "detail": "Formatted experience items with clean ATS bullet points",
        })

    if instructions:
        changes.append({
            "section": "Custom",
            "type": "instruction",
            "detail": f"Focus noted: {instructions[:200]}",
        })

    sections = []
    if improved_summary:
        sections.append(f"PROFESSIONAL SUMMARY\n{improved_summary}")
    if resume_skills:
        sections.append(f"TECHNICAL SKILLS\n{', '.join(resume_skills)}")
    if improved_experience:
        sections.append(f"EXPERIENCE\n{improved_experience}")
    if parsed and parsed.education:
        sections.append(f"EDUCATION\n{parsed.education}")

    improved_text = "\n\n".join(sections) if sections else raw
    return {
        "original_text": raw,
        "improved_text": improved_text,
        "changes": changes,
        "summary": f"{len(changes)} structural adjustment(s) prepared." if changes else "Resume structure looks clean.",
        "skills_added": missing_skills[:6],
        "skills_total": len(resume_skills),
    }


async def _find_relevant_public_jobs(query: str) -> List[JobDescription]:
    """Use the vector index for ranking and MongoDB for current public job visibility."""
    indexed_ids = []
    if query:
        try:
            rag = get_rag_service()
            await rag._initialize()
            hits = await rag.search(query, n_results=8, search_type="jobs") if rag.is_available() else []
            for hit in hits:
                raw_id = hit.get("id")
                if isinstance(raw_id, str):
                    job_id = raw_id.removeprefix("job_")
                    if PydanticObjectId.is_valid(job_id):
                        indexed_ids.append(PydanticObjectId(job_id))
        except Exception as exc:
            logger.warning("Resume insights job search unavailable (%s)", type(exc).__name__)

    if indexed_ids:
        ranked_ids = list(dict.fromkeys(indexed_ids))
        visible_jobs = await JobDescription.find({
            **PUBLIC_JOB_FILTER,
            "_id": {"$in": ranked_ids},
        }).to_list()
        by_id = {job.id: job for job in visible_jobs}
        if by_id:
            return [by_id[job_id] for job_id in ranked_ids if job_id in by_id]

    return await JobDescription.find(PUBLIC_JOB_FILTER).sort("-created_at").limit(8).to_list()


@router.get("/insights/{resume_id}")
async def get_resume_insights(resume_id: str, current_user: User = Depends(get_current_user)) -> Dict:
    """
    Return match score, keyword coverage, and formatting health for a resume.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    match_score = 0
    keyword_coverage = 0
    formatting_health = 0
    matched_jobs = []

    if resume.parsed_data:
        pd = resume.parsed_data
        text = resume.raw_text or ""
        candidate_skills = pd.skills or []

        query_parts = candidate_skills[:12]
        if pd.summary:
            query_parts.append(pd.summary[:200])
        query = " ".join(query_parts) if query_parts else text[:500]

        jobs: List[JobDescription] = []
        scores: List[float] = []
        try:
            jobs = await _find_relevant_public_jobs(query)
            if jobs:
                matching = get_matching_service()
                await matching._initialize()
                for job in jobs:
                    if not job.required_skills:
                        continue
                    try:
                        _, skill_score = await matching._calculate_skill_match(candidate_skills, job.required_skills)
                    except Exception as exc:
                        logger.warning("Resume insights job scoring failed (%s)", type(exc).__name__)
                        continue
                    scores.append(skill_score)
                    matched_jobs.append({
                        "job_id": str(job.id),
                        "title": job.title,
                        "score": round(skill_score, 1),
                    })
        except Exception as exc:
            logger.warning("Resume insights scoring unavailable (%s)", type(exc).__name__)

        matched_jobs.sort(key=lambda x: x["score"], reverse=True)
        match_score = round(sum(scores) / len(scores), 1) if scores else min(len(candidate_skills) * 8, 85)

        all_required = {canonicalize_skill(skill).lower() for job in jobs for skill in (job.required_skills or [])}
        keyword_coverage = min(len(candidate_skills) * 10, 100)
        if all_required:
            resume_skills_lower = {canonicalize_skill(s).lower() for s in candidate_skills}
            covered = sum(
                1 for req in all_required
                if req in resume_skills_lower or any(
                    len(req) >= 3 and len(rs) >= 3 and (req in rs or rs in req)
                    for rs in resume_skills_lower
                )
            )
            keyword_coverage = round(covered / len(all_required) * 100)

        detailed = _compute_ats_detailed_data(resume)
        formatting_health = detailed["sections"]["formatting"]["score"]
        if getattr(resume, "low_resume_confidence", False):
            match_score = min(match_score, 20)
            keyword_coverage = min(keyword_coverage, 20)

    return {
        "match_score": match_score,
        "keyword_coverage": keyword_coverage,
        "formatting_health": formatting_health,
        "matched_jobs": matched_jobs[:3],
    }


def _score_resume_for_percentile(r: Resume) -> float:
    """Balanced cohort scoring model (skills, experience depth, education, contact, summary/impact)."""
    score = 0.0
    pd = r.parsed_data
    raw_lower = (r.raw_text or "").lower()

    # Skills breadth (0-25 pts, prevents keyword-stuffing inflation)
    skill_count = len(pd.skills) if pd and pd.skills else 0
    score += min(skill_count * 2.0, 25.0)

    # Experience depth (0-30 pts)
    years = pd.years_of_experience if pd and pd.years_of_experience is not None else 0.0
    if years > 0:
        score += min(years * 5.0, 30.0)
    elif pd and pd.experience and pd.experience != "Entry-level / Fresher":
        score += 10.0

    # Quantified impact & projects (0-15 pts)
    metrics = re.findall(r"\d+%|\$[\d,]+|\d+\+?\s*(?:users|projects|clients|ms|rps)", raw_lower)
    score += min(len(metrics) * 3.0, 9.0)
    if pd and getattr(pd, "projects", None):
        score += min(len(pd.projects) * 3.0, 6.0)

    # Education (0-15 pts)
    if pd and pd.education:
        edu_lower = pd.education.lower()
        if "phd" in edu_lower or "doctorate" in edu_lower:
            score += 15.0
        elif "master" in edu_lower or "mba" in edu_lower or "m.tech" in edu_lower:
            score += 12.0
        elif any(k in edu_lower for k in ("bachelor", "b.tech", "b.e", "bs ", "b.sc")):
            score += 9.0
        else:
            score += 5.0

    # Profile completeness (0-15 pts)
    if pd:
        if pd.email:
            score += 3.0
        if pd.phone:
            score += 3.0
        if pd.linkedin:
            score += 3.0
        if pd.github:
            score += 3.0
        if pd.summary:
            score += 3.0

    if getattr(r, "low_resume_confidence", False):
        score = min(score, 15.0)
    return score


@router.get("/insights/{resume_id}/percentile")
async def get_resume_percentile(resume_id: str, current_user: User = Depends(get_current_user)) -> Dict:
    """
    Calculate cached global percentile ranking compared to parsed candidate resumes.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    now = time.monotonic()
    scores: List[float] = list(_PERCENTILE_CACHE.get("scores") or [])
    if not scores or (now - float(_PERCENTILE_CACHE.get("ts") or 0.0)) >= _PERCENTILE_CACHE_TTL:
        all_resumes = await Resume.find({"is_parsed": True}).to_list()
        scores = sorted([_score_resume_for_percentile(r) for r in all_resumes], reverse=True)
        _PERCENTILE_CACHE["scores"] = scores
        _PERCENTILE_CACHE["ts"] = now

    total_candidates = len(scores)
    if total_candidates <= 1:
        return {
            "percentile": 100,
            "total_candidates": total_candidates,
            "badge": "Top 1%",
            "rank": 1,
        }

    current_score = _score_resume_for_percentile(resume)
    rank = 1 + sum(1 for s in scores if s > current_score)
    rank = min(rank, total_candidates)

    percentile = max(0, min(100, round(((total_candidates - rank) / total_candidates) * 100)))

    if percentile >= 99:
        badge = "Top 1%"
    elif percentile >= 95:
        badge = "Top 5%"
    elif percentile >= 90:
        badge = "Top 10%"
    elif percentile >= 75:
        badge = "Top 25%"
    elif percentile >= 50:
        badge = "Above Average"
    else:
        badge = "Developing"

    return {
        "percentile": percentile,
        "total_candidates": total_candidates,
        "badge": badge,
        "rank": rank,
        "score": round(current_score, 1),
    }


@router.get("/insights/{resume_id}/ats-detailed")
async def get_ats_detailed_breakdown(resume_id: str, current_user: User = Depends(get_current_user)) -> Dict:
    """Get detailed ATS compatibility breakdown with unified section-by-section scores."""
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    return _compute_ats_detailed_data(resume)


@router.get("/insights/{resume_id}/ats-job/{job_id}")
async def get_job_specific_ats(
    resume_id: str,
    job_id: str,
    current_user: User = Depends(get_current_user),
) -> Dict:
    """
    Check ATS compatibility against a specific job's requirements using canonical + BGE semantic matching.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    if not PydanticObjectId.is_valid(job_id):
        raise HTTPException(status_code=404, detail="Job not found")
    job = await JobDescription.find_one({
        "_id": PydanticObjectId(job_id),
        "$or": [PUBLIC_JOB_FILTER, {"user_id": str(current_user.id)}],
    })
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    pd = resume.parsed_data
    resume_skills = [s for s in (pd.skills if pd and pd.skills else [])]
    resume_text = (resume.raw_text or "").lower()

    matching = get_matching_service()
    await matching._initialize()

    required_skills = job.required_skills or []
    matched_required = []
    missing_required = []
    if required_skills:
        skill_matches, _ = await matching._calculate_skill_match(resume_skills, required_skills)
        for sm in skill_matches:
            entry = {
                "skill": sm.skill,
                "match_type": sm.match_type,
                "confidence": round(sm.confidence, 2),
            }
            if sm.is_matched:
                matched_required.append(entry)
            else:
                skill_pat = r"(?<!\w)" + re.escape(sm.skill.lower()) + r"(?!\w)"
                if re.search(skill_pat, resume_text):
                    entry["match_type"] = "text_mention"
                    entry["confidence"] = 0.7
                    matched_required.append(entry)
                else:
                    missing_required.append(entry)

    preferred_skills = job.preferred_skills or []
    matched_preferred = []
    missing_preferred = []
    if preferred_skills:
        pref_matches, _ = await matching._calculate_skill_match(resume_skills, preferred_skills)
        for sm in pref_matches:
            entry = {
                "skill": sm.skill,
                "match_type": sm.match_type,
                "confidence": round(sm.confidence, 2),
            }
            if sm.is_matched:
                matched_preferred.append(entry)
            else:
                skill_pat = r"(?<!\w)" + re.escape(sm.skill.lower()) + r"(?!\w)"
                if re.search(skill_pat, resume_text):
                    entry["match_type"] = "text_mention"
                    entry["confidence"] = 0.7
                    matched_preferred.append(entry)
                else:
                    missing_preferred.append(entry)

    experience_match = True
    experience_note = ""
    if job.experience_required:
        exp_lower = job.experience_required.lower()
        years_required = 0
        years_match = re.search(r"(\d+)\+?\s*(?:years?|yrs?)", exp_lower)
        if years_match:
            years_required = int(years_match.group(1))

        candidate_years = pd.years_of_experience if pd and pd.years_of_experience is not None else 0.0
        if candidate_years < years_required:
            experience_match = False
            experience_note = f"Job requires {years_required}+ years, you have ~{candidate_years:g} years"
        else:
            experience_note = f"Experience requirement met ({candidate_years:g} years)"

    required_weighted = sum(m.get("confidence", 1.0) for m in matched_required) if matched_required else 0
    required_score = (required_weighted / max(len(required_skills), 1)) * 60
    preferred_weighted = sum(m.get("confidence", 1.0) for m in matched_preferred) if matched_preferred else 0
    preferred_score = (preferred_weighted / max(len(preferred_skills), 1)) * 25
    exp_score = 15 if experience_match else 5
    total_score = round(min(required_score + preferred_score + exp_score, 100))

    suggestions = []
    missing_req_names = [m["skill"] for m in missing_required]
    missing_pref_names = [m["skill"] for m in missing_preferred]
    if missing_req_names:
        suggestions.append(f"Add these required skills if you have experience with them: {', '.join(missing_req_names[:5])}")
    if missing_pref_names:
        suggestions.append(f"Consider highlighting preferred skills: {', '.join(missing_pref_names[:3])}")
    partial_matches = [
        m["skill"] for m in matched_required if m.get("match_type") in ("partial", "semantic", "text_mention")
    ]
    if partial_matches:
        suggestions.append(f"Mention these skills explicitly in your Technical Skills section: {', '.join(partial_matches[:3])}")
    if not experience_match:
        suggestions.append("Highlight relevant projects, system ownership, or internships to bridge the experience gap")
    if not pd or not pd.summary:
        suggestions.append(f"Add a concise Professional Summary tailored to {job.title}")

    return {
        "job_id": job_id,
        "job_title": job.title,
        "ats_score": total_score,
        "required_skills": {
            "matched": matched_required,
            "missing": missing_required,
            "match_rate": round((len(matched_required) / max(len(required_skills), 1)) * 100),
        },
        "preferred_skills": {
            "matched": matched_preferred,
            "missing": missing_preferred,
            "match_rate": round((len(matched_preferred) / max(len(preferred_skills), 1)) * 100),
        },
        "experience": {
            "match": experience_match,
            "note": experience_note,
        },
        "suggestions": suggestions,
    }


@router.get("/insights/{resume_id}/improvements")
async def get_resume_improvements(resume_id: str, current_user: User = Depends(get_current_user)) -> Dict:
    """
    Get section-by-section improvement suggestions for the resume.
    """
    resume = await Resume.get(resume_id)
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    if resume.user_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to access this resume")

    pd = resume.parsed_data
    raw_lower = (resume.raw_text or "").lower()
    sections = []

    # Summary Section
    summary_suggestions = []
    summary_score = 50
    if pd and pd.summary:
        summary_score = 75
        if len(pd.summary) < 60:
            summary_suggestions.append("Expand your summary to 2–3 sentences highlighting key technical impact")
        if not re.search(r"\d+%|\d+\+|results|impact|scalable|production", pd.summary.lower()):
            summary_suggestions.append("Include concrete impact or domain focus in your summary")
        if len(pd.summary) >= 80:
            summary_score = 90
    else:
        summary_suggestions.append("Add a professional summary at the top of your resume")
        summary_suggestions.append("Include your years of experience, core stack, and target domain")

    sections.append({
        "name": "Professional Summary",
        "score": summary_score,
        "suggestions": summary_suggestions,
    })

    # Work Experience / Projects
    experience_suggestions = []
    experience_score = 50
    exp_content = (pd.experience if pd else "") or ""
    projects_content = " ".join(getattr(pd, "projects", []) or []) if pd else ""
    combined_exp = f"{exp_content} {projects_content}".strip()

    if combined_exp:
        experience_score = 65
        exp_lower = combined_exp.lower()
        action_verbs = [
            "managed", "developed", "led", "created", "implemented", "designed",
            "achieved", "improved", "built", "launched", "engineered", "architected", "delivered",
        ]
        used_verbs = [v for v in action_verbs if re.search(rf"\b{v}\b", exp_lower) or re.search(rf"\b{v}\b", raw_lower)]
        if len(used_verbs) < 3:
            experience_suggestions.append(f"Use stronger action verbs such as: {', '.join(action_verbs[:5])}")
        else:
            experience_score += 15

        metrics = re.findall(r"\d+%|\$[\d,]+|\d+\+?\s*(?:users|customers|team|projects|clients|ms|rps)", raw_lower)
        if len(metrics) < 2:
            experience_suggestions.append("Add quantifiable metrics (e.g., latency cut by 30%, 95%+ accuracy, served 10k users)")
        else:
            experience_score += 20
    else:
        experience_suggestions.append("Add work experience, internships, or technical projects with clear impact")

    sections.append({
        "name": "Work Experience",
        "score": min(experience_score, 100),
        "suggestions": experience_suggestions,
    })

    # Skills
    skills_suggestions = []
    skills_score = 50
    skill_count = len(pd.skills) if pd and pd.skills else 0
    if skill_count >= 12:
        skills_score = 92
    elif skill_count >= 8:
        skills_score = 80
        skills_suggestions.append("Consider grouping skills cleanly by domain (Languages, Frameworks, Cloud/DB)")
    elif skill_count >= 4:
        skills_score = 65
        skills_suggestions.append("Expand your skills section with specific tools and frameworks (aim for 10–18)")
    else:
        skills_suggestions.append("Add concrete technical tools, languages, and frameworks")

    sections.append({
        "name": "Skills",
        "score": skills_score,
        "suggestions": skills_suggestions,
    })

    # Education
    education_suggestions = []
    education_score = 50
    if pd and pd.education:
        education_score = 85
        if "gpa" not in pd.education.lower() and "cgpa" not in pd.education.lower():
            education_suggestions.append("Include CGPA/GPA if strong (7.5+/10 or 3.3+/4.0)")
    else:
        education_suggestions.append("Add education details including degree, institution, and graduation year")

    sections.append({
        "name": "Education",
        "score": education_score,
        "suggestions": education_suggestions,
    })

    # Contact & Links
    contact_suggestions = []
    contact_score = 50
    if pd:
        if pd.email and pd.phone:
            contact_score = 70
        elif pd.email or pd.phone:
            contact_score = 55
            contact_suggestions.append("Ensure both email and phone number are listed clearly")
        if pd.linkedin:
            contact_score += 15
        else:
            contact_suggestions.append("Include a clickable LinkedIn URL (e.g., https://linkedin.com/in/your-handle)")
        if pd.github:
            contact_score += 15
        else:
            contact_suggestions.append("Include a clickable GitHub URL with pinned technical repositories")
    else:
        contact_suggestions.append("Ensure your contact information is clearly visible at the top")

    sections.append({
        "name": "Contact & Links",
        "score": min(contact_score, 100),
        "suggestions": contact_suggestions,
    })

    overall_score = round(sum(s["score"] for s in sections) / len(sections))

    all_suggestions = []
    for section in sections:
        for suggestion in section["suggestions"]:
            all_suggestions.append({
                "section": section["name"],
                "suggestion": suggestion,
                "impact": 100 - section["score"],
            })
    all_suggestions.sort(key=lambda x: x["impact"], reverse=True)

    return {
        "overall_score": overall_score,
        "sections": sections,
        "quick_wins": all_suggestions[:3],
    }
