import sys,unittest,os
sys.path.insert(0,os.path.join(os.path.dirname(__file__),".."))
from citation_check import check
GOOD={"id":"1","text":"IRC Section 61 gross income","primary_source_url":"https://www.law.cornell.edu/uscode/text/26/61","jurisdiction":"US federal","effective_date":"2026-01-01"}
class T(unittest.TestCase):
    def test_good(self): self.assertEqual(check([GOOD]),[])
    def test_fabricated_looking_fails(self): self.assertTrue(check([{"id":"2","text":"IRC Section 9999 invented"}]))
    def test_no_citation_no_requirement(self): self.assertEqual(check([{"id":"3","text":"general overview"}]),[])
    def test_high_confidence_needs_source(self): self.assertTrue(check([{"id":"4","text":"x","confidence":"high"}]))
if __name__=="__main__": unittest.main()
