"""Offline checks for the illustrated approach signs. Run from project root."""
import csv
import json
import math
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from walk import approach_signs as signs
import shapely as geo


class ScheduleTests(unittest.TestCase):
    def test_only_unremoved_dated_vehicle_stops(self):
        def parse(text):
            return list(signs.schedule_row("Street A   Street B   " + text))

        self.assertEqual(parse("NW & SE    Stop  1/1/1970  1970-001B"),
                         [("street a", "street b", "NW"), ("street a", "street b", "SE")])
        for row in ("N  Stop  1/1/1970   2/2/1975", "N  Stop  1/1/1970  1970-001B  2/2/1975  1975-003",
                    "N  Stop for bikes   1/1/1970", "N  Yield   1/1/1970",
                    "N Signal   Stop  1/1/1970", "N  Stop", "Unknown  Stop  1/1/1970"):
            self.assertFalse(parse(row), row)

    def test_stop_line_in_the_correct_lane(self):
        # East-facing sign, looking at traffic heading west. Its lane is north of the axis.
        def matches(a, b):
            return signs.matching_bar(geo.LineString([a, b]), geo.Point(0, 0), 1, 0, True, 1400)
        self.assertTrue(matches((300, 0), (300, 135)))
        self.assertFalse(matches((300, -135), (300, 0)))   # outbound
        self.assertFalse(matches((-300, 0), (-300, 135)))  # opposite arm
        self.assertFalse(matches((300, 25), (500, 25)))   # parallel stripe
        self.assertFalse(matches((300, 45), (300, 60)))    # paint fragment


class PlacementTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.city = signs.Street()
        cls.graph = signs.approaches()
        with signs.INDEX.open() as f:
            cls.index = list(csv.DictReader(f))
        cls.data = json.loads(signs.OUTPUT.read_text())["signs"]

    def test_real_examples_and_exclusions(self):
        self.assertIn(["stop", 60166, -20855, -1.9674, 78521, 2, 11], self.data)
        self.assertIn(["stop", 12936, -72253, 2.48569, 79393, 1, 10], self.data)
        # Amory's removed row precedes the replacement on the same page.
        self.assertEqual([s[-2:] for s in self.data if s[4] == 78886], [[1, 20]])
        self.assertFalse({79407, 79207, 79414}.intersection(s[4] for s in self.data))
        # Allston through Brookline is now one-way. Schedule B listed both directions.
        arms = self.graph["allston st", "brookline st"]
        self.assertEqual([(r[2], r[4]) for r in arms], [(478, False)])

    def test_signal_and_ambiguous_paint_suppress_post(self):
        _, _, _, line, two_way = self.graph["berkshire st", "cambridge st"][0]
        def pose():
            return self.city.pose(line, two_way, "N")
        self.assertIsNotNone(pose())
        with patch.object(self.city, "signals", geo.STRtree([geo.Point(line.coords[0])])):
            self.assertIsNone(pose())
        bar = self.city.bars.geometries[self.city.bar_rows.index(78521)]
        with patch.object(self.city, "bars", geo.STRtree([bar, bar])):
            self.assertIsNone(pose())
        self.assertIsNone(self.city.pose(line, two_way, "S"))

    def test_every_pose_and_reference(self):
        self.assertEqual(len(self.data), 297)
        self.assertEqual(len({s[4] for s in self.data}), len(self.data))
        self.assertEqual(len({tuple(s[1:3]) for s in self.data}), len(self.data))
        for link, sign in zip(self.index, self.data, strict=True):
            kind, x, y, angle, paint, page, row = sign
            with self.subTest(paint=paint):
                self.assertEqual(kind, "stop")
                self.assertEqual((paint, page, row), tuple(int(link[k]) for k in ("paint_row", "page", "row")))
                key = signs.normalize(link["street"]), signs.normalize(link["cross"])
                arm, = [a for a in self.graph[key] if a[2] == int(link["centerline_row"])]
                line, two_way = arm[3:]
                self.assertEqual(self.city.pose(line, two_way, link["heading"]), (x, y, angle, paint))
                node = geo.Point(line.coords[0])
                # The driver's right is to the left of the sign's outward normal.
                self.assertGreater((y - node.y) * math.cos(angle) - (x - node.x) * math.sin(angle), 0)
                p = geo.Point(x, y)
                self.assertTrue(len(self.city.walks.query(p, predicate="within")))
                self.assertFalse(signs.near(self.city.roads, p, 14))
                self.assertFalse(signs.near(self.city.drives, p, 10))
                self.assertFalse(signs.near(self.city.posts, p, 35))
                self.assertFalse(signs.near(self.city.ramps, p, 45))
                self.assertFalse(signs.near(self.city.signals, node, 1000))


if __name__ == "__main__":
    unittest.main()
