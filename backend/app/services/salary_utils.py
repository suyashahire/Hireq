"""
Shared salary parsing, regional currency formatting (India -> ₹, Outside India -> $),
and smart Rupee compensation bucket utilities.
"""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Tuple

FX_TO_INR: Dict[str, float] = {
    "INR": 1.0,
    "USD": 85.0,
    "EUR": 92.0,
    "GBP": 108.0,
    "CAD": 62.0,
    "AUD": 56.0,
    "SGD": 63.0,
    "CHF": 96.0,
}

# Ordered smart Rupee annual compensation buckets: (key, label, min_inr, max_inr)
COMPENSATION_BUCKETS: List[Tuple[str, str, int, Optional[int]]] = [
    ("under_10l", "Under ₹10L", 0, 1_000_000),
    ("10l_25l", "₹10L – ₹25L", 1_000_000, 2_500_000),
    ("25l_50l", "₹25L – ₹50L", 2_500_000, 5_000_000),
    ("50l_1cr", "₹50L – ₹1Cr", 5_000_000, 10_000_000),
    ("above_1cr", "₹1Cr+", 10_000_000, None),
]

COMPENSATION_BUCKET_LABELS: Dict[str, str] = {k: lbl for k, lbl, _, _ in COMPENSATION_BUCKETS}
_LABEL_TO_BUCKET_KEY: Dict[str, str] = {lbl.lower(): k for k, lbl, _, _ in COMPENSATION_BUCKETS}

_NUM_UNIT_RE = re.compile(
    r"(\d[\d,]*(?:\.\d+)?)\s*(k|lpa|lakhs?|lacs?|l|cr|crores?)?",
    re.IGNORECASE,
)

# Text extraction patterns with salary-context awareness
_INR_RANGE_TEXT_RE = re.compile(
    r"(?:₹|INR|Rs\.?)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lpa|lakhs?|lacs?|l|cr|crores?)?"
    r"(?:\s*(?:[-–—]|to)\s*(?:₹|INR|Rs\.?)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lpa|lakhs?|lacs?|l|cr|crores?)?)?"
    r"(?:\s*(?:INR|LPA|per\s*(?:annum|year|month|hr|hour)|/\s*(?:yr|year|mo|month|hr|hour)))?",
    re.IGNORECASE,
)
_LPA_RANGE_TEXT_RE = re.compile(
    r"(\d+(?:\.\d+)?)\s*(?:[-–—]|to)?\s*(\d+(?:\.\d+)?)?\s*LPA\b",
    re.IGNORECASE,
)
_FX_RANGE_TEXT_RE = re.compile(
    r"(\$|€|£|USD\s*|EUR\s*|GBP\s*)(\d[\d,]*(?:\.\d+)?)\s*(k)?"
    r"(?:\s*(?:[-–—]|to)\s*(?:\$|€|£|USD\s*|EUR\s*|GBP\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k)?)?"
    r"(?:\s*(?:USD|EUR|GBP|CAD|AUD|SGD|CHF|per\s*(?:annum|year|month|hr|hour)|/\s*(?:yr|year|mo|month|hr|hour)))?",
    re.IGNORECASE,
)
_SALARY_CONTEXT_RE = re.compile(
    r"\b(?:salary|compensation|pay\s*range|base\s*pay|ctc|package|remuneration|stipend|ote|per\s*annum|hourly)\b",
    re.IGNORECASE,
)


def _detect_currency(text: str) -> str:
    low = text.lower()
    if "₹" in text or "inr" in low or "lpa" in low or "lakh" in low or "lac" in low or "crore" in low or re.search(r"\brs\.?", low):
        return "INR"
    if "€" in text or "eur" in low:
        return "EUR"
    if "£" in text or "gbp" in low:
        return "GBP"
    if "cad" in low or "c$" in low:
        return "CAD"
    if "aud" in low or "a$" in low:
        return "AUD"
    if "sgd" in low or "s$" in low:
        return "SGD"
    if "chf" in low:
        return "CHF"
    return "USD"


def _detect_period(text: str) -> str:
    low = text.lower()
    if any(p in low for p in ("/hr", "hourly", "per hour", "per hr", "/hour")):
        return "hourly"
    if any(p in low for p in ("/mo", "monthly", "per month", "per mo", "/month")):
        return "monthly"
    return "annual"


