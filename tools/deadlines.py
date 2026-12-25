
"""Tax year filtering and CSV export for filing deadlines."""
import csv, io
from dataclasses import dataclass
@dataclass
class Deadline: date:str; form:str; kind:str; status:str; tax_year:int
def filter_by_year(rows, year):
    if year is None: return list(rows)
    return [r for r in rows if r.tax_year==year]
def to_csv(rows):
    buf=io.StringIO(); w=csv.writer(buf)
    w.writerow(["date","form","type","status"])
    for r in rows: w.writerow([r.date, r.form, r.kind, r.status])
    return buf.getvalue()
