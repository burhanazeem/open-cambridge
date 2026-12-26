"""Paving outlines for the illustrated Harvard Square, cut from the City's own ground layers.

    python3 walk/harvard_square.py            # rewrite harvard-square.json
    python3 walk/harvard_square.py --check    # confirm it still matches the layers

The municipal files are only read. The snapshot files the plaza island and a strip beside the
Coop under open land, so the walk draws them as lawn. City drawings and photographs show brick:
https://www.cambridgema.gov/-/media/files/historicalcommission/pdf/chcmeetingfiles/case4093_plansc.pdf
(pages 27 and 57, dated April 9, 2019, checked December 25, 2026). Needs shapely."""
import argparse
import gzip
import json
from pathlib import Path

from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'harvard-square.json'
# Local feet. The first ring takes the open land that is really paved, the second the sidewalks
# visible in the 2019 aerial view, the third the raised crossing between the plaza and Brattle St.
LAND = [(-1994, -1720), (-2002, -1692), (-1972, -1580), (-1922, -1484), (-1910, -1492), (-1858, -1500),
        (-1800, -1690), (-1832, -1732), (-1900, -1712), (-1950, -1690)]
SIDEWALKS = [(-2215, -1880), (-2150, -1940), (-1880, -1880), (-1660, -1770), (-1700, -1480),
             (-1780, -1330), (-1930, -1330), (-2010, -1520), (-2260, -1640), (-2260, -1800)]
CROSSING = [(-1959, -1611), (-1924, -1634), (-1900, -1662), (-1972, -1676), (-1990, -1638)]


def polygon(rings):
    ring = lambda r: [(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)]
    return Polygon(ring(rings[0]), [ring(r) for r in rings[1:]]).buffer(0)


def rings(shape):
    parts = [p for p in getattr(shape, 'geoms', [shape]) if p.geom_type == 'Polygon' and p.area > 6]
    flat = lambda r: [round(v * 10) for point in list(r.coords)[:-1] for v in point]
    return sorted([flat(r) for r in (p.exterior, *p.interiors)] for p in parts)


def build():
    streets = json.loads(gzip.decompress((ROOT / 'streets.json.gz').read_bytes()))
    sites = json.loads(gzip.decompress((ROOT / 'sites.dat').read_bytes()))
    def layer(name, near):
        return unary_union([p for p in map(polygon, streets[name]) if p.intersects(near)])
    land, walks, crossing = map(Polygon, (LAND, SIDEWALKS, CROSSING))
    roads = layer('roads', walks.buffer(80))
    buildings = unary_union([polygon(p) for b in sites['B'] if b[2] == 'BLDG' for p in b[3]
                             if polygon(p).intersects(walks)])
    plaza = land.difference(roads.buffer(.02)).difference(buildings).difference(layer('walks', land))
    brick = unary_union([plaza, layer('walks', walks).intersection(walks)]).simplify(.05)
    return {
        'note': 'Cut from walk/streets.json.gz by walk/harvard_square.py. Tenths of a foot east and '
                'north of 761000, 2963000 (EPSG:2249). Brick is an appearance, not a survey.',
        'plaza': rings(plaza.simplify(.05)),
        'brick': rings(brick),
        'crossing': rings(crossing.intersection(roads).simplify(.05)),
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    text = json.dumps(build(), separators=(',', ':')) + '\n'
    if parser.parse_args().check:
        assert OUT.read_text() == text, 'Run python3 walk/harvard_square.py'
    else:
        OUT.write_text(text)
    print('Checked' if text == OUT.read_text() else 'Stale', OUT.name, len(text), 'bytes')
