#!/usr/bin/env python3
"""Find a building and see if it has a photo. No network.

  python find.py "55 Fayerweather St"     every building at an address
  python find.py 9544                     one building row
  python find.py --street "Chalk St"      every building on a street
  python find.py --open --street "Chalk St"   only those with a photo and no saved model
"""
import argparse
import hashlib
import os
import re
from pathlib import Path

from common import CITY, KIT, MIRRORS, PHOTOS, REPO, accounts, addresses_of, buildings, has_photo, lots, photo_files, photos_for, sketch_files, table

LOCAL = "OPEN_CAMBRIDGE_PHOTOS"  # a folder of photos someone saved, with an index.csv. See city-photos.md
MOST = 6  # accounts to describe for a building


def plain(s):
    return re.sub(r"\W+", " ", s).lower().strip()


def local_photos(row, ids):
    """Photos in the person's own folder for this row, or for an account on its lot, filed under any row."""
    folder = Path(os.environ[LOCAL]).expanduser() if os.environ.get(LOCAL) else None
    if not folder:
        return []
    return [(folder / r["file"], r) for r in table(folder / "index.csv")
            if str(row) in re.findall(r"\d+", r["map_rows"]) or (r["city_account"] and r["city_account"] in ids)]


def records(lot, building_id):
    """This building's own addresses, and housing permits on its lot, from files in this repository."""
    names = addresses_of(building_id)
    if names:
        yield "addresses of this building: " + ", ".join(names[:8]) + (f" and {len(names) - 8} more" if names[8:] else "")
    for p in table(REPO / "housing/inputs/housing-permits.csv"):
        if p["map_lot"] == lot:
            yield f"housing permit on the lot, {p['year_permitted'] or 'no year'}: {p['permit_type'] or 'no type'}, net change {p['net_change'] or '?'} homes, {p['address']}"


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("target", nargs="?", help="row number or address")
    a.add_argument("--street")
    a.add_argument("--open", action="store_true", help="has a photo and no saved model")
    a.add_argument("--limit", type=int, default=40)
    a = a.parse_args()
    if not (a.target or a.street or a.open):
        raise SystemExit(__doc__)
    all_rows, by_row, by_lot = buildings(), lots(), accounts()
    on_lot = {}
    for row in all_rows:
        for lot in by_row.get(row, [])[:1]:
            on_lot.setdefault(lot, []).append(row)
    if a.target and a.target.isdigit():
        rows = [int(a.target)] if int(a.target) in all_rows else []
    else:
        key, street = plain(a.target or ""), plain(a.street or "")
        rows = [r for r, d in all_rows.items() if (not key or plain(d["address"]) == key) and (not street or plain(d["street"]) == street)]
        if not rows and key:
            near = [f"{r} {d['address']}" for r, d in all_rows.items() if key in plain(d["address"])][:8]
            raise SystemExit("No exact address. Close: " + ("; ".join(near) or "none"))
    shown = 0
    for row in rows:
        made = (KIT / f"specs/{row}.json").exists()
        found = photos_for(row, by_row, by_lot)
        if a.open and (made or not has_photo(found)):
            continue
        shown += 1
        if shown > a.limit:
            print(f"Stopped at {a.limit}. Use --limit for more.")
            break
        lot = (by_row.get(row) or ["none"])[0]
        others = [r for r in on_lot.get(lot, []) if r != row]
        print(f"row {row}  {all_rows[row]['address'] or 'no address'}  lot {lot}  {'already modeled' if made else 'no saved model'}")
        if others:
            print(f"   {len(others)} other building(s) on this lot: {', '.join(map(str, others[:8]))}. The photo may show one of them")
        for p in found[:MOST]:
            now, plans = photo_files(p, "2026"), sketch_files(p)
            older = " and ".join(y for y in ("2021", "2019") if photo_files(p, y))
            have = "; ".join(filter(None, (now and f"{len(now)} from 2026", not now and not older and "none", older and f"older copy from {older}", plans and f"{len(plans)} sketch(es)")))
            facts = ", ".join(v for v in (p["style"], p["stories"] and p["stories"] + " stories", p["wall"], p["year_built"] and "built " + p["year_built"]) if v)
            away = "" if lot in (p["lot"], p["unit_lot"]) else f"   << from lot {p['lot'] or p['unit_lot']}, not this building's main lot, so it may show a neighbor"
            print(f"   photos: {have}. Account {p['property_id']}: {facts or 'no description'}{away}")
        if found[MOST:]:
            print(f"   and {len(found) - MOST} more accounts. prepare.py uses the photos and sketches of all of them")
        if not has_photo(found):
            print("   no photo")
        if a.target:
            same = {}
            for name in dict.fromkeys(name for p in found for year in MIRRORS for name in photo_files(p, year)):
                f = PHOTOS / name
                if f.exists():
                    same.setdefault(hashlib.sha256(f.read_bytes()).hexdigest(), []).append(name)
            for f, r in local_photos(row, {p["property_id"] for p in found}):
                print(f"   your own copy: {f}, filed under row {r['map_rows']}, account {r['city_account'] or 'unknown'}")
                if f.exists():
                    same.setdefault(hashlib.sha256(f.read_bytes()).hexdigest(), []).append(f.name)
            for names in same.values():
                if names[1:]:
                    print(f"   the same picture: {', '.join(names)}")
            for line in records(lot, all_rows[row]["building_id"]):
                print(f"   {line}")
            pages = [f"{CITY}/{p['property_id']}" for p in found[:3]]
            print(f"   no usable photo? See city-photos.md. City page: {' or '.join(pages) or CITY + ' and search for the address'}")
    if not shown:
        print("Nothing found.")


if __name__ == "__main__":
    main()
