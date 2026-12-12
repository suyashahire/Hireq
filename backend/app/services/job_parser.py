"""
Job Parser Service - Extract skills and requirements from job descriptions.
"""

import re
from typing import Iterable, List

from app.services.skill_taxonomy import CANONICAL_SKILL_ALIASES, canonicalize_skill


def _build_symbol_safe_regex(terms: Iterable[str]) -> re.Pattern[str]:
    """Compile a case-insensitive regex preserving symbols like C++, C#, and .NET."""
    sorted_terms = sorted({t.lower() for t in terms if t and len(t.strip()) > 1}, key=len, reverse=True)
    return re.compile(
        r'(?<![a-z0-9+#])(?:' + '|'.join(re.escape(s) for s in sorted_terms) + r')(?![a-z0-9+#])',
        re.IGNORECASE,
    )


class JobParserService:
    """Service for parsing job descriptions and extracting requirements."""
    
    def __init__(self):
        self.nlp = None
        self._initialized = False
        
        # Common technical skills
        self.technical_skills = {
            # Programming Languages
            "python", "java", "javascript", "typescript", "c++", "c#", "ruby", "go",
            "golang", "rust", "swift", "kotlin", "php", "scala", "r programming", "rstudio",
            
            # Web & Mobile Technologies
            "html", "css", "react", "angular", "vue", "next.js", "node.js",
            "express", "django", "flask", "fastapi", "spring", "spring boot",
            "tailwind", "react native", "flutter",
            
            # Databases & Data Infra
            "mysql", "postgresql", "mongodb", "redis", "elasticsearch", "kafka",
            "spark", "airflow", "snowflake", "dbt", "clickhouse", "pandas", "numpy",
            "scikit-learn", "tableau", "power bi", "sql", "nosql",
            
            # Cloud & DevOps
            "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ansible",
            "jenkins", "ci/cd", "devops", "linux", "git", "system design",
            
            # Data Science & ML
            "machine learning", "deep learning", "tensorflow", "pytorch",
            "data science", "data analysis", "nlp", "ai", "artificial intelligence",
            "llm", "langchain",
            
            # Product, Design & Core Architecture
            "figma", "ui/ux", "ux design", "product design", "product management",
            "api", "rest", "graphql", "grpc", "microservices", "agile", "scrum", "solidity"
        }
        
        # Soft skills
        self.soft_skills = {
            "communication", "leadership", "teamwork", "problem solving",
            "analytical", "creative", "detail oriented", "self motivated",
            "time management", "project management", "collaboration"
        }

        # Shared skill catalog merging job parser list and canonical taxonomy aliases
        self._all_tech_terms = self.technical_skills | {
            k for k in CANONICAL_SKILL_ALIASES if len(k.strip()) > 1
        }
        self._fast_tech_regex = _build_symbol_safe_regex(self._all_tech_terms)
        self._soft_skill_regex = re.compile(
            r'\b(?:' + '|'.join(re.escape(s) for s in sorted(self.soft_skills, key=len, reverse=True)) + r')\b',
            re.IGNORECASE,
        )

        self._skill_display_map = {
            "aws": "AWS", "gcp": "GCP", "sql": "SQL", "nosql": "NoSQL", "api": "API",
            "rest": "REST", "html": "HTML", "css": "CSS", "nlp": "NLP", "ai": "AI",
            "llm": "LLM", "php": "PHP", "ci/cd": "CI/CD", "dbt": "dbt", "grpc": "gRPC",
            "ui/ux": "UI/UX", "next.js": "Next.js", "node.js": "Node.js", "fastapi": "FastAPI",
            "postgresql": "PostgreSQL", "mongodb": "MongoDB", "javascript": "JavaScript",
            "typescript": "TypeScript", "graphql": "GraphQL", "pytorch": "PyTorch",
            "tensorflow": "TensorFlow", "langchain": "LangChain", "power bi": "Power BI",
            "rstudio": "RStudio",
        }

    def _display_skill(self, raw_skill: str) -> str:
        """Format extracted skill using canonical taxonomy first, then display map."""
        norm = raw_skill.strip().lower()
        if norm in self._skill_display_map:
            return self._skill_display_map[norm]
        canon = canonicalize_skill(norm)
        if canon.lower() != norm or any(c.isupper() for c in canon):
            return canon
        return raw_skill.strip().title() if len(norm) > 2 else norm.upper()

    def extract_skills_fast(self, description: str, title: str = "") -> List[str]:
        """High-throughput skill extractor for bulk ingestion without spaCy overhead."""
        text = f"{title}\n{description[:6000]}" if title else (description[:6000] if description else "")
        if not text:
            return []
        matches = self._fast_tech_regex.findall(text)
        seen = set()
        skills: List[str] = []
        for m in matches:
            display = self._display_skill(m)
            key = display.lower()
            if key in seen:
                continue
            seen.add(key)
            skills.append(display)
            if len(skills) >= 12:
                break
        return skills
    
    async def _initialize(self):
        """Lazy initialization of NLP model."""
        if not self._initialized:
            try:
                import spacy
                self.nlp = spacy.load("en_core_web_sm")
            except OSError:
                import subprocess
                subprocess.run(["python", "-m", "spacy", "download", "en_core_web_sm"])
                import spacy
                self.nlp = spacy.load("en_core_web_sm")
            
            self._initialized = True
    
    async def extract_skills(self, description: str) -> List[str]:
        """
        Extract required skills from a job description.
        
        Args:
            description: Job description text
            
        Returns:
            List of extracted skills
        """
        await self._initialize()
        
        description_lower = description.lower()
        found_tech: List[str] = []
        found_soft: List[str] = []
        seen = set()

        # Extract technical skills with symbol-safe boundaries (C++, C#, .NET, k8s, etc.)
        for m in self._fast_tech_regex.findall(description_lower):
            display = self._display_skill(m)
            key = display.lower()
            if key not in seen:
                seen.add(key)
                found_tech.append(display)

        # Extract soft skills
        for m in self._soft_skill_regex.findall(description_lower):
            display = self._display_skill(m)
            key = display.lower()
            if key not in seen:
                seen.add(key)
                found_soft.append(display)

        # Use NLP to find additional noun phrases that might be skills
        if self.nlp is not None:
            doc = self.nlp(description)
            for chunk in doc.noun_chunks:
                chunk_text = chunk.text.lower().strip()
                if 1 <= len(chunk_text.split()) <= 3:
                    if any(tech in chunk_text for tech in ["development", "programming", "engineering", "design"]):
                        display = chunk.text.strip().title()
                        if display.lower() not in seen:
                            seen.add(display.lower())
                            found_soft.append(display)

        return (found_tech + found_soft)[:15]  # Limit to top 15 skills, technical first
    
    async def extract_experience_requirement(self, description: str) -> str:
        """Extract experience requirement from job description."""
        patterns = [
            r'(\d+)\+?\s*(?:to\s*\d+)?\s*years?\s*(?:of\s*)?experience',
            r'experience[:\s]*(\d+)\+?\s*years?',
            r'minimum\s*(\d+)\s*years?',
            r'at\s*least\s*(\d+)\s*years?'
        ]
        
        for pattern in patterns:
            match = re.search(pattern, description, re.IGNORECASE)
            if match:
                years = match.group(1)
                return f"{years}+ years"
        
        # Check for experience level keywords
        if re.search(r'\b(senior|lead|principal)\b', description, re.IGNORECASE):
            return "5+ years"
        elif re.search(r'\b(mid|intermediate)\b', description, re.IGNORECASE):
            return "2-4 years"
        elif re.search(r'\b(junior|entry|fresher)\b', description, re.IGNORECASE):
            return "0-2 years"
        
        return ""
    
    async def extract_education_requirement(self, description: str) -> str:
        """Extract education requirement from job description."""
        description_lower = description.lower()
        
        if re.search(r'\b(phd|doctorate|ph\.d)\b', description_lower):
            return "Ph.D. or Doctorate"
        elif re.search(r'\b(master|m\.s\.|m\.tech|mtech|m\.e\.)\b', description_lower):
            return "Master's Degree"
        elif re.search(r'\b(bachelor|b\.s\.|b\.tech|btech|b\.e\.|degree)\b', description_lower):
            return "Bachelor's Degree"
        elif re.search(r'\b(diploma|certification)\b', description_lower):
            return "Diploma or Certification"
        
        return ""
    
    def parse_sections(self, description: str) -> dict:
        """
        Parse a job description into structured sections:
        - overview: General role introduction
        - responsibilities: List of key responsibilities/duties
        - requirements: List of qualifications/criteria
        - benefits: List of benefits/perks offered
        """
        sections = {
            "overview": "",
            "responsibilities": [],
            "requirements": [],
            "benefits": []
        }
        
        if not description or not description.strip():
            return sections

        # Look for markdown/colon headers
        header_pattern = r'(?:^|\n+)###\s+([^\n]+)\n+|(?:^|\n+)([A-Z][A-Za-z\s]{3,35}):\s*\n+'
        matches = []
        for m in re.finditer(header_pattern, description):
            header_text = (m.group(1) or m.group(2) or "").strip()
            matches.append({
                "header": header_text,
                "start": m.start(),
                "end": m.end()
            })

        if not matches:
            # Fallback for plain text: separate bulleted lines from prose paragraphs
            lines = [l.strip() for l in description.split("\n") if l.strip()]
            bullets = [re.sub(r'^[•\-\*]\s*', '', l) for l in lines if l.startswith(('•', '-', '*'))]
            prose = [l for l in lines if not l.startswith(('•', '-', '*'))]
            
            sections["overview"] = "\n\n".join(prose)
            sections["responsibilities"] = bullets
            return sections

        # Content before first header is overview
        pre_text = description[:matches[0]["start"]].strip()
        overview_parts = [pre_text] if pre_text else []

        for i, cur in enumerate(matches):
            start = cur["end"]
            end = matches[i + 1]["start"] if i + 1 < len(matches) else len(description)
            content = description[start:end].strip()
            title = cur["header"].lower()

            lines = [l.strip() for l in content.split("\n") if l.strip()]
            bullets = [re.sub(r'^[•\-\*]\s*', '', l) for l in lines if l.startswith(('•', '-', '*'))]

            if any(k in title for k in [
                "what you'll do", "what you will do", "what you do", "responsibilit",
                "in this role", "key duties", "core duties", "day to day", "day-to-day",
                "your mission", "your impact", "the role", "scope",
            ]):
                if bullets:
                    sections["responsibilities"].extend(bullets)
                elif content:
                    sections["responsibilities"].extend(lines)
            elif any(k in title for k in [
                "qualification", "requirement", "what we look", "what you'll bring",
                "what you bring", "what you need", "what you have", "who you are",
                "about you", "your background", "must have", "nice to have",
                "ideal candidate", "criteria", "prerequisites", "skills",
                "experience", "tech stack", "core competencies",
            ]):
                if bullets:
                    sections["requirements"].extend(bullets)
                elif content:
                    sections["requirements"].extend(lines)
            elif any(k in title for k in ["benefit", "perk", "offer", "compensation", "why join", "rewards"]):
                if bullets:
                    sections["benefits"].extend(bullets)
                elif content:
                    sections["benefits"].extend(lines)
            else:
                if content:
                    overview_parts.append(content)

        sections["overview"] = "\n\n".join(overview_parts)
        return sections
    
    async def parse_job_description(self, description: str) -> dict:
        """
        Parse a complete job description.
        
        Returns:
            Dictionary with extracted requirements and structured sections
        """
        skills = await self.extract_skills(description)
        experience = await self.extract_experience_requirement(description)
        education = await self.extract_education_requirement(description)
        sections = self.parse_sections(description)
        
        return {
            "required_skills": skills,
            "experience_required": experience,
            "education_required": education,
            "sections": sections,
        }

