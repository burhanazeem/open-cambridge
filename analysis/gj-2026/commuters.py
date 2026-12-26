"""Where people who work near the four proposed Grand Junction stops live.

Jobs: Census LEHD LODES8 origin-destination, all jobs (JT00), 2023, main (Massachusetts residents) and aux
  (out-of-state residents) files in work-od/. Work area: 2020 blocks whose internal point is within half a
  mile of any proposed stop (as in jobs_residents.py). Homes are grouped by block group and placed at
  block-group internal points from Census TIGERweb (ACS 2023 vintage, layer 10).
Rail: MBTA GTFS, winter 2026-27 (commuter rail and Red Line stations).
Groups, in this order: lives in Cambridge; Allston-Brighton (Boston tracts 1 to 8); within a mile of a
  Worcester Line station from Boston Landing west; within a mile of a Fitchburg, Lowell, Haverhill or
  Newburyport/Rockport line station outside Boston, Cambridge and Somerville; within a mile of a Red Line
  station outside Cambridge; everyone else.
"""
import os
import csv, gzip, io, json, math, pathlib, urllib.parse, urllib.request, zipfile
from collections import defaultdict
from pyproj import Transformer
from shapely.geometry import Point, Polygon

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[1]
UA = {"User-Agent": "open-data-client/1.0"}
GTFS = pathlib.Path(os.environ.get("MBTA_GTFS") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "work-gtfs", "MBTA_GTFS.zip"))
MILE, HALF = 5280.0, 2640.0
to_ft = Transformer.from_crs(4326, 2249, always_xy=True)

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return json.load(r)

gj = json.load(open(ROOT / "data/grand-junction-proposal.json"))
city = Polygon([(x + 761000, y + 2963000) for x, y in gj["boundary"]]).buffer(0)
stations = json.load(open(HERE / "stations.json"))
stops = [Point(*to_ft.transform(v["lon"], v["lat"])) for k, v in stations.items() if not k.startswith("X ")]

# Work blocks near the stops.
blocks = json.load(open(HERE / "work-jobs/blocks2020.json"))
work = {b["GEOID"] for b in blocks
        if min(s.distance(Point(*to_ft.transform(float(b["INTPTLON"]), float(b["INTPTLAT"])))) for s in stops) <= HALF}

homes = defaultdict(int)
total = 0
for name in ["ma_od_main_JT00_2023.csv.gz", "ma_od_aux_JT00_2023.csv.gz"]:
    with gzip.open(HERE / "work-od" / name, "rt") as f:
        for r in csv.DictReader(f):
            if r["w_geocode"] in work:
                n = int(r["S000"])
                homes[r["h_geocode"][:12]] += n
                total += n

# Block-group internal points.
cache = HERE / "work-od/bg_points.json"
pts = json.load(open(cache)) if cache.exists() else {}
need = [g for g in homes if g not in pts]
URL = "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_ACS2023/MapServer/10/query"
for i in range(0, len(need), 150):
    chunk = need[i:i + 150]
    q = urllib.parse.urlencode({"where": "GEOID IN (" + ",".join(f"'{g}'" for g in chunk) + ")",
                                "outFields": "GEOID,INTPTLAT,INTPTLON", "returnGeometry": "false", "f": "json"})
    for f in get(f"{URL}?{q}").get("features", []):
        a = f["attributes"]
        pts[a["GEOID"]] = [float(a["INTPTLON"]), float(a["INTPTLAT"])]
json.dump(pts, open(cache, "w"))

# Rail stations by line from GTFS.
z = zipfile.ZipFile(GTFS)
rd = lambda n: list(csv.DictReader(io.TextIOWrapper(z.open(n), "utf-8-sig")))
stop = {s["stop_id"]: s for s in rd("stops.txt")}
parent = lambda sid: stop[sid]["parent_station"] or sid
trips = {t["trip_id"]: t["route_id"] for t in rd("trips.txt")}
want = {"CR-Worcester", "CR-Fitchburg", "CR-Lowell", "CR-Haverhill", "CR-Newburyport", "Red"}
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
worc = [loc(s) for s in by_route["CR-Worcester"]]
worc = [w for w in worc if w[1] != "Boston" or w[0] in ("Boston Landing",)]
north = [loc(s) for r in ("CR-Fitchburg", "CR-Lowell", "CR-Haverhill", "CR-Newburyport") for s in by_route[r]]
north = [n for n in north if n[1] not in core]
red = [loc(s) for s in by_route["Red"]]
red = [r for r in red if r[1] != "Cambridge"]

groups = defaultdict(int)
near = defaultdict(lambda: defaultdict(int))
missing = 0
for g, n in homes.items():
    if g not in pts:
        missing += n
        groups["no location"] += n
        continue
    p = Point(*to_ft.transform(*pts[g]))
    def nearest(lst):
        best = min(lst, key=lambda s: s[2].distance(p))
        return best, best[2].distance(p)
    if g.startswith("25017") and city.contains(p):
        groups["Cambridge"] += n; continue
    if g.startswith("25025") and int(g[5:11]) < 900:
        groups["Allston-Brighton"] += n; continue
    (wn, wm, _), wd = nearest(worc)
    if wd <= MILE:
        groups["Worcester Line, Boston Landing and west"] += n; near["worcester"][wn] += n; continue
    (nn, nm, _), nd = nearest(north)
    if nd <= MILE:
        groups["North Station lines, outside Boston, Cambridge, Somerville"] += n; near["north"][nn] += n; continue
    (rn, rm, _), rd_ = nearest(red)
    if rd_ <= MILE:
        groups["Red Line, outside Cambridge"] += n; continue
    groups["elsewhere"] += n

out = {
    "jobs_in_work_area_2023": total,
    "work_blocks": len(work),
    "groups": {k: {"jobs": v, "share": round(v / total, 3)} for k, v in sorted(groups.items(), key=lambda x: -x[1])},
    "top_worcester_stations": dict(sorted(near["worcester"].items(), key=lambda x: -x[1])[:10]),
    "top_north_stations": dict(sorted(near["north"].items(), key=lambda x: -x[1])[:10]),
    "sources": {
        "od": "https://lehd.ces.census.gov/data/lodes/LODES8/ma/od/ (ma_od_main_JT00_2023.csv.gz, ma_od_aux_JT00_2023.csv.gz)",
        "block_groups": URL.rsplit("/query", 1)[0],
        "gtfs": "MBTA GTFS winter 2026-27 (feed version 2026-12-24)",
    },
    "notes": "Jobs, not people: one person with two jobs counts twice. Homes placed at block-group internal points; 'within a mile' is straight-line. Groups are exclusive, in the order listed. LODES assigns some employers' jobs to a single headquarters location.",
}
json.dump(out, open(HERE / "commuters.json", "w"), indent=1)
print(json.dumps(out, indent=1))
