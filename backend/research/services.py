"""Research services: deadline math, citation extraction, search, notes.

Date math is a known bug class (stack audit Section 5), so the deadline
calculator is small, explicit, and covered by boundary tests.
"""

from __future__ import annotations

import re
from datetime import date, timedelta

from django.contrib.postgres.search import SearchQuery, SearchRank, SearchVector
from django.db import connection

from .models import ResearchNote, Source

# ---------------------------------------------------------------------------
# Deadline math
# ---------------------------------------------------------------------------


def compute_due_date(start: date, days: int, method: str) -> date:
    """Compute a due date from a start date and a day count.

    CALENDAR: start + days, plain.
    BUSINESS: advance `days` business days (Mon-Fri). The result is always
    a business day: with days == 0 a weekend start rolls forward to Monday.
    Negative day counts are refused rather than silently miscomputed.
    """
    if days < 0:
        raise ValueError("days must be zero or greater")
    if method == "CALENDAR":
        return start + timedelta(days=days)
    if method != "BUSINESS":
        raise ValueError(f"unknown method: {method}")

    current = start
    # Roll a weekend start forward so the result is always a business day.
    while current.weekday() >= 5:
        current += timedelta(days=1)
    remaining = days
    while remaining > 0:
        current += timedelta(days=1)
        if current.weekday() < 5:
            remaining -= 1
    return current


# ---------------------------------------------------------------------------
# Citation extraction
# ---------------------------------------------------------------------------

_CITATION_PATTERNS = [
    re.compile(r"\b\d+\s+U\.S\.C\.\s+§\s*[\w-]+(?:\.[\w-]+)*"),  # 26 U.S.C. § 61
    re.compile(r"\b\d+\s+U\.S\.\s+\d+\b"),                    # 410 U.S. 113
    re.compile(r"\b\d+\s+C\.F\.R\.\s+§\s*[\w-]+(?:\.[\w-]+)*"),  # 26 C.F.R. § 1.61-1
    re.compile(r"\b\d+\s+F\.(?:2d|3d|4th)\s+\d+\b"),          # 144 F.3d 123
]


def extract_citations(text: str) -> list[str]:
    """Pull recognizable legal citations out of raw text, deduped, sorted."""
    found: set[str] = set()
    for pattern in _CITATION_PATTERNS:
        for match in pattern.findall(text):
            found.add(re.sub(r"\s+", " ", match).strip())
    return sorted(found)


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------


def search_sources(query: str):
    """Full-text search over sources.

    On Postgres this uses a real tsvector search with ranking (audit 4.9).
    On other backends (local SQLite) it falls back to substring matching,
    which is recorded in the README rather than hidden.
    """
    qs = Source.objects.all()
    if not query:
        return qs.order_by("citation")
    if connection.vendor == "postgresql":
        vector = SearchVector("title", "citation", "full_text")
        search_query = SearchQuery(query)
        return (
            qs.annotate(search=vector, rank=SearchRank(vector, search_query))
            .filter(search=search_query)
            .order_by("-rank")
        )
    return qs.filter(
        full_text__icontains=query,
    ) | qs.filter(
        title__icontains=query,
    ) | qs.filter(
        citation__icontains=query,
    )


# ---------------------------------------------------------------------------
# Notes
# ---------------------------------------------------------------------------


def create_note(*, user, question: str, answer: str, sources, verified: bool) -> ResearchNote:
    """Create a research note under the honesty rule.

    A note may only be verified when it cites sources. An unverified note
    is allowed, but it stays labeled unverified: the answer says it could
    not be verified instead of dressing itself up.
    """
    sources = list(sources)
    if verified and not sources:
        raise ValueError("a note can only be verified when it cites at least one source")
    note = ResearchNote.objects.create(
        question=question, answer=answer, verified=verified, created_by=user
    )
    if sources:
        note.sources.set(sources)
    return note
