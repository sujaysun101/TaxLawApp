"""Celery tasks: source ingestion (audit 4.9).

Ingestion takes raw source text, extracts its citations, and files it as a
Source. In production this runs on the Celery worker against a Redis
broker; tests invoke it eagerly.
"""

from __future__ import annotations

from celery import shared_task
from django.contrib.auth import get_user_model

from .models import Source
from .services import extract_citations


@shared_task
def ingest_source_text(*, user_id: int, title: str, source_type: str, text: str,
                       jurisdiction: str = "Federal", citation: str = "") -> int:
    """Create a Source from raw text; returns the new Source id.

    When no citation is supplied, the first extracted citation becomes the
    source's citation. Text with no recognizable citation and no supplied
    citation is refused rather than filed under a made-up one.
    """
    citations = extract_citations(text)
    resolved = citation or (citations[0] if citations else "")
    if not resolved:
        raise ValueError("no citation supplied and none could be extracted from the text")
    user = get_user_model().objects.get(id=user_id)
    source = Source.objects.create(
        title=title,
        citation=resolved,
        jurisdiction=jurisdiction,
        source_type=source_type,
        full_text=text,
        added_by=user,
    )
    return source.id
