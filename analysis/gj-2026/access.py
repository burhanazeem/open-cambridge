"""Job access by transit and walking, today versus with a Grand Junction rail line.

Estimates, from public data, how many jobs a person can reach within 30 and 45
minutes of a weekday morning departure, from three origin areas:
  * Cambridgeport (within 0.5 mile of the proposed Cambridgeport stop)
  * East Cambridge (within 0.5 mile of the proposed Eastern Cambridge stop)
  * Allston (within 0.5 mile of the planned West Station site)
for two networks:
  * today: the MBTA GTFS feed (Winter 2027, version D), Tuesday 12 January 2027
  * with the line: the same feed plus a synthetic Grand Junction route
    West Station - Cambridgeport - Mass. Ave - Kendall Square -
    Eastern Cambridge - North Station, every 15 minutes each way, using the
    stop-to-stop times of the 2024 Grand Junction Transit Study (WSP for the
    Cambridge Redevelopment Authority), Tables 43 and 44, p. 5-15.

Measure: cumulative opportunities (jobs in blocks reachable within the time
budget), averaged over departures every minute from 7:30 to 8:30 a.m.
Each origin area is represented by population-weighted points built from the
2020 census blocks with residents inside the 0.5 mile circle, and the area
result is the population-weighted mean over those points.

Router: connection scan (earliest arrival) written here, with
  * walking at 3 mph along a path 1.3 times the straight-line distance
  * access and egress walks up to 0.5 mile straight-line (0.65 mile walked,
    about 13 minutes)
  * transfers between different stops up to 0.25 mile straight-line, with a
    1 minute minimum; staying at the same stop needs no extra time
  * walking only (no transit) counts for destinations within 0.5 mile
  * pickup_type/drop_off_type = 1 respected
No fares, no transfer penalty, no reliability padding; scheduled times only.

Data:
  * MBTA GTFS: see README.md (work-gtfs/MBTA_GTFS.zip, or the MBTA_GTFS environment variable)
  * LEHD LODES 8.x WAC 2023, Massachusetts, all jobs (S000, JT00), 2020 blocks:
    work-jobs/ma_wac_S000_JT00_2023.csv.gz
  * 2020 census block internal points and population (TIGERweb), within about
    12 miles of Kendall: work-access/blocks2020_12mi.json (fetch_blocks.py)

Usage: python3 access.py [GTFS zip]   (writes access.json next to this file)
"""
import json
import math
import os
import sys
import time
import zipfile

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
GTFS = (sys.argv[1] if len(sys.argv) > 1 else
        (os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip")))
DATE = "20270112"
DOW = "tuesday"
DEP0, DEP1 = 7 * 3600 + 30 * 60, 8 * 3600 + 30 * 60   # departures 7:30..8:30
BUDGETS = (30, 45)
HORIZON = DEP1 + 45 * 60 + 60

FT_PER_DEG_LAT = 364000.0
WALK_FPS = 3 * 5280 / 3600.0          # 3 mph in feet per second
DETOUR = 1.3
ACCESS_FT = 0.5 * 5280               # straight-line
TRANSFER_FT = 0.25 * 5280
MIN_TRANSFER_S = 60

# Grand Junction scenario --------------------------------------------------
# Departure minutes from the first stop, from Tables 43 and 44 (2024 study).
# Westbound in the table means West Station -> North Station.
GJ_STOPS = {
    "GJ-West": ("West Station (planned, approximate)", 42.3570, -71.1240),
}
ST = json.load(open(os.path.join(HERE, "stations.json")))
for k, short in [("Cambridgeport", "GJ-Cport"), ("Mass. Ave", "GJ-MassAve"),
                 ("Kendall Square", "GJ-Kendall"), ("Eastern Cambridge", "GJ-EastCam")]:
    GJ_STOPS[short] = (k + " (proposed)", ST[k]["lat"], ST[k]["lon"])
GJ_STOPS["GJ-North"] = ("North Station (Grand Junction platform)", 42.365577, -71.06129)

# (stop, arrival min, departure min)
GJ_NB = [("GJ-West", 0.0, 0.0), ("GJ-Cport", 4.5, 5.0), ("GJ-MassAve", 6.2, 6.7),
         ("GJ-Kendall", 8.0, 8.5), ("GJ-EastCam", 9.8, 10.3), ("GJ-North", 17.5, 17.5)]
GJ_SB = [("GJ-North", 0.0, 0.0), ("GJ-EastCam", 7.2, 7.7), ("GJ-Kendall", 9.0, 9.5),
         ("GJ-MassAve", 10.8, 11.3), ("GJ-Cport", 12.5, 13.0), ("GJ-West", 17.5, 17.5)]
GJ_HEADWAY_MIN = 15
GJ_FIRST, GJ_LAST = 5 * 60, 10 * 60      # terminal departures 5:00..10:00, both ends on :00/:15/:30/:45

ORIGINS = {
    "Cambridgeport": ("GJ-Cport", "Residents within 0.5 mile of the proposed Cambridgeport stop"),
    "East Cambridge": ("GJ-EastCam", "Residents within 0.5 mile of the proposed Eastern Cambridge stop"),
    "Allston": ("GJ-West", "Residents within 0.5 mile of the planned West Station site (approximate location)"),
}

# Named destinations (points are approximate; see notes)
DESTS = {
    "Kendall Square (Kendall/MIT station)": (42.3624908, -71.0861765),
    "10 Cambridge Center (the 2024 study's Kendall reference point, approximate)": (42.3633, -71.0880),
    "MIT main entrance, 77 Massachusetts Ave": (42.3592, -71.0935),
    "North Station / TD Garden": (42.365577, -71.06129),
    "Harvard Science and Engineering Complex, Allston (150 Western Ave)": (42.3638, -71.1256),
    "Harvard Enterprise Research Campus (Western Ave at N. Harvard St area)": (42.3620, -71.1290),
    "Allston Yards (60 Everett St area)": (42.3580, -71.1380),
    "Boston Landing (commuter rail station)": (42.357293, -71.139883),
    "BU West Campus (Agganis Arena area, 925 Commonwealth Ave)": (42.3523, -71.1178),
    "Lechmere station (Green Line Extension)": (42.371572, -71.076584),
}

# Point-to-point trips (part B)
TRIPS = [
    ("North Station", (42.365577, -71.06129), "Kendall Square (Kendall/MIT station)", (42.3624908, -71.0861765)),
    ("North Station", (42.365577, -71.06129), "10 Cambridge Center (study reference point, approximate)", (42.3633, -71.0880)),
    ("North Station", (42.365577, -71.06129), "MIT main entrance, 77 Massachusetts Ave", (42.3592, -71.0935)),
    ("Lechmere station", (42.371572, -71.076584), "Kendall Square (Kendall/MIT station)", (42.3624908, -71.0861765)),
    ("Lechmere station", (42.371572, -71.076584), "Cambridgeport stop area", (ST["Cambridgeport"]["lat"], ST["Cambridgeport"]["lon"])),
    ("West Station area (approximate)", (42.3570, -71.1240), "Kendall Square (Kendall/MIT station)", (42.3624908, -71.0861765)),
    ("West Station area (approximate)", (42.3570, -71.1240), "10 Cambridge Center (study reference point, approximate)", (42.3633, -71.0880)),
    ("West Station area (approximate)", (42.3570, -71.1240), "MIT main entrance, 77 Massachusetts Ave", (42.3592, -71.0935)),
]


def feet_xy(lat, lon):
    lat = np.asarray(lat, float)
    lon = np.asarray(lon, float)
    return lat * FT_PER_DEG_LAT, lon * FT_PER_DEG_LAT * math.cos(math.radians(42.36))


def dist_ft(a, b):
    ay, ax = feet_xy(*a)
    by, bx = feet_xy(*b)
    return float(math.hypot(ay - by, ax - bx))


def walk_s(d_ft):
    return d_ft * DETOUR / WALK_FPS


def hms(t):
    h, m, s = map(int, t.split(":"))
    return h * 3600 + m * 60 + s


# --------------------------------------------------------------------------
def load_gtfs():
    Z = zipfile.ZipFile(GTFS)
    rd = lambda n, **kw: pd.read_csv(Z.open(n), dtype=str, **kw)
    feed = rd("feed_info.txt").iloc[0]["feed_version"]
    cal = rd("calendar.txt")
    on = cal[(cal[DOW] == "1") & (cal.start_date <= DATE) & (cal.end_date >= DATE)].service_id
    svc = set(on)
    cd = rd("calendar_dates.txt")
    cd = cd[cd.date == DATE]
    svc |= set(cd[cd.exception_type == "1"].service_id)
    svc -= set(cd[cd.exception_type == "2"].service_id)
    trips = rd("trips.txt", usecols=["trip_id", "route_id", "service_id"])
    trips = trips[trips.service_id.isin(svc)]
    routes = rd("routes.txt", usecols=["route_id", "route_type"])
    trips = trips.merge(routes, on="route_id")
    tid = set(trips.trip_id)
    parts = []
    for ch in pd.read_csv(Z.open("stop_times.txt"), dtype=str, chunksize=2_000_000,
                          usecols=["trip_id", "arrival_time", "departure_time", "stop_id",
                                   "stop_sequence", "pickup_type", "drop_off_type"]):
        parts.append(ch[ch.trip_id.isin(tid)])
    st = pd.concat(parts)
    st = st.dropna(subset=["arrival_time", "departure_time"])
    st["arr"] = st.arrival_time.map(hms)
    st["dep"] = st.departure_time.map(hms)
    st["seq"] = st.stop_sequence.astype(int)
    st = st.sort_values(["trip_id", "seq"])
    stops = rd("stops.txt", usecols=["stop_id", "stop_name", "stop_lat", "stop_lon", "location_type", "parent_station"])
    stops = stops[stops.stop_id.isin(set(st.stop_id))].copy()
    stops["lat"] = stops.stop_lat.astype(float)
    stops["lon"] = stops.stop_lon.astype(float)
    return feed, len(svc), trips, st, stops


def build_connections(st):
    st = st.copy()
    nxt = st.groupby("trip_id").shift(-1)
    m = nxt.stop_id.notna()
    c = pd.DataFrame({
        "trip": st.trip_id[m].values,
        "u": st.stop_id[m].values,
        "v": nxt.stop_id[m].values,
        "td": st.dep[m].values.astype(int),
        "ta": nxt.arr[m].values.astype(int),
        "pick": (st.pickup_type[m].fillna("0") != "1").values,
        "drop": (nxt.drop_off_type[m].fillna("0") != "1").values,
    })
    return c


def gj_connections():
    rows = []
    for direction, pat in (("NB", GJ_NB), ("SB", GJ_SB)):
        k = 0
        for t0 in range(GJ_FIRST, GJ_LAST + 1, GJ_HEADWAY_MIN):
            tid = f"GJ-{direction}-{k}"
            k += 1
            for (s1, a1, d1), (s2, a2, d2) in zip(pat[:-1], pat[1:]):
                rows.append(dict(trip=tid, u=s1, v=s2, td=int(round((t0 + d1) * 60)),
                                 ta=int(round((t0 + a2) * 60)), pick=True, drop=True))
    return pd.DataFrame(rows)


class Network:
    def __init__(self, conns, stops):
        conns = conns[(conns.td >= DEP0 - 60) & (conns.td <= HORIZON)]
        conns = conns.sort_values(["td", "ta"]).reset_index(drop=True)
        self.stop_ids = list(stops.stop_id)
        self.sidx = {s: i for i, s in enumerate(self.stop_ids)}
        y, x = feet_xy(stops.lat.values, stops.lon.values)
        self.y, self.x = y, x
        tr = {t: i for i, t in enumerate(conns.trip.unique())}
        self.ntrips = len(tr)
        self.c_u = [self.sidx[s] for s in conns.u]
        self.c_v = [self.sidx[s] for s in conns.v]
        self.c_td = conns.td.tolist()
        self.c_ta = conns.ta.tolist()
        self.c_trip = [tr[t] for t in conns.trip]
        self.c_pick = conns["pick"].tolist()
        self.c_drop = conns["drop"].tolist()
        self.td_arr = np.array(self.c_td)
        # footpaths
        n = len(self.stop_ids)
        self.foot = [[] for _ in range(n)]
        for i in range(n):
            d = np.hypot(y - y[i], x - x[i])
            js = np.nonzero(d <= TRANSFER_FT)[0]
            for j in js:
                if j != i:
                    self.foot[i].append((int(j), int(max(MIN_TRANSFER_S, round(walk_s(d[j]))))))

    def near(self, lat, lon, radius_ft):
        py, px = feet_xy(lat, lon)
        d = np.hypot(self.y - py, self.x - px)
        js = np.nonzero(d <= radius_ft)[0]
        return js, d[js]

    def scan(self, access, t0, tmax):
        """access: list of (stop index, walk seconds). Returns vehicle-arrival times per stop."""
        INF = 1 << 30
        n = len(self.stop_ids)
        S = [INF] * n          # earliest time one can be standing at stop (can board)
        A = [INF] * n          # earliest arrival by vehicle (for egress)
        for j, w in access:
            t = t0 + w
            if t < S[j]:
                S[j] = t
        T = [False] * self.ntrips
        start = int(np.searchsorted(self.td_arr, t0))
        c_u, c_v, c_td, c_ta, c_trip = self.c_u, self.c_v, self.c_td, self.c_ta, self.c_trip
        c_pick, c_drop, foot = self.c_pick, self.c_drop, self.foot
        for k in range(start, len(c_td)):
            td = c_td[k]
            if td > tmax:
                break
            tr = c_trip[k]
            if T[tr] or (c_pick[k] and S[c_u[k]] <= td):
                T[tr] = True
                if c_drop[k]:
                    ta = c_ta[k]
                    v = c_v[k]
                    if ta < A[v]:
                        A[v] = ta
                        if ta < S[v]:
                            S[v] = ta
                        for j, w in foot[v]:
                            if ta + w < S[j]:
                                S[j] = ta + w
        return np.array(A, dtype=np.int64)


# --------------------------------------------------------------------------
def load_blocks():
    b = pd.DataFrame(json.load(open(os.path.join(HERE, "work-access", "blocks2020_12mi.json"))))
    b["lat"] = b.INTPTLAT.astype(float)
    b["lon"] = b.INTPTLON.astype(float)
    b["pop"] = pd.to_numeric(b.POP100, errors="coerce").fillna(0)
    w = pd.read_csv(os.path.join(HERE, "work-jobs", "ma_wac_S000_JT00_2023.csv.gz"),
                    dtype={"w_geocode": str}, usecols=["w_geocode", "C000"])
    b = b.merge(w.rename(columns={"w_geocode": "GEOID", "C000": "jobs"}), on="GEOID", how="left")
    b["jobs"] = b.jobs.fillna(0).astype(int)
    return b


class Egress:
    """Sparse stop -> block egress links for blocks with jobs."""
    def __init__(self, net, blocks):
        jb = blocks[blocks.jobs > 0].reset_index(drop=True)
        self.jobs = jb.jobs.values.astype(float)
        self.blocks = jb
        by, bx = feet_xy(jb.lat.values, jb.lon.values)
        self.by, self.bx = by, bx
        bi, si, ws = [], [], []
        for i in range(len(net.stop_ids)):
            d = np.hypot(by - net.y[i], bx - net.x[i])
            js = np.nonzero(d <= ACCESS_FT)[0]
            bi.append(js)
            si.append(np.full(len(js), i))
            ws.append(np.round(walk_s(d[js])).astype(np.int64))
        self.bi = np.concatenate(bi)
        self.si = np.concatenate(si)
        self.ws = np.concatenate(ws)

    def times(self, A, t0, origin_xy):
        INF = 1 << 30
        tb = np.full(len(self.jobs), INF, dtype=np.int64)
        np.minimum.at(tb, self.bi, A[self.si] + self.ws)
        oy, ox = origin_xy
        d = np.hypot(self.by - oy, self.bx - ox)
        walk = np.where(d <= ACCESS_FT, t0 + np.round(walk_s(d)).astype(np.int64), INF)
        return np.minimum(tb, walk) - t0


def point_arrival(net, A, t0, origin, dest, walk_only_max_ft=ACCESS_FT):
    js, d = net.near(dest[0], dest[1], ACCESS_FT)
    best = 1 << 30
    for j, dd in zip(js, d):
        best = min(best, int(A[j] + round(walk_s(dd))))
    od = dist_ft(origin, dest)
    if od <= walk_only_max_ft:
        best = min(best, t0 + int(round(walk_s(od))))
    return best - t0


def origin_points(blocks, center, ncell_ft=1000):
    """Population-weighted points: residential blocks within 0.5 mile, grouped on a ~1000 ft grid."""
    cy, cx = feet_xy(*center)
    by, bx = feet_xy(blocks.lat.values, blocks.lon.values)
    d = np.hypot(by - cy, bx - cx)
    sel = blocks[(d <= ACCESS_FT) & (blocks["pop"].values > 0)].copy()
    sy, sx = feet_xy(sel.lat.values, sel.lon.values)
    sel["gy"] = np.floor((sy - cy) / ncell_ft).astype(int)
    sel["gx"] = np.floor((sx - cx) / ncell_ft).astype(int)
    pts = []
    for _, g in sel.groupby(["gy", "gx"]):
        p = g["pop"].sum()
        pts.append(dict(lat=float((g.lat * g["pop"]).sum() / p), lon=float((g.lon * g["pop"]).sum() / p),
                        pop=int(p), blocks=int(len(g))))
    return pts, int(sel["pop"].sum()), int(len(sel))


def main():
    t_start = time.time()
    feed, nsvc, trips, st, stops = load_gtfs()
    print("gtfs loaded", len(st), "stop_times", round(time.time() - t_start), "s", flush=True)
    base = build_connections(st)
    gj = gj_connections()
    gstops = pd.DataFrame([dict(stop_id=k, stop_name=v[0], lat=v[1], lon=v[2]) for k, v in GJ_STOPS.items()])
    all_stops = pd.concat([stops[["stop_id", "stop_name", "lat", "lon"]], gstops], ignore_index=True)
    nets = {
        "today": Network(base, all_stops),
        "with_gj": Network(pd.concat([base, gj], ignore_index=True), all_stops),
    }
    print("networks built", round(time.time() - t_start), "s", flush=True)
    blocks = load_blocks()
    eg = Egress(nets["today"], blocks)
    print("job blocks", len(eg.jobs), "jobs", int(eg.jobs.sum()), flush=True)
    deps = list(range(DEP0, DEP1 + 1, 60))

    # ---------------- Part A
    origins_out = []
    for oname, (gjstop, desc) in ORIGINS.items():
        center = (GJ_STOPS[gjstop][1], GJ_STOPS[gjstop][2])
        pts, pop, nb = origin_points(blocks, center)
        res = {}
        dest_times = {}
        for sc, net in nets.items():
            acc = {b: np.zeros(len(pts)) for b in BUDGETS}
            dt = {k: [] for k in DESTS}
            for pi, p in enumerate(pts):
                js, d = net.near(p["lat"], p["lon"], ACCESS_FT)
                access = [(int(j), int(round(walk_s(dd)))) for j, dd in zip(js, d)]
                oxy = feet_xy(p["lat"], p["lon"])
                sums = {b: 0.0 for b in BUDGETS}
                for t0 in deps:
                    A = net.scan(access, t0, t0 + max(BUDGETS) * 60)
                    tt = eg.times(A, t0, oxy)
                    for b in BUDGETS:
                        sums[b] += eg.jobs[tt <= b * 60].sum()
                    for k, dxy in DESTS.items():
                        dt[k].append((p["pop"], point_arrival(net, A, t0, (p["lat"], p["lon"]), dxy) / 60.0))
                for b in BUDGETS:
                    acc[b][pi] = sums[b] / len(deps)
            w = np.array([p["pop"] for p in pts], float)
            res[sc] = {f"jobs_{b}min": int(round((acc[b] * w).sum() / w.sum())) for b in BUDGETS}
            res[sc]["by_point"] = [dict(lat=round(p["lat"], 5), lon=round(p["lon"], 5), pop=p["pop"],
                                        **{f"jobs_{b}min": int(round(acc[b][i])) for b in BUDGETS})
                                   for i, p in enumerate(pts)]
            dest_times[sc] = dt
            print(oname, sc, {b: res[sc][f"jobs_{b}min"] for b in BUDGETS}, round(time.time() - t_start), "s", flush=True)
        gain = {}
        for b in BUDGETS:
            a0, a1 = res["today"][f"jobs_{b}min"], res["with_gj"][f"jobs_{b}min"]
            gain[f"jobs_{b}min_added"] = a1 - a0
            gain[f"jobs_{b}min_pct_gain"] = round(100.0 * (a1 - a0) / a0, 1) if a0 else None
        # destination travel times: population-weighted median over points and departures
        dests = []
        for k in DESTS:
            row = {"destination": k}
            for sc in nets:
                arr = np.array(dest_times[sc][k])
                vals, wts = arr[:, 1], arr[:, 0]
                order = np.argsort(vals)
                cw = np.cumsum(wts[order]) / wts.sum()
                med = float(vals[order][np.searchsorted(cw, 0.5)])
                share30 = float(wts[vals <= 30].sum() / wts.sum())
                row[f"{sc}_median_min"] = round(med, 1) if med < 1e6 else None
                row[f"{sc}_share_of_departures_within_30min"] = round(share30, 2)
            row["newly_within_30min"] = bool((row["today_median_min"] is None or row["today_median_min"] > 30)
                                             and row["with_gj_median_min"] is not None
                                             and row["with_gj_median_min"] <= 30)
            dests.append(row)
        origins_out.append(dict(origin=oname, description=desc, center=dict(lat=center[0], lon=center[1]),
                                residents_2020=pop, residential_blocks=nb, origin_points=len(pts),
                                today={k: v for k, v in res["today"].items() if k != "by_point"},
                                with_grand_junction={k: v for k, v in res["with_gj"].items() if k != "by_point"},
                                gain=gain, destinations=dests,
                                newly_within_30min=[d["destination"] for d in dests if d["newly_within_30min"]],
                                by_point={"today": res["today"]["by_point"], "with_grand_junction": res["with_gj"]["by_point"]}))

    # ---------------- Part B
    trip_rows = []
    for oname, o, dname, dxy in TRIPS:
        row = {"from": oname, "to": dname, "straight_line_miles": round(dist_ft(o, dxy) / 5280, 2),
               "walk_only_min": round(walk_s(dist_ft(o, dxy)) / 60, 1)}
        for sc, net in nets.items():
            js, d = net.near(o[0], o[1], ACCESS_FT)
            access = [(int(j), int(round(walk_s(dd)))) for j, dd in zip(js, d)]
            vals = []
            for t0 in deps:
                A = net.scan(access, t0, t0 + 90 * 60)
                vals.append(point_arrival(net, A, t0, o, dxy) / 60.0)
            vals = np.array(vals)
            row[f"{sc}_median_min"] = round(float(np.median(vals)), 1)
            row[f"{sc}_mean_min"] = round(float(vals.mean()), 1)
            row[f"{sc}_range_min"] = [round(float(vals.min()), 1), round(float(vals.max()), 1)]
        row["median_min_saved"] = round(row["today_median_min"] - row["with_gj_median_min"], 1)
        trip_rows.append(row)
        print(row, flush=True)

    ec = (GJ_STOPS["GJ-EastCam"][1], GJ_STOPS["GJ-EastCam"][2])
    lech = (42.371572, -71.076584)
    ec_lech_ft = dist_ft(ec, lech)
    knd_gj = (GJ_STOPS["GJ-Kendall"][1], GJ_STOPS["GJ-Kendall"][2])
    knd_red = (42.3624908, -71.0861765)
    ws_bl = dist_ft((42.3570, -71.1240), (42.357293, -71.139883))

    out = {
        "title": "Job access by transit and walking, today versus with a Grand Junction rail line (estimate)",
        "method": __doc__,
        "service": {"gtfs_feed": feed, "service_date": "2027-01-12 (Tuesday)", "service_ids_active": nsvc,
                    "departures": "every minute 07:30 to 08:30 (61 departures), results averaged"},
        "grand_junction_scenario": {
            "route": "West Station - Cambridgeport - Mass. Ave - Kendall Square - Eastern Cambridge - North Station",
            "headway_min": GJ_HEADWAY_MIN,
            "service_span": "terminal departures 05:00 to 10:00 each way, on :00, :15, :30, :45 from both ends (phase is an assumption)",
            "northbound_min_from_west_station": {s: {"arr": a, "dep": d} for s, a, d in GJ_NB},
            "southbound_min_from_north_station": {s: {"arr": a, "dep": d} for s, a, d in GJ_SB},
            "source": "2024 Grand Junction Transit Study (WSP for the Cambridge Redevelopment Authority), Tables 43 and 44, p. 5-15: 17.5 min end to end, 30 s dwell, no pad",
            "stops": {k: dict(name=v[0], lat=v[1], lon=v[2]) for k, v in GJ_STOPS.items()},
        },
        "origins": origins_out,
        "trip_times": trip_rows,
        "notes": {
            "eastern_cambridge_stop_to_lechmere": {
                "straight_line_ft": round(ec_lech_ft), "straight_line_miles": round(ec_lech_ft / 5280, 2),
                "est_walk_min": round(walk_s(ec_lech_ft) / 60, 1),
                "within_transfer_limit_0.25mi": ec_lech_ft <= TRANSFER_FT},
            "gj_kendall_stop_to_kendall_mit_red_line_ft": round(dist_ft(knd_gj, knd_red)),
            "west_station_site_to_boston_landing_ft": round(ws_bl),
            "lechmere_to_kendall_note": "Lechmere to Kendall/MIT is 0.79 mile straight-line; walking (about 21 min at the study's assumptions) beats both transit options at the scheduled times.",
        },
        "assumptions": [
            "Walking 3 mph on a path 1.3 times the straight-line distance (about 203 ft of straight-line distance per minute).",
            "Access and egress walks up to 0.5 mile straight-line; transfers up to 0.25 mile straight-line with a 1 minute minimum.",
            "Scheduled times only: no delays, no crowding, no fares, no transfer penalty. The EZRide shuttle and private shuttles are not in the MBTA feed and are left out of both networks.",
            "The Grand Junction line is added to today's network with nothing else changed (no bus changes, no new West Station commuter rail stop, no Worcester Line trains stopping at West Station).",
            "West Station's location is approximate (the planned Beacon Park yard site, about 42.3570, -71.1240).",
            "Jobs are 2023 LEHD counts by 2020 block; LEHD covers jobs in unemployment insurance records, so it undercounts self-employed and some federal jobs, and university jobs may be assigned to a central address.",
            "Only blocks within about 12 miles of Kendall are counted; 45 minute trips from these origins rarely reach beyond that.",
            "Origin results are population-weighted means over grid points built from 2020 census blocks with residents within 0.5 mile of each stop.",
            "Named destination points are approximate; 'newly within 30 minutes' means the population-weighted median trip over 7:30 to 8:30 departures is over 30 minutes today and 30 or under with the line.",
        ],
        "sources": [
            "MBTA GTFS, " + feed + " (https://cdn.mbta.com/MBTA_GTFS.zip)",
            "U.S. Census Bureau, LEHD Origin-Destination Employment Statistics (LODES) 8, WAC 2023, Massachusetts, S000 JT00 (https://lehd.ces.census.gov/data/lodes/LODES8/ma/wac/)",
            "U.S. Census Bureau TIGERweb, Census 2020 blocks layer, internal points and POP100",
            "Grand Junction Transit Study, WSP for the Cambridge Redevelopment Authority, October 2024, Tables 43 and 44",
        ],
        "runtime_s": round(time.time() - t_start),
    }
    json.dump(out, open(os.path.join(HERE, "access.json"), "w"), indent=1)
    print("wrote access.json", round(time.time() - t_start), "s")


if __name__ == "__main__":
    main()
