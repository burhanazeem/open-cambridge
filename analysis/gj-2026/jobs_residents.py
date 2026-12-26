"""Jobs and residents within half a mile of the Grand Junction and of each proposed 2024 stop.

Jobs: Census LEHD LODES8 workplace area characteristics, Massachusetts, all jobs (C000), 2023,
  work-jobs/ma_wac_S000_JT00_2023.csv.gz (lehd.ces.census.gov).
Blocks: 2020 Census block internal points and 2020 population (POP100), Census TIGERweb REST, layer 10.
Residents: ACS 2020-2024 5-year total population (B01003) by block group, via the Census Reporter API
  (the Census Bureau's own API now requires a key), spread to blocks by each block's share of its
  block group's 2020 population.
Distances are measured from block internal points in EPSG:2249 (feet). Run with python3 (pyproj, shapely).
"""
import csv, gzip, json, math, pathlib, urllib.parse, urllib.request
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[1]
UA = {"User-Agent": "open-data-client/1.0"}
HALF = 2640.0
OX, OY = 761000, 2963000

def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return json.load(r)

gj = json.load(open(ROOT / "data/grand-junction-proposal.json"))
line = LineString([(x + OX, y + OY) for x, y in gj["line"]])
city = Polygon([(x + OX, y + OY) for x, y in gj["boundary"]]).buffer(0)
to_ft = Transformer.from_crs(4326, 2249, always_xy=True)
stations = json.load(open(HERE / "stations.json"))
stops = {k: Point(*to_ft.transform(v["lon"], v["lat"])) for k, v in stations.items() if not k.startswith("X ")}

# 2020 blocks around the corridor, with internal points and 2020 population.
cache = HERE / "work-jobs/blocks2020.json"
if cache.exists():
    blocks = json.load(open(cache))
else:
    blocks, offset = [], 0
    while True:
        q = urllib.parse.urlencode({
            "where": "STATE='25' AND COUNTY='017'", "geometry": "-71.135,42.345,-71.06,42.392",
            "geometryType": "esriGeometryEnvelope", "inSR": 4326, "spatialRel": "esriSpatialRelIntersects",
            "outFields": "GEOID,INTPTLAT,INTPTLON,POP100", "returnGeometry": "false", "f": "json",
            "resultOffset": offset, "resultRecordCount": 2000})
        d = get(f"https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Census2020/MapServer/10/query?{q}")
        feats = [f["attributes"] for f in d.get("features", [])]
        blocks += feats
        if not feats or not d.get("exceededTransferLimit"):
            break
        offset += len(feats)
    json.dump(blocks, open(cache, "w"))

# ACS 2020-2024 block-group population, Middlesex County, and Cambridge's total.
CR = "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B01003&geo_ids="
cache = HERE / "work-jobs/acs2024_5yr_bg.json"
if not cache.exists():
    json.dump(get(CR + "150|05000US25017"), open(cache, "w"))
acs = {g.split("US")[1]: v["B01003"]["estimate"]["B01003001"] for g, v in json.load(open(cache))["data"].items()}
cache = HERE / "work-jobs/acs2024_5yr_cambridge.json"
if not cache.exists():
    json.dump(get(CR + "16000US2511000"), open(cache, "w"))
cambridge_pop = int(json.load(open(cache))["data"]["16000US2511000"]["B01003"]["estimate"]["B01003001"])

jobs = {}
with gzip.open(HERE / "work-jobs/ma_wac_S000_JT00_2023.csv.gz", "rt") as f:
    for r in csv.DictReader(f):
        jobs[r["w_geocode"]] = int(r["C000"])

bg2020 = {}
for b in blocks:
    bg2020[b["GEOID"][:12]] = bg2020.get(b["GEOID"][:12], 0) + int(b["POP100"] or 0)
pts = []
for b in blocks:
    p = Point(*to_ft.transform(float(b["INTPTLON"]), float(b["INTPTLAT"])))
    bg = b["GEOID"][:12]
    pop20 = int(b["POP100"] or 0)
    pop23 = acs.get(bg, 0) * pop20 / bg2020[bg] if bg2020.get(bg) else 0
    pts.append((p, jobs.get(b["GEOID"], 0), pop23, city.contains(p)))

def total(test, only_city=True):
    j = r = 0.0
    for p, jb, pop, inside in pts:
        if (inside or not only_city) and test(p):
            j += jb; r += pop
    return round(j), round(r)

corridor = line.intersection(city)
out = {
    "half_mile_ft": HALF,
    "corridor_in_cambridge": dict(zip(["jobs_2023", "residents_2024acs"], total(lambda p: corridor.distance(p) <= HALF))),
    "cambridge_population_acs2020_2024": cambridge_pop,
    "stops": {k: dict(zip(["jobs_2023", "residents_2024acs"], total(lambda p, s=s: s.distance(p) <= HALF, only_city=False))) for k, s in stops.items()},
    "all_four_stops_union": dict(zip(["jobs_2023", "residents_2024acs"], total(lambda p: any(s.distance(p) <= HALF for s in stops.values()), only_city=False))),
    "blocks_considered": len(pts),
    "sources": {
        "jobs": "https://lehd.ces.census.gov/data/lodes/LODES8/ma/wac/ma_wac_S000_JT00_2023.csv.gz",
        "blocks": "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Census2020/MapServer/10",
        "residents": "https://api.censusreporter.org/1.0/data/show/acs2024_5yr?table_ids=B01003&geo_ids=150|05000US25017",
    },
    "notes": "Counts by block internal point. Corridor counts are limited to Cambridge; stop counts include any block within half a mile, in Cambridge or not. Residents are ACS 2020-2024 block-group totals spread to blocks by 2020 population share; they are estimates.",
}
c = out["corridor_in_cambridge"]
out["corridor_share_of_cambridge_residents"] = round(c["residents_2024acs"] / cambridge_pop, 3)
json.dump(out, open(HERE / "jobs_residents.json", "w"), indent=1)
print(json.dumps(out, indent=1))