def _scale_amount(num_str: str, unit: Optional[str]) -> float:
    val = float(num_str.replace(",", ""))
    if not unit:
        return val
    u = unit.lower()
    if u == "k":
        return val * 1_000.0
    if u in ("l", "lpa", "lakh", "lakhs", "lac", "lacs"):
        return val * 100_000.0
    if u in ("cr", "crore", "crores"):
        return val * 10_000_000.0
    return val


def parse_salary_components(salary_str: Optional[str]) -> Optional[Dict[str, float | str]]:
    """
    Parse any salary string (INR, USD, EUR, GBP, etc.) into normalized annual INR & USD bounds
    plus detected currency and period.
    """
    if not salary_str or not isinstance(salary_str, str):
        return None
    raw = salary_str.strip()
    if not raw or len(raw) > 80:
        return None

    currency = _detect_currency(raw)
    period = _detect_period(raw)
    matches = _NUM_UNIT_RE.findall(raw)
    if not matches:
        return None

    # Keep first two meaningful numeric tokens
    tokens = matches[:2]
    # Inherit trailing suffix unit onto bare leading value (e.g. "$180 - $210k" or "15 - 25 LPA")
    if len(tokens) == 2 and not tokens[0][1] and tokens[1][1]:
        if float(tokens[0][0].replace(",", "")) < 1000:
            tokens[0] = (tokens[0][0], tokens[1][1])

    amounts = [_scale_amount(num, unit) for num, unit in tokens]
    lo = min(amounts)
    hi = max(amounts)

    # Heuristic: bare INR values like "12 - 20 INR/LPA" without explicit suffix if tiny
    if currency == "INR" and period == "annual" and hi < 100 and "lpa" not in raw.lower():
        lo *= 100_000.0
        hi *= 100_000.0

    if hi <= 0:
        return None

    # Annualize hourly/monthly rates consistently for comparison & bucketing
    mult = 1.0
    if period == "hourly":
        mult = 2000.0
    elif period == "monthly":
        mult = 12.0

    fx = FX_TO_INR.get(currency, FX_TO_INR["USD"])
    usd_fx = FX_TO_INR["USD"]

    annual_lo_inr = lo * mult * fx
    annual_hi_inr = hi * mult * fx

    # Reject stray tiny numbers unless monthly stipend or hourly rate
    if period == "annual" and annual_hi_inr < 50_000:
        return None

    return {
        "currency": currency,
        "period": period,
        "raw_lo": lo,
        "raw_hi": hi,
        "min_inr": annual_lo_inr,
        "max_inr": annual_hi_inr,
        "min_usd": annual_lo_inr / usd_fx,
        "max_usd": annual_hi_inr / usd_fx,
        "period_lo_inr": lo * fx,
        "period_hi_inr": hi * fx,
        "period_lo_usd": (lo * fx) / usd_fx,
        "period_hi_usd": (hi * fx) / usd_fx,
    }


def _fmt_inr_value(amount_inr: float, period: str) -> str:
    if period in ("hourly", "monthly"):
        if amount_inr >= 100_000:
            val = amount_inr / 100_000.0
            s = f"₹{val:.1f}L".replace(".0L", "L")
        elif amount_inr >= 1_000:
            s = f"₹{round(amount_inr / 1_000):,}k"
        else:
            s = f"₹{round(amount_inr):,}"
        return f"{s}/hr" if period == "hourly" else f"{s}/mo"

    if amount_inr >= 10_000_000:
        val = round(amount_inr / 10_000_000.0, 1)
        return f"₹{val:.1f}Cr".replace(".0Cr", "Cr")
    if amount_inr >= 100_000:
        val = round(amount_inr / 100_000.0, 1)
        return f"₹{val:.1f}L".replace(".0L", "L")
    if amount_inr >= 1_000:
        return f"₹{round(amount_inr / 1_000):,}k"
    return f"₹{round(amount_inr):,}"


def _fmt_usd_value(amount_usd: float, period: str) -> str:
    if period in ("hourly", "monthly"):
        s = f"${round(amount_usd):,}"
        return f"{s}/hr" if period == "hourly" else f"{s}/mo"
    if amount_usd >= 1_000:
        return f"${round(amount_usd / 1_000):,}k"
    return f"${round(amount_usd):,}"


