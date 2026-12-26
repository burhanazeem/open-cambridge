"""Lot boundaries, accessory structures, parking, signs and prior approvals.

The question is what the same mapped form would face as new work. No outcome
here establishes the legality of an existing use or a right to reconstruct.
"""
from math import ceil, floor

STATE = "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleVII/Chapter40A/Section6"


def check(key, label, actual, required, detail, cite, page, status="info", **extra):
    return dict(key=key, label=label, actual=actual, required=required,
                detail=detail, cite=cite, page=page, status=status, **extra)


def sqft(n):
    return "Under 1 ft²" if 0 < n < 1 else f"{n:,.0f} ft²"


def boundaries(p):
    if "row_or_water" in p["flags"]:
        yield check("scope", "Map feature", p["kind"].replace("_", " "), "Outside lot screen",
                    "The parcel layer includes rights-of-way and water. A separate building lot has not been established.",
                    "Art. 2 · Lot", 41, "review")
        return
    if len(p["zones"]) > 1:
        majority = p["share"] > 50
        note = ("Test whether the majority district is less restrictive for this specific rule. "
                "A dimension may extend up to 25 ft for §4.31 a–j housing or with a Board of Zoning Appeal permit for other uses."
                if majority else "No district covers more than half the mapped parcel. The majority extension is unverified.")
        yield check("split", "Split zoning", " / ".join(p["zones"]), "Apply each portion",
                    "Check the legal lot and single ownership on June 29, 1981. " + note +
                    " A prohibited use cannot cross. Floor area follows separate allocation rules. "
                    "Comparisons below use the largest portion for reference only.", "§§3.31–32, 5.25.5", 52, "review")
        for z, area, built in p.get("portions", []):
            yield check("portion", z + " portion", sqft(area), sqft(built) + " footprint",
                        "The footprint shows ground coverage. Confirm which walls and floor areas are in this district.",
                        "§3.32", 52)
        for z, area, inside, outside in p.get("band_areas", []):
            yield check("band", z + " within 25 ft of " + p["zone"], sqft(area) + " land",
                        sqft(inside) + " footprint",
                        f"{sqft(outside)} of the {z} footprint lies farther away. The gold band measures distance only. "
                        "Confirm the historic ownership, less restrictive dimension, use and approvals separately. "
                        "No use right or additional floor area is assumed.", "§§3.32.1–2", 52, "review")
    if "base_coverage_gap" in p["flags"]:
        yield check("boundary", "District boundary", "Partial coverage", "Check zoning map",
                    "Part of the parcel falls outside the mapped base districts. Check street centerlines and dimensioned boundaries.",
                    "§3.31", 52, "review")
    elif "base_sliver" in p["flags"]:
        yield check("sliver", "Small district overlap", " / ".join(p["all_zones"]), "Check boundary",
                    "A district touches less than 1 ft² or 0.1% of this parcel. The screen sets that contact aside. The legal map has no such cutoff.",
                    "§3.31", 52)
    if p["crosses"] or "multipart" in p["flags"] or "land_use_shape_differs" in p["flags"]:
        yield check("lot", "Legal lot", "Boundary uncertain", "Survey or plot plan",
                    "A building crosses parcels or the source shapes differ. Check recorded lot combinations, "
                    "ownership and shared walls. An assessor boundary may run inside one zoning lot.",
                    "Art. 2 · Lot, §§5.12, 5.15", 41, "review")
    if p["irregular"] and p["built"]:
        yield check("orientation", "Lot lines", "Unclear orientation", "Locate street line",
                    "Check private access and the legal front. An irregular rear line must be at least 10 ft long and perpendicular to the mean side direction.",
                    "Art. 2 · Lot lines", 41, "review")
    if p["corner"]:
        yield check("corner", "Multiple street lines", " / ".join(p["streets"]), "Front on every street",
                    "Each street has its own front yard. The other boundaries are side lines. Check each street separately. Corridor rules can differ by street.",
                    "§5.24.3", 93)
    if p["land"] and ("area_diff_over_5pct" in p["flags"] or (p["area"] >= 5000) != (p["land"] >= 5000)):
        yield check("area", "Lot area sources", f'{p["area"]:,.0f} ft² mapped', f'{p["land"]:,.0f} ft² CDD',
                    "Confirm surveyed area before using the open-space or density calculations. In C-1 the housing height option depends on the 5,000 ft² threshold.",
                    "§§5.21–22, 5.40(2)", 106, "review")
    if not p["built"]:
        yield check("missing", "Main building", "None identified", "Verify current use",
                    "No principal footprint was assigned. This may be open land, a secondary lot, or a missing record.",
                    "§5.11", 87, "review")


