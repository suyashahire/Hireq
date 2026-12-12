"""
Server-side paginated, faceted, and semantically ranked job feed service.
Supports 10,000+ active roles without transferring full descriptions for non-visible pages.
"""

from typing import List, Dict, Any, Optional, Set
from datetime import datetime, timezone
import re
import time
from beanie import PydanticObjectId

from app.database import get_collection
from app.models.job import (
    JobDescription,
    JobDescriptionResponse,
    PaginatedJobsFeedResponse,
    PUBLIC_JOB_FILTER,
)
from app.services.skill_taxonomy import SKILL_TAXONOMY
from app.services.salary_utils import (
    COMPENSATION_BUCKETS,
    get_matching_compensation_buckets,
    match_compensation_bucket,
    parse_max_salary_inr,
)

_EXP_NUM_RE = re.compile(r"(\d+)")
_SENIOR_TITLE_RE = re.compile(r"\b(?:staff|principal|distinguished|director|vp|vice president|head of|chief)\b", re.IGNORECASE)
_JUNIOR_TITLE_RE = re.compile(r"\b(?:intern|junior|jr\.?|entry|associate|graduate|new grad)\b", re.IGNORECASE)
_INTERN_FRESHER_TITLE_RE = re.compile(
    r"\b(?:intern(?:ship)?|co-?op|fresher|new grad|graduate|entry[\s-]level|trainee|apprentice|junior|jr\.?|sde[- ]?1|sde[- ]?i|campus)\b",
    re.IGNORECASE,
)
_DOMAIN_TOKENS = {
    "backend", "back-end", "frontend", "front-end", "fullstack", "full-stack", "full stack",
    "python", "react", "next.js", "node.js", "typescript", "javascript", "java", "golang", "rust",
    "fastapi", "django", "kubernetes", "docker", "aws", "cloud", "devops", "sre", "security",
    "data", "analytics", "ml", "machine learning", "ai", "llm", "genai", "product", "design", "ux", "ui",
    "mobile", "android", "ios", "qa", "sdet", "platform", "distributed", "systems",
}

_INDIA_LOC_RE = re.compile(r"\bindia\b|bengaluru|bangalore|hyderabad|gurgaon|gurugram|noida|\bdelhi\b|mumbai|pune|chennai", re.IGNORECASE)
_WORLDWIDE_LOC_RE = re.compile(r"worldwide|anywhere|global|everywhere", re.IGNORECASE)
_REMOTE_LOC_RE = re.compile(r"remote|anywhere|worldwide", re.IGNORECASE)
_FREELANCE_TITLE_RE = re.compile(r"contract|freelance|gig|part-time", re.IGNORECASE)
_SALARY_NUM_RE = re.compile(r"\d[\d,]*")
_TOKEN_SPLIT_RE = re.compile(r"[\s,/\-_]+")
_NON_LOC_FACET_RE = re.compile(
    r"\b(?:engineer(?:s|ing)?|developer|programmer|scientist|designer|architect|"
    r"manager|analyst|intern(?:ship)?|director|founding|founder|product|frontend|"
    r"front-end|backend|back-end|fullstack|full-stack|full stack|devops|sre|"
    r"rev\s*share|multiple|various|hiring|salary|equity|compensation)\b",
    re.IGNORECASE,
)
_CANONICAL_EXP_ORDER = ["0 years", "0-2 years", "2-5 years", "5+ years", "Not specified"]

# Lightweight in-memory metadata cache (TTL 120s, invalidated on ingestion sync)
_META_CACHE: Dict[str, Any] = {"ts": 0.0, "docs": []}
_META_CACHE_TTL = 120.0


def invalidate_job_feed_cache() -> None:
    """Clear cached lightweight job metadata after ingestion or mutations."""
    _META_CACHE["ts"] = 0.0
    _META_CACHE["docs"] = []


