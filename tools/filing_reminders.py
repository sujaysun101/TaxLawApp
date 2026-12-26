"""Build a reminder schedule ahead of filing deadlines."""
from dataclasses import dataclass
from datetime import date, timedelta

DEFAULT_OFFSETS = (30, 14, 7, 1)

@dataclass(frozen=True)
class Filing:
    name: str
    due: date
    jurisdiction: str = ""

@dataclass(frozen=True)
class Reminder:
    filing: str
    remind_on: date
    days_before: int
    due: date

def build_schedule(filings, offsets=DEFAULT_OFFSETS, today=None):
    """One reminder per filing/offset, dropping dates already past if today given."""
    out = []
    for f in filings:
        for off in offsets:
            if off < 0:
                raise ValueError("offset must be >= 0")
            d = f.due - timedelta(days=off)
            if today is not None and d < today:
                continue
            out.append(Reminder(f.name, d, off, f.due))
    return sorted(out, key=lambda r: (r.remind_on, r.filing))

def next_reminder(filings, today, offsets=DEFAULT_OFFSETS):
    sched = build_schedule(filings, offsets=offsets, today=today)
    return sched[0] if sched else None

def days_until(filing, today):
    return (filing.due - today).days

def overdue(filings, today):
    return sorted([f for f in filings if f.due < today], key=lambda f: f.due)
