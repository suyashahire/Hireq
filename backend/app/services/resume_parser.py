"""
Resume Parser Service - Hybrid Gemini-first + Deterministic NLP/Regex Parser.

Extracts raw text, embedded hyperlinks (LinkedIn/GitHub), and real layout signals
(tables, multi-column coordinates) from PDF and DOCX files, then structures fields
using Gemini 2.5 Flash Lite with automatic regex/spaCy fallback.
"""

import asyncio
import json
import logging
import os
import re
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

from pydantic import BaseModel

from app.config import settings
from app.models.resume import ParsedResumeData
from app.services.gemini_client import HAS_GEMINI, get_gemini_client, types
from app.services.skill_taxonomy import CANONICAL_SKILL_ALIASES, canonicalize_skill

logger = logging.getLogger(__name__)

GEMINI_PARSER_MODELS = settings.GEMINI_FAST_MODELS

# Singleton instance for model caching
_resume_parser_instance: Optional["ResumeParserService"] = None


def get_resume_parser() -> "ResumeParserService":
    """Get singleton instance of ResumeParserService for model reuse."""
    global _resume_parser_instance
    if _resume_parser_instance is None:
        _resume_parser_instance = ResumeParserService()
    return _resume_parser_instance


class _GeminiResumeSchema(BaseModel):
    """Structured schema enforced for Gemini resume extraction."""
    name: str = ""
    email: str = ""
    phone: str = ""
    summary: Optional[str] = None
    skills: List[str] = []
    education: str = ""
    experience: str = ""
    projects: List[str] = []
    certifications: List[str] = []
    languages: List[str] = []
    linkedin: Optional[str] = None
    github: Optional[str] = None
    years_of_experience: Optional[float] = None


