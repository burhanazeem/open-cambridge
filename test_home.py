"""Cross-check the homepage against the published snapshots, without network access."""
import csv
import gzip
import json
import re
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

    def test_buildings_and_estimates(self):
        buildings = Counter(r["mesh_matched"] for r in rows("data/building-detail.csv")
                            if r["feature_type"] == "BLDG")
        lots = json.loads((ROOT / "lots/coverage.json").read_text())
        parking = json.loads((ROOT / "parking/summary.json").read_text())
        self.check_counts({
            "building footprints": buildings.total(), "City model matches": buildings["1"],
            "parcels and flags": lots["rows"], "possible mismatches": lots["results"]["flag"],
            "need review": lots["results"]["review"], "to " + f"{parking['high']:,} spaces": parking["low"],
        })

    def test_walk_highlights(self):
        houses = json.loads((ROOT / "walk/house-details/index.json").read_text())["rows"]
        art = json.loads((ROOT / "data/public-art.json").read_text())
        # Both viewer tables use one top-level array entry per item.
        def table_size(filename, export):
            text = (ROOT / "viewer" / filename).read_text()
            table = text.split(f"export const {export} = [", 1)[1].split("].map(", 1)[0]
            return sum(line.startswith("  [") for line in table.splitlines())

        self.check_counts({
            "panes of glass": sum(house["panes"] for house in houses.values()),
            "detailed models": len(houses),
            "public artworks": len(art["works"]),
            "outdoors": art["counts"]["works_exterior"],
            "sidewalk poems": art["counts"]["poems_drawn"],
            "architecture stops": table_size("district-stops.mjs", "districtStops"),
            "rooftop hacks": table_size("dome-stories.mjs", "hacks"),
        })

    def article(self, name):
        return self.page.split(f'<article id="{name}">', 1)[1].split("</article>", 1)[0]

    def test_entry_and_contributions(self):
        actions = self.page.split('<div class="actions">', 1)[1].split("</div>", 1)[0]
        self.assertEqual(re.findall(r'href="([^"]+)"', actions)[:2],
                         ["walk.html?light=day#district=kiosk-plaza", "Cambridge.html"])
        self.assertIn("Harvard Square", actions.split("</a>", 1)[0])
        credits = self.page.split('<details id="contributors">', 1)[1].split("</details>", 1)[0]
        self.assertRegex(credits, r"Mats Terwiesch[^\n]*Drone mode")
        closing = self.page.split('id="help">', 1)[1].split("</section>", 1)[0]
        self.assertIn("What will you build?", re.sub("<[^>]+>", "", closing))
        self.assertIn('href="https://github.com/burhanazeem/open-cambridge"', closing)

    def test_featured_walks(self):
        self.assertEqual(re.findall(r'<article id="([^"]+)">', self.page)[:7],
                         ["drone", "cycling", "roof-study", "great-dome", "mithenge", "rowing", "public-art"])
        highlights = self.page.split('id="move-title">', 1)[1].split("</section>", 1)[0]
        self.assertIn("Six ways to see Cambridge", highlights)
        self.assertEqual(highlights.count("<article "), 6)
        self.assertIn("Smoots", self.article("drone"))
        cycling = self.article("cycling")
        byline = cycling.split('<p class="byline">', 1)[1].split("</p>", 1)[0]
        self.assertEqual(re.sub("<[^>]+>", "", byline), "Bike mode by Kani")
        self.assertEqual(cycling.count("walk.html?bike=1"), 2)
        study = self.article("roof-study")
        self.assertIn("Christopher Schmidt", study)
        self.assertIn("Mats Terwiesch", study)
        self.assertIn("USGS lidar", study)
        self.assertIn("Cambridge GIS", study)
        rowing = self.article("rowing")
        self.assertIn("Weld Boathouse", rowing)
        self.assertIn("DeWolfe Boathouse", rowing)
        self.assertIn("#district=taylor-square", study)
        self.assertIn("Taylor Square Firehouse", study.split('aria-label="', 1)[1].split('"', 1)[0])

    def test_destinations_and_previews(self):
        # Keep the house study and zoning example at the level of a method or citywide map.
        notes = (ROOT / "home/community-clips.md").read_text(encoding="utf-8")
        self.assertNotRegex(self.page + notes, r'(?:#(?:lot=)?F_\d+_|/building-models/specs/\d+)')
        for name in ("drone", "cycling", "roof-study", "great-dome", "mithenge",
                     "rowing", "public-art", "nonconformity"):
            with self.subTest(name=name):
                article = self.article(name)
                self.assertIn('class="byline"', article)
                video = article.split("<video ", 1)[1].split(">", 1)[0]
                for attr in ('preload="none"', 'controls', 'playsinline', 'muted', 'aria-label="', 'loading="lazy"'):
                    self.assertIn(attr, video)
                for asset in ("poster", "src"):
                    file = video.split(f'{asset}="', 1)[1].split('"', 1)[0].split("?")[0]
                    self.assertTrue((ROOT / file).is_file(), file)
