"""Tests use invented records and no network connection. Run from the repo root."""
from pathlib import Path
import tempfile
import unittest
from zipfile import ZipFile

from layers import check, mbta


class CatalogTests(unittest.TestCase):
    def test_current_release(self):
        check.validate(check.load())

    def test_base_cannot_depend_on_rendering_or_transit(self):
        for dep in ("counts", "atmosphere", "mbta-stations", "terrain", "missing"):
            with self.subTest(dep=dep), self.assertRaises(ValueError):
                c = check.load()
                c["layers"]["lots"]["depends"] = [dep]
                check.validate(c)

    def test_observations_cannot_come_from_apps_or_scenarios(self):
        for dep in ("walk", "scenario", "building-review"):
            with self.subTest(dep=dep), self.assertRaises(ValueError):
                c = check.load()
                c["layers"]["counts"]["depends"] = [dep]
                check.validate(c)

    def test_generated_scenes_and_apps_are_not_source_layers(self):
        for key in ("scene-export", "building-review", "walk"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                c = check.load()
                c["layers"][key]["kind"] = "observation"
                check.validate(c)

    def test_cycle_and_broken_references(self):
        for field, value in [("depends", ["footprints"]), ("files", ["../outside"]),
                             ("sources", ["unknown"]), ("files", [])]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                c = check.load()
                c["layers"]["footprints"][field] = value
                check.validate(c)

    def test_axis_and_unit_drift(self):
        for field, value in [("unit", "m"), ("scene_axes", ["east", "up", "north"])]:
            with self.assertRaises(ValueError):
                c = check.load()
                c["city_grid"][field] = value
                check.validate(c)


class TransitTests(unittest.TestCase):
    stops = (
        "stop_id,stop_lon,stop_lat,municipality,parent_station,location_type,vehicle_type,level_id\n"
        "station,-71,42,Cambridge,,1,,\n"
        "bus,-71,42,,station,0,3,upper\n"
        "rail,-71,42,,station,0,1,platform\n"
        "landing,,,,station,3,,mid\n"
        "curb,-71,42,Cambridge,,0,3,\n"
        "outside,-71,42,Boston,,0,3,\n"
    )

    def sample(self, paths="p,bus,landing,2,0\nq,curb,outside,1,1\n", stops=None):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "test.zip"
            with ZipFile(path, "w") as z:
                z.writestr("feed_info.txt", "feed_id,feed_start_date,feed_end_date\nmbta-ma-us,20260101,20260301\n")
                z.writestr("stops.txt", stops or self.stops)
                z.writestr("levels.txt", "level_id,level_index\nupper,-1\nplatform,-1\nmid,-0.5\n")
                if paths is not None:
                    z.writestr("pathways.txt", "pathway_id,from_stop_id,to_stop_id,pathway_mode,is_bidirectional\n" + paths)
            return mbta.read_feed(path)

    def test_same_level_and_coordinates_never_make_a_transfer(self):
        graph = self.sample()
        nodes = graph["nodes"]
        self.assertNotEqual(nodes["rail"]["level_id"], nodes["bus"]["level_id"])
        self.assertEqual(nodes["landing"]["level_index"], -0.5)
        self.assertIsNone(nodes["landing"]["lon"])
        self.assertIsNone(nodes["bus"]["elevation"])
        self.assertEqual(len(graph["pathways"]), 1)
        self.assertFalse(graph["pathways"][0]["bidirectional"])
        self.assertEqual(graph["external_pathways"][0]["to"], "outside")
        self.assertNotIn("outside", nodes)
        self.assertEqual(graph["feed"]["start"], "2026-01-01")
        self.assertEqual(mbta.summary(graph)["boarding_records_by_vehicle_type"], {"1": 1, "3": 2})

    def test_absent_pathways_differ_from_empty(self):
        self.assertIsNone(self.sample(paths=None)["pathways"])
        self.assertEqual(self.sample(paths="")["pathways"], [])

    def test_ambiguous_and_invalid_records_fail(self):
        with self.assertRaises(ValueError):
            self.sample(paths="p,bus,missing,1,0\n")
        with self.assertRaises(ValueError):
            self.sample(stops=self.stops.replace("bus,-71", "bus,nan"))
        with self.assertRaises(ValueError):
            self.sample(stops=self.stops.replace("rail,-71", "bus,-71"))


if __name__ == "__main__":
    unittest.main()
