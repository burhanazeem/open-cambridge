"""Fit illustrative warning panels to the existing Cambridge street snapshot.

Coordinates and distances here use tenths of a survey foot. No ramp locations
are inferred from crossings. See TACTILE.md for sources and omissions.
"""
import argparse
import gzip
import json
import math
from pathlib import Path

import shapely as sh

HERE = Path(__file__).resolve().parent


def points(ring):
    return list(zip(ring[::2], ring[1::2]))


def surfaces(streets, *keys):
    parts = []
    for key in keys:
        for outer, *holes in streets[key]:
            p = sh.Polygon(points(outer), [points(h) for h in holes])
            parts.append(p if p.is_valid else sh.make_valid(p))
    return sh.STRtree(parts)


def fit(point, walks, roads, drives, curbs, obstacles, level):
    near = curbs.query_nearest(point, max_distance=75)
    if not len(near):
        return
    # At a common endpoint use source order to break a tie.
    line = curbs.geometries[min(near)]
    if line.length < 18:
        return
    # Use a four-foot chord to damp sub-foot kinks along a rounded curb.
    s = line.project(point)
    edge = line.interpolate(s)
    a = line.interpolate(max(0, s - 20))
    b = line.interpolate(min(line.length, s + 20))
    if a.distance(b) < 18:
        return
    # The anchor may be on either side of the curb, and the line direction
    # is arbitrary. Require pavement beyond the edge and sidewalk behind it.
    angle = math.atan2(b.y - a.y, b.x - a.x)
    for direction in (angle, angle + math.pi):
        bearing = round(direction * 1000)
        u, v = math.cos(bearing / 1000), math.sin(bearing / 1000)
        if not len(roads.query(sh.Point(edge.x + 12*v, edge.y - 12*u), predicate="within")):
            continue
        for setback in (15, 19, 23):
            x, y = round(edge.x - setback*v), round(edge.y + setback*u)
            distance = point.distance(sh.Point(x, y))
            if distance > 60:
                continue
            # Check the actual rendered rectangle, after position and bearing
            # quantization, including holes, other curb returns and tile seams.
            def patch(width, front, back):
                return sh.Polygon([(x + dx*u - dy*v, y + dx*v + dy*u) for dx, dy in
                                   ((-width, front), (width, front), (width, back), (-width, back))])

            plate = patch(20, -10, 10)
            if (len(roads.query(plate, predicate="intersects")) or
                    len(drives.query(plate, predicate="intersects")) or
                    len(curbs.query(plate, predicate="dwithin", distance=3)) or
                    len(obstacles.query(plate, predicate="dwithin", distance=10))):
                continue
            # The Harvard brick overlay and pedestrians sit at a fixed
            # height. Reserve the entire flare in viewer/ramp-grades.mjs.
            if len(level.query(patch(54, -33, 36), predicate="dwithin", distance=5)):
                continue
            paving = walks.geometries[walks.query(plate)]
            if sh.union_all(paving).contains(plate):
                return distance, plate, [x, y, bearing]


def extract():
    with gzip.open(HERE / "streets.json.gz") as f:
        streets = json.load(f)
    with gzip.open(HERE.parent / "grid" / "core.json.gz") as f:
        rows = json.load(f)["rows"]
    walks = surfaces(streets, "walks")
    roads = surfaces(streets, "roads")
    drives = surfaces(streets, "drives", "parking")
    curbs = sh.STRtree([sh.LineString(points(line)) for line in streets["curbs"]])
    posts = [sh.Point(x, y) for key in ("trees", "lights") for x, y, *_ in streets[key]]
    posts.extend(sh.Point(r[8][0]) for r in rows if r[0] in ("hydrant", "pole") and len(r[8][0]) == 2)
    avenue = json.loads((HERE / "avenue-life.json").read_text())
    fixtures = json.loads((HERE / "furniture.json").read_text()) + avenue["fixtures"]
    for kind, x, y, detail, *_ in fixtures:
        if kind == "signal":
            posts.append(sh.Point(detail[1:3]))  # Estimated support, not the overhead head.
        elif kind in ("rack", "grate", "bin"):
            posts.append(sh.Point(x, y).buffer(5))
        elif kind == "bench":
            posts.append(sh.Point(x, y).buffer(30))
    obstacles = sh.STRtree(posts)
    harvard = json.loads((HERE / "harvard-square.json").read_text())
    level = sh.STRtree([*surfaces(harvard, "brick").geometries,
                        *(sh.Point(x*10, y*10) for x, y, *_ in avenue["people"])])
    candidates = []
    for row in rows:
        if row[0] != "ramp" or row[1] != "DPW_PedestrianRamps":
            continue
        item = fit(sh.Point(row[8][0]), walks, roads, drives, curbs, obstacles, level)
        if item:
            distance, plate, pose = item
            candidates.append((distance, row[2], plate, pose))
    # Prefer the closer fit where two points would put metal on metal.
    candidates.sort()
    plates = sh.STRtree([plate for _, _, plate, _ in candidates])
    kept, result = set(), []
    for i, (_, row, plate, pose) in enumerate(candidates):
        if kept.isdisjoint(plates.query(plate, predicate="dwithin", distance=2)):
            result.append([row, *pose])
            kept.add(i)
    return sorted(result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    cache = HERE / "tactile.json"
    result = extract()
    if parser.parse_args().check:
        if result != json.loads(cache.read_text()):
            raise SystemExit("Run python3 walk/tactile.py to refresh the panel layout")
    else:
        cache.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(len(result), "illustrative warning panels")
