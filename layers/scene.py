"""Export metre-scale GLB tiles and queryable geometry. Run python -m layers.scene --help."""
import argparse
from collections import defaultdict
import csv
import gzip
from hashlib import sha256
import json
from math import floor
from pathlib import Path

import shapely as geo
from shapely.affinity import translate
from layers.glb import Scene, packed

ROOT = Path(__file__).resolve().parents[1]
FOOT = 1200 / 3937
STEP = 256
DEFAULT_LOT = "F_766939_2960510"
BASE = ["walk/sites.dat", "walk/streets.json.gz", "data/cambridge-parcels-fy2027.csv",
        "data/building-parcel-overlaps.csv", "data/building-dates.csv", "data/source-dates.csv"]
# Offsets are paint order for a level display. All elevations here are illustrative.
SURFACES = {
    "water": ("HYDRO_WaterBodies", "609da6", .01),
    "roads": ("BASEMAP_Roads", "687583", .02),
    "parking": ("BASEMAP_ParkingLots", "96a1a4", .03),
    "drives": ("BASEMAP_Driveways", "b3b8b7", .04),
    "footpaths": ("BASEMAP_PublicFootpaths", "e2dcca", .05),
    "walks": ("BASEMAP_Sidewalks", "d5d3c9", .06),
    "islands": ("BASEMAP_Roads", "acbf99", .07),
    "markings": ("TRAFFIC_PavementMarkings", "fff9e8", .08),
}


def cell(x, z):
    return floor(x / STEP + .5), floor(z / STEP + .5)


