"""Check where parked cars go beside a bike lane, on a made-up street 48 feet wide."""
import unittest
from importlib.util import find_spec
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(1, str(Path(__file__).resolve().parents[1]))
import spots


@unittest.skipUnless(find_spec("shapely"), "needs shapely")
class Placement(unittest.TestCase):
    def street(self, symbols=(), bike=(), ends=(), name="Main St", metered=(), raised=(), parking=(), separated=None, gap=(0, 0)):
        """The curb is y = 0 and the far curb is y = 48. Lines run along x, and bay ends across it."""
        from shapely import LineString, Point, Polygon, STRtree
        c = spots.Curbs.__new__(spots.Curbs)
        c.pavement = Polygon([(-500, 0), (500, 0), (500, 48), (-500, 48)])
        c.metered = [Point(p) for p in metered]
        c.meter_tree = STRtree(c.metered)
        c.edges = [LineString([(-500, y), (500, y)]) for y in (0, 48)]
        c.edge_tree = STRtree(c.edges)
        c.raised = STRtree([LineString([(-400, y), (400, y)]) for y in raised])
        c.separated = STRtree([LineString([(-500, 24), (500, 24)])] if separated else [])
        c.road_level = [separated]
        c.streets, c.street_tree = ["Main St", "Side St"], STRtree([LineString([(-500, 24), (500, 24)]), LineString([(200, 24), (200, 0)])])
        c.symbols = [(p, name) for p in symbols]
        c.symbol_tree = STRtree([Point(p) for p in symbols])
        along = [(-400, gap[0]), (gap[1], 400)] if gap[1] > gap[0] else [(-400, 400)]
        c.lines = [(LineString([(a, y), (b, y)]), kind) for ys, kind in ((bike, "bike"), (parking, "parking")) for y in ys for a, b in along] + [(LineString([(x, a), (x, b)]), "parking") for x, a, b in ends]
        dashes = LineString([(80, 9), (84, 9)])
        c.ink = STRtree([dashes] + [Point(p).buffer(1) for p in symbols] + [line for line, kind in c.lines if kind == "bike"])
        c.line_tree = STRtree([line for line, _ in c.lines])
        return c

    def place(self, street):
        found = street.place(0, 4, 0, 1, "Main St")
        return found and (round(found[0][0], 1), round(found[0][1], 1), found[1])

    def test_no_bike_lane(self):
        self.assertIsNone(self.place(self.street()))

    def test_lane_outside_the_parked_cars(self):
        self.assertIsNone(self.place(self.street([(30, 10)], [7.5, 13])))
        self.assertIsNone(self.place(self.street([(120, 3)], [7.5, 13])))  # a symbol past the corner

    def test_keeps_within_a_lane_line(self):
        self.assertEqual(self.place(self.street([(30, 10)], [7, 12.5])), (0, 3.4, "curb"))

    def test_meters_show_an_unpainted_lane(self):
        self.assertEqual(self.place(self.street(metered=[(40, 12)])), (0, 12, "lane"))

    def test_fits(self):
        c = self.street([(30, 10)], [7.5, 13])
        self.assertTrue(c.fits(0, 4, 0, 1, "Main St"))
        self.assertFalse(c.fits(0, 6, 0, 1, "Main St"))  # over the lane line
        self.assertFalse(c.fits(0, 2, 0, 1, "Main St"))  # over the curb
        self.assertFalse(c.fits(30, 10, 0, 1, "Main St"))  # on a bike symbol
        self.assertFalse(c.fits(80, 9, 0, 1, "Main St"))  # on the dashes of a lane
        self.assertFalse(c.fits(200, 4, 0, 1, "Main St"))  # in the mouth of a side street

    def test_curbside_lane(self):
        self.assertEqual(self.place(self.street([(30, 3)], [6])), (0, 10, "lane"))
        self.assertEqual(self.place(self.street([(30, 3)], [6, 9])), (0, 13, "lane"))  # with a buffer

    def test_lane_edge_mapped_as_parking(self):
        lines = dict(parking=[5, 8, 15])
        self.assertEqual(self.place(self.street(separated="Main St", **lines)), (0, 11.5, "bay"))
        self.assertIsNone(self.place(self.street(**lines)))  # no separated lane on the City's list
        self.assertIsNone(self.place(self.street(separated="Main St", parking=[7])))  # bays at the curb
        # It also takes up room on the far side of the street.
        self.assertEqual(self.street(separated="Main St", parking=[40, 43]).room(0, 10, 0, 1, "Main St", False), 34)
        self.assertEqual(self.street(separated="Main St", parking=[33, 40, 43]).room(0, 10, 0, 1, "Main St", False), 26)

    def test_gap_in_the_paint(self):
        gap = dict(bike=[6], gap=(-60, 90))
        self.assertEqual(self.place(self.street(separated="Main St", **gap)), (0, 10, "lane"))
        self.assertEqual(self.place(self.street(separated="Main St", bike=[6, 42], gap=(-60, 90))), (0, 10, "lane"))
        self.assertIsNone(self.place(self.street(**gap)))
        self.assertIsNone(self.place(self.street(separated="Side St", **gap)))
        self.assertIsNone(self.place(self.street(separated="Main St", bike=[6], gap=(-60, 400))))  # the lane ends
        self.assertIsNone(self.place(self.street(separated="Main St", bike=[8, 13], gap=(-60, 90))))  # outside the parked cars

    def test_raised_curb(self):
        self.assertEqual(self.place(self.street(raised=[9])), (0, 13, "lane"))
        self.assertFalse(self.street(raised=[9]).fits(0, 8, 0, 1, "Main St"))
        self.assertEqual(self.street(raised=[9]).fitted(0, 11.5, 0, 1, "Main St"), (0, 12.5))

    def test_painted_bay(self):
        bays = [(x, 8, 16) for x in (-14, 6, 26)]
        self.assertEqual(self.place(self.street([(30, 3)], [6, 8], bays)), (-4, 12, "bay"))
        across = [(x, 32, 40) for x in (-10, 10)]  # bays on the far side do not count
        self.assertEqual(self.place(self.street([(30, 3)], [6], across)), (0, 10, "lane"))
        self.assertIsNone(self.place(self.street([(30, 3)], [12], [(x, 0, 8) for x in (-10, 10)])))

    def test_symbol_on_a_cross_street(self):
        self.assertIsNone(self.place(self.street([(30, 3)], name="Side St")))

    def test_room_for_traffic(self):
        self.assertEqual(self.street().room(0, 10, 0, 1, "Main St", False), 34)
        self.assertEqual(self.street().room(0, 10, 0, 1, "Main St", True), 26)


