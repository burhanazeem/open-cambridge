"""Check the zoning rules table and the envelopes against lots worked out by hand."""
import gzip
import json
import unittest

import envelopes

try:
    import shapely as shp
except ImportError:
    shp = None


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
        for measured, reported in [(4999.99, 5000), (5000, 4999.99)]:
            area_used = envelopes.lot_area(measured, reported)
            self.assertEqual(envelopes.limits(c1, False, area_used), ([4, 45], None))
        self.assertEqual(envelopes.lot_area(5000, 0), 5000)
        # Ord. 2026-06: lots on Cambridge Street need an active ground floor above three stories.
        self.assertEqual(envelopes.limits(cam, True, 2000), ([3, 35], [6, 75]))
        self.assertEqual(envelopes.limits(cam, False, 2000), ([6, 75], None))
        # Ord. 2026-05 lowered MAS-18 to four stories without one.
        self.assertEqual(envelopes.limits(self.rules["MAS-18"], True, 2000), ([4, 45], [12, 145]))

    def test_active_and_inclusionary_conditions_are_independent(self):
        def levels(code, main=True):
            return envelopes.tiers(self.rules[code], main, 2500)
        self.assertEqual(levels("CAM-6"), [[3, 35, 0, 0, 0], [6, 75, 1, 0, 0]])
        for district, stories, feet in [("CAM-10", 10, 120), ("CAM-12", 12, 145)]:
            self.assertEqual(levels(district), [[3, 35, 0, 0, 0], [6, 75, 1, 0, 0], [stories, feet, 3, 15, 10]])
            self.assertEqual(levels(district, False), [[6, 75, 0, 0, 0], [stories, feet, 2, 15, 10]])
        self.assertEqual(levels("MAS-6"), [[6, 75, 0, 0, 0]])
        self.assertEqual(levels("MAS-12"), [[7, 85, 0, 0, 0], [8, 100, 2, 0, 0], [12, 145, 3, 15, 10]])
        for district in ("MAS-12A", "MAS-18"):
            self.assertEqual(levels(district), [[4, 45, 0, 0, 0], [7, 85, 1, 0, 0], [12, 145, 3, 15, 10]])
            self.assertEqual(levels(district, False), [[7, 85, 0, 0, 0], [12, 145, 2, 15, 10]])

    def test_2336_mass_ave_inclusionary_above_85_then_active_above_100(self):
        (part,) = self.lot("2336 Massachusetts Ave")
        self.assertEqual(part[:3], ["MAS-12", [7, 85], [12, 145]])
        self.assertEqual([slab[:2] for slab in part[3]], [[85, 0], [100, 1], [145, 1]])
        self.assertEqual(part[4], [[7, 85, 0, 0, 0], [8, 100, 2, 0, 0], [12, 145, 3, 15, 10]])
        self.assertEqual(part[5], "front")
        self.assertTrue(part[6] and all(len(line) >= 4 and not len(line) % 2 for line in part[6]))

    def test_berkshire_lot_matches_hand_measurement(self):
        # 112 Berkshire is close to 48 by 152 feet. Less yards of 10, 5, 5 and 5 feet: 38 by 137.
        (district, base, more, stack, levels, position, lines), = self.lot("112 Berkshire St")
        self.assertEqual((district, base, more), ("C-1", [4, 45], [6, 74]))
        self.assertEqual(levels, [[4, 45, 0, 30, 0], [6, 74, 2, 30, 0]])
        self.assertEqual((position, lines), ("", []))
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
                if stack:
                    _, base, more, _, levels, position, lines = part
                    self.assertEqual(base, levels[0][:2], loc)
                    self.assertEqual(more, levels[-1][:2] if len(levels)>1 else None, loc)
                    self.assertEqual(position == "front", bool(lines), loc)
                    self.assertTrue(all(top > base[1] if amber else top <= base[1] for top, amber, _ in stack), loc)
                    self.assertTrue(all(0 <= public <= space for _, _, _, space, public in levels), loc)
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


@unittest.skipUnless(shp is not None and hasattr(shp, "orient_polygons"), "Optional builder geometry tests")
class MeasurementTests(unittest.TestCase):
    def test_continuous_frontage_is_not_a_sum_or_a_roundup(self):
        run = shp.LineString([(0, 0), (19.99, 0)])
        second = shp.MultiLineString([[(0, 1), (14, 1)], [(16, 1), (30, 1)]])
        self.assertEqual(envelopes.street_length(shp, {"A":run,"B":second}), 19)
        self.assertEqual(envelopes.street_length(shp, {}), 0)
        lots = [shp.box(0, 0, 20, 80), shp.box(-50, 0, 0, 80), shp.box(20, 0, 80, 80)]
        road = shp.LineString([(-100,-20),(100,-20)])
        result = envelopes.frontage(shp,lots,["ASSESS"]*3,[road],["Main St"])
        self.assertEqual(envelopes.street_length(shp,result[0][0]),20)

    def test_perpendicular_85_ft_cut_and_upper_setbacks(self):
        rule = envelopes.load()["MAS-12"]
        lot = shp.box(0, 0, 40, 120)
        street = {"Massachusetts Ave":shp.LineString([(0,0),(40,0)])}
        sides = shp.LineString([(0,0),(0,120),(40,120),(40,0)])
        result = envelopes.slabs(shp, lot, rule, street, sides, [], None, None, lot.area)
        ground, middle, top = result[2]
        self.assertEqual(area(ground[2]), 40*(85-3) + 30*(115-85))
        self.assertEqual(middle[2],0)
        self.assertEqual(area(top[2]), 40*(85-13) + 30*(115-85))

    def test_non_abutter_in_primary_band_only_loses_the_near_part(self):
        rule = envelopes.load()["CAM-6"]
        lot = shp.box(0,20,40,100)
        nearby = shp.STRtree([shp.LineString([(-100,0),(100,0)])])
        result = envelopes.slabs(shp,lot,rule,{},lot.boundary,[],None,None,lot.area,nearby)
        self.assertEqual(result[4],"near")
        self.assertEqual(result[3],[[6,75,0,0,0]])
        self.assertEqual([slab[:2] for slab in result[2]], [[35,0],[75,0]])
        self.assertEqual(area(result[2][1][2]),30*45)

    def test_c2a_neighbor_direct_and_across_street(self):
        lot = shp.box(0,0,50,100)
        street = {"A":shp.LineString([(0,0),(50,0)])}
        other = {"A":[(shp.LineString([(0,-40),(50,-40)]),30)]}
        roads = {"A":shp.LineString([(-100,-20),(100,-20)])}
        edge = {15:shp.box(50,0,150,100)}
        self.assertEqual(envelopes.c2a_space(shp,lot,street,{}, {},roads),10)
        self.assertEqual(envelopes.c2a_space(shp,lot,street,edge,{},roads),15)
        self.assertEqual(envelopes.c2a_space(shp,lot,street,edge,other,roads),30)


if __name__ == "__main__":
    unittest.main()
