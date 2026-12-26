"""Compare mapped residential zoning envelopes, before site and project review."""
import argparse
from collections import defaultdict
import csv
import gzip
import hashlib
import json
from math import floor
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
TABLE = ROOT / "data/zoning-rules.csv"
PARCELS = ROOT / "data/cambridge-parcels-fy2027.csv"
OUTPUT = ROOT / "walk/envelopes.json.gz"
BUNDLE, WALK = ROOT / "walk/app.js", ROOT / "walk.html"
ORIGIN = (761000, 2963000)  # Same local origin as atlas.py

# The City's own copies. The last adopted change to housing limits was September 14, 2026.
CDD = "https://www.cambridgema.gov/-/media/Files/CDD/ZoningDevel/"
ORDINANCES = {
    "Ord. 2025-1": ("2025-02-10", "f7d2e7b815847b636ba4453644251883f9b40907f12c9c4585490d1da72f3651",
        "https://www.cambridgema.gov/~/media/files/cdd/zoningdevel/amendments/2024/multifamilyhousing/"
        "250210ord20251multifamilyhousingzoningpetitionpartoneordainedasamendedfeb102025final.pdf"),
    "Ord. 2025-16": ("2025-12-22", "060e84d26232292a343aee798d3714edc3fd828876fa1ec1fc77b69074277df8",
        CDD + "Amendments/2025/massave/251222,-d-,massachusettsavenuezoningordinance202516finalpublication.pdf"),
    "Ord. 2025-17": ("2026-01-26", "444fededaa03ed0772f03897cf88693b1c6489fac7199894bb66e39596ce1361",
        CDD + "Amendments/2025/cambridgest/260126_cambridgestreetzoningordinance202517finalpublication.pdf"),
    "Ord. 2026-05": ("2026-09-14", "36615ce009dc334a19ec442be38f00ff17c21a567957d032d009a13a9d8ebe9e",
        CDD + "Amendments/2026/activeusemassave/ord202605_massaveactiveusezoningpetition.pdf"),
    "Ord. 2026-06": ("2026-09-14", "ad9d4ca850f4062109db8bcf96b459c4ce63df49e487da2bc6f23023939baadf",
        CDD + "Amendments/2026/activeusecambridgest/ord202606_cambridgestreetactiveusezoningpetition.pdf"),
    # Codified text through Ord. 1397, read together with the amendments above.
    "Art. 14": ("2018", "7ae9af2d0be000d539915305b3d9c0cabacec2b53e69ac2b90eb79ecac0ace3c",
        CDD + "Ordinance/zo_article14_1397.pdf"),
    "Art. 15": ("2018", "24160ee36b8499d11256274b5728285638870b25a99db6935a18429189b7d71d",
        CDD + "Ordinance/zo_article15_1397.pdf"),
    "Art. 16": ("2018", "ad8da25985d1740ed9ab6df4287b357467720eaa14abedd3a159e6f4c7a9fd6c",
        CDD + "Ordinance/zo_article16_1397.pdf"),
    "Art. 17": ("2018", "fa4c2894ff9ee53747eb86f92340c0d364c23850dc69100b26665738fcf14e85",
        CDD + "Ordinance/zo_article17_1397.pdf"),
    "Art. 20": ("2018", "c223b533c9376c329c209d55205329c0c233334c282cbf21cc8c877aa6baf46b",
        CDD + "Ordinance/zo_article20_1397.pdf"),
}
FIELDS = ["district", "stories", "height_ft", "max_stories", "max_height_ft", "condition", "front_ft", "side_ft",
          "open_space_pct", "main_streets", "main_front_ft", "main_depth_ft", "main_stories", "main_height_ft",
          "step_backs", "inclusionary_above", "section", "sources", "effective", "not_drawn",
          "inclusionary_above_ft", "open_from_story", "open_at_pct", "public_from_story", "public_at_pct"]
CONDITIONS = {
    "inclusionary": "with inclusionary housing",
    "active": "with shops or other active uses on the ground floor",
    "active+inclusionary": "subject to separate active-use and inclusionary housing conditions",
}
INCLUSIONARY_LOT = 5000
ACTIVE, INCLUSIONARY = 1, 2

