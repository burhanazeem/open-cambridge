"""Build Walk's optional street-tree supplement from the same City export as the grid."""
import gzip
import hashlib
import json
import sys
from pathlib import Path
import shapefile

HERE = Path(__file__).resolve().parent
SOURCE = json.loads((HERE.parent / "grid/index.json").read_text())["sources"]["ENVIRONMENTAL_StreetTrees"]


def extract(filename):
    if hashlib.sha256(filename.read_bytes()).hexdigest() != SOURCE["sha256"]:
        raise ValueError("Wrong City export. Recheck grid/index.json before updating.")
    trees = json.load(gzip.open(HERE / "streets.json.gz"))["trees"]
    names, records = {}, []
    fields = ["SiteType", "diameter", "TreeID", "SpeciesSho", "CommonName", "Scientific"]
    with shapefile.Reader(str(filename)) as reader:
        for item in reader.iterShapeRecords(fields=fields):
            rec = item.record
            if rec.SiteType != "Tree":
                continue
            x, y = item.shape.points[0]
            point = [round((x - 761000) * 10), round((y - 2963000) * 10), round(rec.diameter or 0, 1)]
            if point != trees[len(records)]:
                raise ValueError(f"Tree geometry mismatch at row {rec.oid+1}")
            key = (rec.SpeciesSho, rec.CommonName, rec.Scientific)
            records.append([*point, names.setdefault(key, len(names)), rec.TreeID, rec.oid+1])
    assert len(records) == len(trees)
    return dict(date=SOURCE["date"], sha256=SOURCE["sha256"], names=list(names), records=records)


if __name__ == "__main__":
    data = extract(Path(sys.argv[1]))
    print(len(data["records"]), "trees,", len(data["names"]), "name combinations")
    target = HERE / "tree-inventory.json.gz"
    raw = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    target.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
