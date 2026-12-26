"""Grand Junction benefits: downtown subway relief, travel time value, climate.

Rough, labeled estimates built on the 2024 Grand Junction Transit Study (WSP for the Cambridge
Redevelopment Authority, Oct 2024), our recomputed trip times (trip_times.json, MBTA GTFS winter
2026-27) and LEHD 2023 origin-destination files (work-od/, same work area as commuters.py).

A. Downtown subway relief: riders the study expects to leave the Green/Orange + Red Line path from
   North Station and the Red Line path from South Station (study Tables 29 and 31, "users shifting
   from other transit"), cross-checked against LEHD commuters living near those rail lines.
B. Travel time value: riders x minutes saved x weekdays x USDOT value of time, against annualized
   capital (study Table 55) plus an operating cost estimated from NTD unit costs (the study gives none).
C. Climate: car trips replaced (study "new transit users", plus a stated-share scenario from LEHD and
   the 2024 Cambridge TDM survey), trip lengths from LEHD homes, EPA grams of CO2 per mile.

Usage: python3 benefits.py      (writes benefits.json next to this script)
"""
import os
import csv, gzip, io, json, math, pathlib, zipfile
from collections import defaultdict
from statistics import median
from pyproj import Transformer
from shapely.geometry import Point, Polygon

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[1]
GTFS = pathlib.Path(os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip"))
MILE, HALF = 5280.0, 2640.0
to_ft = Transformer.from_crs(4326, 2249, always_xy=True)
STUDY = "2024 Grand Junction Transit Study (WSP for Cambridge Redevelopment Authority, Oct 2024)"

# ---------------------------------------------------------------------------------------------
# Study inputs (2040, 15-minute headways, core route North Station to West Station).
# shift = users shifting from other transit; new = new transit users (mode shift via elasticity).
# Table 29 prints the lower-bound North Station shift as 2,664 but the row total is 2,666 with 22
# new users, so 2,644 is used (the printed figure looks like a transposition).
MARKETS = {
    "north_station": {"table": "Table 29", "low": {"shift": 2644, "new": 22}, "high": {"shift": 5287, "new": 138}},
    "worcester_line": {"table": "Table 31", "low": {"shift": 1057, "new": 18}, "high": {"shift": 2114, "new": 139}},
    "allston_brighton": {"table": "Table 33", "low": {"shift": 435, "new": 37}, "high": {"shift": 869, "new": 247}},
}
INTRA_CAMBRIDGE_2040 = 2350          # section 4.7.1, streetcar analogy, no time savings computed
CORE_TOTAL_2040 = {"low": 6563, "high": 11144}   # Table 38
BASE_2022_MARKET = {"north_station": (2426, 4851), "worcester_line": (919, 1838)}  # Table 27
CAPITAL_2024 = {"low": 331.26e6, "high": 667.26e6}  # Table 55, Alternative 1 (2-car battery low, 4-car battery high)
ROUTE_MILES = 4.5                    # section 5.3, West Station to North Station
TRAINSETS_IN_SERVICE = 4             # section 5.5.3, 15-minute headways, before spares
CARS_PER_TRAIN = 2                   # study says demand needs only 2-car trainsets

# Perceived-time weights from the study (section 4.3.1, CTPS model).
W_WALK, W_FIRST, W_XFER, PENALTY = 1.6, 1.1, 2.45, 8.0

def perceived(first=0.0, xfer=0.0, walk=0.0, ivt=0.0, transfers=0):
    return first * W_FIRST + xfer * W_XFER + walk * W_WALK + ivt + PENALTY * transfers

tt = {t["trip"].split(" (")[0]: t for t in json.load(open(HERE / "trip_times.json"))["trips"]}
ns, wo, al = tt["North Station to Kendall"], tt["Worcester Line to Kendall"], tt["Allston to Kendall"]

# Grand Junction 15-minute times from the study tables (total and perceived).
GJ = {"north_station": (20.5, 33.8), "worcester_line": (19.5, 32.8), "allston_brighton": (23.5, 29.1)}
# Today's fastest option, recomputed from current schedules (trip_times.json) with study rules.
f_ns, f_wo, f_al = ns["fastest_current_option"], wo["fastest_current_option"], al["fastest_current_option"]
TODAY = {
    "north_station": (f_ns["total"], perceived(xfer=f_ns["transfer_wait"], walk=f_ns["walk"], ivt=f_ns["in_vehicle"], transfers=1)),
    "worcester_line": (f_wo["total"], perceived(xfer=f_wo["transfer_wait"], walk=f_wo["walk"], ivt=f_wo["in_vehicle"])),
    "allston_brighton": (f_al["total"], perceived(first=f_al["first_wait"], xfer=f_al["transfer_wait"], walk=f_al["walk"], ivt=f_al["in_vehicle"], transfers=1)),
}
# The study's own tables (best existing option, total and perceived) for reference.
STUDY_TODAY = {"north_station": (19.8, 37.4), "worcester_line": (35.5, 43.9), "allston_brighton": (39.0, 44.2)}
# Note: study Table 30 perceived for the Red Line omits the 8-minute transfer penalty that Table 28
# includes; we follow the study and do not add it for the Worcester market.

SAVE = {m: {"actual_min": round(TODAY[m][0] - GJ[m][0], 1), "perceived_min": round(TODAY[m][1] - GJ[m][1], 1),
            "study_actual_min": round(STUDY_TODAY[m][0] - GJ[m][0], 1), "study_perceived_min": round(STUDY_TODAY[m][1] - GJ[m][1], 1)}
        for m in MARKETS}

# ---------------------------------------------------------------------------------------------
# LEHD: Kendall-area jobs by home location, split by commuter rail line, with trip distances.
gj = json.load(open(ROOT / "data/grand-junction-proposal.json"))
city = Polygon([(x + 761000, y + 2963000) for x, y in gj["boundary"]]).buffer(0)
stations = json.load(open(HERE / "stations.json"))
stops = [Point(*to_ft.transform(v["lon"], v["lat"])) for k, v in stations.items() if not k.startswith("X ")]
kendall = Point(*to_ft.transform(stations["Kendall Square"]["lon"], stations["Kendall Square"]["lat"]))
blocks = json.load(open(HERE / "work-jobs/blocks2020.json"))
work = {b["GEOID"] for b in blocks
        if min(s.distance(Point(*to_ft.transform(float(b["INTPTLON"]), float(b["INTPTLAT"])))) for s in stops) <= HALF}
homes = defaultdict(int)
for name in ["ma_od_main_JT00_2023.csv.gz", "ma_od_aux_JT00_2023.csv.gz"]:
    with gzip.open(HERE / "work-od" / name, "rt") as f:
        for r in csv.DictReader(f):
            if r["w_geocode"] in work:
                homes[r["h_geocode"][:12]] += int(r["S000"])
pts = json.load(open(HERE / "work-od/bg_points.json"))

z = zipfile.ZipFile(GTFS)
rd = lambda n: list(csv.DictReader(io.TextIOWrapper(z.open(n), "utf-8-sig")))
stop = {s["stop_id"]: s for s in rd("stops.txt")}
parent = lambda sid: stop[sid]["parent_station"] or sid
trips = {t["trip_id"]: t["route_id"] for t in rd("trips.txt")}
want = {"CR-Worcester", "CR-Fitchburg", "CR-Lowell", "CR-Haverhill", "CR-Newburyport"}
by_route = defaultdict(set)
with z.open("stop_times.txt") as f:
    for r in csv.DictReader(io.TextIOWrapper(f, "utf-8-sig")):
        rt = trips.get(r["trip_id"])
        if rt in want:
            by_route[rt].add(parent(r["stop_id"]))
def loc(sid):
    s = stop[sid]
    return s["stop_name"], s.get("municipality", ""), Point(*to_ft.transform(float(s["stop_lon"]), float(s["stop_lat"])))
core = {"Boston", "Cambridge", "Somerville"}
worc = [w for w in map(loc, by_route["CR-Worcester"]) if w[1] != "Boston" or w[0] == "Boston Landing"]
north = []
for r in ("CR-Lowell", "CR-Haverhill", "CR-Newburyport", "CR-Fitchburg"):
    for s in by_route[r]:
        n = loc(s)
        if n[1] not in core:
            north.append((n[0], n[1], n[2], "fitchburg" if r == "CR-Fitchburg" else "lowell_haverhill_newburyport"))
fitch_only = {s for s in by_route["CR-Fitchburg"]} - set().union(*(by_route[r] for r in ("CR-Lowell", "CR-Haverhill", "CR-Newburyport")))

grp = defaultdict(int)
dist = defaultdict(list)   # (straight-line miles to Kendall stop, jobs)
for g, n in homes.items():
    if g not in pts:
        continue
    p = Point(*to_ft.transform(*pts[g]))
    d = p.distance(kendall) / MILE
    if g.startswith("25017") and city.contains(p):
        continue
    if g.startswith("25025") and int(g[5:11]) < 900:
        grp["allston_brighton"] += n; dist["allston_brighton"].append((d, n)); continue
    wbest = min(worc, key=lambda s: s[2].distance(p))
    if wbest[2].distance(p) <= MILE:
        grp["worcester_line"] += n; dist["worcester_line"].append((d, n)); continue
    nbest = min(north, key=lambda s: s[2].distance(p))
    if nbest[2].distance(p) <= MILE:
        k = nbest[3]
        grp[k] += n; dist[k].append((d, n)); continue

def wmean(lst):
    return sum(d * n for d, n in lst) / sum(n for _, n in lst)
def wmedian(lst):
    lst = sorted(lst); half = sum(n for _, n in lst) / 2; c = 0
    for d, n in lst:
        c += n
        if c >= half:
            return d
DIST = {k: {"jobs": grp[k], "mean_straight_mi": round(wmean(v), 1), "median_straight_mi": round(wmedian(v), 1)}
        for k, v in dist.items()}

# ---------------------------------------------------------------------------------------------
# A. Downtown subway relief.
a_low = MARKETS["north_station"]["low"]["shift"] + MARKETS["worcester_line"]["low"]["shift"]
a_high = MARKETS["north_station"]["high"]["shift"] + MARKETS["worcester_line"]["high"]["shift"]
pool_jobs = grp["lowell_haverhill_newburyport"] + grp["worcester_line"]
TRANSIT_SHARE = {"low": 0.20, "high": 0.42}   # share of all workdays (remote days included in the low)
lehd_pool = {k: round(pool_jobs * s * 2) for k, s in TRANSIT_SHARE.items()}
lehd_switch = {"low": round(lehd_pool["low"] * 0.5), "high": lehd_pool["high"]}
A = {
    "question": "How many daily trips would the Grand Junction take off the downtown subway (Green/Orange to Red from North Station, Red from South Station)?",
    "inputs": {
        "study_2040_shift_from_transit": {"north_station": [MARKETS["north_station"]["low"]["shift"], MARKETS["north_station"]["high"]["shift"]],
                                          "worcester_line": [MARKETS["worcester_line"]["low"]["shift"], MARKETS["worcester_line"]["high"]["shift"]]},
        "study_2022_base_market": BASE_2022_MARKET,
        "lehd_2023_jobs_near_lines": {"lowell_haverhill_newburyport_station_areas": grp["lowell_haverhill_newburyport"],
                                      "worcester_line_station_areas": grp["worcester_line"],
                                      "fitchburg_line_station_areas_excluded": grp["fitchburg"]},
    },
    "assumptions": [
        "Study figures are daily one-way trips (the study compares them with commuter rail daily boardings).",
        "North Station market riders today ride the Green or Orange Line to Park Street or Downtown Crossing and the Red Line across the Longfellow Bridge; Worcester Line riders ride the Red Line from South Station through Downtown Crossing and Park Street. Both legs leave the subway if they switch.",
        "Allston-Brighton riders are left out: the study does not say how many use the downtown route, and today's fastest option for them is bus 64 plus the Red Line from Central.",
        "Fitchburg Line commuters are left out of the cross-check (the study leaves them out too; they can transfer at Porter).",
        "LEHD cross-check: one-way transit trips = jobs x transit share of workdays x 2. Low share 20% is the 2024 Cambridge TDM survey average (remote days counted). High share 42% is the 2022 PTDM transit share for Quincy, the study's analog for a one-seat rail ride to Kendall. Low takes half switching (study lower bound), high takes all (study upper bound).",
        "LODES counts jobs, not people; the LEHD work area is blocks within half a mile of the proposed stops, not the study's eastern Cambridge.",
    ],
    "results": {
        "study_based_2040_daily_trips": {"low": a_low, "high": a_high},
        "study_based_2022_daily_trips": {"low": sum(v[0] for v in BASE_2022_MARKET.values()), "high": sum(v[1] for v in BASE_2022_MARKET.values())},
        "lehd_crosscheck_transit_trips_in_pool": lehd_pool,
        "lehd_crosscheck_daily_trips_switching": lehd_switch,
        "context_gated_entries_oct_2022": "Study Tables 10 and 11 (MBTA gated entries, average weekday, October 2022): Kendall/MIT Red Line 8,544 daily boardings, South Station Red Line 7,847, Park Street Green Line 5,037. Gated counts leave out in-station transfers such as Green to Red at Park Street, which is the move North Station riders make today.",
    },
    "sources": [STUDY + ", Table 27, Table 29, Table 31, section 4.5",
                "LEHD LODES8 2023 OD: https://lehd.ces.census.gov/data/lodes/LODES8/ma/od/",
                "Cambridge 2024 TDM Program Report, Figure 1: https://www.cambridgema.gov/-/media/Files/CDD/Transportation/PTDM/2024tdmprogramreportfinal.pdf",
                "MBTA GTFS winter 2026-27 (station lists by line)"],
}

# ---------------------------------------------------------------------------------------------
# B. Travel time value.
VOT = 19.40          # USDOT BCA Guidance (May 2025 Update II), personal travel, 2023 $ per person-hour
WEEKDAYS = 255
def daily_minutes(case, key):
    tot = 0.0
    for m, v in MARKETS.items():
        s = max(SAVE[m][key], 0.0)
        tot += v[case]["shift"] * s + v[case]["new"] * s * 0.5   # rule of half for new riders
    return tot
min_low = daily_minutes("low", "actual_min")
min_high = daily_minutes("high", "perceived_min")
ben = {"low": min_low / 60 * VOT * WEEKDAYS, "high": min_high / 60 * VOT * WEEKDAYS}

def crf(r, n):
    return r / (1 - (1 + r) ** -n)
ann = {}
for r in (0.07, 0.031):
    for n in (30, 40):
        ann[f"{r:.3f}_{n}y"] = {k: v * crf(r, n) for k, v in CAPITAL_2024.items()}

# Operating cost (study gives none): NTD 2024 MBTA commuter rail unit costs.
OPEX_PER_CAR_MILE, OPEX_PER_CAR_HOUR = 22.60, 637.64
SPAN_H, DAYS_OP = 18, 365
car_miles = 8 * SPAN_H * ROUTE_MILES * CARS_PER_TRAIN * DAYS_OP          # 4 trains/h each way
car_hours = TRAINSETS_IN_SERVICE * CARS_PER_TRAIN * SPAN_H * DAYS_OP
opex = {"low": car_miles * OPEX_PER_CAR_MILE, "high": car_hours * OPEX_PER_CAR_HOUR}

bcr = {}
for key, a in ann.items():
    cost_lo = a["low"] + opex["low"]
    cost_hi = a["high"] + opex["high"]
    bcr[key] = {"annual_cost_low": round(cost_lo), "annual_cost_high": round(cost_hi),
                "ratio_low": round(ben["low"] / cost_hi, 3), "ratio_high": round(ben["high"] / cost_lo, 3)}

B = {
    "question": "What is the travel time the Grand Junction saves worth each year, against its annualized cost?",
    "inputs": {
        "minutes_saved_per_trip": SAVE,
        "riders_2040_15min": MARKETS,
        "value_of_time_usd_per_hour_2023": VOT,
        "weekdays_per_year": WEEKDAYS,
        "capital_2024_usd": CAPITAL_2024,
        "operating_cost_inputs": {"usd_per_car_mile": OPEX_PER_CAR_MILE, "usd_per_car_hour": OPEX_PER_CAR_HOUR,
                                  "service_hours_per_day": SPAN_H, "days_per_year": DAYS_OP,
                                  "annual_car_miles": car_miles, "annual_car_hours": car_hours},
    },
    "assumptions": [
        "Low case: study lower-bound riders x actual minutes saved against today's fastest option, recomputed from current MBTA schedules (trip_times.json). High case: study upper-bound riders x perceived minutes saved (study weights: walk 1.6, first wait 1.1, transfer wait 2.45, 8-minute transfer penalty), which stands in for USDOT's practice of valuing walking and waiting above in-vehicle time.",
        "Grand Junction times are the study's 15-minute-headway figures (Tables 28, 30, 32).",
        "With the study's own 2016-era headways, the North Station market saves no actual minutes (19.8 today vs 20.5); with current schedules it saves 1.7 minutes, and 3.6 to 6.7 perceived minutes from skipping a transfer.",
        "Riders switching from other transit get the full saving; new riders get half (rule of half).",
        "The 2,350 intra-Cambridge riders get no time value: the study computes no saving for them.",
        "255 weekdays a year; weekend riders not counted. Study counts treated as one-way trips; if they are commuters making two trips a day, benefits double.",
        "Value of time $19.40 per person-hour (USDOT personal travel, 2023 dollars), not inflated to 2024 dollars.",
        "Capital annualized with a capital recovery factor at 7% (USDOT May 2025 guidance, following the reinstated 1992 OMB Circular A-94) and 3.1% (USDOT 2024 guidance) over 30 and 40 years; no residual value.",
        "Operating cost: the study gives none. Low uses NTD 2024 MBTA commuter rail cost per car-mile ($22.60) x 1,296 car-miles a day; high uses cost per car-hour ($637.64) x 4 trains x 2 cars x 18 hours. Both assume 18 service hours, 365 days. MBTA commuter rail unit costs reflect long diesel trains; a short electric shuttle could cost less per car.",
    ],
    "results": {
        "daily_minutes_saved": {"low": round(min_low), "high": round(min_high)},
        "annual_travel_time_value_usd": {k: round(v) for k, v in ben.items()},
        "annual_travel_time_value_if_round_trips_usd": {k: round(2 * v) for k, v in ben.items()},
        "annualized_capital_usd": {k: {kk: round(vv) for kk, vv in v.items()} for k, v in ann.items()},
        "annual_operating_cost_usd": {k: round(v) for k, v in opex.items()},
        "benefit_cost_travel_time_only": bcr,
        "note": "Travel time only. Leaves out crowding relief on the Red and Green Lines, reliability and Red Line shutdown backup, intra-Cambridge riders, weekend and event trips, emissions, safety, land value and development, and residual asset value.",
    },
    "sources": [
        STUDY + ", Tables 28 to 33, 38, 53, 55; section 4.3.1, 5.3",
        "USDOT Benefit-Cost Analysis Guidance for Discretionary Grant Programs, May 2025 Update II (values as reproduced in NCDOT BCA Technical Memorandum, Exhibit 1): https://www.transportation.gov/sites/dot.gov/files/2025-05/Benefit%20Cost%20Analysis%20Guidance%202025%20Update%20II%20%28Final%29.pdf ; a December 2025 (2026 update) version restates values in 2024 dollars: https://www.transportation.gov/sites/dot.gov/files/2025-12/Benefit%20Cost%20Analysis%20Guidance%202026%20Update%20(Final).pdf",
        "USDOT Revised Departmental Guidance on Valuation of Travel Time in Economic Analysis: https://www.transportation.gov/office-policy/transportation-policy/revised-departmental-guidance-valuation-travel-time-economic",
        "USDOT BCA Guidance 2024 Update (3.1% discount rate): https://www.transportation.gov/sites/dot.gov/files/2023-12/Benefit%20Cost%20Analysis%20Guidance%202024%20Update.pdf",
        "FTA National Transit Database 2024 agency profile, MBTA (NTD ID 10003), commuter rail: https://www.transit.dot.gov/sites/fta.dot.gov/files/transit_agency_profile_doc/2024/10003.pdf (unit costs read from a search extract; the PDF itself refused automated download)",
        "trip_times.json (MBTA GTFS winter 2026-27)",
    ],
}

# ---------------------------------------------------------------------------------------------
# C. Climate.
G_PER_MILE = 400.0                  # EPA average passenger vehicle
CIRCUITY = {"low": 1.2, "high": 1.4}
DIST_GROUP = {"north_station": "lowell_haverhill_newburyport", "worcester_line": "worcester_line", "allston_brighton": "allston_brighton"}
def vmt_study(case):
    return sum(MARKETS[m][case]["new"] * DIST[DIST_GROUP[m]]["mean_straight_mi"] * CIRCUITY[case] for m in MARKETS)
SOV_SHARE = 0.30                    # 2024 Cambridge TDM survey, share of all workdays driving alone
SWITCH = {"low": 0.05, "high": 0.15}
def vmt_scenario(case):
    tot, trips = 0.0, 0.0
    for g in ("lowell_haverhill_newburyport", "worcester_line", "allston_brighton"):
        t = DIST[g]["jobs"] * SOV_SHARE * SWITCH[case] * 2
        trips += t
        tot += t * DIST[g]["mean_straight_mi"] * CIRCUITY[case]
    return trips, tot
C_res = {}
for case in ("low", "high"):
    trips_s = sum(MARKETS[m][case]["new"] for m in MARKETS)
    v_s = vmt_study(case) * WEEKDAYS
    tr2, v2 = vmt_scenario(case)
    v2 *= WEEKDAYS
    C_res[case] = {
        "study_new_transit_trips_per_day": trips_s,
        "study_vmt_per_year": round(v_s), "study_t_co2_per_year": round(v_s * G_PER_MILE / 1e6),
        "scenario_car_trips_per_day": round(tr2),
        "scenario_vmt_per_year": round(v2), "scenario_t_co2_per_year": round(v2 * G_PER_MILE / 1e6),
    }
CAMB_TRANSPORT_2024 = 127616
CAMB_TOTAL_2024 = 1470775
for case in C_res:
    C_res[case]["scenario_share_of_cambridge_2024_transport_emissions"] = round(C_res[case]["scenario_t_co2_per_year"] / CAMB_TRANSPORT_2024, 4)
C = {
    "question": "How many car commutes could the line replace, and how much CO2 would that avoid?",
    "inputs": {
        "lehd_home_groups_and_distances_to_kendall_stop": DIST,
        "epa_g_co2_per_mile": G_PER_MILE,
        "cambridge_2024_transportation_t_co2e": CAMB_TRANSPORT_2024,
        "cambridge_2024_total_t_co2e": CAMB_TOTAL_2024,
        "cambridge_2024_sov_share_of_workdays": SOV_SHARE,
    },
    "assumptions": [
        "Study-based: the study's 'new transit users' (Tables 29, 31, 33) are the only riders it attributes to mode shift; each is treated as one car trip avoided (no carpool, no ride-hail deadheading).",
        "Stated-share scenario: Kendall-area jobs held by people living near Lowell, Haverhill, Newburyport/Rockport and Worcester Line stations and in Allston-Brighton (LEHD 2023) x 30% drive-alone share of workdays (2024 Cambridge TDM survey) x 5% to 15% switching (our assumption) x 2 trips a day.",
        "Trip length: job-weighted mean straight-line distance from home block group to the Kendall Square stop, times 1.2 (low) or 1.4 (high) for road circuity. The whole drive is counted; drivers who would drive to a station are not netted out.",
        "Intra-Cambridge riders are assumed not to come from cars.",
        "Electricity for the trains is omitted: the study gives no energy per car-mile. Battery-electric trains charged from the grid would offset part of the avoided CO2.",
        "Cambridge's inventory counts trips by Cambridge-registered vehicles (resident activity method), so most avoided miles, driven by suburban commuters, would not show up in the city's own inventory; the comparison is for scale only.",
    ],
    "results": C_res,
    "context": {
        "cambridge_goal": "Net zero greenhouse gas emissions by 2050; the Zero Emissions Transportation Plan (2025) aims to eliminate emissions from private on-road vehicles, which it says are 94% of city transportation emissions, and lists reducing car trips as one of six action areas.",
        "cambridge_2024_inventory": "Transportation 127,616 t CO2e in 2024 (8.7% of 1,470,775 t total); on-road 126,438 t; down from 162,938 t in 2012.",
    },
    "sources": [
        STUDY + ", Tables 29, 31, 33",
        "EPA, Greenhouse Gas Emissions from a Typical Passenger Vehicle (about 400 g CO2 per mile, 22.2 mpg; updated June 3, 2026): https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle",
        "City of Cambridge, Community-wide Greenhouse Gas Inventory, Methodology for 2020-2024 Inventories (May 2026), Tables 36 and 37: https://www.cambridgema.gov/-/media/Files/officeofsustainability/sustainablecambridge/ghginventory/coc_methodologyreport_final_v21.pdf",
        "City of Cambridge greenhouse gas inventory page: https://www.cambridgema.gov/sustainable/greenhousegasinventory",
        "Cambridge Zero Emissions Transportation Plan, 2025 summary: https://www.cambridgema.gov/-/media/Files/Traffic/zetpreport/Translations/englishzeroemissionstpsummary.pdf",
        "Cambridge 2024 TDM Program Report, Figure 1: https://www.cambridgema.gov/-/media/Files/CDD/Transportation/PTDM/2024tdmprogramreportfinal.pdf",
        "LEHD LODES8 2023 OD files",
    ],
}

out = {
    "description": "Rough estimates of Grand Junction benefits: downtown subway relief, travel time value, climate. All figures are estimates; every assumption is listed.",
    "study_core_ridership_2040_15min": CORE_TOTAL_2040,
    "intra_cambridge_riders_2040": INTRA_CAMBRIDGE_2040,
    "A_downtown_subway_relief": A,
    "B_travel_time_value": B,
    "C_climate": C,
}
json.dump(out, open(HERE / "benefits.json", "w"), indent=1)
print(json.dumps({"SAVE": SAVE, "DIST": DIST, "A": A["results"], "B": B["results"], "C": C["results"]}, indent=1))
