import unittest, sys; sys.path.insert(0, "tools")
from datetime import date
from filing_reminders import Filing, build_schedule, next_reminder, days_until, overdue

F = [Filing("1120", date(2027, 3, 15), "US"), Filing("941", date(2027, 1, 31), "US")]

class T(unittest.TestCase):
    def test_schedule_sorted_and_sized(self):
        s = build_schedule(F)
        self.assertEqual(len(s), 8); self.assertEqual(s[0].filing, "941"); self.assertEqual(s[0].days_before, 30)
        self.assertEqual(s[0].remind_on, date(2027, 1, 1))
    def test_today_filters_past(self):
        s = build_schedule(F, today=date(2027, 1, 20))
        self.assertTrue(all(r.remind_on >= date(2027, 1, 20) for r in s))
        self.assertEqual(len(s), 6)
    def test_next(self):
        n = next_reminder(F, date(2027, 1, 1))
        self.assertEqual((n.filing, n.days_before), ("941", 30))
        self.assertIsNone(next_reminder(F, date(2028, 1, 1)))
    def test_days_until_and_overdue(self):
        self.assertEqual(days_until(F[1], date(2027, 1, 1)), 30)
        self.assertEqual([f.name for f in overdue(F, date(2027, 2, 1))], ["941"])
    def test_bad_offset(self):
        with self.assertRaises(ValueError): build_schedule(F, offsets=(-1,))

if __name__ == "__main__": unittest.main()
