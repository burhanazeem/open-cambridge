"""Actual cross-town bus trip times between Allston and Kendall, and Red Line
disruptions affecting Kendall/MIT, for the Grand Junction story.

Part A (computed here): observed weekday trip times on MBTA route 64 (Oak Square
to Kendall/MIT via Union Square Allston, Cambridge St and Central Square) and
route 70 (Waltham to University Park via Western Ave and Central Square), 2025
and 2026, compared with the GTFS schedule and with the 2024 Grand Junction
study's 23.5 minute West Station to Kendall rail time (Table 32).

Data source for observed times: the TransitMatters Data Dashboard public API
(dashboard-api.labs.transitmatters.org), which republishes the MBTA's bus
arrival/departure events (the same events as the MBTA Open Data Portal's
"MBTA Bus Arrival Departure Times" files) for route timepoints. The MBTA's own
yearly zip files are 350 to 404 MB, above this project's 5 MB download limit,
so they were not downloaded.

Part B (Red Line disruptions) is a hand-built, cited list kept in DISRUPTIONS
below; this script only totals affected calendar days per year.

Run:  python3 bus_and_shutdowns.py
Writes bus_and_shutdowns.json next to this file. API responses are cached in
work-bus/ so reruns do not hit the API again.
"""

import csv
import datetime as dt
import io
import json
import os
import statistics
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "work-bus")
GTFS_ZIP = (os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip"))
UA = "open-data-client/1.0"
API = "https://dashboard-api.labs.transitmatters.org/api/traveltimes/{d}?from_stop={a}&to_stop={b}"

# 2024 Grand Junction study, Table 32 (West Station/Boston Landing to 10 Cambridge
# Center, Allston-Brighton workers), 15-minute headway option. The 23.5 minutes
# is a door-to-door total: 7.5 wait + 8 walk/access + 8 in-vehicle.
GJ_RAIL_TOTAL_MIN = 23.5
GJ_RAIL_IN_VEHICLE_MIN = 8.0
# Same table, existing route 64: 10 wait + 7 walk/access + 22 in-vehicle = 39.
STUDY_BUS64_WAIT_MIN = 10.0
STUDY_BUS64_WALK_MIN = 7.0
STUDY_BUS64_IN_VEHICLE_MIN = 22.0
STUDY_BUS64_TOTAL_MIN = 39.0

START = dt.date(2025, 1, 2)
END = dt.date(2026, 12, 23)

# Weekday holidays with Saturday or Sunday-style service (MBTA), excluded.
HOLIDAYS = {
    "2025-01-01", "2025-01-20", "2025-02-17", "2025-04-21", "2025-05-26",
    "2025-06-19", "2025-07-04", "2025-09-01", "2025-10-13", "2025-11-11",
    "2025-11-27", "2025-11-28", "2025-12-25", "2025-12-26",
    "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-20", "2026-05-25",
    "2026-06-19", "2026-07-03", "2026-09-07", "2026-10-12", "2026-11-11",
    "2026-11-26", "2026-11-27", "2026-12-25",
}

# Timepoint pairs (TransitMatters ids are route-direction-GTFS stop id).
PAIRS = {
    "64_in_allston_ramps_to_kendall": {
        "route": "64", "from": "64-1-1116", "to": "64-1-2231",
        "from_name": "Cambridge St @ Mass Pike Exit (Allston, next to the West Station site)",
        "to_name": "Main St @ Kendall Station (Kendall/MIT busway)",
        "gtfs_from": "1116", "gtfs_to": "2231", "gtfs_dir": "1",
        "peak": "am",
    },
    "64_in_union_sq_to_kendall": {
        "route": "64", "from": "64-1-1110", "to": "64-1-2231",
        "from_name": "N Beacon St @ Cambridge St (Union Square, Allston; about 0.6 mi from Boston Landing)",
        "to_name": "Main St @ Kendall Station (Kendall/MIT busway)",
        "gtfs_from": "1110", "gtfs_to": "2231", "gtfs_dir": "1",
        "peak": "am",
    },
    "64_out_kendall_to_allston_ramps": {
        "route": "64", "from": "64-0-2231", "to": "64-0-1190",
        "from_name": "Main St @ Kendall Station (Kendall/MIT busway)",
        "to_name": "Cambridge St @ Seattle St (Allston turnpike ramps timepoint)",
        "gtfs_from": "2231", "gtfs_to": "1190", "gtfs_dir": "0",
        "peak": "pm",
    },
    "70_in_western_n_harvard_to_university_park": {
        "route": "70", "from": "70-1-1051", "to": "70-1-730",
        "from_name": "Western Ave @ Travis St (North Harvard St timepoint, Allston)",
        "to_name": "Franklin St @ Sidney St (University Park, Cambridge; about 0.5 mi short of Kendall)",
        "gtfs_from": "1051", "gtfs_to": "730", "gtfs_dir": "1",
        "peak": "am",
    },
}

PEAK = {"am": (dt.time(7, 0), dt.time(9, 0)), "pm": (dt.time(16, 0), dt.time(18, 30))}


def weekdays():
    d = START
    while d <= END:
        if d.weekday() < 5 and d.isoformat() not in HOLIDAYS:
            yield d
        d += dt.timedelta(days=1)


def fetch(day, pair_key):
    p = PAIRS[pair_key]
    path = os.path.join(CACHE, pair_key, f"{day.isoformat()}.json")
    if os.path.exists(path):
        with open(path) as f:
            return day, json.load(f)
    url = API.format(d=day.isoformat(), a=p["from"], b=p["to"])
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read().decode())
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w") as f:
                json.dump(data, f)
            time.sleep(0.2)
            return day, data
        except Exception as e:  # noqa: BLE001
            err = str(e)
            time.sleep(2 * (attempt + 1))
    return day, {"error": err}


