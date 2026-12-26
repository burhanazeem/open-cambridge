"""Fit illustrative movement to the pinned street and path snapshots.

Distances are local US survey feet. None of the resulting routes or
spectator positions imply real activity, occupancy or accessibility.
Run with --check to compare a fresh build against the checked-in sample.
"""

from pathlib import Path
import gzip
import json
import math
import random
import hashlib
import argparse

import numpy as np
import shapely as g
from shapely.ops import substring

HERE = Path(__file__).resolve().parent


def ring(xy):
    return np.reshape(xy, (-1, 2)) * 0.1


def build():
    inputs = {}

    def read(name):
        data = (HERE / name).read_bytes()
        inputs[name] = hashlib.sha256(data).hexdigest()
        return json.loads(gzip.decompress(data) if data[:2] == b"\x1f\x8b" else data)

    street = read("streets.json.gz")
    park = read("memorial-park.json")
    paths = read("memorial-paths.json")
    avenue = read("avenue-life.json")
    west = read("circuit-west.json")
    transit = read("avenue-transit.json")
    circuit = read("circuit-route.json")
    buildings = read("sites.dat")["B"]
    fences = read("memorial-fences.json")
    bike = g.LineString([xy[:2] for xy in paths["bikePath"]])
    river = g.LineString(read("memorial-route.json"))
    race = g.LineString(circuit["points"])
    back = substring(race, circuit["legs"][2]["s"], race.length)
    mass = g.line_merge(
        g.MultiLineString([ring(p) for name, p, *_ in street["paths"] if name == "Massachusetts Ave"])
    )
    zone = g.union_all([mass, back, bike, river]).buffer(83)
    g.prepare(zone)

    def pavement(kind):
        for rings in street[kind]:
            r = rings[0]
            bounds = g.box(min(r[::2]) * 0.1, min(r[1::2]) * 0.1, max(r[::2]) * 0.1, max(r[1::2]) * 0.1)
            if zone.intersects(bounds):
                yield g.Polygon(ring(r), [ring(h) for h in rings[1:]]).buffer(0).intersection(zone)

    # Reserve both curb faces, facade relief, fixtures and adjacent access points.
    blocks = []
    for _, _, kind, polys, *_ in buildings:
        if kind not in ("BLDG", "OUTBLDG"):
            continue
        for r, *_ in polys:
            if zone.intersects(
                g.box(min(r[::2]) * 0.1, min(r[1::2]) * 0.1, max(r[::2]) * 0.1, max(r[1::2]) * 0.1)
            ):
                blocks.append(g.Polygon(ring(r)).buffer(4))
    for items, d in [
        (street["lights"], 2.3),
        (street["trees"], 2.8),
        (park["trees"] + park["illustrative"], 3),
        (park["lamps"], 2.5),
        (park["benches"], 5.4),
        (west["lamps"], 2.3),
    ]:
        for x, y, *_ in items:
            if g.contains_xy(zone, x / 10, y / 10):
                blocks.append(g.Point(x / 10, y / 10).buffer(d, quad_segs=4))
    blocks.extend(g.Point(x, y).buffer(3) for x, y, *_ in west["canopy"])
    for k, x, y, info, *_ in avenue["fixtures"] + west["fixtures"] + read("furniture.json"):
        if k == "signal":
            _, x, y, *_ = info
        blocks.append(g.Point(x / 10, y / 10).buffer(dict(bench=5.1, rack=3.6, ramp=3).get(k, 2.4)))
    for _, x, y, angle, w, d, *_ in transit["roofs"]:
        u, v = math.cos(angle), math.sin(angle)
        blocks.append(
            g.Polygon(
                [
                    (x + t * w * u + s * d * v, y + t * w * v - s * d * u)
                    for t, s in [(-0.5, 0.5), (0.5, 0.5), (0.5, -0.5), (-0.5, -0.5)]
                ]
            ).buffer(2)
        )
    blocks.extend(g.Point(x, y).buffer(3) for _, x, y, *_ in transit["poles"])
    blocks.extend(g.LineString(ring(p)).buffer(2.2) for _, _, _, p in fences)
    subway = read("../data/central-transit.json")
    blocks.extend(g.Polygon(f["ring"]).buffer(2) for f in subway["headhouses"] + subway["shelters"])
    # Avoid the illustrated stations, campus steps, bridge approaches and signal gantries.
    blocks.extend(
        g.Point(x, y).buffer(d)
        for x, y, d in [
            (-2294, -1704, 19),
            (-2322, -1712, 14),
            (5062, -6849, 48),
            (-1430, -3201, 44),
            (-2810, -2988, 65),
            (-1108, -5844, 10),
            (-1075, -4986, 65),
            (-1041, -6020, 65),
            (-5790, -1844, 75),
        ]
    )
    blocks.extend(g.Point(paths["bikePath"][i][:2]).buffer(36) for i in (0, -1))
    for a, b in paths["crossings"]:
        blocks.append(substring(bike, a, b).buffer(32))
    # Keep clear of the portals and parapets at Longfellow and Harvard.
    blocks.append(substring(river, 0, 480).buffer(64))
    blocks.append(substring(river, 3900, 4880).buffer(61))
    # Projecting storefront trim on the west return in circuit-west.mjs.
    blocks.append(g.LineString([(-2132.16, -1707.58), (-2189.13, -1719.78)]).buffer(3))
    blocks.append(race.buffer(9))
    blocks.append(river.buffer(12))
    blocks.extend(g.Point(a, b).buffer(3.3) for a, b, _ in avenue["people"])
    obstacles = g.STRtree(blocks)
    roads = g.STRtree(list(pavement("roads")))
    rng = random.Random(17156)
    routes, lines = [], []

    def parts(poly):
        return [s for s in g.get_parts(poly) if s.geom_type == "LineString"]

    def select(surface, guide, offsets, region, step, minimum, base, role, opening=0, end=None):
        # Try parallel lines on clear pavement, keeping the longest natural runs.
        # The base height matches the corresponding material in the viewer.
        # A second pass on the avenue uses a wider gap to avoid parallel crowds.
        for a in np.arange(opening, end or guide.length, step):
            axis = substring(guide, a, min(a + step - 4, end or guide.length))
            if axis.length < minimum:
                continue
            band = axis.buffer(max(abs(i) for i in offsets) + 4)
            stop = [s for s in lines if s.intersects(band)]
            nearby = list(obstacles.geometries.take(obstacles.query(band, predicate="intersects")))
            nearby.extend(s.buffer(3.8) for s in stop)
            nearby.extend(
                s.buffer(1.25) for s in roads.geometries.take(roads.query(band, predicate="intersects"))
            )
            free = (
                band
                if surface is None
                else g.union_all(surface.geometries.take(surface.query(band))).intersection(band)
            )
            if free.is_empty:
                continue
            free = free.difference(g.union_all(nearby))
            for n in range(2 if region == "avenue" else 1):
                best = None
                for d in offsets:
                    lane = axis.offset_curve(d, quad_segs=4).intersection(free)
                    for run in parts(lane):
                        if run.length >= minimum and (best is None or run.length > best.length):
                            best = run
                if not best:
                    break
                run = substring(best, 2, best.length - 2)
                xy = np.rint(g.get_coordinates(run.simplify(0.09 if base == 0.5 else 0.17)) * 10).astype(
                    int
                )
                saved = g.LineString(xy * 0.1)
                if saved.distance(bike) < 4.03 or saved.distance(river) < 11.6:
                    break
                if saved.distance(race) < 9.0:
                    break
                kind = rng.choice(role)
                lines.append(saved)
                routes.append([region, kind, base, xy.flatten().tolist()])
                free = free.difference(saved.buffer(15))

    # Riders use the outer part of the oncoming side on the wide stretches.
    # The narrowest trail sections have no cyclists here. A tire must fit on
    # the path and the whole bike must clear the playable line.
    bicycle = g.STRtree([bike.buffer(5.4)])
    select(bicycle, bike, [4.27], "memorial", 1200, 530, 0.5, ["bike"], 95, 1140)
    select(bicycle, bike, [4.22], "memorial", 1650, 540, 0.5, ["bike"], 1818, 8600)
    select(bicycle, bike, [4.22], "memorial", 1360, 550, 0.5, ["bike"], 13100, 17400)
    # Separate pedestrian promenade, including the section at MIT.
    pads = []
    for concrete, holes, pts in paths["paving"]:
        if concrete:
            continue
        seq = np.split(np.reshape(pts, (-1, 3))[:, :2] * 0.1, holes)
        pads.append(g.Polygon(seq[0], seq[1:]).buffer(0))
    select(
        g.STRtree(list(g.get_parts(g.union_all(pads).buffer(-1.88)))),
        bike,
        range(11, 53, 2),
        "memorial",
        209,
        49,
        0.423,
        ["walk", "jog", "jog", "walk"],
        1600,
        10500,
    )
    # Waterside walks through the park by the boathouses.
    select(
        g.STRtree(list(g.get_parts(g.union_all(pads).buffer(-1.28)))),
        bike,
        range(13, 87, 3),
        "memorial",
        147,
        34,
        0.423,
        ["walk", "walk", "jog"],
        8800,
        12400,
    )
    # Worn shoulder of the rendered narrow Riverbend track.
    select(None, bike, [4.32], "memorial", 267, 70, 0.359, ["walk", "jog"], 17580, 20240)
    walks = g.union_all(list(pavement("walks"))).buffer(-1.45)
    reserve = bike.buffer(6.5)
    sidewalks = g.STRtree(list(g.get_parts(walks.difference(reserve))))
    select(sidewalks, bike, range(9, 48, 2), "memorial", 157, 44, 0.447, ["walk"], 8200, 12500)
    select(sidewalks, river, range(-15, -50, -2), "memorial", 198, 45, 0.447, ["walk", "walk", "jog"])
    for sign in (-1, 1):
        for guide in g.get_parts(mass):
            select(
                sidewalks, guide, range(sign * 16, sign * 56, sign * 2), "avenue", 115, 24, 0.39, ["walk"]
            )
        select(
            sidewalks,
            back,
            range(sign * 15, sign * 56, sign * 2),
            "west",
            224,
            55,
            0.39,
            ["walk", "walk", "jog"],
        )

    # Check again after simplifying and snapping coordinates to tenths.
    active = g.STRtree(lines)
    for i, track in enumerate(lines):
        assert track.distance(bike) > 4
        assert track.distance(river) > 11.5
        assert track.distance(race) > 8.5
        assert all(i == j for j in active.query(track, predicate="dwithin", distance=3.5))
    # Small, fictional groups watching the closed circuit. The grid, the
    # denser squares and the university turns get a few clusters each.
    watch = []
    g.prepare(walks)
    for near in [
        18,
        55,
        125,
        225,
        540,
        1420,
        2670,
        3040,
        3185,
        3280,
        3690,
        3985,
        4170,
        4760,
        5940,
        6420,
        6590,
        6780,
        7270,
        24640,
        31900,
        36270,
        37325,
        37790,
        38030,
        38210,
        38480,
        38600,
        38880,
        39040,
        39410,
        40110,
        40830,
        41315,
        41495,
    ]:
        for side in (1, -1):
            if near > 250 and near < 41200 and rng.random() < 0.4:
                continue
            count = rng.randint(3, 5)
            for j in range(17):
                s = near + j * 2.8
                center = race.interpolate(s % race.length)
                d = race.interpolate((s + 5) % race.length)
                angle = math.atan2(d.y - center.y, d.x - center.x)
                heading = angle - side * math.pi / 2
                for gap in [19.5, 22, 24, 26, 28, 30, 32, 34, 36, 39, 42, 45]:
                    x = round(center.x - gap * math.cos(heading), 1)
                    y = round(center.y - gap * math.sin(heading), 1)
                    if not g.contains_xy(walks, x, y):
                        continue
                    pt = g.Point(x, y)
                    if pt.distance(bike) < 8 or pt.distance(river) < 14:
                        continue
                    if roads.query(pt, predicate="dwithin", distance=1.45).size:
                        continue
                    if obstacles.query(pt, predicate="intersects").size:
                        continue
                    if active.query(pt, predicate="dwithin", distance=3.7).size:
                        continue
                    if any((x - p[0]) ** 2 + (y - p[1]) ** 2 < 2.78**2 for p in watch):
                        continue
                    watch.append([x, y, round(heading + rng.uniform(-0.35, 0.35), 3)])
                    count -= 1
                    break
                if not count:
                    break

    print(len(routes), "paths,", len(watch), "circuit spectators")
    return {"inputs": inputs, "routes": routes, "watch": watch}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=HERE / "streetside-life.json")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    content = json.dumps(build(), separators=(",", ":")) + "\n"
    if args.check:
        if args.out.read_text() != content:
            raise SystemExit(f"Regenerate {args.out.name}")
    else:
        args.out.write_text(content)
