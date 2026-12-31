#!/usr/bin/env python3
"""Bake Boston's all-distance terrain map and the nearby street detail.

python3 boston/streets.py INPUTS
Uses the shipped building/treetop snapshot. No new laser scan required.
"""
import gzip
import json
from collections import defaultdict
import sys
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely.geometry import LineString, Polygon, box
from shapely.ops import substring, unary_union

from eliot import approach, grounds
from build import ROOT, OX, OY, WEST, SOUTH, EAST, NORTH, shape, polygons

FRAME = box(WEST, SOUTH, EAST, NORTH)
EDGE = FRAME.buffer(128)
# Slightly over six feet a pixel. Keep the long side within 4096 pixels.
WIDTH = 4096
HEIGHT = round(WIDTH * (NORTH - SOUTH) / (EAST - WEST))


def lines(feature, tolerance=1.5):
    """Paths in integer local feet. Keep a short apron outside the frame."""
    for path in feature.get("geometry", {}).get("paths", []):
        if len(path) < 2:
            continue
        line = LineString([(x - OX, y - OY) for x, y, *_ in path])
        clipped = line if EDGE.contains(line) else line.intersection(EDGE)
        for part in shapely.get_parts(clipped):
            if part.geom_type != "LineString" or part.length < 2:
                continue
            coords = np.rint(np.asarray(part.simplify(tolerance).coords)).astype(int)
            coords = coords[np.r_[True, (np.diff(coords,axis=0) != 0).any(axis=1)]]
            if len(coords) >= 2:
                yield coords.ravel().tolist()


