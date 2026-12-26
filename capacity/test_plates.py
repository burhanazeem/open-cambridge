"""Synthetic plates, in feet, with explicit packed viewer outlines."""
import unittest

import shapely as shp
from shapely.affinity import rotate, translate

if __package__:
    from .plates import ORIGIN, plates
else:
    from plates import ORIGIN, plates


def pack(*polygons):
    """Coordinates local to the snapshot origin, as in the viewer."""
    def ring(boundary):
        return [round(v*10) for pt in list(boundary.coords)[:-1] for v in pt]
    return [[ring(r) for r in (p.exterior, *p.interiors)] for p in polygons]


def state_plane(g):
    return translate(g, *ORIGIN)


def plan(lot, stack, *, floors=4, height=45, required=0, fronts=None,
         primary=(), active=False, corridor=False, **kwargs):
    streets = fronts if fronts is not None else {"Main": shp.LineString([(0, 0), (lot.bounds[2], 0)])}
    return plates(state_plane(lot), stack, floors, height, required,
                  {name: state_plane(line) for name, line in streets.items()},
                  set(primary), active, corridor, **kwargs)


class PlateTests(unittest.TestCase):
    def test_c1_garden_and_conditional_height(self):
        # 15% × 48 × 152 = 1,094.4 ft², a court 22.8 ft deep across the lot.
        # Of the 22.8 ft the last 5 are already outside the yard envelope.
        lot, shape = shp.box(0, 0, 48, 152), shp.box(5, 10, 43, 147)
        stack = [[45, 0, pack(shape)], [74, 1, 0]]
        for n, h in [(4, 45), (6, 74)]:
            p = plan(lot, stack, floors=n, height=h, required=30, outline=True)
            self.assertEqual(len(p["floors"]), n)
            for v in p["floors"]:
                self.assertAlmostEqual(v, 38 * (152-10-22.8))
            self.assertAlmostEqual(p["court"], 1094.4)
            self.assertAlmostEqual(p["open"], 2766.4)
            self.assertEqual(p["active"], 0)
            self.assertTrue(state_plane(shape).covers(p["outline"]))
            self.assertAlmostEqual(p["outline"].area, p["floors"][0])
            self.assertAlmostEqual(p["outline"].bounds[3], ORIGIN[1]+129.2)

    def test_private_minimum_dimensions_and_override(self):
        lot = shp.box(0, 0, 30, 60)
        stack = [[45, 0, pack(shp.box(5, 10, 25, 55))]]
        p = plan(lot, stack, required=30)
        self.assertEqual(p["court"], 30*15)
        self.assertEqual(p["floors"], [20*35]*4)
        other = plan(lot, stack, required=30, private_pct=0)
        self.assertEqual(other["court"], 0)
        self.assertEqual(other["floors"], [20*45]*4)
        skinny = shp.box(0, 0, 14, 120)
        self.assertIsNone(plan(skinny, [[45, 0, pack(skinny)]], required=30))

    def test_reversed_front_and_rotated_lot(self):
        # The garden remains opposite the frontage even with reversed endpoints.
        def turn(g):
            return rotate(g, 90, origin=(0, 0))
        lot = turn(shp.box(0, 0, 50, 100))
        lines = {"Main": turn(shp.LineString([(50, 0), (0, 0)]))}
        shape = turn(shp.box(5, 10, 45, 95))
        p = plan(lot, [[45, 0, pack(shape)]], fronts=lines, required=30, outline=True)
        self.assertEqual(p["floors"], [40*75]*4)
        self.assertEqual(p["outline"].bounds, state_plane(turn(shp.box(5, 10, 45, 85))).bounds)

    def test_skew_garden_uses_real_lot_not_bounding_box(self):
        lot = shp.Polygon([(0, 0), (50, 0), (42, 100), (8, 100)])
        shape = shp.box(12, 10, 38, 95)
        p = plan(lot, [[45, 0, pack(shape)]], required=30, outline=True)
        self.assertGreaterEqual(p["court"], lot.area*.15 - 1e-6)
        self.assertLessEqual(p["outline"].bounds[3], ORIGIN[1] + 100 - p["court"]/34 + 1e-6)
        self.assertGreaterEqual(p["open"], lot.area*.30 - 1e-6)

    def test_hole_and_disjoint_components(self):
        main = shp.box(0, 0, 100, 100).difference(shp.box(40, 40, 60, 60))
        outbuilding = shp.box(120, 0, 140, 20)
        lot = shp.MultiPolygon([main, outbuilding])
        p = plan(lot, [[80, 0, pack(main, outbuilding)]], outline=True)
        self.assertEqual(p["floors"], [9600]*4)
        self.assertEqual(p["open"], 400)
        self.assertEqual(len(p["outline"].interiors), 1)

    def test_trim_only_unmet_open_space(self):
        lot = shp.box(0, 0, 100, 100)
        for coverage, expected in [(90, 8500), (75, 7500)]:
            shape = shp.box(0, 0, 100, coverage)
            p = plan(lot, [[45, 0, pack(shape)]], required=15)
            self.assertAlmostEqual(p["floors"][0], expected, delta=.001)
            self.assertAlmostEqual(p["open"], 10000-expected, delta=.001)
            self.assertNotIn("outline", p)

    def test_story_crossing_tier_and_upper_overhang(self):
        lot = shp.box(0, 0, 100, 100)
        stack = [[20, 0, pack(shp.box(10, 0, 100, 100))],
                 [32, 1, pack(shp.box(0, 0, 80, 100))], [45, 1, 0]]
        p = plan(lot, stack)
        self.assertEqual(p["floors"], [9000, 7000, 7000, 7000])
        self.assertEqual(p["tops"], [11.25, 22.5, 33.75, 45])
        self.assertIsNone(plan(lot, stack, height=46))

    def test_primary_ground_height_and_boundary(self):
        lot = shp.box(0, 0, 60, 100)
        stack = [[24, 0, pack(lot)], [35, 0, pack(shp.box(0, 10, 60, 100))]]
        for active in [True, False]:
            p = plan(lot, stack, floors=3, height=35, corridor=True, primary=["Main"], active=active)
            self.assertEqual(p["tops"], [15, 25, 35])
            self.assertEqual(p["floors"], [6000, 5400, 5400])
            self.assertAlmostEqual(p["active"], 1800 if active else 0)
        other = plan(lot, stack, floors=3, height=35, corridor=True)
        self.assertEqual(other["floors"], [6000, 6000, 5400])

    def test_active_use_band_union_and_setbacks(self):
        lot = shp.box(0, 0, 100, 100)
        fronts = {"A": shp.LineString([(0, 0), (100, 0)]),
                  "B": shp.LineString([(0, 0), (0, 100)])}
        shape = shp.box(4, 4, 100, 100)
        p = plan(lot, [[75, 0, pack(shape)]], floors=6, height=75, corridor=True, active=True,
                 fronts=fronts, primary=fronts)
        self.assertAlmostEqual(p["active"], .6 * (96*96 - 50*50))
        self.assertEqual(p["floors"][0], 96*96)
        self.assertIsNone(plan(lot, [[75, 0, pack(shape)]], active=True, corridor=True))
        self.assertIsNone(plan(lot, [[75, 0, pack(shp.box(4, 60, 100, 100))]],
                               active=True, corridor=True, primary=["Main"]))

    def test_public_space_in_total_and_upper_story_cap(self):
        lot = shp.box(0, 0, 200, 150)
        stack = [[145, 0, pack(lot)]]
        p = plan(lot, stack, floors=10, height=120, corridor=True, primary=["Main"],
                 active=True, required=15, outline=True)
        self.assertAlmostEqual(p["public"], 3000, delta=.001)
        self.assertAlmostEqual(p["open"], 4500, delta=.001)
        self.assertAlmostEqual(p["outline"].bounds[1], ORIGIN[1]+15, delta=.001)
        self.assertAlmostEqual(p["active"], .60*35*200, delta=.001)
        for area, top in zip(p["floors"], p["tops"]):
            self.assertAlmostEqual(area, 15000 if top > 100 else 25500, delta=.001)
        base = plan(lot, stack, floors=8, height=100, corridor=True, primary=["Main"])
        self.assertEqual(base["public"], 0)
        self.assertEqual(base["floors"][-1], 30000)

    def test_public_space_tolerates_quantization_of_the_front_line(self):
        lot = shp.box(0, 0, 50, 100)
        for drift, success in [(.04, True), (.25, False)]:
            face = shp.LineString([(0, -drift), (50, -drift)])
            p = plan(lot, [[145, 0, pack(lot)]], floors=12, height=145, corridor=True,
                     primary=["Main"], fronts={"Main": face}, required=15)
            self.assertEqual(p is not None, success)
            if p:
                self.assertAlmostEqual(p["public"], 500, delta=.001)

    def test_street_recess_only_above_200(self):
        for size, reduction in [(200, 0), (201, 225), (410, 450)]:
            lot = shp.box(0, 0, size, 120)
            p = plan(lot, [[75, 0, pack(lot)]], corridor=True)
            self.assertEqual(p["recess"], reduction)
            self.assertEqual(p["floors"], [lot.area-reduction]*4)

    def test_no_layout_and_invalid_inputs(self):
        lot = shp.box(0, 0, 100, 100)
        for stack in [[], [[45, 0, 0]], [[45, 0, pack(shp.box(0, 0, 4, 100))]],
                      [[45, 0, pack(shp.box(101, 0, 190, 100))]]]:
            self.assertIsNone(plan(lot, stack))
        for args in [{"height": 0}, {"floors": 0}, {"required": -1}, {"private_pct": 15}]:
            with self.assertRaises(ValueError):
                plan(lot, [[45, 0, pack(lot)]], **args)


if __name__ == "__main__":
    unittest.main()
