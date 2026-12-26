"""Compare the estimate with counts published by the City. build.py calls this; nothing here changes the estimate."""
import csv, json
from pathlib import Path

FOLDER = Path(__file__).resolve().parent / "validation"
# The west Cambridge Street memo lists these streets (page 2).
WEST_CAMBRIDGE_STREET = """Cambridge St|Quincy St|Fayette St;Quincy St|Kirkland St|Broadway;Prescott St|Cambridge St|Broadway;
Sumner Rd|Kirkland St|Cambridge St;Irving Ter;Felton St|Cambridge St|Broadway;Irving St|Kirkland St|Cambridge St;
Trowbridge St|Kirkland St|Cambridge St;Roberts Rd|Kirkland St|Cambridge St;Magnolia Ave;Ellery St|Cambridge St|Broadway;
Myrtle Ave;Line St|Kirkland St|Cambridge St;Hovey Ave;Dana St|Cambridge St|Broadway;Ellsworth Ave;Ellsworth Pk;
Greenough Ave;Leonard Ave;Highland Ave;Highland Pk;Marie Ave;Maple Ave;Fainwood Cir;Fayette St|Cambridge St|Broadway"""
BRATTLE = """Brattle St|Mason St|Eliot St;James St;Appian Way;Farwell Pl;Church St;Ash St|Brattle St|Mt Auburn St;
Hilliard St;Story St;Mason St;Palmer St"""
EAST_CAMBRIDGE_STREET = ["Oakland St", "Prospect St", "Tremont St", "Norfolk St", "Elm St", "Columbia St", "Windsor St", "Willow St"]
# id, label, date, City count, spaces left out here, role, note. FIRST_PASS holds the misses before the rules for bike
# lanes and metered blocks were corrected.
FIRST_PASS = {"pearl": -3.3, "central": 6.8, "garden": 10.7, "west-cambridge-st": -1.8, "first-original": -1.9, "first-west": -3.7,
              "east-cambridge-st": 16.0, "brattle": 67.5}
STUDIES = [
    ("pearl", "Pearl Street, Cambridgeport", "May 2014", 1348, 33, "Used to set the space length", "Loading zones and taxi stands left out"),
    ("central", "Central Square", "June 2023", 2288, 0, "Used to check the side rules", "The City total has no loading zones"),
    ("garden", "Garden Street", "March 2023", 717, 0, "Used to find and fix errors", "Permit and metered spaces only"),
    ("east-cambridge-st", "Cambridge Street, Oakland to Willow", "October 2024", 182, 20, "Used to find and fix errors", "Municipal Lot 11 (31 spaces) and loading zones left out"),
    ("brattle", "Brattle Street, Harvard Square", "March 2018", 156, 30, "Used to find and fix errors", "Loading is given only as 19% of spaces"),
    ("west-cambridge-st", "Cambridge Street, Quincy to Fayette", "March 2017", 971, 19, "Held out", "971 is the supply after a redesign: 1,065 surveyed, less 94 planned removals. Loading is given only as 2% of spaces"),
    ("first-original", "First Street garage area", "February 2019", 650, 18, "Held out", "Loading zones left out"),
    ("first-west", "East Cambridge west of Third", "April 2019", 351, 0, "Held out", ""),
]


def street_mask(city, text):
    np, mask = city.np, city.blank()
    for item in text.replace("\n", "").split(";"):
        street, *ends = item.split("|")
        if ends and ends[0].startswith("id:"):
            mask[np.isin(city.segment, [i for i, (row, _) in enumerate(city.segments) if row["ID"] == ends[0][3:]])] = True
            continue
        found = city.streets.resolve(street, ends[0], ends[1], None) if any(ends) else [(i, 0, 0) for i in city.streets.by_street[street]]
        if not found:
            raise ValueError(f"Cannot place {item}")
        mask[np.isin(city.segment, [i for i, _, _ in found])] = True
    return mask


