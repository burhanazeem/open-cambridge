#!/usr/bin/env python3
"""Two small checks on the 2024 Grand Junction Transit Study (WSP for the CRA).

Part A. Work from home. The study cut 2019-based transit commute trips to
eastern Cambridge by 30 percent for post-COVID work from home (2022 PTDM).
We compare average weekday gated station entries at Kendall/MIT (and Central,
and the whole gated system) in 2019 against 2025 and January to October 2026.

Part B. Crossing delay. The study says 15-minute service each way means eight
gate closures an hour of about 40 seconds each at every crossing. We take the
most recent public counts at each crossing for the weekday 8 to 9 am hour and
apply a simple queuing approximation.

Run:  python3 -I ridership_and_delay.py   (needs pandas, numpy, shapely)
Writes ridership_and_delay.json next to this file and small summary CSVs in
work-ridership/.

All network requests use a generic User-Agent and public, key-free endpoints.
"""
import datetime as dt
import io
import json
import math
import os
import struct
import urllib.parse
import urllib.request
import zipfile
import zlib

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "work-ridership")
os.makedirs(WORK, exist_ok=True)
UA = {"User-Agent": "open-data-client/1.0"}
GTFS_ZIP = (os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip"))
STATIONS = os.path.join(HERE, "stations.json")


def get(url, params=None, headers=None):
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=120) as f:
        return f.read()


def get_json(url, params=None):
    return json.loads(get(url, params))


# ---------------------------------------------------------------------------
# Part A. Gated station entries
# ---------------------------------------------------------------------------
GSE_FS = ("https://services1.arcgis.com/ceiitspzDAHrdGO1/arcgis/rest/services/"
          "GSE/FeatureServer/0/query")
GSE_HIST = ("https://www.arcgis.com/sharing/rest/content/items/"
            "7859894afb5641ce91a2bb03599fdf5b/data")
GSE_HIST_PAGE = ("https://mbta-massdot.opendata.arcgis.com/datasets/"
                 "7859894afb5641ce91a2bb03599fdf5b")
GSE_FS_PAGE = ("https://mbta-massdot.opendata.arcgis.com/datasets/"
               "001c177f07594e7c99f193dde32284c9")
STOPS = {"place-knncl": "Kendall/MIT", "place-cntsq": "Central"}

# Massachusetts and federal holidays on which the MBTA does not run a normal
# weekday pattern (plus the day after Thanksgiving and Christmas Eve week
# effects are left in; we report a median as well as a mean).
HOLIDAYS = {
    2019: ["01-01", "01-21", "02-18", "04-15", "05-27", "07-04", "09-02",
           "10-14", "11-11", "11-28", "11-29", "12-25"],
    2025: ["01-01", "01-20", "02-17", "04-21", "05-26", "06-19", "07-04",
           "09-01", "10-13", "11-11", "11-27", "11-28", "12-25"],
    2026: ["01-01", "01-19", "02-16", "04-20", "05-25", "06-19", "07-03",
           "09-07", "10-12", "11-11", "11-26", "11-27", "12-25"],
}


def is_plain_weekday(d):
    d = pd.Timestamp(d)
    if d.weekday() >= 5:
        return False
    return d.strftime("%m-%d") not in HOLIDAYS.get(d.year, [])


def hist_zip_member(year):
    """Fetch one year's CSV out of the 75 MB historical zip with HTTP range
    requests, so only that member (about 5 to 7 MB compressed) is downloaded."""
    size = int(get_json("https://www.arcgis.com/sharing/rest/content/items/"
                        "7859894afb5641ce91a2bb03599fdf5b", {"f": "json"})["size"])

    def rng(a, b):
        return get(GSE_HIST, headers={"Range": f"bytes={a}-{b}"})

    tail = rng(size - 65536, size - 1)
    i = tail.rfind(b"PK\x05\x06")
    cd_size, cd_off = struct.unpack("<II", tail[i + 12:i + 20])
    cd = rng(cd_off, cd_off + cd_size - 1)
    p = 0
    while p < len(cd):
        f = struct.unpack("<IHHHHHHIIIHHHHHII", cd[p:p + 46])
        meth, csize, nl, el, cl, lo = f[4], f[8], f[10], f[11], f[12], f[16]
        name = cd[p + 46:p + 46 + nl].decode()
        p += 46 + nl + el + cl
        if name.endswith(f"GSE_{year}.csv"):
            assert csize < 20 * 1024 * 1024, "member larger than 20 MB"
            h = rng(lo, lo + 29)
            lnl, lel = struct.unpack("<HH", h[26:30])
            start = lo + 30 + lnl + lel
            raw = rng(start, start + csize - 1)
            data = zlib.decompressobj(-15).decompress(raw) if meth == 8 else raw
            return name, csize, pd.read_csv(io.BytesIO(data))
    raise KeyError(year)