# Table 5-1 names on the left, map codes on the right.
CODES = {"Res.": "", "Office": "O-", "Bus.": "B", "Ind.": "I"}
CAM = "Cambridge St|North First St|Hampshire St|Monsignor OBrien Hwy|Prospect St"
CAM_STEPS = "Cambridge St/Hampshire St/Prospect St:75:14|Cambridge St/Hampshire St/Prospect St:100:44|" \
    "Monsignor OBrien Hwy/North First St:100:14|"
MAS = "Massachusetts Ave|Somerville Ave"
MAS_STEPS = "main:100:13|other:100:12|residence:75:15|residence:100:25"
CAM6 = dict(stories=6, height_ft=75, max_stories=6, max_height_ft=75, condition="active", front_ft=2, side_ft=5,
            open_space_pct=0, main_streets=CAM, main_front_ft=4, main_depth_ft=85, main_stories=3, main_height_ft=35, inclusionary_above=6,
            inclusionary_above_ft=75, section="17.704-17.705", sources="Ord. 2025-17|Ord. 2026-06")
MAS6 = dict(stories=6, height_ft=75, front_ft=2, side_ft=5, open_space_pct=0, main_streets=MAS, main_front_ft=0,
            main_depth_ft=85, inclusionary_above=7, inclusionary_above_ft=85,
            section="17.804-17.805", sources="Ord. 2025-16|Ord. 2026-05")
# Separate the active-use gate on a primary lot (main_stories, main_height_ft)
# from the inclusionary gate on every lot. §§17.704.2 and 17.804.2.
CAM_HIGH = dict(CAM6, condition="active+inclusionary", open_from_story=7, open_at_pct=15,
                public_from_story=9, public_at_pct=10)
MAS12 = dict(MAS6, stories=7, height_ft=85, max_stories=12, max_height_ft=145,
             condition="active+inclusionary", main_front_ft=3, main_stories=4, main_height_ft=45,
             step_backs=MAS_STEPS, open_from_story=9, open_at_pct=15, public_from_story=9, public_at_pct=10)
SPECIAL = "Art. 17|Ord. 2025-1"

# Districts read by hand from the sections named here. A name in first place inherits that row.
READ = {
    "CAM-6": (None, CAM6),
    "CAM-10": (None, dict(CAM_HIGH, max_stories=10, max_height_ft=120, front_ft=0, side_ft=0,
                          step_backs=CAM_STEPS + "other:100:10")),
    "CAM-12": (None, dict(CAM_HIGH, max_stories=12, max_height_ft=145,
                          step_backs=CAM_STEPS + "other:75:12|other:100:32|residence:75:15")),
    "MAS-6": (None, MAS6),
    "MAS-12": (None, dict(MAS12, main_stories=8, main_height_ft=100)),
    "MAS-12A": (None, MAS12),
    "MAS-18": (None, MAS12),  # 18/220 requires a Porter Square PUD permit
    "NP": ("C-1", dict(front_ft=10, side_ft=5, open_space_pct=20, section="16.42-16.44",
                       sources="Art. 16|Ord. 2025-1")),
    "SD-1": ("IA-1", dict(height_ft=85, main_streets="Monsignor OBrien Hwy", main_front_ft=3, section="17.11-17.13")),
    "SD-2": ("C-1", dict(section="17.21-17.24")),
    "SD-4": ("O-2", dict(section="17.41-17.42")),
    "SD-4A": ("O-2", dict(section="17.41-17.42")),
    "SD-5": ("O-2", dict(main_streets="Memorial Dr", main_front_ft=25, section="17.51-17.53")),
    "SD-7": ("BB", dict(section="17.71-17.73")),
    # Fort Washington Park limits every use within 100 feet to 45 feet.
    "SD-8": ("IA-1", dict(front_ft=5, step_backs="fort:45:100", section="17.81")),
    "SD-8A": ("C-1A", dict(step_backs="fort:45:100", section="17.82")),
    "SD-9": ("C-1", dict(section="17.91-17.94")),
    "SD-10(F)": ("C-1", dict(section="17.101-17.104")),
    "SD-10(H)": ("C-1", dict(section="17.101-17.104")),
    "SD-11": ("O-2", dict(main_streets="Memorial Dr", main_front_ft=25, section="17.201-17.203")),
    "SD-13": ("C-2", dict(section="17.401-17.403")),
    "SD-14": ("C-1", dict(open_space_pct=15, section="17.501-17.504")),
    "SD-15": ("IB", dict(section="17.601-17.604")),
    "OS": (None, dict(section="5.35", sources="Ord. 2025-1",
                      not_drawn="Housing is not allowed in the Open Space district.")),
    "SD-3": (None, dict(section="17.33", not_drawn="Yards here vary with the size and shape of the building.")),
    "SD-6": (None, dict(section="17.63", not_drawn="Height changes at a line that needs a survey to place.")),
    "SD-12": (None, dict(section="17.302-17.303", not_drawn="Yards and height change by street and by named lot.")),
    "MXD": (None, dict(section="14.30", sources="Art. 14|Ord. 2025-1", not_drawn="Buildings here follow a district-wide floor area plan.")),
    "ASD": (None, dict(section="14.30", sources="Art. 14|Ord. 2025-1", not_drawn="Buildings here follow a district-wide floor area plan.")),
    "CRDD": (None, dict(section="15.30", sources="Art. 15|Ord. 2025-1", not_drawn="Buildings here follow a district-wide floor area plan.")),
}