def area(city, study):
    np, shapely = city.np, city.shapely
    if study in ("central", "first-original", "first-west"):
        outline = shapely.Polygon(json.loads((FOLDER / "areas.json").read_text())[study])
        points = city.curb - city.out * 3
        return np.column_stack([shapely.contains_xy(outline, points[:, side, 0], points[:, side, 1]) for side in (0, 1)])
    if study == "west-cambridge-st":
        return street_mask(city, WEST_CAMBRIDGE_STREET)
    if study == "brattle":
        return street_mask(city, BRATTLE)
    if study == "east-cambridge-st":
        main = street_mask(city, "Cambridge St|Oakland St|Willow St")
        spine = shapely.union_all([city.lines[i] for i in sorted(set(city.segment[main[:, 0]].tolist()))])
        near = shapely.dwithin(shapely.points(city.xy), spine, 175)
        names = {i for s in EAST_CAMBRIDGE_STREET for i in city.streets.by_street[s]}
        return main | (near & np.isin(city.segment, sorted(names)))[:, None]
    mask = city.blank()
    for row in counts(study):
        mask |= street_mask(city, "|".join(filter(None, (row["street"], row["from"], row["to"]))))
    return mask


def counts(study):
    with open(FOLDER / "counts.csv", newline="") as file:
        return [r for r in csv.DictReader(file) if r["study"] == study]


def studies(city):
    out = []
    for name, label, date, total, left_out, role, note in STUDIES:
        mask = area(city, name)
        ours = {s: int(sum(v.sum() for v in city.spaces(s, mask))) for s in ("low", "central", "high")}
        out.append(dict(id=name, area=label, date=date, published=total, compared=total - left_out, **ours,
                        miss_percent=round(100 * (ours["central"] / (total - left_out) - 1), 1),
                        first_pass_miss_percent=FIRST_PASS[name], role=role, note=note))
    return out


def blocks(city):
    """Street by street for the two studies that publish a table."""
    out = []
    for study in ("pearl", "garden"):
        for row in counts(study):
            mask = street_mask(city, "|".join(filter(None, (row["street"], row["from"], row["to"]))))
            out.append(dict(study=study, street=row["street"], start=row["from"], end=row["to"], city=int(row["spaces"]),
                            estimate=int(sum(v.sum() for v in city.spaces("central", mask)))))
    return out


def sample(city):
    """Evan Fields’s 100 random centerline points, hand labeled from imagery in 2023, against the same points here."""
    from build import SCENARIOS, forward, runs
    np, s = city.np, SCENARIOS["central"]
    usable, legal = city.blank(), city.allowed()[0] & ~city.taken & city.in_city
    for n, (r, k) in enumerate(city.index):
        use = legal[r, k]
        for flag in city.clear(n, s["corner"], s["crosswalk"]):
            use = use & ~flag
        for a, b in runs(use):
            if b - a + 2 >= s["space"]:
                usable[r[a:b], k[a:b]] = True
    loose = legal & city.edge & ~city.driveway
    tree = city.shapely.STRtree(city.shapely.points(city.xy))
    with open(FOLDER / "fields-points.csv", newline="") as file:
        rows = list(csv.DictReader(file))
    at = [int(tree.nearest(city.shapely.Point(*forward(float(r["lon"]), float(r["lat"]))))) for r in rows]
    theirs = np.array([int(r["lanes_excluding_meters"]) for r in rows])
    ours, relaxed = usable[at].sum(1), loose[at].sum(1)
    gap = ours - theirs
    return dict(points=len(rows), hand_labeled=round(float(theirs.mean()), 2), estimate=round(float(ours.mean()), 2),
                standard_error_of_gap=round(float(gap.std(ddof=1) / len(rows) ** .5), 3),
                estimate_without_corner_hydrant_bus_crosswalk_clearance=round(float(relaxed.mean()), 2),
                citywide_estimate=round(float(usable[city.in_city.any(1)].sum(1).mean()), 2))
