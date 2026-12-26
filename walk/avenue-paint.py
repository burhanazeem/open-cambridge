"""Recover small bicycle strokes, road lettering and pairs of centerlines.

Use the exact same archive checks as streets.py. The base atlas deliberately
omits small features. This supplement is for the illustrated walk only.
"""
from collections import Counter
import argparse
import gzip
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import streets
import shapely as geo


def extract(path):
    paths = json.load(gzip.open(HERE / "streets.json.gz"))["paths"]
    axis = geo.MultiLineString([[(x/10, y/10) for x, y in zip(p[::2], p[1::2])]
                                for name, p, *_ in paths if name == "Massachusetts Ave"])
    zone = axis.buffer(48)
    geo.prepare(zone)
    median = axis.buffer(8)
    geo.prepare(median)
    result = {"bikes": [], "letters": [], "pairs": []}
    lanes = []
    for record, shape in streets.read(path, ["TYPE"], Counter()):
        kind = record.TYPE
        if kind not in ("PM-BIKE", "PM-TEXT", "PM-LANEMARKER"):
            continue
        for points in streets.lines(shape):
            line = geo.LineString([(x-761000, y-2963000) for x, y in points])
            if line.bounds[0] < -6350 or not zone.contains(line):
                continue
            # Exclude the bridge deck, which has its own set of markings.
            if line.bounds[1] < -7550 or line.length < .1:
                continue
            if kind == "PM-LANEMARKER":
                if line.length > 13 and median.contains(line):
                    lanes.append((record.oid + 1, line))
                continue
            if kind == "PM-BIKE" and line.length >= 8:
                continue  # covered by the default viewer
            field = "bikes" if kind == "PM-BIKE" else "letters"
            coords = streets.flatline(points, .055)
            if len(coords) >= 4:
                result[field].append([record.oid + 1, coords])
    # Use the same polygons as the underlying layer for the warm overprint.
    # Restrict to continuous paired lines within 8 ft of the axis.
    for oid, line in lanes:
        for other, neighbor in lanes:
            if other == oid or line.distance(neighbor) > 1.3:
                continue
            if all(.58 < neighbor.distance(line.interpolate(t, normalized=True)) < 1.3
                   for t in (.1, .5, .9)):
                result["pairs"].append([oid, [round(i*10) for p in line.coords for i in p]])
                break
    return result


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, required=True, help="Directory for City shapefile archives")
    ap.add_argument("--fetch", action="store_true")
    ap.add_argument("--out", type=Path, default=HERE / "avenue-paint.json")
    args = ap.parse_args()
    source = streets.source(args.raw, "TRAFFIC_PavementMarkings", args.fetch)
    paint = extract(source)
    print({name: len(records) for name, records in paint.items()})
    args.out.write_text(json.dumps(paint, separators=(",", ":"))+"\n")
