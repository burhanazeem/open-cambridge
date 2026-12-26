"""Summarize City housing project-years and new-construction permit IDs separately.

python3 housing/build.py            rebuild the outputs from housing/inputs
python3 housing/build.py --check    fail if the outputs differ
python3 housing/build.py --fetch    download the inputs again first (the City updates both files)
"""
import csv
import io
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent
REFORM = "2025-02-10"
PARTIAL_YEAR = 2026  # Reviewed snapshot. The housing file has years, no precise cutoff dates.
BINS = range(4, 15)  # thousands of reported square feet, lower bound inclusive
HOUSING, CONSTRUCTION = "housing-permits.csv", "new-buildings.csv"
KEEP = {
    HOUSING: ("6nxj-uqfe", ["project_id", "address", "map_lot", "year_permitted", "permit_type", "net_change", "housing_starts"]),
    CONSTRUCTION: ("9qm7-wbdc", ["id", "full_address", "mbl", "status", "applicant_submit_date", "issue_date",
                                "proposed_count_of_dwelling", "gross_square_footage", "stories_above_grade"]),
}
CITY = "https://data.cambridgema.gov/resource/"


def rows(name):
    with open(HERE / "inputs" / name, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def fetch():
    """Keep only the columns used here. The City files also hold applicant and contractor names."""
    changes = {}
    for name, (dataset, fields) in KEEP.items():
        url = f"{CITY}{dataset}.csv?$select={','.join(fields)}&$limit=60000&$order=:id"
        with urlopen(url, timeout=90) as page:
            source = csv.DictReader(io.StringIO(page.read().decode("utf-8")))
            data = [{k: row[k] for k in fields} for row in source]
        if not data or len(data) >= 60000:
            raise ValueError(f"Check download size for {dataset}: {len(data)} rows")
        # The portal can reorder an otherwise identical export. Keep source_row
        # references stable, but notice any change in the number of copies.
        path = HERE / "inputs" / name
        if path.exists() and Counter(tuple(r.items()) for r in rows(name)) == Counter(tuple(r.items()) for r in data):
            continue
        changes[path] = text(data)
    for path, content in changes.items():
        path.write_text(content, encoding="utf-8")


def projects_by_year(permits, excluded, first=2016):
    """Keep every City housing row within the year range, including identical-looking rows.

    The export has a project ID, not a unique permit ID. For example, four
    separate starts at 181 Grove look identical in these columns. Flag matches
    across project IDs for review without adjusting the City's net change.
    """
    groups, matching = defaultdict(list), defaultdict(set)
    for row, p in enumerate(permits, 2):
        year, project = p["year_permitted"], p["project_id"]
        if not year or int(year) < first:
            excluded.append(dict(source=HOUSING, source_row=row, id=project,
                                 reason="missing_year" if not year else f"before_{first}"))
            continue
        if not project.isdigit() or not p["housing_starts"].isdigit() or not p["net_change"]:
            raise ValueError(f"Check project ID, starts and net change in {HOUSING} row {row}")
        signature = tuple(p[k] for k in KEEP[HOUSING][1] if k != "project_id")
        matching[signature].add(project)
        groups[int(year), project].append((row, p, signature))

    projects = []
    for (year, project), group in groups.items():
        starts = sum(int(p["housing_starts"]) for _, p, _ in group)
        changes = [int(p["net_change"]) for _, p, _ in group]
        losses = sum(-change for change in changes if change < 0)
        category = "large" if max(starts, losses) >= 50 else "mid" if starts >= 4 else "other"
        addresses = dict.fromkeys(p["address"] for _, p, _ in group if p["address"])
        matches = {other for _, _, key in group for other in matching[key] if other != project}
        projects.append(dict(year=year, project_id=project, address=" / ".join(addresses),
                             starts=starts, net_units=sum(changes), losses=losses, category=category,
                             source_rows=" ".join(str(row) for row, _, _ in group),
                             matching_project_ids=" ".join(sorted(matches))))
    return sorted(projects, key=lambda p: (p["year"], -p["starts"], int(p["project_id"])))


def by_year(projects):
    years = defaultdict(lambda: dict(net_units=0, net_units_large=0, mid_size_projects=0, mid_size_new_units=0))
    for p in projects:
        y = years[p["year"]]
        y["net_units"] += p["net_units"]
        if p["category"] == "large":
            y["net_units_large"] += p["net_units"]
        elif p["category"] == "mid":
            y["mid_size_projects"] += 1
            y["mid_size_new_units"] += p["starts"]
    return [dict(year=y, **years[y]) for y in sorted(years)]


def area_status(raw):
    """Positive reported gross area, without rounding or inferring residential area."""
    if not raw:
        return "missing"
    area = Decimal(raw)
    if not area.is_finite() or area < 0:
        raise ValueError(f"Invalid floor area {raw!r}")
    if area == 0:
        return "zero"
    if area < BINS.start * 1000:
        return "below_range"
    return "charted" if area < BINS.stop * 1000 else "above_range"


def construction_permits(permits, excluded):
    """One issued permit ID reporting positive proposed units per row.

    Several permits can describe one project and repeat its total proposed units.
    Keep the reported values and identify shared lots, never sum these units.
    """
    seen, lots, result = {}, defaultdict(list), []
    for row, p in enumerate(permits, 2):
        pid, units = p["id"], p["proposed_count_of_dwelling"]
        audit = dict(source=CONSTRUCTION, source_row=row, id=pid)
        if not pid.strip():
            excluded.append(dict(audit, reason="missing_id"))
            continue
        if pid in seen:
            if seen[pid] != p:
                raise ValueError(f"Conflicting records for permit ID {pid}")
            excluded.append(dict(audit, reason="duplicate_id"))
            continue
        seen[pid] = p
        if not units or int(units) == 0:
            excluded.append(dict(audit, reason="missing_units" if not units else "zero_units"))
            continue
        if int(units) < 0:
            raise ValueError(f"Invalid proposed dwelling count for permit ID {pid}")
        if not p["issue_date"] or not p["applicant_submit_date"]:
            excluded.append(dict(audit, reason="missing_issue_date" if not p["issue_date"] else "missing_application_date"))
            continue

        applied = datetime.fromisoformat(p["applicant_submit_date"]).date().isoformat()
        issued = datetime.fromisoformat(p["issue_date"]).date().isoformat()
        lot, area = p["mbl"], p["gross_square_footage"]
        if lot.strip():
            lots[lot].append(pid)
        result.append(dict(permit_id=pid, source_row=row, address=p["full_address"].split(", Cambridge")[0],
                           map_lot=lot, status=p["status"], applied=applied, issued=issued,
                           period="after" if applied >= REFORM else "before", proposed_units=int(units),
                           floor_area_sqft=area, area_status=area_status(area), stories=p["stories_above_grade"]))
    for p in result:
        others = [pid for pid in lots[p["map_lot"]] if pid != p["permit_id"]]
        p["other_permit_ids_on_lot"] = " ".join(sorted(others))
    return sorted(result, key=lambda p: (p["applied"], p["permit_id"]))


def sizes_by_period(permits):
    sizes = {k: dict(thousand=k) for k in BINS}
    coverage, nine = {}, {}
    for period in ("before", "after"):
        group = [p for p in permits if p["period"] == period]
        counts = Counter(p["area_status"] for p in group)
        bins = Counter(int(Decimal(p["floor_area_sqft"]) // 1000) for p in group if p["area_status"] == "charted")
        for k in sizes:
            sizes[k][period] = bins[k]
        applied, issued = [p["applied"] for p in group], [p["issued"] for p in group]
        coverage[period] = dict(
            permits=len(group), with_area=len(group) - counts["missing"] - counts["zero"],
            missing_area=counts["missing"], zero_area=counts["zero"], charted=counts["charted"],
            below_range=counts["below_range"], above_range=counts["above_range"],
            shared_lot=sum(bool(p["other_permit_ids_on_lot"]) for p in group),
            applied_from=min(applied, default=None), applied_to=max(applied, default=None),
            issued_from=min(issued, default=None), issued_to=max(issued, default=None))
        nine[period] = sum(p["proposed_units"] == 9 for p in group)
    return dict(sizes=list(sizes.values()), coverage=coverage, nine_units=nine)


def text(data):
    f = io.StringIO()
    writer = csv.DictWriter(f, data[0], lineterminator="\n")
    writer.writeheader()
    writer.writerows(data)
    return f.getvalue()


def outputs():
    excluded = []
    projects = projects_by_year(rows(HOUSING), excluded)
    years = by_year(projects)
    if not years or years[-1]["year"] != PARTIAL_YEAR:
        raise ValueError("Review housing year coverage before publishing this snapshot")
    fields = ("year", "project_id", "address", "starts", "net_units")
    mid = [{k: p[k] for k in fields} for p in projects if p["category"] == "mid"]
    permits = construction_permits(rows(CONSTRUCTION), excluded)
    page = dict(years=years, partial_year=PARTIAL_YEAR, mid_projects=mid, reform=REFORM, **sizes_by_period(permits))
    return {"permits-by-year.csv": text(years), "projects-by-year.csv": text(projects),
            "new-buildings.csv": text(permits), "exclusions.csv": text(excluded),
            "data.json": json.dumps(page, separators=(",", ":")) + "\n"}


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