def accessories(p):
    if not p["accessory"]:
        return
    if p["zone"] != "MXD":
        share = p["accessory"] / p["area"] * 100
        yield check("accessory", "Outbuilding area", f"{share:.1f}% of lot", "15% lot limit",
                    "Check accessory status. Parking facilities and drives are excluded from the lot cap. "
                    "Also check the 25% floor-area cap for accessory uses against the building or dwelling unit, and district exceptions.",
                    "§4.21(g)", 55, "review" if share >= 14.5 else "info")
    if p["zone"] in ("C-1", "O-1"):
        h = p["acc_height"]
        yield check("out-height", "Outbuilding height", f"{h:g} ft peak" if h else "Unknown", "15 ft maximum",
                    "Confirm that each outbuilding is accessory, then verify height above ground. A mapped peak is only a proxy.",
                    "§4.21(k)", 55, "review" if not h or h >= 14 else "info")
    if p["zone"] == "C-1":
        gap = p["acc_gap"]
        yield check("out-yard", "Outbuilding setback", "Under 1 ft" if gap < 1 else f"{gap:.1f} ft",
                    "District minimum",
                    "Check the nearest lot line and the accessory use. For a residential lot compare the 5 ft side or rear and 10 ft front rules. "
                    "Check exempt features and permitted adjustments before counting any shortfall.",
                    "§4.21(h), §5.24", 55, "review" if gap < 10.5 else "info")


# §6.36 and §§6.80, 6.107. Rates are for a single use and a new building.
# [sq ft per allowed car by parking column, loading group, bike rates per 1000 ft²]
SCHEDULE = {
    "340": ((400, 400, 500), "F", .30, .06),
    "342": ((150, 200, 330), "F", .30, .06),
    "404": ((525, 525, 670), "F", .22, .06),
    "324": ((500, 700, 1200), "B", .10, 1),
    "362": ((200, 400, 600), "F", .08, 1),
}
PARK_GROUPS = (
    {"C-1", "C-1A", "O-1", "BA", "BA-1", "BA-2", "BA-3", "BA-4", "IA-1", "IB-2",
     "CAM-6", "CAM-10", "CAM-12", "MAS-6", "MAS-12", "MAS-12A", "MAS-18"},
    {"IA", "O-2", "O-2A", "C-2", "C-2A", "C-2B"},
    {"IB-1", "C-3", "C-3A", "C-3B", "O-3A", "O-3", "BB", "IA-2", "IB", "BB-1", "BB-2"},
)
BAYS = {"A": (5,40,50), "B": (10,20,50), "C": (10,25,40),
        "D": (10,40,50), "E": (10,100,100), "F": (10,100,200)}


def loading(group, area):
    first, second, step = BAYS[group]
    if area < 1000 * second:
        return int(area >= 1000 * first)
    return 2 + floor((area - 1000*second)/(1000*step))


def r2_bikes(units):
    return units + ceil(max(0, units-20)/20), ceil(units/10)


def parking(p):
    code, gfa, units = p["code"], p["gfa"], p["units"]
    note = "Check a written parking and loading report for development above four units or subject to Article 19 project review."
    if p["residential"] and units and units > 4:
        note = "A new project with this many homes would need a written parking and loading report."
    yield check("parking", "Car parking", "Accessory spaces", "0 required", note +
                " Maximums, accessible spaces, commercial vehicles and driveway design are separate.", "§§6.31–34", 127)
    if p["residential"] and units and p["count"] == 1 and code in ("101","104","105","111","112"):
        if (code, units) in {("101",1), ("104",2)}:
            yield check("bikes", "Bicycle parking", f"{units} homes" if units != 1 else "1 home", "Check exemption",
                        "Detached one-family and two-family dwellings are exempt. Confirm dwelling type and plans.",
                        "§6.103.2(a)", 152)
        elif units >= 3 and code in ("105","111","112"):
            long, short = r2_bikes(units)
            flexibility = (" At most four long-term spaces can follow the short-term design if covered and on site."
                           if long <= 4 else " At 20 or more spaces, provide at least 5% with extra length." if long+short >= 20 else "")
            yield check("bikes", "Bicycle parking", f"{units} homes", f"{long} long + {short} short",
                        "New multifamily building, R2. Round each type up separately. Check the 15% expansion trigger, "
                        "the fewer-than-two added spaces and up-to-three-unit alteration exceptions, access and permits." + flexibility,
                        "§§6.103–108, 6.36.1", 157)
    elif code in SCHEDULE and gfa and not p["mixed"]:
        limits, group, long, short = SCHEDULE[code]
        col = next((i for i, zones in enumerate(PARK_GROUPS) if p["zone"] in zones), None)
        if col is not None:
            limit = floor(gfa / limits[col] + .5)
            yield check("parking-cap", "Car parking cap", f"~{gfa:,.0f} ft²", f"~{limit} spaces",
                        f"Single use only, 1 per {limits[col]} ft². Verify floor area and category. Extra parking needs special review and changes counted floor area.",
                        "§§6.31–36", 135 if code in ("340","342") else 136)
        yield check("bikes", "Bicycle parking", "Estimated floor area",
                    f"{ceil(gfa*long/1000)} long + {ceil(gfa*short/1000)} short",
                    "New, single-use building only. Check actual floor area, listed use, open-air rules and permitted conversions.",
                    "§§6.36, 6.107", 157)
        if p["zone"].startswith(("CAM-", "MAS-")):
            cam = p["zone"].startswith("CAM-")
            yield check("corridor-parking", "Corridor parking", "Business A", "Check decision",
                        "Use Business A rates. The Planning Board may allow shared loading or a waiver by special permit for sidewalk access.",
                        "§17.706" if cam else "§17.806", 430 if cam else 441)
        if p["zone"] == "BA-3":
            yield check("loading", "Loading bays", "Nonresidential", "Exempt",
                        "Business A-3 exempts permitted nonresidential uses. Check the use and decision.",
                        "§6.36 note 14", 141)
        else:
            yield check("loading", "Loading bays", f"Category {group}", f"~{loading(group, gfa)} bays",
                        "Assumes a new single-use building. For an eligible expansion count only added floor area. Mixed categories require aggregation.",
                        "§§6.71–83", 149)
    elif not p["residential"]:
        yield check("loading", "Bikes and loading", "Use details needed", "Check schedule",
                    "Match each use and its floor area, seats, beds or rooms. Confirm applicable parking caps, loading categories and bicycle rates.",
                    "§§6.36, 6.70–90, 6.100", 131)