def daily_from_hist(df):
    df = df.copy()
    df["service_date"] = pd.to_datetime(df["service_date"]).dt.date
    df["gated_entries"] = pd.to_numeric(df["gated_entries"], errors="coerce")
    tot = df.groupby("service_date")["gated_entries"].sum().rename("system")
    st = (df[df.stop_id.isin(STOPS)]
          .groupby(["service_date", "stop_id"])["gated_entries"].sum()
          .unstack().rename(columns=STOPS))
    return st.join(tot, how="outer")


def daily_from_fs(stop_id, start, end):
    rows, offset = [], 0
    where = (f"stop_id='{stop_id}' AND service_date >= DATE '{start}' "
             f"AND service_date < DATE '{end}'")
    while True:
        d = get_json(GSE_FS, {"where": where, "outFields": "service_date,gated_entries",
                              "returnGeometry": "false", "f": "json",
                              "resultOffset": offset, "resultRecordCount": 2000,
                              "orderByFields": "ObjectId"})
        feats = d.get("features", [])
        rows += [f["attributes"] for f in feats]
        if not d.get("exceededTransferLimit") and len(feats) < 2000:
            break
        offset += len(feats)
    df = pd.DataFrame(rows)
    df["service_date"] = [dt.datetime.utcfromtimestamp(x / 1000).date()
                          for x in df.service_date]
    df["gated_entries"] = pd.to_numeric(df.gated_entries, errors="coerce")
    return df.groupby("service_date")["gated_entries"].sum()


def weekday_stats(series, months=None):
    s = series.dropna()
    s = s[[is_plain_weekday(d) for d in s.index]]
    if months:
        s = s[[pd.Timestamp(d).month in months for d in s.index]]
    return {"weekdays": int(len(s)), "mean": round(float(s.mean()), 0),
            "median": round(float(s.median()), 0),
            "first": str(min(s.index)), "last": str(max(s.index))}


