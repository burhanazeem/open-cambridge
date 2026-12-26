"""Build the race-only park set. See memorial-park.md for measurements and estimates."""
import argparse
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
from random import Random
from urllib.request import urlopen
from zipfile import ZipFile

import shapefile
import shapely as s

HERE = Path(__file__).resolve().parent
EXTRA = {
    'INFRA_StreetLightsNotCityOwned': '03898db335d4ef3c6d6f7d0da73176574cc0f5e5cc114ac230be11390b473a6d',
    'INFRA_ParkBenches': '0797e8b4b32907b150c51b9f73b65cb02f08cc1155ab7b35ca8a72ad82806754',
}


def features(name, raw):
    # Only geometry is used. Abort if an upstream revision changed the geometry.
    if raw:
        data = (raw / f'{name}.zip').read_bytes()
    else:
        with urlopen(f'https://gis.cambridgema.gov/download/shp/{name}.shp.zip', timeout=40) as r:
            data = r.read()
    shp = ZipFile(io.BytesIO(data)).read(f'{name}.shp')
    if hashlib.sha256(shp).hexdigest() != EXTRA[name]:
        raise ValueError(f'{name} revision changed')
    for feature in shapefile.Reader(shp=io.BytesIO(shp)).iterShapes():
        if feature.points:
            yield [(x-761000, y-2963000) for x, y in feature.points]


def coords(flat):
    return [(x / 10, y / 10) for x, y in zip(flat[::2], flat[1::2])]


