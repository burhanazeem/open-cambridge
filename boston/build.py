#!/usr/bin/env python3
"""Build the Boston side of the Charles: python3 boston/build.py INPUTS

INPUTS holds the downloads listed in boston/README.md. Writes walk/boston.json.gz.
Run boston/streets.py next to bake the ground and streets. Needs numpy, scipy, shapely 2.1.

Local feet: x east, y north of (761000, 2963000) in EPSG:2249. Heights are NAVD88 feet.
"""
import collections, gzip, json, math, sys
from pathlib import Path

import numpy as np
import shapely
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiPolygon, Polygon, box
from shapely.ops import unary_union

if __package__:
    from .roof_colors import attach
else:
    from roof_colors import attach

ROOT = Path(__file__).parent.parent
OX, OY = 761000, 2963000
WEST, SOUTH, EAST, NORTH = -9800, -13500, 16400, -1300
STEP = 200  # feet between ground heights
BOSTON, BROOKLINE = 35, 46  # MassGIS town numbers
# The City's river outline cuts around Newell Boathouse's dock and juts out under the Grand Junction
# rail bridge. Walk draws both by hand, over water.
WATER_TOO = [Polygon([(-3617, -3074), (-3531, -3033), (-3623, -2839), (-3726, -2889)]),
             Polygon([(200, -9350), (470, -9350), (470, -9410), (200, -9410)])]


def shape(f):
    """An Esri polygon: clockwise rings are outlines, the others are holes."""
    outer, holes = [], []
    for r in f["geometry"]["rings"]:
        if len(r) < 4:
            continue
        p = Polygon([(a - OX, b - OY) for a, b in r])
        (holes if p.exterior.is_ccw else outer).append(p.buffer(0))
    whole = unary_union(outer)
    return whole.difference(unary_union(holes)) if holes else whole


def polygons(g):
    return [p for p in getattr(g, "geoms", [g]) if p.geom_type == "Polygon" and p.area > 0]


def ground_heights(points):
    """Median bare ground around each grid point. Holes are filled from the nearest neighbor."""
    cols, rows = (EAST - WEST) // STEP + 1, (NORTH - SOUTH) // STEP + 1
    i = np.round((points["x"] - WEST) / STEP).astype(int)
    j = np.round((points["y"] - SOUTH) / STEP).astype(int)
    ok = (i >= 0) & (i < cols) & (j >= 0) & (j < rows)
    k, z = (j * cols + i)[ok], points["z"][ok]
    order = np.argsort(k, kind="stable")
    k, z = k[order], z[order]
    grid = np.full(rows * cols, np.nan)
    starts = np.flatnonzero(np.r_[True, k[1:] != k[:-1]])
    for a, b in zip(starts, np.r_[starts[1:], len(k)]):
        if b - a >= 6:
            grid[k[a]] = np.median(z[a:b])
    grid = grid.reshape(rows, cols)
    near = ndimage.distance_transform_edt(np.isnan(grid), return_distances=False, return_indices=True)
    return ndimage.gaussian_filter(grid[tuple(near)], 0.5)


def sampler(grid):
    def at(x, y):
        spots = [(np.atleast_1d(y) - SOUTH) / STEP, (np.atleast_1d(x) - WEST) / STEP]
        z = ndimage.map_coordinates(grid, spots, order=1, mode="nearest")
        return z if np.ndim(x) else z[0]
    return at


def tidy(p, by):
    q = p.simplify(by)
    return q if q.is_valid and q.area > 0.5 * p.area else p


