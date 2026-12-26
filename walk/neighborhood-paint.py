"""Recover short City paint strokes and identify paired pavement stripes in Walk.

This is a display supplement. It does not modify the street snapshot.
Run from the project root with the normal Python 3.13 requirements.
"""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import shapely as sh

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import streets

OUTPUT = HERE / "neighborhood-paint.json.gz"
TILE_FT = 256

# Aerial interpretations only. See neighborhood-paint.md for the exports.
# Local center, square image width in feet, then centerline endpoints in pixels
# from top left (680 x 680 north up) and estimated paint width in feet.
# Skip the Hampshire & Prospect plan area, which has its own colored bands.
GREEN = [
    # Inman Square, Cambridge and Hampshire
    (3109, -1623, 340, [
        (196, 230, 288, 252, 5.5), (188, 227, 288, 338, 5.2),
        (247, 140, 326, 255, 6.0), (373, 148, 377, 223, 6.7),
        (313, 371, 355, 330, 5.5), (312, 371, 359, 419, 5.0),
    ]),
    # Hampshire at Norfolk
    (3924, -2516, 340, [
        (150, 74, 182, 109, 4.3), (338, 280, 380, 326, 4.4),
        (303, 356, 346, 403, 4.4), (461, 414, 493, 451, 4.3),
    ]),
    # Hampshire at Columbia
    (4288, -2915, 340, [
        (259, 196, 296, 236, 4.3), (334, 278, 367, 314, 4.4),
        (309, 364, 351, 408, 4.4),
    ]),
    # Hampshire at Windsor and Portsmouth
    (4669, -3333, 340, [
        (135, 172, 157, 196, 4.2), (306, 361, 350, 409, 4.4),
        (592, 555, 641, 610, 4.2), (535, 608, 579, 658, 4.2),
    ]),
    # Hampshire at Bristol and Portland
    (4937, -3627, 340, [(297, 350, 323, 377, 4.4), (352, 301, 377, 328, 4.1)]),
    (5486, -4229, 340, [
        (46, 75, 76, 106, 4.3), (169, 212, 195, 240, 4.3),
        (323, 265, 378, 325, 4.5), (299, 353, 350, 409, 4.5),
    ]),
    # Brattle at Ash, Brookline at Allston, Broadway at Third
    (-3363, -756, 200, [(315, 294, 440, 362, 9.1)]),
    (1320, -7233, 200, [(327, 397, 365, 350, 4.2)]),
    (7508, -5541, 200, [(160, 364, 348, 493, 4.3)]),
]


# Pairs identified separately in the 2026 images. Each ID names the
# first City row of a consecutive two-row pair. Exclude Windsor row 89058,
# whose companion has no type and did not enter the base paint layer.
OBSERVED = {
    91664,  # Brattle west of Ash, displaced from the street axis by a bike lane
    88742, 88744, 88746, 88748, 88750, 88752,  # Norfolk
    89019, 89021, 89023, 89025, 89027, 89030, 89032,  # Columbia
    89050, 89052, 89054, 89056, 89060, 89062, 89064, 89066,  # Windsor
    89309, 89311, 89313,  # Bristol
    88928, 88930, 88932, 88934, 88936, 88938, 88940, 88942, 88944, 88946,  # Portland
}
OBSERVED_ROWS = OBSERVED | {oid + 1 for oid in OBSERVED}


def coords(flat):
    return [(x / 10, y / 10) for x, y in zip(flat[::2], flat[1::2])]


def road_mask(city):
    def polygons(layers):
        for layer in layers:
            for outer, *holes in city[layer]:
                p = sh.Polygon(coords(outer), [coords(r) for r in holes])
                yield p if p.is_valid else sh.make_valid(p)

    road = sh.union_all(list(polygons(["roads"])))
    # Exclude lower-level markings on the flat Reid and Harvard Bridge studies
    # and the separate Alewife Brook drawing. River St's cutBlock clips all
    # ground batches when that plan is on.
    bridge = next(sh.LineString(coords(p)) for name, p, *_ in city["paths"] if name == "Harvard Bridge")
    reid = sh.LineString([(-37.5, -8343), (329, -8614.4), (708.3, -8842.8)])
    other = [bridge.buffer(50), reid.buffer(32), sh.box(-6830, 8120, -6260, 8590)]
    road = road.difference(sh.union_all([*other, *polygons(["walks", "islands", "footpaths"])]))
    sh.prepare(road)
    return road


def green_bands(road):
    for x, y, side, strokes in GREEN:
        for u, v, a, b, width in strokes:
            center = sh.LineString([(x + (i-340)*side/680, y + (340-j)*side/680)
                                    for i, j in ((u, v), (a, b))])
            band = center.buffer(width / 2, cap_style="flat").intersection(road)
            for p in streets.polys(sh.set_precision(band, .1)):
                if p.area > 1:
                    yield [[round(10*v) for q in r.coords[:-1] for v in q]
                           for r in (p.exterior, *p.interiors)]