def format_salary_for_region(salary_str: Optional[str], is_india: bool) -> Optional[str]:
    """
    Normalize a raw salary string into Rupees (`₹`) for India jobs
    or US Dollars (`$`) for outside-India jobs.
    """
    parsed = parse_salary_components(salary_str)
    if not parsed:
        return None

    period = str(parsed["period"])
    if is_india:
        lo_val = float(parsed["period_lo_inr"])
        hi_val = float(parsed["period_hi_inr"])
        lo_str = _fmt_inr_value(lo_val, period)
        hi_str = _fmt_inr_value(hi_val, period)
        if lo_str == hi_str:
            return lo_str
        suffix = "/hr" if period == "hourly" else ("/mo" if period == "monthly" else "")
        lo_clean = lo_str.removesuffix(suffix) if suffix else lo_str
        return f"{lo_clean} - {hi_str}"

    lo_val = float(parsed["period_lo_usd"])
    hi_val = float(parsed["period_hi_usd"])
    lo_str = _fmt_usd_value(lo_val, period)
    hi_str = _fmt_usd_value(hi_val, period)
    if lo_str == hi_str:
        return lo_str
    suffix = "/hr" if period == "hourly" else ("/mo" if period == "monthly" else "")
    lo_clean = lo_str.removesuffix(suffix) if suffix else lo_str
    return f"{lo_clean} - {hi_str}"


def extract_salary_from_text(text: Optional[str], is_india: bool) -> Optional[str]:
    """
    Extract an explicit salary/stipend range from a job description and format it
    in `₹` for India roles or `$` for non-India roles.
    """
    if not text:
        return None

    # First prioritize INR/LPA mentions for India (or explicit INR everywhere)
    for m in _LPA_RANGE_TEXT_RE.finditer(text):
        snippet = m.group(0).strip()
        formatted = format_salary_for_region(snippet, is_india=is_india)
        if formatted:
            return formatted

    for m in _INR_RANGE_TEXT_RE.finditer(text):
        snippet = m.group(0).strip()
        parsed = parse_salary_components(snippet)
        if parsed and (float(parsed["max_inr"]) >= 100_000 or parsed["period"] in ("monthly", "hourly")):
            formatted = format_salary_for_region(snippet, is_india=is_india)
            if formatted:
                return formatted

    # Then check FX ($/EUR/GBP) ranges with strict thresholds so SaaS pricing isn't matched
    for m in _FX_RANGE_TEXT_RE.finditer(text):
        snippet = m.group(0).strip()
        parsed = parse_salary_components(snippet)
        if not parsed:
            continue
        start = max(0, m.start() - 45)
        end = min(len(text), m.end() + 45)
        has_context = bool(_SALARY_CONTEXT_RE.search(text[start:end]))
        max_usd = float(parsed["max_usd"])
        period = str(parsed["period"])
        if period == "annual" and max_usd >= 20_000 and (has_context or max_usd >= 40_000):
            return format_salary_for_region(snippet, is_india=is_india)
        if period in ("hourly", "monthly") and has_context:
            return format_salary_for_region(snippet, is_india=is_india)

    return None


def parse_max_salary_inr(salary_str: Optional[str]) -> int:
    """Return normalized annual INR upper bound for accurate `salary_high` sorting."""
    parsed = parse_salary_components(salary_str)
    if not parsed:
        return 0
    return int(round(float(parsed["max_inr"])))


def get_matching_compensation_buckets(salary_str: Optional[str]) -> List[str]:
    """Return all canonical Rupee bucket keys whose [min, max] overlaps this job's salary."""
    parsed = parse_salary_components(salary_str)
    if not parsed:
        return []
    job_lo = float(parsed["min_inr"])
    job_hi = float(parsed["max_inr"])
    matched: List[str] = []
    for key, _, b_lo, b_hi in COMPENSATION_BUCKETS:
        if b_hi is None:
            if job_hi >= b_lo:
                matched.append(key)
        elif job_hi >= b_lo and job_lo <= b_hi:
            matched.append(key)
    return matched


def match_compensation_bucket(salary_str: Optional[str], filter_value: str) -> bool:
    """Match a canonical Rupee bucket key (`10l_25l`), display label (`₹10L – ₹25L`), or legacy string."""
    if not salary_str:
        return False
    raw_key = filter_value.strip().lower()
    bucket_key = _LABEL_TO_BUCKET_KEY.get(raw_key, raw_key)
    if bucket_key in COMPENSATION_BUCKET_LABELS:
        return bucket_key in get_matching_compensation_buckets(salary_str)
    return salary_str.strip().lower() == raw_key
