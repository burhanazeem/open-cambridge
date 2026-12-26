"""Offline regression checks for the December 16 City traffic extract."""
from collections import Counter
import json
import unittest

import central_counts as counts


class CentralCountsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = counts.read_snapshot()

    def test_reproducible_snapshot(self):
        data = counts.normalize(reversed(self.rows))
        text = counts.OUTPUT.read_text(encoding="utf-8")
        self.assertEqual(counts.render(data), text)
        self.assertEqual(json.loads(text), data)
        self.assertEqual(data["source"]["rows"], 1738)
        self.assertEqual(data["totals"], {
            "motor": 20156, "bicycle": 897,
            "byClass": {"ArticulatedTruck": 77, "Bicycle": 897, "Bus": 827,
                        "Light": 18523, "SingleUnitTruck": 729},
        })
        self.assertEqual(len(data["bins"]), 96)
        self.assertEqual([b["time"] for b in data["bins"]], list(counts.TIMES))
        pairs = Counter()
        for interval in data["bins"]:
            for entry, exit_leg, _, quantity in interval["movements"]:
                pairs[entry + exit_leg] += quantity
        self.assertEqual(pairs, {"EN": 1039, "EW": 3751, "NS": 4737, "NW": 952,
                                 "SE": 1299, "SN": 5052, "WE": 3966, "WS": 257})
        self.assertEqual(data["bins"][0]["movements"][0], ["E", "N", "Light", 9])
        self.assertEqual(sum(m[3] for m in data["bins"][93]["movements"]), 425)

    def test_reject_partial_and_duplicate_data(self):
        with self.assertRaisesRegex(ValueError, "Missing quarter-hour"):
            counts.normalize(r for r in self.rows if "T00:00:" not in r["timebin"])
        with self.assertRaisesRegex(ValueError, "duplicate"):
            counts.normalize([*self.rows, self.rows[0]])

    def test_reject_changed_fields(self):
        for field, value in [("id", "another site"), ("class", "Unclassified"), ("exit", "S"),
                             ("unique_identifier", self.rows[0]["unique_identifier"].replace("Z", "")),
                             ("timebin", "2026-12-16T00:01:00.000"), ("qty", "0"), ("qty", "3.5")]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                counts.normalize([self.rows[0] | {field: value}, *self.rows[1:]])


class TrafficCountsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = counts.read_snapshot() + counts.read_snapshot(counts.OTHERS, counts.OTHERS_DIGEST)
        cls.locations = counts.read_snapshot(counts.LOCATIONS, counts.LOCATIONS_DIGEST)
        cls.files = counts.build(reversed(cls.rows), cls.locations)
        cls.index = json.loads(cls.files[counts.TRAFFIC / "index.json"])

    def test_all_snapshot_outputs_are_current(self):
        self.assertEqual(len(self.locations), 24)
        self.assertEqual(len(self.rows), 24420)
        self.assertEqual(len(self.files), 20)
        self.assertEqual(len(self.index), 19)
        self.assertEqual(len({s["slug"] for s in self.index}), 19)
        self.assertEqual(sum(s["motor"] for s in self.index), 321390)
        self.assertEqual(sum(s["bicycle"] for s in self.index), 5541)
        self.assertEqual(sum(s["bins"] for s in self.index), 1821)
        for path, text in self.files.items():
            with self.subTest(path=path):
                self.assertEqual(path.read_text(encoding="utf-8"), text)

    def test_preserve_every_nonpedestrian_row_and_all_missing_intervals(self):
        replay, missing = Counter(), {}
        gps = {s["id"]: s for s in self.locations}
        for site in self.index:
            slug = site["slug"]
            path = counts.OUTPUT if slug == "central" else counts.TRAFFIC / f"{slug}.json"
            data = json.loads(self.files[path])
            self.assertEqual(site["id"], data["source"]["id"])
            self.assertEqual(site["name"], gps[site["id"]]["name"])
            for key in ("latitude", "longitude"):
                self.assertEqual(site[key], float(gps[site["id"]][key]))
            self.assertEqual([b["time"] for b in data["bins"]], list(counts.TIMES))
            totals = Counter()
            for row in data["bins"]:
                if not row["movements"]:
                    missing.setdefault(slug, []).append(row["time"])
                for start, end, kind, qty in row["movements"]:
                    replay[site["id"], row["time"], start, end, kind, qty] += 1
                    totals[kind] += qty
            self.assertEqual(totals, Counter(data["totals"]["byClass"]))
            self.assertEqual(site["motor"], totals.total() - totals["Bicycle"])
            self.assertEqual(site["bicycle"], totals["Bicycle"])
            self.assertEqual(site["bins"], 96 - len(missing.get(slug, [])))
        expected = Counter((r["id"], r["timebin"][11:16], r["entrance"], r["exit"], r["class"], int(r["qty"]))
                           for r in self.rows if r["class"] != "Pedestrian")
        self.assertEqual(replay, expected)
        self.assertEqual(missing, {"first-thorndike": ["08:45"], "garden-huron": ["08:45", "09:30"]})
        peds = [r for r in self.rows if r["class"] == "Pedestrian"]
        self.assertEqual({counts.SLUGS[r["id"]] for r in peds}, {"garden-huron"})
        self.assertEqual((len(peds), sum(int(r["qty"]) for r in peds)), (12, 15))

    def test_pedestrian_only_bin_stays_empty(self):
        ped = next(r for r in self.rows if r["class"] == "Pedestrian")
        data = counts.normalize([ped], ped["id"], ped["intersection"])
        self.assertTrue(all(not b["movements"] for b in data["bins"]))
        self.assertEqual(data["totals"]["motor"] + data["totals"]["bicycle"], 0)

    def test_unknown_or_duplicate_site_cannot_replace_a_location(self):
        with self.assertRaisesRegex(ValueError, "sensor location"):
            counts.build(self.rows, [*self.locations, self.locations[0]])
        with self.assertRaisesRegex(ValueError, "sensor location"):
            counts.build(self.rows, [s for s in self.locations if s["id"] != counts.SITE])


if __name__ == "__main__":
    unittest.main()
