"""Extract road-only access points for the illustrated street materials.

Uses the shipped Cambridge grid, street polygons and corridor alignments.
Run from the repository root with Python 3.13 and Shapely 2.
"""
import argparse
import gzip
import json
from pathlib import Path

import shapely as sh

here = Path(__file__).resolve().parent


def read(path):
    with (gzip.open if path.suffix == ".gz" else open)(path) as f:
        return json.load(f)


def points(a):
    return list(zip(a[::2], a[1::2]))


def polygon(p):
    q = sh.Polygon(points(p[0]), [points(a) for a in p[1:]])
    return q if q.is_valid else sh.make_valid(q)


def extract():
    # Retain integer grid units (tenths of a local US survey foot).
    streets = read(here / "streets.json.gz")
    rows = read(here.parent / "grid" / "core.json.gz")["rows"]
    avenues = [sh.LineString(points(a)) for name, a, *_ in streets["paths"]
               if name in ("Massachusetts Ave", "Harvard Bridge")]
    circuit = read(here / "circuit-route.json")["points"]
    memorial = read(here / "memorial-route.json")
    corridors = [sh.LineString([(x*10, y*10) for x, y in route]) for route in (circuit, memorial)]
    # Limit the cache to the road and intersections along the two courses and avenue.
    strip = sh.union_all(avenues + corridors).buffer(570)
    sh.prepare(strip)
    paved = sh.union_all([p for g in streets["roads"] if strip.intersects(p := polygon(g))])
    blocked = sh.union_all([p for layer in ["islands", "walks", "footpaths"]
                            for g in streets[layer] if strip.intersects(p := polygon(g))])
    room = paved.difference(blocked).buffer(-14)
    sh.prepare(room)
    # The standalone road layer clips the source polygons at grade changes.
    # Keep the fourth flag off if the cover would be suspended over a gap.
    drive = read(here / "memorial-ground.json")
    drive_room = sh.union_all([polygon(g) for g in drive["roads"]]).buffer(-14)
    sh.prepare(drive_room)
    result = []
    for row in rows:
        # This drawing represents only in-service DPW manholes, never
        # lampholes, valves, retired assets or inferred locations.
        if row[1] != "wet_manholes" or row[0] != "manhole" or not row[4].startswith("In service."):
            continue
        x, y = row[8][0]
        if not sh.contains_xy(strip, x, y) or not sh.contains_xy(room, x, y):
            continue
        if any((x-u)**2 + (y-v)**2 < 28**2 for u, v, *_ in result):
            continue
        bank = sh.contains_xy(drive_room, x, y) and sh.dwithin(corridors[1], sh.Point(x, y), 570)
        result.append([x, y, row[2], int(bank)])
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--check", action="store_true")
    out = here / "paving-covers.json"
    covers = extract()
    if p.parse_args().check:
        if covers != read(out):
            raise SystemExit("Regenerate walk/paving-covers.json with walk/paving-covers.py")
    else:
        out.write_text(json.dumps(covers, separators=(",", ":")) + "\n")
    print(len(covers), "road covers,", sum(c[-1] for c in covers), "near the standalone drive")
