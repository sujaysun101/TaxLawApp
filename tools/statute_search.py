"""Rank statute sections by keyword relevance."""
import re
from dataclasses import dataclass
@dataclass
class Statute:
    citation: str
    title: str
    text: str
def _tokens(text):
    return re.findall(r"[a-z0-9]+", str(text).lower())
def score(statute, query_terms):
    """Title hits weigh 3, body hits weigh 1, per term occurrence."""
    title_tokens = _tokens(statute.title)
    body_tokens = _tokens(statute.text)
    total = 0
    for term in query_terms:
        t = term.lower()
        total += 3 * title_tokens.count(t) + body_tokens.count(t)
    return total
def search(statutes, query, limit=None):
    """Return [(statute, score), ...] with score > 0, best first, citation breaks ties."""
    terms = _tokens(query)
    if not terms:
        return []
    scored = [(s, score(s, terms)) for s in statutes]
    ranked = sorted((p for p in scored if p[1] > 0), key=lambda p: (-p[1], p[0].citation))
    return ranked[:limit] if limit is not None else ranked
def search_citations(statutes, query, limit=None):
    return [s.citation for s, _ in search(statutes, query, limit)]