def build_job_response(job: JobDescription, match_score: Optional[int] = None) -> JobDescriptionResponse:
    """Serialize a JobDescription document consistently across candidate endpoints."""
    return JobDescriptionResponse(
        id=str(job.id),
        title=job.title,
        description=job.description,
        required_skills=job.required_skills,
        preferred_skills=job.preferred_skills,
        experience_required=job.experience_required,
        education_required=job.education_required,
        location=job.location,
        salary_range=job.salary_range,
        job_type=job.job_type,
        is_active=job.is_active,
        candidates_screened=job.candidates_screened,
        company=job.company,
        company_logo=job.company_logo,
        is_external=job.is_external,
        source_platform=job.source_platform,
        external_apply_url=job.external_apply_url,
        is_india=getattr(job, "is_india", False),
        is_worldwide_remote=getattr(job, "is_worldwide_remote", False),
        is_freelance=getattr(job, "is_freelance", False),
        city=getattr(job, "city", None),
        country=getattr(job, "country", None),
        match_score=match_score,
        application_mode=getattr(job, "application_mode", "auto_include"),
        created_at=job.created_at,
    )


def _expand_skills(candidate_skills: List[str]) -> Set[str]:
    expanded: Set[str] = set()
    for skill in candidate_skills:
        s_lower = skill.strip().lower()
        if not s_lower:
            continue
        expanded.add(s_lower)
        if s_lower in SKILL_TAXONOMY:
            expanded.update(SKILL_TAXONOMY[s_lower])
        for key, aliases in SKILL_TAXONOMY.items():
            if len(s_lower) >= 2 and (s_lower in key or key in s_lower):
                expanded.add(key)
                expanded.update(aliases)
    return expanded


def _compute_semantic_score(
    required_skills: List[str],
    candidate_skills_lower: List[str],
    expanded_skills: Set[str],
) -> int:
    if not required_skills or not candidate_skills_lower:
        return 0

    matched_count = 0
    has_core_match = False

    for req in required_skills:
        r_lower = req.strip().lower()
        if not r_lower:
            continue

        direct = any(
            r_lower == c or (len(r_lower) >= 2 and len(c) >= 2 and (r_lower in c or c in r_lower))
            for c in candidate_skills_lower
        )
        if direct:
            has_core_match = True
            matched_count += 1
            continue

        if r_lower in expanded_skills or any(tok in expanded_skills for tok in _TOKEN_SPLIT_RE.split(r_lower) if len(tok) >= 2):
            matched_count += 1

    base_ratio = matched_count / len(required_skills)
    score = round(base_ratio * 100)

    if has_core_match:
        if score < 50:
            score = min(75, score + 28)
        elif score < 80 and base_ratio >= 0.6:
            score = min(95, score + 18)
        elif score >= 80:
            score = min(100, score + 8)

    return max(0, min(100, score))


def _extract_profile_keywords(title: Optional[str], bio: Optional[str], skills_lower: List[str]) -> Set[str]:
    text = f"{title or ''} {bio or ''}".lower()
    keywords: Set[str] = set()
    for tok in _DOMAIN_TOKENS:
        if tok in text:
            keywords.add(tok)
    for sk in skills_lower:
        if len(sk) >= 2:
            keywords.add(sk)
    return keywords


def _extract_job_exp_range(exp_str: Optional[str]) -> Optional[tuple[int, int]]:
    if not exp_str or "not specified" in exp_str.lower():
        return None
    nums = [int(n) for n in _EXP_NUM_RE.findall(exp_str)]
    if not nums:
        return None
    if len(nums) == 1:
        return (nums[0], nums[0] + 2)
    return (min(nums[0], nums[1]), max(nums[0], nums[1]))


