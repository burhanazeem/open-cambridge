"""Newly served residents and jobs, and car-free and renter households, around the four proposed
Grand Junction stops (2024 study locations, stations.json).

A. Newly served: blocks whose internal point is within half a mile (2,640 ft, straight line) of a
   proposed stop and more than half a mile from every existing MBTA rapid transit station
   (Red, Mattapan, Orange, Blue and Green Lines including the Green Line Extension; GTFS route_type
   0 and 1, parent stations).
B. Households: ACS 2020-2024 5-year B25044 (tenure by vehicles available) and B25003 (tenure) by
   block group, via the Census Reporter API. B08201 is published only down to tracts, so the
   no-vehicle share comes from B25044 (same universe: occupied housing units). Citywide figures
   are for the place Cambridge city (16000US2511000).

Block-group values are spread to 2020 blocks by each block's share of its block group's 2020
population, the same method as jobs_residents.py. Jobs: LEHD LODES8 WAC 2023, all jobs (C000).
Distances in EPSG:2249 (feet). Run with python3 (pyproj, shapely).
"""
import os
import csv, gzip, io, json, pathlib, urllib.request, zipfile
from pyproj import Transformer
from shapely.geometry import Point

HERE = pathlib.Path(__file__).parent
UA = {"User-Agent": "open-data-client/1.0"}
HALF = 2640.0
GTFS = pathlib.Path(os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip"))
WORK = HERE / "work-served"
WORK.mkdir(exist_ok=True)
CR = "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids="

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return json.load(r)

def cached(name, url):
    p = WORK / name
    if not p.exists():
        json.dump(get(url), open(p, "w"))
    return json.load(open(p))

to_ft = Transformer.from_crs(4326, 2249, always_xy=True)
stations = json.load(open(HERE / "stations.json"))
stops = {k: Point(*to_ft.transform(v["lon"], v["lat"])) for k, v in stations.items() if not k.startswith("X ")}

# Existing rapid transit parent stations from the MBTA GTFS (cached as a small list).
rt_cache = WORK / "rapid_transit_stations.json"
if rt_cache.exists():
    rt = json.load(open(rt_cache))
else:
    z = zipfile.ZipFile(GTFS)
    rd = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n), "utf-8-sig"))
    routes = {r["route_id"]: r["route_long_name"] for r in rd("routes.txt") if r["route_type"] in ("0", "1")}
    trips = {t["trip_id"]: t["route_id"] for t in rd("trips.txt") if t["route_id"] in routes}
    stopinfo = {s["stop_id"]: s for s in rd("stops.txt")}
    served = {}
    for st in rd("stop_times.txt"):
        r = trips.get(st["trip_id"])
        if r:
            s = stopinfo[st["stop_id"]]
            pid = s["parent_station"] or s["stop_id"]
            served.setdefault(pid, set()).add(routes[r])
    rt = []
    for pid, rs in served.items():
        p = stopinfo[pid]
        rt.append({"id": pid, "name": p["stop_name"], "lat": float(p["stop_lat"]), "lon": float(p["stop_lon"]), "lines": sorted(rs)})
    rt.sort(key=lambda s: s["id"])
    json.dump(rt, open(rt_cache, "w"), indent=0)
rt_pts = [(s, Point(*to_ft.transform(s["lon"], s["lat"]))) for s in rt]

# Blocks, ACS population, jobs (reused from jobs_residents.py work files).
blocks = json.load(open(HERE / "work-jobs/blocks2020.json"))
acs_pop = {g.split("US")[1]: v["B01003"]["estimate"]["B01003001"]
           for g, v in json.load(open(HERE / "work-jobs/acs2024_5yr_bg.json"))["data"].items()}
hh = cached("acs2024_bg_veh_tenure.json", CR + "B25044,B25003&geo_ids=150|05000US25017")["data"]
city = cached("acs2024_cambridge_veh_tenure.json", CR + "B25044,B25003,B08201&geo_ids=16000US2511000")["data"]["16000US2511000"]
jobs = {}
with gzip.open(HERE / "work-jobs/ma_wac_S000_JT00_2023.csv.gz", "rt") as f:
    for r in csv.DictReader(f):
        jobs[r["w_geocode"]] = int(r["C000"])

def hh_vals(e):
    return {"households": e["B25044001"], "no_vehicle": e["B25044003"] + e["B25044010"],
            "renter": e["B25003003"], "renter_no_vehicle": e["B25044010"]}
bg_hh = {g.split("US")[1]: hh_vals({**v["B25044"]["estimate"], **v["B25003"]["estimate"]}) for g, v in hh.items()}