# Front yards that overlay districts add on particular streets (§§20.64.1, 20.84.3).
PARKWAYS = {"Concord Tpk", "Alewife Brook Pkwy", "Concord Ave", "Fresh Pond Pkwy"}
OVERLAY_YARDS = [("Parkway", PARKWAYS, 25), ("Memorial Drive", {"Memorial Dr"}, 25)]
FORT = "F_763147_2955203"
TRACK = {"PRIV_ROW", "RAIL_ROW", "WATER"}


def rows(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def table(text):
    """Read the residential columns of Table 5-1 from the ordained PDF's text."""
    larger = re.search(r"up to a maximum of 6 stories above grade\s+and 74 feet above grade", text)
    text = text[text.index("Table 5-1: Table of District"):text.index("FOOTNOTES TO THE TABLE")]
    found = {}
    for line in text.splitlines():
        m = re.match(r"\s*(Res\.|Office|Bus\.|Ind\.) ([A-C1-3][-0-9A-C]*)\s+(.+)", line)
        if not m:
            continue
        cells = re.sub(r"\s*\(\d+\)", "", m[3]).split()
        if m[1] == "Bus." and m[2] in ("B-1", "B-2"):
            cells.insert(0, "15%")  # Footnote 18
        cells = [0 if c == "none" else int(c.strip("%")) for c in cells[:5]]
        space, stories, height, front, side = cells
        if not (4 <= stories <= 10 and 45 <= height <= 120 and front <= 10 and side <= 5):
            raise SystemExit(f"Unexpected limits for {m[1]} {m[2]}. Review the ordinance text.")
        found[CODES[m[1]] + m[2]] = dict(
            stories=stories, height_ft=height, front_ft=front, side_ft=side, open_space_pct=space,
            section="5.30, Table 5-1", sources="Ord. 2025-1")
    if len(found) != 29 or not larger:
        raise SystemExit("Table 5-1 changed shape. Review the ordinance before updating.")
    return found


def fetch():
    """Download the ordinances and write data/zoning-rules.csv. Needs pdftotext from Poppler."""
    text = {}
    with tempfile.TemporaryDirectory() as folder:
        for name, (_, digest, url) in ORDINANCES.items():
            with urlopen(url, timeout=90) as res:
                data = res.read()
            if hashlib.sha256(data).hexdigest() != digest:
                raise SystemExit(f"{name} changed. Review the new text before updating the rules.")
            path = Path(folder) / "ordinance.pdf"
            path.write_bytes(data)
            text[name] = subprocess.run(["pdftotext", "-layout", str(path), "-"],
                                        check=True, capture_output=True).stdout.decode()
    rules = table(text["Ord. 2025-1"])
    # Footnote 2 raises housing in C-1, and the districts that follow it, on larger lots.
    rules["C-1"].update(max_stories=6, max_height_ft=74, condition="inclusionary")
    for code, (base, own) in READ.items():
        inherited = {**rules[base], "sources": SPECIAL} if base else {"sources": SPECIAL}
        rules[code] = {**inherited, **own}
    used = {z for p in rows(PARCELS) for z in p["all_base_zones"].split("|") if z}
    if used - set(rules):
        raise SystemExit(f"No rules for {sorted(used - set(rules))}")
    with TABLE.open("w", encoding="utf-8", newline="") as stream:
        out = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        out.writeheader()
        for code in sorted(used):
            rule = rules[code]
            when = max(ORDINANCES[s][0] for s in rule["sources"].split("|"))
            out.writerow(dict(rule, district=code, effective=when))


def load():
    """Read the rules, with numbers as numbers and lists split."""
    rules = {}
    for row in rows(TABLE):
        rule = {k: int(v) if v.isdigit() else v for k, v in row.items()}
        rule["main_streets"] = set(filter(None, row["main_streets"].split("|")))
        rule["step_backs"] = [(kind, int(above), int(back)) for kind, above, back in
                              (s.split(":") for s in row["step_backs"].split("|") if s)]
        rules[row["district"]] = rule
    return rules


def lot_area(mapped, reported):
    """Conservative §5.40(2) screen when two positive area sources disagree."""
    return min(mapped, reported) if reported > 0 else mapped


def tiers(rule, on_main, area):
    """[stories, feet, conditions, open %, public %] at each height gate.

    Conditions: 1 active use, 2 inclusionary, 3 both. A project can still trigger
    §11.203 by its size even where an extra-height condition does not apply.
    """
    base = rule["stories"], rule["height_ft"]
    top = rule["max_stories"], rule["max_height_ft"]
    if not rule["condition"] or (rule["condition"] == "inclusionary" and area < INCLUSIONARY_LOT):
        top = base
    gates = []
    if on_main and rule["main_height_ft"]:
        gates.append((rule["main_stories"], rule["main_height_ft"], ACTIVE))
    if rule["inclusionary_above"]:
        gates.append((rule["inclusionary_above"], rule["inclusionary_above_ft"], INCLUSIONARY))
    elif rule["condition"] == "inclusionary":
        gates.append((*base, INCLUSIONARY))

    stops = {top} | {(n, h) for n, h, _ in gates if n < top[0] and h < top[1]}
    result = []
    for stories, feet in sorted(stops):
        mask = sum(flag for n, h, flag in gates if stories > n or feet > h)
        space = rule["open_space_pct"]
        public = 0
        if rule["open_from_story"] and stories >= rule["open_from_story"]:
            space = rule["open_at_pct"]
        if rule["public_from_story"] and stories >= rule["public_from_story"]:
            public = rule["public_at_pct"]
        result.append([stories, feet, mask, space, public])
    return result


def limits(rule, on_main, lot_area):
    """The ordinary ceiling and the upper ceiling, if different."""
    levels = tiers(rule, on_main, lot_area)
    return levels[0][:2], levels[-1][:2] if len(levels) > 1 else None


def frontage(shp, lots, kinds, streets, names):
    """Find street-facing exterior segments, retaining the real corner endpoints.

    Use Every Lot's direction and distance tests and exclude sight lines blocked
    by another lot. Test private ways separately. Classifying each short edge
    instead of buffering away its ends avoids shaving feet off true frontage.
    """
    from lots.geometry import nearest_street
    tree, road = shp.STRtree(lots), shp.STRtree(streets)
    named = list(zip(names, streets))
    segments = defaultdict(list)
    for name, geom in named:
        segments[name].append(geom)
    street_lines = {name: shp.MultiLineString(lines) for name, lines in segments.items()}
    result = []
    for i, lot in enumerate(lots):
        if kinds[i] in TRACK:
            result.append(None)
            continue
        near = [j for j in tree.query(lot, predicate="dwithin", distance=0.15) if j != i]
        # Vertically stacked assessor polygons need separate review.
        near = [j for j in near if shp.area(shp.intersection(lots[j], lot)) < 0.5 * min(lot.area, lots[j].area)]
        beside = shp.union_all([lots[j] for j in near if kinds[j] not in TRACK])
        ways = [j for j in near if kinds[j] == "PRIV_ROW"]
        block = shp.union_all([shp.buffer(lot, -1), shp.buffer(beside, -1)])
        fronts, sides = defaultdict(list), []
        for part in shp.get_parts(shp.orient_polygons(lot)):
            if part.geom_type != "Polygon":
                continue
            sides.extend(part.interiors)
            xy = shp.get_coordinates(shp.segmentize(part.exterior, 10))
            for a, b in zip(xy, xy[1:]):
                piece = shp.LineString([a, b])
                if piece.length < .01:
                    continue
                mid = piece.centroid
                if not beside.is_empty and beside.distance(mid) <= .15:
                    sides.append(piece)
                    continue
                name, _ = nearest_street(piece, named, road)
                if name and not shp.intersects(shp.shortest_line(mid, street_lines[name]), block):
                    fronts[name].append(piece)
                    continue
                way = next((j for j in ways if lots[j].distance(mid) <= .15), None)
                if way is None:
                    sides.append(piece)
                else:
                    fronts[f"Private way {way}"].append(piece)
        merged = {}
        for name, parts in fronts.items():
            line = shp.line_merge(shp.union_all(parts))
            if line.length >= 4:  # Ignore tiny chamfers, as in lots.geometry.
                merged[name] = line
            else:
                sides.extend(parts)
        result.append((merged, shp.line_merge(shp.union_all(sides))))
    return result


def street_length(shp, fronts):
    """§5.21.2. Require a continuous run on one street, rounded down for the screen."""
    return floor(max((part.length for line in fronts.values() for part in shp.get_parts(line)), default=0))


def c2a_space(shp, lot, fronts, bordering, opposite, roads):
    """§5.40(10). Test contact and directly facing lots across a named way.

    Without a mapped centerline or with partial alignment, verify by survey.
    """
    result = 10
    for pct, boundary in bordering.items():
        if lot.boundary.intersection(boundary).length >= 1:
            result = max(result, pct)
    for name, line in fronts.items():
        if name not in roads:
            continue
        for other, pct in opposite.get(name, ()):
            if pct <= result or other.distance(line) > 160:
                continue
            small, large = sorted((line, other), key=lambda x: x.length)
            between = shp.shortest_line(small.interpolate(.5, normalized=True), large)
            if between.crosses(roads[name]):
                result = pct
    return result


def slabs(shp, piece, rule, fronts, sides, overlays, residence, fort, lot_area, nearby=None):
    """Stack the volumes left on one district's piece of a lot after its yards and step-backs."""
    main = [line for name, line in sorted(fronts.items()) if name in rule["main_streets"]]
    corridor = rule["district"].startswith(("CAM-", "MAS-"))
    levels = tiers(rule, bool(main), lot_area)
    base, more = levels[0][:2], levels[-1][:2] if len(levels) > 1 else None
    for name, line in fronts.items():
        yard = rule["main_front_ft"] if name in rule["main_streets"] else rule["front_ft"]
        for overlay, streets, feet in OVERLAY_YARDS:
            applies = name in streets or (overlay == "Parkway" and len(fronts) == 1)
            if applies and any(overlay in o for o in overlays):
                yard = max(yard, feet)
        if (not yard and any("Prospect Street" in o for o in overlays)
                and (name == "Prospect St" or rule["district"].startswith(("BA", "BB")))):
            yard = 3  # §20.204.31
        if yard:
            piece = shp.difference(piece, shp.buffer(line, yard))
    if rule["side_ft"] and not sides.is_empty:
        # §§17.705.2.4 and 17.805.2.4. The 85 ft test selects *lot-line
        # portions* before applying a perpendicular setback from those lines.
        if main and rule["main_depth_ft"]:
            for line in main:
                shallow = shp.buffer(line, rule["main_depth_ft"], cap_style="square")
                sides = shp.difference(sides, shallow)
        if not sides.is_empty:
            piece = shp.difference(piece, shp.buffer(sides, rule["side_ft"], cap_style="flat"))

    # Non-abutters: retain the lower height inside the mapped 50 ft band.
    # A site subdivided since 27 April 2026 may be restricted more broadly.
    band = None
    if not main and nearby is not None and rule["main_height_ft"]:
        hit = sorted(nearby.query(piece, predicate="dwithin", distance=50))
        if hit:
            band = shp.buffer(shp.union_all(nearby.geometries[hit]), 50)
            if piece.intersection(band).area < 0.01:
                band = None

    def line_for(kind):
        if kind == "residence":
            return residence
        if kind == "fort":
            return fort
        chosen = [line for name, line in fronts.items() if name in kind.split("/")
                  or kind == ("main" if name in rule["main_streets"] else "other")]
        return shp.union_all(chosen) if chosen else None

    top = (more or base)[1]
    cuts = {r[1] for r in levels} | {above for _, above, _ in rule["step_backs"] if above < top}
    if band is not None:
        cuts.add(rule["main_height_ft"])
    stack, floor = [], 0
    for cut in sorted(cuts):
        shape = piece
        if band is not None and floor >= rule["main_height_ft"]:
            shape = shp.difference(shape, band)
        for kind, above, back in rule["step_backs"]:
            line = line_for(kind)
            if above <= floor and line is not None:
                shape = shp.difference(shape, shp.buffer(line, back))
        # Leave out entire components that cannot contain a 10 ft diameter
        # circle. This drawing heuristic is not a statutory minimum lot width.
        parts = [p for p in shp.get_parts(shape) if p.geom_type == "Polygon" and not shp.buffer(p, -5).is_empty]
        if not parts:
            break
        outline = [[ring(r) for r in (p.exterior, *p.interiors)] for p in shp.normalize(shp.simplify(parts, 0.1))]
        if stack and stack[-1][2] == outline and not any(floor == level[1] for level in levels):
            stack[-1][0] = cut
        else:
            stack.append([cut, int(floor >= base[1]), outline])
        floor = cut
    for upper, lower in zip(stack[:0:-1], stack[-2::-1]):
        if upper[2] == lower[2]:
            upper[2] = 0  # Same outline as the volume below
    position = ("front" if main else "near" if band is not None else "") if corridor else ""
    primary_lines = [flat(shp.simplify(segment, .01).coords)
                     for line in main for segment in shp.get_parts(line)] if corridor else []
    return base, more, stack, levels, position, primary_lines


def ring(line):
    return flat(line.coords[:-1])


def flat(xy):
    return [n for x, y in xy for n in (round((x - ORIGIN[0]) * 10), round((y - ORIGIN[1]) * 10))]


def make():
    import build
    import streets
    shp = build.shp
    rules = load()
    parcels, lots, _ = build.read(build.P, ["LOC_ID", "POLY_TYPE"])
    zones, areas, _ = build.read(build.Z, ["ZONE_TYPE"])
    details = {p["loc_id"]: p for p in rows(PARCELS)}
    path = streets.source(build.SOURCES, "TRANS_Centerlines", True)
    found = [(shp.LineString(line), record["Street"] or "Unnamed way")
             for record, line_shape in streets.read(path, ["Street"], defaultdict(int))
             for line in streets.lines(line_shape)]
    roads, names = zip(*found)
    types = {o["Name"]: o["Type"] for o in build.read(build.O, ["Name", "Type"])[0]}
    fronts = frontage(shp, lots, [p["POLY_TYPE"] for p in parcels], list(roads), names)
    homes = [g for z, g in zip(zones, areas) if z["ZONE_TYPE"].startswith("C-")]
    residence = shp.union_all(homes)
    # District-edge controls apply at a boundary adjoining a Residence
    # district. Avoid treating an unrelated nearby polygon as that boundary.
    edge = {}
    for code in ("CAM-12", "MAS-12", "MAS-12A", "MAS-18"):
        district = shp.union_all([g for z, g in zip(zones, areas) if z["ZONE_TYPE"] == code])
        edge[code] = district.boundary.intersection(residence.boundary)
    # Use street lines of mapped lots, rather than a street centerline, for
    # the special height rule on non-abutters near primary streets.
    corridors = {}
    for family, names_in_family in (("CAM", CAM), ("MAS", MAS)):
        primary = set(names_in_family.split("|"))
        corridors[family] = shp.STRtree([line for entry in fronts if entry
                                         for name, line in entry[0].items() if name in primary])
    bordering = {pct: shp.buffer(shp.union_all([g for z, g in zip(zones, areas) if z["ZONE_TYPE"] in codes]), .15)
                 for pct, codes in ((30, {"C-1"}), (15, {"C-2", "C-2B"}))}
    opposite, center = defaultdict(list), defaultdict(list)
    for p, entry in zip(parcels, fronts):
        if entry:
            code = details[p["LOC_ID"]]["largest_base_zone"]
            if code in {"C-1", "C-2", "C-2B"}:
                for name, line in entry[0].items():
                    opposite[name].append((line, rules[code]["open_space_pct"]))
    for name, geom in zip(names, roads):
        center[name].append(geom)
    center = {name: shp.MultiLineString(lines) for name, lines in center.items()}
    fort = lots[[p["LOC_ID"] for p in parcels].index(FORT)]
    result = {}
    for i, hits in enumerate(build.cross(lots, areas)):
        loc = parcels[i]["LOC_ID"]
        p = details[loc]
        if fronts[i] is None:
            continue
        pieces = defaultdict(list)
        for j, geom, _ in hits:
            pieces[zones[j]["ZONE_TYPE"]].append(geom)
        pieces = {k: shp.union_all(v) for k, v in pieces.items()}
        streets_here, sides = fronts[i]
        overlays = [o for o in p["overlay_names"].split("|") if o]
        area = lot_area(lots[i].area, float(p["cdd_land_area_sqft"] or 0))
        parts = []
        for code, piece in sorted(pieces.items(), key=lambda kv: (-kv[1].area, kv[0])):
            # Match the parcel and Every Lot reporting threshold. This is a
            # geometry tolerance, not a legal extension of one zoning district.
            if code not in p["screened_base_zones"].split("|"):
                continue
            rule = rules[code]
            if rule["not_drawn"]:
                parts.append([code])
            else:
                if code == "C-2A":
                    space = c2a_space(shp, lots[i], streets_here, bordering, opposite, center)
                    rule = dict(rule, open_space_pct=space)
                parts.append([code, *slabs(shp, piece, rule, streets_here, sides, overlays,
                                           edge.get(code), fort, area, corridors.get(code[:3]))])
        length = street_length(shp, streets_here)
        extra = [o for o in overlays if types.get(o) != "Institutional" and "Basement" not in o]
        extra += [o for o in p["pud_field_values"].split("|") if o and o not in extra]
        result[loc] = [parts, length, extra]
    return result


def pack(lots):
    """Join the lots with the wording and sources the viewer shows."""
    rules = {}
    for code, r in load().items():
        rules[code] = [CONDITIONS.get(r["condition"], ""), r["front_ft"], r["main_front_ft"] if r["main_streets"] else "",
                       r["side_ft"], r["main_depth_ft"], r["open_space_pct"], r["section"], r["effective"],
                       [[s, ORDINANCES[s][2]] for s in r["sources"].split("|")], r["not_drawn"], r["inclusionary_above"]]
    through = max(when for when, _, _ in ORDINANCES.values())
    return dict(through=through, rules=rules, table=hashlib.sha256(TABLE.read_bytes()).hexdigest(), lots=lots)


def embed(write=True):
    """Place the current file's version in the built walk, as addresses.py does. Return stale file names."""
    stale = []

    def put(path, pattern, value):
        old = path.read_bytes()
        new, n = re.subn(pattern, lambda m: m[1] + value.encode(), old)
        if n != 1:
            raise SystemExit(f"Expected one envelope reference in {path.name}, found {n}")
        if new != old:
            stale.append(path.name)
            if write:
                path.write_bytes(new)

    put(BUNDLE, rb"(envelopes\.json\.gz\?v=)[0-9a-f]{12}", hashlib.sha256(OUTPUT.read_bytes()).hexdigest()[:12])
    put(WALK, rb"(walk/app\.js\?v=)[0-9a-f]{10}", hashlib.sha256(BUNDLE.read_bytes()).hexdigest()[:10])
    return stale


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Read data/zoning-rules.csv from the City's ordinances first")
    parser.add_argument("--check", action="store_true", help="Compare the viewer files with the rules table. Write nothing")
    args = parser.parse_args()
    if args.fetch and args.check:
        parser.error("Choose --fetch or --check")
    if args.fetch:
        fetch()
    current = json.loads(gzip.decompress(OUTPUT.read_bytes())) if OUTPUT.is_file() else None
    if args.check:
        stale = embed(write=False) if current and pack(current["lots"]) == current else [OUTPUT.name]
        if stale:
            raise SystemExit(f"Stale: {', '.join(stale)}. Run python3 envelopes.py")
    else:
        raw = json.dumps(pack(make()), separators=(",", ":"), ensure_ascii=False).encode()
        # Compressed bytes vary between zlib versions. Keep the file when its contents match.
        if json.loads(raw) != current:
            OUTPUT.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
            current = json.loads(raw)
        if b"envelopes.json.gz" in BUNDLE.read_bytes():
            embed()
    drawn = sum(any(len(part) > 1 and part[3] for part in lot[0]) for lot in current["lots"].values())
    print(f"{len(current['rules'])} districts. Envelopes for {drawn} of {len(current['lots'])} lots.")


if __name__ == "__main__":
    main()
