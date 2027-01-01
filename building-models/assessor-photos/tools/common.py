"""Paths and lookups shared by these tools."""
import csv
from functools import cache
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
KIT = HERE.parent
REPO = KIT.parent
WORK = KIT / "work"  # ignored by Git
PHOTOS = WORK / "photos"
SITE = "https://housing.crschmidt.net"
# Copies of the assessor's photos, newest first: every photo and sketch from 2026, and one photo per account from the others
MIRRORS = {"2026": "cambma-images-dec2026", "2021": "cambma-images-2021", "2019": "prop-images"}
CITY = "https://www.cambridgema.gov/propertydatabase"  # only for the links find.py prints for a person to open

sys.path.insert(0, str(KIT))


def table(path):
    with open(path, encoding="utf8", newline="") as f:
        return list(csv.DictReader(f))


def buildings():
    """Building rows with an address, by row number."""
    return {int(r["building_row"]): r for r in table(REPO / "data/building-detail.csv") if r["feature_type"] == "BLDG"}


@cache
def address_index():
    """Index by row. An ID can name two separate buildings on different lots."""
    rows = {}
    for row, building in buildings().items():
        if building["building_id"]:
            rows.setdefault(building["building_id"], []).append(row)
    by_row, names = lots(), {}
    for address in table(REPO / "data/addresses.csv"):
        matches = rows.get(address["building_id"], [])
        if len(matches) > 1:
            matches = [row for row in matches if address["maplot"] in by_row.get(row, ())]
        if len(matches) == 1:
            names.setdefault(matches[0], set()).add(address["full_addr"])
    return names


def addresses_of(row):
    """Only the building's own addresses. Leave ambiguous points out."""
    return sorted(address_index().get(row, ()))


def lots():
    """The lots under each building row, largest share first. Slivers under 5% are left out."""
    out = {}
    for r in table(REPO / "data/building-parcel-overlaps.csv"):
        if float(r["footprint_share_pct"]) >= 5:
            out.setdefault(int(r["source_row"]), []).append((float(r["intersection_sqft"]), r["ml"]))
    return {k: [ml for _, ml in sorted(v, reverse=True)] for k, v in out.items()}


def accounts():
    """Assessor accounts that have a photo or sketch, by lot."""
    out = {}
    for r in table(HERE / "photo-index.csv"):
        for lot in {r["lot"], r["unit_lot"]} - {""}:
            out.setdefault(lot, []).append(r)
    return out


def photo_files(account, year):
    """Names of an account's photos in that year's mirror, such as prop-images/7316.jpg. A listed file may be missing."""
    if year == "2026":
        return [f"{MIRRORS[year]}/{p}" for p in account["photos_2026"].split(";") if p]
    return [f"{MIRRORS[year]}/{account['property_id']}.jpg"] if account[f"photo_{year}"] == "1" else []


def sketch_files(account):
    """Names of an account's sketches, which only the 2026 mirror has."""
    return [f"{MIRRORS['2026']}/{p}" for p in account["sketches_2026"].split(";") if p]


def has_photo(found):
    """Some accounts have only sketches."""
    return any(photo_files(p, year) for p in found for year in MIRRORS)


def photos_for(row, lots_by_row, by_lot):
    """Accounts with photos or sketches for one row: its main lot first, and on each lot 2026 photos and whole buildings before units."""
    out = {}
    for lot in lots_by_row.get(row, []):
        for r in sorted(by_lot.get(lot, []), key=lambda r: (not r["photos_2026"], r["class"] != "CONDO-BLDG")):
            out.setdefault(r["property_id"], r)
    return list(out.values())


def flat_things(P, roof, least=8, low=1.2, high=9):
    """Groups of laser points with a flat top that stand clear of the roof below, such as a chimney or a hatch. P starts with x, y, z.
    Extra columns such as laser labels stay with each return. Labels do not affect grouping because
    the scan often files chimneys and vents as plants. Leaves have no flat top, so they drop out."""
    import numpy as np

    P = P[np.isfinite(roof) & (P[:, 2] > roof + low) & (P[:, 2] < roof + high)]
    left = list(range(len(P)))
    while left:
        group, todo = [], [left.pop()]
        while todo:
            i = todo.pop()
            group.append(i)
            close = {j for j in left if np.hypot(*(P[i, :2] - P[j, :2])) < 1.8}
            left = [j for j in left if j not in close]
            todo += close
        q = P[group]
        flat = abs(q[:, 2] - np.median(q[:, 2])) < 0.7
        if flat.sum() >= least and flat.mean() > 0.75:
            yield q[flat]
