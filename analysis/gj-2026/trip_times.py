"""Recompute 2024 Grand Junction Transit Study "existing" transit trip times to
Kendall Square (10 Cambridge Center) from the current MBTA GTFS feed.

Replicates Tables 28, 30 and 32 of the 2024 study (WSP for the Cambridge
Redevelopment Authority). Study rules (section 4.3.1):
  * walk/access: Google Maps distances at 175 ft/min. We have no Google Maps
    routing here, so the study's own walk minutes are kept for every route the
    study priced. Only routes the study did not price get a walk estimate.
  * first wait: half the AM peak headway; for commuter rail with headways over
    20 min the rule is 12.25 + (headway - 30)/8, capped at 15. The study's
    Table 32 actually shows 13 min for a ~26 min headway (plain half headway),
    so both are reported and the half-headway value is the primary one.
  * transfer wait: half the AM peak headway.
  * in-vehicle: scheduled AM peak run times.
Totals = first wait + transfer wait + walk + in-vehicle (transfer penalty and
perceived time are not part of the study's "total time").

AM peak here = departures from the boarding stop between 7:30 and 9:00 am on
Tuesday 12 January 2027. Headway = mean gap between those departures.
In-vehicle = median scheduled run time over those departures.

Usage: python3 trip_times.py [path/to/MBTA_GTFS.zip]
Writes trip_times.json next to this script.
"""
import json
import math
import os
import statistics as stats
import sys
import zipfile

import pandas as pd

