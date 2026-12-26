"""Recover City surface types for the existing Walk triangles, with separate tree wells."""
import argparse
from collections import Counter, defaultdict
import gzip
import json
import math
from pathlib import Path
import sys

import shapely as sh

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import streets

# Keep the spelling in the archive. Blank, bridge and OPWALK retain the generic finish.
MATERIAL = {"SW-CONCRETE": 1, "SW-BRICK": 2, "SW-BITMINOUS": 3}


def direction(poly):
    # Principal long edge direction modulo 180 degrees. Put the long side of
    # each brick across the walk. A fourth-angle mean alone can swap axes.
    a, b = 0., 0.
    for ring in streets.polys(poly):
        coords = list(ring.exterior.coords)
        for (x, y, *_), (u, v, *_) in zip(coords, coords[1:]):
            dx, dy = u-x, v-y
            a += dx*dx - dy*dy
            b += 2*dx*dy
    angle = math.atan2(b, a) / 2
    u, v = math.cos(angle), math.sin(angle)
    xy = sh.get_coordinates(poly)
    along = xy[:, 0]*u + xy[:, 1]*v
    across = xy[:, 1]*u - xy[:, 0]*v
    area = (along.max()-along.min()) * (across.max()-across.min())
    return round(angle * 100000) if poly.area > .55 * area else None


def road_lids(data):
    # The corridor studies already draw the lids in paving-covers.json.
    # Use the same clearance, conservatively omitting split tile edges.
    def index(keys):
        def coords(ring):
            return list(zip(ring[::2], ring[1::2]))
        return sh.STRtree([sh.Polygon(coords(g[0]), [coords(r) for r in g[1:]])
                           for k in keys for g in data[k]])

    roads = index(["roads"])
    blocked = index(["walks", "islands", "footpaths", "parking", "drives"])
    occupied = defaultdict(list)
    for x, y, *_ in json.loads((HERE / "paving-covers.json").read_bytes()):
        occupied[x//28, y//28].append((x, y))
    lids = []
    rows = json.loads(gzip.decompress((HERE.parent / "grid/core.json.gz").read_bytes()))["rows"]
    for row in rows:
        if row[:2] != ["manhole", "wet_manholes"] or not row[4].startswith("In service."):
            continue
        x, y = row[8][0]
        pt = sh.Point(x, y)
        if not any(roads.geometries[i].boundary.distance(pt) >= 14
                   for i in roads.query(pt, predicate="within")):
            continue
        if blocked.query(pt, predicate="dwithin", distance=14).size:
            continue
        a, b = x//28, y//28
        if any((x-u)**2 + (y-v)**2 < 28**2 for i in range(a-1,a+2) for j in range(b-1,b+2)
               for u, v in occupied.get((i, j), ())):
            continue
        occupied[a, b].append((x, y))
        lids.append([x, y, row[2]])
    print(len(lids), "additional road covers")
    return lids


def extract():
    raw = streets.source(HERE.parent / "sources", "BASEMAP_Sidewalks", False)
    data = json.loads(gzip.decompress((HERE / "streets.json.gz").read_bytes()))
    stats, types = Counter(), Counter()
    walks, wells, labels = [], [], []
    for row, feature in streets.read(raw, ["TYPE"], stats):
        geom = sh.geometry.shape(feature.__geo_interface__)
        if row.TYPE == "TREE-WELL":
            # The well is a separate area, not a record of a tree or a grate.
            streets.add_surface(geom, .12, wells, stats)
            continue
        start = len(walks)
        streets.add_surface(geom, .35, walks, stats)
        # Use a shared axis across artificial tile cuts on straighter walks.
        # On corners and complex blocks let the renderer fit the local piece.
        angle = direction(geom) if geom.is_valid else None
        for part in walks[start:]:
            types[row.TYPE] += 1
            labels.append([row.oid+1, MATERIAL.get(row.TYPE, 0), angle])
    if walks != data["walks"]:
        raise ValueError("Sidewalk geometry or order changed. Check streets.py and the snapshot first.")
    print(len(walks), "matched walk pieces", types, len(wells), "tree well pieces")
    return dict(labels=labels, wells=wells, lids=road_lids(data))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = extract()
    path = HERE / "sidewalks.json.gz"
    if args.check:
        if json.loads(gzip.decompress(path.read_bytes())) != result:
            raise SystemExit("Run python3 walk/sidewalks.py to update the Walk finishes")
    else:
        path.write_bytes(gzip.compress(json.dumps(result, separators=(",", ":")).encode(), mtime=0))
