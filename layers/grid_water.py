"""Convert City GIS water and DPW Esri JSON snapshots to city grid features.

Each .json.gz holds only selected attributes and EPSG:2249 XY coordinates
rounded to 0.1 US survey foot. The companion .provenance.json supplies the
layer URL, access time, count, hash and the exact paged queries. No network
requests occur here. Elevations in the DPW tables are not burial depths.
"""
from collections import defaultdict
from datetime import datetime
import gzip
from hashlib import sha256
import json
from math import isfinite
from pathlib import Path
import re
from zoneinfo import ZoneInfo


# Water 28 contains several kinds of laterals. Only SUBTYPE 2 is a hydrant
# branch. Do not ingest service laterals, service connections or water meters.
LAYERS = {
    "water": ("water", "Water main"),
    "whydrants": ("water", "Hydrant branch"),
    "blowoff": ("water", "Water blowoff pipe"),
    "wabandon": ("retired", "Water main"),
    "wmh": ("manhole", "Water manhole"),
    "wvalve": ("valve", "Water valve"),
    "wcontrol": ("valve", "Water control valve"),
    "wfittings": ("fitting", "Water fitting"),
    "gravity": ("", "gravity main"),
    "mwra": ("", "gravity main"),
    "force": ("", "force main"),
    "drains": ("trench", "trench drain"),
    "manholes": ("manhole", "manhole"),
    "lampholes": ("manhole", "lamphole"),
    "catch": ("inlet", "catch basin"),
    "outfalls": ("outfall", "outfall"),
    "pumps": ("pump", "pumping structure"),
    "structures": ("vault", "underground structure"),
    "bmp": ("green", "stormwater practice"),
}
SYSTEMS = {"SEW": ("sewer", "Sanitary sewer"), "STORM": ("storm", "Storm"),
           "COMB": ("combined", "Combined sewer")}
STATUS = {"ACT": "Active", "IS": "In service", "PROP": "Proposed", "UC": "Under construction",
          "MITFL": "MIT fire loop", "ABN": "Abandoned", "OS": "Out of service", "REM": "Removed"}
SUBTYPES = {
    "manholes": {2: "dead-end manhole", 3: "inside drop manhole", 4: "summit manhole",
                 5: "wet well", 6: "dry well", 7: "outside drop manhole",
                 8: "common manhole", 9: "vortex manhole", 10: "sump manhole"},
    "lampholes": {1: "cleanout", 2: "flushing structure"},
    "pumps": {1: "pump station", 2: "lift station", 3: "drain vault"},
    "catch": {2: "oil/water separator", 3: "drop inlet", 4: "area drain", 5: "drywell",
              6: "leaching catch basin"},
    "outfalls": {1: "end wall", 3: "overflow", 4: "MWRA/private connection", 5: "weir outfall"},
}


def _read(directory, key):
    meta = json.loads((directory / (key + ".provenance.json")).read_text())
    blob = (directory / (key + ".json.gz")).read_bytes()
    if sha256(blob).hexdigest() != meta["sha256"]:
        raise ValueError(f"Changed utility snapshot {key}")
    data = json.loads(gzip.decompress(blob))
    rows = data["features"]
    if (data["source"] != meta["source"] or data["spatialReference"]["wkid"] != 2249
            or len(rows) != meta["count"] or len({r["attributes"]["OBJECTID"] for r in rows}) != len(rows)):
        raise ValueError(f"Check source, projection, count and OBJECTIDs for {key}")
    date = datetime.fromisoformat(meta["accessed"]).astimezone(ZoneInfo("America/New_York")).date()
    department = "Water Department" if "/Water/" in meta["source"] else "DPW"
    note = ("City of Cambridge GIS · public ArcGIS REST query, date accessed. "
            "XY rounded to 0.1 US survey foot. The service lists no separate license.")
    source = dict(label=f"Cambridge {department} · {meta['name']}", url=meta["source"],
                  date=date.isoformat(), count=len(rows), sha256=meta["sha256"], note=note)
    return source, rows


