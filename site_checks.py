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


def inputs():
    return {name: sha256((ROOT / name).read_bytes()).hexdigest() for name in (
        "sources/ASSESSING_ParcelsFY2027.shp.zip", "data/cambridge-parcels-fy2027.csv", "lots/flood.csv")}


def flood_levels():
    # Every Lot already verified addresses and map-lot identifiers against
    # the City table. Never fall back to a nearby parcel or treat N/A as 0.
    with (ROOT / "data/cambridge-parcels-fy2027.csv").open() as f:
        ids = {r["parcel_globalid"]: (r["loc_id"], r["ml"]) for r in csv.DictReader(f)}
    levels = {}
    with (ROOT / "lots/flood.csv").open() as f:
        for r in csv.DictReader(f):
            loc, ml = ids[r["parcel_globalid"]]
            if ml != r["ml"] or loc in levels:
                raise ValueError("Check flood identity for " + loc)
            levels[loc] = [float(r[k]) if r[k] else None for k in ("ltfe10_ft", "ltfe1_ft")] + [int(r["pdf_page"])]
    return levels


def generate(cache):
    import build
    import shapely as shp
    from pyproj import Transformer
    from shapely.geometry import shape

    project = Transformer.from_crs(4326, 2249, always_xy=True)
    records, lots = build.read(build.P, ["LOC_ID"])[0:2]
    tree = shp.STRtree(lots)
    with (ROOT / "data/cambridge-parcels-fy2027.csv").open() as f:
        sites = {r["loc_id"]: {} for r in csv.DictReader(f)}
    for key, path in LAYERS.items():
        filename = path + ".geojson"
        raw = (cache / Path(filename).name).read_bytes() if cache else urlopen(CITY + filename, timeout=90).read()
        features = json.loads(raw)["features"]
        if key == "flood500":
            # The City 500-year file also contains AE polygons from the 100-year file.
            features = [f for f in features if f["properties"].get("zone_subty") == "0.2 PCT ANNUAL CHANCE FLOOD HAZARD"]
        if not features:
            raise ValueError(filename)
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
                site.setdefault(key, []).append([props["CaseID"], props["CaseStatus"]])
            else:
                site[key] = props.get("NAME") or True
        if not count:
            raise ValueError("No intersections for " + key)
    return dict(levels=flood_levels(), revision=REV, layers=LAYERS, inputs=inputs(), count=len(sites),
                sites={k: v for k, v in sites.items() if v})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Directory of the seven pinned City GeoJSON files")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        data = json.loads(gzip.decompress(OUTPUT.read_bytes()))
        assert data["revision"] == REV and data["layers"] == LAYERS and data["inputs"] == inputs()
        assert data["count"] == 12920 and 0 < len(data["sites"]) <= data["count"]
        assert data["levels"] == flood_levels()
        return
    data = generate(args.cache)
    raw = json.dumps(data, separators=(",", ":"), sort_keys=True).encode()
    if not OUTPUT.exists() or gzip.decompress(OUTPUT.read_bytes()) != raw:
        OUTPUT.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))
    print(len(data["sites"]), "parcels with mapped checks")


if __name__ == "__main__":
    main()
