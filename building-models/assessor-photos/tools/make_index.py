#!/usr/bin/env python3
"""Rebuild photo-index.csv from the December 2026 archive. For maintainers: nobody modeling a building needs it.

  python make_index.py index.sqlite

Download index.sqlite from the archive first. It holds owner names, addresses and sales, so keep it out of the repository
and delete it afterwards. This reads only the columns named below. Accounts in the older collections keep their rows.
"""
import csv
import sqlite3
import sys
from pathlib import Path

from common import HERE, table

INDEX = HERE / "photo-index.csv"
FACTS = {"style": "exterior_style", "occupancy": "exterior_occupancy", "stories": "exterior_numstories", "wall": "exterior_walltype",
         "roof": "exterior_rooftype", "roof_material": "exterior_roofmaterial", "living_area_sqft": "interior_livingarea", "year_built": "condition_yearbuilt"}
COLUMNS = ["property_id", "lot", "unit_lot", "class", *FACTS, "photo_2019", "photo_2021", "buildings_in_record", "photos_2026", "sketches_2026"]


def number(v):
    """2 for 2.0, and nothing for 0, which means unknown here."""
    try:
        return "" if not float(v) else str(int(float(v))) if float(v).is_integer() else str(float(v))
    except (TypeError, ValueError):
        return ""


def read(path):
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    files = {}
    # Photos that failed to copy keep their path here, since the archive may get them later. Ones the City lacks are left out.
    for pid, kind, name in db.execute("select p.pid, m.media_type, m.local_path from property_media p join media m using (remote_path) "
                                      "where m.status != 'not_found' order by p.pid, m.media_type, p.ordinal"):
        have = files.setdefault((str(pid), kind), [])
        if name not in have:
            have.append(name)
    wanted = ", ".join(f"json_extract(assessor_json, '$[0].{k}')" for k in FACTS.values())
    for pid, lot, unit_lot, kind, count, *facts in db.execute(f"select pid, gisid, map_lot, propertyclass, bldg_count, {wanted} from properties"):
        facts = dict(zip(FACTS, facts))
        facts = {k: number(v) if k in ("stories", "living_area_sqft", "year_built") else v or "" for k, v in facts.items()}
        yield {"property_id": str(pid), "lot": lot or "", "unit_lot": unit_lot or "", "class": kind or "", **facts, "buildings_in_record": count or 1,
               "photos_2026": ";".join(files.get((str(pid), "photo"), [])), "sketches_2026": ";".join(files.get((str(pid), "sketch"), []))}


def main(path):
    old = {r["property_id"]: r for r in table(INDEX)}
    out, seen = [], {}
    # Whole buildings first, so that a unit is listed only when it adds a photo of its lot.
    for r in sorted(read(path), key=lambda r: (r["class"] != "CONDO-BLDG", int(r["property_id"]))):
        was = old.pop(r["property_id"], None)
        photos = set(filter(None, r["photos_2026"].split(";")))
        have = seen.setdefault(r["lot"], set())
        if was and r["class"] == "CONDO-BLDG" and not any(r[k] for k in FACTS):
            r.update({k: was[k] for k in FACTS})  # the City drops the description of a house that becomes condos
        if was or photos - have:
            have |= photos
            out.append({**r, "photo_2019": was["photo_2019"] if was else "", "photo_2021": was["photo_2021"] if was else ""})
    out += [{**r, "photos_2026": "", "sketches_2026": ""} for r in old.values()]
    with INDEX.open("w", encoding="utf8", newline="") as f:
        w = csv.DictWriter(f, COLUMNS, lineterminator="\n")
        w.writeheader()
        w.writerows(sorted(out, key=lambda r: int(r["property_id"])))
    print(f"{len(out)} accounts, {sum(bool(r['photos_2026']) for r in out)} with a 2026 photo, {len(old)} no longer in the City's data")


if __name__ == "__main__":
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_file():
        sys.exit(__doc__)
    main(sys.argv[1])
