"""Cambridge project-dependent screens, November 2026 supplement 9.

Existing conditions cannot establish a permit trigger. evaluate() shows benchmarks
for a new project and separate, matched DPW data. The calculation helpers accept
project facts (including all qualifying lots and phases), not tax records.
See SITE.md for sources, units, assumptions, exclusions and reproduction.
"""

from collections import Counter, defaultdict
import csv
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from functools import cache
import hashlib
import html
import io
import json
from math import isfinite
import re
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
FLOOD_URL = (
    "https://www.cambridgema.gov/-/media/files/publicworksdepartment/stormwatermanagement/"
    "floodviewerupdate2025/fv2025_parcels_final20251104.pdf"
)
FLOOD_SHA256 = "d81776a981507de557aa6cbde360c7e7d07bb7dec869da1c4e8158ee2cba6e2c"
FLOOD_COLUMNS = ["parcel_globalid", "ml", "pdf_page", "ltfe10_ft", "ltfe1_ft", "fema100_ft"]
CDD_CLIMATE = "https://www.cambridgema.gov/cdd/zoninganddevelopment/sustainabledevelopment/climateresiliencezoning"


def _flood_rows(text):
    """Fail closed on changes to the PDF layout, row counts or 2070 maxima."""
    pages = text.rstrip("\f\n").split("\f")
    if len(pages) != 241 or "Promulgated November 4, 2025" not in pages[0]:
        raise ValueError("Unexpected FloodViewer version or length")
    for page, data in enumerate(pages[1:], 2):
        lines = [line.split() for line in data.splitlines() if line.strip()]
        header = " ".join(lines[1])
        if ("10% LTFE 1% LTFE" not in header or
                f"Page {page - 1} of 240" not in " ".join(lines[-1]) or
                len(lines[3:-1]) != (54 if page < 241 else 47)):
            raise ValueError(f"Unexpected header or row count on PDF page {page}")
        for row in lines[3:-1]:
            ml = row[0]
            address = " ".join(row[1:-16])
            # Two ground elevations, six rain, four coastal, two FEMA, two LTFE.
            values = [None if v == "N/A" else Decimal(v) for v in row[-16:]]
            for rain, coast, result in [(4, 9, 14), (7, 11, 15)]:
                candidates = [v for v in (values[rain], values[coast]) if v is not None]
                if max(candidates, default=None) != values[result]:
                    raise ValueError(f"Inconsistent LTFE on PDF page {page} for {ml}")
            yield ml, address, page, values[14], values[15], values[12]