def _compute_composite_recommendation(
    doc: Dict[str, Any],
    skills_lower: List[str],
    expanded_skills: Set[str],
    profile_keywords: Set[str],
    candidate_location: Optional[str],
    candidate_experience_years: Optional[float],
    is_ind: bool,
    is_wwr: bool,
) -> tuple[int, float]:
    """
    Compute (match_score [0..100], rank_score) factoring:
    - Technical skill overlap
    - Candidate title/domain alignment
    - Experience fit (penalize severe over-leveling)
    - India-centric location priority (Indian hub + city match > India > Worldwide Remote > Region-locked)
    """
    req_skills = doc.get("required_skills") or []
    job_title_l = (doc.get("title") or "").lower()
    skill_score = _compute_semantic_score(req_skills, skills_lower, expanded_skills) if (skills_lower and req_skills) else 0

    # Domain / Title alignment (0..18)
    title_bonus = 0
    if profile_keywords:
        title_hits = sum(1 for kw in profile_keywords if kw in job_title_l)
        if title_hits >= 2:
            title_bonus = 16
        elif title_hits == 1:
            title_bonus = 10
        elif skill_score > 0:
            title_bonus = 4

    # Experience level fit (-14..+8)
    exp_adj = 0
    if candidate_experience_years is not None:
        exp_range = _extract_job_exp_range(doc.get("experience_required"))
        if exp_range:
            min_y, max_y = exp_range
            if min_y - 1 <= candidate_experience_years <= max_y + 2:
                exp_adj = 6
            elif candidate_experience_years + 3 < min_y:
                exp_adj = -12
            elif candidate_experience_years > max_y + 4:
                exp_adj = -4
        elif candidate_experience_years <= 4 and _SENIOR_TITLE_RE.search(job_title_l):
            exp_adj = -14
        elif candidate_experience_years >= 6 and _JUNIOR_TITLE_RE.search(job_title_l):
            exp_adj = -10

    # Compute displayable match_score (strictly reflects profile/skill relevance; dampen sparse 1-2 skill jobs)
    if skills_lower or profile_keywords:
        if req_skills and skills_lower:
            evidence_weight = 0.62 if len(req_skills) == 1 else (0.82 if len(req_skills) == 2 else 1.0)
            weighted_skill = skill_score * evidence_weight
            raw_match = round(weighted_skill * 0.80 + title_bonus + exp_adj)
        else:
            # No extracted skill tags on this role -> conservative title alignment only (max 35)
            raw_match = min(35, max(0, title_bonus * 2 + max(0, exp_adj)))
        match_score = max(0, min(100, raw_match))
    else:
        match_score = 0

    # India-centric ranking priority boost (ensures India roles & India-eligible remote surface first)
    loc_priority = 0.0
    if is_ind:
        loc_priority = 22.0
        if candidate_location:
            cand_city = candidate_location.strip().lower()
            job_city = (doc.get("city") or "").strip().lower()
            job_loc = (doc.get("location") or "").strip().lower()
            if cand_city and ((job_city and job_city in cand_city) or (job_city and cand_city in job_city) or any(tok in job_loc for tok in cand_city.split() if len(tok) >= 4)):
                loc_priority = 28.0
    elif is_wwr:
        loc_priority = 10.0
    else:
        loc_priority = -14.0

    rank_score = float(match_score) + loc_priority
    return match_score, rank_score


def _parse_max_salary(salary_str: Optional[str]) -> int:
    return parse_max_salary_inr(salary_str)


def _normalize_exp_bucket(doc: Dict[str, Any]) -> str:
    """Collapse fragmented experience strings into clean canonical bands."""
    if (doc.get("job_type") or "").lower() == "internship":
        return "0 years"
    exp_range = _extract_job_exp_range(doc.get("experience_required"))
    if exp_range:
        min_y, max_y = exp_range
        if min_y == 0 and max_y <= 1:
            return "0 years"
        if min_y <= 1 and max_y <= 3:
            return "0-2 years"
        if min_y <= 4:
            return "2-5 years"
        return "5+ years"
    title = doc.get("title") or ""
    if title and _INTERN_FRESHER_TITLE_RE.search(title):
        return "0 years"
    return "Not specified"


def _normalize_location_facet(doc: Dict[str, Any]) -> Optional[str]:
    """Return a clean, place-validated city/location label for sidebar facets."""
    def _clean_candidate(val: Optional[str]) -> Optional[str]:
        if not val:
            return None
        s = re.sub(r"^[\-\s–•]+", "", val.strip()).strip()
        if len(s) < 2 or len(s) > 35 or "%" in s or "http" in s.lower():
            return None
        if re.match(r"^\d+\s+(?:days?|hrs?|hours?|months?|years?)", s, re.IGNORECASE):
            return None
        if _NON_LOC_FACET_RE.search(s):
            return None
        return s

    city = _clean_candidate(doc.get("city"))
    if city:
        return city
    if _is_remote_doc(doc):
        return "Remote"
    raw_head = (doc.get("location") or "").split(",")[0].strip()
    return _clean_candidate(raw_head)


