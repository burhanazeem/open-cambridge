"""Check the Address Check comparison against the issue 41 method."""
import json
import subprocess
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import build


class MatchingTests(unittest.TestCase):
    def test_numbered_requires_a_whole_number_and_a_space(self):
        self.assertEqual(build.numbered("795 Massachusetts Ave"), (795, "Massachusetts Ave"))
        self.assertEqual(build.numbered("0 Harvard Sq"), (0, "Harvard Sq"))
        self.assertIsNone(build.numbered("47-13 Cogswell Ave"))
        self.assertIsNone(build.numbered("28-1/2 Howard St"))
        self.assertIsNone(build.numbered("112A Inman St"))
        self.assertIsNone(build.numbered("Cambridge St"))

    def test_unique_standard_ml_skips_duplicates_and_nonstandard_lots(self):
        parcels = [
            {"ml": "1-1", "flags": "", "loc_id": "A", "cdd_address": "1 Main St"},
            {"ml": "1-1", "flags": "", "loc_id": "B", "cdd_address": "2 Main St"},
            {"ml": "2-2", "flags": "nonstandard_ml", "loc_id": "C", "cdd_address": "3 Main St"},
            {"ml": "3-3", "flags": "overlay_contact", "loc_id": "D", "cdd_address": "4 Main St"},
        ]
        lots = build.unique_standard_parcels(parcels)
        self.assertEqual(set(lots), {"3-3"})

    def test_compare_keeps_one_address_and_exact_street(self):
        parcels = [
            {"ml": "10-1", "flags": "", "loc_id": "L1", "cdd_address": "12 Oak St"},
            {"ml": "10-2", "flags": "", "loc_id": "L2", "cdd_address": "20 Oak St"},
            {"ml": "10-3", "flags": "", "loc_id": "L3", "cdd_address": "30 Pine St"},
            {"ml": "10-4", "flags": "", "loc_id": "L4", "cdd_address": "41-43 Oak St"},
        ]
        addresses = [
            {"maplot": "10-1", "full_addr": "10 Oak St"},
            {"maplot": "10-2", "full_addr": "20 Oak St"},
            {"maplot": "10-2", "full_addr": "22 Oak St"},
            {"maplot": "10-3", "full_addr": "30 Oak St"},
            {"maplot": "10-4", "full_addr": "41 Oak St"},
        ]
        rows = build.compare(addresses, parcels)
        self.assertEqual([(row["map_lot"], row["master_number"], row["parcel_number"]) for row in rows],
                         [("10-1", 10, 12)])

    def test_map_lot_token_does_not_match_a_longer_lot(self):
        self.assertTrue(build.lot_mentioned("primary lot 105-66", "105-66"))
        self.assertFalse(build.lot_mentioned("primary lot 105-66", "105-6"))
        self.assertTrue(build.lot_mentioned("map-lot 118-33, parcel", "118-33"))


class SnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.build()
        cls.by_lot = {row["map_lot"]: row for row in cls.data["rows"]}

    def test_issue_41_examples_are_present(self):
        city = self.by_lot["118-33"]
        self.assertEqual(city["master_address"], "795 Massachusetts Ave")
        self.assertEqual(city["parcel_address"], "815 Massachusetts Ave")
        self.assertEqual(city["loc_id"], "F_762736_2959059")
        self.assertEqual(city["difference"], 20)
        hubbard = self.by_lot["202-56"]
        self.assertEqual(hubbard["master_address"], "20 Hubbard Ave")
        self.assertEqual(hubbard["parcel_address"], "16 Hubbard Ave")
        harvard = self.by_lot["159-2"]
        self.assertEqual(harvard["master_address"], "0 Harvard Sq")
        self.assertEqual(harvard["parcel_number"], 1)

    def test_hyphenated_cogswell_label_is_excluded(self):
        self.assertNotIn("199-133", self.by_lot)

    def test_counts_match_the_current_source_files(self):
        streets = {row["street"] for row in self.data["rows"]}
        self.assertEqual(self.data["counts"]["lots"], len(self.data["rows"]))
        self.assertEqual(self.data["counts"]["streets"], len(streets))
        self.assertEqual(self.data["counts"]["lots"], 444)
        self.assertEqual(self.data["counts"]["streets"], 205)

    def test_city_hall_and_hubbard_link_existing_evidence(self):
        city_files = {item["file"] for item in self.by_lot["118-33"]["evidence"]}
        hubbard_files = {item["file"] for item in self.by_lot["202-56"]["evidence"]}
        self.assertIn("city-hall-master-addresses.json", city_files)
        self.assertIn("city-hall-property-database.json", city_files)
        self.assertIn("hubbard-ave-20-master-addresses.json", hubbard_files)
        self.assertIn("hubbard-ave-16-fy2027-property.json", hubbard_files)
        allston = {item["file"] for item in self.by_lot["97-59"]["evidence"]}
        self.assertIn("st-augustine-address.json", allston)

    def test_check_mode_accepts_the_shipped_file(self):
        result = subprocess.run(
            [sys.executable, str(HERE / "build.py"), "--check"],
            cwd=ROOT, capture_output=True, text=True, check=False)
        self.assertEqual(result.returncode, 0, result.stderr)
        shipped = json.loads((HERE / "discrepancies.json").read_text(encoding="utf-8"))
        self.assertEqual(shipped["counts"], self.data["counts"])


if __name__ == "__main__":
    unittest.main()
