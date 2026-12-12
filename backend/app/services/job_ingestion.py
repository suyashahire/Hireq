"""
Job Ingestion Service - Automated job search and ingestion from external platforms
(Greenhouse, Lever, Ashby, Remotive) into HireQ.
Operating at $0 cost using open public APIs.
"""

import asyncio
import hashlib
import html
import json
import logging
import os
import random
import re
import time
import xml.etree.ElementTree as ET
from typing import List, Dict, Any, Optional, Set
from datetime import datetime, timezone, timedelta
from contextlib import asynccontextmanager
import httpx
from pymongo import UpdateOne

try:
    from app.database import get_collection
    from app.models.job import JobDescription, ApplicationMode
    from app.models.user import User, UserRole
    from app.services.job_parser import JobParserService
    from app.services.salary_utils import extract_salary_from_text, format_salary_for_region
    from app.services.watchlist_data import DEFAULT_WATCHLIST
except ImportError:
    from backend.app.database import get_collection
    from backend.app.models.job import JobDescription, ApplicationMode
    from backend.app.models.user import User, UserRole
    from backend.app.services.job_parser import JobParserService
    from backend.app.services.salary_utils import extract_salary_from_text, format_salary_for_region
    from backend.app.services.watchlist_data import DEFAULT_WATCHLIST

logger = logging.getLogger(__name__)