@unittest.skipUnless(find_spec("shapely") and find_spec("numpy"), "needs shapely and numpy")
class JoinedFace(unittest.TestCase):
    def test_distribute_once_along_two_segments(self):
        from types import SimpleNamespace
        from parking.build import BlockFaces
        from traffic.lanes import face_spaces

        # B is digitized backwards. C is a separate, closer centerline with
        # the same street name. It is not part of the A-L parking face.
        segments = [
            ({"ID": "A", "Street": "Main St"}, [(1000, 2000), (1100, 2000)]),
            ({"ID": "B", "Street": "Main St"}, [(1200, 2000), (1100, 2000)]),
            ({"ID": "C", "Street": "Main St"}, [(1000, 2020), (1200, 2020)]),
        ]
        streets = SimpleNamespace(segments=segments, lengths=[100, 100, 200], nodes={1: [(0, 1), (1, 1)]})
        feature = {
            "properties": {"face_id": "A-L", "central": 4},
            "geometry": {"type": "MultiLineString", "coordinates": [[[0, 15], [60, 15]], [[60, 15], [200, 15]]]},
        }
        faces = face_spaces([feature], BlockFaces(streets), lambda x, y: (x, y), (1000, 2000))
        self.assertEqual(set(faces), {"A", "B"})
        self.assertEqual([p.x for p in faces["A"]["A-L"]], [25, 75])
        self.assertEqual([p.x for p in faces["B"]["A-L"]], [125, 175])


if __name__ == "__main__":
    unittest.main()
