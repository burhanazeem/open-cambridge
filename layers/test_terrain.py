"""The shipped terrain grid, checked offline with the standard library. Run from the repo root."""
import copy
import json
import unittest

from layers import terrain

try:
    import numpy as np
except ImportError:
    np = None

DATA = json.loads(terrain.OUTPUT.read_text(encoding="utf-8"))
# Local east and north feet of places on named streets.
PLACES = {
    "Charles River": (3000, -9300),
    "Berkshire Street": (5855, -2447),
    "Garden Street at Observatory Hill": (-4138, 1669),
    "Harvard Street at Dana Hill": (657, -2607),
    "Avon Hill": (-3375, 3000),
}


class ShippedGrid(unittest.TestCase):
    def test_file_is_valid_and_small(self):
        terrain.validate(DATA)
        self.assertLess(terrain.OUTPUT.stat().st_size, 120 * 1024)
        self.assertNotIn(b"\r", terrain.OUTPUT.read_bytes())
        self.assertEqual(terrain.OUTPUT.read_text(encoding="utf-8"), terrain.encode(DATA))

    def test_provenance(self):
        source = DATA["source"]
        self.assertEqual(DATA["checked"], "2026-12-25")
        self.assertEqual(source["request"], terrain.request_url())
        self.assertTrue(source["request"].startswith("https://elevation.nationalmap.gov/"))
        self.assertIn(terrain.PROJECT, source["request"])
        self.assertRegex(source["sha256"], r"^[0-9a-f]{64}$")
        self.assertLess(*source["acquired"])

    def test_known_places(self):
        at = {name: terrain.elevation(DATA, *xy) for name, xy in PLACES.items()}
        self.assertEqual(at["Charles River"], 0)
        self.assertTrue(7 < at["Berkshire Street"] < 11, at)
        self.assertTrue(38 < at["Garden Street at Observatory Hill"] < 45, at)
        self.assertTrue(44 < at["Harvard Street at Dana Hill"] < 52, at)
        self.assertTrue(75 < at["Avon Hill"] < 82, at)

    def test_no_spikes_or_pits(self):
        # A bad pixel would stand far from the average of its four neighbours. The deepest real one is
        # the Dell in Mount Auburn Cemetery, a kettle hole about 28 ft below the slopes around it.
        rows, worst = DATA["values"], 0
        for j in range(1, len(rows) - 1):
            for i in range(1, len(rows[0]) - 1):
                around = rows[j - 1][i] + rows[j + 1][i] + rows[j][i - 1] + rows[j][i + 1]
                worst = max(worst, abs(rows[j][i] - around / 4) / 10)
        self.assertLess(worst, 30)

    def test_bilinear_between_points(self):
        g, rows = DATA["grid"], DATA["values"]
        for i, j in [(0, 0), (60, 70), (205, 155)]:
            x, y = g["west"] + i * g["step"], g["north"] - j * g["step"]
            corners = [rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1]]
            self.assertAlmostEqual(terrain.elevation(DATA, x, y), corners[0] / 10)
            middle = terrain.elevation(DATA, x + g["step"] / 2, y - g["step"] / 2)
            self.assertAlmostEqual(middle, sum(corners) / 40)
        self.assertEqual(terrain.elevation(DATA, -1e6, 1e6), rows[0][0] / 10)

    def test_drift_is_rejected(self):
        for change in (lambda d: d.update(vertical_datum="NGVD29"), lambda d: d.update(vertical_unit="metre"),
                       lambda d: d["values"].pop(), lambda d: d["values"][5].append(1),
                       lambda d: d["values"][5].__setitem__(5, 4.5), lambda d: d.update(max_ft=1),
                       lambda d: d["grid"].update(origin_east_north=[0, 0])):
            data = copy.deepcopy(DATA)
            change(data)
            with self.assertRaises(ValueError):
                terrain.validate(data)

    @unittest.skipUnless(np, "Rebuilding needs numpy")
    def test_open_pits_are_bridged_and_water_is_kept(self):
        land = np.full((20, 20), 9.0)
        land[10, 10] = -12
        filled, count = terrain.fill_pits(land)
        self.assertGreater(count, 0)
        self.assertEqual(filled.min(), 9)
        river = np.full((20, 20), 9.0)
        river[:, 5:15] = 0
        kept, count = terrain.fill_pits(river)
        self.assertEqual(count, 0)
        np.testing.assert_array_equal(kept, river)


if __name__ == "__main__":
    unittest.main()