def flood_csv(pdf):
    """Produce a snapshot-specific crosswalk. Only this step needs pdftotext."""
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != FLOOD_SHA256:
        raise ValueError("Recheck the new source before changing the FloodViewer digest")
    text = subprocess.check_output(["pdftotext", "-layout", str(pdf), "-"], encoding="utf-8")
    lookup = defaultdict(list)
    for ml, *row in _flood_rows(text):
        lookup[ml].append(row)
    with (HERE.parent / "data/cambridge-parcels-fy2027.csv").open(encoding="utf-8") as f:
        parcels = list(csv.DictReader(f))
    counts = Counter(r["ml"] for r in parcels)
    aliases = defaultdict(set)
    with (HERE.parent / "data/addresses.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            aliases[r["maplot"]].add(r["full_addr"])
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(FLOOD_COLUMNS)
    for r in parcels:
        ml = r["ml"]
        if "nonstandard_ml" in r["flags"] or counts[ml] != 1 or len(lookup[ml]) != 1:
            continue
        (address, *values), = lookup[ml]
        if address and (address == r["cdd_address"] or address in aliases[ml]):
            writer.writerow([r["parcel_globalid"], ml, *values])
    return out.getvalue()



# Public City selections retrieved December 25, 2026. See SITE.md.
DATA_API = "https://data.cambridgema.gov/resource/"
BOARD_URL = "https://www.cambridgema.gov/specialpermits?viewAll=true"
PROJECTS = {
    "log": ("p7te-amec", "project_id,address,map_lot,status,year_complete",
            "96ed8292a0d43f3694a166a4eb279a5dee3ea76addfcd65d93bb34f8f4b88de6"),
    "article22": ("ay64-ymwq", "gb_id,primary_address,pro_type,pro_stg,year_complete,"
                  "approval_type,gfa,residential_units,pb",
                  "2a03ed802df0fb1c2a86e2c60b3b05153a5f979a941ee811f6e79ed14639acc5"),
}
SUFFIXES = {"drive": "dr", "street": "st", "avenue": "ave", "lane": "ln", "road": "rd",
            "square": "sq", "parkway": "pkwy", "court": "ct", "terrace": "ter", "place": "pl",
            "circle": "cir", "boulevard": "blvd", "highway": "hwy", "turnpike": "tpke"}


def _address(s):
    parts = s.casefold().rstrip(". ").split()
    if not parts:
        return ""
    parts[-1] = SUFFIXES.get(parts[-1], parts[-1])
    return " ".join(parts)


def _board_entries(index):
    pattern = (r'title="Case #"><a [^>]*href="/specialpermits/([a-z0-9]+)">([^<]+)</a></td>\s*'
               r'<td [^>]*title="Location">([^<]*)[^\n]*\s*<td [^>]*title="Status">([^<]*)')
    entries = sorted(re.findall(pattern, index.read_text(encoding="utf-8")))
    digest = hashlib.sha256(json.dumps(entries).encode()).hexdigest()
    if digest != "9dd5f559127a2d02b7fc50d84e0e8133421b19fbf2ba4238440a7f2bcd1ad7da":
        raise ValueError("Review changed Planning Board case index before rebuilding")
    return entries


BZA_HISTORY = "plan_number,full_address,applicant_submit_date,decision_date,application_type,application_status"
BZA = {
    "opengov": ("urfm-usws", "id,full_address,applicant_submit_date,application_status,"
                "decision_appealed_to_court,appeal_to_isd_decision,variance_board_of_appeals,"
                "board_of_appeals_special_permit",
                "e9f344f5c158deb4c13a596a9eefb0199dffa173fa946de2bd5847b63e51cb59"),
    "energov": ("hywr-5av2", BZA_HISTORY,
                "c4069e7927de6cd0d0cf00ad12bfdf00f18940dc9e5a2589217a80475d0541b6"),
    "legacy": ("mytq-5qzr", BZA_HISTORY,
               "e750277d60c8466b308c24e3c054c645728dc6033d9e9ebcc509443f783a7d38"),
}


def source_urls():
    """Exact inputs in the order expected by the CLI, including sort order."""
    yield "flood.pdf", FLOOD_URL
    for name, (dataset, fields, _) in (PROJECTS | BZA).items():
        if name == "opengov":
            yield "board.html", BOARD_URL
        order = {"log": "project_id,map_lot", "article22": "gb_id", "opengov": "id"}.get(
            name, "plan_number,full_address,application_type")
        yield name + ".csv", f"{DATA_API}{dataset}.csv?$select={fields}&$order={order}&$limit=50000"


def _bza_leads(paths, ids, aliases):
    # The 2020 sources overlap. Stop for examination if both have an entry
    # for the same property address and filing date. Keep each other case.
    seen = {}
    for source, path in zip(BZA, paths, strict=True):
        if hashlib.sha256(path.read_bytes()).hexdigest() != BZA[source][2]:
            raise ValueError(f"Review changed data for {source} before rebuilding")
        with path.open(encoding="utf-8") as f:
            for r in csv.DictReader(f):
                num = r.get("plan_number") or r.get("id")
                if not num or not re.fullmatch(r"[A-Za-z0-9-]+", num):
                    continue  # No guessing corrupted legacy IDs in scientific notation.
                addr = re.sub(r", Cambridge, MA \d{5}$", "", r["full_address"], flags=re.I)
                unit = re.search(r", Unit [A-Za-z0-9-]+$", addr, flags=re.I)
                addr = _address(addr[:unit.start()] if unit else addr)
                if not addr or not addr[0].isdigit() or len(aliases[addr]) != 1:
                    continue
                ml, = aliases[addr]
                if ml not in ids:
                    continue
                filed = r["applicant_submit_date"][:10]
                if filed and seen.setdefault((addr, filed), source) != source:
                    raise ValueError("Potential duplicate BZA case across feeds")
                if source == "opengov":
                    labels = []
                    if r["variance_board_of_appeals"] == "Yes":
                        labels.append("Variance")
                    if r["board_of_appeals_special_permit"] == "Yes":
                        labels.append("Special Permit")
                    if r["appeal_to_isd_decision"] == "true":
                        labels.append("Appeal")
                    kind = "/".join(labels) or "Request"
                else:
                    kind = r["application_type"]
                caution = ("unit " if unit else "") + ("appeal" if r.get("decision_appealed_to_court") == "true" else "")
                yield (ids[ml], ml, source, num, r["application_status"], filed[:4], kind, caution.strip())


def _bza_record(r):
    dataset, fields, _ = BZA[r["source"]]
    num = r["record"]
    current = r["source"] == "opengov"
    url = f"{DATA_API}{dataset}.json?{fields.split(',')[0]}={num}&$select={fields}"
    number = f"BZA-{num}" if current else num
    filed = "Filed " + r["year"] if r["year"] else "Date missing"
    note = "Unit address matched to this parcel." if "unit" in r["case"] else "Address match only."
    if "appeal" in r["case"]:
        note += " Court appeal flagged."
    return _check("bza", "BZA · " + r["path"], number, r["stage"] or "Outcome unavailable",
                  note + " Check the written decision, plans, appeals and expiration. A recorded result "
                  "may concern different work or a former building.",
                  f"ISD · {filed} · §10.10", 184, url=url)


def projects_csv(log, article22, board, *bza_paths):
    """Match project *leads* without inferring building identity or permits."""
    with (HERE.parent / "data/cambridge-parcels-fy2027.csv").open(encoding="utf-8") as f:
        parcels = list(csv.DictReader(f))
    counts = Counter(r["ml"] for r in parcels)
    aliases = defaultdict(set)
    for r in parcels:
        aliases[_address(r["cdd_address"])].add(r["ml"])
    with (HERE.parent / "data/addresses.csv").open(encoding="utf-8") as f:
        for r in csv.DictReader(f):
            aliases[_address(r["full_addr"])].add(r["maplot"])
    ids = {r["ml"]: r["parcel_globalid"] for r in parcels if counts[r["ml"]] == 1
           and "nonstandard_ml" not in r["flags"]}
    leads = set(_bza_leads(bza_paths, ids, aliases))
    for slug, num, location, status in _board_entries(board):
        addr = _address(html.unescape(location))
        if addr and addr[0].isdigit() and len(aliases[addr]) == 1:
            ml, = aliases[addr]
            if ml in ids:
                leads.add((ids[ml], ml, "board", slug, status, "", "", num))
    for source, path in [("log", log), ("article22", article22)]:
        if hashlib.sha256(path.read_bytes()).hexdigest() != PROJECTS[source][2]:
            raise ValueError(f"Review changed data for {source} before rebuilding")
        with path.open(encoding="utf-8") as f:
            for r in csv.DictReader(f):
                addr = _address(r.get("address") or r.get("primary_address") or "")
                if not addr:
                    continue
                if source == "log":
                    ml = r["map_lot"].strip()
                    if ml not in aliases[addr]:
                        continue
                    num, status = r["project_id"], r["status"]
                else:
                    if len(aliases[addr]) != 1:
                        continue
                    ml, = aliases[addr]
                    num, status = r["gb_id"], r["pro_stg"]
                if ml in ids:
                    leads.add((ids[ml], ml, source, num, status, r["year_complete"],
                               r.get("approval_type", ""), r.get("pb", "")))
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["parcel_globalid", "ml", "source", "record", "stage", "year", "path", "case"])
    writer.writerows(sorted(leads))
    return out.getvalue()


