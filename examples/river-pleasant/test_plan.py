"""Offline integrity checks. Run with Python 3.13 from the example or repo root."""
import json
import re
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
BLOCK = json.loads((HERE / 'block.js').read_text().split('const BLOCK = ')[1].rstrip(';\n'))
CATALOG = json.loads((HERE / 'sources.json').read_text())


class BlockTest(unittest.TestCase):
    def test_catalog(self):
        layers = {r['layer']: r for r in CATALOG['layers']}
        self.assertEqual(len(layers), 40)
        for r in layers.values():
            self.assertRegex(r['zip_sha256'], r'^[a-f0-9]{64}$')
            self.assertTrue(r['shapefile_zip_url'].startswith('https://'))
        self.assertEqual(BLOCK['refs'], CATALOG['references'])
        for page in [6, 18, 36, 41, 50, 65, 66, 67, 70, 78, 89, 145, 146, 150, 159, 177]:
            self.assertTrue(BLOCK['refs'][f'river_p{page}'].endswith(f'#page={page}'))

    def test_utility_links(self):
        links = set(CATALOG['references'].values())
        for record in json.loads((HERE / 'utilities.json').read_text()):
            self.assertIn(record['sourceUrl'], links)
            if 'relatedUrl' in record:
                self.assertIn(record['relatedUrl'], links)

    def test_geometry(self):
        self.assertEqual(BLOCK['sources'].keys(), BLOCK['features'].keys())
        for kind, features in BLOCK['features'].items():
            self.assertEqual(len(features), len({r[0] for r in features}), kind)
            layer, date, source = BLOCK['sources'][kind]
            self.assertTrue(date and source.startswith('https://'), layer)
            for row, _, data in features:
                self.assertGreaterEqual(row, 0)
                if isinstance(data[0], str):
                    coords = re.findall(r'(-?[\d.]+),(-?[\d.]+)', ' '.join(data))
                else:
                    coords = [data]
                self.assertTrue(coords)
                for x, y in coords:
                    self.assertTrue(0 <= float(x) <= 600 and -135 <= float(y) <= 135)

    def test_source_rows_and_record_links(self):
        for kind, n in {'paint':99, 'ramp':12, 'inlet':17, 'hydrant':5}.items():
            self.assertEqual(len(BLOCK['features'][kind]), n)
        for kind, rows in json.loads((HERE / 'surface-points.json').read_text()).items():
            self.assertEqual(BLOCK['features'][kind], rows)
        buildings = {str(r + 1): key for r, key, _ in BLOCK['features']['building']}
        self.assertEqual(buildings['16598'], '621-14')
        self.assertEqual(buildings['4653'], '623-25')
        self.assertEqual(buildings.keys(), BLOCK['inspect'].keys())
        self.assertIn('lot=F_762196_2958045&', BLOCK['inspect']['16598'])
        for row, link in BLOCK['inspect'].items():
            self.assertIn(f'&row={row}&', link)


if __name__ == '__main__':
    unittest.main()
