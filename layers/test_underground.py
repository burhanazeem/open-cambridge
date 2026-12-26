"""Tests use invented records and no network connection. Run from the repo root."""
import json
from pathlib import Path
import struct
import tempfile
import unittest
from zipfile import ZipFile

from layers import underground
from layers.shapes import local

FOOT = 1200 / 3937


def shapefile(arcs):
    """A minimal polyline shapefile and dBASE table: arcs is [(line, grade, [(east_ft, north_ft), ...])]."""
    records = []
    for i, (_, _, pts) in enumerate(arcs, 1):
        xy = [((e + 761000) * FOOT, (n + 2963000) * FOOT) for e, n in pts]
        xs, ys = [p[0] for p in xy], [p[1] for p in xy]
        body = struct.pack("<i4d2i", 3, min(xs), min(ys), max(xs), max(ys), 1, len(xy)) + struct.pack("<i", 0)
        body += b"".join(struct.pack("<2d", *p) for p in xy)
        records.append(struct.pack(">2i", i, len(body) // 2) + body)
    shp = struct.pack(">7i", 9994, 0, 0, 0, 0, 0, (100 + sum(map(len, records))) // 2) + \
        struct.pack("<2i8d", 1000, 3, *([0.0] * 8)) + b"".join(records)
    fields = [(b"LINE", b"C", 8), (b"GRADE", b"N", 5)]
    size = 1 + sum(f[2] for f in fields)
    head = struct.pack("<4BIHH20x", 3, 126, 1, 1, len(arcs), 32 + 32 * len(fields) + 1, size)
    desc = b"".join(name.ljust(11, b"\0") + kind + b"\0" * 4 + bytes([width, 0]) + b"\0" * 14
                    for name, kind, width in fields)
    rows = b"".join(b" " + line.encode().ljust(8) + str(grade).rjust(5).encode() for line, grade, _ in arcs)
    return shp, head + desc + b"\r" + rows + b"\x1a"


class UndergroundTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        folder = Path(self.tmp.name)
        # A line due east: underground from 0 to 2000 ft, then on a bridge to 3000 ft.
        shp, dbf = shapefile([("RED", 7, [(0, 0), (2000, 0)]), ("RED", 4, [(2000, 0), (3000, 0)])])
        self.massgis = folder / "massgis.zip"
        with ZipFile(self.massgis, "w") as z:
            z.writestr("MBTA_ARC.shp", shp)
            z.writestr("MBTA_ARC.dbf", dbf)
        lon_lat = {}
        for name, east in (("p1", 500), ("p2", 1500), ("p3", 2750)):
            # Invert the projection numerically for a stop on the line.
            lon, lat = -71.1, 42.37
            for _ in range(40):
                e, n = local(lon, lat)
                lon += (east - e) / 270000
                lat += (0 - n) / 364000
            lon_lat[name] = (lon, lat)
        stops = "stop_id,stop_name,stop_lat,stop_lon,parent_station,location_type,level_id,platform_name\n"
        for name, (lon, lat) in lon_lat.items():
            stops += f"{name},Platform {name},{lat},{lon},place-{name},0,platform,Test\n"
            stops += f"street-{name},Street,{lat},{lon},place-{name},2,street,\n"
            stops += f"place-{name},Station {name},{lat},{lon},,1,,\n"
        tables = {
            "levels": "level_id,level_index,level_name,level_elevation\nplatform,-1,Platform,\nstreet,0,Street,\n",
            "stops": stops,
            "pathways": ("pathway_id,from_stop_id,to_stop_id,pathway_mode,is_bidirectional,stair_count\n"
                         "a,p1,street-p1,2,1,24\nb,p2,street-p2,2,1,48\nc,p2,street-p2,4,1,\n"
                         "d,p3,street-p3,2,1,-40\n"),
            "trips": "route_id,service_id,trip_id,direction_id,shape_id\nRed,wk,t1,0,s1\n",
            "stop_times": ("trip_id,arrival_time,departure_time,stop_id,stop_sequence\nt1,08:00:00,08:00:00,p1,1\n"
                           "t1,08:02:00,08:02:00,p2,2\nt1,08:04:00,08:04:00,p3,3\n"),
        }
        self.feed = folder / "feed.zip"
        with ZipFile(self.feed, "w") as z:
            for name, text in tables.items():
                z.writestr(name + ".txt", text)
        self.schedule = folder / "schedule.json"
        self.schedule.write_text(json.dumps({
            "feed": {"url": "test", "feed_version": "test"},
            "routes": [{"id": "Red"}],
            "shapes": [{"id": "s1", "route": "Red", "direction": 0, "line": [[x, 0] for x in range(0, 3001, 250)]}]}))

    def tearDown(self):
        self.tmp.cleanup()

    def test_shapefile_reader(self):
        arcs = underground.read_arcs(self.massgis)
        self.assertEqual([(line, grade) for line, grade, _ in arcs], [("RED", 7), ("RED", 4)])
        self.assertAlmostEqual(arcs[0][2][0][1][0], 2000, delta=0.01)

    def test_depth_from_steps_with_portal(self):
        data = underground.build(self.feed, self.massgis, self.schedule)
        shape = data["shapes"][0]
        grades = shape["grade"]
        self.assertEqual(grades[0], 7)
        self.assertEqual(grades[-1], 4)
        depth = dict(zip(range(0, 3001, 250), shape["depth_ft"]))
        at = lambda steps: steps * underground.RISER_IN / 12 + underground.PLATFORM_ABOVE_RAIL_FT["Red"]
        self.assertAlmostEqual(depth[500], at(24), delta=0.2)
        self.assertAlmostEqual(depth[1500], at(48), delta=0.2)
        self.assertAlmostEqual(depth[1000], (at(24) + at(48)) / 2, delta=0.2)
        # Toward the portal the depth falls to zero; on the bridge it is zero.
        self.assertLess(depth[1750], at(48))
        self.assertEqual(depth[2500], 0.0)
        # On the bridge the rails rise from the portal to the elevated platform's estimated height.
        height = dict(zip(range(0, 3001, 250), shape["height_ft"]))
        up = 40 * underground.RISER_IN / 12 - underground.PLATFORM_ABOVE_RAIL_FT["Red"]
        self.assertEqual(height[1000], 0.0)
        self.assertAlmostEqual(height[2750], up, delta=0.2)
        self.assertTrue(0 < height[2250] < up)
        steps = {s["stop_id"]: s["steps_to_street"] for s in data["stations"]}
        self.assertEqual(steps, {"p1": 24, "p2": 48, "p3": -40})

    def test_escalators_carry_no_step_count(self):
        with ZipFile(self.feed) as z:
            steps, _ = underground.platform_steps(z)
        self.assertEqual(steps["p2"], 48)

    def test_unmatched_vertex_has_no_grade_or_vertical_estimate(self):
        schedule = json.loads(self.schedule.read_text())
        schedule["shapes"][0]["line"][4][1] = underground.MATCH_FT + 10
        self.schedule.write_text(json.dumps(schedule))
        shape = underground.build(self.feed, self.massgis, self.schedule)["shapes"][0]
        self.assertEqual(shape["grade"][3:6], [7, None, 7])
        self.assertIsNone(shape["depth_ft"][4])
        self.assertIsNone(shape["height_ft"][4])
        self.assertGreater(shape["depth_ft"][3], 0)
        self.assertEqual(shape["height_ft"][3], 0)


if __name__ == "__main__":
    unittest.main()
