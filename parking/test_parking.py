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
         "clearance_ft", "open_ft", "unconfirmed_ft", "unlisted_ft", "no_parking_ft")


def paths(geometry):
    if geometry["type"] == "LineString":
        return [geometry["coordinates"]]
    return geometry["coordinates"]


class Parking(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(HERE / "block-faces.csv", encoding="utf-8", newline="") as file:
            cls.rows = list(csv.DictReader(file))
        cls.summary = json.loads((HERE / "summary.json").read_text(encoding="utf-8"))
        cls.features = json.loads((HERE / "block-faces.geojson").read_text(encoding="utf-8"))["features"]
        cls.by_id = {r["face_id"]: r for r in cls.rows}
        cls.geometry = {f["properties"]["face_id"]: f["geometry"] for f in cls.features}

    def test_totals_are_the_sum_of_the_blocks(self):
        for name in NUMBERS:
            self.assertEqual(sum(int(r[name]) for r in self.rows), self.summary[name], name)
        self.assertEqual(len(self.rows), self.summary["block_faces"])
        self.assertEqual(sum(int(r["central"]) > 0 for r in self.rows), self.summary["faces_with_parking"])

    def test_published_estimates_match_the_rebuild(self):
        # The map reads summary.json, but the methods page also prints the
        # results. A scenario change must update both sets of figures.
        text = (HERE / "README.md").read_text(encoding="utf-8").replace("**", "")
        for scenario in ("low", "central", "high"):
            self.assertIn(f"| {scenario.title()} | {self.summary[scenario]:,} |", text)
        for study in self.summary["studies"]:
            percent = f"{study['miss_percent']:+.1f}%".replace("-", "−")
            self.assertIn(f"| {study['date']} | {study['published']:,} | {study['compared']:,} | "
                          f"{study['central']:,} | {percent} |", text)
            self.assertIn(f"| {study['low']:,}–{study['high']:,} |", text)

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
            for key in PARTS:
                self.assertEqual(f["properties"].get(key, 0), int(r[key]))
            g = f["geometry"]
            self.assertIn(g["type"], ("LineString", "MultiLineString"))
            if g["type"] == "MultiLineString":
                self.assertGreater(len(paths(g)), 1)
            for path in paths(g):
                self.assertGreaterEqual(len(path), 2)
                self.assertGreater(len(set(map(tuple, path))), 1, r["face_id"])
                for lon, lat in path:
                    self.assertTrue(-71.17 < lon < -71.06 and 42.34 < lat < 42.41)

    def test_missing_curb_does_not_draw_a_connector(self):
        # Previously the missing curb between the ramps was drawn straight
        # across the gap, turning 22 feet of edge into a 1,030-foot line.
        name = "Waverly_St_10-L"
        pieces = paths(self.geometry[name])
        self.assertGreater(len(pieces), 1)
        length = sum(math.dist(build.forward(*a), build.forward(*b)) for path in pieces for a, b in zip(path, path[1:]))
        self.assertLess(length, 2 * int(self.by_id[name]["curb_ft"]))

    def test_divided_streets_use_outer_curbs(self):
        # The midpoint of the City's Langdon_St_5 centerline falls in an
        # 11-foot island. The outer curbs are about 23 feet from that point.
        x, y = 758464.599, 2963958.060
        for side in ("L", "R"):
            name = "Langdon_St_5-" + side
            row = self.by_id[name]
            self.assertIn("divided road", row["flags"])
            self.assertGreater(int(row["driveway_ft"]), 0)
            def distance(a, b):
                u, v = b[0] - a[0], b[1] - a[1]
                t = max(0, min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u*u + v*v)))
                return math.hypot(a[0] + t*u - x, a[1] + t*v - y)
            nearest = min(distance(build.forward(*a), build.forward(*b))
                          for path in paths(self.geometry[name]) for a, b in zip(path, path[1:]))
            self.assertTrue(20 < nearest < 27, (name, nearest))
        # Massachusetts Avenue has a gap in the pavement, no island feature.
        self.assertGreater(int(self.by_id["Massach_Ave_58-R"]["metered_or_marked"]), 10)

    def test_ticket_override_cannot_fill_both_sides_of_a_narrow_road(self):
        for name in ("Rockwel_St_1", "St-M_Rd_2"):
            preferred, opposite = self.by_id[name + "-L"], self.by_id[name + "-R"]
            self.assertGreater(int(preferred["central"]), 0)
            self.assertGreater(int(opposite["tickets"]), 0)
            self.assertGreater(int(opposite["clearance_ft"]), 100)
            self.assertEqual(int(opposite["high"]), 0)

    def test_matched_schedule_and_unknown_curb_are_distinct(self):
        row = self.by_id["Carleto_St_1-R"]
        self.assertGreater(int(row["unconfirmed_ft"]), 300)
        self.assertEqual((int(row["unlisted_ft"]), int(row["if_unlisted_allowed"])), (0, 0))
        summary = self.summary
        for name, rows in summary["schedule_rows"].items():
            self.assertEqual(rows, summary["schedule_rows_placed"][name] + summary["schedule_rows_not_placed"][name])
        self.assertGreater(summary["schedule_rows_partial_hours"]["9"], 0)

    def test_partly_inside_faces_keep_their_cambridge_portion(self):
        for name in ("Kirklan_St_13-L", "Oxford_Ave_1-L", "Museum_St_2-L"):
            row = self.by_id[name]
            self.assertIn("boundary clipped", row["flags"])
            self.assertGreater(int(row["central"]), 0)
            self.assertLess(int(row["curb_ft"]), 300)
        # The accessible marker in Lot 14 is across the curb, off street.
        self.assertEqual(int(self.by_id["Springf_St_1-R"]["metered_or_marked"]), 0)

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
