"""Summarize Cambridge housing permits by year and new buildings by size.

python3 housing/build.py            rebuild the outputs from housing/inputs
python3 housing/build.py --check    fail if the outputs differ
python3 housing/build.py --fetch    download the inputs again first (the City updates both files)
"""
import csv
import io
import json
import sys
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
REFORM = "2025-02-10"  # Ordinance 2025-1 took effect
CITY = "https://data.cambridgema.gov/resource/"
KEEP = {
    "housing-permits.csv": ("6nxj-uqfe", ["project_id", "address", "map_lot", "year_permitted", "permit_type", "net_change", "housing_starts"]),
    "new-buildings.csv": ("9qm7-wbdc", ["id", "full_address", "mbl", "status", "applicant_submit_date", "issue_date",
                                        "proposed_count_of_dwelling", "gross_square_footage", "stories_above_grade"]),
}
# 35 Cherry St has a permit for the whole site and one for each of two buildings. Keep the site total.
REPEATS = {("75-118", 4358.0), ("75-118", 4602.0)}


def number(text):
    return float(text) if text else 0.0


def rows(name):
    with open(HERE / "inputs" / name, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def fetch():
    """Keep only the columns used here. The City files also hold applicant and contractor names."""
    for name, (dataset, fields) in KEEP.items():
        with urlopen(f"{CITY}{dataset}.csv?$limit=60000&$order=:id", timeout=90) as page:
            source = csv.DictReader(io.StringIO(page.read().decode("utf-8")))
            data = [{k: row[k] for k in fields} for row in source]
        with open(HERE / "inputs" / name, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fields, lineterminator="\n")
            writer.writeheader()
            writer.writerows(data)


def by_year(permits, first=2016):
    """Units added each year. Permits at one address in one year count as one project."""
    sites = defaultdict(lambda: [0.0, 0.0, 0.0])  # new, removed, net
    for p in permits:
        if p["year_permitted"] and int(p["year_permitted"]) >= first:
            site, net = sites[int(p["year_permitted"]), p["address"]], number(p["net_change"])
            site[0] += number(p["housing_starts"])
            site[1] += max(0, -net)
            site[2] += net
    years = defaultdict(lambda: dict(net_units=0, net_units_large=0, mid_size_projects=0, mid_size_new_units=0))
    for (year, _), (new, gone, net) in sites.items():
        y, large = years[year], new >= 50 or gone >= 50
        y["net_units"] += int(net)
        if large:
            y["net_units_large"] += int(net)
        elif 4 <= new <= 49:
            y["mid_size_projects"] += 1
            y["mid_size_new_units"] += int(new)
    return [dict(year=y, **years[y]) for y in sorted(years)]


def buildings(permits):
    """One row per new residential building, with repeated permits dropped."""
    seen, result = set(), []
    for p in sorted(permits, key=lambda p: (p["applicant_submit_date"], p["id"])):
        units, area = number(p["proposed_count_of_dwelling"]), number(p["gross_square_footage"])
        key = p["mbl"] or p["full_address"], units, area
        if units < 1 or key in seen or (p["mbl"], area) in REPEATS:
            continue
        seen.add(key)
        applied = p["applicant_submit_date"][:10]
        result.append(dict(address=p["full_address"].split(", Cambridge")[0], map_lot=p["mbl"], applied=applied, issued=p["issue_date"][:10],
                           period="after" if applied >= REFORM else "before", units=int(units), floor_area_sqft=round(area) or "",
                           stories=p["stories_above_grade"]))
    return result


def text(data):
    f = io.StringIO()
    writer = csv.DictWriter(f, data[0], lineterminator="\n")
    writer.writeheader()
    writer.writerows(data)
    return f.getvalue()


def outputs():
    years, new = by_year(rows("housing-permits.csv")), buildings(rows("new-buildings.csv"))
    sizes = [dict(thousand=k, **{p: sum(b["period"] == p and b["floor_area_sqft"] != "" and b["floor_area_sqft"] // 1000 == k for b in new)
                                 for p in ("before", "after")}) for k in range(4, 15)]
    lots = {(b["map_lot"] or b["address"], b["period"]) for b in new if b["units"] == 9}
    nine = {p: sum(q == p for _, q in lots) for p in ("before", "after")}
    page = dict(years=years, sizes=sizes, nine_units=nine)
    return {"permits-by-year.csv": text(years), "new-buildings.csv": text(new), "data.json": json.dumps(page, separators=(",", ":")) + "\n"}


if __name__ == "__main__":
    if "--fetch" in sys.argv:
        fetch()
    stale = []
    for name, content in outputs().items():
        path = HERE / name
        if not path.exists() or path.read_text(encoding="utf-8") != content:
            stale.append(name)
            if "--check" not in sys.argv:
                path.write_text(content, encoding="utf-8")
    if "--check" in sys.argv and stale:
        raise SystemExit("Out of date: " + ", ".join(stale))
    print("Housing permit outputs match." if "--check" in sys.argv else f"Wrote {len(stale)} changed files.")
