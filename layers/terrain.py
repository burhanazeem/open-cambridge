"""Ground elevation for Cambridge from the USGS 3D Elevation Program (3DEP).

The USGS image service returns bare earth from the 2021 lidar project named below,
resampled to a 10 ft raster on the City's EPSG:2249 grid. This script averages that
raster onto a coarse grid, fills open construction pits, converts metres to US survey
feet and writes data/terrain.json. The viewer needs only that file.

    python3 layers/terrain.py --fetch /path/to/dem.bsq --write   # download, then build
    python3 layers/terrain.py /path/to/dem.bsq --write           # rebuild from a saved raster
    python3 layers/terrain.py --check                            # offline check of the shipped file

Building needs numpy (requirements.txt). The check and the tests use only the standard library.
"""
import argparse
from datetime import date
from hashlib import sha256
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data/terrain.json"
ORIGIN = (761000, 2963000)
SERVICE = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer"
PROJECT = "MA_CentralEastern_2021_B21"
FEET = 3937 / 1200  # US survey feet in a metre

# The raster: pixel centres every 10 ft, local east and north feet, first row in the north.
RASTER = {"west": -13800, "north": 10200, "step": 10, "cols": 2731, "rows": 2041}
# The grid: every street in the walk plus the ground seen past the last one.
GRID = {"west": -13500, "north": 9750, "step": 125, "cols": 207, "rows": 157}
AVERAGE_FT = 90      # half width of the tent-shaped average around each grid point
PIT_FT = -0.5        # land below this is under the level of the Charles River
PIT_REACH = 2        # grid steps around such a point that may belong to the same pit


def request_url():
    """One exportImage request for the whole raster, pinned to a single lidar project."""
    r, half = RASTER, RASTER["step"] / 2
    west, north = ORIGIN[0] + r["west"], ORIGIN[1] + r["north"]
    east, south = west + (r["cols"] - 1) * r["step"], north - (r["rows"] - 1) * r["step"]
    rule = {"mosaicMethod": "esriMosaicNorthwest", "where": f"Name = '{PROJECT}'"}
    return SERVICE + "/exportImage?" + urlencode({
        "bbox": f"{west - half},{south - half},{east + half},{north + half}",
        "bboxSR": 2249, "imageSR": 2249, "size": f"{r['cols']},{r['rows']}",
        "format": "bsq", "pixelType": "F32", "interpolation": "RSP_BilinearInterpolation",
        "mosaicRule": json.dumps(rule), "f": "image"})


def fetch(path):
    with urlopen(request_url(), timeout=300) as response:
        path.write_bytes(response.read())


def read_raster(raw):
    """Elevations in feet. The service appends one validity bit per pixel to the float raster."""
    import numpy as np
    shape = RASTER["rows"], RASTER["cols"]
    count = shape[0] * shape[1]
    if len(raw) != 4 * count + math.ceil(count / 8):
        raise ValueError("Unexpected raster size. The service may have returned an error page.")
    if not np.unpackbits(np.frombuffer(raw[4 * count:], np.uint8))[:count].all():
        raise ValueError("The raster has missing pixels")
    return np.frombuffer(raw[:4 * count], "<f4").reshape(shape).astype(float) * FEET


def average(raster):
    """Tent-weighted mean around each grid point, so one car park wall cannot set a corner."""
    import numpy as np
    g, r = GRID, RASTER
    offsets = np.arange(-AVERAGE_FT + r["step"] / 2, AVERAGE_FT, r["step"])
    weights = 1 - abs(offsets) / AVERAGE_FT
    weights /= weights.sum()

    def along(values, first, count):
        """Interpolate the averaged lines of one axis, first axis in and out."""
        out = 0
        for offset, weight in zip(offsets, weights):
            at = (first + np.arange(count) * g["step"] + offset) / r["step"]
            low = np.floor(at).astype(int)
            part = (at - low).reshape(-1, *[1] * (values.ndim - 1))
            out = out + weight * (values[low] * (1 - part) + values[low + 1] * part)
        return out

    rows = along(raster, r["north"] - g["north"], g["rows"])
    return along(rows.T, g["west"] - r["west"], g["cols"]).T


def fill_pits(grid):
    """Bridge excavations that were open on the flight dates. No Cambridge street is below the
    river, so a point under PIT_FT marks a pit. Raise it and its rim to a grey closing."""
    import numpy as np
    k = PIT_REACH

    def spread(values, how):
        padded = np.pad(values, k, mode="edge")
        return how([padded[i:i + values.shape[0], j:j + values.shape[1]]
                    for i in range(2 * k + 1) for j in range(2 * k + 1)], axis=0)

    closed = spread(spread(grid, np.max), np.min)
    pit = spread(grid < PIT_FT, np.max) & (closed > grid + 1)
    return np.where(pit, closed, grid), int(pit.sum())