@cache
def _project_table():
    leads = defaultdict(list)
    with (HERE / "projects.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            leads[(row["parcel_globalid"], row["ml"])].append(row)
    return leads


def _project_leads(p):
    records = _project_table().get((p.get("gid"), p.get("ml")), [])
    for r in sorted(records, key=lambda row: row["year"], reverse=True):
        source, num = r["source"], r["record"]
        if source in BZA:
            yield _bza_record(r)
            continue
        if source == "board":
            yield _check("planning-board", "Planning Board file", r["case"], r["stage"],
                         "The City case index lists this address. Check plans, decisions and amendments "
                         "for the work covered, affected lots and any conditions still in force.",
                         "Planning Board · §10.40", 189, url=f"https://www.cambridgema.gov/specialpermits/{num}")
            continue
        dataset, selection, _ = PROJECTS[source]
        url = f"{DATA_API}{dataset}.json?{selection.split(',')[0]}={num}&$select={selection}"
        stage = (r["stage"] + " " + r["year"]).strip()
        if source == "log":
            yield _check("development-log", "Development Log", f"Project {num}", stage,
                         "November 2026 log. The project lists this map-lot and a matching address. "
                         "Verify the project boundary, stage and actual decision before relying on the record.",
                         "CDD · Development Log", 173, url=url)
        else:
            case = (" · " + r["case"]) if r["case"] else ""
            path = (r["path"] + ". ") if r["path"] else ""
            yield _check("article-22", "Green building record", f"Project {num}{case}", stage,
                         path + "December 2026 City list. Address match only. Check the application and "
                         "project boundaries. This record does not establish certification.",
                         "CDD · §22.20", 597, url=url)


@cache
def _flood_table():
    with (HERE / "flood.csv").open(encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != FLOOD_COLUMNS:
            raise ValueError("Unexpected flood.csv header")
        return {(r["parcel_globalid"], r["ml"]): r for r in reader}


def cool_target(area, open_required_pct):
    """§22.94.1. Total required open space, not private or observed space."""
    if area is None or open_required_pct is None:
        return None
    if not isfinite(area) or area <= 0 or not 0 <= open_required_pct <= 100:
        raise ValueError("Check lot area and required open space percentage")
    return area * max(20, open_required_pct) / 100


def _check(key, label, actual, required, detail, cite, page, *, url=None, status="info"):
    row = dict(key=key, label=label, status=status, actual=actual,
               required=required, detail=detail, cite=cite, page=page)
    if url:
        row["url"] = url
    return row


def _flood_checks(p):
    record = _flood_table().get((p.get("gid"), p.get("ml")))
    trigger = ("Check new foundations for new buildings or additions increasing the footprint by "
               "at least 50%, Green Building Projects and the flood-based exemption for below-grade space.")
    if record is None:
        yield _check("flood", "Flood elevations", "Unmatched", "Check DPW map",
                     "No unique parcel and address match. " + trigger,
                     "§§5.16, 5.25.2, 22.82–85", 613, url="https://www.cambridgema.gov/services/floodmap")
        return

    url = FLOOD_URL + "#page=" + record["pdf_page"]
    ten = record["ltfe10_ft"] or "N/A"
    one = record["ltfe1_ft"] or "N/A"
    if ten == one == "N/A":
        actual = "Both N/A"
        detail = ("DPW lists neither 2070 flood elevation on this parcel. Other flood risks remain. "
                  "Verify current parcel boundaries and the applicable map. ")
    else:
        actual = f"10% · {ten}  /  1% · {one}"
        detail = ("2070 annual chances and elevations in feet above Cambridge City Base. For covered work, "
                  "protect occupiable space to the 10% level and residential living space and critical "
                  "equipment to the 1% level. Check floor levels, barriers, recovery and small entry exceptions. ")
    yield _check("flood", "Long-term flood elevations", actual, "DPW · 2025", detail + trigger,
                 "§§5.16, 5.25.2, 22.82–85", 614, url=url)
    if record["fema100_ft"]:
        yield _check("floodplain", "Floodplain overlay", "FEMA 100-year entry", "Check work area",
                     "Confirm the site against the July 8, 2025 FEMA map, study and any map amendments. "
                     "Development inside the district needs a Floodplain Administrator permit, even for "
                     "paving or fences. This is separate from the 2070 projections.",
                     "§§20.72–75", 505, url=url, status="review")



# Project inputs below must be supplied or derived for a specific proposal.
# Numeric equality matters at several different boundaries.
def inclusionary_threshold(units, residential_gfa, *, voluntary=False, approved_aho=False):
    """Art. 2 and §§11.203.1, 11.207.3(e), for a qualifying housing proposal today."""
    if approved_aho:
        return False
    if units is not None and (units < 0 or units != int(units)):
        raise ValueError("Use a nonnegative whole unit count")
    if residential_gfa is not None and residential_gfa < 0:
        raise ValueError("Use nonnegative residential GFA")
    if voluntary or (units is not None and units >= 10) or (residential_gfa is not None and residential_gfa >= 10_000):
        return True
    if units is not None and residential_gfa is not None:
        return False
    return None


def affordable_area(net_area, *, townhouse_or_multifamily, affordable_units,
                    market_units, family_market_units, permit_date=None):
    """§11.203.2–3. Default to new permits. Resolve PUD grandfathering first."""
    if net_area < 0 or not 0 <= family_market_units <= market_units or affordable_units < 0:
        raise ValueError("Check net area and unit counts")
    if permit_date and permit_date < date(2016, 12, 1):
        return None
    fraction = "0.15" if permit_date and permit_date <= date(2017, 6, 30) else "0.20"
    required_area = Decimal(str(net_area)) * Decimal(fraction)
    by_size = 0
    if townhouse_or_multifamily and net_area >= 30_000:
        by_size = int((required_area / 6_000).to_integral_value(rounding=ROUND_HALF_UP))
    by_mix = None
    if market_units:
        # Smallest whole-unit count meeting or exceeding the market share.
        by_mix = (affordable_units * family_market_units + market_units - 1) // market_units
    return required_area, None if by_mix is None else max(by_size, by_mix)


def incentive_basis(qualifying_gfa, total_gfa, *, later_increase=False):
    """§11.202 contribution basis in ft² after Article 2 exclusions, before dated rate."""
    if not 0 <= qualifying_gfa <= total_gfa:
        raise ValueError("Qualifying GFA must be part of total GFA")
    if later_increase:  # Increment after a covered project's contribution.
        return qualifying_gfa
    if qualifying_gfa < 30_000:
        return 0
    return qualifying_gfa - 30_000 if total_gfa < 60_000 else qualifying_gfa


def aho_limits(*, district_height, district_open, district_rear, corridor, square, c1,
               lot_area, preserved_register_building, abutting_public_open, gfa,
               preserved_contiguous_green_pct, proposed_open_pct, existing=()):
    """§11.207.5.2. Tests an AHO alternative only after confirming eligibility.
    district_* already include permissive bonuses and overlay/permit standards.
    existing is a sequence of (ft, stories) from this or abutting lots.
    """
    if square:
        feet, stories = 170, 15
    elif district_height >= 75:
        feet, stories = 150, 13
    elif corridor:
        feet, stories = 140, 12
    else:
        feet, stories = 100, 9
    minimum = min(district_open, 15 if preserved_register_building else 30)
    if lot_area <= 5_000 and abutting_public_open >= 1_500:
        minimum = 0
    if ((not c1 or corridor or square) and gfa * 10 <= 7 * lot_area * stories
            and preserved_contiguous_green_pct >= 5 and proposed_open_pct > minimum):
        feet, stories = feet + 35, stories + 3
    # Keep each height/story pair intact. Don't splice two buildings into one.
    alternatives = [(feet, stories)] + [(h, n) for h, n in existing if h > feet]
    return dict(heights=alternatives, open_pct=minimum, rear=min(district_rear, 15),
                front=0, side=0)


def climate_triggers(*, new_building, added_footprint_pct, new_foundation,
                     new_surface_parking, below_grade_exemption, green_project):
    """§§5.16, 5.22.5, 5.25.2(c)(ii), 22.82, 22.92. Current work, ordinary path.
    The parking trigger is independent of the foundation test for flooding.
    """
    if added_footprint_pct < 0:
        raise ValueError("Use zero for no added footprint")
    major = new_building or added_footprint_pct >= 50
    return dict(flood=green_project or (major and new_foundation) or below_grade_exemption,
                cool=green_project or major or new_surface_parking)


def flood_protection(*, space, ltfe10, ltfe1, floor, below_grade, adjoining_grade,
                     barrier_top, small_entry_with_protected_route=False):
    """§22.84.1–2, covered work. All elevations must share a datum.
    A numeric barrier_top presupposes an effective permanent or passive system.
    None for either LTFE means the test needs DPW confirmation. For equipment
    verify protection separately because a floor elevation alone cannot establish it.
    """
    if space not in {"occupiable", "residential_habitable", "critical_equipment", "other"}:
        raise ValueError("Identify the space or equipment under §22.84.1")
    entry = (space == "occupiable" and small_entry_with_protected_route
             and floor is not None and ltfe10 is not None and floor < ltfe10)
    if space == "other" or entry:
        recovery = None if floor is None or ltfe10 is None else floor <= ltfe10
        return dict(standard="recovery", elevation=ltfe10, required=recovery)
    ten = space == "occupiable"
    threshold = ltfe10 if ten else ltfe1
    reference = adjoining_grade if below_grade else floor
    protected = None
    if threshold is not None and reference is not None and space != "critical_equipment":
        if reference > threshold:
            protected = True
        elif reference < threshold:
            protected = barrier_top is not None and barrier_top >= threshold
        # The ordinance says higher/lower. Leave equality for written review.
    return dict(standard="10%" if ten else "1%", elevation=threshold, protected=protected)


def green_requirements(scope_gfa, *, construction_or_substantial_rehab, special_permit,
                       site_plan, housing, enhanced_option, rating="LEED"):
    """Art. 2 and §§10.49, 19.510, 22.23–25 for an ordinary new application."""
    if scope_gfa < 0:
        raise ValueError("Use nonnegative project GFA")
    if scope_gfa < 25_000 or not construction_or_substantial_rehab or not (special_permit or site_plan):
        return None
    if rating not in {"LEED", "Passive House", "Enterprise Green Communities"}:
        raise ValueError("Check §22.23.1 for eligible rating systems")
    level = ("Gold" if scope_gfa >= 50_000 else "Silver") if rating == "LEED" else "Certification criteria"
    return dict(level=level, commissioning=True, enhanced=enhanced_option,
                net_zero_narrative=True, embodied_emissions=scope_gfa >= 50_000 and not housing,
                passive_house_testing=rating == "Passive House", flood=True, cool=True)


def green_roof(*, new_sqft, aho, majority_affordable, eligible_roof,
               municipal, listed_nonres_share_pct):
    """§22.35. Today's new building, net plan-view roof area after (a)(1)–(4)."""
    if new_sqft < 0 or eligible_roof < 0 or not 0 <= listed_nonres_share_pct <= 100:
        raise ValueError("Check roof, building area and use share")
    if new_sqft < 25_000 or aho or majority_affordable:
        return None
    return dict(minimum_sqft=0.8 * eligible_roof,
                solar_alone_allowed=municipal or listed_nonres_share_pct < 50)


# §19.23 Table 1. Each proposal must route to the specific use, or 'standard'
# only when the listed exceptions have been ruled out. Fractions avoid rounding
# mixed uses across the threshold. Institutional parking and automatic triggers
# are handled separately.
TRAFFIC = {
    "standard": 50_000, "residences": 75_000, "parking_spaces": 150,
    "rail_freight_acres": 50, "religious": 40_000, "preschool_daycare": 25_000,
    "primary_secondary_vocational": 40_000, "hospital": 35_000, "nursing_beds": 250,
    "other_health": 25_000, "social": 40_000, "public_recreation_acres": 400,
    "cemetery_acres": 100, "other_institutional": 40_000, "medical_office": 25_000,
    "bank": 25_000, "retail": 25_000, "open_lot_retail": 25_000, "outdoor_seats": 300,
    "outdoor_auto_sales": 25_000, "fueling_positions": 5, "auto_repair": 25_000,
}
AUTOMATIC = {"passenger_station", "truck_bus_terminal", "drive_in_service", "auto_wash"}
CORRIDORS = {"CAM-6", "CAM-10", "CAM-12", "MAS-6", "MAS-12", "MAS-12A", "MAS-18"}
LOWER_NONRES = CORRIDORS | {"BA", "BA-1", "BA-2"}
SITE_ALL = {"BA", "BA-1", "BA-2", "BA-3", "BA-4", "BB", "BB-1", "BB-2",
            "O-1", "O-2", "O-2A", "O-3", "O-3A", "IA", "IA-1", "IA-2", "IB",
            "IB-1", "IB-2", "NP", "SD-1", "SD-3", "SD-5", "SD-7", "SD-8", "SD-11"}
SITE_STREET = {"C-1", "C-1A", "C-2", "C-2A", "C-2B", "C-3", "C-3A", "C-3B", "SD-2", "SD-6"}
PLANNING = {"BA-1", "BA-2", "BA-4", "CRDD", "SD-12", "SD-13", "SD-14"} | CORRIDORS
PLANNING_OVERLAYS = {"Parkway", "Kirkland", "Kirkland Place Transition", "Harvard Square",
                     "Central Square", "Memorial Drive", "Prospect Street", "AOD-5", "AOD-6",
                     "AOD-Q", "Concord Avenue Parkway Subdistrict"}


def calculator_rules():
    """Shared district and use thresholds embedded by build.py in the offline workbook."""
    return {
        "traffic": TRAFFIC,
        "lowerNonres": sorted(LOWER_NONRES),
        "corridors": sorted(CORRIDORS),
        "siteAll": sorted(SITE_ALL),
        "siteStreet": sorted(SITE_STREET),
        "planning": sorted(PLANNING),
        "planningOverlays": sorted(PLANNING_OVERLAYS),
    }


def table_threshold(quantities, *, change=False, subsequent=False):
    """Application of Table 1 to adjusted project quantities in an eligible district."""
    from fractions import Fraction

    if not quantities or any(v < 0 for v in quantities.values()):
        raise ValueError("Specify nonnegative, qualifying quantities by use")
    if AUTOMATIC.intersection(quantities):
        return True
    if quantities.keys() == {"fire_police"}:
        return False
    if not quantities.keys() <= TRAFFIC.keys():
        return None  # e.g. a mixed college parking inventory or unresolved use
    ratio = sum(Fraction(str(v)) / TRAFFIC[k] for k, v in quantities.items())
    if len(quantities) > 1 or change or subsequent:
        return ratio > 1
    return ratio >= 1


def project_review(zone, quantities, *, nonres_gfa, change=False, subsequent=False):
    """§19.23. Assumes §19.22 eligibility and all exemptions/credits already applied."""
    table = table_threshold(quantities, change=change, subsequent=subsequent)
    additional = not change and zone in LOWER_NONRES and (
        nonres_gfa > 20_000 if subsequent else nonres_gfa >= 20_000)
    return dict(special_permit=additional or table, traffic_study=table)


def site_plan(zone, *, new_or_added_area, qualifying_alteration, existing_area,
              public_street_distance):
    """§19.51, standard districts. Resolve district overrides and §19.51.2(3) first."""
    if zone not in SITE_ALL | SITE_STREET:
        return False
    if new_or_added_area < 25_000 and not (qualifying_alteration and existing_area >= 25_000):
        return False
    if zone in SITE_ALL:
        return True
    return None if public_street_distance is None else public_street_distance <= 100


def advisory_procedures(*, special_area, new_nonres, new_or_added_area, exterior_alteration,
                        new_parking, site_plan_applies, planning_permit, project_district,
                        new_use_area, exterior_change):
    """§§19.42, 19.43, 19.47. Additional or alternative district rules can apply."""
    board = (not planning_permit and project_district and
             (new_or_added_area >= 50_000 or (new_use_area >= 50_000 and exterior_change)))
    public = special_area and new_or_added_area >= 2_000 and not (board or planning_permit)
    staff = site_plan_applies or (special_area and (
        (new_nonres and new_or_added_area < 2_000) or
        (exterior_alteration and new_or_added_area >= 100) or new_parking >= 5))
    return dict(board=board, public=public, staff=staff)


AHO_STREETS = {"Albany St", "Alewife Brook Pkwy", "Bishop Allen Dr", "Broadway", "Cambridge St",
               "Concord Ave", "First St", "Fresh Pond Pkwy", "Massachusetts Ave", "Memorial Dr",
               "Mount Auburn St", "Prospect St", "Sidney St"}


def _project_checks(p):
    zone, use, gfa = p.get("zone"), p.get("use"), p.get("gfa")
    overlays = {s.strip() for label in p.get("overlays", []) for s in label.split("/")}
    housing = p.get("residential") or "Residential" in (use or "") or use == "Boarding House/Assisted Living"
    # All calculations below are prompts for records. Never use stock, existing
    # floor area or current parcel boundaries as proof of a construction event.
    if housing or use == "Vacant":
        scale = inclusionary_threshold(p.get("units"), gfa if p.get("residential") else None)
        yield _check("inclusionary", "Inclusionary housing",
                     "Check project history" if scale else "Project counts unknown",
                     "10 units or 10,000 ft²",
                     "Count qualifying housing created, converted or reoccupied after two years, including "
                     "related phases and adjoining lots. Current projects meeting either threshold generally "
                     "reserve 20% of net dwelling area. Verify permits, covenants and voluntary participation.",
                     "Art. 2, §11.203", 40)
    if zone and zone != "OS":
        square = ({"Central Square", "Harvard Square"} & overlays
                  or "PUD-POR" in p.get("pud", []))
        corridor = AHO_STREETS.intersection(p.get("streets", []))
        where = "Check for an AHO Square or Corridor Lot."
        if square:
            where = "If in an AHO Square, check the 170 ft and 15-story limits before exceptions."
        elif corridor:
            where = ("Verify front lot line on " + sorted(corridor)[0] + " for corridor status. "
                     "Check AHO Square boundaries separately.")
        if p.get("ml") in {"81-50", "81-100", "81-101"}:
            where = "Article 2 excludes this map-lot from the AHO Square. Check corridor status."
        yield _check("aho", "Affordable Housing Overlay", "Optional path",
                     "All homes restricted",
                     "Confirm permanent affordability, Housing Department approval and design review. "
                     "No front or side minimum. Rear minimum is 15 ft or a smaller fixed district minimum. "
                     + where, "Art. 2, §§11.207.2–5", 207)
    if p.get("general") in {"Commercial", "Industrial", "Mixed Use", "Health", "Education"}:
        yield _check("incentive", "Housing contribution", "Check qualifying use", "30,000 ft²",
                     "New qualifying nonresidential space includes certain conversions and rehabilitations. "
                     "Below 60,000 ft² total, exclude the first 30,000 ft² from the initial payment basis. "
                     "Check reconstruction exclusions and the rate at permit issuance.",
                     "Art. 2, §11.202", 196)

    if (zone == "C-1" and (p.get("stories") or 0) > 3 and (p.get("height") is None or p["height"] > 35)):
        yield _check("neighbor-meeting", "Neighbor meeting", "Check permit file", ">3 stories and >35 ft",
                     "For building permit applications above both limits, check notice and a meeting "
                     "unless a Planning Board advisory consultation or Planning Board special permit applies. "
                     "Confirm zoning stories and height.",
                     "§5.40(37)", 113)

    if zone in PLANNING or overlays & PLANNING_OVERLAYS:
        yield _check("consultation", "Advisory consultation", "Special planning area", "Check local procedure",
                     "For new work adding 2,000 ft² or more, check public consultation unless a Planning Board "
                     "consultation or special permit applies. Check staff review for smaller nonresidential "
                     "projects, exterior changes adding at least 100 ft² or 5+ new parking spaces. "
                     "Confirm district exceptions.",
                     "§§19.42–46", 465)
    if (p.get("ml"), p.get("gid")) == ("272-17", "{04E54721-D1EF-4B26-9B80-145B4ED040A3}"):
        yield _check("walden", "253 Walden Street agreement", "Map 272, lot 17", "Check certification",
                     "For the project named in the October 5, 2015 agreement, verify Inspectional Services "
                     "certification before a building permit or certificate of occupancy.", "§19.44", 465)

    green_record = any(row["source"] == "article22"
                       for row in _project_table().get((p.get("gid"), p.get("ml")), ()))
    if green_record or (gfa is not None and gfa >= 25_000):
        yield _check("green-building", "Green building", "Check work and permits", "25,000 ft²",
                     "Check new construction or substantial rehabilitation with a special permit or §19.50 "
                     "review. Confirm rating path, commissioning and Net Zero Narrative. LEED uses Silver "
                     "below 50,000 ft² and Gold from 50,000 ft². Check embodied emissions reporting from "
                     "50,000 ft² for projects without housing. District rules can vary.",
                     "Art. 2, §§10.49, 22.20", 598)
        yield _check("green-roof", "Green or solar roof", "Verify roof plan", "80% of eligible area",
                     "Check new structures of at least 25,000 ft². Certain affordable buildings are exempt. "
                     "If listed uses take at least half of gross floor area in a nonmunicipal building, solar "
                     "alone is insufficient. Exclusions and special permits can change the target.",
                     "§22.35", 605)
        if zone in SITE_ALL | SITE_STREET and not any("Hammond and Gorham" in x for x in overlays):
            street = "Confirm a portion lies within 100 ft of a public street. " if zone in SITE_STREET else ""
            yield _check("site-plan", "Building and site plan", "Check construction", "25,000 ft²",
                         street + "Review new buildings, additions and qualifying alterations. Check staff "
                         "consultation, tree study, façades, active space, equipment and parking. The 15% green "
                         "or permeable area can be within 300 ft on a commonly owned lot if counted once.",
                         "§§19.51–510", 470)
            if zone != "SD-8" and p.get("count", 1) == 1 and (p.get("wall_front") or 0) > 250:
                yield _check("massing", "Long building frontage", f"≈ {p['wall_front']:,.1f} ft", "Over 250 ft",
                             "If §19.50 applies, confirm footprint length parallel to the street. Beyond 250 ft, "
                             "check recesses at least 15 ft deep and wide and an unbroken façade of at most 150 ft.",
                             "§19.52(3)", 472)

    if zone in LOWER_NONRES or green_record or (gfa is not None and gfa >= 25_000):
        if zone in LOWER_NONRES:
            target = "20,000 ft² nonres."
            text = ("New nonresidential space can trigger a special permit before the traffic study threshold. "
                    "Check Table 1 separately.")
            if zone in CORRIDORS:
                text += " Exclude qualifying Active Uses from the permit test under §§17.707.1 or 17.807.1."
        elif p.get("residential"):
            target = "75,000 ft² residential"
            text = ("Check aggregate residential construction. From 50,000 ft², Planning Board consultation "
                    "can apply even without a special permit.")
        else:
            target = "Use-specific"
            text = ("Apply Table 1 to each use and add fractions for mixed projects. Review special thresholds "
                    "for stores, health care, education, parking and transportation.")
        yield _check("project-review", "Project review", "Check proposed work", target,
                     text + " Verify district, common ownership, prior work and exemptions.",
                     "§§19.22–23, 19.47", 449)


def evaluate(p):
    """Return conditional records, independent of dimensional pass/flag logic."""
    target = cool_target(p.get("area"), p.get("open_required_pct"))
    cool = _check("cool", "Green Factor · Cool Score", "Plan needed",
                  (f"Target ≈ {target:,.0f} ft²" if target >= 1 else "Target under 1 ft²")
                  if target is not None else "Confirm open space",
                  "For new buildings, additions increasing the footprint by at least 50%, new surface "
                  "parking or Green Building Projects, divide weighted cooling area by the target. "
                  "A score of 1 is standard. Check roof reflectance and preservation exceptions.",
                  "§§5.22.5, 22.92–95", 617, url=CDD_CLIMATE)
    return [cool, *_flood_checks(p), *_project_leads(p), *_project_checks(p)]


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Rebuild parcel reference tables")
    src = parser.add_mutually_exclusive_group(required=True)
    src.add_argument("--flood", type=Path)
    src.add_argument("--source-urls", action="store_true")
    src.add_argument("--projects", nargs=6, type=Path,
                     metavar=("LOG", "ARTICLE22", "BOARD", "OPENGOV", "ENERGOV", "LEGACY"))
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.source_urls:
        for name, url in source_urls():
            print(name, url)
        raise SystemExit
    if args.flood:
        output, contents = HERE / "flood.csv", flood_csv(args.flood)
    else:
        output, contents = HERE / "projects.csv", projects_csv(*args.projects)
    if args.check:
        if output.read_bytes() != contents.encode():
            raise SystemExit(f"{output.name} differs")
    else:
        output.write_text(contents, encoding="utf-8")
    print(f"{len(contents.splitlines()) - 1:,} rows in {output.name}")
