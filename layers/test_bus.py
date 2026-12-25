"""Tests use invented records and no network connection. Run from the repo root."""
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from layers import bus
from layers.shapes import local
from layers.test_shapes import boundary


def feed(folder):
    path = Path(folder) / "feed.zip"
    tables = {
        "feed_info": "feed_id,feed_version,feed_start_date,feed_end_date\nmbta-ma-us,Test B,20270104,20270131\n",
        "routes": ("route_id,route_short_name,route_long_name,route_desc,route_color,route_type\n"
                   "1,1,Harvard - Nubian,Frequent Bus,FFC72C,3\n"
                   "Shuttle-Test,,Red Line Shuttle,Rail Replacement Bus,FFC72C,3\n"
                   "Red,,Red Line,Rapid Transit,DA291C,1\n"
                   "99,99,Far Away,Local Bus,FFC72C,3\n"),
        "directions": ("route_id,direction_id,direction,direction_destination\n"
                       "1,0,Outbound,Harvard\n1,1,Inbound,Nubian\n"),
        "route_patterns": ("route_pattern_id,route_id,direction_id,route_pattern_name,route_pattern_time_desc,"
                           "route_pattern_typicality,route_pattern_sort_order,representative_trip_id\n"
                           "1-0,1,0,Nubian - Harvard,,1,10,t1\n"
                           "1-0-x,1,0,Nubian - Harvard via Side St,Early mornings only,3,11,t2\n"
                           "1-1-detour,1,1,Harvard - Nubian (detour),,4,12,t3\n"
                           "S-0,Shuttle-Test,0,Shuttle,,1,20,s1\n"
                           "99-0,99,0,Far Away,,1,30,f1\n"),
        "calendar": ("service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\n"
                     "wk,1,1,1,1,1,0,0,20270104,20270131\nsat,0,0,0,0,0,1,0,20270104,20270131\n"),
        "trips": ("route_id,service_id,trip_id,shape_id,route_pattern_id\n"
                  "1,wk,t1,sh1,1-0\n1,sat,t1b,sh1,1-0\n1,wk,t2,sh1,1-0-x\n1,wk,t3,sh1,1-1-detour\n"
                  "Shuttle-Test,wk,s1,sh1,S-0\n99,wk,f1,sh2,99-0\n"),
        "shapes": ("shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\n" +
                   "".join(f"sh1,42.37,{-71.12 + i * 0.004:.3f},{i}\n" for i in range(11)) +
                   "".join(f"sh2,42.50,{-71.12 + i * 0.004:.3f},{i}\n" for i in range(3))),
        "stops": ("stop_id,stop_name,stop_lat,stop_lon,municipality\n"
                  "a,West,42.37,-71.115,Boston\nb,Middle,42.37,-71.100,Cambridge\nc,East,42.37,-71.095,Cambridge\n"
                  "z,Far,42.50,-71.115,Arlington\n"),
        "stop_times": ("trip_id,arrival_time,departure_time,stop_id,stop_sequence\n"
                       "t1,08:00:00,08:00:00,a,1\nt1,08:05:00,08:05:00,b,2\nt1,08:10:00,08:10:00,c,3\n"
                       "t2,08:00:00,08:00:00,a,1\nt2,08:10:00,08:10:00,c,2\n"
                       "t3,08:00:00,08:00:00,c,1\nt3,08:10:00,08:10:00,a,2\n"
                       "s1,08:00:00,08:00:00,b,1\nf1,08:00:00,08:00:00,z,1\n"),
    }
    with ZipFile(path, "w") as z:
        for name, text in tables.items():
            z.writestr(name + ".txt", text)
    return path


class BusTests(unittest.TestCase):
    def build(self):
        with tempfile.TemporaryDirectory() as tmp:
            return bus.build(feed(tmp), boundary(tmp), checked="2027-01-01")

    def test_routes_variants_and_exclusions(self):
        data = self.build()
        self.assertEqual([r["id"] for r in data["routes"]], ["1"])   # no shuttle, rail or far-away route
        (route,) = data["routes"]
        self.assertEqual([p["id"] for p in route["patterns"]], ["1-0", "1-0-x"])   # detour left out
        usual, rare = route["patterns"]
        self.assertEqual((usual["typicality"], usual["toward"], usual["direction"]), ("typical", "Harvard", 0))
        self.assertEqual(usual["days"], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
        self.assertEqual((rare["typicality"], rare["when"], rare["days"]), ("atypical", "Early mornings only",
                                                                            ["Mon", "Tue", "Wed", "Thu", "Fri"]))
        self.assertNotIn("trips", data)

    def test_stops_inside_the_city_in_order(self):
        data = self.build()
        usual = data["routes"][0]["patterns"][0]
        self.assertEqual(usual["stops"], ["b", "c"])   # West is outside the test boundary
        self.assertEqual({s["id"]: s["routes"] for s in data["stops"]}, {"b": ["1"], "c": ["1"]})
        east = [p[0] for p in usual["line"]]
        self.assertLess(min(east), local(-71.11, 42.37)[0])
        self.assertGreater(max(east), local(-71.09, 42.37)[0])

    def test_rejects_other_feeds(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = feed(tmp)
            other = Path(tmp) / "other.zip"
            with ZipFile(path) as src, ZipFile(other, "w") as dst:
                for item in src.namelist():
                    text = src.read(item)
                    if item == "feed_info.txt":
                        text = text.replace(b"mbta-ma-us", b"someone-else")
                    dst.writestr(item, text)
            with self.assertRaises(ValueError):
                bus.build(other, boundary(tmp))

    def test_published_record_matches_its_shape(self):
        data = json.loads(Path("data/bus-routes.json").read_text())
        self.assertEqual(data["layer"], "bus-routes")
        stops = {s["id"] for s in data["stops"]}
        for r in data["routes"]:
            self.assertFalse(r["id"].startswith("Shuttle"))
            for p in r["patterns"]:
                self.assertIn(p["typicality"], ("typical", "deviation", "atypical"))
                self.assertTrue(set(p["stops"]) <= stops)
                self.assertGreaterEqual(len(p["line"]), 2)


if __name__ == "__main__":
    unittest.main()
