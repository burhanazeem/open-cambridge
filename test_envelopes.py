"""Check the zoning rules table and the envelopes against lots worked out by hand."""
import gzip
import json
import unittest

import envelopes


def area(polygons):
    """Square feet inside polygons whose rings are flat lists in tenths of a foot."""
    total = 0
    for polygon in polygons:
        for k, r in enumerate(polygon):
            twice = sum(r[i] * r[(i + 3) % len(r)] - r[(i + 2) % len(r)] * r[i + 1] for i in range(0, len(r), 2))
            total += abs(twice) / 200 * (-1 if k else 1)
    return total


class EnvelopeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rules = envelopes.load()
        cls.data = json.loads(gzip.decompress(envelopes.OUTPUT.read_bytes()))
        cls.parcels = {p["loc_id"]: p for p in envelopes.rows(envelopes.PARCELS)}

    def lot(self, address):
        loc = next(k for k, p in self.parcels.items() if p["cdd_address"] == address and k in self.data["lots"])
        return self.data["lots"][loc][0]

    def test_every_mapped_district_has_a_rule_or_a_reason(self):
        used = {z for p in self.parcels.values() for z in p["all_base_zones"].split("|") if z}
        self.assertEqual(used, set(self.rules))
        for code, rule in self.rules.items():
            self.assertTrue(rule["not_drawn"] or rule["stories"] and rule["height_ft"], code)
            for source in rule["sources"].split("|"):
                self.assertIn(source, envelopes.ORDINANCES)

    def test_table_5_1_is_read_by_column(self):
        text = "up to a maximum of 6 stories above grade\n and 74 feet above grade Table 5-1: Table of District\n"
        text += " Res. C-1       30%(1)     4(2)(37)    45(2)(37)   10(3)   5(4)   35\nFOOTNOTES TO THE TABLE"
        with self.assertRaises(SystemExit):  # A table missing districts must stop the update.
            envelopes.table(text)

    def test_corner_cases_in_height(self):
        c1, cam = self.rules["C-1"], self.rules["CAM-6"]
        self.assertEqual(envelopes.limits(c1, False, 4999), ([4, 45], None))
        self.assertEqual(envelopes.limits(c1, False, 5000), ([4, 45], [6, 74]))
        # Ord. 2026-06: lots on Cambridge Street need an active ground floor above three stories.
        self.assertEqual(envelopes.limits(cam, True, 2000), ([3, 35], [6, 75]))
        self.assertEqual(envelopes.limits(cam, False, 2000), ([6, 75], None))
        # Ord. 2026-05 lowered MAS-18 to four stories without one.
        self.assertEqual(envelopes.limits(self.rules["MAS-18"], True, 2000), ([4, 45], [12, 145]))

    def test_berkshire_lot_matches_hand_measurement(self):
        # 112 Berkshire is close to 48 by 152 feet. Less yards of 10, 5, 5 and 5 feet: 38 by 137.
        (district, base, more, stack), = self.lot("112 Berkshire St")
        self.assertEqual((district, base, more), ("C-1", [4, 45], [6, 74]))
        self.assertEqual([s[:2] for s in stack], [[45, 0], [74, 1]])
        self.assertAlmostEqual(area(stack[0][2]), 38 * 137, delta=60)

    def test_split_lot_keeps_each_districts_height(self):
        found = {part[0]: part[1] for part in self.lot("1815 Massachusetts Ave")}
        self.assertEqual(found, {"MAS-18": [4, 45], "MAS-6": [6, 75]})

    def test_volumes_stack_and_stay_inside_the_lot(self):
        for loc, (parts, _, _) in self.data["lots"].items():
            size, used = float(self.parcels[loc]["gis_area_sqft"]), 0
            for part in parts:
                stack = part[3] if len(part) > 1 else []
                tops = [s[0] for s in stack]
                self.assertEqual(tops, sorted(set(tops)), loc)
                self.assertEqual([s[1] for s in stack], sorted(s[1] for s in stack), loc)
                sizes = [area(s[2]) for s in stack if s[2]]
                self.assertTrue(all(b <= a * 1.002 + 2 for a, b in zip(sizes, sizes[1:])), loc)  # Outlines round to 0.1 ft.
                used += sizes[0] if sizes else 0
            self.assertLess(used, size * 1.002 + 12, loc)

    def test_viewer_holds_the_current_rules(self):
        self.assertEqual(envelopes.pack(self.data["lots"]), self.data)
        self.assertEqual(envelopes.embed(write=False), [])


if __name__ == "__main__":
    unittest.main()