def massing(p, x, y, z):
    """Split a large roof into up to three stacked shapes where the laser scan steps up."""
    top = float(np.percentile(z, 92 if p.area < 4000 else 97))
    if p.area < 5000 or len(z) < 60 or np.percentile(z, 97) - np.percentile(z, 12) < 24:
        return [(top, tidy(p, 1.5))]
    levels, cell = [], 10
    x0, y0, x1, y1 = p.bounds
    w, h = int((x1 - x0) / cell) + 1, int((y1 - y0) / cell) + 1
    high = np.full((h, w), -1.0)
    np.maximum.at(high, (((y - y0) / cell).astype(int), ((x - x0) / cell).astype(int)), z)
    low = float(np.percentile(z, 20))
    levels.append((low, tidy(p, 2)))
    for _ in range(2):
        rest = z[z > levels[-1][0] + 18]
        if len(rest) < 25:
            break
        # The next roof is the most common height among what still rises above.
        count, edges = np.histogram(rest, bins=np.arange(rest.min(), rest.max() + 16, 12))
        peak = edges[count.argmax()] + 6 if len(levels) == 1 and (rest.max() - rest.min()) > 60 else np.percentile(rest, 85)
        mask = high > (levels[-1][0] + peak) / 2
        mask = ndimage.binary_opening(ndimage.binary_closing(mask), iterations=1)
        cells = [box(x0 + i * cell, y0 + j * cell, x0 + (i + 1) * cell, y0 + (j + 1) * cell) for j, i in zip(*np.nonzero(mask))]
        if len(cells) < 12:
            break
        g = unary_union(cells).buffer(6, join_style="mitre").intersection(levels[-1][1])
        parts = sorted((tidy(q, 9) for q in polygons(g) if q.area > 1200), key=lambda q: -q.area)[:3]
        if not parts:
            break
        levels.append((float(peak), MultiPolygon(parts) if len(parts) > 1 else parts[0]))
    return levels