async def _load_public_job_metadata() -> List[Dict[str, Any]]:
    now = time.monotonic()
    if _META_CACHE["docs"] and (now - _META_CACHE["ts"]) < _META_CACHE_TTL:
        return _META_CACHE["docs"]

    col = get_collection(JobDescription)
    projection = {
        "_id": 1,
        "title": 1,
        "company": 1,
        "location": 1,
        "city": 1,
        "country": 1,
        "job_type": 1,
        "experience_required": 1,
        "salary_range": 1,
        "required_skills": 1,
        "is_india": 1,
        "is_worldwide_remote": 1,
        "is_freelance": 1,
        "is_external": 1,
        "source_platform": 1,
        "external_apply_url": 1,
        "created_at": 1,
    }
    docs = await col.find(PUBLIC_JOB_FILTER, projection).to_list(length=None)
    _META_CACHE["docs"] = docs
    _META_CACHE["ts"] = now
    return docs


def _is_india_doc(doc: Dict[str, Any]) -> bool:
    return bool(
        doc.get("is_india") is True
        or (doc.get("country") or "").lower() == "india"
        or (doc.get("location") and _INDIA_LOC_RE.search(doc["location"]))
    )


def _is_worldwide_remote_doc(doc: Dict[str, Any]) -> bool:
    return bool(doc.get("is_worldwide_remote") is True)


def _is_freelance_doc(doc: Dict[str, Any]) -> bool:
    jt = (doc.get("job_type") or "").lower()
    return bool(
        doc.get("is_freelance") is True
        or jt in {"contract", "freelance", "part-time", "temporary"}
        or (doc.get("title") and _FREELANCE_TITLE_RE.search(doc["title"]))
    )


def _is_remote_doc(doc: Dict[str, Any]) -> bool:
    loc = doc.get("location") or ""
    return bool(doc.get("is_worldwide_remote") or (loc and _REMOTE_LOC_RE.search(loc)))


def _is_external_doc(doc: Dict[str, Any]) -> bool:
    return bool(
        doc.get("is_external") is True
        or doc.get("source_platform")
        or doc.get("external_apply_url")
    )


def _is_intern_or_fresher_doc(doc: Dict[str, Any]) -> bool:
    """Match explicit internships, early-career/fresher titles, or 0-1 yr experience bands."""
    if (doc.get("job_type") or "").lower() == "internship":
        return True
    title = doc.get("title") or ""
    if title and _INTERN_FRESHER_TITLE_RE.search(title):
        return True
    exp_range = _extract_job_exp_range(doc.get("experience_required"))
    if exp_range and exp_range[0] <= 1:
        return True
    return False


