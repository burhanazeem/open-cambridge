"""Checks on the housing permit counts, offline."""
import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build  # noqa: E402


class Housing(unittest.TestCase):
    def test_outputs_match_inputs(self):
        for name, content in build.outputs().items():
            self.assertEqual((HERE / name).read_text(encoding="utf-8"), content, name)

    def test_permits_at_one_address_are_one_project(self):
        row = dict(address="1 Test St", year_permitted="2024.0".split(".")[0], housing_starts="6", net_change="6")
        year = build.by_year([row, dict(row, housing_starts="0", net_change="-2")])[0]
        self.assertEqual((year["mid_size_projects"], year["mid_size_new_units"], year["net_units"]), (1, 6, 4))

    def test_a_large_demolition_counts_as_large(self):
        year = build.by_year([dict(address="1 Test St", year_permitted="2024", housing_starts="", net_change="-60")])[0]
        self.assertEqual((year["net_units_large"], year["mid_size_projects"]), (-60, 0))

    def test_no_personal_columns(self):
        for name in build.KEEP:
            self.assertFalse([c for c in build.rows(name)[0] if re.search("name|owner|licens|applicant(?!_submit_date)", c)])


if __name__ == "__main__":
    unittest.main()
