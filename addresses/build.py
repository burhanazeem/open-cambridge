"""Compare City Master Addresses with FY2027 parcel labels.

Match a parcel map-lot to a unique, standard ml. Keep lots with one distinct
master address. Compare only when both labels start with a whole number and a
space, the street names match exactly, and the numbers differ.

This is the method from https://github.com/burhanazeem/open-cambridge/issues/41.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ADDRESSES = ROOT / "data/addresses.csv"
PARCELS = ROOT / "data/cambridge-parcels-fy2027.csv"
EVIDENCE = ROOT / "evidence/records"
OUT = Path(__file__).resolve().parent / "discrepancies.json"

# Issue #41: both labels must start with a whole number and a space.
NUMBERED = re.compile(r"^(\d+) (\S.*)$")
SNAPSHOT = "cambridge-2026-12-23"


def read_csv(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def numbered(text):
    """Return (number, street) when text starts with a whole number and a space."""
    match = NUMBERED.fullmatch((text or "").strip())
    if not match:
        return None
    return int(match.group(1)), match.group(2)


def unique_standard_parcels(parcels):
    """Keep a map-lot only when it names exactly one parcel and is a standard ml."""
    counts = Counter(row["ml"] for row in parcels)
    lots = {}
    for row in parcels:
        flags = (row.get("flags") or "").split("|")
        if counts[row["ml"]] == 1 and "nonstandard_ml" not in flags:
            lots[row["ml"]] = row
    return lots


def lot_mentioned(text, map_lot):
    """True when map_lot appears as its own token, so 105-6 does not match 105-66."""
    pattern = rf"(?<![0-9A-Za-z]){re.escape(map_lot)}(?![0-9A-Za-z-])"
    return re.search(pattern, text) is not None


def evidence_index(folder=EVIDENCE):
    records = []
    if not folder.is_dir():
        return records
    for path in sorted(folder.glob("*.json")):
        record = json.loads(path.read_text(encoding="utf-8"))
        records.append({
            "file": path.name,
            "place": record.get("place") or path.stem,
            "claim": record.get("claim") or "",
            "text": json.dumps(record, ensure_ascii=False),
        })
    return records


def matching_evidence(row, records):
    hits = []
    for record in records:
        if row["loc_id"] in record["text"] or lot_mentioned(record["text"], row["map_lot"]):
            hits.append({
                "file": record["file"],
                "place": record["place"],
                "claim": record["claim"],
            })
    return hits


def compare(addresses, parcels, records=None):
    """Return discrepancy rows using the issue #41 method."""
    lots = unique_standard_parcels(parcels)
    by_lot = defaultdict(list)
    for address in addresses:
        parcel = lots.get(address.get("maplot"))
        if parcel:
            by_lot[parcel["loc_id"]].append(address)

    rows = []
    for loc_id, linked in by_lot.items():
        labels = {item["full_addr"] for item in linked}
        if len(labels) != 1:
            continue
        master = next(iter(labels))
        parcel = next(row for row in lots.values() if row["loc_id"] == loc_id)
        master_parts = numbered(master)
        parcel_parts = numbered(parcel.get("cdd_address"))
        if not master_parts or not parcel_parts:
            continue
        master_number, street = master_parts
        parcel_number, parcel_street = parcel_parts
        if street != parcel_street or master_number == parcel_number:
            continue
        row = {
            "map_lot": parcel["ml"],
            "loc_id": loc_id,
            "street": street,
            "master_address": master,
            "master_number": master_number,
            "parcel_address": parcel["cdd_address"],
            "parcel_number": parcel_number,
            "difference": abs(master_number - parcel_number),
        }
        row["evidence"] = matching_evidence(row, records or [])
        rows.append(row)

    rows.sort(key=lambda row: (row["street"], row["master_number"], row["map_lot"]))
    return rows


def build(root=ROOT):
    addresses = read_csv(root / "data/addresses.csv")
    parcels = read_csv(root / "data/cambridge-parcels-fy2027.csv")
    records = evidence_index(root / "evidence/records")
    rows = compare(addresses, parcels, records)
    streets = sorted({row["street"] for row in rows})
    return {
        "snapshot": SNAPSHOT,
        "method": (
            "Match maplot to a unique, standard ml. Group by loc_id and keep lots "
            "with one distinct full_addr. Compare with cdd_address only when both "
            "start with a whole number and a space, the street name matches exactly, "
            "and the two numbers differ."
        ),
        "sources": {
            "master_addresses": {
                "file": "data/addresses.csv",
                "title": "City of Cambridge Master Addresses List",
                "url": "https://data.cambridgema.gov/d/vup6-kpwv",
                "sha256": sha256(root / "data/addresses.csv"),
            },
            "parcel_labels": {
                "file": "data/cambridge-parcels-fy2027.csv",
                "title": "FY2027 Assessing parcel labels",
                "url": "https://www.cambridgema.gov/gis/gisdatadictionary/assessing/fy2027/assessing_parcelsfy2027",
                "sha256": sha256(root / "data/cambridge-parcels-fy2027.csv"),
                "field": "cdd_address",
            },
        },
        "counts": {
            "lots": len(rows),
            "streets": len(streets),
            "with_evidence": sum(1 for row in rows if row["evidence"]),
        },
        "rows": rows,
    }


def encoded(data):
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare discrepancies.json with a rebuild. Write nothing.")
    args = parser.parse_args()
    result = build()
    text = encoded(result)
    if args.check:
        if not OUT.is_file() or OUT.read_text(encoding="utf-8") != text:
            raise SystemExit("Regenerate addresses/discrepancies.json with python3 addresses/build.py")
    else:
        OUT.write_text(text, encoding="utf-8")
    counts = result["counts"]
    print(f"{counts['lots']} lots on {counts['streets']} streets, {counts['with_evidence']} with evidence records.")


if __name__ == "__main__":
    main()
