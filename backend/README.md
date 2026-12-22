# TaxLawApp research backend

First slice of the TaxLawApp rewrite (Dec 18 stack audit, section 4.9):
Python and Django 5, server-rendered pages, Postgres in production. The
existing Filex monorepo stays as it is; this backend goes in beside it
under `backend/` and covers the research side: published sources,
research notes, and deadline math.

**Honesty rule: research assistance only, no legal-advice claims.** A
research note can only be marked verified when it cites at least one
source; otherwise it stays labeled unverified. This backend stores no
taxpayer data and has nothing to do with filing.

## What is in this slice

- Sources with citations, jurisdictions, and types, behind Django auth.
- Search: on Postgres, a real tsvector full-text search with ranking; on
  other backends, a substring fallback. The fallback is a fallback, named
  as such, not a silent swap.
- Citation extraction for ingestion: U.S.C., C.F.R., U.S. Reports, and
  Federal Reporter forms, deduped. The Celery ingestion task files raw
  text under its extracted citation and refuses text with no citation
  rather than inventing one.
- A deadline calculator (calendar days and business days) with the
  boundary cases pinned by tests: month crossings, leap-year February,
  Friday-to-Monday, weekend starts.
- Document access audit-logged per user.
- A small JSON surface: /api/search and /api/deadlines/compute, with the
  program's standard error format.

## Run it

```sh
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

SQLite is the default. For Postgres set TAXLAW_DB=postgres plus
TAXLAW_DB_NAME, TAXLAW_DB_USER, TAXLAW_DB_PASSWORD, TAXLAW_DB_HOST.
Celery uses CELERY_BROKER_URL (Redis in production);
CELERY_TASK_ALWAYS_EAGER=1 runs tasks inline for local work.

## Tests

```sh
CELERY_TASK_ALWAYS_EAGER=1 python manage.py test
```

20 tests: deadline boundaries, citation forms and deduping, the note
verification rule, search, ingestion (including the no-citation refusal),
login gating, the access audit row, and the deadline API.

Deviation from the audit, recorded openly: the audit names pytest with
pytest-django, factory_boy, and Hypothesis. This slice uses Django's own
test runner with boundary-case tests instead; the property tests are a
later addition, not a silent omission.
