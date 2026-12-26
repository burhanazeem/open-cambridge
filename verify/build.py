"""Build the public review index from records, independently of Walk rendering."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "verify/buildings.json"
sys.path.insert(0, str(ROOT))
import addresses as master
from layers.observations import dated_notes, exteriors
from layers.records import Snapshot

# Keep display labels aligned with coverage.cjs without consuming its rendering audit.
NUMBER = re.compile(r"^(?:Rear\s+)?\d+(?:\.\d+)?[a-z]*(?:-\d+(?:\.\d+)?[a-z]*)*(?:\s+1/2)?(?:\s+[AR])?\s+", re.I)
ALIASES = {"Gray Gdns E": "Gray Gardens East", "Gray Gdns W": "Gray Gardens West"}


def street_label(raw, names):
    address = " ".join((raw or "").split())
    address = re.sub(r"\s+#\d+$", "", address)
    address = re.sub(r"(Kendall Sq)-\d+$", r"\1", address, flags=re.I)
    street = re.sub(r" Street$", " St", NUMBER.sub("", address), flags=re.I)
    street = re.sub(r" Court$", " Ct", street, flags=re.I)
    return ALIASES.get(street, names.get(street.lower(), street)), address


def footprint_rows(city):
    """Keep every BLDG. Rank only by measured area on its primary lot."""
    records, largest = {}, {}
    for row in city.rows():
        record = city.footprint(row, snapshot=city.edition)
        if record["kind"] != "BLDG":
            continue
        loc = record["primary_loc_id"]
        lot = {}
        if loc:
            lot, = (p for p in record["overlaps"] if p["loc_id"] == loc)
            largest[loc] = max(largest.get(loc, 0), lot["intersection_sqft"])
        records[row] = record, lot
    for row, (record, lot) in records.items():
        if lot and lot["intersection_sqft"] < largest[lot["loc_id"]]:
            record["flags"].append("secondary")
        yield row, record, lot


def demo_links(path, city):
    """Only supply outbound links. The prototype contributes no observations."""
    links = {}
    for rec in master.rows(path):
        if rec["status"] != "matched":
            continue
        row = int(rec["building_row"])
        target = city.footprint(row, snapshot=city.edition)
        if (row in links or rec["building_id"] != target["building_id"]
                or rec["loc_id"] != target["primary_loc_id"]
                or not any((p["loc_id"], p["map_lot"]) == (rec["loc_id"], rec["map_lot"])
                           for p in target["overlaps"])):
            raise ValueError(f"Recheck demo link at {row}")
        links[row] = rec["demo_url"]
    return links


def build(root=ROOT, *, include_demo=True):
    city = Snapshot(root)
    models, walls = "walk/tiles/models.csv", "walk/tiles/facades.json"
    streets, notes = "walk/streets.json.gz", "data/exterior-observations.json"
    events, profiles = "data/site-history.json", "data/assessment-notes.json"
    addresses, parcels = "data/addresses.csv", "data/cambridge-parcels-fy2027.csv"
    files = ["data/building-dates.csv", "data/building-parcel-overlaps.csv", models, walls,
             streets, notes, events, profiles, addresses, parcels]
    model_rows = {}
    for m in master.rows(root / models):
        row = int(m["row"])
        if row in model_rows:
            raise ValueError(f"Duplicate model row {row}")
        model_rows[row] = m
    facades = json.loads((root / walls).read_bytes())
    with gzip.open(root / streets) as f:
        names = {name.lower(): name for name, *_ in json.load(f)["paths"]}

    buildings = list(footprint_rows(city))
    ids = {i: (r["building_id"], r["primary_loc_id"] or "") for i, r, _ in buildings}
    claims = {i: (*ids[i], lot.get("address") or "") for i, _, lot in buildings}
    verified, notes_by_row = {}, {}
    for path, field in ((events, "event_date"), (profiles, "roll")):
        for i, note in dated_notes(root / path, field, claims):
            verified.setdefault(i, []).append([note["kind"], note["source"], note["checked"]])
            notes_by_row.setdefault(i, []).append(note)
    for i, note in exteriors(root / notes, city.edition, ids).items():
        verified.setdefault(i, []).append([note["name"], note["source"], note["reviewed"]])

    demo = {}
    if include_demo:
        bridge = "examples/amendment-bridge/matches.csv"
        demo = demo_links(root / bridge, city)
        files.append(bridge)
    cols = ["row", "building", "street", "address", "parcel", "map_lot", "model_date",
            "method", "wall", "flags", "sources", "demo"]
    rows = []
    for i, r, lot in buildings:
        bid, loc = ids[i]
        street, address = street_label(lot.get("address"), names)
        model = model_rows.get(i, {})
        date = r["model_source_date"] or ""
        if (model.get("date"), model.get("building_id"), model.get("model_id")) != (
                r["model_source_date"], bid if date else None, r["model_id"]):
            raise ValueError(f"Model mismatch at {i}")
        wall = facades.get(str(i), [None])[0] or ""
        flags = set(r["flags"])
        if not NUMBER.match(address):
            flags.add("unnumbered")
        if model.get("method") == "overlap":
            flags.add("spatial_only")
        if date.startswith("2010"):
            flags.add("from_2010")
        if not wall:
            flags.add("no_wall")
        if flags & {"later_project_completion", "later_assessor_year"}:
            flags.add("later_date")
        rows.append([i, bid, street, address, loc, lot.get("map_lot", ""), date,
                     model.get("method", ""), wall, sorted(flags), verified.get(i, []), demo.get(i, "")])

    linked, _, _ = master.link(master.rows(root / addresses), master.rows(root / parcels))
    lots = {}
    for label, loc, _building in linked:
        lots.setdefault(loc, set()).add(label)
    used = {row[4] for row in rows if row[4]}
    city_addresses = {loc: sorted(lots[loc]) for loc in sorted(used) if loc in lots}
    inputs = {p: hashlib.sha256((root / p).read_bytes()).hexdigest() for p in files}
    return dict(snapshot=city.edition, columns=cols, inputs=inputs, rows=rows,
                notes=notes_by_row, addresses=city_addresses)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    args=parser.parse_args()
    result=build()
    encoded=json.dumps(result,separators=(',',':'),ensure_ascii=False)+'\n'
    if args.check:
        if OUT.read_text()!=encoded:raise SystemExit("Regenerate verify/buildings.json")
    else:OUT.write_text(encoded)
    print(len(result['rows']),"building footprints,",sum(bool(r[-2]) for r in result['rows']),"with individual sources.")
