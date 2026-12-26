"""Prepare the local shadow viewer's citywide, unstyled geometry snapshot."""
import argparse
import base64
import csv
import gzip
import hashlib
import json
import math
from collections import Counter
from pathlib import Path
import sys
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import streets
import shapefile
import shapely as geom

BUILDINGS = "BASEMAP_Buildings"
PARCELS = "ASSESSING_ParcelsFY2027"
SPACES = "RECREATION_OpenSpace"
ADDRESSES = ROOT / "data/cambridge-parcels-fy2027.csv"
OUTPUT = HERE / "city.js"


def sources():
    with (ROOT / "data/source-dates.csv").open() as f:
        layers = {r["layer"]: dict(date=r["date"], sha256=r["selected_members_sha256"])
                  for r in csv.DictReader(f) if r["layer"] in (
                      BUILDINGS, "TRANS_Centerlines", "HYDRO_WaterBodies", "BASEMAP_Roads")}
    # The repository keeps the geometry intact but omits unused road attributes.
    layers["BASEMAP_Roads"]["sha256"] = streets.SLIM["BASEMAP_Roads"]
    parcels = next(r for r in json.loads((ROOT / "data/sources.json").read_text())["layers"]
                   if r["layer"] == PARCELS)
    layers[PARCELS] = dict(date=parcels["city_last_modified"],
                           sha256=parcels["sha256_selected_members"])
    layers[SPACES] = dict(date="2026-06-16",
                          sha256="6804b82f31200340acc2fa905f4ae19912bd514c36fdf62d733509c78c58582c")
    paths = {}
    for layer, info in layers.items():
        paths[layer] = (HERE if layer == SPACES else ROOT / "sources") / (layer + ".shp.zip")
        with zipfile.ZipFile(paths[layer]) as archive:
            data = [archive.read(layer + ext) for ext in (".cpg", ".dbf", ".prj", ".shp", ".shx")]
        if (hashlib.sha256(b"".join(data)).hexdigest() != info["sha256"] or
                b"NAD_1983_StatePlane_Massachusetts_Mainland_FIPS_2001_Feet" not in data[2] or
                b'UNIT["Foot_US",0.3048006096' not in data[2]):
            raise ValueError(f"Review snapshot and coordinate system for {layer}")
    return paths, layers


def records(path, fields, skip=None):
    with shapefile.Reader(str(path)) as reader:
        for record in reader.iterRecords(fields=fields):
            row = record.oid + 1
            try:
                s = reader.shape(record.oid)
            except shapefile.ShapefileException as exc:
                if row != skip or "non-empty" not in str(exc):
                    raise
                continue
            if row == skip and not s.points:
                continue
            yield row, record, s


def polygons(s):
    """Retain all components and interior rings, increasing precision as needed."""
    source = geom.force_2d(geom.geometry.shape(s.__geo_interface__))
    if not source.is_valid or source.is_empty:
        raise ValueError("Invalid input polygon")
    for precision in (2, 3, 5, 8, None):
        result = []
        check = []
        for part in streets.polys(source):
            rings = []
            for ring in [part.exterior, *part.interiors]:
                points = [(round(x, precision), round(y, precision)) if precision else (x, y)
                          for x, y in ring.coords[:-1]]
                points = [pt for j, pt in enumerate(points) if pt != points[j - 1]]
                if len(points) < 3:
                    break
                rings.append(points)
            if len(rings) != 1 + len(part.interiors):
                break
            check.append(geom.Polygon(rings[0], rings[1:]))
            result.append([[v for pt in points for v in pt] for points in rings])
        else:
            if check and geom.MultiPolygon(check).is_valid:
                if any(geom.hausdorff_distance(before, after) > .007072
                       for before, after in zip(streets.polys(source), check, strict=True)):
                    raise ValueError("Rounding moved a polygon more than the permitted diagonal")
                return result
    raise ValueError("Could not preserve polygon topology")


def context(path):
    """Use the repository's tiled display geometry for streets and water only."""
    result, stats = [], Counter()
    for rec, s in streets.read(path, ["TYPE"], stats):
        if rec.TYPE == "RD-TRAF-ISLAND":
            continue
        streets.add_surface(geom.geometry.shape(s.__geo_interface__), .5, result, stats)
    for polygon in result:
        for ring in polygon:
            for i, value in enumerate(ring):
                ring[i] = streets.ORIGIN[i % 2] + value / 10
    return [[p] for p in result]


def build():
    paths, layers = sources()
    buildings, parcels, parks, lines = [], [], [], []
    for row, rec, s in records(paths[BUILDINGS], ["BldgID", "TOP_GL"], skip=18210):
        h = rec.TOP_GL
        buildings.append(dict(row=row, id=rec.BldgID,
                              h=h if h and math.isfinite(h) and h > 0 else None,
                              polys=polygons(s)))
    with ADDRESSES.open(encoding="utf-8") as f:
        addresses = {r["parcel_globalid"]: r for r in csv.DictReader(f)}
    for _, rec, s in records(paths[PARCELS], ["GlobalID", "LOC_ID"]):
        info = addresses.pop(rec.GlobalID)
        if info["loc_id"] != rec.LOC_ID:
            raise ValueError(f"Parcel mismatch {rec.GlobalID}")
        parcels.append(dict(id=rec.LOC_ID, gid=rec.GlobalID, addr=info["cdd_address"], polys=polygons(s)))
    for _, rec, s in records(paths[SPACES], ["NAME", "FCODE", "JOIN_ID"]):
        parks.append(dict(name=rec.NAME or f"Open space #{rec.JOIN_ID}",
                          code=rec.FCODE, join=rec.JOIN_ID, polys=polygons(s)))
    for _, rec, s in records(paths["TRANS_Centerlines"], ["Street"], skip=2643):
        if rec.Street:
            for segment in streets.lines(s):
                lines.append(dict(name=rec.Street, line=[round(v, 2) for pt in segment for v in pt[:2]]))
    if (addresses or len(buildings) != 18235 or len(parcels) != 12920 or len(parks) != 276 or
            len({p["join"] for p in parks}) != 276 or
            sum(b["h"] is None for b in buildings) != 250):
        raise ValueError("Review changes to coverage")
    data = dict(buildings=buildings, parcels=parcels, parks=parks, streets=lines,
                roads=context(paths["BASEMAP_Roads"]), water=context(paths["HYDRO_WaterBodies"]))
    counts = {key: len(value) for key, value in data.items()}
    print(counts)
    data["meta"] = dict(crs="EPSG:2249", layers=layers, counts=counts,
                        addressSha256=hashlib.sha256(ADDRESSES.read_bytes()).hexdigest())
    return streets.compact(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the decompressed snapshot")
    args = parser.parse_args()
    expected = build()
    prefix, suffix = b"window.SHADOW_PACK='", b"';\n"
    if args.check:
        content = OUTPUT.read_bytes()
        if (not content.startswith(prefix) or not content.endswith(suffix) or
                gzip.decompress(base64.b64decode(content[len(prefix):-len(suffix)], validate=True)) != expected):
            raise SystemExit("Rebuild shadow/city.js")
    else:
        payload = base64.b64encode(gzip.compress(expected, compresslevel=9, mtime=0))
        OUTPUT.write_bytes(prefix + payload + suffix)
    print(len(expected), "bytes JSON", OUTPUT.stat().st_size, "bytes packed")