def part_a():
    out = {"sources": {
        "historical_csv_collection": GSE_HIST_PAGE,
        "historical_csv_download": GSE_HIST,
        "feature_service": GSE_FS_PAGE,
        "feature_service_query": GSE_FS,
        "study_text": "2024 Grand Junction Transit Study, section 4.2 (PTDM, 30 percent WFH discount)"}}
    daily = {}
    members = {}
    for y in (2019, 2025):
        name, csize, df = hist_zip_member(y)
        members[y] = {"member": name, "compressed_bytes": csize}
        daily[y] = daily_from_hist(df)
        daily[y].to_csv(os.path.join(WORK, f"gse_daily_{y}.csv"))
    out["zip_members_fetched_by_range_request"] = members

    # Most recent months: feature service, filtered server side.
    fs = {}
    for sid, nm in STOPS.items():
        fs[nm] = daily_from_fs(sid, "2026-01-01", "2027-01-01")
        fs[nm + "_2025_check"] = daily_from_fs(sid, "2025-01-01", "2026-01-01")
    d26 = pd.DataFrame({nm: fs[nm] for nm in STOPS.values()})
    d26.to_csv(os.path.join(WORK, "gse_daily_2026_fs.csv"))

    res = {}
    last26 = max(d26.dropna().index)
    m26 = sorted({pd.Timestamp(d).month for d in d26.dropna().index
                  if pd.Timestamp(d) <= pd.Timestamp(last26)})
    # Keep only complete months for 2026.
    if pd.Timestamp(last26).is_month_end is False:
        m26 = m26[:-1]
    for nm in list(STOPS.values()):
        r = {"2019_full_year": weekday_stats(daily[2019][nm]),
             "2025_full_year": weekday_stats(daily[2025][nm]),
             "2025_full_year_feature_service_check": weekday_stats(fs[nm + "_2025_check"]),
             "2019_same_months_as_2026": weekday_stats(daily[2019][nm], m26),
             "2026_available_months": weekday_stats(d26[nm], m26),
             "2019_sep_oct": weekday_stats(daily[2019][nm], [9, 10]),
             "2025_sep_oct": weekday_stats(daily[2025][nm], [9, 10]),
             "2026_sep_oct": weekday_stats(d26[nm], [9, 10])}
        for a, b in [("2025_full_year", "2019_full_year"),
                     ("2026_available_months", "2019_same_months_as_2026"),
                     ("2026_sep_oct", "2019_sep_oct")]:
            r[f"ratio_{a}_vs_{b}"] = round(r[a]["mean"] / r[b]["mean"], 3)
        res[nm] = r
    res["system_all_gated_stations"] = {
        "2019_full_year": weekday_stats(daily[2019]["system"]),
        "2025_full_year": weekday_stats(daily[2025]["system"])}
    s = res["system_all_gated_stations"]
    s["ratio_2025_vs_2019"] = round(s["2025_full_year"]["mean"] / s["2019_full_year"]["mean"], 3)
    out["months_2026_used"] = m26
    out["results"] = res
    out["definitions"] = [
        "Average weekday = Monday to Friday, excluding Massachusetts and federal holidays listed in the script.",
        "Gated entries are faregate taps or ticket insertions by people entering the station, unscaled (fare evasion, children and held-open gates are missed; employee taps are included).",
        "Exits are not counted. Kendall/MIT entries are mostly the evening trip home for people who work nearby, plus residents, students and visitors.",
        "Entries count all trip purposes, so they are not the same as the study's measure, which was employer-reported commute trips to eastern Cambridge work sites (2019 vs 2022 PTDM) and the share of workers fully working from home.",
        "The study's 30 percent figure is the share of eastern Cambridge workers reporting full-time work from home in 2022; it was applied to 2019 transit commuters as a 30 percent cut.",
    ]
    return out


# ---------------------------------------------------------------------------
# Part B. Crossing delay
# ---------------------------------------------------------------------------
SOC = "https://data.cambridgema.gov/resource/jwtp-n65u.json"
SOC_PAGE = "https://data.cambridgema.gov/Transportation-Planning/Miovision-Traffic-Volume-Data-All-/jwtp-n65u"
BIKE = "https://data.cambridgema.gov/resource/ijm6-q7em.json"
BIKE_PAGE = "https://data.cambridgema.gov/Transportation-Planning/Citywide-Bicycle-Counts/ijm6-q7em"
MDOT = ("https://gis.massdot.state.ma.us/arcgis/rest/services/Roads/"
        "TrafficInventoryYearEnd/FeatureServer/1/query")

# Miovision window: weekdays 14 Sep to 30 Oct 2026, all in daylight time,
# so 8:00 to 8:59 local = 12:00 to 12:59 UTC (Miovision time bins are UTC;
# their daily minimum falls at 07 UTC, 3 am local).
MIO_START, MIO_END, MIO_HOUR_UTC = "2026-09-14", "2026-10-31", 12
VEH_CLASSES = ("Light", "SingleUnitTruck", "ArticulatedTruck", "Bus", "MotorizedVehicle")

# Which Miovision approach leg lies across the tracks (inferred from leg
# volumes and OpenStreetMap street geometry; see notes in the JSON).
CROSSINGS = {
    "Massachusetts Ave": {"key": "X 8036.3",
                          "miovision": ("Massachusetts Avenue and Vassar Street", "W"),
                          "leg_note": "Mass Ave is the heavy W-E pair; the W leg runs northwest toward Central and the crossing sits about 55 m up it."},
    "Main St": {"key": "X 9531.9", "miovision": None},
    "Broadway": {"key": "X 10385.0",
                 "miovision": ("Galileo Galilei Way and Broadway", "W"),
                 "leg_note": "Broadway W leg; the crossing is about 20 m west of the Galileo Galilei Way intersection. Broadway east of Galileo is one way eastbound."},
    "Binney St": {"key": "X 11182.7",
                  "miovision": ("Binney Street and Fulkerson Street", "NW"),
                  "leg_note": "Counter sits at Binney/Fulkerson/Galileo Galilei Way. NW leg is Binney St toward the tracks and Cardinal Medeiros Ave (W is Galileo Galilei Way). Crossing about 110 m up the NW leg."},
    "Cambridge St": {"key": "X 13035.5", "miovision": None},
}

