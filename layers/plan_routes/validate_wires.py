"""Run with Python 3.10+, path to CAD set, path to grid and optional output filename."""
import gzip
import json
import math
import sys
from pathlib import Path

from . import wires

def read(f):
    with gzip.open(f) as fin:
        return json.load(fin)

def main(folder, grid):
    core = read(grid/"core.json.gz")
    surface = read(grid/"surface.json.gz")
    result = wires.overhead(folder, core, surface, stems=wires.WIRE_STEMS)
    # Compare the published evidence with the survey matches before display
    # mounts are chosen. Some candidates can fall outside the city boundary.
    matches = {(s["stem"], s["handle"], s["segment"]): s for s in result}
    assert len(matches) == len(result) and result
    for row in read(grid/"overhead.json.gz")["rows"]:
        if row[0] == "wire":
            span = row[9]
            key = (span["stem"], span["handle"], span["segment"])
            for field, value in matches[key].items():
                assert span[field] == value, (key, field)
    by_kind = {kind:{r[2]:[x/10 for x in r[8][0]] for r in pack["rows"] if r[0]==kind}
               for kind, pack in [("pole",core),("unknownPole",surface)]}
    for stem in sorted({r["stem"] for r in result}):
        drawing = read(folder/(stem+".gz"))
        records = {r["handle"]:r for r in drawing["arr"]}
        for span in (r for r in result if r["stem"]==stem):
            src = records[span["handle"]]
            assert src["layer"]==span["layer"] and src["isVisible"]
            points = src["vertices"] if "vertices" in src else [src["startPoint"],src["endPoint"]]
            index = span["segment"]
            assert all(span["poleSupports"]) or None not in span["poleIds"]
            assert 24.99 <= math.dist(*span["points"]) <= 240.01
            for k, p in enumerate(span["points"]):
                assert math.dist(wires._xy(points[index+k]), p) <= .008
                pole, symbol = span["poleIds"][k], span["poleSupports"][k]
                if symbol:
                    table = records[symbol["handle"]]
                    assert table["type"]=="INSERT" and table["isVisible"]
                    assert table["layer"]==symbol["layer"] and table["name"]==symbol["name"]
                    assert math.dist(wires._xy(table["insertionPoint"]), symbol["point"]) <= .008
                    assert math.dist(p, symbol["point"]) <= 2.015
                if pole is not None:
                    assert math.dist(p, by_kind["pole"][pole]) <= 4.008
                u = span.get("unknownPoleIds", [None,None])[k]
                if u is not None:
                    assert pole is None and math.dist(symbol["point"],by_kind["unknownPole"][u]) <= 2
    for j, s in enumerate(result):
        for r in result[:j]:
            for a, b in (r["points"], r["points"][::-1]):
                assert max(math.dist(a,s["points"][0]),math.dist(b,s["points"][1])) > 5
    print(len(result), "validated spans from", len({r["stem"] for r in result}), "drawings")
    print("Length in feet", round(sum(math.dist(*r["points"]) for r in result),1))
    print("Two GIS matches", sum(None not in r["poleIds"] for r in result))
    if len(sys.argv)>3:
        Path(sys.argv[3]).write_text(json.dumps(result))

if __name__=="__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