async def get_paginated_jobs_feed(
    page: int = 1,
    limit: int = 24,
    search: Optional[str] = None,
    quick_filter: str = "all",
    source_type: str = "all",
    job_type: Optional[str] = None,
    location: Optional[str] = None,
    experience: Optional[str] = None,
    work_mode: str = "all",
    salary_range: Optional[str] = None,
    saved_only: bool = False,
    sort_by: str = "match",
    candidate_skills: Optional[List[str]] = None,
    candidate_title: Optional[str] = None,
    candidate_location: Optional[str] = None,
    candidate_experience_years: Optional[float] = None,
    candidate_bio: Optional[str] = None,
    saved_job_ids: Optional[Set[str]] = None,
    applied_job_ids: Optional[Set[str]] = None,
    external_only: bool = False,
) -> PaginatedJobsFeedResponse:
    """Query, score, facet, sort, and paginate open jobs on the server."""
    docs = await _load_public_job_metadata()
    if external_only:
        docs = [d for d in docs if _is_external_doc(d)]
    skills_list = [s.strip() for s in (candidate_skills or []) if s and s.strip()]
    skills_lower = [s.lower() for s in skills_list]
    expanded_skills = _expand_skills(skills_list)
    profile_keywords = _extract_profile_keywords(candidate_title, candidate_bio, skills_lower)
    saved_set = saved_job_ids or set()
    applied_set = applied_job_ids or set()

    # Global quick counts & sidebar facets across full active catalog
    counts = {
        "all": len(docs),
        "direct": 0,
        "external": 0,
        "high_match": 0,
        "india": 0,
        "worldwide_remote": 0,
        "intern_fresher": 0,
        "freelance": 0,
        "remote": 0,
        "saved": 0,
        "applied": 0,
    }
    job_type_counts: Dict[str, int] = {}
    work_mode_counts: Dict[str, int] = {"all": len(docs), "remote": 0, "onsite": 0}
    location_counts: Dict[str, int] = {}
    experience_counts: Dict[str, int] = {}
    salary_counts: Dict[str, int] = {}
    city_counts: Dict[str, int] = {}

    # Tuple: (doc, match_score, rank_score)
    scored_docs: List[tuple[Dict[str, Any], int, float]] = []

    for doc in docs:
        doc_id = str(doc["_id"])
        is_ind = _is_india_doc(doc)
        is_wwr = _is_worldwide_remote_doc(doc)
        is_frl = _is_freelance_doc(doc)
        is_rem = _is_remote_doc(doc)
        is_inf = _is_intern_or_fresher_doc(doc)
        is_ext = _is_external_doc(doc)

        score, rank_score = _compute_composite_recommendation(
            doc=doc,
            skills_lower=skills_lower,
            expanded_skills=expanded_skills,
            profile_keywords=profile_keywords,
            candidate_location=candidate_location,
            candidate_experience_years=candidate_experience_years,
            is_ind=is_ind,
            is_wwr=is_wwr,
        )

        if is_ext:
            counts["external"] += 1
        else:
            counts["direct"] += 1

        if score >= 75:
            counts["high_match"] += 1
        if is_ind:
            counts["india"] += 1
        if is_wwr:
            counts["worldwide_remote"] += 1
        if is_inf:
            counts["intern_fresher"] += 1
        if is_frl:
            counts["freelance"] += 1
        if is_rem:
            counts["remote"] += 1
        if doc_id in saved_set:
            counts["saved"] += 1
        if doc_id in applied_set:
            counts["applied"] += 1

        jt = (doc.get("job_type") or "").lower()
        if jt:
            job_type_counts[jt] = job_type_counts.get(jt, 0) + 1

        wm_key = "remote" if is_rem else "onsite"
        work_mode_counts[wm_key] = work_mode_counts.get(wm_key, 0) + 1

        loc_val = doc.get("location")
        norm_loc = _normalize_location_facet(doc)
        if norm_loc:
            city_counts[norm_loc] = city_counts.get(norm_loc, 0) + 1
            location_counts[norm_loc] = city_counts[norm_loc]

        exp_val = doc.get("experience_required")
        exp_bucket = _normalize_exp_bucket(doc)
        experience_counts[exp_bucket] = experience_counts.get(exp_bucket, 0) + 1

        sal_val = doc.get("salary_range")
        for b_key, b_label, _, _ in COMPENSATION_BUCKETS:
            if b_key in get_matching_compensation_buckets(sal_val):
                salary_counts[b_label] = salary_counts.get(b_label, 0) + 1

        # Apply source filter (HireQ Direct vs External Partner)
        if source_type == "direct" and is_ext:
            continue
        if source_type == "external" and not is_ext:
            continue

        # Apply active quick filter & sidebar filters
        if quick_filter == "high_match" and score < 75:
            continue
        if quick_filter == "india" and not is_ind:
            continue
        if quick_filter == "worldwide_remote" and not is_wwr:
            continue
        if quick_filter == "intern_fresher" and not is_inf:
            continue
        if quick_filter == "freelance" and not is_frl:
            continue
        if quick_filter == "remote" and not is_rem:
            continue
        if quick_filter == "saved" and doc_id not in saved_set:
            continue
        if quick_filter == "applied" and doc_id not in applied_set:
            continue

        if saved_only and doc_id not in saved_set:
            continue
        if job_type and jt != job_type.lower():
            continue
        if location:
            loc_l = location.lower()
            city_l = (doc.get("city") or "").lower()
            norm_loc_l = (norm_loc or "").lower()
            raw_loc_l = (loc_val or "").lower()
            if loc_l != norm_loc_l and loc_l not in city_l and loc_l not in raw_loc_l:
                continue
        if experience:
            if experience.lower() == "fresher":
                if not is_inf:
                    continue
            elif exp_bucket.lower() != experience.lower() and (exp_val or "").lower() != experience.lower():
                continue
        if work_mode == "remote" and not is_rem:
            continue
        if work_mode == "onsite" and is_rem:
            continue
        if salary_range and not match_compensation_bucket(sal_val, salary_range):
            continue

        if search and search.strip():
            term = search.strip().lower()
            title_l = (doc.get("title") or "").lower()
            comp_l = (doc.get("company") or "").lower()
            city_l = (doc.get("city") or "").lower()
            skills_match = any(term in s.lower() for s in (doc.get("required_skills") or []))
            if term not in title_l and term not in comp_l and term not in city_l and not skills_match:
                continue

        scored_docs.append((doc, score, rank_score))

    # Sort filtered pool
    def _created_ts(d: Dict[str, Any]) -> float:
        c = d.get("created_at")
        if isinstance(c, datetime):
            if c.tzinfo is None:
                c = c.replace(tzinfo=timezone.utc)
            return c.timestamp()
        return 0.0

    if sort_by == "match":
        scored_docs.sort(key=lambda item: (item[2], item[1], _created_ts(item[0])), reverse=True)
    elif sort_by == "salary_high":
        scored_docs.sort(key=lambda item: (_parse_max_salary(item[0].get("salary_range")), _created_ts(item[0])), reverse=True)
    elif sort_by == "company":
        scored_docs.sort(key=lambda item: (item[0].get("company") or item[0].get("title") or "").lower())
    else:
        scored_docs.sort(key=lambda item: _created_ts(item[0]), reverse=True)

    total = len(scored_docs)
    total_pages = max(1, (total + limit - 1) // limit)
    safe_page = min(page, total_pages)
    start = (safe_page - 1) * limit
    page_items = scored_docs[start : start + limit]

    # Hydrate full JobDescription docs only for the visible page, preserving computed match_score
    page_ids = [item[0]["_id"] for item in page_items]
    score_by_oid = {item[0]["_id"]: item[1] for item in page_items}
    hydrated_jobs: List[JobDescriptionResponse] = []
    if page_ids:
        full_docs = await JobDescription.find({"_id": {"$in": page_ids}}).to_list()
        by_id = {doc.id: doc for doc in full_docs}
        for oid in page_ids:
            full_doc = by_id.get(oid)
            if full_doc:
                hydrated_jobs.append(build_job_response(full_doc, match_score=score_by_oid.get(oid)))

    priority_cities = [
        "Bengaluru", "Hyderabad", "Gurugram", "Delhi NCR", "Noida",
        "Mumbai", "Pune", "Chennai", "Kolkata", "India (Flexible)", "Remote",
    ]
    sorted_locations = sorted(
        city_counts.keys(),
        key=lambda loc: (
            0 if loc in priority_cities else 1,
            priority_cities.index(loc) if loc in priority_cities else 0,
            -city_counts.get(loc, 0),
            loc,
        ),
    )[:15]
    sorted_exp_options = [opt for opt in _CANONICAL_EXP_ORDER if experience_counts.get(opt, 0) > 0]
    sorted_salary_options = [lbl for _, lbl, _, _ in COMPENSATION_BUCKETS if salary_counts.get(lbl, 0) > 0]

    return PaginatedJobsFeedResponse(
        jobs=hydrated_jobs,
        total=total,
        page=safe_page,
        limit=limit,
        total_pages=total_pages,
        counts=counts,
        facets={
            "locations": sorted_locations,
            "experience_options": sorted_exp_options,
            "salary_options": sorted_salary_options,
            "job_types": job_type_counts,
            "work_modes": work_mode_counts,
            "location_counts": location_counts,
            "experience_counts": experience_counts,
            "salary_counts": salary_counts,
        },
    )
