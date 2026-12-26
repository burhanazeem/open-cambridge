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


if __name__ == "__main__":
    unittest.main()
