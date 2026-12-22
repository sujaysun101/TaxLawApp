"""Research data model: published sources, research notes, deadlines, audit.

Honesty rule (stack audit 4.9): research assistance only, no legal-advice
claims. A research note may only be marked verified when it cites at least
one source; otherwise it stays labeled unverified.
"""

from django.conf import settings
from django.db import models


class Source(models.Model):
    class SourceType(models.TextChoices):
        STATUTE = "STATUTE", "Statute"
        CASE = "CASE", "Case"
        REGULATION = "REGULATION", "Regulation"
        GUIDANCE = "GUIDANCE", "Guidance"

    title = models.CharField(max_length=500)
    citation = models.CharField(max_length=200, db_index=True)
    jurisdiction = models.CharField(max_length=100, default="Federal")
    source_type = models.CharField(max_length=20, choices=SourceType.choices)
    full_text = models.TextField()
    added_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.citation} — {self.title}"


class ResearchNote(models.Model):
    question = models.TextField()
    answer = models.TextField()
    sources = models.ManyToManyField(Source, related_name="notes", blank=True)
    verified = models.BooleanField(default=False)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)


class Deadline(models.Model):
    class Method(models.TextChoices):
        CALENDAR = "CALENDAR", "Calendar days"
        BUSINESS = "BUSINESS", "Business days"

    label = models.CharField(max_length=300)
    start_date = models.DateField()
    rule_days = models.IntegerField()
    method = models.CharField(max_length=10, choices=Method.choices)
    due_date = models.DateField()
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)


class AccessAudit(models.Model):
    """Document access is audit-logged (audit 4.9)."""

    source = models.ForeignKey(Source, on_delete=models.CASCADE, related_name="access_log")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    action = models.CharField(max_length=50)
    at = models.DateTimeField(auto_now_add=True)