def pct(vals, q):
    vals = sorted(vals)
    if not vals:
        return None
    k = (len(vals) - 1) * q
    lo, hi = int(k), min(int(k) + 1, len(vals) - 1)
    return vals[lo] + (vals[hi] - vals[lo]) * (k - lo)


def summarize(trips):
    mins = [t["travel_time_sec"] / 60 for t in trips]
    if not mins:
        return {"n_trips": 0}
    bench = [t["benchmark_travel_time_sec"] / 60 for t in trips if t.get("benchmark_travel_time_sec")]
    return {
        "n_trips": len(mins),
        "median_min": round(statistics.median(mins), 1),
        "p90_min": round(pct(mins, 0.9), 1),
        "p10_min": round(pct(mins, 0.1), 1),
        "share_slower_than_study_bus_22_min": round(sum(m > STUDY_BUS64_IN_VEHICLE_MIN for m in mins) / len(mins), 3),
        "median_vs_rail_in_vehicle_ratio": round(statistics.median(mins) / GJ_RAIL_IN_VEHICLE_MIN, 1),
        "tm_benchmark_median_min": round(statistics.median(bench), 1) if bench else None,
    }


def gtfs_schedule(sample_date="20270113"):
    """Scheduled run time between each pair's stops, for trips departing in the
    peak window on one regular weekday of the Winter 2027 GTFS feed."""
    z = zipfile.ZipFile(GTFS_ZIP)

    def rows(name):
        return csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig"))

    sd = dt.datetime.strptime(sample_date, "%Y%m%d").date()
    dow = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"][sd.weekday()]
    active = {r["service_id"] for r in rows("calendar.txt")
              if r[dow] == "1" and r["start_date"] <= sample_date <= r["end_date"]}
    for r in rows("calendar_dates.txt"):
        if r["date"] == sample_date:
            (active.add if r["exception_type"] == "1" else active.discard)(r["service_id"])
    routes = {p["route"] for p in PAIRS.values()}
    trips = {r["trip_id"]: r for r in rows("trips.txt")
             if r["route_id"] in routes and r["service_id"] in active}
    times = {}
    for r in rows("stop_times.txt"):
        if r["trip_id"] in trips:
            times.setdefault(r["trip_id"], {})[r["stop_id"]] = r["departure_time"]

    def secs(s):
        h, m, x = map(int, s.split(":"))
        return h * 3600 + m * 60 + x

    out = {}
    for key, p in PAIRS.items():
        lo, hi = PEAK[p["peak"]]
        runs, deps = [], []
        for tid, st in times.items():
            t = trips[tid]
            if t["route_id"] != p["route"] or t["direction_id"] != p["gtfs_dir"]:
                continue
            if p["gtfs_from"] in st and p["gtfs_to"] in st:
                a, b = secs(st[p["gtfs_from"]]), secs(st[p["gtfs_to"]])
                if b > a and lo.hour * 3600 + lo.minute * 60 <= a < hi.hour * 3600 + hi.minute * 60:
                    runs.append((b - a) / 60)
                    deps.append(a)
        deps.sort()
        gaps = [(b - a) / 60 for a, b in zip(deps, deps[1:])]
        out[key] = {
            "gtfs_sample_date": sd.isoformat(),
            "n_scheduled_trips_in_window": len(runs),
            "scheduled_median_min": round(statistics.median(runs), 1) if runs else None,
            "scheduled_min_max": [min(runs), max(runs)] if runs else None,
            "scheduled_median_headway_min": round(statistics.median(gaps), 1) if gaps else None,
        }
    return out


