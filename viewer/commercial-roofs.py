"""Fit Cambridge's archived rooftop survey to the active commercial illustration."""
import argparse
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import json
import math
from pathlib import Path
import struct
from zipfile import ZipFile

import numpy as np
import shapefile
import shapely as geo

HERE = Path(__file__).parent
SOURCE = "https://gis.cambridgema.gov/download/shp/BASEMAP_Rooftop{}.shp.zip"
DIGEST = {
    "SolarPanels": "98af5b3242932d73895daba982f4560a1ddf586d00219687b83a5128d957909a",
    "Mechanicals": "534f0cfd9f3c998f4a807d1b70684d031dbf6ecfe1b36b721acde8b9f8d77240",
}
KIND = {"ROOF-TOP-FAN": 1, "ROOF-TOP-GENERATOR": 2, "ROOF-TOP-STRUCTURE": 3}
ORIGIN = (761000, 2963000)


def survey(folder, name):
    path = folder / f"Rooftop{name}.zip"
    with ZipFile(path) as z:
        files = sorted(f for f in z.namelist() if f.endswith((".shp", ".dbf", ".shx", ".prj")))
        if sha256(b"".join(z.read(f) for f in files)).hexdigest() != DIGEST[name]:
            raise ValueError(f"Recheck {SOURCE.format(name)} before rebuilding")
    with shapefile.Reader(str(path)) as data:
        for i, item in enumerate(data, 1):
            if len(item.shape.parts) != 1:
                continue
            p = geo.Polygon(np.asarray(item.shape.points) - ORIGIN)
            kind = 0 if name == "SolarPanels" else KIND[item.record["TYPE"]]
            if p.is_valid and p.area >= 1:
                yield kind, i, p, item.record["TOP_GL"]


def footprint(b):
    def ring(coords):
        return np.asarray(coords).reshape(-1, 2) / 10
    return geo.union_all([geo.make_valid(geo.Polygon(ring(r), [ring(h) for h in holes]))
                          for r, *holes in b[3]])


def solids(selected):
    """Read the same immutable vertices and base as Walk dimensions()."""
    folder = Path("walk/tiles")
    found = {}
    for tile in json.loads((folder / "index.json").read_text())["tiles"]:
        data = (folder / tile["file"]).read_bytes()
        if sha256(data).hexdigest() != tile["sha256"]:
            raise ValueError(tile["file"])
        pos = 4
        for _ in range(struct.unpack_from("<I", data)[0]):
            row, floor, n, m = struct.unpack_from("<IfII", data, pos)
            pos += 16
            if row in selected:
                v = np.frombuffer(data, "<f4", 3*n, pos).reshape(-1, 3).astype("d")
                idx = np.frombuffer(data, "<u4", 3*m, pos+12*n).reshape(-1, 3)
                low = v[:, 2].min()
                v[:, 2] -= low if low > floor + .5 else floor
                faces = v[idx]
                proj = geo.polygons(faces[:, :, :2])
                ok = (geo.area(proj) > 1e-6) & (faces[:, :, 2].max(axis=1) >= 6)
                found[row] = (geo.STRtree(proj[ok]), faces[ok, :, 2])
            pos += 12 * (n + m)
    return found


def fit(p):
    """Quantize first. The final oriented rectangle must stay in the survey."""
    with np.errstate(invalid="ignore", divide="ignore"):
        r = geo.oriented_envelope(p)
    if r.geom_type != "Polygon" or not r.is_valid or p.area < .86 * r.area:
        return
    a, b, c = list(r.exterior.coords)[:3]
    w, d = math.dist(a, b), math.dist(b, c)
    if w < d:
        w, d, a, b = d, w, b, c
    if d < 1.15 or w > 190:
        return
    az = round(1000 * (math.atan2(b[1]-a[1], b[0]-a[0]) % math.pi))
    u, v = math.cos(az/1000), math.sin(az/1000)
    x, y = round(r.centroid.x*10), round(r.centroid.y*10)
    for shrink in (1, .96, .90, .82):
        length, width = math.floor(10*w*shrink)-2, math.floor(10*d*shrink)-2
        if width < 9:
            return
        q = geo.Polygon([(x/10 + i*u - j*v, y/10 + i*v + j*u)
                         for i, j in [(length/20,width/20), (-length/20,width/20),
                                      (-length/20,-width/20), (length/20,-width/20)]])
        if p.covers(q):
            return q, [x, y, az, length, width]