def paint(folder, data, strokes):
    """Bake distant coverage. Near paint follows the same coordinates."""
    def load(name):
        return json.loads((folder / name).read_text())
    river = max((Polygon(np.array(p[0]).reshape(-1, 2)/10).buffer(0) for p in
                 json.loads(gzip.decompress((ROOT / "walk/sites.dat").read_bytes()))["water"]
                 if len(p[0]) > 4000), key=lambda p: p.area)
    water = shapely.make_valid(unary_union([shape(f) for f in load("hyd.json")])).intersection(FRAME)
    parks = [(f["attributes"], shape(f)) for f in load("open.json")]
    width, height = WIDTH * 2, HEIGHT * 2
    u, v = width / (EAST-WEST), height / (NORTH-SOUTH)
    image = Image.new("RGB", (width, height), "#a19d94")
    # Preserve a hint of tree cover on the less formal greens.
    trees = np.array(data["trees"]).reshape(-1, 3)
    canopy = np.zeros((height // 16 + 1, width // 16 + 1))
    np.add.at(canopy, (((NORTH - trees[:, 1]) * v / 16).astype(int),
                       ((trees[:, 0] - WEST) * u / 16).astype(int)), 1)
    shade = np.clip(ndimage.gaussian_filter(canopy, 1.4) / 1.2, 0, 1)
    mask = Image.fromarray((shade * 200).astype("uint8")).resize(image.size, Image.Resampling.BICUBIC)
    image.paste("#7d8a63", (0, 0, width, height), mask)
    draw = ImageDraw.Draw(image)

    def xy(x, y):
        return round((x-WEST)*u), round((NORTH-y)*v)

    def fill(g, color):
        for p in polygons(g):
            draw.polygon([xy(x, y) for x, y in p.exterior.coords], fill=color)

    def stroke(row, start, w, ink):
        line = [xy(x, y) for x, y in zip(row[start::2], row[start+1::2])]
        draw.line(line, fill=ink, width=max(1, round(w*u)), joint="curve")

    for a, park in parks:
        mall = a["typelong"].startswith("Malls") and "Commonwealth" not in a["site_name"]
        fill(park, "#8d9280" if mall else "#6f8b4b")
    # Walk already draws the Charles. Keep the road over the dam dry.
    dam = box(10600, -3900, 11330, -3250)
    fill(water.difference(river).intersection(dam), "#6f7173")
    for p in polygons(water.difference(river).difference(dam)):
        if p.area > 1500:
            fill(p, "#5b8599")
    for path in strokes["paths"]:
        stroke(path, 2, path[0], "#aaa9a9" if path[1] else "#c8c7c8")
    for road in strokes["roads"]:
        if road[1] > 0:
            stroke(road, 5, road[0] + 2*road[1], "#ccc8c8")
    for road in strokes["roads"]:
        stroke(road, 5, road[0], "#575b5f")
    for cross in strokes["crossings"]:
        stroke(cross, 1, cross[0], "#a8a9a3")
    for road in strokes["roads"]:
        if road[1] < 0:
            stroke(road, 5, road[0]+5, "#aaa9a7")
            stroke(road, 5, road[0], "#66676b")
    # Measured paving and turf can cover older campus walks. Fade the
    # narrow pitch stripes in proportion to pixel coverage.
    draw = ImageDraw.Draw(image, "RGBA")
    for ink, w, *points in strokes["grounds"]:
        line = [xy(x, y) for x, y in zip(points[::2], points[1::2])]
        if w == 0:
            draw.polygon(line, fill=ink)
        else:
            tone = ink if w>=2 else ink + f"{round(255*w*u):02x}"
            draw.line(line, fill=tone, width=max(1,round(w*u)), joint="curve")
    return image.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)


def write(folder, roads, paths, crossings):
    data = json.loads(gzip.decompress((ROOT / "walk/boston.json.gz").read_bytes()))
    strokes = {"roads": roads, "paths": paths, "crossings": crossings, "grounds": grounds()}
    image = paint(folder, data, strokes)
    ground = ROOT / "walk/boston-ground.webp"
    packed = ROOT / "walk/boston-streets.json.gz"
    image.save(ground, quality=65, method=6)
    raw = json.dumps(strokes, separators=(",", ":")).encode()
    packed.write_bytes(gzip.compress(raw, 9, mtime=0))
    print(len(roads), "streets,", len(paths), "paths,", len(crossings), "crossings")
    print(packed.stat().st_size//1024, "KiB strokes,", ground.stat().st_size//1024, "KiB map")


def profile(a, x, y):
    """Approximate width, apron and lane layout of one mapped carriageway.

    Negative lane counts indicate a yellow divider. Skip lane paint where
    the classification can't distinguish a one-way from a two-way street.
    """
    name = a["ST_NAME_STD"] or ""
    road_class = a["ROAD_CLASS"]
    if road_class == "7" or "TUNNEL" in name:
        return None
    if road_class in ("1", "2"):
        # Big Dig and the covered stretch through the Prudential complex.
        if (x > 12000 and y < -5100) or (7340 < x < 9130 and y < -10800):
            return None
        return (24, 0, 1) if road_class == "2" else (47, 0, 3)
    # Both directions of the Bowker Overpass above Commonwealth and
    # the Pike. A negative apron draws the upper carriageway last.
    if name == "CHARLESGATE" and 5330 < x < 5400 and -11070 < y < -10135:
        return 28, -1, 2
    if "RAMP" in name or "CONNECTOR" in name or "TOLL PLAZA" in name:
        return 21, 0, 1
    if "ALLEY" in name or name == "BACK STREET":
        return 14, 0, 1
    if "STORROW" in name or name in ("DAVID G MUGAR WAY", "SOLDIERS FIELD ROAD"):
        return 28, 0, 2
    if name == "COMMONWEALTH AVENUE":
        if road_class == "5":
            return 23, 6, 1
        return (38, 11, 2) if x > 6100 else (38, 8, 3)
    if name == "BOYLSTON STREET" and 7200 < x < 11200:
        if 8210 < x < 9423:  # Protected lane, loading bays and the marathon finish.
            return 50, 26, 0
        return 50, 18, 3
    if name == "MASSACHUSETTS AVENUE":
        return 54, 11, -4
    if name == "BEACON STREET" and 5300 < x < 11300:
        return 38, 8, 2
    if name in ("NEWBURY STREET", "MARLBOROUGH STREET"):
        return 34, 10, 1
    if name == "NORTH HARVARD STREET":
        return 40, 7, -2
    if road_class == "3":
        return 41, 8, 0
    if road_class == "4":
        return 34, 7, 0
    if a["POST_TYPE"] in ("CT", "PL"):
        return 18, 4, 0
    return 25, 6, 0


def curb_width(curbs, line, fallback):
    """Probe both sides of a segment away from corners. Ignore cuts
    through a median, another street or a gap in one side of the survey.
    """
    if line.length < 45:
        return fallback
    widths = []
    for f in (.2, .5, .8):
        station = line.length * f
        a, b = (line.interpolate(station + t) for t in (-5, 5))
        length = a.distance(b)
        if length < 6:
            continue
        normal = np.array((a.y - b.y, b.x - a.x)) / length
        center = np.array(line.interpolate(station).coords[0])
        probe = LineString((center - 50*normal, center + 50*normal))
        cuts = shapely.intersection(curbs.geometries.take(curbs.query(probe)), probe)
        distances = (shapely.get_coordinates(cuts) - center) @ normal
        if not np.any(distances > 0) or not np.any(distances < 0):
            continue
        left = min(distances[distances > 0])
        right = -max(distances[distances < 0])
        width = left + right
        if min(left, right) > .29*width and max(12, .58*fallback) <= width <= min(79, 1.67*fallback):
            widths.append(width)
    return round(float(np.median(widths))) if widths else fallback


def network(rows, land, curbs):
    # Route numbers and street names can both have a feature. Keep one
    # polyline for each physical base segment, preferring its local name.
    base = {}
    for row in rows:
        a = row["attributes"]
        if a["MUNI_L"] not in ("BOSTON", "BROOKLINE"):
            continue
        key = a["BASESEG_ID"]
        if key not in base or a["PRE_TYPE"] != "ROUTE":
            base[key] = row

    roads = []
    ends = defaultdict(list)
    for row in base.values():
        for points in lines(row):
            line = LineString(np.asarray(points).reshape(-1, 2))
            if not land.intersects(line):
                continue
            mid = line.interpolate(.5, normalized=True)
            dims = profile(row["attributes"], mid.x, mid.y)
            if dims is None:
                continue
            width, apron, lanes = dims
            section = approach(row["attributes"])
            if section:
                width, lanes, adjusted = section
                apron = 0
                points = adjusted or points
            elif apron > 0 or (apron == 0 and lanes == 2):
                width = curb_width(curbs, line, width)
            # Mark only lanes that fit in the painted road.
            if width < abs(lanes) * 9:
                lanes = 0
            r = [width, apron, lanes, 0, 0, *points]
            roads.append(r)
            for p, k in ((points[:2], 3), (points[-2:], 4)):
                ends[tuple(p)].append((r, k))
    for junction in ends.values():
        if len(junction) < 3:
            continue
        for r, k in junction:
            if r[1] < 0:
                continue
            r[k] = max((q[0] for q, _ in junction if r is not q), default=0)//2 + 13
    return roads


def land_mask(data):
    """Only retain strokes close enough to reach the displayed mesh."""
    points = np.asarray(data["points"]).reshape(-1, 3)[:, :2]
    indices = np.asarray(data["tris"]).reshape(-1, 3)
    land = shapely.union_all(shapely.polygons(points[indices])).buffer(80)
    shapely.prepare(land)
    return land


def crossing(line, curbs):
    """The network reaches sidewalk centerlines. Paint between the two
    curb intersections where both ends are identifiable."""
    hits = shapely.intersection(curbs.geometries.take(curbs.query(line)), line)
    cuts = sorted(line.project(shapely.Point(q)) for q in shapely.get_coordinates(hits))
    if len(cuts) >= 2 and cuts[0] < .33*line.length and cuts[-1] > .67*line.length:
        line = substring(line, cuts[0], cuts[-1])
    return np.rint(np.asarray(line.coords)).astype(int).ravel().tolist()


def walks(rows, land, curbs):
    """Keep mapped sidewalks, park / private paths and marked crossings
    distinct. A survey centerline does not establish pedestrian access.
    """
    paths, crossings = [], []
    for row in rows:
        kind = row["attributes"]["type"]
        if kind not in ("SWALK-CL", "PWALK-CL", "CWALK-CL"):
            continue
        for points in lines(row, 1.2):
            path = LineString(np.asarray(points).reshape(-1, 2))
            if not land.intersects(path):
                continue
            if kind == "CWALK-CL":
                if path.length > 8:
                    crossings.append([10, *crossing(path,curbs)])
            elif kind == "SWALK-CL":
                paths.append([10, 0, *points])
            elif path.length > 9:
                paths.append([6, 1, *points])
    return paths, crossings


def streets(folder):
    def load(name):
        return json.loads((folder / name).read_text())
    data = json.loads(gzip.decompress((ROOT / "walk/boston.json.gz").read_bytes()))
    land = land_mask(data)
    curbs = shapely.STRtree([LineString([(x-OX,y-OY) for x,y in path])
                            for f in load("curbs.json") for path in f["geometry"]["paths"] if len(path) > 1])
    roads = network(load("roads.json"), land, curbs)
    paths, crossings = walks(load("walks.json"), land, curbs)
    return roads, paths, crossings


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    write(folder, *streets(folder))
