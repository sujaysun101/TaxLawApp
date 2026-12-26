import sys; sys.path.insert(0, "tools")
from statute_search import Statute, search, search_citations, score
S = [
    Statute("26 USC 61", "Gross income defined", "gross income means all income from whatever source derived"),
    Statute("26 USC 162", "Trade or business expenses", "ordinary and necessary expenses paid in carrying on a trade or business"),
    Statute("26 USC 1001", "Gain or loss", "the gain from the sale or other disposition of property"),
]
def test_title_weighting():
    assert score(S[0], ["gross", "income"]) > score(S[2], ["gross", "income"])
def test_search_ranking_and_limit():
    assert search_citations(S, "income") == ["26 USC 61"]
    assert search_citations(S, "expenses") == ["26 USC 162"]
    assert len(search(S, "the or", limit=1)) == 1
def test_no_match_and_empty_query():
    assert search(S, "zebra") == []
    assert search(S, "") == []
