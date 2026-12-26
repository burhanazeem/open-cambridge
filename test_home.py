"""Cross-check the homepage against the published snapshots, without network access."""
import csv
import gzip
import json
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).parent


def rows(path):
    with (ROOT / path).open(encoding="utf-8") as stream:
        yield from csv.DictReader(stream)


class Homepage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = (ROOT / "index.html").read_text(encoding="utf-8")

    def check_counts(self, values):
        for label, count in values.items():
            with self.subTest(label=label):
                self.assertIn(f"{count:,} {label}", self.page.replace("</strong>", ""))

    def test_street_atlas(self):
        # A record can appear in multiple cells. Count the underlying rows once.
        counts = Counter()
        for name in ("core", "surface", "records"):
            with gzip.open(ROOT / f"grid/{name}.json.gz") as stream:
                counts.update(row[0] for row in json.load(stream)["rows"])
        traces = Counter(row["kind"] for row in rows("grid/trace-sources.csv")
                         if row["view"] == "Plans")
        water = next(row for row in rows("grid/sources.csv") if row["layer"] == "wet_water")
        with gzip.open(ROOT / "grid/overhead.json.gz") as stream:
            overhead = Counter(row[0] for row in json.load(stream)["rows"])
        walk = json.loads((ROOT / "walk/street-sources.json").read_text())
        self.check_counts({
            "records across": counts.total(), "tree records": walk["counts"]["trees"],
            "inside Cambridge": counts["tree"] + counts["wireTree"],
            "with a note": counts["wireTree"], "pavement markings": counts["paint"],
            "sidewalk shapes": counts["walk"], "curb lines": counts["curb"],
            "pedestrian ramps": counts["ramp"], "street centerlines": counts["street"],
            "intersections,": counts["junction"], "signals": counts["signal"],
            "speed signs": counts["sign"], "bike facility records": counts["bike"],
            "streetlights": counts["lamp"], "water main records": int(water["retained"]),
            "storm mains": counts["storm"], "sanitary mains": counts["sewer"],
            "combined mains": counts["combined"], "surveyed spans": overhead["wire"],
            "City pole records": overhead["pole"], "more pole symbols": overhead["surveyPole"],
            "routes traced": traces.total(), "electric and": traces["electric"],
            "telecom traces": traces["telecom"] + traces["comcast"] + traces["verizon"],
        })

    def test_buildings_and_projects(self):
        buildings = Counter(r["mesh_matched"] for r in rows("data/building-detail.csv")
                            if r["feature_type"] == "BLDG")
        projects = Counter(r["project_id"] for r in rows("housing/inputs/housing-permits.csv")
                           if r["year_permitted"] and int(r["year_permitted"]) >= 2016)
        lots = json.loads((ROOT / "lots/coverage.json").read_text())
        parking = json.loads((ROOT / "parking/summary.json").read_text())
        self.check_counts({
            "building footprints": buildings.total(), "City model matches": buildings["1"],
            "housing permit records": projects.total(), "project IDs": len(projects),
            "parcels and flags": lots["rows"], "possible mismatches": lots["results"]["flag"],
            "need review": lots["results"]["review"], "to " + f"{parking['high']:,} spaces": parking["low"],
        })