bg2020 = {}
for b in blocks:
    bg2020[b["GEOID"][:12]] = bg2020.get(b["GEOID"][:12], 0) + int(b["POP100"] or 0)

pts = []
for b in blocks:
    p = Point(*to_ft.transform(float(b["INTPTLON"]), float(b["INTPTLAT"])))
    bg = b["GEOID"][:12]
    share = int(b["POP100"] or 0) / bg2020[bg] if bg2020.get(bg) else 0
    d_rt, near = min((p.distance(q), s["name"]) for s, q in rt_pts)
    pts.append({"p": p, "jobs": jobs.get(b["GEOID"], 0), "pop": acs_pop.get(bg, 0) * share,
                "hh": {k: v * share for k, v in bg_hh.get(bg, {}).items()}, "d_rt": d_rt, "near": near})

def summarize(sel):
    out = {"residents_2024acs": round(sum(x["pop"] for x in sel)), "jobs_2023": sum(x["jobs"] for x in sel)}
    h = {k: sum(x["hh"].get(k, 0) for x in sel) for k in ("households", "no_vehicle", "renter", "renter_no_vehicle")}
    out["households"] = round(h["households"])
    out["households_no_vehicle"] = round(h["no_vehicle"])
    out["share_no_vehicle"] = round(h["no_vehicle"] / h["households"], 3) if h["households"] else None
    out["households_renter"] = round(h["renter"])
    out["share_renter"] = round(h["renter"] / h["households"], 3) if h["households"] else None
    return out

def within(stop_list):
    return [x for x in pts if any(s.distance(x["p"]) <= HALF for s in stop_list)]

res = {"half_mile_ft": HALF, "stops": {}}
for k, s in stops.items():
    area = within([s])
    new = [x for x in area if x["d_rt"] > HALF]
    res["stops"][k] = {
        "nearest_existing_rapid_transit": min((s.distance(q), st["name"]) for st, q in rt_pts)[1],
        "nearest_existing_rapid_transit_ft": round(min(s.distance(q) for _, q in rt_pts)),
        "half_mile_area": summarize(area),
        "newly_served": summarize(new),
    }
area = within(list(stops.values()))
new = [x for x in area if x["d_rt"] > HALF]
res["all_four_stops_union"] = {"half_mile_area": summarize(area), "newly_served": summarize(new)}

ce = city["B25044"]["estimate"]
res["cambridge_citywide"] = {
    "households": ce["B25044001"],
    "share_no_vehicle_B25044": round((ce["B25044003"] + ce["B25044010"]) / ce["B25044001"], 3),
    "share_no_vehicle_B08201": round(city["B08201"]["estimate"]["B08201002"] / city["B08201"]["estimate"]["B08201001"], 3),
    "share_renter_B25003": round(city["B25003"]["estimate"]["B25003003"] / city["B25003"]["estimate"]["B25003001"], 3),
}
res["rapid_transit_stations_used"] = len(rt)
res["sources"] = {
    "stops": "stations.json (2024 Grand Junction study stop locations)",
    "rapid_transit": "MBTA GTFS (routes with route_type 0 or 1; parent stations of stops served by their trips)",
    "blocks": "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Census2020/MapServer/10 (Middlesex County blocks, cached in work-jobs/blocks2020.json)",
    "residents": "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B01003&geo_ids=150|05000US25017",
    "households": "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B25044,B25003&geo_ids=150|05000US25017",
    "citywide": "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B25044,B25003,B08201&geo_ids=16000US2511000",
    "jobs": "https://lehd.ces.census.gov/data/lodes/LODES8/ma/wac/ma_wac_S000_JT00_2023.csv.gz",
}
res["notes"] = [
    "Estimates. Blocks are counted by internal point; half a mile is straight-line distance, not walking distance, so walk sheds are smaller in practice.",
    "Block-group ACS values (population, households, vehicles, tenure) are spread to blocks by 2020 population share. Small-area ACS figures carry wide margins of error.",
    "Only Middlesex County blocks are included, so the parts of the half-mile circles across the Charles in Boston are not counted. Those areas sit near Green Line B branch stations, so the newly served counts are little affected; the half-mile area totals undercount.",
    "Newly served means more than half a mile, straight line, from every existing Red, Orange, Blue, Mattapan or Green Line station, including the Green Line Extension.",
    "Residents include people in group quarters such as MIT dormitories, who are not households; this is why the Mass. Ave newly served area has many residents but few households.",
    "Stop areas overlap, so per-stop counts do not add up to the four-stop union.",
    "No-vehicle share uses B25044 because B08201 is not published for block groups; citywide, both tables are given for comparison.",
]
json.dump(res, open(HERE / "residents_served.json", "w"), indent=1)
print(json.dumps(res, indent=1))