GTFS = (sys.argv[1] if len(sys.argv) > 1 else
        (os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip")))
DATE = "20270112"  # a Tuesday, no calendar exceptions, not a holiday week
WIN = (7 * 60 + 30, 9 * 60)  # minutes after midnight
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "trip_times.json")

# 10 Cambridge Center: NW corner of Broadway and Ames St (approximate point).
TCC = (42.3633, -71.0880)

Z = zipfile.ZipFile(GTFS)


def rd(name, **kw):
    return pd.read_csv(Z.open(name), dtype=str, **kw)


def mins(t):
    h, m, s = map(int, t.split(":"))
    return h * 60 + m + s / 60


def fmt(m):
    return "%02d:%02d" % (int(m // 60), int(round(m % 60)) % 60)


def feet(a, b):
    dy = (a[0] - b[0]) * 364000
    dx = (a[1] - b[1]) * 364000 * math.cos(math.radians(42.36))
    return math.hypot(dx, dy)


# ---------------------------------------------------------------- load feed
feed_info = rd("feed_info.txt").iloc[0].to_dict()
cal = rd("calendar.txt")
cdates = rd("calendar_dates.txt")
dow = "tuesday"
active = set(cal[(cal.start_date <= DATE) & (cal.end_date >= DATE) & (cal[dow] == "1")].service_id)
for _, r in cdates[cdates.date == DATE].iterrows():
    (active.add if r.exception_type == "1" else active.discard)(r.service_id)

trips = rd("trips.txt")
trips = trips[trips.service_id.isin(active)]
stops = rd("stops.txt")
parent = {s: (p if isinstance(p, str) and p else s) for s, p in zip(stops.stop_id, stops.parent_station)}
coords = {s: (float(a), float(b)) for s, a, b in zip(stops.stop_id, stops.stop_lat, stops.stop_lon)
          if isinstance(a, str)}

keep_routes = {"Red", "Orange", "Green-B", "Green-C", "Green-D", "Green-E", "CR-Worcester", "64"}
trips_k = trips[trips.route_id.isin(keep_routes)]
st = rd("stop_times.txt", usecols=["trip_id", "arrival_time", "departure_time", "stop_id", "stop_sequence"])
st = st[st.trip_id.isin(set(trips_k.trip_id))].copy()
st["dep"] = st.departure_time.map(mins)
st["arr"] = st.arrival_time.map(mins)
st["seq"] = st.stop_sequence.astype(int)
st["parent"] = st.stop_id.map(lambda s: parent.get(s, s))
st = st.merge(trips_k[["trip_id", "route_id", "direction_id"]], on="trip_id")


def leg(routes, frm, to, by="parent", window=WIN):
    """Scheduled legs on `routes` from stop/station `frm` to `to`,
    departing `frm` inside `window`. Returns dict with headway, run time."""
    s = st[st.route_id.isin(routes)]
    a = s[s[by] == frm][["trip_id", "dep", "seq", "route_id"]]
    b = s[s[by] == to][["trip_id", "arr", "seq"]]
    j = a.merge(b, on="trip_id", suffixes=("_a", "_b"))
    j = j[j.seq_b > j.seq_a]
    j = j[(j.dep >= window[0]) & (j.dep < window[1])].sort_values("dep")
    deps = list(j.dep)
    gaps = [y - x for x, y in zip(deps, deps[1:])]
    run = [b_ - a_ for a_, b_ in zip(j.dep, j.arr)]
    return {
        "routes": sorted(set(j.route_id)),
        "from": frm, "to": to,
        "departures_in_window": len(deps),
        "departure_times": [fmt(d) for d in deps],
        "mean_headway_min": round(stats.mean(gaps), 2) if gaps else None,
        "max_headway_min": round(max(gaps), 1) if gaps else None,
        "median_run_min": round(stats.median(run), 2) if run else None,
        "run_min_range": [round(min(run), 1), round(max(run), 1)] if run else None,
    }


def cr_wait(h):
    """Study commuter rail first-wait rule."""
    if h <= 20:
        return h / 2
    return min(15.0, 12.25 + (h - 30) / 8)


def r1(x):
    return round(x, 1)


# ------------------------------------------------------------------ legs
BL, SS, KEN, NS, PARK, DTX = ("place-WML-0035", "place-sstat", "place-knncl",
                              "place-north", "place-pktrm", "place-dwnxg")
GREEN = ["Green-B", "Green-C", "Green-D", "Green-E"]

cr_bl_ss = leg(["CR-Worcester"], BL, SS)
red_ss_ken = leg(["Red"], SS, KEN)
grn_ns_park = leg(GREEN, NS, PARK)
red_park_ken = leg(["Red"], PARK, KEN)
org_ns_dtx = leg(["Orange"], NS, DTX)
red_dtx_ken = leg(["Red"], DTX, KEN)

# Route 64: boarding stop nearest Boston Landing, alighting stop nearest 10CC
r64 = st[(st.route_id == "64") & (st.direction_id == "1")]  # toward Kendall
r64_stops = set(r64.stop_id)
alight64 = min(r64_stops, key=lambda s: feet(coords[s], TCC))
# only stops served before alight64 on trips heading to Kendall
t_k = r64[r64.stop_id == alight64][["trip_id", "seq"]]
up = r64.merge(t_k, on="trip_id", suffixes=("", "_k"))
up = up[up.seq < up.seq_k]
board64 = min(set(up.stop_id), key=lambda s: feet(coords[s], coords["place-WML-0035"]))
bus64 = leg(["64"], board64, alight64, by="stop_id")
stopname = dict(zip(stops.stop_id, stops.stop_name))
bus64["from_name"] = stopname[board64]
bus64["to_name"] = stopname[alight64]
bus64["board_ft_from_boston_landing"] = round(feet(coords[board64], coords[BL]))
bus64["alight_ft_from_10_cambridge_center"] = round(feet(coords[alight64], TCC))

# Variant: bus 64 to Central Square, then Red Line to Kendall/MIT
CEN = "place-cntsq"
central64 = min(set(up.stop_id), key=lambda s: feet(coords[s], coords[CEN]))
bus64_cen = leg(["64"], board64, central64, by="stop_id")
bus64_cen["to_name"] = stopname[central64]
red_cen_ken = leg(["Red"], CEN, KEN)
# transfer walk not priced by the study: straight line x 1.3 at 175 ft/min
walk_cen = round(feet(coords[central64], coords[CEN]) * 1.3 / 175, 1)

# Whole-day Red Line run times, to show any slow-zone padding by time of day
def red_profile(frm, to):
    out = {}
    for lo in range(6 * 60, 22 * 60, 120):
        l = leg(["Red"], frm, to, window=(lo, lo + 120))
        out[fmt(lo) + "-" + fmt(lo + 120)] = {"median_run_min": l["median_run_min"],
                                              "mean_headway_min": l["mean_headway_min"]}
    return out


# Worcester Line inbound trains that skip Boston Landing in the window
w = st[(st.route_id == "CR-Worcester") & (st.direction_id == "1")]
ss_arr = w[w.parent == SS][["trip_id", "arr"]]
bl_trips = set(w[w.parent == BL].trip_id)
skip = ss_arr[(~ss_arr.trip_id.isin(bl_trips)) & (ss_arr.arr >= WIN[0]) & (ss_arr.arr < WIN[1] + 30)]

# ------------------------------------------------------------------ trips
svc = {"gtfs_feed": feed_info.get("feed_version"), "service_date": "2027-01-12 (Tuesday)",
       "window": "departures from each boarding stop 07:30-09:00"}
results = []

# Table 32: Allston/Brighton residents (origin Boston Landing area), existing
h_cr = cr_bl_ss["mean_headway_min"]
fw_half = min(15.0, h_cr / 2)
fw_rule = cr_wait(h_cr)
tw_red_ss = red_ss_ken["mean_headway_min"] / 2
ivt = cr_bl_ss["median_run_min"] + red_ss_ken["median_run_min"]
walk = 13.0
tot = fw_half + tw_red_ss + walk + ivt
a_matched = {
    "route": "Commuter rail Boston Landing to South Station, Red Line to Kendall/MIT, walk",
    "first_wait": r1(fw_half), "first_wait_formula_variant": r1(fw_rule),
    "transfer_wait": r1(tw_red_ss), "walk": walk, "in_vehicle": r1(ivt),
    "total": r1(tot), "total_with_formula_first_wait": r1(fw_rule + tw_red_ss + walk + ivt),
    "legs": [cr_bl_ss, red_ss_ken],
}
fw64 = bus64["mean_headway_min"] / 2
a_bus = {
    "route": "MBTA bus 64 from %s to %s, walk" % (bus64["from_name"], bus64["to_name"]),
    "first_wait": r1(fw64), "transfer_wait": 0, "walk": 7.0,
    "in_vehicle": r1(bus64["median_run_min"]),
    "total": r1(fw64 + 7.0 + bus64["median_run_min"]), "legs": [bus64],
}
tw_rc = red_cen_ken["mean_headway_min"] / 2
ivt_bc = bus64_cen["median_run_min"] + red_cen_ken["median_run_min"]


def bus_central(first, transfer_extra, base_walk):
    return {
        "route": "Bus 64 to %s, Red Line Central to Kendall/MIT, walk" % bus64_cen["to_name"],
        "first_wait": r1(first), "transfer_wait": r1(transfer_extra + tw_rc),
        "walk": r1(base_walk + walk_cen), "in_vehicle": r1(ivt_bc),
        "total": r1(first + transfer_extra + tw_rc + base_walk + walk_cen + ivt_bc),
        "legs": [bus64_cen, red_cen_ken],
        "note": "Walk is the study's bus walk plus an estimated %.1f min transfer walk at Central (straight line x 1.3 at 175 ft/min)." % walk_cen,
    }


a_bc = bus_central(fw64, 0, 7.0)
a_opts = [a_matched, a_bus, a_bc]
results.append({
    "trip": "Allston to Kendall (study Table 32, residents not transferring from the Worcester Line)",
    "study_today_min": 53.5, "study_today_route": "Via South Station and Red Line",
    "study_components": {"first_wait": 13, "transfer_wait": 2.5, "walk": 13, "in_vehicle": 25},
    "study_bus64_min": 39.0,
    "study_bus64_components": {"first_wait": 10, "walk": 7, "in_vehicle": 22},
    "study_grand_junction_15min_min": 23.5,
    "our_today_min": a_matched["total"],
    "study_matched_route": a_matched,
    "fastest_current_option": min(a_opts, key=lambda o: o["total"]),
    "bus64_current": a_bus,
    "bus64_to_central_then_red": a_bc,
    "notes": [
        "Walk minutes are the study's (13 for rail, 7 for bus 64); no new walk routing was done.",
        "Study Table 32 itself lists bus 64 at 39 min, faster than the 53.5 min rail route; on today's schedule bus 64 takes %.0f min in-vehicle (study: 22), so its total is %.1f." % (bus64["median_run_min"], a_bus["total"]),
        "West Station does not exist; Boston Landing is the proxy origin, as in the study.",
    ],
})

# Table 30: Worcester Line riders transferring at Boston Landing / West Station
b_tot = tw_red_ss + 8.0 + ivt
b_matched = {
    "route": "Stay on Worcester Line train to South Station, Red Line to Kendall/MIT, walk",
    "first_wait": 0, "transfer_wait": r1(tw_red_ss), "walk": 8.0, "in_vehicle": r1(ivt),
    "total": r1(b_tot), "legs": [cr_bl_ss, red_ss_ken],
}
b_bus = {
    "route": "Get off at Boston Landing, bus 64 to Kendall, walk",
    "first_wait": 0, "transfer_wait": r1(fw64), "walk": 9.0,
    "in_vehicle": r1(bus64["median_run_min"]),
    "total": r1(fw64 + 9.0 + bus64["median_run_min"]), "legs": [bus64],
}
b_bc = bus_central(0, fw64, 9.0)
b_opts = [b_matched, b_bus, b_bc]
results.append({
    "trip": "Worcester Line to Kendall (study Table 30, riders transferring at Boston Landing)",
    "study_today_min": 35.5, "study_today_route": "Via Red Line (stay on to South Station)",
    "study_components": {"transfer_wait": 2.5, "walk": 8, "in_vehicle": 25},
    "study_bus64_min": 41.0,
    "study_grand_junction_15min_min": 19.5,
    "our_today_min": b_matched["total"],
    "study_matched_route": b_matched,
    "fastest_current_option": min(b_opts, key=lambda o: o["total"]),
    "bus64_current": b_bus,
    "bus64_to_central_then_red": b_bc,
    "notes": [
        "Measured from the train at Boston Landing, so in-vehicle includes the Boston Landing to South Station ride, as in the study (25 min in-vehicle).",
        "Riders boarding west of Boston Landing on trains that skip it would also count the Grand Junction transfer differently; not modeled.",
    ],
})

# Table 28: North Station (North Side commuter rail) to Kendall
tw_g = grn_ns_park["mean_headway_min"] / 2
tw_rp = red_park_ken["mean_headway_min"] / 2
c_rg = {
    "route": "Green Line (D or E) North Station to Park Street, Red Line to Kendall/MIT, walk",
    "first_wait": 0, "transfer_wait": r1(tw_g + tw_rp), "walk": 7.0,
    "in_vehicle": r1(grn_ns_park["median_run_min"] + red_park_ken["median_run_min"]),
    "total": r1(tw_g + tw_rp + 7.0 + grn_ns_park["median_run_min"] + red_park_ken["median_run_min"]),
    "legs": [grn_ns_park, red_park_ken],
}
tw_o = org_ns_dtx["mean_headway_min"] / 2
tw_rd = red_dtx_ken["mean_headway_min"] / 2
c_ro = {
    "route": "Orange Line North Station to Downtown Crossing, Red Line to Kendall/MIT, walk",
    "first_wait": 0, "transfer_wait": r1(tw_o + tw_rd), "walk": 8.0,
    "in_vehicle": r1(org_ns_dtx["median_run_min"] + red_dtx_ken["median_run_min"]),
    "total": r1(tw_o + tw_rd + 8.0 + org_ns_dtx["median_run_min"] + red_dtx_ken["median_run_min"]),
    "legs": [org_ns_dtx, red_dtx_ken],
}
results.append({
    "trip": "North Station to Kendall (study Table 28, North Side commuter rail riders)",
    "study_today_min": 19.8, "study_today_route": "Via Red and Green Lines",
    "study_components": {"transfer_wait": 3.8, "walk": 7, "in_vehicle": 9},
    "study_red_orange_min": 24.0,
    "study_grand_junction_15min_min": 20.5,
    "our_today_min": c_rg["total"],
    "study_matched_route": c_rg,
    "red_orange_current": c_ro,
    "fastest_current_option": c_rg if c_rg["total"] <= c_ro["total"] else c_ro,
    "notes": [
        "Study assumed 5 min headways on each Green branch (combined ~2.5 min). Today only the D and E branches serve North Station.",
        "EZRide shuttle (study: 28.9 min) is not in the MBTA feed; not recomputed.",
        "Walk minutes are the study's (7 for Green/Red, 8 for Orange/Red).",
    ],
})

out = {
    "description": "2024 Grand Junction Transit Study existing-transit trip times to 10 Cambridge Center, recomputed from the current MBTA GTFS feed using the study's components.",
    "method": __doc__.strip(),
    "service": svc,
    "trips": results,
    "red_line_profiles": {
        "South Station to Kendall/MIT": red_profile(SS, KEN),
        "Park Street to Kendall/MIT": red_profile(PARK, KEN),
    },
    "worcester_inbound_skipping_boston_landing_0730_0930_arrivals": [fmt(x) for x in sorted(skip.arr)],
    "cannot_determine": [
        "Exact walk times (no Google Maps routing); the study's walk minutes are reused.",
        "EZRide shuttle times (not in the MBTA feed).",
        "Reliability or real-world delays; GTFS gives scheduled times only.",
        "The 2018 and 2016 schedules the study used are not on hand, so leg-by-leg change is inferred from the study's totals.",
    ],
}
with open(OUT, "w") as f:
    json.dump(out, f, indent=1)

for r in results:
    print(r["trip"])
    print("  study %.1f  ours %.1f  fastest now %.1f (%s)" % (
        r["study_today_min"], r["our_today_min"], r["fastest_current_option"]["total"],
        r["fastest_current_option"]["route"]))
print("wrote", OUT)
