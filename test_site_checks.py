"""Offline regressions for parcel identities, map flags and Planning Board areas."""
import gzip
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

import site_checks as sites


class ParcelChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(gzip.decompress(sites.OUTPUT.read_bytes()))

    def test_planning_areas_keep_case_types_and_distinct_statuses(self):
        rows = self.data["sites"]
        self.assertEqual(rows["F_761320_2961616"]["cases"],
                         [["PB-193", "Built", "Planning Board Special Permit"]])
        self.assertEqual({status for case, status, _ in rows["F_766397_2959232"]["cases"] if case == "PB-009"},
                         {"Under construction", "Permitting"})
        self.assertEqual(rows["F_748721_2968928"]["cases"][0][2], "Affordable Housing Overlay Design Review")
        self.assertEqual(rows["F_758876_2965398"]["cases"][0][2], "Planning Board Advisory Consultation")
        for loc, site in rows.items():
            cases = site.get("cases", [])
            self.assertEqual(len(cases), len(set(map(tuple, cases))), loc)

    def test_join_checks_both_globalid_and_map_lot(self):
        ids = sites.parcel_index()
        gid = next(k for k, (loc, ml) in ids.items() if loc in self.data["levels"])
        loc, ml = ids[gid]
        ids[gid] = (loc, ml + "-other")
        with self.assertRaisesRegex(ValueError, "flood identity"):
            sites.flood_levels(ids)
        del ids[gid]
        with self.assertRaisesRegex(ValueError, "Unknown flood parcel"):
            sites.flood_levels(ids)

    def test_offline_check_detects_changed_map_flags(self):
        rows = dict(self.data["sites"])
        rows["F_748721_2968928"] = dict(rows["F_748721_2968928"], wetland=False)
        with self.assertRaisesRegex(ValueError, "Parcel overlaps"):
            sites.check(dict(self.data, sites=rows))

    def test_cache_must_match_the_city_revision(self):
        self.assertEqual(sites.LAYERS.keys(), sites.LAYER_SHA256.keys())
        with TemporaryDirectory() as directory:
            cache = Path(directory)
            for key, path in sites.LAYERS.items():
                (cache / Path(path + ".geojson").name).write_text('{"features":[]}')
                with self.assertRaisesRegex(ValueError, "pinned City file"):
                    sites.load_layer(key, cache)