# 2024 study, Table 17 (AM peak motor vehicles crossing the Grand Junction)
# and Table 6 (AM peak pedestrians, from the 2019 Grand Junction Pathway Memo).
STUDY_T17_AM = {"Main St": (807, "2019, Grand Junction Path Memo, via 2024 study Table 17"),
                "Broadway": (916, "2019, Grand Junction Path Memo, via 2024 study Table 17"),
                "Binney St": (388, "2019, Grand Junction Path Memo, via 2024 study Table 17"),
                "Cambridge St": (1074, "2018, 325 Binney Street special permit application, via 2024 study Table 17"),
                "Massachusetts Ave": (None, "AM not reported; PM 1,084 (2019)")}
STUDY_T6_PED_AM = {"Massachusetts Ave": 321, "Main St": 134, "Broadway": 432,
                   "Binney St": 40, "Cambridge St": 151}

CLOSURES_PER_HOUR = 8
CLOSURE_S = 40.0


def soql(url, params):
    return get_json(url, params)


def miovision_leg(intersection, leg):
    where = (f"intersection='{intersection}' AND timebin between '{MIO_START}' and '{MIO_END}' "
             f"AND date_extract_dow(timebin) between 1 and 5 "
             f"AND date_extract_hh(timebin)={MIO_HOUR_UTC}")
    rows = soql(SOC, {"$select": "class,entrance,exit,sum(qty) as q", "$where": where,
                      "$group": "class,entrance,exit", "$limit": 5000})
    days = soql(SOC, {"$select": "date_trunc_ymd(timebin) as d", "$where": where,
                      "$group": "d", "$limit": 500})
    days = sorted(r["d"][:10] for r in days)
    days = [d for d in days if is_plain_weekday(d)]
    hol = [d for d in HOLIDAYS[2026] if f"2026-{d}" >= MIO_START and f"2026-{d}" < MIO_END]
    # Remove holidays from the sums, too.
    hol_rows = []
    for h in hol:
        w2 = where + f" AND date_trunc_ymd(timebin)='2026-{h}T00:00:00.000'"
        hol_rows += soql(SOC, {"$select": "class,entrance,exit,sum(qty) as q", "$where": w2,
                               "$group": "class,entrance,exit", "$limit": 5000})
    df = pd.DataFrame(rows)
    df["q"] = df.q.astype(float)
    if hol_rows:
        hd = pd.DataFrame(hol_rows)
        hd["q"] = -hd.q.astype(float)
        df = pd.concat([df, hd])
    df = df[(df.entrance == leg) | (df.exit == leg)]
    by = df.groupby("class")["q"].sum() / len(days)
    veh = float(sum(by.get(c, 0.0) for c in VEH_CLASSES))
    return {"intersection": intersection, "leg": leg, "weekdays_averaged": len(days),
            "first_day": days[0], "last_day": days[-1],
            "vehicles_per_hour": round(veh, 1),
            "of_which_buses_all_operators": round(float(by.get("Bus", 0.0)), 1),
            "bicycles_per_hour": round(float(by.get("Bicycle", 0.0)), 1)}


