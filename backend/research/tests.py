"""Deadline math boundaries, citation extraction, the note honesty rule,
search, ingestion, and the audited views."""

import json
from datetime import date

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import AccessAudit, Source
from .services import compute_due_date, create_note, extract_citations, search_sources
from .tasks import ingest_source_text

User = get_user_model()


class DeadlineMathTests(TestCase):
    def test_calendar_days_plain(self):
        self.assertEqual(compute_due_date(date(2026, 1, 15), 10, "CALENDAR"), date(2026, 1, 25))

    def test_calendar_crosses_month(self):
        self.assertEqual(compute_due_date(date(2026, 1, 30), 5, "CALENDAR"), date(2026, 2, 4))

    def test_calendar_leap_year_february(self):
        # 2028 is a leap year: Feb 28 + 1 day is Feb 29, not Mar 1.
        self.assertEqual(compute_due_date(date(2028, 2, 28), 1, "CALENDAR"), date(2028, 2, 29))

    def test_business_friday_plus_one_is_monday(self):
        friday = date(2026, 12, 18)  # a Friday
        self.assertEqual(friday.weekday(), 4)
        self.assertEqual(compute_due_date(friday, 1, "BUSINESS"), date(2026, 12, 21))

    def test_business_counts_only_weekdays(self):
        monday = date(2026, 12, 14)
        self.assertEqual(compute_due_date(monday, 5, "BUSINESS"), date(2026, 12, 21))

    def test_business_zero_days_on_saturday_rolls_to_monday(self):
        saturday = date(2026, 12, 19)
        self.assertEqual(saturday.weekday(), 5)
        self.assertEqual(compute_due_date(saturday, 0, "BUSINESS"), date(2026, 12, 21))

    def test_negative_days_refused(self):
        with self.assertRaises(ValueError):
            compute_due_date(date(2026, 1, 1), -1, "CALENDAR")


class CitationExtractionTests(TestCase):
    def test_extracts_the_supported_forms(self):
        text = (
            "Gross income is defined in 26 U.S.C. § 61 and the regulation at "
            "26 C.F.R. § 1.61-1. The Court addressed it in 410 U.S. 113 and "
            "again in 144 F.3d 123."
        )
        found = extract_citations(text)
        self.assertIn("26 U.S.C. § 61", found)
        self.assertIn("26 C.F.R. § 1.61-1", found)
        self.assertIn("410 U.S. 113", found)
        self.assertIn("144 F.3d 123", found)

    def test_dedupes_repeats(self):
        text = "26 U.S.C. § 61 and again 26 U.S.C. § 61"
        self.assertEqual(extract_citations(text), ["26 U.S.C. § 61"])

    def test_no_citations_returns_empty(self):
        self.assertEqual(extract_citations("plain prose with no cites"), [])


class NoteHonestyTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("researcher")
        self.source = Source.objects.create(
            title="Gross income defined",
            citation="26 U.S.C. § 61",
            source_type="STATUTE",
            full_text="Gross income means all income from whatever source derived.",
            added_by=self.user,
        )

    def test_verified_note_requires_a_source(self):
        with self.assertRaises(ValueError):
            create_note(user=self.user, question="q", answer="a", sources=[], verified=True)

    def test_verified_note_with_source_is_fine(self):
        note = create_note(user=self.user, question="q", answer="a",
                           sources=[self.source], verified=True)
        self.assertTrue(note.verified)
        self.assertEqual(list(note.sources.all()), [self.source])

    def test_unverified_note_without_source_is_allowed_but_labeled(self):
        note = create_note(user=self.user, question="q", answer="could not verify",
                           sources=[], verified=False)
        self.assertFalse(note.verified)


class SearchAndIngestionTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("researcher")

    def test_search_finds_by_text(self):
        Source.objects.create(
            title="Gross income defined", citation="26 U.S.C. § 61",
            source_type="STATUTE",
            full_text="Gross income means all income from whatever source derived.",
            added_by=self.user,
        )
        results = list(search_sources("income"))
        self.assertEqual(len(results), 1)

    def test_ingestion_extracts_citation(self):
        result = ingest_source_text.apply(kwargs={
            "user_id": self.user.id,
            "title": "Gross income defined",
            "source_type": "STATUTE",
            "text": "Under 26 U.S.C. § 61, gross income means all income.",
        })
        source = Source.objects.get(id=result.get())
        self.assertEqual(source.citation, "26 U.S.C. § 61")

    def test_ingestion_refuses_text_with_no_citation(self):
        with self.assertRaises(ValueError):
            ingest_source_text.apply(kwargs={
                "user_id": self.user.id,
                "title": "Mystery text",
                "source_type": "GUIDANCE",
                "text": "No citations anywhere in this text.",
            }).get()


class ViewTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("researcher", password="pw")
        self.source = Source.objects.create(
            title="Gross income defined", citation="26 U.S.C. § 61",
            source_type="STATUTE",
            full_text="Gross income means all income from whatever source derived.",
            added_by=self.user,
        )

    def test_sources_require_login(self):
        response = self.client.get(reverse("source_list"))
        self.assertEqual(response.status_code, 302)

    def test_detail_view_writes_access_audit(self):
        self.client.force_login(self.user)
        response = self.client.get(reverse("source_detail", args=[self.source.id]))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(AccessAudit.objects.filter(source=self.source).count(), 1)

    def test_deadline_api_business_days(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse("api_deadline_compute"),
            data=json.dumps({"start_date": "2026-12-18", "days": 1, "method": "BUSINESS"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["due_date"], "2026-12-21")

    def test_deadline_api_rejects_bad_input(self):
        self.client.force_login(self.user)
        response = self.client.post(
            reverse("api_deadline_compute"),
            data=json.dumps({"start_date": "not-a-date", "days": 1, "method": "BUSINESS"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["error"]["code"], "bad_request")
