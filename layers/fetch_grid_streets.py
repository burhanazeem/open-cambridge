"""Retrieve the street grid's pinned City GIS inputs with Python 3.11+.

From the repository root

    python3 -m layers.fetch_grid_streets ../inputs
    python3 -m layers.fetch_grid_streets ../inputs --reuse ../prior-inputs --offline

The directory is the same input root as layers.street_grid --work. Expect
about 179 MB in data/, plus city.nosync/ and city-projects/. Existing matching
files are reused. --reuse checks another input root before downloading missing
files. --offline prevents network requests. No file is overwritten. If the City
changes a file, supply the matching snapshot or review and update the pins.

ZIPs and sign GeoJSON are checked byte for byte. GeoIndex uses a content hash
because gzip headers include timestamps. New gzip files use a fixed timestamp.
The project segments and plan catalogue are versioned in layers/grid-references.
Run layers.fetch_grid_water separately with a fresh INPUT_ROOT/city-wet.
"""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
GUIDE = ROOT / "examples/river-pleasant/sources.json"
SAFETY = ROOT / "layers/grid-references/safety.json"
BOUNDARY = "https://gis.cambridgema.gov/download/shp/BOUNDARY_CityBoundary.shp.zip"
BOUNDARY_SHA = "a3dcba892e3c6d467eb8099de321ebb4924373992249e02cab1d23fe86033921"
SIGN_SHA = "fc9e079fbdeab63b9a149d4b36ca4b904909e9edefd52aa05f1e20067656757a"
GEOINDEX = "https://gisserver.cambridgema.gov/arcgis/rest/services/AxisGIS/DPW/MapServer/31"
INDEX_SHA = "9f6b83d44c08657b5b1acbeb245e20c18f1b54c482ee44a3c20337a0fb0a51d4"
INDEX_FILE = Path("city.nosync/geoindex.json.gz")
INDEX_FIELDS = (
    "Street CAD CADExt Phase PhaseExt WPA WPAExt CRA CRAExt MiscPlan MiscPlanExt MiscPlan2 "
    "MiscPlan2Ext SewerProfile SewerDetail StreetProfile Water Comcast Data Electric "
    "HistoricUtility1 HistoricUtility1Ext HistoricUtility2 HistoricUtility2Ext HistoricGas "
    "HistoricHydro LAN Verizon OBJECTID"
).split()
for prefix, count in (("Sewer", 4), ("Street", 6)):
    for i in range(1, count + 1):
        INDEX_FIELDS.extend((f"{prefix}Volume{i:02}", f"{prefix}Vol{i:02}Ext"))


def inputs():
    """Yield relative path, expected digest and source for the checked release."""
    layers = json.loads(GUIDE.read_text())["layers"]
    if len(layers) != 40 or len({item["layer"] for item in layers}) != 40:
        raise ValueError("Review the 40-layer source manifest")
    for item in layers:
        yield Path("data", item["layer"] + ".zip"), item["zip_sha256"], item["shapefile_zip_url"]
    yield Path("city.nosync/BOUNDARY_CityBoundary.zip"), BOUNDARY_SHA, BOUNDARY
    yield INDEX_FILE, INDEX_SHA, GEOINDEX
    meta = json.loads(SAFETY.read_text())
    options = dict(where="1=1", outFields=",".join(meta["fields"]), outSR=4326,
                   returnGeometry="true", orderByFields="OBJECTID", f="geojson")
    yield (Path("city-projects/20_mph_Safety_Zones_WFL1-3.geojson"), SIGN_SHA,
           meta["service"] + "/query?" + urlencode(options))


def check(file, expected):
    if file.name == INDEX_FILE.name:
        with gzip.open(file, "rt", encoding="utf-8") as stream:
            rows = json.load(stream)
        canonical = json.dumps(rows, sort_keys=True, separators=(",", ":"), allow_nan=False)
        actual = hashlib.sha256(canonical.encode()).hexdigest()
    else:
        with file.open("rb") as stream:
            actual = hashlib.file_digest(stream, "sha256").hexdigest()
    if actual != expected:
        raise ValueError(f"{file.name} SHA-256 mismatch. Expected {expected}, got {actual}.")


def geoindex(file):
    """Street drawing references only, in EPSG:2249 with 0.1 US survey foot XY."""
    records = []
    last_id = -1
    while True:
        options = dict(where="1=1", f="json", outFields=",".join(INDEX_FIELDS),
                       geometryPrecision=1, outSR=2249, orderByFields="OBJECTID",
                       resultOffset=len(records), resultRecordCount=1000)
        with urlopen(GEOINDEX + "/query?" + urlencode(options), timeout=45) as response:
            page = json.load(response)
        if "error" in page:
            raise ValueError(f"GeoIndex query failed. {page['error']}")
        sr = page["spatialReference"]
        if sr.get("latestWkid", sr.get("wkid")) != 2249 or not page["features"]:
            raise ValueError("Missing GeoIndex page or unexpected projection")
        for row in page["features"]:
            oid = row["attributes"]["OBJECTID"]
            if oid <= last_id:
                raise ValueError("Repeated or out-of-order GeoIndex OBJECTID")
            last_id = oid
            records.append(row)
        if not page.get("exceededTransferLimit"):
            break
    file.write_bytes(gzip.compress(json.dumps(records, allow_nan=False).encode(), mtime=0))


def fetch(directory, reuse=None, offline=False):
    """Resume after a failed request by re-running the same command."""
    for relative, expected, url in inputs():
        dest = directory / relative
        if dest.exists() or dest.is_symlink():
            check(dest, expected)
            print("Verified", dest)
            continue
        source = reuse / relative if reuse else None
        local = source is not None and source.is_file()
        if not local and offline:
            raise FileNotFoundError(f"Missing offline input {relative}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(prefix=".street-", dir=dest.parent) as temp:
            staged = Path(temp) / relative.name
            if local:
                shutil.copyfile(source, staged)
            elif relative == INDEX_FILE:
                geoindex(staged)
            else:
                with urlopen(url, timeout=120) as response, staged.open("xb") as stream:
                    shutil.copyfileobj(response, stream, length=1024 * 1024)
            check(staged, expected)
            # Stage on the same volume. link() fails if another writer has
            # already published this path, unlike an unconditional rename.
            os.link(staged, dest)
        print("Copied" if local else "Fetched", dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Verify or fetch pinned Cambridge street grid inputs.")
    parser.add_argument("directory", type=Path, help="input root used by layers.street_grid --work")
    parser.add_argument("--reuse", type=Path, help="another root containing locally cached input files")
    parser.add_argument("--offline", action="store_true", help="require local files and disable downloads")
    args = parser.parse_args()
    try:
        fetch(args.directory, args.reuse, args.offline)
    except (ValueError, KeyError, OSError, EOFError) as error:
        parser.exit(1, f"Street input check failed. {error}\n")