def miovision_october_trend(intersection, leg):
    """Average weekday 8 to 9 am motor vehicles on the crossing leg, each
    October the counter has data (12 UTC = 8 am EDT)."""
    cls = ",".join(f"'{c}'" for c in VEH_CLASSES)
    where = (f"intersection='{intersection}' AND date_extract_m(timebin)=10 "
             f"AND date_extract_dow(timebin) between 1 and 5 AND date_extract_hh(timebin)={MIO_HOUR_UTC} "
             f"AND (entrance='{leg}' OR exit='{leg}') AND class in ({cls})")
    rows = soql(SOC, {"$select": "date_extract_y(timebin) as y,sum(qty) as q,"
                                 "count(distinct date_trunc_ymd(timebin)) as n",
                      "$where": where, "$group": "y", "$order": "y"})
    return {r["y"]: {"weekdays": int(r["n"]), "vehicles_per_hour": round(float(r["q"]) / int(r["n"]), 0)}
            for r in rows}


def massdot_aadt(lat, lon):
    d = get_json(MDOT, {"geometry": f"{lon},{lat}", "geometryType": "esriGeometryPoint",
                        "inSR": 4326, "distance": 25, "units": "esriSRUnit_Meter",
                        "spatialRel": "esriSpatialRelIntersects",
                        "outFields": "St_Name,AADT,AADT_Year,AADT_Deriv",
                        "returnGeometry": "false", "f": "json"})
    f = d["features"][0]["attributes"] if d.get("features") else None
    deriv = {1: "actual", 2: "estimate", 3: "grown", 6: "pulled back from HPMS network estimation",
             14: "grown from prior year HPMS network", 25: "modeled"}
    if f:
        f["AADT_Deriv_text"] = deriv.get(f["AADT_Deriv"], str(f["AADT_Deriv"]))
    return f


def main_st_bikes():
    """2022 city bike count at Main St / Galileo Galilei Way / Vassar St,
    8:00 to 9:00 am. Counts bikes on the Main St west leg that cross the
    tracks: eastbound Main St approach (all movements) plus westbound Main St
    through. Turns onto westbound Main St from other approaches are not
    separable, so this is a lower bound."""
    rows = soql(BIKE, {"$select": "date,street,trafficdirection,movementtype,sum(count) as c",
                       "$where": "nodenumber='1874' and year='2022' and time between '08:00:00' and '08:45:00'",
                       "$group": "date,street,trafficdirection,movementtype", "$limit": 500})
    n = 0
    dates = set()
    for r in rows:
        if r.get("street") != "Main St" or "c" not in r:
            continue
        dates.add(r["date"][:10])
        if r["trafficdirection"] == "Eastbound" and r["movementtype"] != "Red Light Running":
            n += float(r["c"])
        elif r["trafficdirection"] == "Westbound" and r["movementtype"] == "Thru":
            n += float(r["c"])
    return {"bicycles_per_hour_lower_bound": n / max(len(dates), 1), "dates": sorted(dates),
            "source": BIKE_PAGE, "count_location": "Galilei Way & Main St & Vassar St (node 1874)"}


# --- GTFS bus trips crossing the tracks -----------------------------------
def to_xy(lat, lon, lat0=42.364):
    return (np.asarray(lon) * 111320 * math.cos(math.radians(lat0)),
            np.asarray(lat) * 110574)


def seg_intersect(p1, p2, q1, q2):
    """Return parameter t on p1->p2 where it crosses q1->q2, or None."""
    r = p2 - p1
    s = q2 - q1
    den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-9:
        return None
    qp = q1 - p1
    t = (qp[0] * s[1] - qp[1] * s[0]) / den
    u = (qp[0] * r[1] - qp[1] * r[0]) / den
    if 0 <= t <= 1 and 0 <= u <= 1:
        return t
    return None


