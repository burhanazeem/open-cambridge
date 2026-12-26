"""Rebuild the Central Square replay from the City snapshot, offline by default."""
import argparse
from collections import Counter
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
DATE = "2026-12-16"
SITE = "111dc63a-b36e-46c3-85fd-763143a353fa"
NAME = "Prospect Street and Massachusetts Avenue"
SNAPSHOT = ROOT / "sources" / f"Central-Square-turns-{DATE}.csv"
DIGEST = "217ba9d8aead0842ed0e9eac7ed5ccbbb1ce554e558b1799b6d17fc4d3650927"
OUTPUT = ROOT / "walk" / "central-counts.json"
QUERY = "https://data.cambridgema.gov/resource/jwtp-n65u.json?" + urlencode({
    "$select": "*", "$where": f"id='{SITE}' AND timebin>='{DATE}' AND timebin<'2026-12-17'",
    "$limit": 50000,
})
CLASSES = ("ArticulatedTruck", "Bicycle", "Bus", "Light", "SingleUnitTruck")
PAIRS = {"EN", "EW", "NS", "NW", "SE", "SN", "WE", "WS"}
TIMES = tuple(f"{hour:02}:{minute:02}" for hour in range(24) for minute in range(0, 60, 15))


def read_snapshot():
    data = SNAPSHOT.read_bytes().replace(b"\r\n", b"\n")
    if sha256(data).hexdigest() != DIGEST:
        raise ValueError("The source CSV changed. Review the snapshot and its provenance.")
    return list(csv.DictReader(io.StringIO(data.decode("utf-8"))))


def normalize(rows):
    """Preserve sparse movements, source time labels and the City's vehicle classes."""
    bins = {time: [] for time in TIMES}
    totals = Counter()
    seen = set()
    for row in rows:
        start, end, kind = row["entrance"], row["exit"], row["class"]
        time = row["timebin"][11:16]
        timestamp = f"{DATE}T{time}:00"
        uid = f"{SITE}{timestamp}Z{kind}{start}{end}"
        if row["id"] != SITE or row["intersection"] != NAME:
            raise ValueError("Wrong intersection")
        if time not in bins or row["timebin"] != timestamp + ".000":
            raise ValueError(f"Unexpected source time {row['timebin']}")
        if kind not in CLASSES or len(start) != 1 or len(end) != 1 or start + end not in PAIRS:
            raise ValueError(f"Unknown movement at {time}")
        if row["unique_identifier"] != uid or uid in seen:
            raise ValueError(f"Incorrect or duplicate movement ID at {time}")
        seen.add(uid)
        qty = int(row["qty"])
        if qty <= 0:
            raise ValueError(f"Expected a positive quantity at {time}")
        bins[time].append([start, end, kind, qty])
        totals[kind] += qty
    if not all(bins.values()):
        raise ValueError("Missing quarter-hour observations")
    return {
        "date": DATE,
        "intervalMinutes": 15,
        "timeBasis": "Published timebin. Identifiers suggest UTC. Local time unconfirmed.",
        "source": {
            "publisher": "City of Cambridge, Massachusetts",
            "dataset": "Miovision Traffic Volume Data (All)",
            "url": QUERY,
            "license": "PDDL 1.0",
            "checked": "2026-12-25",
            "intersection": NAME,
            "id": SITE,
            "rows": len(seen),
            "sha256": DIGEST,
        },
        "totals": {
            "motor": totals.total() - totals["Bicycle"],
            "bicycle": totals["Bicycle"],
            "byClass": {kind: totals[kind] for kind in CLASSES},
        },
        "bins": [{"time": time, "movements": sorted(movements)} for time, movements in bins.items()],
    }


def render(data):
    # One line per quarter hour keeps all 96 bins independently reviewable.
    header = {key: value for key, value in data.items() if key != "bins"}
    rows = ",\n".join("    " + json.dumps(row, separators=(",", ":")) for row in data["bins"])
    return json.dumps(header, indent=2)[:-2] + ',\n  "bins": [\n' + rows + "\n  ]\n}\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare with the shipped JSON without writing")
    parser.add_argument("--verify-city", action="store_true", help="Also compare all fields to the public City API")
    args = parser.parse_args()
    rows = read_snapshot()
    if args.verify_city:
        with urlopen(QUERY, timeout=60) as response:
            remote = json.load(response)
        if sorted(remote, key=lambda r: r["unique_identifier"]) != sorted(rows, key=lambda r: r["unique_identifier"]):
            parser.error("The City response differs from this snapshot")
    data = normalize(rows)
    text = render(data)
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != text:
            parser.error("Run python3 central_counts.py to rebuild walk/central-counts.json")
    else:
        OUTPUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"{DATE} · {len(rows)} rows · {len(data['bins'])} bins · {data['totals']}")


if __name__ == "__main__":
    main()
