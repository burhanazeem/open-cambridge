"""Extract the tree finder from the published street atlas. No network access."""

import argparse
import gzip
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
GRID = HERE.parent / "grid"
DEST = HERE / "map.json.gz"


def rows(name):
    with gzip.open(GRID / f"{name}.json.gz", "rt", encoding="utf-8") as stream:
        return json.load(stream)["rows"]


def build():
    atlas = json.loads((GRID / "index.json").read_text(encoding="utf-8"))
    sources = ["ENVIRONMENTAL_StreetTrees", "TRANS_Centerlines", "HYDRO_WaterBodies", "boundary"]
    data = {
        "date": atlas["date"],
        "sources": [atlas["sources"][key] for key in sources],
        "outline": atlas["outline"],
        "trees": [],
        "water": [],
        "streets": [],
    }
    seen = set()
    for kind, layer, row, label, *_, paths, extra in rows("surface"):
        if kind in ("tree", "wireTree"):
            if layer != sources[0] or row in seen or len(paths) != 1 or len(paths[0]) != 2:
                raise ValueError(f"Unexpected tree record at {layer} row {row}")
            seen.add(row)
            # Keep coincident points, empty labels, the source row and the wire note.
            data["trees"].append([row, *paths[0], label, int(kind == "wireTree")])
        elif kind == "river":
            data["water"].append(paths)
    for kind, layer, row, label, *_, paths, extra in rows("core"):
        if kind == "street":
            data["streets"].append([label, paths])
    totals = atlas["totals"]
    if (len(seen), len(data["streets"]), len(data["water"])) != (
        totals["tree"] + totals["wireTree"], totals["street"], totals["river"]
    ):
        raise ValueError("Street atlas totals differ. Recheck the source layers.")
    print(f'{len(seen):,} trees, {len(data["streets"]):,} street segments, {len(data["water"])} water features')
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare with the published map")
    result = build()
    if parser.parse_args().check:
        if gzip.decompress(DEST.read_bytes()) != result:
            raise SystemExit("Tree map is stale. Run python3 trees/build.py.")
        print("Tree map matches the street atlas.")
    else:
        DEST.write_bytes(gzip.compress(result, compresslevel=9, mtime=0))
        print(f"{DEST.name}: {DEST.stat().st_size:,} bytes")
