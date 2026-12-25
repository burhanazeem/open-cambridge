"""Tests use invented records and no network connection. Run from the repo root."""
from datetime import date
import json
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from layers import history, shapes as schedule

# A City centerline vertex on Massachusetts Avenue, as the City service returns it in
# WGS84 and as data/central-transit.json stores it in local feet.
MASS_AVE = [((-71.1025674134706, 42.3647190761437), (2573.8, -4816.9)),
            ((-71.1031802304837, 42.3650882951662), (2407.5, -4683.1))]

ROUTES = ["Red", "Green-D", "Green-E", "CR-Fitchburg", "CR-Lowell"]


def feed(folder, extra_dates=""):
    path = Path(folder) / "feed.zip"
    tables = {
        "feed_info": "feed_id,feed_version,feed_start_date,feed_end_date\nmbta-ma-us,Test A,20270104,20270131\n",
        "routes": "route_id,route_long_name,route_color,route_type\n" +
                  "".join(f"{r},{r} line,DA291C,1\n" for r in ROUTES),
        "calendar": ("service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\n"
                     "wk,1,1,1,1,1,0,0,20270104,20270131\n"),
        "calendar_dates": "service_id,date,exception_type\n" + extra_dates,
        "trips": ("route_id,service_id,trip_id,trip_headsign,direction_id,shape_id\n"
                  "Red,wk,t1,East,0,s1\nRed,wk,late,East,0,s1\nGreen-E,wk,g1,East,0,s1\n"
                  "Green-D,wk,g2,East,0,s1\nCR-Fitchburg,wk,f1,East,0,s1\nCR-Lowell,wk,l1,East,0,s1\n"),
        "shapes": "shape_id,shape_pt_lat,shape_pt_lon,shape_pt_sequence\n" +
                  "".join(f"s1,42.37,{-71.12 + i * 0.004:.3f},{i}\n" for i in range(11)),
        "stops": ("stop_id,stop_name,stop_lat,stop_lon,parent_station\n"
                  "a,West,42.37,-71.115,place-a\nb,Middle,42.37,-71.100,place-b\nc,East,42.37,-71.085,place-c\n"
                  "place-a,West,42.37,-71.115,\nplace-b,Middle,42.37,-71.100,\nplace-c,East,42.37,-71.085,\n"),
        "stop_times": ("trip_id,arrival_time,departure_time,stop_id,stop_sequence\n"
                       "t1,08:00:00,08:00:00,a,1\nt1,08:05:00,08:06:00,b,2\nt1,08:10:00,08:10:00,c,3\n"
                       "late,24:50:00,24:50:00,a,1\nlate,24:55:00,24:55:00,b,2\nlate,25:00:00,25:00:00,c,3\n"
                       "g1,09:00:00,09:00:00,a,1\ng1,09:10:00,09:10:00,c,2\n"
                       "g2,09:00:00,09:00:00,a,1\ng2,09:10:00,09:10:00,c,2\n"
                       "f1,10:00:00,10:00:00,a,1\nf1,10:10:00,10:10:00,c,2\n"
                       "l1,11:00:00,11:00:00,a,1\nl1,11:10:00,11:10:00,c,2\n"),
    }
    with ZipFile(path, "w") as z:
        for name, text in tables.items():
            z.writestr(name + ".txt", text)
    return path


def boundary(folder):
    path = Path(folder) / "boundary.geojson"
    ring = [[-71.11, 42.36], [-71.09, 42.36], [-71.09, 42.38], [-71.11, 42.38], [-71.11, 42.36]]
    path.write_text(json.dumps({"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": {}, "geometry": {"type": "Polygon", "coordinates": [ring]}}]}))
    return path


class ProjectionTests(unittest.TestCase):
    def test_matches_city_coordinates(self):
        for (lon, lat), (east, north) in MASS_AVE:
            e, n = schedule.local(lon, lat)
            self.assertAlmostEqual(e, east, delta=0.1)
            self.assertAlmostEqual(n, north, delta=0.1)



class ScheduleTests(unittest.TestCase):
    def test_one_service_date_clipped_to_the_city(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = schedule.build(feed(tmp), boundary(tmp), date(2027, 1, 6), checked="2027-01-01")
        self.assertEqual(data["service_date"], "2027-01-06")
        self.assertNotIn("trips", data)
        self.assertEqual([s["name"] for s in data["stations"]], ["Middle"])
        shape = data["shapes"][0]
        self.assertIn(shape["route"], ROUTES)   # every invented route shares this one shape
        self.assertEqual(shape["direction"], 0)
        # The clipped line spans the city, padded by one vertex at each end.
        east = [p[0] for p in shape["line"]]
        self.assertLess(min(east), schedule.local(-71.11, 42.37)[0])
        self.assertGreater(max(east), schedule.local(-71.09, 42.37)[0])

    def test_calendar_exception_removes_service(self):
        with tempfile.TemporaryDirectory() as tmp:
            with ZipFile(feed(tmp, "wk,20270106,2\n")) as z:
                self.assertEqual(schedule.services_on(z, date(2027, 1, 6)), set())
                self.assertEqual(schedule.services_on(z, date(2027, 1, 7)), {"wk"})

    def test_date_outside_feed(self):
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            schedule.build(feed(tmp), boundary(tmp), date(2027, 3, 1))


class HistoryTests(unittest.TestCase):
    def records(self, folder, extra):
        path = Path(folder) / "records.json"
        path.write_text(json.dumps({
            "schema_version": 1, "checked": "2027-01-01", "scope": "test", "compiled_from": "test",
            "meaning": "test", "not_yet_covered": [],
            "records": [{"id": "line", "kind": "line", "name": "Test line", "route": "Red",
                         "from": "place-a", "to": "place-b", "periods": [[1912, None]], "sources": [], "limits": ""},
                        {"id": "mid", "kind": "station", "names": [[1912, "Middle"]], "stop": "place-b",
                         "route": "Red", "periods": [[1912, None]], "sources": [], "limits": ""}] + extra}))
        return path

    def test_line_cut_between_stations_and_clipped(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = history.build(feed(tmp), boundary(tmp), self.records(tmp, []))
        line = next(r for r in data["records"] if r["id"] == "line")
        east = [p[0] for run in line["lines"] for p in run]
        b = schedule.local(-71.100, 42.37)[0]
        self.assertLessEqual(max(east), b + 0.5)
        station = next(r for r in data["records"] if r["id"] == "mid")
        self.assertAlmostEqual(station["point"][0], b, delta=0.1)

    def test_estimated_point_outside_the_city_is_refused(self):
        far = {"id": "far", "kind": "station", "names": [[1900, "Far"]], "point_lonlat": [-71.2, 42.37],
               "estimated": True, "periods": [[1900, 1950]], "sources": [], "limits": ""}
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            history.build(feed(tmp), boundary(tmp), self.records(tmp, [far]))

    def test_readable_page_matches_records(self):
        page = Path(__file__).with_name("RAIL-HISTORY.md")
        self.assertEqual(page.read_text(), history.markdown(),
                         "Run python3 -m layers.history --markdown layers/RAIL-HISTORY.md")

    def test_release_records_have_sources_and_limits(self):
        data = json.loads(history.RECORDS.read_text())
        for r in data["records"]:
            with self.subTest(r["id"]):
                self.assertTrue(r["sources"] and r["limits"])
                for start, end in r["periods"]:
                    self.assertTrue(end is None or end > start)


if __name__ == "__main__":
    unittest.main()
