"""Offline checks of the shipped estimate. Standard library only.

    python3 -m unittest discover -s parking
"""
import csv, json, math, re, sys, unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build

NUMBERS = ("low", "central", "high", "metered_or_marked", "if_unlisted_allowed")
PARTS = ("corner_ft", "crosswalk_ft", "driveway_ft", "hydrant_ft", "bus_stop_ft", "metered_ft", "loading_or_sight_line_ft",
         "open_ft", "unlisted_ft", "no_parking_ft")


class Parking(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(HERE / "block-faces.csv", encoding="utf-8", newline="") as file:
            cls.rows = list(csv.DictReader(file))
        cls.summary = json.loads((HERE / "summary.json").read_text(encoding="utf-8"))
        cls.features = json.loads((HERE / "block-faces.geojson").read_text(encoding="utf-8"))["features"]

    def test_totals_are_the_sum_of_the_blocks(self):
        for name in NUMBERS:
            self.assertEqual(sum(int(r[name]) for r in self.rows), self.summary[name], name)
        self.assertEqual(len(self.rows), self.summary["block_faces"])

    def test_each_block_is_consistent(self):
        self.assertEqual(len({r["face_id"] for r in self.rows}), len(self.rows))
        for r in self.rows:
            low, central, high = (int(r[k]) for k in ("low", "central", "high"))
            self.assertTrue(0 <= low <= central <= high, r["face_id"])
            self.assertEqual(sum(int(r[k]) for k in PARTS), int(r["curb_ft"]), r["face_id"])
            if "corrected" not in r["flags"]:
                self.assertLessEqual(central - int(r["metered_or_marked"]), (int(r["open_ft"]) + 2) / 18 + 1, r["face_id"])

    def test_map_matches_the_table(self):
        self.assertEqual([f["properties"]["face_id"] for f in self.features], [r["face_id"] for r in self.rows])
        for f, r in zip(self.features, self.rows):
            self.assertEqual(f["properties"]["central"], int(r["central"]))
            for lon, lat in f["geometry"]["coordinates"]:
                self.assertTrue(-71.17 < lon < -71.06 and 42.34 < lat < 42.41)

    def test_state_roads_are_left_out(self):
        rows = [r for r in self.rows if r["street"] == "Memorial Dr"]
        self.assertTrue(rows)
        self.assertEqual(sum(int(r["central"]) for r in rows), 0)

    def test_published_counts(self):
        published = {s["id"]: s["published"] for s in self.summary["studies"]}
        self.assertEqual((published["central"], published["first-original"] + published["first-west"], published["pearl"]), (2288, 1001, 1348))
        with open(HERE / "validation/counts.csv", newline="") as file:
            rows = list(csv.DictReader(file))
        total = lambda study: sum(int(r["spaces"]) + int(r["loading_or_taxi"] or 0) for r in rows if r["study"] == study)
        self.assertEqual((total("pearl"), total("garden")), (1348, 717))

    def test_projection(self):
        x, y = build.forward(-71.11, 42.37)          # checked against PROJ
        self.assertAlmostEqual(x, 761556.312, 2)
        self.assertAlmostEqual(y, 2960098.348, 2)
        lon, lat = build.inverse(x, y)
        self.assertTrue(math.isclose(lon, -71.11, abs_tol=1e-9) and math.isclose(lat, 42.37, abs_tol=1e-9))

    def test_corrections(self):
        ids = {r["face_id"] for r in self.rows}
        with open(HERE / "corrections.csv", encoding="utf-8", newline="") as file:
            for r in csv.DictReader(file):
                self.assertIn(r["face_id"], ids)
                self.assertGreaterEqual(int(r["spaces"]), 0)
                self.assertRegex(r["checked"], r"^\d{4}-\d\d-\d\d$")
                self.assertTrue(r["source_url"].startswith("https://"))

    def test_curly_quotes_in_page_text(self):
        page = re.sub(r"<[^>]+>", "", (HERE / "index.html").read_text(encoding="utf-8"))
        self.assertNotRegex(page, r"['\"]")


if __name__ == "__main__":
    unittest.main()
