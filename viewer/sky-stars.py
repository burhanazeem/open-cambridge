"""Build the separate, attributed bright-star layer from HYG 4.1. See walk/SKY.md."""
import csv
import gzip
import hashlib
import json
import sys
from pathlib import Path

SOURCE = "https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v41.csv"
DIGEST = "d9f69fd86bbf90a4e4d52b4c5c53eacfa6dfc0bfdef85bfd94f095e0bebe4ebd"
OUTPUT = Path(__file__).resolve().parents[1] / "walk/sky-stars.json.gz"


def build(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError("Expected the HYG v4.1 CSV documented in walk/SKY.md")
    stars = []
    with path.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            # The south cutoff leaves a margin for precession and proper motion.
            if row["id"] == "0" or float(row["mag"]) > 6 or float(row["dec"]) < -53:
                continue
            stars.append([int(row["id"]), float(row["ra"]), float(row["dec"]),
                          float(row["pmra"]), float(row["pmdec"]), float(row["mag"]),
                          float(row["ci"]) if row["ci"] else None])
    data = {
        "credit": "David Nash, Astronexus, HYG v4.1. Cambridge magnitude and declination subset.",
        "source": SOURCE,
        "license": "https://creativecommons.org/licenses/by-sa/4.0/",
        "columns": ["id", "ra", "dec", "pmra", "pmdec", "mag", "ci"],
        "stars": stars,
    }
    print(len(stars), "stars")
    return gzip.compress(json.dumps(data, separators=(",", ":")).encode(), mtime=0)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 viewer/sky-stars.py /path/to/hygdata_v41.csv")
    OUTPUT.write_bytes(build(Path(sys.argv[1])))