def marking_index(line, lookup):
    # Reproduce the street builder's open lane outline exactly. Select only
    # a unique, unchanged base ring, never the nearest paint or a new ribbon.
    shape = line.simplify(.22).buffer(streets.PAINT_WIDTH["PM-LANEMARKER"] / 2,
                                      cap_style="flat", join_style="mitre")
    p = sh.set_precision(shape, streets.GRID)
    if p.geom_type == "Polygon" and not p.interiors:
        return lookup.get(tuple(streets.rings(p)[0]))


def paired_lanes(city, lanes, road):
    lookup = {}
    for i, (outer, *holes) in enumerate(city["markings"]):
        if not holes:
            key = tuple(outer)
            lookup[key] = None if key in lookup else i

    paths = sh.STRtree([sh.LineString(coords(p)) for _, p, *_ in city["paths"]])
    candidates = []
    observed = {}
    for oid, source in lanes:
        if oid in OBSERVED_ROWS:
            index = marking_index(source, lookup)
            if index is None:
                raise ValueError(f"Could not match observed pavement row {oid}")
            observed[oid] = index
            continue
        line = sh.LineString([(a-streets.ORIGIN[0], b-streets.ORIGIN[1]) for a, b in source.coords])
        sample = line.segmentize(8)
        if not road.covers(line) or paths.query_nearest(sh.points(sample.coords), return_distance=True)[1].max() > 6:
            continue
        index = marking_index(source, lookup)
        if index is not None:
            candidates.append((oid, line, index))

    tree = sh.STRtree([s for _, s, _ in candidates])
    pairs = [[(oid, observed[oid]), (oid + 1, observed[oid + 1])] for oid in sorted(OBSERVED)]
    for i, (oid, line, index) in enumerate(candidates):
        for j in sorted(tree.query(line, predicate="dwithin", distance=1.6)):
            if i >= j:
                continue
            other, mate, partner = candidates[j]
            if min(line.length, mate.length) < .92 * max(line.length, mate.length):
                continue
            # Both edges must follow each other throughout. Sample the
            # interiors to tolerate small differences in stripe endpoints.
            f = np.linspace(.05, .95, max(7, int(line.length/8)+1))
            left = sh.distance(sh.line_interpolate_point(line, f, normalized=True), mate)
            right = sh.distance(sh.line_interpolate_point(mate, f, normalized=True), line)
            d = np.concatenate([left, right])
            if .52 <= d.min() and d.max() <= 1.6 and np.median(d) <= 1.4:
                pairs.append([(oid, index), (other, partner)])
    used = Counter(k for pair in pairs for _, k in pair)
    for pair in pairs:
        if all(used[k] == 1 for _, k in pair):
            yield [[oid, k, *city["markings"][k][0][:2]] for oid, k in pair]


def extract():
    source = streets.source(HERE.parent / "sources", "TRAFFIC_PavementMarkings", False)
    raw = gzip.decompress((HERE / "streets.json.gz").read_bytes())
    manifest = json.loads((HERE / "street-sources.json").read_bytes())
    if hashlib.sha256(raw).hexdigest() != manifest["json_sha256"]:
        raise ValueError("Check the street snapshot before matching paint")
    city = json.loads(raw)
    road = road_mask(city)
    avenue = json.loads((HERE / "avenue-paint.json").read_bytes())
    supplied = {tuple(coords(q)) for key in ("bikes", "letters") for _, q in avenue[key]}
    # The pilot already paints its own centerline over the street polygons.
    pilot = {83423, 83424, 83564, 83577}
    lanes = []
    tiles = defaultdict(lambda: [[], []])
    for record, shape in streets.read(source, ["TYPE"], Counter()):
        kind = record.TYPE
        if kind not in {"PM-BIKE", "PM-TEXT", "PM-LANEMARKER"}:
            continue
        oid = record.oid + 1
        for points in streets.lines(shape):
            line = sh.LineString(points)
            if kind == "PM-LANEMARKER":
                if oid in OBSERVED_ROWS or (oid not in pilot and line.length >= 15 and not line.is_ring):
                    lanes.append((oid, line))
                continue
            if line.length < .1 or (kind == "PM-BIKE" and line.length >= 8):
                continue
            q = streets.flatline(points, .055)
            points_ft = tuple(coords(q))
            if len(q) < 4 or points_ft in supplied or points_ft[::-1] in supplied:
                continue
            if not road.covers(sh.LineString(points_ft)):
                continue
            tile = q[0] // (10*TILE_FT), q[1] // (10*TILE_FT)
            tiles[tile][int(kind == "PM-TEXT")].append([oid, q])
            supplied.add(points_ft)
    return dict(tile=TILE_FT, tiles=[[x, y, *rows] for (x, y), rows in sorted(tiles.items())],
                pairs=list(paired_lanes(city, lanes, road)), green=list(green_bands(road)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = extract()
    if args.check:
        if json.loads(gzip.decompress(OUTPUT.read_bytes())) != data:
            raise SystemExit("Regenerate walk/neighborhood-paint.json.gz")
    else:
        OUTPUT.write_bytes(gzip.compress(streets.compact(data), compresslevel=9, mtime=0))
    print("Bike strokes", sum(len(t[2]) for t in data["tiles"]),
          "letter strokes", sum(len(t[3]) for t in data["tiles"]),
          "centerline pairs", len(data["pairs"]), "green patches", len(data["green"]))
