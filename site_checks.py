"""Screen FY2027 parcels against dated City maps. No review area is a setback."""
import argparse
import csv
import gzip
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "walk/site-checks.json.gz"
REV = "ffae9d5cc55c6fa295abd7a7a83ee7f1b8853c91"
CITY = "https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/" + REV + "/"
LAYERS = {
    "flood100": "Hydro/FEMA_Floodplains_100_Year/FEMA_FloodPlains100Year",
    "flood500": "Hydro/FEMA_Floodplains_500_Year/FEMA_FloodPlains500Year",
    "wetland": "Hydro/Wetlands/HYDRO_Wetlands",
    "historic": "Historical/Historic_Districts/HISTORICAL_HistoricDistricts",
    "conservation": "Historical/Neighborhood_Conservation_Districts/HISTORICAL_NhoodConservationDist",
    "landmark": "Historical/Landmarks_and_Easements/HISTORICAL_LandmarksEasements",
    "cases": "CDD/Special_Permit_Areas/CDD_SpecialPermitAreas",
}
# Raw GeoJSON bytes at REV, including when a local cache is used.
LAYER_SHA256 = {
    "flood100": "0709c708906462ed9ff82ef42d738c803869c13ef55cb9c49336fb99a84b1478",
    "flood500": "b8ecfb5b8e8f636dcd45bccb63cd3bc7400100b3b0a7c6808c08bb26f511683d",
    "wetland": "2ae77cb57cc52562bda17851460b7cbeec166b1c3056680884ca4b3466fdcacf",
    "historic": "598994d9c392dad98905eac186bdc14d96dee3f2e1acc28102baa08c7305424d",
    "conservation": "d04f9e78eb820b89aa57533ab6f6256a3f092742a9894a10b524a4615135a520",
    "landmark": "90fb5e8371e5e33268bba47f7bbc4991a2b705873aa8abf5f68c5e2d586b454e",
    "cases": "4d0f56829f2e0e3852e525477e11969a908c964dbaf0fd7e2b0ba61f11248fd3",
}
# Canonical parcel overlaps from the seven files above. The offline check
# verifies these without requiring the GIS libraries or the source cache.
SITES_SHA256 = "f269929911ffe2116d8fa959cb4f979be3e4eeb1d35ccbb439393f1cd810acf3"


def inputs():
    return {name: sha256((ROOT / name).read_bytes()).hexdigest() for name in (
        "sources/ASSESSING_ParcelsFY2027.shp.zip", "data/cambridge-parcels-fy2027.csv", "lots/flood.csv")}


def parcel_index():
    ids, locations = {}, set()
    with (ROOT / "data/cambridge-parcels-fy2027.csv").open() as f:
        for row in csv.DictReader(f):
            gid, loc = row["parcel_globalid"], row["loc_id"]
            if not gid or not loc or gid in ids or loc in locations:
                raise ValueError("Ambiguous parcel identity for " + loc)
            ids[gid] = (loc, row["ml"])
            locations.add(loc)
    return ids


def flood_levels(ids=None):
    # Every Lot already verified addresses and map-lot identifiers against
    # the City table. Never fall back to a nearby parcel or treat N/A as 0.
    if ids is None:
        ids = parcel_index()
    levels = {}
    with (ROOT / "lots/flood.csv").open() as f:
        for r in csv.DictReader(f):
            if r["parcel_globalid"] not in ids:
                raise ValueError("Unknown flood parcel " + r["parcel_globalid"])
            loc, ml = ids[r["parcel_globalid"]]
            if ml != r["ml"] or loc in levels:
                raise ValueError("Check flood identity for " + loc)
            levels[loc] = [float(r[k]) if r[k] else None for k in ("ltfe10_ft", "ltfe1_ft")] + [int(r["pdf_page"])]
    return levels