class ResumeParserService:
    """Service for parsing resumes and extracting structured information."""

    def __init__(self):
        self.nlp = None
        self._initialized = False
        self._gemini_client = None

        # Known skill patterns built from canonical alias dictionary + extras
        self.skills_database = set(CANONICAL_SKILL_ALIASES.keys()) | {
            "unit testing", "time management", "critical thinking",
            "system design", "distributed systems", "object-oriented programming",
            "data structures", "algorithms", "sql server", "mariadb", "neo4j",
            "bitbucket", "confluence", "n8n", "pinecone", "weaviate", "pydantic",
            "sqlalchemy", "cel", "celery", "rabbitmq", "prometheus", "grafana",
        }

    async def _initialize(self):
        """Lazy initialization of spaCy fallback model and optional Gemini client."""
        if not self._initialized:
            try:
                import spacy
                self.nlp = spacy.load(settings.SPACY_MODEL)
            except OSError:
                try:
                    import spacy
                    self.nlp = spacy.load("en_core_web_sm")
                except Exception as exc:
                    logger.warning("spaCy fallback unavailable: %s", exc)
                    self.nlp = None

            if HAS_GEMINI:
                self._gemini_client = get_gemini_client()

            self._initialized = True

    async def parse_resume(self, file_path: str) -> Tuple[ParsedResumeData, str]:
        """Backward-compatible entry point returning (ParsedResumeData, raw_text)."""
        parsed_data, raw_text, _, _, _ = await self.parse_resume_with_metadata(file_path)
        return parsed_data, raw_text

    async def parse_resume_with_metadata(
        self, file_path: str
    ) -> Tuple[ParsedResumeData, str, Dict[str, Any], bool, List[str]]:
        """
        Parse a resume file and extract structured data, layout metadata, and confidence flags.

        Returns:
            (ParsedResumeData, raw_text, layout_metadata, low_resume_confidence, confidence_warnings)
        """
        await self._initialize()

        raw_text, extracted_links, layout_metadata = await self._extract_content(file_path)
        if not raw_text or not raw_text.strip():
            raise ValueError("Could not extract text from resume")

        # Try Gemini-first structured extraction
        parsed_data: Optional[ParsedResumeData] = None
        if self._gemini_client:
            parsed_data = await self._parse_with_gemini(raw_text, extracted_links)

        # Deterministic regex/spaCy parsing (always computed for missing-field backfill or fallback)
        fallback_data = await self._parse_deterministic(raw_text, extracted_links)

        if parsed_data is None:
            parsed_data = fallback_data
        else:
            parsed_data = self._merge_parsed_with_fallback(parsed_data, fallback_data, extracted_links)

        low_confidence, warnings = self._assess_resume_confidence(raw_text, parsed_data)
        return parsed_data, raw_text, layout_metadata, low_confidence, warnings

    async def _extract_content(self, file_path: str) -> Tuple[str, List[str], Dict[str, Any]]:
        """Extract raw text, hyperlink annotations, and structural layout metadata."""
        ext = os.path.splitext(file_path)[1].lower()
        if ext == ".pdf":
            return await self._extract_from_pdf(file_path)
        elif ext == ".docx":
            return await self._extract_from_docx(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}")

    async def _extract_from_pdf(self, file_path: str) -> Tuple[str, List[str], Dict[str, Any]]:
        """Extract text, embedded link URIs, and layout heuristics from PDF."""

        def extract() -> Tuple[str, List[str], Dict[str, Any]]:
            text_parts: List[str] = []
            links: List[str] = []
            has_tables = False
            is_multi_column = False
            page_count = 0

            # 1. Extract link annotations & fallback text via PyMuPDF
            fitz_text_parts: List[str] = []
            try:
                import fitz
                doc = fitz.open(file_path)
                page_count = len(doc)
                for page in doc:
                    fitz_text_parts.append(page.get_text("text") or "")
                    for link in page.get_links():
                        uri = link.get("uri")
                        if uri and uri not in links:
                            links.append(uri)
                doc.close()
            except Exception as exc:
                logger.warning("PyMuPDF inspection failed (%s)", exc)

            # 2. Extract structured text, hyperlinks, tables, and column layout via pdfplumber
            try:
                import pdfplumber
                with pdfplumber.open(file_path) as pdf:
                    if not page_count:
                        page_count = len(pdf.pages)
                    for page in pdf.pages:
                        page_text = page.extract_text() or ""
                        if page_text:
                            text_parts.append(page_text)
                        for hl in getattr(page, "hyperlinks", []) or []:
                            uri = hl.get("uri")
                            if uri and uri not in links:
                                links.append(uri)

                        # Real table check (multi-cell grids)
                        try:
                            tables = page.find_tables()
                            if any(len(getattr(t, "rows", [])) >= 2 for t in tables):
                                has_tables = True
                        except Exception:
                            pass

                        # Detect real multi-column body layout (words split across left & right halves on same band)
                        try:
                            words = page.extract_words() or []
                            if len(words) > 40 and page.width:
                                mid = page.width * 0.48
                                left_ys = {round(w["top"] / 12) for w in words if w["x1"] < mid - 10}
                                right_ys = {round(w["top"] / 12) for w in words if w["x0"] > mid + 10}
                                overlap = left_ys.intersection(right_ys)
                                # Require >= 8 overlapping vertical bands (avoids flagging header pipes/dates)
                                if len(overlap) >= 8:
                                    is_multi_column = True
                        except Exception:
                            pass
            except Exception as exc:
                logger.warning("pdfplumber extraction fallback to PyMuPDF (%s)", exc)

            raw_text = "\n".join(text_parts).strip() or "\n".join(fitz_text_parts).strip()
            layout_metadata = {
                "file_ext": ".pdf",
                "page_count": page_count or 1,
                "has_tables": has_tables,
                "is_multi_column": is_multi_column,
                "word_count": len(raw_text.split()),
                "links_detected": len(links),
            }
            return raw_text, links, layout_metadata

        return await asyncio.get_event_loop().run_in_executor(None, extract)

    async def _extract_from_docx(self, file_path: str) -> Tuple[str, List[str], Dict[str, Any]]:
        """Extract paragraphs, table cells, and hyperlink URIs from DOCX."""

        def extract() -> Tuple[str, List[str], Dict[str, Any]]:
            from docx import Document

            doc = Document(file_path)
            lines: List[str] = []
            for para in doc.paragraphs:
                if para.text.strip():
                    lines.append(para.text.strip())

            has_tables = len(doc.tables) > 0
            seen_cells = set()
            for table in doc.tables:
                for row in table.rows:
                    row_cells: List[str] = []
                    for cell in row.cells:
                        cell_text = cell.text.strip()
                        if cell_text and cell_text not in seen_cells:
                            seen_cells.add(cell_text)
                            row_cells.append(cell_text)
                    if row_cells:
                        lines.append(" | ".join(row_cells))

            links: List[str] = []
            try:
                for rel in doc.part.rels.values():
                    if getattr(rel, "reltype", "").endswith("hyperlink") and getattr(rel, "target_ref", ""):
                        uri = rel.target_ref
                        if uri not in links:
                            links.append(uri)
            except Exception:
                pass

            raw_text = "\n".join(lines).strip()
            layout_metadata = {
                "file_ext": ".docx",
                "page_count": max(1, len(raw_text.split()) // 450 + 1),
                "has_tables": has_tables,
                "is_multi_column": False,
                "word_count": len(raw_text.split()),
                "links_detected": len(links),
            }
            return raw_text, links, layout_metadata

        return await asyncio.get_event_loop().run_in_executor(None, extract)

    async def _parse_with_gemini(
        self, raw_text: str, extracted_links: List[str]
    ) -> Optional[ParsedResumeData]:
        """Use Gemini structured JSON extraction to parse resume fields accurately."""
        links_block = "\n".join(extracted_links[:20]) if extracted_links else "None"
        prompt = (
            "You are a precision resume parser. Extract structured fields strictly from the resume text "
            "and embedded hyperlink URIs below. Never invent information.\n\n"
            "Rules:\n"
            "- summary: extract the Professional Summary / Profile / Objective text verbatim or cleanly joined if present; otherwise null.\n"
            "- experience: include ONLY employment, jobs, and internships (do NOT dump Projects or Certifications into experience unless there is no separate work experience and it is an internship).\n"
            "- projects: list concise project titles/summaries.\n"
            "- skills: list all distinct technical tools, languages, frameworks, cloud, and relevant soft skills (canonical names like 'FastAPI', 'Next.js', 'C++', 'Sentence-BERT', 'Hugging Face'). Max 50.\n"
            "- linkedin / github: check both raw text and the Embedded Hyperlinks list.\n"
            "- years_of_experience: compute total years of paid work/internship experience from explicit mentions or date ranges (exclude university degree dates). Return 0.0 for students/freshers with no full-time work history (e.g. 0.5 if only a short internship), or null only if completely indeterminate.\n\n"
            f"Embedded Hyperlinks:\n{links_block}\n\n"
            f"Resume Text:\n{raw_text[:14000]}"
        )

        def call_gemini() -> Optional[ParsedResumeData]:
            for model_name in GEMINI_PARSER_MODELS:
                try:
                    response = self._gemini_client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            response_schema=_GeminiResumeSchema,
                            temperature=0.1,
                            max_output_tokens=2048,
                        ),
                    )
                    payload = json.loads(response.text)
                    normalized_skills = self._normalize_skill_list(payload.get("skills") or [])
                    return ParsedResumeData(
                        name=(payload.get("name") or "").strip() or "Unknown",
                        email=(payload.get("email") or "").strip(),
                        phone=(payload.get("phone") or "").strip(),
                        summary=(payload.get("summary") or "").strip() or None,
                        skills=normalized_skills,
                        education=(payload.get("education") or "").strip(),
                        experience=(payload.get("experience") or "").strip(),
                        projects=[p.strip() for p in (payload.get("projects") or []) if p and p.strip()][:10],
                        certifications=[c.strip() for c in (payload.get("certifications") or []) if c and c.strip()][:10],
                        languages=[l.strip() for l in (payload.get("languages") or []) if l and l.strip()][:10],
                        linkedin=self._clean_profile_url(payload.get("linkedin"), "linkedin"),
                        github=self._clean_profile_url(payload.get("github"), "github"),
                        years_of_experience=payload.get("years_of_experience"),
                    )
                except Exception as exc:
                    logger.warning("Gemini resume parse failed on %s: %s", model_name, exc)
                    continue
            return None

        try:
            return await asyncio.wait_for(
                asyncio.get_event_loop().run_in_executor(None, call_gemini),
                timeout=15.0,
            )
        except Exception as exc:
            logger.warning("Gemini resume parser timed out or errored (%s); using fallback", exc)
            return None

    async def _parse_deterministic(
        self, raw_text: str, extracted_links: List[str]
    ) -> ParsedResumeData:
        """Upgraded deterministic spaCy + regex parser used as fallback and backfill."""
        doc = self.nlp(raw_text[:8000]) if self.nlp else None
        return ParsedResumeData(
            name=self._extract_name(doc, raw_text),
            email=self._extract_email(raw_text),
            phone=self._extract_phone(raw_text),
            summary=self._extract_summary(raw_text),
            skills=self._extract_skills(raw_text),
            education=self._extract_education(raw_text),
            experience=self._extract_experience(raw_text),
            projects=self._extract_projects(raw_text),
            linkedin=self._extract_linkedin(raw_text, extracted_links),
            github=self._extract_github(raw_text, extracted_links),
            years_of_experience=self._estimate_experience_years(raw_text),
        )

    def _merge_parsed_with_fallback(
        self,
        primary: ParsedResumeData,
        fallback: ParsedResumeData,
        extracted_links: List[str],
    ) -> ParsedResumeData:
        """Backfill any missing contact/link/skill fields from deterministic extractors."""
        if not primary.email and fallback.email:
            primary.email = fallback.email
        if not primary.phone and fallback.phone:
            primary.phone = fallback.phone
        if (not primary.name or primary.name == "Unknown") and fallback.name != "Unknown":
            primary.name = fallback.name
        if not primary.summary and fallback.summary:
            primary.summary = fallback.summary
        if not primary.linkedin:
            primary.linkedin = fallback.linkedin
        if not primary.github:
            primary.github = fallback.github
        if primary.years_of_experience is None:
            primary.years_of_experience = fallback.years_of_experience

        # Ensure extracted skills also capture any explicit skills found by regex
        merged_skills = self._normalize_skill_list((primary.skills or []) + (fallback.skills or []))
        primary.skills = merged_skills[:50]
        return primary

    def _normalize_skill_list(self, skills: List[str]) -> List[str]:
        seen = set()
        normalized: List[str] = []
        for s in skills:
            canon = canonicalize_skill(s)
            if canon and canon.lower() not in seen:
                seen.add(canon.lower())
                normalized.append(canon)
        return normalized[:50]

    def _clean_profile_url(self, val: Optional[str], kind: str) -> Optional[str]:
        if not val or not isinstance(val, str):
            return None
        v = val.strip()
        if kind == "linkedin" and "linkedin.com" in v.lower():
            return v if v.startswith("http") else f"https://{v}"
        if kind == "github" and "github.com" in v.lower():
            return v if v.startswith("http") else f"https://{v}"
        return None

    def _assess_resume_confidence(
        self, raw_text: str, parsed: ParsedResumeData
    ) -> Tuple[bool, List[str]]:
        """Detect non-resume uploads (e.g., admit cards, receipts) without hard-blocking."""
        text_lower = raw_text.lower()
        warnings: List[str] = []

        non_resume_markers = [
            "admit card", "hall ticket", "examination center", "examination centre",
            "roll number", "reporting time", "invigilator", "tax invoice",
            "boarding pass", "flight itinerary",
        ]
        found_non_resume = [m for m in non_resume_markers if m in text_lower]

        section_hits = sum(
            1
            for kw in ["experience", "education", "skills", "projects", "summary", "certifications"]
            if kw in text_lower
        )
        has_contact = bool(parsed.email or parsed.phone or parsed.linkedin or parsed.github)
        skill_count = len(parsed.skills or [])

        if found_non_resume and section_hits <= 1 and skill_count < 3:
            warnings.append(
                f"Document resembles a {found_non_resume[0]} rather than a resume/CV."
            )
        if section_hits == 0 and skill_count < 2:
            warnings.append(
                "No standard resume sections (Experience, Education, Skills) or technical skills detected."
            )
        if not has_contact and skill_count < 2:
            warnings.append("Missing contact information and core skills.")

        return len(warnings) > 0, warnings

    def _extract_name(self, doc, text: str) -> str:
        """Extract candidate name using header lines and optional spaCy NER."""
        lines = text.strip().split("\n")

        if doc is not None and self.nlp is not None:
            first_lines_text = "\n".join(lines[:5]) if lines else ""
            first_lines_doc = self.nlp(first_lines_text)
            for ent in first_lines_doc.ents:
                if ent.label_ == "PERSON":
                    name = ent.text.strip()
                    if self._is_valid_name(name):
                        return name

        # Check top lines before using email fallback
        for line in lines[:4]:
            line = line.strip()
            if not line:
                continue
            if self._is_section_header(line) or "@" in line or any(c.isdigit() for c in line) or "|" in line:
                continue
            words = line.split()
            if 2 <= len(words) <= 4 and all(self._is_name_word(w) for w in words):
                # Convert ALL CAPS header names cleanly
                return line.title() if line.isupper() else line

        email = self._extract_email(text)
        if email:
            name_from_email = self._extract_name_from_email(email)
            if name_from_email:
                return name_from_email

        if doc is not None:
            for ent in doc.ents:
                if ent.label_ == "PERSON" and ent.start_char < 500:
                    name = ent.text.strip()
                    if self._is_valid_name(name):
                        return name

        return "Unknown"

    def _is_valid_name(self, name: str) -> bool:
        if not name or len(name) < 2:
            return False
        words = name.split()
        if not (1 <= len(words) <= 5):
            return False
        false_positives = {
            "resume", "cv", "curriculum vitae", "profile", "summary",
            "objective", "experience", "education", "skills", "contact",
            "references", "phone", "email", "address", "linkedin", "github",
            "university", "college", "school", "institute", "inc", "llc", "ltd",
            "company", "corporation", "technologies", "solutions", "services",
            "january", "february", "march", "april", "may", "june", "july",
            "august", "september", "october", "november", "december",
            "project", "manager", "developer", "engineer", "analyst", "intern",
        }
        if name.lower() in false_positives:
            return False
        for word in words:
            if word.lower() in false_positives:
                return False
            clean_word = word.replace("-", "").replace("'", "").replace(".", "")
            if not clean_word.isalpha():
                return False
        return True

    def _is_name_word(self, word: str) -> bool:
        clean = word.replace("-", "").replace("'", "").replace(".", "")
        return clean.isalpha() and len(clean) >= 1

    def _is_section_header(self, line: str) -> bool:
        headers = {
            "resume", "cv", "curriculum vitae", "profile", "summary", "professional summary",
            "objective", "experience", "work experience", "professional experience", "employment",
            "education", "academic", "qualifications", "skills", "technical skills",
            "projects", "certifications", "achievements", "contact", "references",
        }
        return line.lower().strip().rstrip(":") in headers

    def _extract_name_from_email(self, email: str) -> str:
        if not email or "@" not in email:
            return ""
        local_part = re.sub(r"\d+", "", email.split("@")[0])
        parts = [p for p in re.split(r"[._-]", local_part) if len(p) >= 2 and p.isalpha()]
        if len(parts) >= 2:
            return " ".join(p.capitalize() for p in parts[:2])
        if len(parts) == 1 and len(parts[0]) >= 3:
            return parts[0].capitalize()
        return ""

    def _extract_email(self, text: str) -> str:
        match = re.search(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b", text)
        return match.group(0) if match else ""

    def _extract_phone(self, text: str) -> str:
        patterns = [
            r"\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}",
            r"\+?\d{10,13}",
            r"\(\d{3}\)\s?\d{3}[-.\s]?\d{4}",
        ]
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(0)
        return ""

    def _extract_summary(self, text: str) -> Optional[str]:
        """Extract Professional Summary / Objective section."""
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        start_headers = {"professional summary", "summary", "profile", "career summary", "objective", "about me"}
        end_headers = {
            "skills", "technical skills", "core competencies", "experience", "work experience",
            "professional experience", "employment", "projects", "education", "certifications",
        }
        collecting = False
        collected: List[str] = []
        for line in lines:
            lower = line.lower().rstrip(":")
            if lower in start_headers and len(line) < 40:
                collecting = True
                continue
            if collecting and any(lower == h or lower.startswith(h + " ") for h in end_headers) and len(line) < 50:
                break
            if collecting:
                collected.append(line)
                if len(" ".join(collected)) > 700:
                    break
        summary = " ".join(collected).strip()
        return summary or None

    def _extract_skills(self, text: str) -> List[str]:
        """Extract skills using symbol-safe boundaries (supports C++, C#, .NET, Next.js)."""
        text_lower = text.lower()
        found: List[str] = []
        for skill in self.skills_database:
            # Lookaround boundary avoids breaking on +, #, . characters
            pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
            if re.search(pattern, text_lower):
                canon = canonicalize_skill(skill)
                if canon:
                    found.append(canon)
        return self._normalize_skill_list(found)

    def _extract_projects(self, text: str) -> List[str]:
        """Extract concise project headings/lines."""
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        collecting = False
        projects: List[str] = []
        end_headers = {"education", "experience", "work experience", "certifications", "skills", "achievements"}
        for line in lines:
            lower = line.lower().rstrip(":")
            if lower in {"projects", "key projects", "academic projects", "personal projects"} and len(line) < 40:
                collecting = True
                continue
            if collecting and lower in end_headers and len(line) < 40:
                break
            if collecting and not line.startswith(("•", "-", "n ", "* ")) and len(line) < 120:
                projects.append(line)
                if len(projects) >= 8:
                    break
        return projects

    def _extract_education(self, text: str) -> str:
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        education_lines: List[str] = []
        in_edu = False
        start_headers = {"education", "academic background", "academic qualifications", "qualifications", "academics"}
        end_headers = {
            "experience", "work history", "employment", "skills", "projects",
            "certifications", "achievements", "publications", "references", "technical skills",
        }
        for line in lines:
            lower = line.lower().rstrip(":")
            if lower in start_headers and len(line) < 50:
                in_edu = True
                continue
            if in_edu and any(lower == h or lower.startswith(h) for h in end_headers) and len(line) < 50:
                break
            if in_edu:
                education_lines.append(line)
        if education_lines:
            result = " | ".join(education_lines)
            return result[:600]
        return ""

    def _extract_experience(self, text: str) -> str:
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        exp_lines: List[str] = []
        in_exp = False
        start_headers = {
            "experience", "work history", "employment history", "employment",
            "professional experience", "work experience", "career history", "internships",
        }
        end_headers = {
            "education", "skills", "projects", "certifications", "certifications & training",
            "achievements", "publications", "references", "technical skills",
        }
        for line in lines:
            lower = line.lower().rstrip(":")
            if lower in start_headers and len(line) < 50:
                in_exp = True
                continue
            if in_exp and any(lower == h or lower.startswith(h) for h in end_headers) and len(line) < 50:
                break
            if in_exp:
                exp_lines.append(line)

        if exp_lines:
            return " | ".join(exp_lines)[:1200]
        if self._is_entry_level_resume(text):
            return "Entry-level / Fresher"
        return ""

    def _is_entry_level_resume(self, text: str) -> bool:
        text_lower = text.lower()
        student_indicators = [
            r"\b(?:freshman|sophomore|junior|senior)\s+(?:student|year)\b",
            r"\b(?:pursuing|currently pursuing|expected graduation)\b",
            r"\b(?:recent graduate|fresh graduate|new graduate)\b",
            r"\b(?:gpa|cgpa)[:\s]*\d",
            r"\bno\s+(?:prior\s+)?(?:work\s+)?experience\b",
            r"\b(?:b\.?e\.?|b\.?tech)\b.*\b202[4-8]\b",
        ]
        hits = sum(1 for p in student_indicators if re.search(p, text_lower))
        has_full_time_work = bool(re.search(r"\b\d+\+?\s*years?\s*(?:of\s+)?experience\b", text_lower))
        return hits >= 1 and not has_full_time_work

    def _extract_linkedin(self, text: str, links: Optional[List[str]] = None) -> Optional[str]:
        for uri in links or []:
            if "linkedin.com" in uri.lower():
                return uri
        match = re.search(r"linkedin\.com/in/[\w-]+", text, re.IGNORECASE)
        return f"https://{match.group(0)}" if match else None

    def _extract_github(self, text: str, links: Optional[List[str]] = None) -> Optional[str]:
        for uri in links or []:
            if "github.com" in uri.lower():
                return uri
        match = re.search(r"github\.com/[\w-]+", text, re.IGNORECASE)
        return f"https://{match.group(0)}" if match else None

    def _estimate_experience_years(self, text: str) -> Optional[float]:
        """Estimate experience from explicit phrases, work date ranges, or student status."""
        patterns = [
            r"(\d+(?:\.\d+)?)\+?\s*years?\s*(?:of\s*)?experience",
            r"experience[:\s]*(\d+(?:\.\d+)?)\+?\s*years?",
            r"(\d+(?:\.\d+)?)\+?\s*years?\s*(?:in|of)\s*(?:software|development|programming|engineering)",
        ]
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return float(match.group(1))

        # Sum month/year date ranges inside experience text only (avoid education degree years)
        exp_text = self._extract_experience(text)
        if exp_text and exp_text != "Entry-level / Fresher":
            month_map = {
                "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
                "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
            }
            date_ranges = re.findall(
                r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(20\d{2}|19\d{2})\s*[-–—to]+\s*(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*(20\d{2}|19\d{2})|(Present|Current|Now))",
                exp_text,
                re.IGNORECASE,
            )
            total_months = 0
            now = datetime.now()
            for m1, y1, m2, y2, cur in date_ranges:
                start_m = month_map.get(m1[:3].lower(), 1)
                start_y = int(y1)
                if cur:
                    end_y, end_m = now.year, now.month
                else:
                    end_m = month_map.get(m2[:3].lower(), 12)
                    end_y = int(y2)
                months = max(0, (end_y - start_y) * 12 + (end_m - start_m))
                total_months += months
            if total_months > 0:
                return round(total_months / 12.0, 1)

        if self._is_entry_level_resume(text):
            return 0.0
        return None