def gtfs_bus_trips(service_date="20270113", t0="08:00:00", t1="09:00:00"):
    st = json.load(open(STATIONS))
    pts = sorted(st.values(), key=lambda v: v["d_ft"])
    X = {k: v for k, v in st.items() if k.startswith("X ")}
    # Local track stub at each crossing: 60 m each side, along the line to
    # the neighbouring track points in stations.json.
    stubs = {}
    for k, v in X.items():
        i = next(j for j, p in enumerate(pts) if p is v)
        a = pts[max(i - 1, 0)]
        b = pts[min(i + 1, len(pts) - 1)]
        ax, ay = to_xy(a["lat"], a["lon"])
        bx, by_ = to_xy(b["lat"], b["lon"])
        cx, cy = to_xy(v["lat"], v["lon"])
        d = np.array([bx - ax, by_ - ay])
        d = d / np.linalg.norm(d)
        c = np.array([cx, cy])
        stubs[k] = (c - 60 * d, c + 60 * d, c)

    z = zipfile.ZipFile(GTFS_ZIP)
    rd = lambda n, **kw: pd.read_csv(z.open(n), dtype=str, **kw)
    feed = rd("feed_info.txt").iloc[0].to_dict()
    routes = rd("routes.txt")
    bus_routes = set(routes[routes.route_type == "3"].route_id)
    cal = rd("calendar.txt")
    cd = rd("calendar_dates.txt")
    wd = pd.Timestamp(service_date).day_name().lower()
    act = set(cal[(cal.start_date <= service_date) & (cal.end_date >= service_date) &
                  (cal[wd] == "1")].service_id)
    act |= set(cd[(cd.date == service_date) & (cd.exception_type == "1")].service_id)
    act -= set(cd[(cd.date == service_date) & (cd.exception_type == "2")].service_id)
    trips = rd("trips.txt")
    trips = trips[trips.route_id.isin(bus_routes) & trips.service_id.isin(act)]
    shapes = rd("shapes.txt")
    shapes = shapes[shapes.shape_id.isin(set(trips.shape_id))]
    shapes["la"] = shapes.shape_pt_lat.astype(float)
    shapes["lo"] = shapes.shape_pt_lon.astype(float)
    shapes["sq"] = shapes.shape_pt_sequence.astype(int)

    # For each shape: does it cross a track stub? Where (distance along shape)?
    hits = {}
    cum = {}
    for sid, g in shapes.sort_values(["shape_id", "sq"]).groupby("shape_id"):
        x, y = to_xy(g.la.values, g.lo.values)
        P = np.column_stack([x, y])
        segl = np.hypot(np.diff(x), np.diff(y))
        cs = np.concatenate([[0], np.cumsum(segl)])
        cum[sid] = (P, cs)
        for k, (q1, q2, c) in stubs.items():
            near = np.hypot(x - c[0], y - c[1]) < 400
            if not near.any():
                continue
            for i in np.where(near[:-1] | near[1:])[0]:
                t = seg_intersect(P[i], P[i + 1], q1, q2)
                if t is not None:
                    xp = P[i] + t * (P[i + 1] - P[i])
                    if np.hypot(*(xp - c)) <= 30.5:  # within 100 feet
                        hits.setdefault(sid, []).append((k, cs[i] + t * segl[i]))
    trips = trips[trips.shape_id.isin(hits)]
    stops = rd("stops.txt", usecols=["stop_id", "stop_lat", "stop_lon"])
    stops = stops.set_index("stop_id")
    want = set(trips.trip_id)
    chunks = []
    for ch in pd.read_csv(z.open("stop_times.txt"), dtype=str, chunksize=1_000_000,
                          usecols=["trip_id", "arrival_time", "departure_time", "stop_id",
                                   "stop_sequence"]):
        chunks.append(ch[ch.trip_id.isin(want)])
    stt = pd.concat(chunks)
    stt["seq"] = stt.stop_sequence.astype(int)

    def secs(t):
        h, m, s = map(int, t.split(":"))
        return h * 3600 + m * 60 + s

    lo_s, hi_s = secs(t0), secs(t1)
    tinfo = trips.set_index("trip_id")
    count = {k: {} for k in X}
    for tid, g in stt.sort_values(["trip_id", "seq"]).groupby("trip_id"):
        sid = tinfo.at[tid, "shape_id"]
        P, cs = cum[sid]
        la = stops.loc[g.stop_id, "stop_lat"].astype(float).values
        lo = stops.loc[g.stop_id, "stop_lon"].astype(float).values
        sx, sy = to_xy(la, lo)
        # project stops to shape in order (monotone)
        dist = []
        j0 = 0
        for px, py in zip(sx, sy):
            dd = np.hypot(P[j0:, 0] - px, P[j0:, 1] - py)
            j = j0 + int(np.argmin(dd))
            dist.append(cs[j])
            j0 = j
        times = np.array([secs(t) for t in g.departure_time])
        dist = np.maximum.accumulate(np.array(dist))
        for k, dk in hits[sid]:
            if dk < dist[0] - 50 or dk > dist[-1] + 50:
                continue
            tc = float(np.interp(dk, dist, times))
            if lo_s <= tc < hi_s:
                r = tinfo.at[tid, "route_id"]
                count[k][r] = count[k].get(r, 0) + 1
    return {"feed": f"{feed.get('feed_version')} (valid {feed.get('feed_start_date')} to {feed.get('feed_end_date')})",
            "service_date": service_date, "window": f"{t0} to {t1} local, time interpolated between stops along the shape",
            "match_rule": "bus shape intersects the track line within 100 feet of the crossing point",
            "by_crossing": count}