def support(mesh, q):
    """Require a complete, level upper envelope. Do not span a step or a courtyard."""
    tree, heights = mesh
    candidates = tree.query(q, predicate="intersects")
    if not len(candidates):
        return
    z = heights[candidates]
    ceiling = z.max()
    flat = candidates[z.min(axis=1) >= ceiling - .025]
    if len(flat) and geo.union_all(tree.geometries[flat]).covers(q):
        return ceiling


def build(folder, selected):
    with gzip.open("walk/sites.dat", "rt") as f:
        city = json.load(f)
    buildings = [b for b in city["B"] if b[2] == "BLDG"]
    hosts = geo.STRtree([footprint(b) for b in buildings])
    meshes = solids(selected)
    # A waterfront study may have a different roof from the main City mesh.
    # Only share a survey rectangle when the entire support matches both.
    waterfront = {}
    for r in json.loads(Path("walk/memorial-buildings.json").read_text()):
        if r[0] not in meshes or r[7] != selected[r[0]]:
            continue
        faces = np.asarray(r[5]).reshape(-1, 3)[np.asarray(r[6]).reshape(-1, 3)] / 10
        projected = geo.polygons(faces[:, :, :2])
        ok = (geo.area(projected) > 1e-6) & (faces[:, :, 2].max(axis=1) >= 6)
        waterfront[r[0]] = (geo.STRtree(projected[ok]), faces[ok, :, 2])
    result, placed = {}, defaultdict(list)
    stats = Counter()
    for layer in DIGEST:
        for kind, fid, p, top in survey(folder, layer):
            hits = hosts.query(p, predicate="intersects")
            if len(hits) != 1 or not hosts.geometries[hits[0]].covers(p):
                continue
            b = buildings[hits[0]]
            row = b[4]
            if row not in meshes:
                continue
            if b[0] != selected[row]:
                raise ValueError(f"Building identity changed for {row}")
            if (b[7] and b[7][3] and b[7][3] > 2018) or not top or top < 7:
                continue
            rect = fit(p)
            if rect is None:
                continue
            q, box = rect
            level = support(meshes[row], q)
            if level is None or any(q.intersects(other) for other in placed[row]):
                continue
            delta = top - level
            if not -2.5 <= delta <= (4 if kind == 0 else 12):
                continue
            # The source height is above local ground. Most records report
            # equal edge and top heights, not the thickness of the housing.
            # Near-coincident tops get a thin surface detail only.
            rise = max(2, round(10*delta)) if delta >= .65 else 2
            placed[row].append(q)
            bucket = result.setdefault(row, [b[0], b[6][3], []])
            bucket[2].append([kind, fid, *box, round(100*level), rise])
            if row in waterfront:
                other = support(waterfront[row], q)
                if other is not None and abs(other - level) < .012:
                    if len(bucket) == 3:
                        bucket.append([])
                    bucket[3].append(len(bucket[2])-1)
            stats[kind] += 1
    print(f"{len(result)} hosts, {sum(stats.values())} fitted survey rectangles", dict(stats))
    return json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources", type=Path, required=True)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if json.loads(Path("layers/catalog.json").read_text())["snapshot"] != "cambridge-2026-12-23":
        raise ValueError("Recheck the roof survey against the new snapshot")
    roster = json.loads((HERE / "commercial.json").read_text())
    packed = build(args.sources, {r: bid for r, bid, *_ in roster})
    path = HERE / "commercial-roofs.json"
    if args.check:
        if path.read_text() != packed:
            raise ValueError("Rebuild commercial roof details")
    else:
        path.write_text(packed)