def records(p):
    if p["built"]:
        year = p["year"]
        yield check("existing", "Existing building", f"Assessed year {year}" if year else "History needed",
                    "Check lawful baseline",
                    "Lawful pre-existing buildings and uses can have protection. Confirm permits, occupancy and the hearing date. "
                    "Check abandonment separately. For interrupted use, reconcile the local two-year provision with the state four-year language effective July 1, 2026.",
                    "§§8.11–24, 9.20 · MGL c.40A §6", 173, url=STATE)
        if p["residential"] and p["units"] in (1,2):
            yield check("rebuild", "One or two homes", "Reconstruction", "Compare before and after",
                        "Check the separate state protection for qualifying single- or two-family work that does not increase the nonconformity. "
                        "Also check the local routes for second stories, dormers and special permits.",
                        "MGL c. 40A §6 · §8.22", 174, url=STATE)
        if p["zone"].startswith("C-") and p["residential"] and p["units"] and p["count"] == 1:
            maximum = min(10, p["units"])
            yield check("signs", "Identification sign", "One per dwelling", f"Up to {maximum} ft²",
                        "Ordinary residential identification only. Freestanding signs must be at least 3 ft from the street and at most 4 ft high. "
                        "Building signs may reach 10 ft. Use natural or external lighting. Check any exemptions.",
                        "§7.16.21(A)", 166)
        elif p["zone"].startswith(("O-","BA","BB","IA","IB")):
            yield check("signs", "Sign area", "Sign frontage needed", "Check visibility",
                        "Within 100 ft of a street allow 1.5 ft² per foot of sign frontage, exterior signs limited to 1 ft² per foot. "
                        "Beyond 100 ft from all visible streets check the 2 ft² rate, type limits and district rules.",
                        "§7.16.22", 167)
    if p["residential"]:
        yield check("animals", "Hens and bees", "Only if kept", "Health permits",
                    "Verify the accessory use first. No roosters. Ordinarily up to 6 hens, never over 12. Keep enclosures outside front yards "
                    "and 5 ft from property lines unless screened. Freestanding henhouses are limited to 8 ft and 50 ft². "
                    "Check hive size, height and warning signs separately.", "§§4.21(o–p), 23.40–50", 620)
    if p["pud"] or p["zone"].startswith(("SD-", "CAM-", "MAS-")) or "ECHO" in " ".join(p["overlays"]):
        yield check("approval", "Special approvals", "Decision needed", "Check permit conditions",
                    "Look for a recorded development plan, variances, traffic mitigation or construction program. "
                    "Use the actual decision and its continuing conditions.", "§§10.30–46, 18.10–20", 445)
    if (p["zone"] in {"SD-8","SD-8A","SD-9","SD-10(F)","SD-10(H)"} or
            any("AOD-" in x or "ECHO" in x or "PUD-4B" in x for x in p["overlays"]+p["pud"])):
        yield check("transfer", "Development rights", "Possible transfer area", "Check recorded rights",
                    "Verify sending and receiving boundaries, recorded restrictions and Planning Board approvals before allocating extra floor area or height.",
                    "§§21.10–40", 585)