def delay(rate_per_hour):
    """Arrivals during a closure wait on average half the closure, so delay per
    closure = (rate per second) x 40 s x 20 s. Returns per-hour totals."""
    lam = rate_per_hour / 3600.0
    stopped = lam * CLOSURE_S * CLOSURES_PER_HOUR
    minutes = lam * CLOSURE_S * (CLOSURE_S / 2) * CLOSURES_PER_HOUR / 60.0
    return round(stopped, 1), round(minutes, 1)


def part_b():
    st = json.load(open(STATIONS))
    gt = gtfs_bus_trips()
    rows = {}
    for name, c in CROSSINGS.items():
        p = st[c["key"]]
        r = {"crossing_key": c["key"], "lat": p["lat"], "lon": p["lon"]}
        r["massdot_aadt"] = massdot_aadt(p["lat"], p["lon"])
        if c["miovision"]:
            m = miovision_leg(*c["miovision"])
            m["leg_note"] = c["leg_note"]
            m["october_8_to_9_am_trend"] = miovision_october_trend(*c["miovision"])
            r["miovision_fall_2026"] = m
            veh, veh_src = m["vehicles_per_hour"], f"Miovision counter, weekdays {m['first_day']} to {m['last_day']}, 8 to 9 am"
            bike, bike_src = m["bicycles_per_hour"], veh_src
        else:
            veh, veh_src = STUDY_T17_AM[name][0], STUDY_T17_AM[name][1]
            bike, bike_src = None, "no count found"
            if name == "Main St":
                b = main_st_bikes()
                r["city_bike_count"] = b
                bike = round(b["bicycles_per_hour_lower_bound"], 1)
                bike_src = f"City bike count {', '.join(b['dates'])}, 8 to 9 am, lower bound"
        r["study_table17_am_vehicles"] = STUDY_T17_AM[name]
        ped = STUDY_T6_PED_AM[name]
        buses = gt["by_crossing"].get(c["key"], {})
        nbus = int(sum(buses.values()))
        r["inputs_8_to_9_am"] = {
            "vehicles_per_hour": veh, "vehicles_source": veh_src,
            "bicycles_per_hour": bike, "bicycles_source": bike_src,
            "pedestrians_per_hour": ped,
            "pedestrians_source": "2019 Grand Junction Pathway Memo, via 2024 study Table 6 (AM peak)",
            "mbta_bus_trips_per_hour": nbus, "mbta_bus_trips_by_route": buses}
        out = {}
        for lab, v in [("vehicles", veh), ("bicycles", bike), ("pedestrians", ped),
                       ("mbta_bus_trips", nbus)]:
            if v is None:
                out[lab] = None
                continue
            s, mnt = delay(v)
            out[lab] = {"stopped_per_hour": s, "delay_minutes_per_hour": mnt}
        r["estimate_8_to_9_am"] = out
        rows[name] = r

    tot = {}
    for lab in ("vehicles", "bicycles", "pedestrians", "mbta_bus_trips"):
        vals = [rows[n]["estimate_8_to_9_am"][lab] for n in rows
                if rows[n]["estimate_8_to_9_am"][lab]]
        tot[lab] = {"stopped_per_hour": round(sum(v["stopped_per_hour"] for v in vals), 1),
                    "delay_minutes_per_hour": round(sum(v["delay_minutes_per_hour"] for v in vals), 1),
                    "crossings_included": len(vals)}
    b = rows["Broadway"]["estimate_8_to_9_am"]["vehicles"]
    s916 = delay(916)
    sens = {"vehicles_stopped_per_hour": round(tot["vehicles"]["stopped_per_hour"] - b["stopped_per_hour"] + s916[0], 1),
            "vehicle_delay_minutes_per_hour": round(tot["vehicles"]["delay_minutes_per_hour"] - b["delay_minutes_per_hour"] + s916[1], 1)}
    return {
        "totals_sensitivity_broadway_916": sens,
        "sources": {
            "miovision": SOC_PAGE, "miovision_api": SOC,
            "city_bike_counts": BIKE_PAGE,
            "massdot_road_inventory_2024": MDOT.replace("/query", ""),
            "study_tables": "2024 Grand Junction Transit Study, Table 6 (pedestrians, 2019) and Table 17 (vehicles, 2018 and 2019)",
            "gtfs": os.path.basename(GTFS_ZIP) + " (MBTA, " + gt["feed"] + ")",
            "osm_leg_check": "OpenStreetMap ways near each counter, Overpass API (used once by hand to identify legs)"},
        "study_assumption": "15-minute service each way: 8 gate closures an hour, about 40 s each (30 s approach plus 10 s passage), 2024 study section 5.3",
        "method": [
            "Arrivals at rate r per hour; during each 40 s closure r*40/3600 arrive and wait on average 20 s (uniform arrivals, half the closure).",
            "Delay per hour = 8 x (r/3600) x 40 x 20 seconds. Stopped per hour = 8 x (r/3600) x 40.",
            "No queue-discharge time is added, so these are lower-bound estimates for vehicles; people arriving just after the gates rise while a queue clears are not counted.",
            "Vehicles are vehicles, not people: no occupancy factor from a cited source was used. Bus trips are trips, not riders: no cited load data were used.",
            "Miovision vehicles include all buses (MBTA, EZRide, private shuttles); GTFS bus trips are MBTA only and are a subset, so do not add them to vehicles.",
            "Broadway caution: the Miovision leg count fell from about 700 vehicles in the 8 am hour in October 2022 to 2024 to about 400 in 2025 and 2026 (see october_8_to_9_am_trend); the study's 2019 count was 916. The cause (street changes, counter setup or a real drop) is not known; a sensitivity using 916 is in totals_sensitivity_broadway_916.",
            "Pedestrian counts are from 2019 and are the only crossing-level pedestrian counts found.",
            "All results are estimates."],
        "gtfs_bus": gt,
        "crossings": rows,
        "totals_5_crossings_8_to_9_am": tot,
        "not_found": [
            "No current (post-2019) pedestrian counts by crossing leg. Miovision pedestrian data are daily intersection totals across all crosswalks (dataset 7zcp-kyfg).",
            "No current turning counts at Main St or Cambridge St crossings; the study's 2019 and 2018 counts are used. MassDOT AADTs for those segments are 2021 values grown from the HPMS network, not new counts.",
            "No bike count at Cambridge St near the tracks, or Binney St other than Miovision.",
            "MassDOT TDMS (MS2) count pages need an interactive browser session; not queried.",
            "The Fort Washington (X 5287.5, Martin Annis Crossing) crossing is a path with no motor traffic; only the study's 2019 pedestrian count exists (31 AM)."],
    }


def main():
    out = {"generated": dt.date.today().isoformat(),
           "label": "All figures below are estimates built from public data with stated assumptions.",
           "part_a_work_from_home": part_a(),
           "part_b_crossing_delay": part_b()}
    with open(os.path.join(HERE, "ridership_and_delay.json"), "w") as f:
        json.dump(out, f, indent=2, default=str)
    print(json.dumps({"A": {k: {kk: vv for kk, vv in v.items() if kk.startswith("ratio") or kk.endswith("full_year")}
                            for k, v in out["part_a_work_from_home"]["results"].items()},
                      "B": {n: (r["inputs_8_to_9_am"], r["estimate_8_to_9_am"])
                            for n, r in out["part_b_crossing_delay"]["crossings"].items()},
                      "T": out["part_b_crossing_delay"]["totals_5_crossings_8_to_9_am"]},
                     indent=1, default=str))


if __name__ == "__main__":
    main()