def records(name):
    with (ROOT/name).open(encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


def digest(name):
    return sha256((ROOT/name).read_bytes()).hexdigest()


def ring(values):
    return [(x*FOOT/10, -n*FOOT/10) for x, n in zip(values[::2], values[1::2])]


def polygon(rings):
    p = geo.Polygon(ring(rings[0]), [ring(r) for r in rings[1:]])
    return p if p.is_valid else geo.make_valid(p)


def pieces(shape):
    if shape.is_empty:
        return
    if shape.geom_type == "Polygon":
        yield shape
    elif hasattr(shape, "geoms"):
        for part in shape.geoms:
            yield from pieces(part)


def polygons(parts):
    return [p for part in parts for p in pieces(polygon(part))]


def outlines(parts):
    return [[[[round(x, 5), round(z, 5)] for x, z in list(r.coords)[:-1]]
             for r in [p.exterior, *p.interiors]] for p in parts]


def triangles(p, y):
    # Constrained triangulation retains courtyard holes and concave boundary edges.
    for tri in geo.constrained_delaunay_triangles(p).geoms:
        a, b, c, _ = tri.exterior.coords
        if tri.exterior.is_ccw:  # x,z clockwise faces up in this frame
            b, c = c, b
        yield [(x, y, z) for x, z in (a, b, c)]


def solid(parts, height):
    for p in parts:
        for face in triangles(p, height):
            yield face
            yield [(x, 0, z) for x, _, z in reversed(face)]
        p = geo.orient_polygons(p)
        for loop in [p.exterior, *p.interiors]:
            points = list(loop.coords)
            for (x, z), (u, v) in zip(points, points[1:]):
                a, b, c, d = (x, 0, z), (x, height, z), (u, height, v), (u, 0, v)
                yield [a, b, c]
                yield [a, c, d]


class Region:
    """Assign each building to one tile. Clip the parcel and surface layers at edges."""
    def __init__(self):
        with gzip.open(ROOT/BASE[0]) as f:
            sites = json.load(f)
        with gzip.open(ROOT/BASE[1]) as f:
            streets = json.load(f)
        ids = {p["loc_id"]: p["parcel_globalid"] for p in records(BASE[2])}
        self.centers = {p[2]: cell(p[3]*FOOT, -p[4]*FOOT) for p in sites["P"]}
        if len(ids) != len(sites["P"]) or ids.keys() != self.centers.keys():
            raise ValueError("Parcel keys no longer align with the site file")
        self.lots = []
        parcel_shapes = []
        for p in sites["P"]:
            for part in polygons(p[8]):
                parcel_shapes.append(part)
                self.lots.append((ids[p[2]], p[2], p[1]))
        self.parcels = geo.STRtree(parcel_shapes)
        self.surfaces = {key: geo.STRtree(polygons(sites[key] if key == "water" else streets[key]))
                         for key in SURFACES}
        self.points = defaultdict(lambda: defaultdict(list))
        for key in ("trees", "lights"):
            for e, n, *_ in streets[key]:
                x, z = e*FOOT/10, -n*FOOT/10
                i, j = cell(x, z)
                self.points[i, j][key].append([round(x-i*STEP, 5), round(z-j*STEP, 5)])
        self.links = defaultdict(list)
        for r in records(BASE[3]):
            self.links[int(r["source_row"])].append([r["parcel_globalid"], float(r["footprint_share_pct"])])
        self.dates = {int(r["building_row"]): r for r in records(BASE[4])}
        self.structures = defaultdict(list)
        for bid, ft, kind, shape, row, *_ in sites["B"]:
            if self.dates[row]["building_id"] != bid:
                raise ValueError(f"Footprint snapshot mismatch in row {row}")
            parts = polygons(shape)
            center = geo.GeometryCollection(parts).centroid
            self.structures[cell(center.x, center.y)].append((row, ft, kind, parts))
        self.cells = set(self.structures) | set(self.centers.values()) | set(self.points)
        # Include cells without any building or parcel centre, e.g. river crossings.
        for tree in (self.parcels, *self.surfaces.values()):
            for shape in tree.geometries:
                a, b, c, d = shape.bounds
                left, top = cell(a, b)
                right, bottom = cell(c, d)
                self.cells.update((i, j) for i in range(left, right+1) for j in range(top, bottom+1))

    def tile(self, i, j):
        ox, oz = i*STEP, j*STEP
        frame = {"tile": [i, j], "offset_m": [ox, 0, oz], "axes": ["east", "up", "south"],
                 "crs": "EPSG:2249", "origin_ft": [761000 + ox/FOOT, 2963000 - oz/FOOT],
                 "ground": "level, no measured elevation"}
        scene = Scene(frame)
        bounds = geo.box(ox-STEP/2, oz-STEP/2, ox+STEP/2, oz+STEP/2)
        local = lambda p: translate(p, -ox, -oz)

        def clipped(tree):
            for idx in sorted(tree.query(bounds)):
                p = tree.geometries[idx]
                for part in pieces(p.intersection(bounds)):
                    yield idx, local(part)

        lots = {}
        for idx, p in clipped(self.parcels):
            guid, loc, ml = self.lots[idx]
            record = lots.setdefault(guid, {"loc_id": loc, "map_lot": ml, "parts": []})
            record["parts"].extend(outlines([p]))
        features = []
        for row, ft, kind, shapes in self.structures.get((i, j), []):
            parts = list(map(local, shapes))
            date = self.dates[row]
            meta = {"source_row": row, "building_id": date["building_id"], "kind": kind,
                    "peak_ft": ft, "height_m": ft*FOOT if ft else None,
                    "layer_revision": date["footprint_layer_revision"],
                    "review_flags": list(filter(None, date["review_flags"].split("|"))),
                    "overlaps": self.links.get(row, [])}
            # A ground-to-peak solid would incorrectly close the space below an elevated walkway.
            mesh = None
            if ft and kind in ("BLDG", "OUTBLDG", "MOBILE"):
                mesh = "b" + str(row)
                color = "e6d6bf" if kind == "BLDG" else "beae99"
                if not scene.mesh(mesh, list(solid(parts, meta["height_m"])), color, meta):
                    raise ValueError(f"Collapsed solid in row {row}")
            features.append({**meta, "mesh": mesh, "parts": outlines(parts)})
        points = self.points.get((i, j), {})
        for key, (source, color, y) in SURFACES.items():
            faces = [face for _, p in clipped(self.surfaces[key]) for face in triangles(p, y)]
            if faces:
                scene.mesh(key, faces, color, {"source": source, "display_offset_m": y})
        if not (scene.data or lots or features or points):
            return None
        scene.mesh("ground", list(triangles(local(bounds), 0)), "a7bc9b")
        return scene, {**frame, "buildings": features, "lots": lots, "points": points}


def tile_bounds(scene, info):
    """Expand the GLB bounds for footprint outlines that have no mesh."""
    low, high = (scene.extent + info["offset_m"]).tolist()
    ox, _, oz = info["offset_m"]
    for building in info["buildings"]:
        if building["mesh"]:
            continue
        # Each part's exterior contains its holes. An outline has no vertical extent.
        for part in building["parts"]:
            for x, z in part[0]:
                low[0], high[0] = min(low[0], ox + x), max(high[0], ox + x)
                low[2], high[2] = min(low[2], oz + z), max(high[2], oz + z)
    return [low, high]


def export(region, cells, out):
    out.mkdir(exist_ok=True, parents=True)
    sources = {"Assessing parcels FY2027", "BASEMAP_Buildings", "ENVIRONMENTAL_StreetTrees",
               "INFRA_StreetLights", *(s[0] for s in SURFACES.values())}
    index = {"schema_version": 1, "cell_size_m": STEP, "axes": ["east", "up", "south"],
             "crs": "EPSG:2249", "origin_ft": [761000, 2963000], "metres_per_foot": FOOT,
             "ground": "Level display only. Footprint prisms use the mapped peak above local ground.",
             "sources": [s for s in records(BASE[5]) if s["layer"] in sources],
             "inputs_sha256": {path: digest(path) for path in BASE}, "tiles": []}
    if {s["layer"] for s in index["sources"]} != sources:
        raise ValueError("Missing dated layer")
    for i, j in sorted(cells):
        result = region.tile(i, j)
        if result is None:
            continue
        scene, info = result
        entry = {"tile": [i, j], "offset_m": info["offset_m"],
                 "bounds_m": tile_bounds(scene, info),
                 "footprints": len(info["buildings"]),
                 "solids": sum(bool(b["mesh"]) for b in info["buildings"])}
        for suffix, data in (("glb", scene.binary()), ("json", packed(info))):
            name = f"{i}_{j}.{suffix}"
            (out/name).write_bytes(data)
            entry[suffix] = {"file": name, "sha256": sha256(data).hexdigest()}
        index["tiles"].append(entry)
    if not index["tiles"]:
        raise ValueError("No mapped geometry at this location")
    (out/"index.json").write_text(json.dumps(index, indent=2, allow_nan=False)+"\n")
    print(len(index["tiles"]), "tiles,", sum(t["footprints"] for t in index["tiles"]),
          "footprints,", sum(t["solids"] for t in index["tiles"]), "solids")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True, help="Directory for index.json and GLB/JSON pairs")
    selection = parser.add_mutually_exclusive_group()
    selection.add_argument("--lot", default=DEFAULT_LOT, help="Parcel loc_id (default: 112 Berkshire St)")
    selection.add_argument("--all", action="store_true", help="Export the full mapped extent")
    parser.add_argument("--neighbors", type=int, default=0, help="Additional rings of 256 m cells")
    args = parser.parse_args()
    if args.neighbors < 0 or (args.all and args.neighbors):
        parser.error("Use nonnegative --neighbors with a location only")
    region = Region()
    cells = region.cells
    if not args.all:
        if args.lot not in region.centers:
            parser.error("Unknown loc_id. See data/cambridge-parcels-fy2027.csv")
        i, j = region.centers[args.lot]
        cells = {(a, b) for a, b in cells if max(abs(a-i), abs(b-j)) <= args.neighbors}
    export(region, cells, args.out)


if __name__ == "__main__":
    main()