def _number(value):
    return isinstance(value, (int, float)) and isfinite(value) and value not in (-999, 999, -9999, 9999)


def _diameter(value):
    if isinstance(value, str):
        match = re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*(?:"|in)\s*', value, re.I)
        value = float(match[1]) if match else None
    return value if _number(value) and value > 0 else None


def _center(a, path, endpoint, holes, diameter):
    """Estimate a single endpoint, never an invert-only or nearest-neighbor join."""
    ids = (a.get("FACILITYID") or "").split("_")
    if len(ids) != 2 or not diameter or a.get("LIFECYCLESTATUS") != "IS":
        return None
    matches = holes.get(ids[endpoint], ())
    if len(matches) != 1:
        return None
    hole = matches[0]
    b, g = hole["attributes"], hole["geometry"]
    if b["WATERTYPE"] != a["WATERTYPE"] or [g["x"], g["y"]] != path[endpoint]:
        return None
    invert = a["UPSTREAMINVERT" if endpoint == 0 else "DOWNSTREAMINVERT"]
    surface, bottom = b["SURFACEELEVATION"], b["INVERTELEVATION"]
    if not all(_number(x) and x != 0 for x in (surface, bottom, invert)):
        return None
    # Municipal values include floating point roundoff and some gross outliers.
    # Reject inconsistent inverts, exposed crowns and implausibly deep samples.
    if abs(bottom - invert) > 0.050001:
        return None
    radius = diameter / 24
    depth = surface - invert - radius
    return round(depth, 2) if radius + 0.2 <= depth <= 50 else None


def _feature(key, row, holes, regional, practices):
    a, g = row["attributes"], row["geometry"]
    oid, status = a["OBJECTID"], a.get("LIFECYCLESTATUS")
    kind, title = LAYERS[key]
    code = a.get("WATERTYPE", a.get("WaterType"))
    subtype = a.get("SUBTYPEFIELD", a.get("SUBTYPE"))
    title = SUBTYPES.get(key, {}).get(subtype, title)
    if key == "wabandon" and subtype == 3:
        title = "Water blowoff pipe"
    if key == "pumps" and subtype == 3:
        kind = "vault"
    if key in ("structures", "bmp"):
        title = (a.get("Type") or title).replace("_", " ")
    if key == "bmp":
        title = "Stormwater · " + title
    elif code in SYSTEMS:
        system, prefix = SYSTEMS[code]
        kind = kind or system
        title = prefix + " " + title
    elif not kind:
        raise ValueError(f"Unknown main water type {key} {oid}")
    elif key == "catch":
        title = "Drainage " + title
    elif key == "structures" and not code:
        title = "Unclassified · " + title
    if key == "gravity" and oid in regional:
        title = "MWRA " + title
    life = STATUS.get(status, status or "Status unreported")
    if status in ("ABN", "REM", "OS"):
        kind = "retired"
        title = life + " · " + title
    elif status in ("PROP", "UC"):
        title = life + " · " + title

    paths = g.get("paths") or g.get("rings")
    if not paths:
        paths = [[[g["x"], g["y"]]]]
    diameter = _diameter(a.get("DIAMETER", a.get("Diameter")))
    material = a.get("MATERIAL", a.get("Material"))
    size = f"{diameter:g} in" if diameter else ""
    if material and material != "UNK":
        size = (size + " " + material).strip()
    label = " · ".join(str(x) for x in (title, a.get("FACILITYID"), size) if x)
    info = [life + "."]
    depths = [None, None]
    if key == "gravity":
        for name, field in (("Upstream", "UPSTREAMINVERT"), ("Downstream", "DOWNSTREAMINVERT")):
            if _number(a.get(field)):
                info.append(f"{name} invert {a[field]:.2f} ft.")
        if len(paths) == 1:
            depths = [_center(a, paths[0], i, holes, diameter) for i in (0, -1)]
        estimates = [f"{name} ~{n:.1f} ft" for name, n in zip(("start", "end"), depths) if n]
        if estimates:
            info.append("Estimated center depth at " + ", ".join(estimates)
                        + " from matching manhole surface, pipe invert and nominal radius.")
        if None in depths:
            info.append("Unmatched depths are schematic.")
    elif kind in ("vault", "green"):
        info.append("Mapped footprint. Vertical extent unknown.")
        if key == "structures" and _rings(g) in practices:
            info.append(f"Also stormwater BMP #{practices[_rings(g)]}.")
    else:
        depth = a.get("DEPTH")
        if _number(depth) and depth > 0:
            info.append(f"City depth field {depth:g}. Units and reference point unconfirmed.")
        for name, field in (("Surface", "SURFACEELEVATION"), ("Surface", "SURFACE_ELEVATION"),
                            ("Invert", "INVERTELEVATION")):
            if _number(a.get(field)) and a[field] != 0:
                info.append(f"{name} elevation {a[field]:.2f} ft.")
        info.append("Display depth is schematic.")
    return dict(source="wet_" + key, id=oid, kind=kind, paths=paths, label=label,
                info=" ".join(info), diameter=diameter, depth=depths)


def _rings(geometry):
    return tuple(tuple(map(tuple, ring)) for ring in geometry["rings"])


def build(directory: Path):
    """Return source metadata and wet utility records in absolute EPSG:2249 XY."""
    sources, data = {}, {}
    for key in LAYERS:
        sources["wet_" + key], data[key] = _read(directory, key)
    gravity = {r["attributes"]["OBJECTID"]: r["geometry"] for r in data["gravity"]}
    regional = {r["attributes"]["OBJECTID"] for r in data["mwra"]
                if gravity.get(r["attributes"]["OBJECTID"]) == r["geometry"]}
    if len(regional) != len(data["mwra"]):
        raise ValueError("MWRA overlay changed. Recheck its overlap with gravity mains.")
    holes = defaultdict(list)
    for row in data["manholes"]:
        a = row["attributes"]
        if a.get("FACILITYID") and a["LIFECYCLESTATUS"] == "IS":
            holes[a["FACILITYID"]].append(row)
    footprints = {_rings(r["geometry"]) for r in data["structures"]}
    practices = {_rings(r["geometry"]): r["attributes"]["OBJECTID"] for r in data["bmp"]
                 if _rings(r["geometry"]) in footprints}
    features = []
    for key, rows in data.items():
        if key == "mwra":
            continue
        for row in rows:
            # Retain separate features when only their XY coordinates coincide.
            if key == "bmp" and _rings(row["geometry"]) in practices:
                continue
            if key == "whydrants" and row["attributes"]["SUBTYPE"] != 2:
                raise ValueError("Unexpected non-hydrant lateral")
            if key == "pumps" and row["attributes"]["SUBTYPEFIELD"] == 4:
                continue  # Standalone generators are not hydraulic structures.
            features.append(_feature(key, row, holes, regional, practices))
    sources["wet_mwra"]["note"] += f" All {len(regional)} rows match gravity mains by OBJECTID and path. Counted once."
    sources["wet_bmp"]["note"] += f" {len(practices)} exact footprint matches retained only as structures."
    sources["wet_pumps"]["note"] += f" Excluded {sum(r['attributes']['SUBTYPEFIELD'] == 4 for r in data['pumps'])} generators."
    sources["wet_whydrants"]["note"] += " Hydrant branches only. No service laterals."
    sources["wet_gravity"]["note"] += (
        " Depth at a pipe end requires an in-service manhole with unique ID, same water type,"
        " matching rounded endpoint and invert difference at most 0.05 ft. Assumes common vertical datum."
        " Zero elevations, cover under 0.2 ft and center depths over 50 ft fail the check.")
    return sources, features