def build(raw):
    random = Random(56104)
    city = json.loads(gzip.decompress((HERE / 'streets.json.gz').read_bytes()))
    route = s.LineString(json.loads((HERE / 'memorial-route.json').read_text()))
    drive = s.LineString([p[:2] for p in json.loads((HERE / 'memorial-ground.json').read_text())['drive']])
    trees, extra, lamps, benches = [], [], [], []

    def areas(*keys):
        return s.STRtree([s.Polygon(coords(rings[0]), list(map(coords, rings[1:])))
                          for k in keys for rings in city[k]])

    roads = areas('roads')
    paving = areas('walks', 'footpaths', 'parking', 'drives')
    sites = json.loads(gzip.decompress((HERE / 'sites.dat').read_bytes()))
    buildings = s.STRtree([s.Polygon(coords(r[0])) for b in sites['B'] for r in b[3]])
    water = s.STRtree([s.Polygon(coords(r[0])) for r in sites['water']])

    def near(tree, p, size):
        return bool(tree.query(p, predicate='dwithin', distance=size).size)

    def off_road(p, margin):
        if near(roads, p, margin) or near(water, p, 2) or near(buildings, p, margin):
            return False
        q = route.project(p)
        if 92 < q < 230 or (4280 < q < 4408 and route.distance(p) < 200):
            return False
        # Extra space at the two underpasses and at the western traffic island.
        if 3840 < q < 4830 or 8950 < q < 10440 or q > 20920:
            limit = 34
        else:
            limit = 14 if q < 6640 else 19
        return route.distance(p) > limit + margin and drive.distance(p) > 12.1 + margin

    def encode(p):
        return [round(p.x * 10), round(p.y * 10)]

    def tangent(q):
        p0, p1 = route.interpolate(max(0, q-7)), route.interpolate(q+7)
        return math.atan2(p1.y-p0.y, p1.x-p0.x)

    def clear_deck(p):
        # At the Reid viaduct the moving camera is level with tree crowns.
        q = route.project(p)
        return not (8980 < q < 10340 and drive.distance(p) < 43)

    for x, y, dbh in city['trees']:
        p = s.Point(x / 10, y / 10)
        if route.distance(p) < 215 and clear_deck(p) and off_road(p, max(1.4, dbh/15)):
            trees.append([x, y, dbh])

    # Several neighbouring records coincide at display scale. Retain the
    # first site in layer order rather than superimposing model trunks.
    def distinct(rows, spacing):
        used = []
        for x, y, value in rows:
            if all((x-a)**2+(y-b)**2 > spacing**2 for a,b,_ in used):
                used.append([x, y, value])
        return used

    trees = distinct(trees, 28)
    mapped = s.STRtree([s.Point(x/10, y/10) for x, y, _ in trees])
    for pt in features('INFRA_StreetLightsNotCityOwned', raw):
        p = s.Point(pt[0])
        if route.distance(p) < 110 and off_road(p, 0.5) and not near(mapped, p, 3.4):
            q = route.project(p)
            a = tangent(q)
            ctr = route.interpolate(q)
            side = math.sin(a)*(p.x-ctr.x)-math.cos(a)*(p.y-ctr.y)
            lamps.append([*encode(p), round((a + math.copysign(math.pi / 2, side)) * 1000)])

    for pts in features('INFRA_ParkBenches', raw):
        if len(pts) < 2:
            continue
        line = s.LineString(pts)
        p = line.centroid
        if 3 < line.length < 12 and route.distance(p) < 150 and off_road(p, 4):
            a = math.atan2(pts[-1][1]-pts[0][1], pts[-1][0]-pts[0][0])
            q = route.project(p)
            if math.cos(a-tangent(q)) < 0:
                a += math.pi
            benches.append([*encode(p), round(a*1000)])

    lamps = distinct(lamps, 28)
    fixtures = s.STRtree([s.Point(x/10, y/10) for x, y, _ in lamps+benches])
    planted = []
    # The City inventory has few DCR and campus trees in some reaches.
    # Illustrate gaps only on unpaved ground, apart from mapped sites.
    for start, end, step, side, lo, hi, size in (
        (1280, 3800, 64, 1, 24, 66, (12, 25)),    # MIT, leave Killian Court open
        (4950, 8950, 63, 1, 25, 75, (15, 31)),
        (6450, 9000, 50, -1, 25, 67, (11, 25)),
        (6980, 8950, 70, -1, 90, 190, (13, 32)),
        (10430, 17100, 70, -1, 28, 85, (11, 27)),
        (10800, 15800, 87, 1, 29, 78, (12, 24)),
        (17100, 18700, 40, -1, 25, 50, (26, 42)),  # London plane allée
        (17100, 18700, 40, 1, 26, 43, (28, 43)),
        (18750, 20950, 55, 1, 25, 67, (17, 37)),
        (18750, 20950, 53, -1, 26, 64, (21, 39)),
        (18820, 20920, 69, -1, 68, 157, (13, 28)),
    ):
        for i in range(start, end, step):
            if 3080 < i < 3470:
                continue
            q = i + random.uniform(-0.15, 0.15)*step
            center = route.interpolate(q)
            a = tangent(q)
            for _ in range(5):
                offset = side * random.uniform(lo, hi)
                p = s.Point(center.x+offset*math.sin(a), center.y-offset*math.cos(a))
                if (off_road(p, 4) and not near(paving, p, 1.5) and not near(buildings, p, 14)
                        and not near(fixtures, p, 7) and not near(mapped, p, 27)
                        and all(old.distance(p) > 29 for old in planted[-130:])):
                    planted.append(p)
                    extra.append([*encode(p), random.randint(*size)])
                    break
    # Match the Killian Court rendering in memorial-landmarks.mjs. Estimated
    # canopy on the long sides only. Preserve the view along the central axis.
    for side in [-1, 1]:
        for j in range(7):
            x = 103*side + random.uniform(-4, 4)
            z = 188 + j*(580-188)/6 + random.uniform(-3, 3)
            factor = math.hypot(1, .456)
            p = s.Point(5420+(x+.456*z)/factor, -6613+(.456*x-z)/factor)
            if off_road(p, 5) and not near(buildings, p, 12) and not near(mapped, p, 25):
                extra.append([*encode(p), random.randint(20, 25)])
    # Apply this after generation to keep the seeded planting choices stable.
    path = json.loads((HERE / 'memorial-paths.json').read_text())['bikePath']
    bike = s.LineString([row[:2] for row in path])
    result = dict(trees=trees, illustrative=extra, lamps=lamps, benches=benches)
    for key, points in result.items():
        margin = 9 if key == 'benches' else 6.5
        result[key] = [row for row in points if bike.distance(s.Point(row[0]/10,row[1]/10)) > margin]
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--raw', type=Path, help='directory with INFRA_<name>.zip archives')
    source.add_argument('--fetch', action='store_true', help='read City GIS downloads directly')
    args = parser.parse_args()
    park = build(args.raw)
    print({key: len(value) for key, value in park.items()})
    (HERE/'memorial-park.json').write_text(json.dumps(park, separators=(',', ':'))+'\n')