# ---------------------------------------------------------------------------
# Part B: Red Line disruptions affecting Kendall/MIT, 2019 to 2026.
# Each item: dates are inclusive; "days" counts calendar days of full or
# partial-day suspension of rail service through Kendall/MIT, or of a
# documented systemwide slow zone regime affecting Kendall. Filled in from
# cited sources; see bus_and_shutdowns.json for URLs.
# ---------------------------------------------------------------------------
DISRUPTIONS = [
    {"kind": "kendall_segment", "planned": True, "segment": "Broadway to Kendall/MIT",
     "date_ranges": [["2019-11-15", "2019-11-17"], ["2019-11-22", "2019-11-24"], ["2019-12-06", "2019-12-08"], ["2019-12-13", "2019-12-15"]],
     "detail": "Four weekends, 8:45 p.m. Friday to end of service Sunday; shuttles Kendall/MIT to Broadway.",
     "reason": "Core tunnel work at Park Street and Downtown Crossing (track, lighting, platforms).",
     "sources": ["https://www.boston.com/news/local-news/2019/11/15/mbta-red-line-closures/",
                 "https://nbcboston.com/news/local/mbta-to-shut-down-over-a-dozen-stations-on-3-lines-on-weekends-this-fall-for-repairs/1997862"]},
    {"kind": "north_of_harvard", "planned": True, "segment": "Alewife to Harvard",
     "date_ranges": [],
     "detail": "About 11 weekends from Jan 11 to 12 through Apr 25 to 26, 2020, with regular service Feb 15 to 16, Mar 14 to 15 and Apr 18 to 19. Exact weekends not itemized by the MBTA, so not counted by date.",
     "reason": "2020 Infrastructure Acceleration Plan.",
     "sources": ["https://www.mbta.com/news/2020-02-06/building-better-t-mbta-launches-infrastructure-acceleration-plan-2020",
                 "https://www.mbta.com/news/2020-02-07/reminder-weekend-red-line-shuttle-buses-between-alewife-and-harvard"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Kendall/MIT, extended to Park Street after a derailment",
     "date_ranges": [["2022-04-23", "2022-04-24"]],
     "detail": "Planned weekend shuttles Alewife to Kendall/MIT; an out-of-service train derailed near Kendall on Saturday morning and shuttles were extended to Park Street.",
     "reason": "Planned track work; unplanned derailment.",
     "sources": ["https://www.cbsnews.com/boston/news/red-line-train-derailment-kendall-station/"]},
    {"kind": "north_of_harvard", "planned": True, "segment": "Alewife to Harvard",
     "date_ranges": [["2022-05-21", "2022-05-22"]],
     "detail": "Shuttles start to end of service.",
     "reason": "Track work.",
     "sources": ["https://www.cambridgema.gov/Departments/trafficparkingandtransportation/News/2022/05/trafficimpactsweekendofmay2122"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Harvard to South Station",
     "date_ranges": [["2022-07-17", "2022-07-17"]],
     "detail": "Sunday, start to end of service.",
     "reason": "Signal upgrades.",
     "sources": ["https://www.bostonglobe.com/2022/07/15/metro/red-line-service-suspended-several-t-stations-this-weekend-shuttle-buses-replace-trains/"]},
    {"kind": "kendall_segment", "planned": False, "segment": "Harvard to Broadway",
     "date_ranges": [["2023-02-24", "2023-02-24"]],
     "detail": "Friday morning shuttles after a piece of maintenance equipment derailed at Park Street.",
     "reason": "Derailed maintenance equipment.",
     "sources": ["https://www.bostonglobe.com/2023/02/24/metro/riders-faced-delays-after-shuttle-buses-replaced-mbta-red-line-service-between-harvard-broadway/",
                 "https://www.wbur.org/news/2023/02/24/red-line-mbta-derailment-shuttle-bus-delay-newsletter"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Kendall/MIT",
     "date_ranges": [["2023-02-25", "2023-02-26"]],
     "detail": "Weekend shuttles.",
     "reason": "Power, lighting and drainage work near Alewife; rail replacement to remove a speed restriction near Harvard.",
     "sources": ["https://www.bostonglobe.com/2023/01/26/metro/mbta-announces-service-disruptions-february-red-green-orange-lines/",
                 "https://www.boston25news.com/news/local/mbta-announces-slew-changes-that-will-impact-service-subway-lines-commuter-rail/3SXN5SXO7ZCZNKVVA44CFJ3ZGE/"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Harvard to JFK/UMass",
     "date_ranges": [["2023-03-04", "2023-03-05"], ["2023-03-25", "2023-03-26"]],
     "detail": "Two weekends of shuttles.",
     "reason": "New digital signal system cutover.",
     "sources": ["https://cdn.mbta.com/sites/default/files/2023-03/2023-03-03-rlt-weekly-update.pdf",
                 "https://cdn.mbta.com/sites/default/files/2023-03/2023-03-24-rlt-weekly-update.pdf"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Kendall/MIT to JFK/UMass",
     "date_ranges": [["2023-04-22", "2023-04-23"], ["2023-04-29", "2023-04-30"]],
     "detail": "Two weekends of shuttles.",
     "reason": "Track and tie replacement to ease speed restrictions.",
     "sources": ["https://cdn.mbta.com/sites/default/files/2023-04/2023-04-21-rlt-weekly-update.pdf",
                 "https://www.cbsnews.com/boston/news/shuttle-buses-to-replace-part-of-red-line-service/"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Kendall/MIT",
     "date_ranges": [["2023-11-04", "2023-11-05"]],
     "detail": "Weekend shuttles.",
     "reason": "Rail welding and track work to ease speed restrictions.",
     "sources": ["https://www.joemcgonagle.com/mbta_november_2023_service_diversions"]},
    {"kind": "slow_zone", "planned": False, "segment": "Red Line, line-wide",
     "date_ranges": [],
     "detail": "Blanket systemwide speed limit imposed the evening of Mar 9, 2023 after state safety inspectors found Red Line track defects; lifted on the Red Line Mar 10, but local slow zones covered much of the line until the MBTA said the last Red Line slow zones would be gone by Nov 25, 2024. Not Kendall-specific and not counted as days.",
     "reason": "Track defects and missing repair records.",
     "sources": ["https://www.wgbh.org/news/local-news/2023/03/10/mbta-announces-immediate-slow-zones-on-all-t-lines-due-to-safety-concerns",
                 "https://mass.streetsblog.org/2023/03/15/how-track-defects-on-the-red-line-prompted-last-weeks-systemwide-slowdown-on-the-t",
                 "https://thecrimson.com/article/2024/11/25/red-line-slow-zone-free"]},
    {"kind": "north_of_harvard", "planned": True, "segment": "Alewife to Harvard (all day)",
     "date_ranges": [["2024-02-05", "2024-02-14"], ["2024-06-01", "2024-06-02"], ["2024-06-29", "2024-06-30"]],
     "detail": "Feb 5 to 14 (10 days); weekends of Jun 1 to 2 and Jun 29 to 30.",
     "reason": "Track Improvement Program.",
     "sources": ["https://mass.streetsblog.org/2024/02/02/mbta-to-suspend-harvard-alewife-red-line-service-starting-monday",
                 "https://www.cambridgema.gov/news/2024/05/scheduledjune2024redlineclosuresimpactingcambridgewhattoknow"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Park Street, evenings",
     "date_ranges": [["2024-02-05", "2024-02-14"]],
     "detail": "Each evening from 8:45 p.m. to end of service during the Feb 5 to 14 Alewife to Harvard closure, shuttles ran Alewife to Park Street, covering Kendall/MIT.",
     "reason": "Track Improvement Program.",
     "sources": ["https://mass.streetsblog.org/2024/02/02/mbta-to-suspend-harvard-alewife-red-line-service-starting-monday"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Harvard to Broadway",
     "date_ranges": [["2024-02-24", "2024-02-25"]],
     "detail": "Weekend shuttles making all stops.",
     "reason": "Track Improvement Program.",
     "sources": ["https://www.cambridgema.gov/news/2024/01/upcomingredlineclosurestoimpactcambridgesomervilleandboston",
                 "https://cbsnews.com/boston/news/mbta-red-line-closures-harvard-broadway-stations-maintenance-work"]},
    {"kind": "kendall_station_bypass", "planned": True, "segment": "Kendall/MIT outbound platform",
     "date_ranges": [["2024-06-28", "2024-06-30"], ["2024-07-05", "2024-07-07"]],
     "detail": "Outbound trains skipped Kendall/MIT (Jun 28 from 8:45 p.m. to Jun 30; Jul 5 to 7).",
     "reason": "Track work and Kendall headhouse construction.",
     "sources": ["https://www.cambridgema.gov/news/2024/05/scheduledjune2024redlineclosuresimpactingcambridgewhattoknow",
                 "https://www.trains.com/pro/passenger/rapid-transit/major-red-line-shutdown-part-of-mbta-maintenance-plans-for-july/"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Kendall/MIT weekdays; Alewife to Park Street nights and weekends (to JFK/UMass Jul 13 to 14; north of JFK/UMass Jul 27 to 28)",
     "date_ranges": [["2024-07-12", "2024-07-28"]],
     "detail": "Began 8:15 p.m. Friday Jul 12, ran through Sunday Jul 28.",
     "reason": "Track Improvement Program; scope widened after a Jul 9 work train derailment downtown.",
     "sources": ["https://mass.streetsblog.org/2024/07/10/two-week-closure-of-the-red-line-through-cambridge-begins-saturday",
                 "https://mbta.com/news/2024-07-10/mbta-reminds-riders-upcoming-red-line-service-suspension-announces-update-weekend",
                 "https://www.wbur.org/news/2024/07/10/red-line-mbta-cambridge-somerville-alewife-kendall-mit-shuttles-newsletter"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Kendall/MIT to JFK/UMass",
     "date_ranges": [["2024-08-19", "2024-08-26"]],
     "detail": "Planned Aug 19 to 25, extended through Aug 26.",
     "reason": "Repair work for reliability (Track Improvement Program).",
     "sources": ["https://www.cambridgema.gov/Departments/Transportation/News/2024/08/lateaugusttrafficimpactsduetombtaredlineclosures"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Harvard to Broadway (to JFK/UMass on Nov 24)",
     "date_ranges": [["2024-11-17", "2024-11-24"]],
     "detail": "From about 8:30 p.m. Nov 17, all day Nov 18 to 24.",
     "reason": "Critical track repairs; removed the last Red Line slow zones.",
     "sources": ["https://www.cambridgema.gov/Departments/transportation/News/2024/11/novembertrafficimpactsduetombtaredlineclosures",
                 "https://boston.gov/sites/default/files/file/2024/11/RL111824%20Harvard%20to%20Broadway-%20ONS_311%20Talking%20Points_0.pdf",
                 "https://thecrimson.com/article/2024/11/25/red-line-slow-zone-free"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Kendall/MIT to JFK/UMass",
     "date_ranges": [["2025-07-10", "2025-07-13"], ["2025-07-17", "2025-07-20"]],
     "detail": "From 8:30 p.m. Thursday through end of service Sunday, two weekends.",
     "reason": "Planned maintenance.",
     "sources": ["https://www.cambridgema.gov/departments/transportation/news/2025/07/july2025redlineclosure"]},
    {"kind": "kendall_segment", "planned": True, "segment": "Alewife to Park Street",
     "date_ranges": [["2026-07-21", "2026-07-30"]],
     "detail": "Ten consecutive days, shuttles at all stops; MBTA advised at least 70 minutes Alewife to Park Street.",
     "reason": "Floating slab and rail replacement, track at Central, signals at Porter.",
     "sources": ["https://www.mbta.com/news/2026-07-15/reminder-red-line-will-be-suspended-between-alewife-and-park-street-10-days-july-21",
                 "https://www.cambridgema.gov/streetsandtransportation/redlineclosures2026"]},
]


def days_by_year(items, kinds):
    out = {}
    for it in items:
        if it["kind"] not in kinds:
            continue
        for s, e in it["date_ranges"]:
            d, end = dt.date.fromisoformat(s), dt.date.fromisoformat(e)
            while d <= end:
                out.setdefault(d.year, set()).add(d)
                d += dt.timedelta(days=1)
    return {str(y): len(v) for y, v in sorted(out.items())}


def main():
    days = list(weekdays())
    results = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        for key, p in PAIRS.items():
            got = list(ex.map(lambda d, k=key: fetch(d, k), days))
            lo, hi = PEAK[p["peak"]]
            peak_trips, all_trips, missing, by_year = [], [], [], {}
            for day, data in got:
                if not isinstance(data, list) or not data:
                    missing.append(day.isoformat())
                    continue
                for t in data:
                    if not t.get("travel_time_sec"):
                        continue
                    dep = dt.datetime.fromisoformat(t["dep_dt"])
                    all_trips.append(t)
                    if lo <= dep.time() < hi:
                        peak_trips.append(t)
                        by_year.setdefault(str(dep.year), []).append(t)
            results[key] = {
                "route": p["route"],
                "from": p["from_name"], "to": p["to_name"],
                "peak_window": f"{p['peak'].upper()} departures {lo.strftime('%H:%M')} to {hi.strftime('%H:%M')}",
                "weekdays_requested": len(days),
                "weekdays_with_no_data": len(missing),
                "peak": summarize(peak_trips),
                "peak_by_year": {y: summarize(v) for y, v in sorted(by_year.items())},
                "all_day": summarize(all_trips),
            }
    sched = gtfs_schedule()
    for k in results:
        results[k]["gtfs_schedule"] = sched[k]

    r64 = results["64_in_allston_ramps_to_kendall"]
    est_wait = (sched["64_in_allston_ramps_to_kendall"]["scheduled_median_headway_min"] or 0) / 2

    def door_to_door(pk):
        pkd = results[pk]["peak"]
        add = STUDY_BUS64_WAIT_MIN + STUDY_BUS64_WALK_MIN
        return {"median_min": round(pkd["median_min"] + add, 1), "p90_min": round(pkd["p90_min"] + add, 1)}

    d2d = {k: door_to_door(k) for k in ("64_in_allston_ramps_to_kendall", "64_in_union_sq_to_kendall")}
    out = {
        "generated": dt.date.today().isoformat(),
        "label": "Estimates from observed bus timepoint events; not an official MBTA statistic.",
        "part_a_bus_trip_times": {
            "study_table_32": {
                "source": "Grand Junction Transit Study (Oct 2024), Table 32, West Station (Boston Landing) to 10 Cambridge Center, workers not transferring from the Worcester Line",
                "rail_15min_headway": {"first_wait": 7.5, "walk_access": 8, "in_vehicle": GJ_RAIL_IN_VEHICLE_MIN, "total": GJ_RAIL_TOTAL_MIN},
                "bus_64_existing": {"first_wait": STUDY_BUS64_WAIT_MIN, "walk_access": STUDY_BUS64_WALK_MIN, "in_vehicle": STUDY_BUS64_IN_VEHICLE_MIN, "total": STUDY_BUS64_TOTAL_MIN},
                "note": "The 23.5 minute rail figure is door to door (wait, walk and 8 minutes on the train). Compare measured bus in-vehicle times with 8 minutes, or add the study's bus wait and walk (17 minutes) to compare with 23.5.",
            },
            "bus_64_door_to_door_estimate_am_peak": {
                "method": "Measured AM peak in-vehicle time plus the study's own route 64 wait (10) and walk (7) minutes.",
                "from_allston_ramps_stop": d2d["64_in_allston_ramps_to_kendall"],
                "from_union_square_allston": d2d["64_in_union_sq_to_kendall"],
                "grand_junction_study_total": GJ_RAIL_TOTAL_MIN,
            },
            "period": f"{START.isoformat()} to {END.isoformat()}, non-holiday weekdays",
            "pairs": results,
            "door_to_door_note": (
                "Bus figures are in-vehicle time between timepoints only. A rider also waits for the bus; "
                f"at the scheduled AM peak 64 headway the average wait is about {est_wait:.0f} minutes. "
                "Route 70 ends at University Park, so Kendall riders add a walk or a Red Line transfer."
            ),
            "notes": [
                "CT2 does not appear in the Winter 2027 GTFS feed (MBTA_GTFS.zip, feed version 'Winter 2027, 2026-12-24'), so it was not measured.",
                "Route 64 timepoint 'Allston Trpk Ramps' (stop 1116, Cambridge St @ Mass Pike Exit) sits beside the planned West Station site, the closest bus match to the study's West Station origin.",
                "Union Square (stop 1110) is the 64 timepoint nearest Boston Landing; Boston Landing riders would add several more minutes on the bus.",
                "MBTA Open Data Portal yearly files: MBTA_Bus_Arrival_Departure_Times_2025.zip (404,153,122 bytes, item 924df13d845f4907bb6a6c3ed380d57a) and MBTA_Bus_Arrival_Departure_Times_2026.zip (350,395,415 bytes, item 9d8a8cad277545c984c1b25ed10b7d3c). Not downloaded (over 5 MB). They hold the same events and could be used to check these numbers.",
                "TransitMatters 'benchmark' is the scheduled time attached to each trip in their data; the GTFS figures are from one Winter 2027 weekday.",
            ],
            "sources": [
                "https://dashboard-api.labs.transitmatters.org/api/traveltimes/{date}?from_stop=...&to_stop=...",
                "https://github.com/transitmatters/t-performance-dash/tree/main/common/constants/bus_constants (64-68.json, 61-70-170.json timepoint ids)",
                "https://mbta-massdot.opendata.arcgis.com/ (MBTA Bus Arrival Departure Times 2025, 2026)",
                "MBTA GTFS, Winter 2027 feed (MBTA_GTFS.zip)",
            ],
        },
        "part_b_red_line_disruptions": {
            "scope": "Red Line rail service through Kendall/MIT (Alewife or Harvard to downtown), 2019 to 2026",
            "definitions": {
                "kendall_segment": "Trains replaced by shuttle buses (or suspended) at Kendall/MIT or on a segment that includes Kendall/MIT or the Kendall to Park Street link, for a full day or for an evening of that day.",
                "kendall_station_bypass": "Trains ran but skipped Kendall/MIT in one direction.",
                "north_of_harvard": "Alewife to Harvard closures; Kendall stays served from downtown, but riders from Alewife, Davis and Porter lose the direct ride.",
                "slow_zone": "Line-wide speed restrictions; not Kendall-specific.",
            },
            "kendall_segment_days_by_year": days_by_year(DISRUPTIONS, {"kendall_segment"}),
            "kendall_segment_or_bypass_days_by_year": days_by_year(DISRUPTIONS, {"kendall_segment", "kendall_station_bypass"}),
            "north_of_harvard_days_by_year_dated_only": days_by_year(DISRUPTIONS, {"north_of_harvard"}),
            "gaps": [
                "No complete public archive of MBTA service alerts was found; this list is built from MBTA releases, Red Line Transformation weekly updates, City of Cambridge notices and news reports, so it is a floor, not a full count.",
                "Short unplanned incidents (disabled trains, signal or power problems, police activity) that brought shuttles for a few hours are mostly not included; only the Feb 24, 2023 and Apr 23, 2022 events are listed.",
                "No Kendall-segment closures were found for 2020 or 2021; searches turned up only Alewife to Harvard and Braintree branch work in those years.",
                "Day counts treat a closure that started at 8:15 to 8:45 p.m. as an affected day.",
                "Upcoming, not counted: shuttles between Alewife and Kendall/MIT on Jan 30 to 31, 2027 for tunnel inspections (MBTA Red Line alerts page, updated Dec 16, 2026).",
                "Outside scope: the Jun 11, 2019 derailment near JFK/UMass cut Red Line frequency line-wide until Sep 25, 2019 but did not close the Kendall segment.",
            ],
            "items": DISRUPTIONS,
        },
    }
    with open(os.path.join(HERE, "bus_and_shutdowns.json"), "w") as f:
        json.dump(out, f, indent=2)
    for k, v in results.items():
        print(k, v["peak"], v["gtfs_schedule"])
    print(d2d)
    pb = out["part_b_red_line_disruptions"]
    print(pb["kendall_segment_days_by_year"], pb["kendall_segment_or_bypass_days_by_year"], pb["north_of_harvard_days_by_year_dated_only"])


if __name__ == "__main__":
    main()
