"""Offline Memorial Drive render cache. See memorial-buildings.md for methods and limits."""
from collections import Counter
import argparse
import csv
import io
import zipfile
import gzip
import hashlib
import json
from pathlib import Path
import struct

import numpy as np
import shapely as sh
from shapely import LineString, Polygon, MultiPolygon, constrained_delaunay_triangles
from make_meshes import ensure, parse_obj, projection

HERE = Path(__file__).resolve().parent
TILES = HERE / "tiles"
# These buildings are drawn by the separate MIT landmark study.
LANDMARKS = {17066, 17068, 17067, 17172, 17173}
# A small number of anonymous ancillary building parts share the exact peak of
# a much taller volume in the same complex. Keep the remaining estimates local
# to the illustration. No estimates apply to an available City model.
EAVES = {
    16559: 20.9, 16652: 13, 16688: 10, 16689: 10, 16690: 10,
}
# Selected older City models that failed the base registry's peak filter.
# The second pass uses their unscaled forms as optional visual studies only.
# Studio choices can be reviewed by row, model and dates in the generated CSV.
STUDIES = {
    16957, 3505, 16655, 15698, 16845, 17148, 16568, 16635, 17931, 16615,
    14129, 17019, 16597, 16958, 16558, 4295, 6297, 17923, 17170, 17065,
    16941, 14132, 16951, 16940, 16959, 16579, 16960, 17071, 17063, 17070,
    17062, 6530, 6265, 16977, 16955, 16938, 17055, 17053, 17061, 17058,
    17056, 17060, 17059, 17057, 15722, 16953, 16976, 16947, 16575,
}
# Separately reviewed after independent survey revealed unflagged peaks.
# The original audit only flagged a difference from the mapped peak, so it
# missed wrong peaks reproduced by a whole-footprint extrusion.
ADDITIONAL = {
    16956, 14179, 14035, 4246, 17473, 16561, 16593, 16674, 16675, 16676,
    16696, 16970, 6312, 16972, 16969, 16973, 16711, 16968, 16736, 17121,
    16978, 16708, 16720, 16935, 8273,
}
STUDIES |= ADDITIONAL
# Where the historical models fail the horizontal test, keep the complete
# mapped outline and use the upper sustained height of the laser returns.
ROOF_ESTIMATES = {16954: 37.1, 16730: 43.0, 16975: 22.9, 16699: 46.1}
SPATIAL = {17171, 16564}
CANDIDATE_TILES = ["E-3", "E-4", "F-4", "G-4"]
STUDY_FILE = HERE / "memorial-buildings-studies.csv"
CACHE = HERE / "memorial-buildings.json"
# Art direction for selected rows in the pinned snapshot. No new claims about
# historic color, design, floor count or window positions are made here.
DESIGN = {
    "collegiate": {16957, 16655, 17148, 16635, 16958, 17923, 16959, 16960, 5804, 5794, 5275,
                    5630, 16629, 3741, 6831, 16937, 3557,
                    15697, 15698, 17185, 15700, 15699, 15723, 5355, 6297},
    "boards": {6729, 6435},
    "courtyard": {7384, 16739, 7292},
    "tenTen": {7657},
    "dorm": {3477, 3505},
    "mather": {5125, 16615},
    "rivermark": {4155, 16589},
    "brick": {17186, 15701, 15832, 14071, 17018, 4168},
    "baker": {15706},
    "mill": {4650, 4585, 4535, 15774, 3473, 248, 3475},
    "stone": {17174, 17063, 17064, 17065, 17071, 17170, 17171, 17931, 3970, 5365},
    "ribbon": {17024, 17177, 18211, 18213, 17981, 14129,14132,16938,17019,17070,17056,17057,17058,17059,17060,17061,17053,17055,16559, 3476, 7688, 4021, 18212, 15668, 4993, 4926, 16939,
               4970, 15834, 16941, 15847, 16940, 3666, 16568, 14016, 3472, 6567},
    "glass": {17167, 15501, 4346, 14192, 14109},
    "shop": {15676, 3794, 3774, 3591, 4062},
}
FINISH = {row: key for key, rows in DESIGN.items() for row in rows}


