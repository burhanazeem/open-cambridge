"""Refresh the City of Cambridge water and drainage inputs with Python 3.11+.

From the repository root, choose a NEW output directory, for example

    python3 -m layers.fetch_grid_water ../inputs-2027/city-wet

The standard library client issues read-only queries against the City's public
ArcGIS REST directory. It writes 19 pairs of <key>.json.gz and
<key>.provenance.json for layers.grid_water.build(Path(...)). It never replaces
existing snapshots. After review, use the new parent folder as the street grid
input root alongside the other required downloads.

The source is live. Counts and IDs are checked but the server does not provide
a single frozen revision across these requests. Recheck changed schemas, use
terms and timestamps before publishing. Dates are retrieval times. Geometry
precision is a storage choice, not a statement of survey accuracy.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import gzip
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
from tempfile import TemporaryDirectory
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = "https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/"
WATER = "FACILITYID LIFECYCLESTATUS DIAMETER MATERIAL DEPTH OBJECTID SUBTYPE"
PART = "OBJECTID FACILITYID LIFECYCLESTATUS SUBTYPE"
MANHOLE = "FACILITYID SUBTYPEFIELD WATERTYPE SURFACEELEVATION INVERTELEVATION LIFECYCLESTATUS OBJECTID"
INVERTS = "UPSTREAMINVERT DOWNSTREAMINVERT"
# Fixed layer and field lists. Never request all fields, service laterals,
# operating settings, customer records, addresses, editor names or free text.
LAYERS = {
    "water": ("Water", 12, "Water Main", WATER),
    "whydrants": ("Water", 28, "Laterals", PART + " DIAMETER MATERIAL"),
    "blowoff": ("Water", 15, "Blowoff", WATER),
    "wabandon": ("Water", 14, "Abandoned Water Main", WATER),
    "wmh": ("Water", 5, "Water Manholes", PART),
    "wvalve": ("Water", 26, "Valves", PART + " DIAMETER"),
    "wcontrol": ("Water", 25, "Control Valves", PART + " DIAMETER"),
    "wfittings": ("Water", 27, "Fittings", PART),
    "gravity": ("DPW", 22, "Gravity Mains", f"FACILITYID MATERIAL DIAMETER HEIGHT WIDTH {INVERTS} "
                "LIFECYCLESTATUS OBJECTID SUBTYPEFIELD WATERTYPE"),
    "mwra": ("DPW", 25, "MWRA Mains", f"OBJECTID SUBTYPEFIELD LIFECYCLESTATUS WATERTYPE {INVERTS} "
             "DIAMETER HEIGHT WIDTH MATERIAL FACILITYID"),
    "force": ("DPW", 20, "Force Mains", "FACILITYID MATERIAL DIAMETER OBJECTID SUBTYPEFIELD WATERTYPE"),
    "drains": ("DPW", 18, "Trench Drains", "OBJECTID FACILITYID WATERTYPE SURFACE_ELEVATION DEPTH INVERTELEVATION"),
    "manholes": ("DPW", 13, "Manholes", MANHOLE),
    "lampholes": ("DPW", 16, "Lampholes", "OBJECTID SUBTYPEFIELD FACILITYID LIFECYCLESTATUS WATERTYPE "
                  "SURFACEELEVATION DEPTH"),
    "catch": ("DPW", 17, "Catchbasins", MANHOLE.replace(" WATERTYPE", "")),
    "outfalls": ("DPW", 14, "Outfalls", "FACILITYID SUBTYPEFIELD WATERTYPE LIFECYCLESTATUS Diameter "
                 "INVERTELEVATION OBJECTID"),
    "pumps": ("DPW", 15, "Pumping Structures", "OBJECTID SUBTYPEFIELD FACILITYID LIFECYCLESTATUS "
              "WATERTYPE SURFACEELEVATION"),
    "structures": ("DPW", 28, "Underground Structures", "FACILITYID Type WaterType Material OBJECTID"),
    "bmp": ("DPW", 27, "Stormwater BMP", "Type Material OBJECTID"),
}
LINES = {"water", "whydrants", "blowoff", "wabandon", "gravity", "mwra", "force", "drains"}
POLYGONS = {"structures", "bmp"}


def request(url):
    """Return the decoded response and a checksum of the original JSON."""
    for attempt in range(3):
        try:
            with urlopen(url, timeout=50) as response:
                raw = response.read()
            break
        except (URLError, TimeoutError) as exc:
            if isinstance(exc, HTTPError) and exc.code not in (429, 500, 502, 503, 504):
                raise
            if attempt == 2:
                raise
            sleep(2 ** (attempt + 1))
    result = json.loads(raw)
    if "error" in result:
        raise ValueError(f"ArcGIS query failed for {url}: {result['error']}")
    return result, sha256(raw).hexdigest()


def geometry(g, shape):
    """Keep only finite XY coordinates, checking the requested precision."""
    def xy(pair):
        if len(pair) != 2 or not all(isfinite(v) and v == round(v, 1) for v in pair):
            raise ValueError(f"Unexpected coordinate {pair}")
        return pair

    if not g:
        raise ValueError("Missing shape")
    if shape == "esriGeometryPoint":
        x, y = xy([g["x"], g["y"]])
        return {"x": x, "y": y}
    name = "rings" if shape == "esriGeometryPolygon" else "paths"
    if not g.get(name) or any(not part for part in g[name]):
        raise ValueError(f"Missing {name}")
    return {name: [[xy(p) for p in part] for part in g[name]]}


def download(directory, key):
    project, layer, name, attributes = LAYERS[key]
    fields = attributes.split()
    base = f"{ROOT}{project}/MapServer/{layer}"
    meta, _ = request(base + "?f=json")
    shape = "esriGeometry" + ("Polyline" if key in LINES else "Polygon" if key in POLYGONS else "Point")
    if (meta["name"].strip() != name or meta["geometryType"] != shape
            or set(fields) - {f["name"] for f in meta["fields"]}
            or not meta["advancedQueryCapabilities"]["supportsPagination"]):
        raise ValueError(f"Review changed layer metadata for {base}")
    where = "1=1"
    if key == "whydrants":
        if (2, "HydrantLateral") not in {(s["code"], s["name"]) for s in meta["subtypes"]}:
            raise ValueError("Review changed hydrant lateral classification")
        where = "SUBTYPE=2"
    count_url = base + "/query?" + urlencode(dict(where=where, returnCountOnly="true", f="json"))
    count = request(count_url)[0]["count"]
    if count <= 0:
        raise ValueError(f"Empty layer {key}")
    rows, pages = [], []
    last_id = -1
    while len(rows) < count:
        opts = dict(where=where, outFields=",".join(fields), returnGeometry="true", outSR=2249,
                    geometryPrecision=1, returnZ="false", returnM="false", orderByFields="OBJECTID ASC",
                    resultOffset=len(rows), resultRecordCount=min(2000, meta["maxRecordCount"]), f="json")
        url = base + "/query?" + urlencode(opts)
        page, digest = request(url)
        sr = page["spatialReference"]
        if sr.get("latestWkid", sr["wkid"]) != 2249 or not page.get("features"):
            raise ValueError(f"Wrong projection or incomplete page for {key}")
        pages.append(dict(url=url, n=len(page["features"]), sha256=digest))
        for row in page["features"]:
            a = {field: row["attributes"][field] for field in fields}
            if a["OBJECTID"] <= last_id:
                raise ValueError(f"Duplicate or out-of-order OBJECTID in {key}")
            if key == "whydrants" and a["SUBTYPE"] != 2:
                raise ValueError("Unexpected non-hydrant branch")
            last_id = a["OBJECTID"]
            rows.append(dict(attributes=a, geometry=geometry(row["geometry"], shape)))
    if len(rows) != count or request(count_url)[0]["count"] != count:
        raise ValueError(f"Count changed during download of {key}")
    data = dict(source=base, geometryType=shape, spatialReference={"wkid": 2249}, features=rows)
    raw = json.dumps(data, separators=(",", ":"), allow_nan=False).encode()
    blob = gzip.compress(raw, compresslevel=6, mtime=0)
    counts = {f: dict(Counter(row["attributes"][f] for row in rows)) for f in fields
              if f.upper() in ("SUBTYPE", "SUBTYPEFIELD", "WATERTYPE", "LIFECYCLESTATUS")}
    info = dict(key=key, source=base, name=name, accessed=datetime.now(timezone.utc).isoformat(),
                count=count, fields=fields, missingGeometry=0, counts=counts,
                sha256=sha256(blob).hexdigest(), queries=pages)
    (directory / f"{key}.json.gz").write_bytes(blob)
    (directory / f"{key}.provenance.json").write_text(json.dumps(info, indent=2) + "\n")
    return count


def refresh(directory):
    """Stage all files in a new folder. An interrupted run exposes no partial dataset."""
    directory = Path(directory).expanduser()
    if directory.exists() or directory.is_symlink():
        raise FileExistsError(f"Choose a new snapshot directory. {directory} already exists.")
    directory.parent.mkdir(parents=True, exist_ok=True)
    total = 0
    with TemporaryDirectory(dir=directory.parent, prefix=".wet-") as tmp:
        staged = Path(tmp) / "city-wet"
        staged.mkdir()
        for key in LAYERS:
            n = download(staged, key)
            print(f"{key}  {n:,}", flush=True)
            total += n
        if directory.exists() or directory.is_symlink():
            raise FileExistsError(directory)
        staged.rename(directory)
    print(f"Saved {total:,} source rows in {directory}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Download selected Cambridge water and DPW GIS layers.")
    parser.add_argument("directory", type=Path, help="new snapshot folder, typically INPUT_ROOT/city-wet")
    args = parser.parse_args()
    try:
        refresh(args.directory)
    except (ValueError, KeyError, OSError) as error:
        parser.exit(1, f"Could not refresh wet utility data. {error}\n")