class JobIngestionService:
    """Service for auto-syncing external job postings into HireQ."""

    def __init__(self):
        self.parser = JobParserService()
        self.timeout = httpx.Timeout(20.0, connect=6.0, pool=30.0)
        self._blocked_until: Dict[str, float] = {}
        self._default_headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            "Accept": "application/json",
        }

    @asynccontextmanager
    async def _http_client(self, client: Optional[httpx.AsyncClient] = None):
        """Yield a shared AsyncClient when provided or create an ephemeral one."""
        if client is not None:
            yield client
            return
        async with httpx.AsyncClient(timeout=self.timeout, headers=self._default_headers) as local_client:
            yield local_client

    def _generate_fingerprint(self, company: str, title: str, location: Optional[str]) -> str:
        """Create unique SHA-256 fingerprint for deduplication."""
        norm_company = (company or "").strip().lower()
        norm_title = (title or "").strip().lower()
        norm_loc = (location or "remote").strip().lower()
        raw = f"{norm_company}:{norm_title}:{norm_loc}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def _html_to_markdown(self, raw_html: Optional[str]) -> str:
        """Convert raw job HTML into clean, well-formatted Markdown with preserved structure."""
        if not raw_html:
            return ""

        # 1. Iteratively unescape HTML entities (&lt;h3&gt;, &amp;nbsp;, &#39;, etc.)
        text = raw_html
        for _ in range(3):
            unescaped = html.unescape(text)
            if unescaped == text:
                break
            text = unescaped

        text = text.replace('\xa0', ' ').replace('\r\n', '\n').replace('\r', '\n')

        # 2. Strip script/style blocks completely before parsing tags
        text = re.sub(r'<(?:script|style)\b[^>]*>.*?</(?:script|style)>', ' ', text, flags=re.IGNORECASE | re.DOTALL)

        # 3. Normalize HTML headers (<h1-h6>), stripping nested inline tags inside headings
        def _clean_heading(m: re.Match) -> str:
            inner = re.sub(r'<[^>]+>', ' ', m.group(2))
            inner = re.sub(r'\s+', ' ', inner).strip().rstrip(':')
            return f"\n\n### {inner}\n" if inner else "\n"

        text = re.sub(r'<h([1-6])\b[^>]*>(.*?)</h\1>', _clean_heading, text, flags=re.IGNORECASE | re.DOTALL)

        # 4. Promote standalone bold paragraphs (<p><strong>Heading</strong></p>) into ### Headings
        def _clean_bold_para(m: re.Match) -> str:
            inner = re.sub(r'<[^>]+>', ' ', m.group(1))
            inner = re.sub(r'\s+', ' ', inner).strip()
            clean_title = inner.rstrip(':')
            if 3 <= len(clean_title) <= 65 and '.' not in clean_title and not clean_title.startswith(('http', '•', '-')):
                return f"\n\n### {clean_title}\n"
            return f"\n\n**{inner}**\n\n"

        text = re.sub(
            r'<p\b[^>]*>\s*(?:<span\b[^>]*>)?\s*<(?:strong|b)\b[^>]*>(.*?)</(?:strong|b)>\s*(?:</span>)?\s*:?\s*</p>',
            _clean_bold_para,
            text,
            flags=re.IGNORECASE | re.DOTALL,
        )

        # 5. Convert list items cleanly before stripping remaining tags
        def _clean_li(m: re.Match) -> str:
            inner = re.sub(r'<br\s*/?>', ' ', m.group(1), flags=re.IGNORECASE)
            inner = re.sub(r'</?(?:p|div|span)\b[^>]*>', ' ', inner, flags=re.IGNORECASE)
            inner = re.sub(r'<(?:strong|b)\b[^>]*>(.*?)</(?:strong|b)>', r'**\1**', inner, flags=re.IGNORECASE | re.DOTALL)
            inner = re.sub(r'<[^>]+>', ' ', inner)
            inner = re.sub(r'[ \t]+', ' ', inner).strip()
            return f"\n• {inner}" if inner else ""

        text = re.sub(r'<li\b[^>]*>(.*?)</li>', _clean_li, text, flags=re.IGNORECASE | re.DOTALL)

        # 6. Preserve inline strong/bold text outside headings and lists
        text = re.sub(r'<(?:strong|b)\b[^>]*>(.*?)</(?:strong|b)>', r'**\1**', text, flags=re.IGNORECASE | re.DOTALL)

        # 7. Convert breaks and block containers
        text = re.sub(r'<br\s*/?>', '\n', text, flags=re.IGNORECASE)
        text = re.sub(r'</(?:p|div|section|article|ul|ol)>', '\n\n', text, flags=re.IGNORECASE)

        # 8. Remove any remaining HTML tags and run one final unescape pass
        text = re.sub(r'<[^>]+>', ' ', text)
        text = html.unescape(text).replace('\xa0', ' ')

        # 9. Normalize line-by-line whitespace while keeping bullet/header structure intact
        cleaned_lines: List[str] = []
        for line in text.split('\n'):
            line_str = re.sub(r'[ \t]+', ' ', line).strip()
            # Clean empty markdown bold artifacts like ** **
            line_str = re.sub(r'\*\*\s*\*\*', '', line_str).strip()
            # Clean bullet prefixes
            if re.match(r'^[•\-\*]\s+', line_str) and not line_str.startswith('**'):
                line_str = '• ' + re.sub(r'^[•\-\*]\s+', '', line_str)
            if line_str:
                cleaned_lines.append(line_str)
            elif cleaned_lines and cleaned_lines[-1] != "":
                cleaned_lines.append("")

        text = '\n'.join(cleaned_lines)

        # 10. Collapse excessive newlines (max 2 consecutive)
        text = re.sub(r'\n{3,}', '\n\n', text).strip()
        return text

    _NON_LATIN_RE = re.compile(r'[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0590-\u05ff\u0e00-\u0e7f]')
    _NON_ENGLISH_TITLE_RE = re.compile(
        r'(?:\((?:m/w/d|w/m/d|m/f/d|f/m/d|f/h/x|h/f|m/w/x|d/f/m|gn|all genders)\))'
        r'|\b(?:entwickler|ingenieur|berater|werkstudent|praktikant|mitarbeiter|spezialist|geschäftsführer'
        r'|développeur|ingénieur|stagiaire|responsable|analyste|chef de projet|comptable|juriste'
        r'|desarrollador|desenvolvedor|ingeniero|tecnico|técnico|programista|inżynier|specjalista)\b',
        re.IGNORECASE,
    )
    _NON_ENGLISH_STOPWORDS_RE = re.compile(
        r'\b(?:und|der|die|das|mit|für|wir|suchen|ihre|unsere|bei|werden|über|sie|eine|zum|zur'
        r'|vous|nous|avec|pour|dans|les|des|une|votre|notre|être|rejoindre|poste|profil'
        r'|para|con|los|las|nuestro|requisitos|funciones|experiencia|empresa'
        r'|trabalho|você|nossa|sobre|vaga|conhecimento|atuação'
        r'|een|met|voor|bij|ons|onze|jij|het|van|wij|werken'
        r'|oraz|dla|pracy|naszym|wymagania|oferujemy|stanowisko)\b',
        re.IGNORECASE,
    )
    _ENGLISH_STOPWORDS_RE = re.compile(
        r'\b(?:the|and|with|for|you|your|our|we|are|will|this|that|from|have|experience|team|work|skills)\b',
        re.IGNORECASE,
    )

    def _is_english(self, title: str, description: str = "") -> bool:
        """Return True strictly for English job postings (excludes CJK, DE/FR/ES/PT/NL/PL postings)."""
        t = (title or "").strip()
        if not t:
            return False
        if len(self._NON_LATIN_RE.findall(t)) >= 2:
            return False
        if self._NON_ENGLISH_TITLE_RE.search(t):
            return False

        sample = (description or "")[:2000]
        if len(self._NON_LATIN_RE.findall(sample)) >= 12:
            return False

        non_en_hits = len(self._NON_ENGLISH_STOPWORDS_RE.findall(sample))
        if non_en_hits >= 5:
            en_hits = len(self._ENGLISH_STOPWORDS_RE.findall(sample))
            if en_hits < 5 or non_en_hits > en_hits * 0.55:
                return False
        return True

    _ALLOWED_DOMAIN_RE = re.compile(
        r'\b(?:'
        # Engineering / Tech
        r'engineer(?:ing)?|developer|programmer|architect|devops|sre|site reliability|'
        r'platform|infrastructure|cloud|security|cybersecurity|appsec|infosec|sysadmin|'
        r'software|frontend|front-end|front end|backend|back-end|back end|fullstack|full-stack|full stack|'
        r'mobile|ios|android|flutter|react|embedded|firmware|kernel|compiler|robotics|hardware|'
        r'asic|fpga|vlsi|qa|quality assurance|sdet|test(?:ing)?|member of technical staff|mts|'
        r'tech lead|technical lead|cto|solutions engineer|sales engineer|field engineer|'
        r'customer engineer|forward deployed|implementation engineer|integration engineer|'
        r'developer advocate|devrel|technical writer|blockchain|web3|smart contract|dba|database|'
        r'support engineer|technical support|helpdesk|it specialist|systems administrator|'
        r'ai|ml|machine learning|deep learning|llm|genai|nlp|computer vision|research scientist|applied scientist|quant(?:itative)?|'
        # Early-career / Campus
        r'trainee|apprentice|graduate engineer|fresher|sde[- ]?1|sde[- ]?i|campus hire|'
        # Product
        r'product manager|product lead|product owner|head of product|vp (?:of )?product|director of product|'
        r'technical program manager|tpm|product operations|product ops|product strategist|product analyst|'
        # Data
        r'data scientist|data engineer|data analyst|analytics engineer|business intelligence|bi developer|'
        r'data architect|data platform|mlops|dataops|statistician|'
        # Design
        r'designer|ux|ui|ui/ux|ux/ui|user experience|user interface|product design|visual design|'
        r'interaction design|design systems?|ux researcher?|user research(?:er)?|design lead|head of design|vp (?:of )?design'
        r')\b',
        re.IGNORECASE,
    )

    # Regex to identify internship roles by title (keeps full-time fresher roles as full-time)
    _INTERN_TITLE_RE = re.compile(
        r'\b(?:intern(?:ship)?|co-?op|summer analyst|winter intern|apprentice)\b',
        re.IGNORECASE,
    )

    # Regex to identify early-career roles broadly (for priority bucketing)
    _EARLY_CAREER_RE = re.compile(
        r'\b(?:intern(?:ship)?|co-?op|summer analyst|winter intern|apprentice|'
        r'graduate engineer|fresher|sde[- ]?1|sde[- ]?i|campus|trainee|'
        r'entry[\s-]level|junior|jr\.?|new grad)\b',
        re.IGNORECASE,
    )

    def _infer_job_type(self, raw_type: Optional[str], title: str) -> str:
        """Infer job_type from title keywords first, then fall back to raw_type mapping."""
        t = (raw_type or "").lower().strip()
        if self._INTERN_TITLE_RE.search(title or "") or "intern" in t:
            return "internship"
        if t in ("contract", "freelance", "contractor"):
            return "contract"
        if t in ("part-time", "parttime", "part_time"):
            return "part-time"
        return "full-time"
    _EXCLUDED_DOMAIN_RE = re.compile(
        r'\b(?:'
        r'account executive|sales development|sdr|bdr|sales representative|sales manager|account manager|'
        r'customer success|recruiter|talent acquisition|people partner|human resources|\bhr\b|'
        r'legal|counsel|paralegal|attorney|compliance|accountant|accounting|controller|payroll|tax|'
        r'collections|billing|procurement|ad rater|search quality rater|content moderator|trust & safety|'
        r'executive assistant|office manager|workplace|facilities|real estate|supply chain|logistics|'
        r'warehouse|driver|nurse|physician|clinical|pharmacist|tutor|teacher|chef|courier|receptionist|'
        r'data entry|translator|annotator|labeler|product marketing|growth marketing|social media|public relations'
        r')\b',
        re.IGNORECASE,
    )

    def _is_tech_product_data_design(self, title: str, department: str = "", description: str = "") -> bool:
        """Strictly keep Tech/Engineering, Product, Data, and Design roles; exclude sales/legal/ops/finance/raters."""
        t = (title or "").strip()
        dept = (department or "").strip()
        if not t:
            return False

        # Strong negative exclusions unless overridden by explicit core tech/product/data/design title
        core_override = re.search(
            r'\b(?:software engineer|data engineer|data scientist|data analyst|analytics engineer|'
            r'product manager|product designer|ux designer|ui designer|security engineer|devops|sre|'
            r'machine learning|ml engineer|ai engineer|qa engineer|sdet|sales engineer|solutions architect|solutions engineer)\b',
            t,
            re.IGNORECASE,
        )
        if self._EXCLUDED_DOMAIN_RE.search(t) and not core_override:
            return False

        if self._ALLOWED_DOMAIN_RE.search(t):
            return True

        # Check ambiguous engineering/technical leadership or intern/trainee titles backed by department
        ambiguous_title = re.search(
            r'\b(?:intern|trainee|apprentice|fresher|graduate|associate|specialist|lead|director|manager|head|vp|staff|principal|scientist|analyst)\b',
            t,
            re.IGNORECASE,
        )
        if ambiguous_title and dept:
            if self._ALLOWED_DOMAIN_RE.search(dept) and not self._EXCLUDED_DOMAIN_RE.search(dept):
                return True

        return False

    def _select_prioritized_items(
        self,
        items: List[Any],
        get_title,
        get_loc,
        get_desc,
        get_dept,
        limit: int,
    ) -> List[Any]:
        """
        Filter raw ATS items to English + Tech/Product/Data/Design roles and keep ONLY
        India roles (any work mode, prioritizing early-career first) and Worldwide Remote roles.
        Outside-India onsite/hybrid and country-locked foreign postings are excluded.
        """
        early_india_items: List[Any] = []
        india_items: List[Any] = []
        early_worldwide_items: List[Any] = []
        worldwide_items: List[Any] = []

        for item in items:
            title = get_title(item)
            dept = get_dept(item)
            desc = get_desc(item)
            if not self._is_english(title, desc):
                continue
            if not self._is_tech_product_data_design(title, dept, desc):
                continue

            loc_meta = self._detect_location_metadata(get_loc(item))
            is_early = bool(self._EARLY_CAREER_RE.search(title or ""))
            if loc_meta["is_india"]:
                (early_india_items if is_early else india_items).append(item)
            elif loc_meta.get("is_worldwide_remote"):
                (early_worldwide_items if is_early else worldwide_items).append(item)

        india_cap = max(limit * 4, 250)
        selected_india = (early_india_items + india_items)[:india_cap]
        selected_worldwide = (early_worldwide_items + worldwide_items)[:limit]
        return selected_india + selected_worldwide

    def _strip_html(self, text: Optional[str]) -> str:
        """Legacy helper - now routes through structured markdown cleaner."""
        return self._html_to_markdown(text)

    def _extract_experience(self, text: str) -> str:
        """Extract experience requirement using regex patterns."""
        match = re.search(r"(\d+[\-\+]?\s*(?:to\s*\d+)?)\s*(?:years?|yrs?)(?:\s+of)?\s+experience", text, re.IGNORECASE)
        if match:
            return f"{match.group(1)} years"
        match2 = re.search(r"(\d+\+?)\s*years?", text, re.IGNORECASE)
        if match2:
            return f"{match2.group(1)} years"
        return "Not specified"

    def _detect_location_metadata(self, location_str: Optional[str]) -> Dict[str, Any]:
        """
        Extract structured location metadata:
        - is_india: boolean flag indicating if role is located in India or India-remote
        - city: detected primary city
        - country: detected country
        """
        if not location_str:
            return {"is_india": False, "city": None, "country": "Remote"}

        # Clean stray leading dashes/prefixes (e.g. "-REMOTE")
        loc = re.sub(r'^[\-\s–•]+', '', location_str).strip()
        if not loc:
            return {"is_india": False, "city": None, "country": "Remote"}
        loc_lower = loc.lower()

        # Specific Indian Cities & Tech Hubs mapping
        india_cities = [
            ("bengaluru", "Bengaluru"),
            ("bangalore", "Bengaluru"),
            ("hyderabad", "Hyderabad"),
            ("gurugram", "Gurugram"),
            ("gurgaon", "Gurugram"),
            ("noida", "Noida"),
            ("delhi", "New Delhi"),
            ("new delhi", "New Delhi"),
            ("ncr", "Delhi NCR"),
            ("mumbai", "Mumbai"),
            ("navi mumbai", "Mumbai"),
            ("pune", "Pune"),
            ("chennai", "Chennai"),
            ("kolkata", "Kolkata"),
            ("ahmedabad", "Ahmedabad"),
            ("jaipur", "Jaipur"),
            ("kochi", "Kochi"),
            ("cochin", "Kochi"),
            ("indore", "Indore"),
            ("chandigarh", "Chandigarh"),
            ("thiruvananthapuram", "Thiruvananthapuram"),
            ("trivandrum", "Thiruvananthapuram"),
            ("coimbatore", "Coimbatore"),
        ]

        # Check for Indian tech hub match
        is_india = False
        detected_city = None

        for pattern, city_name in india_cities:
            if re.search(r'\b' + re.escape(pattern) + r'\b', loc_lower):
                is_india = True
                detected_city = city_name
                break

        if not is_india:
            if re.search(r'\bindia\b', loc_lower):
                is_india = True
                detected_city = "India (Flexible)"

        # Worldwide Remote detection (strict: exclude US/EU/country-locked remote postings)
        is_worldwide_remote = False
        if not is_india:
            explicit_worldwide = any(
                term in loc_lower
                for term in ["worldwide", "anywhere", "global", "all locations", "everywhere", "work from anywhere"]
            )
            if explicit_worldwide:
                # Guard against contradictions like "Anywhere in the US" or "Global - US Only"
                explicit_us_only = any(
                    term in loc_lower
                    for term in [
                        "in the us", "in usa", "in the u.s", "continental u.s", "us only", "usa only",
                        "within the us", "united states only", "within canada", "remote us",
                    ]
                )
                if not explicit_us_only:
                    is_worldwide_remote = True
            elif "remote" in loc_lower:
                restriction_terms = [
                    "us only", "usa only", "united states", "u.s.", "us remote", "remote us", "remote - us",
                    "remote (us)", "remote, us", "in the us", "continental u.s", "north america", "americas only",
                    "canada", "uk only", "united kingdom", "u.k.", "europe", "eu only", "eu-only",
                    "emea", "latam", "latin america", "poland", "germany", "france", "spain",
                    "italy", "netherlands", "portugal", "ireland", "sweden", "norway", "denmark",
                    "finland", "switzerland", "austria", "belgium", "czech", "romania", "ukraine",
                    "brazil", "mexico", "argentina", "colombia", "chile", "australia", "new zealand",
                    "japan", "singapore", "korea", "israel", "uae", "dubai", "south africa",
                    "time zone", "timezone", "est ", "pst ", "cst ", "mst ", "cet", "gmt",
                    "san francisco", "new york", "seattle", "austin", "boston", "chicago",
                    "los angeles", "dallas", "houston", "london", "berlin", "paris", "toronto",
                    "vancouver", "amsterdam", "dublin", "warsaw", "munich", "madrid", "barcelona",
                    "sydney", "tokyo", "tel aviv",
                ]
                has_restriction = any(k in loc_lower for k in restriction_terms)
                # Catch US state codes ("Remote, CA", "Remote - AZ", "Remote - TX", "US-NY") and country tags
                has_state_or_country = bool(re.search(
                    r'(?:(?:,|[-–/])\s*(?:us|usa|uk|al|ak|az|ar|ca|co|ct|dc|de|fl|ga|hi|ia|id|il|in|ks|ky|la|ma|md|me|mi|mn|mo|ms|mt|nc|nd|ne|nh|nj|nm|nv|ny|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|va|vt|wa|wi|wv|wy|fr|es|pl|nl|pt|ie|se|au|jp|br|mx)\b)'
                    r'|(?:\b(?:remote|hybrid)\s*[-–/\s]\s*(?:us|usa|uk|eu|emea|latam|canada|americas)\b)',
                    loc_lower,
                ))
                if not has_restriction and not has_state_or_country:
                    is_worldwide_remote = True

        if is_india:
            return {
                "is_india": True,
                "is_worldwide_remote": is_worldwide_remote,
                "city": detected_city or "India",
                "country": "India"
            }

        # Non-India location heuristics
        country = None
        if "remote" in loc_lower or "anywhere" in loc_lower or "worldwide" in loc_lower:
            country = "Remote"
        elif "united states" in loc_lower or "usa" in loc_lower or "us" in loc_lower or re.search(r',\s*[A-Z]{2}\b', loc):
            country = "United States"
        elif "united kingdom" in loc_lower or "london" in loc_lower or "uk" in loc_lower:
            country = "United Kingdom"
        elif "canada" in loc_lower or "toronto" in loc_lower or "vancouver" in loc_lower:
            country = "Canada"
        elif "germany" in loc_lower or "berlin" in loc_lower or "munich" in loc_lower:
            country = "Germany"
        elif "singapore" in loc_lower:
            country = "Singapore"
        else:
            country = loc.split(",")[-1].strip() if "," in loc else loc

        # Approximate city (sanitize away role titles, comp notes, or overly long phrases)
        city = loc.split(",")[0].strip() if "," in loc else (None if "remote" in loc_lower else loc)
        if not self._is_valid_city_label(city):
            city = "Remote" if "remote" in loc_lower else None

        return {
            "is_india": False,
            "is_worldwide_remote": is_worldwide_remote,
            "city": city,
            "country": country or "Global"
        }

    _NON_LOCATION_CITY_RE = re.compile(
        r'\b(?:engineer(?:s|ing)?|developer|programmer|scientist|designer|architect|'
        r'manager|analyst|intern(?:ship)?|director|founding|founder|product|frontend|'
        r'front-end|backend|back-end|fullstack|full-stack|full stack|devops|sre|'
        r'rev\s*share|multiple|various|hiring|salary|equity|compensation)\b',
        re.IGNORECASE,
    )
    _HN_LOCATION_HINT_RE = re.compile(
        r'\b(?:remote|onsite|on-site|hybrid|in-person|anywhere|worldwide|global|'
        r'india|bengaluru|bangalore|hyderabad|mumbai|pune|delhi|gurugram|noida|chennai|'
        r'us|usa|u\.s\.|uk|europe|emea|latam|canada|germany|singapore|australia|'
        r'san francisco|sf|new york|nyc|london|berlin|toronto|seattle|austin|boston|'
        r'chicago|amsterdam|dublin|paris)\b|,\s*[A-Z]{2}\b',
        re.IGNORECASE,
    )

    def _is_valid_city_label(self, city: Optional[str]) -> bool:
        """Return True when a candidate city label looks like a real place rather than a job title or note."""
        if not city:
            return False
        cleaned = city.strip()
        if len(cleaned) < 2 or len(cleaned) > 35:
            return False
        if cleaned.startswith("-") or "%" in cleaned or "http" in cleaned.lower():
            return False
        if re.match(r'^\d+\s+(?:days?|hrs?|hours?|months?|years?)', cleaned, re.IGNORECASE):
            return False
        if self._NON_LOCATION_CITY_RE.search(cleaned):
            return False
        return True

    def _parse_hn_header_parts(self, header_line: str) -> Dict[str, str]:
        """
        Parse pipe-delimited `Ask HN: Who is hiring?` header lines cleanly regardless of whether
        authors write `Company | Location | Role` or `Company | Role | Location`.
        """
        parts = [p.strip() for p in (header_line or "").split("|") if p.strip()]
        if len(parts) < 2:
            return {}

        company = re.sub(r'\s*\(\s*https?://[^)]+\)\s*', '', parts[0]).strip()[:50] or parts[0][:50]
        body_parts = parts[1:]

        # Handle headers starting with "Location: ..."
        if parts[0].lower().startswith("location:"):
            company = "Startup (HN)"
            body_parts = parts

        loc_candidates: List[str] = []
        role_candidates: List[str] = []
        emp_only_re = re.compile(r'^(?:full[- ]?time|part[- ]?time|contract|freelance|internship)$', re.IGNORECASE)

        for seg in body_parts:
            seg_clean = re.sub(r'^location:\s*', '', seg, flags=re.IGNORECASE)
            seg_clean = re.sub(r'^[\-\s–•]+', '', seg_clean).strip()
            if not seg_clean or "http" in seg_clean.lower() or "www." in seg_clean.lower():
                continue
            if emp_only_re.match(seg_clean):
                continue

            has_role = bool(self._NON_LOCATION_CITY_RE.search(seg_clean))
            has_loc = bool(self._HN_LOCATION_HINT_RE.search(seg_clean))

            if has_loc and not has_role:
                loc_candidates.append(seg_clean)
            elif has_role and not has_loc:
                role_candidates.append(seg_clean)
            elif "%" in seg_clean or "rev share" in seg_clean.lower():
                continue
            elif has_loc:
                loc_candidates.append(seg_clean)
            elif not loc_candidates and self._is_valid_city_label(seg_clean.split(",")[0]):
                loc_candidates.append(seg_clean)
            else:
                role_candidates.append(seg_clean)

        loc = (loc_candidates[0] if loc_candidates else ("Remote" if "remote" in header_line.lower() else "Remote"))[:60]
        if re.fullmatch(r'remote', loc, re.IGNORECASE):
            loc = "Remote"

        role_title = (role_candidates[0] if role_candidates else "Software Engineer")[:70]
        if "http" in role_title.lower() or "www." in role_title.lower():
            role_title = "Founding Full-Stack / Systems Engineer"

        return {"company": company, "location": loc, "title": role_title}

    async def _get_or_create_system_user_id(self) -> str:
        """Get or create system user ID for external job attribution."""
        admin = await User.find_one({"role": UserRole.ADMIN})
        if admin:
            return str(admin.id)
        first_user = await User.find_one()
        if first_user:
            return str(first_user.id)
        return "system_job_sync"

    # ==================== ATS Fetchers ====================

    async def fetch_greenhouse_jobs(
        self, board_slug: str, company_name: str, limit: int = 30, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active jobs from Greenhouse public boards API."""
        url = f"https://boards-api.greenhouse.io/v1/boards/{board_slug}/jobs?content=true"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Greenhouse board {board_slug} returned {res.status_code}")
                    return []

                data = res.json()
                all_raw = data.get("jobs", [])
                raw_jobs = self._select_prioritized_items(
                    all_raw,
                    get_title=lambda x: (x.get("title") or "").strip(),
                    get_loc=lambda x: (x.get("location") or {}).get("name") or "Remote",
                    get_desc=lambda x: x.get("content") or "",
                    get_dept=lambda x: ", ".join(d.get("name", "") for d in (x.get("departments") or []) if isinstance(d, dict)),
                    limit=limit,
                )

                for item in raw_jobs:
                    title = item.get("title", "").strip()
                    loc = item.get("location", {}).get("name") or "Remote"
                    raw_content = item.get("content", "")
                    clean_desc = self._strip_html(raw_content)
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"Exciting engineering role for {title} at {company_name}."

                    apply_url = item.get("absolute_url")
                    ext_id = str(item.get("id"))

                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "greenhouse",
                    })
        except Exception as e:
            logger.error(f"Error fetching Greenhouse jobs for {company_name} ({board_slug}): {e}")

        return jobs

    async def fetch_lever_jobs(
        self, company_slug: str, company_name: str, limit: int = 30, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active jobs from Lever public postings API."""
        url = f"https://api.lever.co/v0/postings/{company_slug}?mode=json"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Lever board {company_slug} returned {res.status_code}")
                    return []

                all_raw = res.json()
                if not isinstance(all_raw, list):
                    return []
                raw_jobs = self._select_prioritized_items(
                    all_raw,
                    get_title=lambda x: (x.get("text") or "").strip(),
                    get_loc=lambda x: (x.get("categories") or {}).get("location") or (x.get("categories") or {}).get("workplaceType") or "Remote",
                    get_desc=lambda x: x.get("descriptionPlain") or x.get("description") or "",
                    get_dept=lambda x: " ".join(
                        str(v) for v in [
                            (x.get("categories") or {}).get("department", ""),
                            (x.get("categories") or {}).get("team", ""),
                        ] if v
                    ),
                    limit=limit,
                )

                for item in raw_jobs:
                    title = item.get("text", "").strip()
                    cats = item.get("categories", {})
                    loc = cats.get("location") or cats.get("workplaceType") or "Remote"

                    # Assemble structured Markdown from Lever description + lists[] + additional
                    desc_parts: List[str] = []
                    intro_md = self._html_to_markdown(item.get("description") or item.get("descriptionPlain") or "")
                    if intro_md:
                        desc_parts.append(intro_md)

                    for sec in (item.get("lists") or []):
                        if not isinstance(sec, dict):
                            continue
                        sec_title = (sec.get("text") or "").strip().rstrip(':')
                        sec_body = self._html_to_markdown(sec.get("content") or "")
                        if sec_title and sec_body:
                            desc_parts.append(f"### {sec_title}\n{sec_body}")
                        elif sec_body:
                            desc_parts.append(sec_body)

                    extra_md = self._html_to_markdown(item.get("additional") or item.get("additionalPlain") or "")
                    if extra_md:
                        desc_parts.append(extra_md)

                    clean_desc = "\n\n".join(desc_parts).strip()
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"{title} opportunity at {company_name}."

                    apply_url = item.get("applyUrl") or item.get("hostedUrl")
                    ext_id = str(item.get("id"))

                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "lever",
                    })
        except Exception as e:
            logger.error(f"Error fetching Lever jobs for {company_name} ({company_slug}): {e}")

        return jobs

    async def fetch_ashby_jobs(
        self, board_slug: str, company_name: str, limit: int = 30, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active jobs from Ashby public postings API."""
        url = f"https://api.ashbyhq.com/posting-api/job-board/{board_slug}"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Ashby board {board_slug} returned {res.status_code}")
                    return []

                data = res.json()
                all_raw = data.get("jobs", [])
                raw_jobs = self._select_prioritized_items(
                    all_raw,
                    get_title=lambda x: (x.get("title") or "").strip(),
                    get_loc=lambda x: x.get("location") or "Remote",
                    get_desc=lambda x: x.get("descriptionHtml") or x.get("descriptionPlain") or "",
                    get_dept=lambda x: x.get("department") or x.get("team") or "",
                    limit=limit,
                )

                for item in raw_jobs:
                    title = item.get("title", "").strip()
                    loc = item.get("location") or "Remote"
                    raw_content = item.get("descriptionHtml") or item.get("descriptionPlain") or ""
                    clean_desc = self._html_to_markdown(raw_content)
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"{title} opportunity at {company_name}."

                    apply_url = item.get("jobUrl") or item.get("applyUrl")
                    ext_id = str(item.get("id"))

                    emp_type = (item.get("employmentType") or "FullTime").lower()
                    job_type = "full-time"
                    if "contract" in emp_type:
                        job_type = "contract"
                    elif "part" in emp_type:
                        job_type = "part-time"
                    elif "intern" in emp_type:
                        job_type = "internship"

                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "ashby",
                        "job_type": job_type,
                    })
        except Exception as e:
            logger.error(f"Error fetching Ashby jobs for {company_name} ({board_slug}): {e}")

        return jobs

    async def fetch_remotive_jobs(
        self,
        category: Optional[str] = "software-dev",
        limit: int = 50,
        search: Optional[str] = None,
        client: Optional[httpx.AsyncClient] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active developer jobs from Remotive open API."""
        params: Dict[str, Any] = {"limit": limit}
        if category:
            params["category"] = category
        if search:
            params["search"] = search
        url = "https://remotive.com/api/remote-jobs"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url, params=params)
                if res.status_code != 200:
                    return []

                data = res.json()
                raw_jobs = data.get("jobs", [])[:limit]

                for item in raw_jobs:
                    title = item.get("title", "").strip()
                    company = item.get("company_name", "Tech Startup")
                    loc = item.get("candidate_required_location") or "Worldwide (Remote)"
                    clean_desc = self._html_to_markdown(item.get("description", ""))
                    apply_url = item.get("url")
                    ext_id = str(item.get("id"))
                    salary = item.get("salary") or None

                    jobs.append({
                        "title": title,
                        "company": company,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "salary_range": salary,
                        "source_platform": "remotive",
                        "job_type": "full-time",
                    })
        except Exception as e:
            logger.error(f"Error fetching Remotive jobs ({category}): {e}")

        return jobs

    async def fetch_remoteok_jobs(
        self, limit: int = 100, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active developer and engineering roles from RemoteOK open API."""
        url = "https://remoteok.com/api"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"RemoteOK API returned {res.status_code}")
                    return []

                data = res.json()
                raw_items = [item for item in data if isinstance(item, dict) and "position" in item][:limit]

                for item in raw_items:
                    title = item.get("position", "").strip()
                    company = item.get("company", "Remote Tech").strip()
                    loc = item.get("location") or "Worldwide (Remote)"
                    raw_desc = item.get("description", "")
                    clean_desc = self._html_to_markdown(raw_desc)
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"Worldwide remote engineering position for {title} at {company}."

                    apply_url = item.get("url") or item.get("apply_url")
                    ext_id = str(item.get("id"))

                    sal = None
                    s_min = item.get("salary_min")
                    s_max = item.get("salary_max")
                    if s_min and s_max and s_max > 0:
                        sal = f"${int(s_min // 1000)}k - ${int(s_max // 1000)}k USD"

                    jobs.append({
                        "title": title,
                        "company": company,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "salary_range": sal,
                        "source_platform": "remoteok",
                        "job_type": "full-time",
                    })
        except Exception as e:
            logger.error(f"Error fetching RemoteOK jobs: {e}")

        return jobs

    async def fetch_jobicy_jobs(
        self, limit: int = 50, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch international remote jobs from Jobicy public API."""
        url = f"https://jobicy.com/api/v2/remote-jobs?count={limit}"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Jobicy API returned {res.status_code}")
                    return []

                data = res.json()
                raw_items = data.get("jobs", [])[:limit]

                for item in raw_items:
                    title = item.get("jobTitle", "").strip()
                    company = item.get("companyName", "Tech Company").strip()
                    loc = item.get("jobGeo") or "Worldwide (Remote)"
                    raw_desc = item.get("jobDescription", "")
                    clean_desc = self._html_to_markdown(raw_desc)
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"Remote opportunity for {title} at {company}."

                    apply_url = item.get("url")
                    ext_id = str(item.get("id"))

                    sal = None
                    s_min = item.get("annualSalaryMin")
                    s_max = item.get("annualSalaryMax")
                    curr = item.get("salaryCurrency", "USD")
                    if s_min and s_max and s_max > 0:
                        sal = f"${int(s_min // 1000)}k - ${int(s_max // 1000)}k {curr}"

                    raw_type = item.get("jobType")
                    job_type = "full-time"
                    if isinstance(raw_type, list) and raw_type:
                        t = raw_type[0].lower()
                        if "contract" in t or "freelance" in t:
                            job_type = "contract"
                        elif "part" in t:
                            job_type = "part-time"

                    jobs.append({
                        "title": title,
                        "company": company,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "salary_range": sal,
                        "source_platform": "jobicy",
                        "job_type": job_type,
                    })
        except Exception as e:
            logger.error(f"Error fetching Jobicy jobs: {e}")

        return jobs

    async def fetch_hackernews_jobs(
        self, limit: int = 120, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetch direct founder and startup jobs from Hacker News official Firebase API
        (Ask HN: Who is hiring? / Freelancer threads).
        """
        jobs: List[Dict[str, Any]] = []
        user_url = "https://hacker-news.firebaseio.com/v0/user/whoishiring.json"

        try:
            async with self._http_client(client) as http:
                res = await http.get(user_url)
                if res.status_code != 200:
                    return []

                user_data = res.json()
                submitted = user_data.get("submitted", [])
                if not submitted:
                    return []

                target_thread_id = None
                for sub_id in submitted[:6]:
                    item_res = await http.get(f"https://hacker-news.firebaseio.com/v0/item/{sub_id}.json")
                    if item_res.status_code == 200:
                        item_data = item_res.json()
                        title = item_data.get("title", "")
                        if "who is hiring" in title.lower():
                            target_thread_id = sub_id
                            break

                if not target_thread_id:
                    target_thread_id = submitted[0]

                thread_res = await http.get(f"https://hacker-news.firebaseio.com/v0/item/{target_thread_id}.json")
                if thread_res.status_code != 200:
                    return []

                thread_data = thread_res.json()
                kids = thread_data.get("kids", [])[:limit]

                semaphore = asyncio.Semaphore(15)

                async def fetch_comment(kid: int):
                    async with semaphore:
                        try:
                            c_res = await http.get(f"https://hacker-news.firebaseio.com/v0/item/{kid}.json")
                            if c_res.status_code == 200:
                                return c_res.json()
                        except Exception:
                            return None
                        return None

                comments = await asyncio.gather(*[fetch_comment(k) for k in kids], return_exceptions=True)

                for c in comments:
                    if not isinstance(c, dict) or not c.get("text") or c.get("deleted") or c.get("dead"):
                        continue

                    raw_html = c["text"]
                    first_block = raw_html.split("<p>")[0]
                    first_clean = html.unescape(first_block)
                    first_clean = re.sub(r"<[^>]+>", " ", first_clean)
                    first_line = re.sub(r"\s+", " ", first_clean).strip()

                    parsed_hdr = self._parse_hn_header_parts(first_line)
                    if not parsed_hdr:
                        continue
                    company = parsed_hdr["company"]
                    loc = parsed_hdr["location"]
                    role_title = parsed_hdr["title"]

                    raw_lower = raw_html.lower()
                    is_contract = any(w in raw_lower for w in [
                        "contract", "freelance", "part-time", "part time", "hourly", "$/hr", "gig", "contractor"
                    ])

                    clean_desc = self._html_to_markdown(raw_html)

                    apply_url = f"https://news.ycombinator.com/item?id={c['id']}"
                    link_match = re.search(r"https?://[^\s<>\"'\)]+", raw_html)
                    if link_match:
                        apply_url = link_match.group(0)

                    sal = None
                    sal_match = re.search(r"(\$\d+[\d,kK]*(?:\s*-\s*\$?\d+[\d,kK]*)?(?:\s*(?:USD|/hr|/year|/mo))?)", raw_html)
                    if sal_match:
                        sal = sal_match.group(1).strip()

                    jobs.append({
                        "title": role_title,
                        "company": company,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": str(c["id"]),
                        "salary_range": sal,
                        "source_platform": "hackernews",
                        "job_type": "contract" if is_contract else "full-time",
                        "is_freelance": is_contract,
                    })

        except Exception as e:
            logger.error(f"Error fetching Hacker News jobs: {e}")

        return jobs

    async def fetch_himalayas_jobs(
        self, limit: int = 240, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch global remote & contractor roles from Himalayas public API using paginated offsets."""
        jobs: List[Dict[str, Any]] = []
        seen_ids: Set[str] = set()
        page_size = 20
        offsets = list(range(0, min(limit, 300), page_size))

        try:
            async with self._http_client(client) as http:
                sem = asyncio.Semaphore(5)

                async def fetch_page(off: int):
                    async with sem:
                        res = await http.get(f"https://himalayas.app/jobs/api?limit={page_size}&offset={off}")
                        if res.status_code != 200:
                            return []
                        return res.json().get("jobs", []) or []

                pages = await asyncio.gather(*[fetch_page(off) for off in offsets], return_exceptions=True)

                for page_items in pages:
                    if not isinstance(page_items, list):
                        continue
                    for item in page_items:
                        title = (item.get("title") or "").strip()
                        company = (item.get("companyName") or "Remote Tech").strip()
                        apply_url = item.get("applicationLink") or item.get("guid")
                        ext_id = str(item.get("guid") or f"{company}:{title}")
                        if not title or ext_id in seen_ids:
                            continue
                        seen_ids.add(ext_id)

                        loc_list = item.get("locationRestrictions") or []
                        loc = ", ".join(loc_list) if isinstance(loc_list, list) and loc_list else "Worldwide (Remote)"
                        raw_desc = item.get("description") or item.get("excerpt") or ""
                        clean_desc = self._html_to_markdown(raw_desc)
                        if not clean_desc or len(clean_desc) < 20:
                            clean_desc = f"Remote opportunity for {title} at {company}."

                        emp_raw = (item.get("employmentType") or "Full Time").lower()
                        job_type = "full-time"
                        is_freelance = False
                        if "contract" in emp_raw or "freelance" in emp_raw:
                            job_type = "contract"
                            is_freelance = True
                        elif "part" in emp_raw:
                            job_type = "part-time"
                            is_freelance = True

                        sal = None
                        s_min = item.get("minSalary")
                        s_max = item.get("maxSalary")
                        curr = item.get("currency") or "USD"
                        period = item.get("salaryPeriod") or "year"
                        if s_min and s_max and s_max > 0:
                            sal = f"{s_min} - {s_max} {curr}/{period}"

                        jobs.append({
                            "title": title,
                            "company": company,
                            "location": loc,
                            "description": clean_desc,
                            "external_apply_url": apply_url,
                            "external_id": ext_id,
                            "salary_range": sal,
                            "source_platform": "himalayas",
                            "job_type": job_type,
                            "is_freelance": is_freelance,
                        })
        except Exception as e:
            logger.error(f"Error fetching Himalayas jobs: {e}")

        return jobs

    async def fetch_arbeitnow_jobs(
        self, limit: int = 150, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch European and worldwide remote tech jobs from Arbeitnow public API."""
        url = "https://www.arbeitnow.com/api/job-board-api"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Arbeitnow API returned {res.status_code}")
                    return []

                data = res.json()
                raw_items = data.get("data", [])[:limit]

                for item in raw_items:
                    title = (item.get("title") or "").strip()
                    company = (item.get("company_name") or "Tech Company").strip()
                    is_remote = bool(item.get("remote"))
                    loc = item.get("location") or ("Worldwide (Remote)" if is_remote else "Europe")
                    if is_remote and "remote" not in loc.lower():
                        loc = f"{loc} (Remote)"
                    raw_desc = item.get("description") or ""
                    clean_desc = self._html_to_markdown(raw_desc)
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"Engineering role for {title} at {company}."

                    apply_url = item.get("url")
                    ext_id = str(item.get("slug") or f"{company}:{title}")

                    raw_types = [str(t).lower() for t in (item.get("job_types") or [])]
                    is_freelance = any("contract" in t or "freelance" in t or "part" in t for t in raw_types)
                    job_type = "contract" if is_freelance else "full-time"

                    jobs.append({
                        "title": title,
                        "company": company,
                        "location": loc,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "arbeitnow",
                        "job_type": job_type,
                        "is_freelance": is_freelance,
                    })
        except Exception as e:
            logger.error(f"Error fetching Arbeitnow jobs: {e}")

        return jobs

    async def fetch_smartrecruiters_jobs(
        self,
        company_slug: str,
        company_name: str,
        country: str = "in",
        limit: int = 80,
        client: Optional[httpx.AsyncClient] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active India tech jobs from SmartRecruiters public Posting API with structured sections."""
        base_url = f"https://api.smartrecruiters.com/v1/companies/{company_slug}/postings"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                candidates: List[Dict[str, Any]] = []
                offset = 0
                while len(candidates) < limit:
                    res = await http.get(base_url, params={"country": country, "limit": 100, "offset": offset})
                    if res.status_code != 200:
                        if offset == 0:
                            logger.warning(f"SmartRecruiters {company_slug} returned {res.status_code}")
                        break
                    data = res.json()
                    batch = data.get("content") or []
                    if not batch:
                        break
                    for item in batch:
                        title = (item.get("name") or "").strip()
                        dept = (item.get("department") or {}).get("label") or (item.get("function") or {}).get("label") or ""
                        if not self._is_english(title, "") or not self._is_tech_product_data_design(title, dept):
                            continue
                        candidates.append(item)
                        if len(candidates) >= limit:
                            break
                    offset += len(batch)
                    if len(batch) < 100 or offset >= (data.get("totalFound") or 0):
                        break

                if not candidates:
                    return []

                sem = asyncio.Semaphore(8)

                async def fetch_detail(item: Dict[str, Any]):
                    pid = item.get("id")
                    title = (item.get("name") or "").strip()
                    loc_obj = item.get("location") or {}
                    loc = loc_obj.get("fullLocation") or ", ".join(
                        p for p in [loc_obj.get("city"), loc_obj.get("region"), "India" if (loc_obj.get("country") or "").lower() == "in" else loc_obj.get("country")] if p
                    ) or "India"
                    if "india" not in loc.lower() and country.lower() == "in":
                        loc = f"{loc}, India"
                    dept = (item.get("department") or {}).get("label") or ""
                    emp_raw = ((item.get("typeOfEmployment") or {}).get("label") or "").lower()
                    job_type = "contract" if "contract" in emp_raw else ("intern" if "intern" in emp_raw else "full-time")
                    if job_type == "intern":
                        job_type = "internship"

                    apply_url = f"https://jobs.smartrecruiters.com/{company_slug}/{pid}"
                    clean_desc = f"{title} opportunity at {company_name} in {loc}."

                    async with sem:
                        try:
                            d_res = await http.get(f"{base_url}/{pid}")
                            if d_res.status_code == 200:
                                detail = d_res.json()
                                apply_url = detail.get("applyUrl") or detail.get("postingUrl") or apply_url
                                sections = (detail.get("jobAd") or {}).get("sections") or {}
                                md_parts: List[str] = []
                                sec_map = [
                                    ("jobDescription", "What You'll Do"),
                                    ("qualifications", "Qualifications"),
                                    ("additionalInformation", "Additional Information"),
                                    ("companyDescription", f"About {company_name}"),
                                ]
                                for key, heading in sec_map:
                                    sec_obj = sections.get(key) or {}
                                    sec_html = sec_obj.get("text") or ""
                                    sec_md = self._html_to_markdown(sec_html)
                                    if sec_md:
                                        md_parts.append(f"### {heading}\n{sec_md}")
                                if md_parts:
                                    clean_desc = "\n\n".join(md_parts)
                        except Exception:
                            pass

                    return {
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "department": dept,
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": str(pid),
                        "source_platform": "smartrecruiters",
                        "job_type": job_type,
                    }

                fetched = await asyncio.gather(*[fetch_detail(it) for it in candidates], return_exceptions=True)
                for row in fetched:
                    if isinstance(row, dict):
                        jobs.append(row)
        except Exception as e:
            logger.error(f"Error fetching SmartRecruiters jobs for {company_name} ({company_slug}): {e}")

        return jobs

    async def fetch_workable_jobs(
        self, account_slug: str, company_name: str, limit: int = 60, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active jobs from Workable public widget JSON API."""
        url = f"https://apply.workable.com/api/v1/widget/accounts/{account_slug}?details=true"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    logger.warning(f"Workable board {account_slug} returned {res.status_code}")
                    return []

                data = res.json()
                all_raw = data.get("jobs") or []

                def _wk_loc(item: Dict[str, Any]) -> str:
                    parts = [item.get("city"), item.get("state"), item.get("country")]
                    loc = ", ".join(p.strip() for p in parts if isinstance(p, str) and p.strip())
                    if item.get("telecommuting"):
                        return f"{loc} (Remote)" if loc else "Worldwide (Remote)"
                    return loc or "Remote"

                selected = self._select_prioritized_items(
                    all_raw,
                    get_title=lambda x: (x.get("title") or "").strip(),
                    get_loc=_wk_loc,
                    get_desc=lambda x: x.get("description") or "",
                    get_dept=lambda x: x.get("department") or x.get("function") or "",
                    limit=limit,
                )

                for item in selected:
                    title = (item.get("title") or "").strip()
                    loc = _wk_loc(item)
                    clean_desc = self._html_to_markdown(item.get("description") or "")
                    if not clean_desc or len(clean_desc) < 20:
                        clean_desc = f"{title} opportunity at {company_name}."
                    emp_raw = (item.get("employment_type") or "").lower()
                    job_type = "contract" if "contract" in emp_raw else ("part-time" if "part" in emp_raw else "full-time")
                    apply_url = item.get("application_url") or item.get("url") or item.get("shortlink")
                    ext_id = str(item.get("shortcode") or item.get("code") or f"{account_slug}:{title}")

                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "department": item.get("department") or "",
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "workable",
                        "job_type": job_type,
                    })
        except Exception as e:
            logger.error(f"Error fetching Workable jobs for {company_name} ({account_slug}): {e}")

        return jobs

    async def fetch_recruitee_jobs(
        self, company_slug: str, company_name: str, limit: int = 60, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """Fetch active jobs from Recruitee public offers JSON API."""
        url = f"https://{company_slug}.recruitee.com/api/offers"
        jobs: List[Dict[str, Any]] = []

        try:
            async with self._http_client(client) as http:
                res = await http.get(url)
                if res.status_code != 200:
                    return []
                all_raw = res.json().get("offers") or []

                def _rc_loc(item: Dict[str, Any]) -> str:
                    loc = item.get("location") or ", ".join(p for p in [item.get("city"), item.get("country")] if p)
                    if item.get("remote") and loc and "remote" not in loc.lower():
                        return f"{loc} (Remote)"
                    return loc or ("Worldwide (Remote)" if item.get("remote") else "Remote")

                selected = self._select_prioritized_items(
                    all_raw,
                    get_title=lambda x: (x.get("title") or "").strip(),
                    get_loc=_rc_loc,
                    get_desc=lambda x: f"{x.get('description') or ''}\n{x.get('requirements') or ''}",
                    get_dept=lambda x: x.get("department") or "",
                    limit=limit,
                )
                for item in selected:
                    title = (item.get("title") or "").strip()
                    loc = _rc_loc(item)
                    desc_md = self._html_to_markdown(item.get("description") or "")
                    req_md = self._html_to_markdown(item.get("requirements") or "")
                    parts = [p for p in [desc_md, f"### Requirements\n{req_md}" if req_md else ""] if p]
                    clean_desc = "\n\n".join(parts) or f"{title} opportunity at {company_name}."
                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc,
                        "department": item.get("department") or "",
                        "description": clean_desc,
                        "external_apply_url": item.get("careers_apply_url") or item.get("careers_url"),
                        "external_id": str(item.get("id") or f"{company_slug}:{title}"),
                        "source_platform": "recruitee",
                        "job_type": "full-time",
                    })
        except Exception as e:
            logger.error(f"Error fetching Recruitee jobs for {company_name} ({company_slug}): {e}")

        return jobs

    async def fetch_workday_jobs(
        self,
        base_url: str,
        tenant: str,
        site: str,
        company_name: str,
        limit: int = 20,
        detail_limit: int = 2,
        search_text: str = "India",
    ) -> List[Dict[str, Any]]:
        """
        Fetch active India roles from a company's Workday CXS JSON endpoint with
        polite request budgeting (1 list page + capped detail enrichment) and 429 circuit breaker.
        """
        now_ts = time.monotonic()
        if self._blocked_until.get(base_url, 0.0) > now_ts:
            logger.info(f"Workday host {base_url} in cooldown; skipping cleanly.")
            return []

        jobs: List[Dict[str, Any]] = []
        list_url = f"{base_url}/wday/cxs/{tenant}/{site}/jobs"
        init_url = f"{base_url}/{site}"
        browser_ua = self._default_headers["User-Agent"]

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout,
                headers={"User-Agent": browser_ua},
                follow_redirects=True,
            ) as wc:
                cxs_headers = {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                }

                # 1. Fetch India postings via JSON CXS API (polite 1-page default avoids shared CDN 429)
                candidates: List[Dict[str, Any]] = []
                offset = 0
                max_list_pages = min(3, max(1, (limit + 19) // 20))
                for page_idx in range(max_list_pages):
                    payload = {"appliedFacets": {}, "limit": 20, "offset": offset, "searchText": search_text}
                    r_list = await wc.post(list_url, json=payload, headers=cxs_headers)

                    if page_idx == 0 and r_list.status_code in (400, 403, 422):
                        r_init = await wc.get(init_url)
                        if r_init.status_code == 200:
                            cxs_headers["Origin"] = base_url
                            cxs_headers["Referer"] = str(r_init.url)
                            csrf = wc.cookies.get("CALYPSO_CSRF_TOKEN")
                            if csrf:
                                cxs_headers["X-CALYPSO-CSRF-TOKEN"] = csrf
                            r_list = await wc.post(list_url, json=payload, headers=cxs_headers)

                    if r_list.status_code == 429:
                        self._blocked_until[base_url] = time.monotonic() + 3600
                        logger.warning(f"Workday {company_name} hit 429 at offset {offset}; cooling down.")
                        break
                    if r_list.status_code != 200:
                        logger.warning(f"Workday {company_name} returned {r_list.status_code}")
                        break

                    data = r_list.json()
                    postings = data.get("jobPostings") or []
                    if not postings:
                        break

                    for jp in postings:
                        title = (jp.get("title") or "").strip()
                        if not jp.get("externalPath") or not title:
                            continue
                        if not self._is_english(title, "") or not self._is_tech_product_data_design(title):
                            continue
                        candidates.append(jp)
                        if len(candidates) >= limit:
                            break

                    offset += len(postings)
                    if len(candidates) >= limit or len(postings) < 20 or offset >= (data.get("total") or 0):
                        break
                    await asyncio.sleep(random.uniform(0.8, 1.2))

                if not candidates:
                    return []

                # 2. Enrich up to `detail_limit` top postings gently; emit clean summary for remaining roles
                detail_rate_limited = False
                for idx, jp in enumerate(candidates):
                    ext_path = jp["externalPath"]
                    title = (jp.get("title") or "").strip()
                    loc_text = (jp.get("locationsText") or "").strip()
                    detail_url = f"{base_url}/wday/cxs/{tenant}/{site}{ext_path}"
                    apply_url = f"{base_url}/{site}{ext_path}"
                    clean_desc = f"### Role Overview\n{title} engineering opportunity with {company_name} in India ({loc_text or 'India'}).\n\nApply directly on the official {company_name} careers portal for full requisition requirements and team details."
                    job_type = "internship" if "intern" in title.lower() else "full-time"
                    ext_id = ext_path.rsplit("_", 1)[-1] if "_" in ext_path else ext_path

                    if not detail_rate_limited and idx < detail_limit:
                        await asyncio.sleep(random.uniform(0.5, 0.9))
                        try:
                            d_res = await wc.get(detail_url, headers=cxs_headers)
                            if d_res.status_code == 429:
                                detail_rate_limited = True
                            elif d_res.status_code == 200:
                                info = d_res.json().get("jobPostingInfo") or {}
                                apply_url = info.get("externalUrl") or apply_url
                                ext_id = str(info.get("jobReqId") or info.get("id") or ext_id)
                                raw_html = info.get("jobDescription") or ""
                                parsed_md = self._html_to_markdown(raw_html)
                                if parsed_md and len(parsed_md) > 25:
                                    clean_desc = parsed_md

                                time_type = (info.get("timeType") or "").lower()
                                if "part" in time_type:
                                    job_type = "part-time"
                                elif "contract" in time_type or "temp" in time_type:
                                    job_type = "contract"

                                candidate_locs = [info.get("location") or ""]
                                if isinstance(info.get("additionalLocations"), list):
                                    candidate_locs.extend(str(x) for x in info["additionalLocations"])
                                candidate_locs.append(loc_text)
                                india_loc = next(
                                    (l for l in candidate_locs if l and self._detect_location_metadata(l)["is_india"]),
                                    None,
                                )
                                if india_loc:
                                    loc_text = india_loc if "india" in india_loc.lower() else f"{india_loc}, India"
                        except Exception:
                            pass

                    if search_text.lower() == "india" and not self._detect_location_metadata(loc_text)["is_india"]:
                        if "locations" in loc_text.lower() or not loc_text:
                            loc_text = "Bengaluru / India (Multi-location)"
                        else:
                            loc_text = f"{loc_text} / India"

                    jobs.append({
                        "title": title,
                        "company": company_name,
                        "location": loc_text or "India",
                        "description": clean_desc,
                        "external_apply_url": apply_url,
                        "external_id": ext_id,
                        "source_platform": "workday",
                        "job_type": job_type,
                    })
        except Exception as e:
            logger.error(f"Error fetching Workday jobs for {company_name}: {e}")

        return jobs

    def _extract_jsonld_postings(self, html_text: str) -> List[Dict[str, Any]]:
        """Extract Schema.org JobPosting objects from HTML script tags."""
        blocks = re.findall(
            r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
            html_text or "",
            re.DOTALL | re.IGNORECASE,
        )
        postings: List[Dict[str, Any]] = []

        def _collect(obj: Any):
            if isinstance(obj, list):
                for item in obj:
                    _collect(item)
            elif isinstance(obj, dict):
                t = obj.get("@type")
                types = t if isinstance(t, list) else [t]
                if any(str(x).lower() == "jobposting" for x in types if x):
                    postings.append(obj)
                if "@graph" in obj:
                    _collect(obj["@graph"])

        for raw in blocks:
            try:
                _collect(json.loads(raw.strip()))
            except Exception:
                continue
        return postings

    async def fetch_jsonld_career_jobs(
        self,
        board_url: str,
        company_name: str,
        sitemap_url: Optional[str] = None,
        limit: int = 50,
        client: Optional[httpx.AsyncClient] = None,
    ) -> List[Dict[str, Any]]:
        """
        Stage 3 ingestor: Extract Schema.org JobPosting JSON-LD records directly from public
        company career portals or their sitemap.xml URLs without brittle DOM scraping.
        """
        jobs: List[Dict[str, Any]] = []
        try:
            async with self._http_client(client) as http:
                page_urls: List[str] = [board_url] if board_url else []
                if sitemap_url:
                    sm_res = await http.get(sitemap_url, follow_redirects=True)
                    if sm_res.status_code == 200:
                        try:
                            root = ET.fromstring(sm_res.text)
                            locs = [
                                el.text.strip()
                                for el in root.iter()
                                if el.tag.endswith("loc") and el.text and any(k in el.text.lower() for k in ["job", "career", "opening", "position"])
                            ]
                            page_urls = locs[:limit]
                        except ET.ParseError:
                            pass

                sem = asyncio.Semaphore(3)
                seen_keys: Set[str] = set()

                async def scrape_url(target_url: str):
                    async with sem:
                        await asyncio.sleep(0.15)
                        res = await http.get(target_url, follow_redirects=True)
                        if res.status_code != 200:
                            return []
                        out: List[Dict[str, Any]] = []
                        for jp in self._extract_jsonld_postings(res.text):
                            title = (jp.get("title") or "").strip()
                            if not title:
                                continue
                            desc = self._html_to_markdown(jp.get("description") or "")
                            if not self._is_english(title, desc) or not self._is_tech_product_data_design(title, "", desc):
                                continue

                            loc_str = ""
                            jl = jp.get("jobLocation")
                            jl_item = jl[0] if isinstance(jl, list) and jl else (jl if isinstance(jl, dict) else {})
                            addr = jl_item.get("address") if isinstance(jl_item, dict) else {}
                            if isinstance(addr, dict):
                                loc_parts = [addr.get("addressLocality"), addr.get("addressRegion"), addr.get("addressCountry")]
                                loc_str = ", ".join(str(p).strip() for p in loc_parts if p)
                            if str(jp.get("jobLocationType") or "").upper() == "TELECOMMUTE":
                                loc_str = f"{loc_str} (Remote)" if loc_str else "Worldwide (Remote)"

                            org = jp.get("hiringOrganization") or {}
                            comp = org.get("name") if isinstance(org, dict) and org.get("name") else company_name
                            apply_url = jp.get("url") or target_url
                            ext_id = str((jp.get("identifier") or {}).get("value") if isinstance(jp.get("identifier"), dict) else (jp.get("identifier") or apply_url))
                            if ext_id in seen_keys:
                                continue
                            seen_keys.add(ext_id)
                            out.append({
                                "title": title,
                                "company": str(comp).strip(),
                                "location": loc_str or "India",
                                "description": desc or f"{title} opportunity at {comp}.",
                                "external_apply_url": apply_url,
                                "external_id": ext_id,
                                "source_platform": "jsonld",
                                "job_type": "full-time",
                            })
                        return out

                batched = await asyncio.gather(*[scrape_url(u) for u in page_urls[:limit]], return_exceptions=True)
                for chunk in batched:
                    if isinstance(chunk, list):
                        jobs.extend(chunk)
        except Exception as e:
            logger.error(f"Error fetching JSON-LD jobs for {company_name}: {e}")

        return jobs

    async def fetch_adzuna_india_jobs(
        self, limit: int = 100, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """
        Optional Stage 4 aggregator adapter: Queries Adzuna India API (country=in)
        only when ADZUNA_APP_ID and ADZUNA_APP_KEY are configured in environment.
        """
        app_id = os.getenv("ADZUNA_APP_ID", "").strip()
        app_key = os.getenv("ADZUNA_APP_KEY", "").strip()
        if not app_id or not app_key:
            return []

        jobs: List[Dict[str, Any]] = []
        queries = [
            "software engineer", "full stack", "data scientist", "product manager", "ui ux designer",
            "software intern", "internship developer", "fresher software", "graduate engineer trainee",
        ]
        per_query = max(10, min(50, limit // len(queries)))

        try:
            async with self._http_client(client) as http:
                for q in queries:
                    res = await http.get(
                        "https://api.adzuna.com/v1/api/jobs/in/search/1",
                        params={
                            "app_id": app_id,
                            "app_key": app_key,
                            "results_per_page": per_query,
                            "what": q,
                            "category": "it-jobs",
                            "content-type": "application/json",
                        },
                    )
                    if res.status_code != 200:
                        continue
                    for item in res.json().get("results") or []:
                        title = (item.get("title") or "").strip()
                        comp = ((item.get("company") or {}).get("display_name") or "").strip()
                        loc = ((item.get("location") or {}).get("display_name") or "India").strip()
                        if "india" not in loc.lower():
                            loc = f"{loc}, India"
                        desc = self._html_to_markdown(item.get("description") or "")
                        if not title or not comp:
                            continue
                        s_min, s_max = item.get("salary_min"), item.get("salary_max")
                        sal = f"₹{int(s_min // 100000)}L - ₹{int(s_max // 100000)}L" if s_min and s_max else None
                        jobs.append({
                            "title": title,
                            "company": comp,
                            "location": loc,
                            "description": desc,
                            "external_apply_url": item.get("redirect_url"),
                            "external_id": str(item.get("id") or f"adzuna:{comp}:{title}"),
                            "salary_range": sal,
                            "source_platform": "adzuna",
                            "job_type": self._infer_job_type("full-time", title),
                        })
        except Exception as e:
            logger.error(f"Error fetching Adzuna India jobs: {e}")

        return jobs

    async def fetch_github_internship_feeds(
        self, limit: int = 1000, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetch structured zero-cost internship & new-grad JSON feeds maintained by
        open-source career repositories (SimplifyJobs Summer2026-Internships & New-Grad-Positions).
        """
        feeds = [
            (
                "https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/.github/scripts/listings.json",
                "internship",
            ),
            (
                "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json",
                "full-time",
            ),
        ]
        jobs: List[Dict[str, Any]] = []
        seen_keys: Set[str] = set()
        per_feed_cap = max(1, limit // len(feeds))

        try:
            async with self._http_client(client) as http:
                for feed_url, default_type in feeds:
                    try:
                        res = await http.get(feed_url)
                        if res.status_code != 200:
                            logger.warning("GitHub internship feed returned %s: %s", res.status_code, feed_url)
                            continue
                        raw_items = res.json()
                        if not isinstance(raw_items, list):
                            continue
                    except Exception as feed_exc:
                        logger.warning("Error reading GitHub internship feed %s: %s", feed_url, feed_exc)
                        continue

                    active_items = [
                        it
                        for it in raw_items
                        if isinstance(it, dict)
                        and it.get("active", True) is True
                        and it.get("is_visible", True) is True
                    ]
                    # Sort India & Worldwide Remote roles first, then newest updated
                    def _sort_key(it: Dict[str, Any]):
                        locs = it.get("locations") or ([it.get("location")] if it.get("location") else [])
                        loc_joined = " ".join(str(x) for x in locs if x)
                        meta = self._detect_location_metadata(loc_joined)
                        ts = it.get("date_updated") or it.get("date_posted") or 0
                        try:
                            ts_val = float(ts)
                        except (TypeError, ValueError):
                            ts_val = 0.0
                        return (1 if meta["is_india"] else 0, 1 if meta.get("is_worldwide_remote") else 0, ts_val)

                    active_items.sort(key=_sort_key, reverse=True)

                    added_for_feed = 0
                    for item in active_items:
                        if added_for_feed >= per_feed_cap or len(jobs) >= limit:
                            break
                        title = (item.get("title") or "").strip()
                        company = (item.get("company_name") or item.get("company") or "").strip()
                        if not title or not company:
                            continue

                        locs = item.get("locations")
                        if isinstance(locs, list) and locs:
                            loc = ", ".join(str(x).strip() for x in locs if x)
                        else:
                            loc = str(item.get("location") or "Remote").strip()

                        apply_url = item.get("url") or item.get("apply_url") or item.get("company_url")
                        ext_id = str(item.get("id") or f"gh:{company}:{title}:{loc}")
                        dedupe_key = f"{company.lower()}:{title.lower()}:{loc.lower()}"
                        if dedupe_key in seen_keys:
                            continue

                        category = item.get("category") or ""
                        if not self._is_english(title, category) or not self._is_tech_product_data_design(title, category):
                            continue

                        terms = item.get("terms") or []
                        degrees = item.get("degrees") or []
                        sponsorship = item.get("sponsorship") or ""
                        detail_lines = [f"{title} opportunity at {company}."]
                        if category:
                            detail_lines.append(f"**Track:** {category}")
                        if loc:
                            detail_lines.append(f"**Locations:** {loc}")
                        if isinstance(terms, list) and terms:
                            detail_lines.append(f"**Terms:** {', '.join(str(t) for t in terms)}")
                        if isinstance(degrees, list) and degrees:
                            detail_lines.append(f"**Degrees:** {', '.join(str(d) for d in degrees)}")
                        if sponsorship:
                            detail_lines.append(f"**Sponsorship:** {sponsorship}")
                        desc = "\n\n".join(detail_lines)

                        seen_keys.add(dedupe_key)
                        jobs.append({
                            "title": title,
                            "company": company,
                            "location": loc or "Remote",
                            "department": category,
                            "description": desc,
                            "external_apply_url": apply_url,
                            "external_id": ext_id,
                            "source_platform": "github_simplify",
                            "job_type": self._infer_job_type(default_type, title),
                        })
                        added_for_feed += 1
        except Exception as e:
            logger.error(f"Error fetching GitHub internship feeds: {e}")

        return jobs

    async def fetch_themuse_early_career_jobs(
        self, limit: int = 200, client: Optional[httpx.AsyncClient] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetch Internship and Entry Level tech roles from The Muse public v2 API.
        Stops immediately if the upstream public endpoint returns 404/non-200.
        """
        jobs: List[Dict[str, Any]] = []
        seen_ids: Set[str] = set()
        allowed_cats = {"engineering", "software", "data", "science", "product", "design", "it", "ux"}
        levels = [("Internship", "internship"), ("Entry Level", "full-time")]

        try:
            async with self._http_client(client) as http:
                for level_param, default_type in levels:
                    for page in range(5):
                        if len(jobs) >= limit:
                            return jobs
                        res = await http.get(
                            "https://www.themuse.com/api/public/v2/jobs",
                            params={"level": level_param, "page": page},
                        )
                        if res.status_code != 200:
                            if page == 0:
                                logger.info("The Muse API returned %s for level=%s; skipping.", res.status_code, level_param)
                            break
                        data = res.json() or {}
                        results = data.get("results") or []
                        if not results:
                            break
                        for item in results:
                            if len(jobs) >= limit:
                                break
                            title = (item.get("name") or "").strip()
                            comp = ((item.get("company") or {}).get("name") or "").strip()
                            if not title or not comp:
                                continue
                            cats = [str((c or {}).get("name") or "") for c in (item.get("categories") or [])]
                            cat_joined = " ".join(cats)
                            if cats and not any(k in cat_joined.lower() for k in allowed_cats):
                                if not self._is_tech_product_data_design(title, cat_joined):
                                    continue

                            locs = [str((l or {}).get("name") or "") for l in (item.get("locations") or []) if (l or {}).get("name")]
                            loc = ", ".join(locs) if locs else "Flexible / Remote"
                            desc = self._html_to_markdown(item.get("contents") or "")
                            if not desc or len(desc) < 20:
                                desc = f"{title} opportunity at {comp}."
                            apply_url = (item.get("refs") or {}).get("landing_page")
                            ext_id = str(item.get("id") or f"themuse:{comp}:{title}")
                            if ext_id in seen_ids:
                                continue
                            seen_ids.add(ext_id)
                            jobs.append({
                                "title": title,
                                "company": comp,
                                "location": loc,
                                "department": cat_joined,
                                "description": desc,
                                "external_apply_url": apply_url,
                                "external_id": ext_id,
                                "source_platform": "themuse",
                                "job_type": self._infer_job_type(default_type, title),
                            })
        except Exception as e:
            logger.error(f"Error fetching The Muse early-career jobs: {e}")

        return jobs

    # ==================== TTL Pruner & Health Telemetry ====================

    async def cleanup_catalog_quality(self) -> Dict[str, int]:
        """
        Audit active external jobs and deactivate any non-English or out-of-scope
        (non-Tech/Product/Data/Design) roles while cleaning residual HTML/skill artifacts.
        """
        col = get_collection(JobDescription)
        cursor = col.find(
            {"is_external": True, "is_active": True},
            {
                "_id": 1, "title": 1, "description": 1, "location": 1,
                "required_skills": 1, "is_india": 1, "is_worldwide_remote": 1,
                "city": 1, "country": 1, "job_type": 1, "source_platform": 1,
                "salary_range": 1,
            },
        )
        deactivated_lang = 0
        deactivated_domain = 0
        deactivated_region = 0
        cleaned_docs = 0
        ops: List[UpdateOne] = []
        now_ts = datetime.now(timezone.utc)

        async for doc in cursor:
            title = doc.get("title") or ""
            desc = doc.get("description") or ""
            loc = doc.get("location") or ""
            oid = doc["_id"]

            if not self._is_english(title, desc):
                deactivated_lang += 1
                ops.append(UpdateOne({"_id": oid}, {"$set": {"is_active": False, "status": "closed", "updated_at": now_ts}}))
                continue

            if not self._is_tech_product_data_design(title, "", desc):
                deactivated_domain += 1
                ops.append(UpdateOne({"_id": oid}, {"$set": {"is_active": False, "status": "closed", "updated_at": now_ts}}))
                continue

            updates: Dict[str, Any] = {}
            # Clean residual HTML tags / double-escaped entities
            if re.search(r'&(?:lt|gt|amp|nbsp|quot|#\d+);|<[a-zA-Z/][^>]{0,60}>', desc):
                cleaned_desc = self._html_to_markdown(desc)
                if cleaned_desc and cleaned_desc != desc:
                    updates["description"] = cleaned_desc
                    desc = cleaned_desc

            # Backfill job_type for silently mistagged internship titles
            if self._INTERN_TITLE_RE.search(title) and doc.get("job_type") != "internship":
                updates["job_type"] = "internship"

            # Repair legacy HackerNews docs where role/comp landed in location
            if doc.get("source_platform") == "hackernews" and not self._is_valid_city_label(loc.split(",")[0].strip()):
                first_line = (desc.split("\n")[0] or "").strip()
                if "|" in first_line:
                    repaired = self._parse_hn_header_parts(first_line)
                    if repaired.get("location") and repaired["location"] != loc:
                        loc = repaired["location"]
                        updates["location"] = loc
                        if repaired.get("title") and title in ("Software Engineer", "Founding Full-Stack / Systems Engineer"):
                            title = repaired["title"]
                            updates["title"] = title
                elif "remote" in loc.lower() or loc.startswith("-"):
                    loc = "Remote" if "remote" in loc.lower() else re.sub(r'^[\-\s–•]+', '', loc).strip()
                    updates["location"] = loc

            # Recompute location flags cleanly with stricter worldwide remote + sanitized city check
            loc_meta = self._detect_location_metadata(loc)
            if not loc_meta["is_india"] and not loc_meta.get("is_worldwide_remote", False):
                deactivated_region += 1
                ops.append(UpdateOne({"_id": oid}, {"$set": {"is_active": False, "status": "closed", "updated_at": now_ts}}))
                continue

            if (
                bool(doc.get("is_india")) != loc_meta["is_india"]
                or bool(doc.get("is_worldwide_remote")) != loc_meta.get("is_worldwide_remote", False)
                or doc.get("city") != loc_meta["city"]
                or doc.get("country") != loc_meta["country"]
            ):
                updates["is_india"] = loc_meta["is_india"]
                updates["is_worldwide_remote"] = loc_meta.get("is_worldwide_remote", False)
                updates["city"] = loc_meta["city"]
                updates["country"] = loc_meta["country"]

            # Regional currency standardization: India -> Rupees (₹), Outside India -> Dollars ($)
            raw_sal = doc.get("salary_range")
            norm_sal = (
                format_salary_for_region(raw_sal, is_india=loc_meta["is_india"])
                if raw_sal
                else extract_salary_from_text(desc, is_india=loc_meta["is_india"])
            )
            if norm_sal and norm_sal != raw_sal:
                updates["salary_range"] = norm_sal

            # Remove poisoned fallback skills or noisy single-letter "R"
            cur_skills = doc.get("required_skills") or []
            if (
                cur_skills == ["Software Engineering", "Full Stack"]
                or "R" in cur_skills
                or not cur_skills
            ):
                updates["required_skills"] = self.parser.extract_skills_fast(desc, title)

            if updates:
                updates["updated_at"] = now_ts
                cleaned_docs += 1
                ops.append(UpdateOne({"_id": oid}, {"$set": updates}))

        if ops:
            for i in range(0, len(ops), 500):
                await col.bulk_write(ops[i:i + 500], ordered=False)
            try:
                from app.services.job_feed import invalidate_job_feed_cache
                invalidate_job_feed_cache()
            except Exception:
                pass

        return {
            "deactivated_non_english": deactivated_lang,
            "deactivated_non_tech": deactivated_domain,
            "deactivated_outside_region": deactivated_region,
            "cleaned_docs": cleaned_docs,
        }

    async def prune_stale_external_jobs(self, days: int = 30) -> Dict[str, Any]:
        """
        TTL Auto-pruner: transitions external job postings not refreshed or confirmed
        active within `days` days to is_active = False and status = "closed".
        Excludes closed jobs from candidate search results.
        """
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        now = datetime.now(timezone.utc)

        stale_filter = {
            "is_active": True,
            "$or": [
                {"source_platform": {"$nin": [None, ""]}},
                {"application_mode": "external"},
                {"is_external": True},
            ],
            "updated_at": {"$lt": cutoff},
        }

        stale_jobs = await JobDescription.find(stale_filter).to_list()
        pruned_count = len(stale_jobs)

        for job in stale_jobs:
            job.is_active = False
            job.status = "closed"
            job.updated_at = now
            await job.save()

        logger.info(f"TTL Auto-Prune completed: marked {pruned_count} stale external jobs as closed (older than {days} days).")
        return {
            "status": "success",
            "pruned_count": pruned_count,
            "cutoff_days": days,
            "cutoff_date": cutoff.isoformat(),
            "timestamp": now.isoformat(),
        }

    async def get_sync_status(self) -> Dict[str, Any]:
        """Return live health and volume telemetry for the external jobs pipeline."""
        total = await JobDescription.find().count()
        active = await JobDescription.find({"is_active": True}).count()

        external_active_filter = {
            "is_active": True,
            "$or": [
                {"source_platform": {"$nin": [None, ""]}},
                {"application_mode": "external"},
                {"is_external": True},
            ],
        }
        active_external = await JobDescription.find(external_active_filter).count()
        india = await JobDescription.find({"is_active": True, "is_india": True}).count()
        remote = await JobDescription.find({"is_active": True, "is_worldwide_remote": True}).count()
        freelance = await JobDescription.find({"is_active": True, "is_freelance": True}).count()

        latest_job = await JobDescription.find(external_active_filter).sort("-updated_at").first_or_none()
        last_synced_at = latest_job.updated_at.isoformat() if latest_job and latest_job.updated_at else None

        sources: Dict[str, int] = {}
        for platform in [
            "greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee",
            "workday", "jsonld", "remotive", "remoteok", "jobicy", "hackernews",
            "himalayas", "arbeitnow", "adzuna",
        ]:
            cnt = await JobDescription.find({"is_active": True, "source_platform": platform}).count()
            if cnt > 0:
                sources[platform] = cnt

        return {
            "status": "healthy",
            "total_jobs": total,
            "active_jobs": active,
            "active_external_jobs": active_external,
            "india_tech_jobs": india,
            "worldwide_remote_jobs": remote,
            "freelance_jobs": freelance,
            "watchlist_boards_count": sum(len(v) for v in DEFAULT_WATCHLIST.values()),
            "last_synced_at": last_synced_at,
            "source_breakdown": sources,
        }

    # ==================== Core Ingestion Orchestrator ====================

    async def sync_all_sources(
        self,
        limit_per_company: int = 80,
        track: str = "all",
        auto_prune: bool = True,
        prune_days: int = 30,
    ) -> Dict[str, Any]:
        """
        Orchestrate pulling from first-party ATS boards, Workday India GCCs, JSON-LD portals,
        and open feeds concurrently, extracting skills, geo-tagging, deduplicating, and bulk-persisting.
        Supports track filtering ('all', 'fast', 'india', 'remote', 'freelance', 'enterprise').
        """
        system_user_id = await self._get_or_create_system_user_id()
        semaphore = asyncio.Semaphore(30)
        wd_semaphore = asyncio.Semaphore(1)

        async def _bounded_fetch(coro, sem=semaphore):
            async with sem:
                try:
                    return await coro
                except Exception as exc:
                    logger.warning(f"Error during parallel fetch: {exc}")
                    return []

        board_count = sum(len(DEFAULT_WATCHLIST.get(k, [])) for k in ["greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee", "workday", "jsonld"])
        logger.info("Fetching %d external sources (track=%s, limit=%d)", board_count, track, limit_per_company)
        limits = httpx.Limits(max_connections=45, max_keepalive_connections=25)
        async with httpx.AsyncClient(timeout=self.timeout, headers=self._default_headers, limits=limits) as shared_client:
            first_party_tasks = []
            aggregator_tasks = []

            # Fast First-Party ATS Track: All / Fast / India
            if track in ["all", "fast", "india"]:
                for co in DEFAULT_WATCHLIST.get("greenhouse", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(self.fetch_greenhouse_jobs(co["slug"], co["name"], limit=limit_per_company, client=shared_client)))

                for co in DEFAULT_WATCHLIST.get("lever", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(self.fetch_lever_jobs(co["slug"], co["name"], limit=limit_per_company, client=shared_client)))

                for co in DEFAULT_WATCHLIST.get("ashby", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(self.fetch_ashby_jobs(co["slug"], co["name"], limit=limit_per_company, client=shared_client)))

                for co in DEFAULT_WATCHLIST.get("smartrecruiters", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(
                        self.fetch_smartrecruiters_jobs(
                            co["slug"],
                            co["name"],
                            country=co.get("country", "in"),
                            limit=max(limit_per_company, 120),
                            client=shared_client,
                        )
                    ))

                for co in DEFAULT_WATCHLIST.get("workable", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(self.fetch_workable_jobs(co["slug"], co["name"], limit=max(limit_per_company, 60), client=shared_client)))

                for co in DEFAULT_WATCHLIST.get("recruitee", []):
                    if track == "india" and co.get("track") != "india":
                        continue
                    first_party_tasks.append(_bounded_fetch(self.fetch_recruitee_jobs(co["slug"], co["name"], limit=max(limit_per_company, 60), client=shared_client)))

                # Optional Adzuna India API (env-gated; always queued after first-party ATS)
                aggregator_tasks.append(_bounded_fetch(self.fetch_adzuna_india_jobs(limit=100, client=shared_client)))

            # Enterprise India GCC & JSON-LD Track: All / Enterprise
            if track in ["all", "enterprise"]:
                async def _fetch_all_workday_politely() -> List[Dict[str, Any]]:
                    wd_jobs: List[Dict[str, Any]] = []
                    search_passes = [
                        ("India", 50, 2),
                        ("Intern", 20, 1),
                    ]
                    for idx, wd in enumerate(DEFAULT_WATCHLIST.get("workday", [])):
                        for pass_idx, (search_q, pass_limit, pass_detail) in enumerate(search_passes):
                            if idx > 0 or pass_idx > 0:
                                await asyncio.sleep(2.0)
                            try:
                                chunk = await self.fetch_workday_jobs(
                                    base_url=wd["base"],
                                    tenant=wd["tenant"],
                                    site=wd["site"],
                                    company_name=wd["name"],
                                    limit=pass_limit,
                                    detail_limit=pass_detail,
                                    search_text=search_q,
                                )
                                wd_jobs.extend(chunk)
                            except Exception as exc:
                                logger.warning(f"Workday batch error for {wd['name']} ({search_q}): {exc}")
                    return wd_jobs

                first_party_tasks.append(_fetch_all_workday_politely())

                for jp in DEFAULT_WATCHLIST.get("jsonld", []):
                    first_party_tasks.append(_bounded_fetch(
                        self.fetch_jsonld_career_jobs(
                            board_url=jp.get("url", ""),
                            company_name=jp["name"],
                            sitemap_url=jp.get("sitemap_url"),
                            limit=limit_per_company,
                            client=shared_client,
                        ),
                        sem=wd_semaphore,
                    ))

            # Remote Open Feeds Track: All / Fast / Remote
            if track in ["all", "fast", "remote"]:
                for rem_cat, rem_lim in [("software-dev", 80), ("devops", 40), ("data", 40), ("design", 40), ("product", 40), ("qa", 30)]:
                    aggregator_tasks.append(_bounded_fetch(self.fetch_remotive_jobs(category=rem_cat, limit=rem_lim, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_remotive_jobs(category=None, search="intern", limit=60, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_remoteok_jobs(limit=100, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_jobicy_jobs(limit=50, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_himalayas_jobs(limit=240, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_arbeitnow_jobs(limit=150, client=shared_client)))

                if track == "remote":
                    for co in DEFAULT_WATCHLIST.get("ashby", []):
                        first_party_tasks.append(_bounded_fetch(self.fetch_ashby_jobs(co["slug"], co["name"], limit=limit_per_company, client=shared_client)))

            # Early-Career GitHub & The Muse Feeds: All / Fast / India / Remote
            if track in ["all", "fast", "india", "remote"]:
                gh_limit = 500 if track == "india" else 1000
                aggregator_tasks.append(_bounded_fetch(self.fetch_github_internship_feeds(limit=gh_limit, client=shared_client)))
                aggregator_tasks.append(_bounded_fetch(self.fetch_themuse_early_career_jobs(limit=200, client=shared_client)))

            # Freelance & Founder Direct Track: All / Fast / Freelance
            if track in ["all", "fast", "freelance"]:
                aggregator_tasks.append(_bounded_fetch(self.fetch_hackernews_jobs(limit=300, client=shared_client)))
                if track == "freelance":
                    aggregator_tasks.append(_bounded_fetch(self.fetch_remotive_jobs(category="software-dev", limit=40, client=shared_client)))
                    aggregator_tasks.append(_bounded_fetch(self.fetch_himalayas_jobs(limit=120, client=shared_client)))

            # Execute first-party ATS & aggregator tasks concurrently, placing first-party results first for priority deduplication
            fp_results, agg_results = await asyncio.gather(
                asyncio.gather(*first_party_tasks, return_exceptions=True),
                asyncio.gather(*aggregator_tasks, return_exceptions=True),
            )

        all_fetched: List[Dict[str, Any]] = []
        for res in list(fp_results) + list(agg_results):
            if isinstance(res, list):
                all_fetched.extend(res)

        new_count = 0
        updated_count = 0
        india_tagged_count = 0
        worldwide_remote_count = 0
        freelance_tagged_count = 0

        # Pre-fetch existing fingerprints & external_ids in batch chunks to avoid N roundtrips
        fingerprints_to_check = set()
        ext_ids_to_check = set()
        for raw_job in all_fetched:
            t = raw_job.get("title")
            c = raw_job.get("company")
            l = raw_job.get("location")
            if t and c:
                fingerprints_to_check.add(self._generate_fingerprint(c, t, l))
            if raw_job.get("external_id"):
                ext_ids_to_check.add(str(raw_job.get("external_id")))

        existing_jobs_by_fp: Dict[str, Any] = {}
        if fingerprints_to_check:
            fp_list = list(fingerprints_to_check)
            for i in range(0, len(fp_list), 500):
                chunk = fp_list[i:i+500]
                matched = await JobDescription.find({"fingerprint": {"$in": chunk}}).to_list()
                for m in matched:
                    if m.fingerprint:
                        existing_jobs_by_fp[m.fingerprint] = m

        existing_jobs_by_ext: Dict[str, Any] = {}
        if ext_ids_to_check:
            ext_list = list(ext_ids_to_check)
            for i in range(0, len(ext_list), 500):
                chunk = ext_list[i:i+500]
                matched = await JobDescription.find({"external_id": {"$in": chunk}}).to_list()
                for m in matched:
                    if m.external_id and m.source_platform:
                        existing_jobs_by_ext[f"{m.source_platform}:{m.external_id}"] = m

        jobs_to_insert = []
        updated_jobs = []
        seen_in_batch: Set[str] = set()

        filtered_count = 0
        for raw_job in all_fetched:
            title = raw_job.get("title")
            company = raw_job.get("company")
            location = raw_job.get("location")
            desc = raw_job.get("description", "")

            if not title or not company:
                continue

            # Strict English-only and Tech/Product/Data/Design domain gates across ALL feeds
            if not self._is_english(title, desc):
                filtered_count += 1
                continue
            if not self._is_tech_product_data_design(title, raw_job.get("department", ""), desc):
                filtered_count += 1
                continue

            fingerprint = self._generate_fingerprint(company, title, location)
            if fingerprint in seen_in_batch:
                continue
            seen_in_batch.add(fingerprint)

            # Detect location metadata and enforce India (any work mode) or Worldwide Remote scope
            loc_meta = self._detect_location_metadata(location)
            if not loc_meta["is_india"] and not loc_meta.get("is_worldwide_remote", False):
                filtered_count += 1
                continue

            if loc_meta["is_india"]:
                india_tagged_count += 1
            if loc_meta.get("is_worldwide_remote"):
                worldwide_remote_count += 1

            # Detect freelance / contract status
            is_freelance = raw_job.get("is_freelance", False)
            # Infer accurate job_type from title (catches silent mistagging)
            inferred_job_type = self._infer_job_type(raw_job.get("job_type"), title)
            if not is_freelance:
                raw_type = (raw_job.get("job_type") or "").lower()
                if raw_type in ["contract", "freelance", "part-time"]:
                    is_freelance = True
                elif any(k in (title + " " + desc[:200]).lower() for k in ["contract", "freelance", "contractor", "hourly rate"]):
                    is_freelance = True

            if is_freelance:
                freelance_tagged_count += 1

            # Extract technical skills using pre-compiled fast extractor (no generic fallback poisoning)
            skills = self.parser.extract_skills_fast(desc, title)

            # Standardize salary to ₹ (India) or $ (outside India), extracting from description when omitted
            raw_sal_input = raw_job.get("salary_range")
            formatted_sal = (
                format_salary_for_region(raw_sal_input, is_india=loc_meta["is_india"])
                if raw_sal_input
                else extract_salary_from_text(desc, is_india=loc_meta["is_india"])
            )

            # Check if job already exists via batch maps
            existing = existing_jobs_by_fp.get(fingerprint)
            if not existing and raw_job.get("external_id"):
                existing = existing_jobs_by_ext.get(f"{raw_job.get('source_platform')}:{raw_job.get('external_id')}")

            if existing:
                now_ts = datetime.now(timezone.utc)
                update_fields: Dict[str, Any] = {
                    "updated_at": now_ts,
                    "is_india": loc_meta["is_india"],
                    "is_worldwide_remote": loc_meta.get("is_worldwide_remote", False),
                    "is_freelance": is_freelance,
                    "job_type": inferred_job_type,
                    "city": loc_meta["city"],
                    "country": loc_meta["country"],
                    "required_skills": skills,
                }
                existing_desc = existing.description or ""
                if not existing.is_active:
                    update_fields["is_active"] = True
                    update_fields["status"] = "open"
                if desc and len(desc) > 20 and (
                    len(desc) >= len(existing_desc) * 0.7 or "<" in existing_desc or "&lt;" in existing_desc
                ):
                    update_fields["description"] = desc
                if not skills and existing.required_skills and existing.required_skills != ["Software Engineering", "Full Stack"]:
                    update_fields["required_skills"] = [s for s in existing.required_skills if s != "R"]
                if formatted_sal and formatted_sal != existing.salary_range:
                    update_fields["salary_range"] = formatted_sal
                if existing.id:
                    updated_jobs.append(UpdateOne({"_id": existing.id}, {"$set": update_fields}))
                updated_count += 1
                continue

            exp_req = self._extract_experience(desc)

            # Insert new JobDescription with geo-tagging & freelance flags
            new_job = JobDescription(
                user_id=system_user_id,
                title=title,
                company=company,
                location=location,
                description=desc,
                required_skills=skills,
                preferred_skills=[],
                experience_required=exp_req,
                education_required="Bachelor's Degree or Equivalent Experience",
                salary_range=formatted_sal,
                job_type=inferred_job_type,
                status="open",
                is_active=True,
                is_external=True,
                is_india=loc_meta["is_india"],
                is_worldwide_remote=loc_meta.get("is_worldwide_remote", False),
                is_freelance=is_freelance,
                city=loc_meta["city"],
                country=loc_meta["country"],
                source_platform=raw_job.get("source_platform"),
                external_apply_url=raw_job.get("external_apply_url"),
                external_id=raw_job.get("external_id"),
                fingerprint=fingerprint,
                application_mode=ApplicationMode.AUTO_INCLUDE,
            )

            jobs_to_insert.append(new_job)
            existing_jobs_by_fp[fingerprint] = new_job
            new_count += 1

        # Bulk execute inserts and batched updates
        if jobs_to_insert:
            for i in range(0, len(jobs_to_insert), 250):
                chunk = jobs_to_insert[i:i+250]
                await JobDescription.insert_many(chunk)

        if updated_jobs:
            col = get_collection(JobDescription)
            for i in range(0, len(updated_jobs), 500):
                chunk = updated_jobs[i:i+500]
                await col.bulk_write(chunk, ordered=False)

        try:
            from app.services.job_feed import invalidate_job_feed_cache
            invalidate_job_feed_cache()
        except Exception:
            pass

        cleanup_stats = None
        try:
            cleanup_stats = await self.cleanup_catalog_quality()
        except Exception as e:
            logger.warning(f"Error during post-sync catalog quality cleanup: {e}")

        pruned_stats = None
        if auto_prune:
            try:
                pruned_stats = await self.prune_stale_external_jobs(days=prune_days)
            except Exception as e:
                logger.warning(f"Error during post-sync auto-prune: {e}")

        # Evaluate candidate job alerts and dispatch notifications
        alert_stats = None
        try:
            from app.services.alert_service import get_alert_service
            alert_svc = get_alert_service()
            alert_stats = await alert_svc.evaluate_alerts_for_jobs()
            logger.info("Evaluated candidate job alerts post-sync: %s", alert_stats)
        except Exception as alert_err:
            logger.warning(f"Error evaluating candidate job alerts post-sync: {alert_err}")

        return {
            "status": "success",
            "track": track,
            "total_scanned": len(all_fetched),
            "filtered_out_scope_or_lang": filtered_count,
            "new_ingested": new_count,
            "existing_updated": updated_count,
            "india_tagged": india_tagged_count,
            "worldwide_remote_tagged": worldwide_remote_count,
            "freelance_tagged": freelance_tagged_count,
            "cleanup_stats": cleanup_stats,
            "pruned_stale_count": pruned_stats.get("pruned_count", 0) if pruned_stats else 0,
            "alert_notifications_dispatched": alert_stats.get("notifications_created", 0) if alert_stats else 0,
            "synced_at": datetime.now(timezone.utc).isoformat(),
        }


# Global singleton instance
job_ingestion_service = JobIngestionService()
