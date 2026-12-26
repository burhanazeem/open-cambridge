"""Link the City's new construction permits to parcels for the atlas and the walk."""
import argparse
import base64
from collections import Counter, defaultdict
import csv
import gzip
import io
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
SOURCE = "https://data.cambridgema.gov/resource/9qm7-wbdc.csv"
# The City also publishes applicant names, license numbers and costs. They stay out of this project.
FIELDS = ["id", "viewpoint_id", "full_address", "mbl", "status", "applicant_submit_date", "issue_date",
          "stories_above_grade", "building_height", "proposed_count_of_dwelling", "gross_square_footage",
          "proposed_building_use"]
TABLE = ROOT / "data/building-permits.csv"
PARCELS = ROOT / "data/cambridge-parcels-fy2027.csv"
ADDRESSES = ROOT / "data/addresses.csv"
MODELS = ROOT / "data/permit-models"
OUTPUT = ROOT / "walk/permits.json.gz"
ATLAS = ROOT / "Cambridge.html"


def rows(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def address():
    return SOURCE + "?" + urlencode({"$select": ",".join(FIELDS), "$order": "id", "$limit": 50000})


def fetch(file=None):
    if file:
        text = file.read_text(encoding="utf-8-sig")
    else:
        with urlopen(address(), timeout=90) as res:
            text = res.read().decode("utf-8-sig")
    found = list(csv.DictReader(io.StringIO(text)))
    if len(found) < 300 or list(found[0]) != FIELDS:
        raise SystemExit("The permit list changed shape. Review the source before updating.")
    if TABLE.is_file() and len(found) < 0.98 * len(rows(TABLE)):
        raise SystemExit(f"Only {len(found)} permits. Review the source before updating.")
    for row in found:
        for key in ("applicant_submit_date", "issue_date"):
            row[key] = row[key][:10]
        for key in FIELDS:
            row[key] = " ".join(row[key].split())
    # The export repeats a few rows exactly. Keep one of each.
    found = [dict(t) for t in dict.fromkeys(tuple(r.items()) for r in found)]
    found.sort(key=lambda r: int(r["id"]))
    with TABLE.open("w", encoding="utf-8", newline="") as stream:
        out = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        out.writeheader()
        out.writerows(found)


def number(value):
    try:
        n = float(value)
    except ValueError:
        return None
    return (int(n) if n == int(n) else n) if n > 0 else None


def maplot(value):
    """Drop leading zeros and any unit. Map 267.3 and map 267 are different maps, so keep the decimal."""
    parts = re.findall(r"[0-9A-Za-z]+(?:\.[0-9A-Za-z]+)*", value or "")[:2]
    return "-".join(p.lstrip("0") or "0" for p in parts) if len(parts) == 2 else ""


def link(permits, parcels, addresses, models, drawings=None):
    """Place a permit only when its map-lot, or else its address, names exactly one parcel.

    When both name a parcel and they disagree, leave the permit out."""
    # Count the simplified map-lots, so two parcels that look alike once simplified both stay out.
    count = Counter(maplot(p["ml"]) for p in parcels)
    lots = {maplot(p["ml"]): p["loc_id"] for p in parcels
            if maplot(p["ml"]) and count[maplot(p["ml"])] == 1 and "nonstandard_ml" not in p["flags"].split("|")}
    doors = defaultdict(set)
    for a in addresses:
        if maplot(a["maplot"]) in lots:
            doors[a["full_addr"].lower()].add(lots[maplot(a["maplot"])])
    placed, left = defaultdict(list), []
    for r in permits:
        by_lot = lots.get(maplot(r["mbl"]))
        by_door = doors.get(r["full_address"].split(",")[0].strip().lower(), set())
        if by_lot and by_door and by_lot not in by_door or not by_lot and len(by_door) != 1:
            left.append(r["id"])
            continue
        loc = by_lot or next(iter(by_door))
        placed[loc].append({
            "record": r["viewpoint_id"], "address": r["full_address"].split(",")[0].strip(),
            "status": r["status"], "applied": r["applicant_submit_date"], "issued": r["issue_date"],
            "stories": number(r["stories_above_grade"]), "height": number(r["building_height"]),
            "homes": number(r["proposed_count_of_dwelling"]), "area": number(r["gross_square_footage"]),
            "use": r["proposed_building_use"], "model": models.get(r["viewpoint_id"], False),
            **(drawings or {}).get(models.get(r["viewpoint_id"]), {})})
    for group in placed.values():
        group.sort(key=lambda r: (r["issued"], r["record"]), reverse=True)
    return dict(sorted(placed.items())), left


def drawn():
    """Name the model file that shows each permit. One model can cover several permits on a lot."""
    return {record: p.stem for p in sorted(MODELS.glob("*.json"))
            for record in [p.stem, *json.loads(p.read_text()).get("records", [])]}


def status():
    """Collect what the card says about each set of plans: its own label, any approved change and any disclaimer."""
    found = {p.stem: json.loads(p.read_text())["source"]["status"] for p in sorted(MODELS.glob("*.json"))}
    return {model: {"plans": s["stage"], **({"change": s["revision"]["change"], "changed": s["revision"]["approved"]} if "revision" in s else {}),
                    **({"disclaimer": s["disclaimer"]} if "disclaimer" in s else {})} for model, s in found.items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Download a new edition of data/building-permits.csv first")
    parser.add_argument("--file", type=Path, help="With --fetch, read a CSV saved from the address --url prints")
    parser.add_argument("--url", action="store_true", help="Print the download address and stop")
    parser.add_argument("--check", action="store_true", help="Compare the viewer file with the tables. Write nothing")
    args = parser.parse_args()
    if args.fetch and args.check:
        parser.error("Choose --fetch or --check")
    if args.file and not args.fetch:
        parser.error("Use --file with --fetch")
    if args.url:
        print(address())
        return
    if args.fetch:
        fetch(args.file)
    permits = rows(TABLE)
    models = drawn()
    placed, left = link(permits, rows(PARCELS), rows(ADDRESSES), models, status())
    current = OUTPUT.is_file() and json.loads(gzip.decompress(OUTPUT.read_bytes())) == placed
    if args.check and not current:
        raise SystemExit(f"Stale: {OUTPUT.name}. Run python3 permits.py, then atlas.py --ui-only and street_build.py")
    # The atlas works offline, so it carries its own copy.
    page = ATLAS.read_bytes()
    if args.check:
        held = re.search(rb'id="permits">([^<]*)', page)
        if not held or held[1] != base64.b64encode(OUTPUT.read_bytes()):
            raise SystemExit(f"Stale: {ATLAS.name}. Run python3 atlas.py --ui-only")
    if not current:
        raw = json.dumps(placed, separators=(",", ":"), ensure_ascii=False).encode()
        OUTPUT.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(f"{len(permits) - len(left)} of {len(permits)} permits placed on {len(placed)} parcels, {len(left)} left out.")


if __name__ == "__main__":
    main()
