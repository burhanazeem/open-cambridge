"""Exercise the boundary between checked facts, display choices and apps."""
import gzip
import json
from pathlib import Path
import tempfile
import unittest

from layers.observations import dated_notes, exteriors
from street_build import walk_notes
from verify.build import ROOT, build, street_label


class BuildingSources(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)

    def fixture(self, data):
        path = self.root / "test.json"
        path.write_text(json.dumps(data))
        return path

    def test_review_without_renderer_or_examples(self):
        # A clean checkout with just the record inputs must reproduce every
        # review field except the optional application link and its checksum.
        expected = json.loads((ROOT / "verify/buildings.json").read_bytes())
        expected["inputs"].pop("examples/amendment-bridge/matches.csv")
        for name in [*expected["inputs"], "layers/catalog.json"]:
            self.assertTrue(name.startswith(("data/", "walk/tiles/", "layers/")) or name == "walk/streets.json.gz")
            self.assertNotIn(name, ("data/building-detail.csv", "walk/tiles/observations.json"))
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.symlink_to(ROOT / name)
        demo = expected["columns"].index("demo")
        for row in expected["rows"]:
            row[demo] = ""
        actual = build(self.root, include_demo=False)
        actual["notes"] = {str(k): v for k, v in actual["notes"].items()}
        self.assertEqual(expected["columns"], actual["columns"])
        self.assertEqual(len(expected["rows"]), len(actual["rows"]))
        for old, new in zip(expected.pop("rows"), actual.pop("rows")):
            self.assertEqual(old, new)
        self.assertEqual(actual, expected)

    def test_secondary_uses_measured_overlap(self):
        # At 111 Museum the larger bounding box overlaps the lot by just 0.14 ft².
        index = json.loads((ROOT / "verify/buildings.json").read_bytes())
        flags = {r[0]: r[index["columns"].index("flags")] for r in index["rows"]}
        self.assertNotIn("secondary", flags[10153])
        self.assertIn("secondary", flags[10180])
        self.assertIn("partial_match", flags[10180])

    def test_street_labels(self):
        for raw, label in (("1 Kendall Sq-2", "Kendall Sq"), ("105 Trowbridge St #1", "Trowbridge St"),
                           ("Rear 12-14 Gray Gdns E", "Gray Gardens East"), (None, "")):
            self.assertEqual(street_label(raw, {})[0], label)

    def test_facts_and_palette_reproduce_walk_cache(self):
        with gzip.open(ROOT / "walk/sites.dat") as f:
            sites = json.load(f)
        ids = {b[4]: (b[0], sites["P"][b[5][0][0]][2] if b[5] else "")
               for b in sites["B"] if b[2] == "BLDG"}
        snapshot = json.loads((ROOT / "layers/catalog.json").read_bytes())["snapshot"]
        facts = exteriors(ROOT / "data/exterior-observations.json", snapshot, ids)
        styles = json.loads((ROOT / "viewer/landmark-styles.json").read_bytes())
        packed = walk_notes(facts, {int(k): v for k, v in styles.items()})
        self.assertEqual(packed, json.loads((ROOT / "walk/tiles/observations.json").read_bytes()))
        self.assertEqual(packed, {str(b[4]): b[9] for b in sites["B"] if b[9]})

    def test_style_cannot_add_a_fact(self):
        note = {1: {"name": "House", "feature": "Brick"}}
        for extra in ({"completed": 1998}, {"source": "https://example.org"},
                      {"wall": "yellow"}, {"name": "Different house"}, {"material": "unknown"}):
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                walk_notes(note, {1: {"name": "House", **extra}})

    def test_foreign_snapshot_mismatched_keys_and_style_leak(self):
        note = dict(row=1, building="123", parcel="A", feature="Brick", name="House",
                    reviewed="2026-12-01", source="https://example.org")
        for edition, change in (("old", {}), ("current", {"parcel": "B"}), ("current", {"building": "124"}),
                                ("current", {"row": 2}), ("current", {"trim": "#aaaaaa"})):
            path = self.fixture(dict(snapshot=edition, records=[note | change]))
            with self.subTest(change=change), self.assertRaises(ValueError):
                exteriors(path, "current", {1: ("123", "A")})

    def test_event_and_assessment_dates_are_distinct(self):
        event = json.loads((ROOT / "data/site-history.json").read_bytes())[0]
        ids = {event["row"]: (event["building"], event["parcel"], event["address"])}
        for records in ([event, event], [dict(event, roll="FY2027")], [dict(event, kind="Assessment")],
                        [dict(event, wall="#ffffff")], [dict(event, parcel="B")]):
            with self.assertRaises(ValueError):
                list(dated_notes(self.fixture(records), "event_date", ids))