def main(folder):
    load = lambda n: json.loads((folder / n).read_text())
    river = max((Polygon(np.array(p[0]).reshape(-1, 2) / 10).buffer(0) for p in
                 json.loads(gzip.decompress((ROOT / "walk/sites.dat").read_bytes()))["water"] if len(p[0]) > 4000), key=lambda p: p.area)
    frame = box(WEST, SOUTH, EAST, NORTH)
    water = shapely.make_valid(unary_union([shape(f) for f in load("hyd.json")])).intersection(frame.buffer(500))
    roofs = [(f["attributes"], shape(f)) for f in load("b.json") if f["attributes"]["TOWN_ID"] in (BOSTON, BROOKLINE)]
    towns = unary_union([shape(f) for f in load("tracts.json")] + [p.buffer(180) for a, p in roofs if a["TOWN_ID"] == BROOKLINE])
    # Walk already draws the Charles. Boston starts at its edge, plus the Esplanade's islands.
    charles = river.intersection(water.buffer(1))
    land = towns.buffer(60).buffer(-1).intersection(frame).difference(charles).difference(box(7000, -3150, EAST, NORTH))
    land = max(polygons(land), key=lambda p: p.area).union(unary_union([p for p in polygons(land) if p.area > 20000 and p.distance(river) < 5]))
    land = unary_union([p for p in polygons(land.difference(unary_union(WATER_TOO))) if p.area > 5000]).simplify(3)
    shapely.prepare(land)

    lidar = {k: np.load(folder / (k + ".npz")) for k in ("b6", "g2", "t5")}
    grid = ground_heights(lidar["g2"])
    level = sampler(grid)

    # Ground: whole squares inland, cut squares along the shore.
    index, points, tris = {}, [], []
    def vertex(x, y):
        k = round(x), round(y)
        if k not in index:
            index[k] = len(points)
            points.append([k[0], k[1], round(max(0.5, float(level(*k))) * 10)])
        return index[k]
    for j in range((NORTH - SOUTH) // STEP):
        for i in range((EAST - WEST) // STEP):
            x, y = WEST + i * STEP, SOUTH + j * STEP
            cell = box(x, y, x + STEP, y + STEP)
            if land.contains(cell):
                a, b, c, d = vertex(x, y), vertex(x + STEP, y), vertex(x + STEP, y + STEP), vertex(x, y + STEP)
                tris += [a, b, c, a, c, d]
            elif land.intersects(cell):
                for p in polygons(land.intersection(cell)):
                    for t in polygons(shapely.constrained_delaunay_triangles(p)):
                        q = [vertex(*c) for c in shapely.geometry.polygon.orient(t).exterior.coords[:3]]
                        if len(set(q)) == 3:
                            tris += q
    shore = []
    for p in polygons(land):
        for ring in [p.exterior, *p.interiors]:
            for part in getattr(LineString(ring).intersection(river.buffer(30)), "geoms", [LineString(ring).intersection(river.buffer(30))]):
                if part.geom_type == "LineString" and part.length > 20:
                    shore.append([v for q in part.simplify(2).coords for v in (round(q[0]), round(q[1]), round(max(0.5, float(level(*q))) * 10))])

    # Buildings: measured roofs over mapped outlines.
    tree = cKDTree(np.c_[lidar["b6"]["x"], lidar["b6"]["y"]])
    bz, by, bx = lidar["b6"]["z"], lidar["b6"]["y"], lidar["b6"]["x"]
    shapely.prepare(river)
    out, tall, taken = [], 0, []
    # The City also maps the Museum of Science. Leave out what Cambridge's own data already draws.
    mine = [Polygon(np.array(p[0]).reshape(-1, 2) - (OX, OY)).buffer(0) for b in json.loads((ROOT / "buildings.json").read_text()) for p in b[3]]
    known = shapely.STRtree(mine)
    # Some buildings have two outlines. Keep the first of the largest.
    for a, p in sorted(roofs, key=lambda r: -r[1].area):
        if p.is_empty or p.area < 180 or not land.contains(p.representative_point()):
            continue
        if any(mine[k].intersection(p).area > 0.3 * p.area for k in known.query(p)):
            continue
        far = p.distance(river)
        if (far > 1500 and p.area < 500) or (far > 6500 and p.area < 1500):
            continue
        if p.area > 9000:
            if any(q.intersection(p).area > 0.6 * p.area for q in taken if q.intersects(p)):
                continue
            taken.append(p)
        c = p.centroid
        k = np.array(tree.query_ball_point((c.x, c.y), max(math.hypot(x - c.x, y - c.y) for x, y in p.envelope.exterior.coords)), int)
        if not len(k):
            continue
        k = k[shapely.contains_xy(p, bx[k], by[k])]
        if len(k) < max(3, p.area / 900):
            continue  # torn down since the outline was drawn
        base = float(level(c.x, c.y))
        height = float(np.percentile(bz[k], 95)) - base
        if height < 9 or (far > 3000 and height < 45 and p.area < 9000) or (far > 5500 and height < 80):
            continue
        for q in polygons(p):
            m = shapely.contains_xy(q, bx[k], by[k])
            if m.sum() < 3 or q.area < 150:
                continue
            steps = [[round(h - base), [[round(2 * v) for v in np.array(part.exterior.coords[:-1]).ravel()] for part in polygons(g)]]
                     for h, g in massing(q, bx[k][m], by[k][m], bz[k][m]) if h - base > 6]
            if steps:
                out.append([round(base), steps])
                tall += steps[-1][0] > 150

    # Trees: the highest leaf in each 26 ft square, near the river and in parks.
    green = unary_union([shape(f) for f in load("open.json")])
    tx, ty, tz = (lidar["t5"][k] for k in "xyz")
    tz = tz - level(tx, ty)
    ok = (tz > 15) & (tz < 95) & (tx > WEST) & (tx < EAST) & (ty > SOUTH) & (ty < NORTH)
    tx, ty, tz = tx[ok], ty[ok], tz[ok]
    cells = {}
    for n, key in enumerate(zip((tx // 26).astype(int), (ty // 26).astype(int))):
        if key not in cells or tz[n] > tz[cells[key]]:
            cells[key] = n
    trees, walls = [], shapely.STRtree([p for a, p in roofs])
    zone = river.buffer(1500).union(green.buffer(12)).intersection(river.buffer(4600)).intersection(land)
    shapely.prepare(zone)
    for (i, j), n in cells.items():
        if any(tz[cells[q]] > tz[n] for q in ((i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1)) if q in cells):
            continue
        # A crown this close to a wall would poke through it.
        if shapely.contains_xy(zone, tx[n], ty[n]) and not len(walls.query(shapely.Point(tx[n], ty[n]), "dwithin", 12)):
            trees += [round(float(tx[n])), round(float(ty[n])), round(float(tz[n]))]

    data = {"about": "Boston side of the Charles, built by boston/build.py. Sources and limits: boston/README.md",
            "box": [WEST, SOUTH, EAST, NORTH], "points": [v for p in points for v in p], "tris": tris, "shore": shore,
            "grid": {"step": STEP, "cols": grid.shape[1], "values": [round(float(v) * 10) for v in grid.ravel()]},
            "buildings": out, "trees": trees}
    attach(data)
    raw = json.dumps(data, separators=(",", ":")).encode()
    (ROOT / "walk/boston.json.gz").write_bytes(gzip.compress(raw, 9, mtime=0))
    print(len(out), "buildings,", tall, "over 150 ft,", len(trees) // 3, "trees,", len(points), "ground points,", len(tris) // 3, "triangles")
    print(len(raw) // 1024, "KB raw,", (ROOT / "walk/boston.json.gz").stat().st_size // 1024, "KB packed")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