def build(raw, checked):
    grid, filled = fill_pits(average(read_raster(raw)))
    tenths = [[int(v) for v in row] for row in (grid * 10).round()]
    flat = [v for row in tenths for v in row]
    return {
        "schema_version": 1,
        "layer": "terrain",
        "checked": checked,
        "meaning": ("Bare ground elevation at each grid point, averaged over the ground around it. Buildings, "
                    "trees and most bridge decks are absent. Use it to shape the walk, not for drainage, "
                    "flood or survey work."),
        "source": {
            "publisher": "U.S. Geological Survey, 3D Elevation Program",
            "service": SERVICE,
            "request": request_url(),
            "project": PROJECT,
            "resolution": "1 metre bare earth DEM, requested at 10 ft",
            "acquired": ["2021-03-20", "2021-04-24"],
            "license": "Public domain",
            "sha256": sha256(raw).hexdigest(),
        },
        "crs": "EPSG:2249",
        "vertical_datum": "NAVD88",
        "vertical_unit": "US survey foot",
        "grid": {
            "origin_east_north": list(ORIGIN), "west": GRID["west"], "north": GRID["north"],
            "step": GRID["step"], "cols": GRID["cols"], "rows": GRID["rows"],
            "order": "rows run south from the north edge, values run east from the west edge",
        },
        "processing": {"average_half_width_ft": AVERAGE_FT, "pit_below_ft": PIT_FT, "pit_points_filled": filled},
        "min_ft": min(flat) / 10,
        "max_ft": max(flat) / 10,
        "value_unit": "tenths of a foot",
        "values": tenths,
    }


def validate(data):
    if data.get("schema_version") != 1 or data.get("layer") != "terrain":
        raise ValueError("Unsupported terrain file")
    if (data["crs"], data["vertical_datum"], data["vertical_unit"]) != ("EPSG:2249", "NAVD88", "US survey foot"):
        raise ValueError("Terrain needs EPSG:2249 and NAVD88 US survey feet")
    date.fromisoformat(data["checked"])
    g = data["grid"]
    if g["origin_east_north"] != list(ORIGIN) or not g["step"] > 0:
        raise ValueError("Terrain grid does not match the City grid")
    rows = data["values"]
    if len(rows) != g["rows"] or any(len(row) != g["cols"] for row in rows):
        raise ValueError("Terrain grid size does not match its values")
    flat = [v for row in rows for v in row]
    if not all(type(v) is int for v in flat):
        raise ValueError("Terrain values must be whole tenths of a foot")
    if (min(flat) / 10, max(flat) / 10) != (data["min_ft"], data["max_ft"]):
        raise ValueError("Terrain range does not match its values")


def elevation(data, east, north):
    """Bilinear elevation in NAVD88 feet at local east and north feet. Clamped at the edges."""
    g, rows = data["grid"], data["values"]
    u = min(max((east - g["west"]) / g["step"], 0), g["cols"] - 1)
    v = min(max((g["north"] - north) / g["step"], 0), g["rows"] - 1)
    i, j = min(int(u), g["cols"] - 2), min(int(v), g["rows"] - 2)
    u, v = u - i, v - j
    a, b = rows[j][i:i + 2]
    c, d = rows[j + 1][i:i + 2]
    return ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 10


def encode(data):
    """Metadata on readable lines, then one line for each row of the grid."""
    head = json.dumps({k: v for k, v in data.items() if k != "values"}, indent=1)
    rows = ",\n".join(json.dumps(row, separators=(",", ":")) for row in data["values"])
    return head[:-2] + ',\n "values": [\n' + rows + "\n]}\n"


def summary(data):
    g = data["grid"]
    return (f"{g['cols']} x {g['rows']} points every {g['step']} ft, {data['min_ft']} to {data['max_ft']} ft NAVD88, "
            f"{data['processing']['pit_points_filled']} pit points filled")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("raster", type=Path, nargs="?", help="Saved raster from the USGS service")
    parser.add_argument("--fetch", action="store_true", help="Download the raster to that path first")
    parser.add_argument("--write", action="store_true", help="Write data/terrain.json")
    parser.add_argument("--date", default=date.today().isoformat(), help="Date the source was checked")
    parser.add_argument("--check", action="store_true", help="Validate data/terrain.json offline")
    args = parser.parse_args()
    if args.check:
        data = json.loads(OUTPUT.read_text(encoding="utf-8"))
        validate(data)
    else:
        if not args.raster:
            parser.error("Give the path of the raster, or --check")
        if args.fetch:
            fetch(args.raster)
        data = build(args.raster.read_bytes(), args.date)
        validate(data)
        if args.write:
            OUTPUT.write_text(encode(data), encoding="utf-8", newline="\n")
    print(summary(data))


if __name__ == "__main__":
    main()