def style(row, record, use, area, height):
    if row in FINISH:
        return FINISH[row]
    material, _, _, year = record or (None,) * 4
    if height < 10 or area < 225:
        return "plain"
    if material in ("metal", "glass"):
        return "glass"
    if material in ("stucco", "concrete"):
        return "stone" if (year or 2000) < 1955 else "ribbon"
    if material == "brick":
        return "collegiate" if (year or 2000) < 1935 else "brick"
    if material or (height < 43 and area < 4000):
        return "boards"
    if use in ("Office", "Office/R&D") or height > 105:
        return "ribbon" if row % 3 else "glass"
    return "collegiate" if use == "Higher Education" or row % 3 else "brick"


def read_tiles(selected, meta):
    for tile in json.loads((TILES / "index.json").read_text())["tiles"]:
        data = (TILES / tile["file"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == tile["sha256"]
        offset = 4
        for _ in range(struct.unpack_from("<I", data)[0]):
            row, ground, n, m = struct.unpack_from("<IfII", data, offset)
            start = offset + 16
            offset = start + 12 * (n + m)
            if row not in selected:
                continue
            assert meta[row]["building_id"] == selected[row][0][0]
            xyz = np.frombuffer(data, "<f4", 3*n, start).reshape(-1, 3).astype(float)
            faces = np.frombuffer(data, "<u4", 3*m, start+12*n).reshape(-1, 3)
            base = xyz[:, 2].min()
            xyz[:, 2] = np.maximum(xyz[:, 2] - (base if base > ground + .5 else ground), -.15)
            yield row, (np.round(xyz*10, 1).tolist(), faces.tolist())
        assert offset == len(data)


# The 2018 hotel mesh includes the vestibule as a barrel vault. Reuse
# the measured section over the more recent, separate pavilion footprint.
VAULT = [(-20,11.1),(-16,15.2),(-11,18.4),(-6,20.3),(0,20.9),
         (6,20.3),(11,18.4),(16,15.2),(20,11.1)]


def fallback(poly, height, base=-.1, vaulted=False):
    """Extrude every original footprint ring including its courtyards."""
    vertices, faces = {}, []
    cuts = [offset for offset,_ in VAULT]

    def section(x):
        return -8787.1 + .084 * (x-1973)

    def index(x, y, h):
        if vaulted and h > 0:
            h = float(np.interp(y-section(x), cuts, [v for _,v in VAULT]))
        def units(x):
            return round(x*10) if abs(x*10 - round(x*10)) < 1e-7 else round(x*10, 5)
        point = (units(x), units(y), round(h*10, 1) if vaulted else round(h*10))
        return vertices.setdefault(point, len(vertices))

    for part in poly.geoms if isinstance(poly, MultiPolygon) else [poly]:
        surfaces = [part]
        if vaulted:
            from shapely.ops import split
            for offset in cuts:
                line = LineString([(x, section(x)+offset) for x in (1850,2050)])
                surfaces = [region for s in surfaces for region in split(s, line).geoms]
        for surface in surfaces:
            for ring in (surface.exterior, *surface.interiors):
                for a, b in zip(ring.coords, list(ring.coords)[1:]):
                    if vaulted and part.boundary.distance(sh.Point((a[0]+b[0])/2,(a[1]+b[1])/2)) > .001:
                        continue
                    i, j = index(*a, base), index(*b, base)
                    k, l = index(*a, height), index(*b, height)
                    faces.extend(([i, j, l], [l, k, i]))
            for triangle in constrained_delaunay_triangles(surface).geoms:
                faces.append([index(x, y, height) for x, y in list(triangle.exterior.coords)[:3]])
    return list(vertices), faces


# 325 Main occupies parts of two mapped rows. Each retains its own ID and
# complete Walk footprint. These are the upper roof plate edges in the 2020
# G-4 City model, in local feet, cross-checked against the 2021 LiDAR and
# 2025 aerials. No other footprint can receive these illustration details.
KENDALL = {15501: "643-5", 17167: "999-5040"}
KENDALL_ID = "CAM_T9OSN-WRHA5-ZDH2O"
ROOF_OUTLINE = [(6842.54,-5567.46), (6759.71,-5560.07), (6752.40,-5484.59),
                (6747.77,-5428.76), (6936.59,-5447.63), (6945.81,-5577.80)]
RECESS = [(6845.16,-5538.45), (6780.25,-5531.94), (6784.24,-5487.78),
          (6759.45,-5485.29), (6766.01,-5553.06), (6843.19,-5560.25)]
NORTH_EDGE = [(6800.73,-5434.06), (6801.81,-5422.77), (6955.20,-5437.70), (6954.06,-5449.38)]
# Measured dominant roof heights. Row 17177 also has a small shaft, confirmed
# independently by the City geometry and a cluster of higher laser returns.
CONNECTORS = {17024: 18.6, 17177: 27.2, 17174: 71.6}
SHAFT = [(6661.9,-5866.3), (6667.8,-5866.8), (6667.4,-5872.6), (6661.5,-5872.1)]
SHAFT_TOP = 77.7


def check_kendall(raw, faces, ground, selected):
    triangles = raw[faces]
    cells = sh.polygons(triangles[:, :, :2])
    heights = np.round(triangles[:, :, 2].mean(1) - ground, 1)
    top = Polygon(ROOF_OUTLINE, [RECESS])
    lower = Polygon(ROOF_OUTLINE)
    for row, bid in KENDALL.items():
        b, footprint, _ = selected[row]
        assert b[0] == bid
        for height, geometry in [(268.1, top), (244, lower), (50.2, lower.union(Polygon(NORTH_EDGE)))]:
            mask = (heights >= height) & (sh.area(cells) > 0)
            model = sh.union_all(cells[mask])
            mismatch = model.symmetric_difference(geometry).intersection(footprint).area
            assert mismatch < .001 * footprint.area, (row, height, mismatch)


def reviewed_extrusion(row, poly, height):
    """Build distinct steps above a complete footprint without editing any City mesh."""
    if row in KENDALL:
        lower = Polygon(ROOF_OUTLINE)
        steps = [(50.2, lower.union(Polygon(NORTH_EDGE))), (244, lower),
                 (268.1, Polygon(ROOF_OUTLINE, [RECESS]))]
        if row == 17167:
            # The 244-foot footprint covers 99.998% of this part. Use the
            # complete support polygon instead of adding two sliver walls.
            height = 244
            steps = steps[2:]
        else:
            height = 19
    elif row == 17177:
        steps = [(SHAFT_TOP, Polygon(SHAFT))]
    else:
        return fallback(poly, height, vaulted=row == 16559)
    vertices, faces = fallback(poly, height)
    for roof, mask in steps:
        part = poly.intersection(mask)
        offset = len(vertices)
        v, t = fallback(part, roof, base=height)
        vertices.extend(v)
        faces.extend([[offset+i for i in triangle] for triangle in t])
        height = roof
    return vertices, faces


def study_digest(v, t):
    payload = json.dumps([v, t], separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(payload.encode()).hexdigest()


def studies(cache_dir, selected, metadata):
    """Recheck the historical candidates against the ID and every nearby footprint."""
    geoms = np.array([g for _, g, _ in selected.values()])
    keys = list(selected)
    tree = sh.STRtree(geoms)
    names = {b[0]: row for row, (b, _, _) in selected.items() if row in STUDIES}
    pins = json.loads((HERE / "mesh_sources.json").read_text())
    cache_dir.mkdir(exist_ok=True, parents=True)
    kept, report = {}, {}
    checked = set()
    for tile in CANDIDATE_TILES:
        path = cache_dir / (tile + ".zip")
        pin = pins["tiles"][tile]
        ensure(path, pin["url"], pin["sha256"])
        with zipfile.ZipFile(path) as archive:
            objects = {n.split("/")[1].removesuffix("_OBJ"): n for n in archive.namelist() if n.endswith(".obj")}
            catalog = io.TextIOWrapper(archive.open("catalog/catalog.csv"), encoding="utf-8-sig")
            for entry in csv.DictReader(catalog):
                mid, bid = entry["Model_ID"], entry["Building_ID"].strip()
                if mid in {COMPLEX_ID, KENDALL_ID}:
                    raw, faces = parse_obj(archive.read(objects[mid]))
                    check = check_carleton if mid == COMPLEX_ID else check_kendall
                    check(raw, faces, float(entry["Ground_Elev_Ft"]), selected)
                    checked.add(mid)
                if bid and bid not in names:
                    continue
                if not entry["Ground_Elev_Ft"] or mid not in objects:
                    continue
                if any(tag in entry["Model_Credit"] for tag in ("Warehouse", "BPDA")):
                    continue
                raw, faces = parse_obj(archive.read(objects[mid]))
                if raw is None:
                    continue
                hits = tree.query(sh.box(*raw[:, :2].min(0), *raw[:, :2].max(0)))
                if not any(keys[i] in SPATIAL | STUDIES for i in hits):
                    continue
                projected = projection(raw, faces)
                if projected is None or not projected.is_valid:
                    continue
                overlap = sh.area(sh.intersection(projected, geoms[hits]))
                iou = overlap / (projected.area + sh.area(geoms[hits]) - overlap)
                win = int(iou.argmax())
                row = keys[hits[win]]
                if not (row in STUDIES and names.get(bid) == row or row in SPATIAL and not bid):
                    continue
                b, poly, _ = selected[row]
                gap = projected.centroid.distance(poly.centroid)
                if iou[win] < (.78 if bid else .91) or gap > 8 or sum(iou >= .5) != 1:
                    continue
                ground = float(entry["Ground_Elev_Ft"])
                peak = raw[:, 2].max() - ground
                if row in metadata or abs(peak-b[1]) <= max(14, .30*b[1]):
                    raise ValueError(f"Review model status change on row {row}")
                base = raw[:, 2].min()
                raw[:, 2] = np.maximum(raw[:, 2] - (base if base > ground + .5 else ground), -.15)
                v, t = np.round(raw*10, 1).ravel().tolist(), faces.ravel().tolist()
                if row in kept:
                    # Peabody Terrace has two model IDs with the same
                    # coordinate set, projected footprint and height, but a
                    # different triangulation. Preserve the first catalog ID.
                    def points(xyz):
                        return sorted(zip(xyz[::3], xyz[1::3], xyz[2::3]))
                    if (row != 16941 or points(kept[row][0]) != points(v)
                            or report[row]["iou"] != round(float(iou[win]), 5)
                            or report[row]["date"] != entry["Model_Date"]):
                        raise ValueError(f"Competing studies on row {row}")
                    continue
                kept[row] = (v, t)
                report[row] = dict(
                    row=row, building_id=b[0], tile=tile, model_id=mid, catalog_label=entry["Name"].strip(),
                    date=entry["Model_Date"], method="id+overlap" if bid else "overlap",
                    iou=round(float(iou[win]), 5), centroid_gap_ft=round(gap, 3),
                    ground_ft=round(ground, 4), peak_above_ground_ft=round(float(peak), 3),
                    footprint_peak_ft=b[1], credit=entry["Model_Credit"], source=entry["Model_Source"],
                    sha256=study_digest(v, t),
                )
    assert checked == {COMPLEX_ID, KENDALL_ID}
    if set(kept) != STUDIES | SPATIAL:
        raise ValueError(f"Missing or changed studies {sorted((STUDIES | SPATIAL)-set(kept))}")
    with STUDY_FILE.open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=next(iter(report.values())), lineterminator="\n")
        writer.writeheader()
        writer.writerows(report[r] for r in sorted(report))
    return kept


def shipped_studies(selected, metadata):
    """Reuse only the individually hashed study solids on an offline rebuild."""
    with STUDY_FILE.open() as file:
        report = {int(r["row"]): r for r in csv.DictReader(file)}
    previous = {r[0]: r for r in json.loads(CACHE.read_text())}
    assert set(report) == STUDIES | SPATIAL
    output = {}
    for row, info in report.items():
        b = selected[row][0]
        old = previous[row]
        assert row not in metadata and b[0] == info["building_id"] == old[7]
        assert b[1] == float(info["footprint_peak_ft"])
        assert study_digest(old[5], old[6]) == info["sha256"]
        output[row] = old[5], old[6]
    return output


# The old Carleton model combines two separate modern polygons. It is not
# a match for either alone. Estimate wall heights from the median upper
# surface over each polygon, retaining exactly the two modern footprints.
CARLETON = {18211: 43.6, 18213: 315.0}
COMPLEX_ID = "CAM_UJIE6-5BCBJ-VY1K2"


def check_carleton(raw, faces, ground, selected):
    triangles = raw[faces]
    cells = sh.polygons(triangles[:, :, :2])
    heights = np.round(triangles[:, :, 2].mean(1)-ground, 1)
    for row, estimate in CARLETON.items():
        footprint = selected[row][1]
        overlap = sh.area(sh.intersection(footprint, cells))
        assert projection(raw, faces).intersection(footprint).area > .98 * footprint.area
        seen = Polygon()
        for level in sorted(set(heights[overlap>0]), reverse=True):
            mask = (heights == level) & (overlap>0)
            seen = seen.union(sh.union_all(cells[mask]).intersection(footprint))
            if seen.area > footprint.area/2:
                assert level == estimate, (row, level)
                break
        else:
            raise ValueError("Missing Carleton roof")


def missing_heights(selected, metadata, sites):
    """Return visual heights and the contributing row IDs, never editing Walk."""
    values, peers = dict(CARLETON), {}
    for row, (b, g, _) in selected.items():
        if row in values or b[2] != "BLDG" or b[1] or row in metadata:
            continue
        use = sites["P"][b[5][0][0]][7]
        comparable = []
        for key, (other, area, _) in selected.items():
            if (key not in metadata or other[2] != "BLDG" or not other[5] or key in LANDMARKS
                    or not .5 * g.area < area.area < 2 * g.area or sites["P"][other[5][0][0]][7] != use):
                continue
            comparable.append((g.centroid.distance(area.centroid), key))
        peers[row] = [key for _, key in sorted(comparable)[:5]]
        assert len(peers[row]) == 5
        heights = [float(metadata[k]["peak_above_ground_ft"]) for k in peers[row]]
        values[row] = round(sorted(heights)[2], 1)
    return values, peers


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--obj-cache", type=Path, help="Rebuild study solids from pinned City archives (download if missing)")
    args = cli.parse_args()
    with (TILES / "models.csv").open() as file:
        metadata = {int(r["row"]): r for r in csv.DictReader(file)}
    road = LineString(json.loads((HERE / "memorial-route.json").read_text()))
    with gzip.open(HERE / "sites.dat") as file:
        sites = json.load(file)
    selected = {}
    region = road.buffer(1201).envelope
    for building in sites["B"]:
        bid, h, kind, parts, row = building[:5]
        if row in LANDMARKS or (row not in metadata and kind != "BLDG"):
            continue
        shape = MultiPolygon([Polygon(rings[0], rings[1:]) for rings in (
            [[(x/10, y/10) for x,y in zip(r[::2], r[1::2])] for r in part] for part in parts
        )])
        if not region.intersects(shape):
            continue
        dist = road.distance(shape)
        if dist <= 1200:
            selected[row] = building, shape, round(dist)
    meshes = dict(read_tiles(selected, metadata))
    extras = studies(args.obj_cache, selected, metadata) if args.obj_cache else shipped_studies(selected, metadata)
    estimated, _ = missing_heights(selected, metadata, sites)
    finish_path = HERE / "memorial-finishes.json"
    overrides = json.loads(finish_path.read_text())
    assert set(map(int, overrides)).issubset(selected)
    assert set(map(int, overrides)).issubset(selected)
    records = []
    for row, (b, shape, dist) in sorted(selected.items()):
        if row in extras:
            xyz, indices = extras[row]
        else:
            height = CONNECTORS.get(row, EAVES.get(row, estimated.get(row, b[1])))
            height = ROOF_ESTIMATES.get(row, height)
            verts, tris = meshes[row] if row in meshes else reviewed_extrusion(row, shape, height)
            xyz, indices = [x for v in verts for x in v], [i for t in tris for i in t]
        use = sites["P"][b[5][0][0]][7] if b[5] else None
        finish = style(row, b[7], use, shape.area, max(xyz[2::3])/10) if b[2]=="BLDG" else "plain"
        if str(row) in overrides:
            expected_id, override = overrides[str(row)]
            assert b[0] == expected_id, row
            finish = override
        levels = (b[7] or [None]*4)[2] or (b[8] or [None]*4)[2] or 0
        records.append([row, dist, finish, levels, int(row in meshes), xyz, indices, b[0]])
    data = json.dumps(records, separators=(",", ":"), allow_nan=False) + "\n"
    CACHE.write_text(data)
    print(f"{len(records)} records, {len(meshes)} registered, {len(extras)} studies, {len(gzip.compress(data.encode())):,} bytes gzip")
    print(Counter(r[2] for r in records))


if __name__ == "__main__":
    main()
