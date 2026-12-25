
import unittest,sys; sys.path.insert(0,"tools")
from deadlines import Deadline, filter_by_year, to_csv
ROWS=[Deadline("2027-04-15","1040","filing","open",2026), Deadline("2026-04-15","1040","filing","filed",2025), Deadline("2027-03-15","1120","filing","open",2026)]
class T(unittest.TestCase):
 def test_filter(self):
  self.assertEqual(len(filter_by_year(ROWS,2026)),2); self.assertEqual(len(filter_by_year(ROWS,None)),3)
 def test_csv(self):
  out=to_csv(filter_by_year(ROWS,2026)); self.assertIn("date,form,type,status", out); self.assertEqual(out.count("1040"),1)
if __name__=="__main__": unittest.main()