def load_layer(key, cache):
    filename = LAYERS[key] + ".geojson"
    if cache:
        raw = (cache / Path(filename).name).read_bytes()
    else:
        with urlopen(CITY + filename, timeout=90) as response:
            raw = response.read()
    if sha256(raw).hexdigest() != LAYER_SHA256[key]:
        raise ValueError(f"{filename} differs from the pinned City file at {REV}")
    return json.loads(raw)["features"]


def generate(cache):
    import build
    import shapely as shp
    from pyproj import Transformer
    from shapely.geometry import shape

    project = Transformer.from_crs(4326, 2249, always_xy=True)
    records, lots = build.read(build.P, ["GlobalID", "LOC_ID", "ML"])[0:2]
    ids = parcel_index()
    if len(records) != len(ids) or {r["GlobalID"]: (r["LOC_ID"], r["ML"]) for r in records} != ids:
        raise ValueError("Parcel identities differ between the City map and FY2027 inventory")
    tree = shp.STRtree(lots)
    sites = {loc: {} for loc, ml in ids.values()}
    for key in LAYERS:
        features = load_layer(key, cache)
        if key == "flood500":
            # The City 500-year file also contains AE polygons from the 100-year file.
            features = [f for f in features if f["properties"].get("zone_subty") == "0.2 PCT ANNUAL CHANCE FLOOD HAZARD"]
        if not features:
            raise ValueError("No features for " + key)
        shapes = shp.transform([shape(f["geometry"]) for f in features], project.transform, interleaved=False)
        shapes = shp.make_valid(shapes)
        if key == "wetland":
            # A proximity screen only. Which resource areas have buffers needs field review.
            for i in set(tree.query(shapes, predicate="dwithin", distance=100)[1]):
                sites[records[i]["LOC_ID"]]["nearWetland"] = True
        count = 0
        for j, i in zip(*tree.query(shapes, predicate="intersects")):
            if lots[i].intersection(shapes[j]).area < 1:
                continue
            count += 1
            site = sites[records[i]["LOC_ID"]]
            props = features[j]["properties"]
            if key == "flood100" and props.get("zone_subty") == "FLOODWAY":
                site["floodway"] = True
            if key == "cases":
                # A case may cover several polygons. PB-009 has different statuses
                # on adjacent areas, and the layer also contains advisory reviews.
                case = [props["CaseID"], props["CaseStatus"], props["CaseType"]]
                cases = site.setdefault(key, [])
                if case not in cases:
                    cases.append(case)
            else:
                site[key] = props.get("NAME") or True
        if not count:
            raise ValueError("No intersections for " + key)
    return dict(levels=flood_levels(ids), revision=REV, layers=LAYERS, inputs=inputs(), count=len(sites),
                sites={k: v for k, v in sites.items() if v})


def encode(data):
    return json.dumps(data, separators=(",", ":"), sort_keys=True, allow_nan=False).encode()


def check(data):
    if data["revision"] != REV or data["layers"] != LAYERS or data["inputs"] != inputs():
        raise ValueError("Site checks and source versions differ")
    ids = parcel_index()
    if data["count"] != len(ids) or len(ids) != 12920:
        raise ValueError("Unexpected parcel count")
    if data["levels"] != flood_levels(ids):
        raise ValueError("Site flood levels differ from Every Lot")
    if sha256(encode(data["sites"])).hexdigest() != SITES_SHA256:
        raise ValueError("Parcel overlaps differ from the pinned City snapshot")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Directory of the seven pinned City GeoJSON files")
    parser.add_argument("--check", action="store_true",
                        help="Verify offline without writing. Add --cache to also recompute the GIS joins.")
    args = parser.parse_args()
    if args.check:
        raw = gzip.decompress(OUTPUT.read_bytes())
        check(json.loads(raw))
        if args.cache and encode(generate(args.cache)) != raw:
            raise ValueError("Cached GIS rebuild differs from the published site checks")
        return
    data = generate(args.cache)
    check(data)
    raw = encode(data)
    if not OUTPUT.exists() or gzip.decompress(OUTPUT.read_bytes()) != raw:
        OUTPUT.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(len(data["sites"]), "parcels with mapped checks")


if __name__ == "__main__":
    main()
