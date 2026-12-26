"""Build the closed race circuit from the December 2026 Open Cambridge snapshot.

Run python3 walk/circuit-route.py [--check] with the project requirements.
The local origin is (761000, 2963000) in EPSG:2249. All positions, distances
and widths are US survey feet. This is a fictional closed course. Direction
codes do not establish legal turns, public access or present traffic conditions.
"""

import argparse
from collections import Counter
import gzip
import json
import math
from pathlib import Path
import sys

import numpy as np
import shapely as sh

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import streets

# Zero-based paths in streets.json.gz. Negative means reversed vertex order.
MASS_AVE = [
    -1190, -221, -220, -1722, -1721, -1720, -1719, -50, -49, -48, -47, -46,
    -1718, -2597, -56, -45, -901, -916, -2591, -1716, -1715, -1714, -1713,
    -1712, -2443, -294, -1711, -2061,
]
MEMORIAL = [
    869, 1904, 1903, 1906, 2080, 870, 936, 2498, 2497, 2492, 1867, 874,
    2141, 1196, 222, 770, 223, 682, 2087, 684, 771, 772, 773, 774,
]
PARKWAY = [2030, 2113, 1464, 1465, 1466, 1467, 508, 507, 1468, 2424, 1927, 1929]
CONCORD_GARDEN = [
    -1930, -1225, -1080, -1079, -1078, -1077, -1076, -2450, -1387, -988,
    -749, -748, -747, -1156, -746, -557, -558, -559, -562, -390, -561,
    -389, -552, -2085, -388, -663, -1731,
]
HARVARD = [
    -1730, 823, 2247, 242, -2016, -1764, -1763, -1762, -1761, -1760, -1759,
    -1758, -1757, -1756, -2476, -2475,
]
CIRCUIT = MASS_AVE + MEMORIAL + PARKWAY + CONCORD_GARDEN + HARVARD


def segments(paths):
    """Check shape identity, direction and both ends of every original join."""
    archive = streets.source(HERE.parent / "sources", "TRANS_Centerlines", False)
    source = streets.read(archive, ["Street", "Direction"], Counter())
    rows = [(r, line) for r, shape in source if r.Street.strip() for line in streets.lines(shape)]
    if len(CIRCUIT) != len(set(map(abs, CIRCUIT))) or len(rows) != len(paths):
        raise ValueError("Check the route and the street snapshot")
    # See https://www.cambridgema.gov/gis/gisdatadictionary/trans/trans_centerlines
    # Six direction fields are empty. The City truck restriction is separate.
    unknown = set()
    result = {}
    previous = paths[abs(CIRCUIT[-1])][3 if CIRCUIT[-1] < 0 else 4]
    for i in CIRCUIT:
        name, xy, _, u, v = paths[abs(i)]
        record, line = rows[abs(i)]
        if record.Street != name or streets.flatline(line) != xy:
            raise ValueError(f"Centerline mismatch at {i}")
        if not record.Direction:
            unknown.add(abs(i))
        elif int(record.Direction) * i < 0:
            raise ValueError(f"Reversed one-way centerline at {i}")
        points = [(x / 10, y / 10) for x, y in zip(xy[::2], xy[1::2])]
        if i < 0:
            points.reverse()
            u, v = v, u
        if previous != u:
            raise ValueError(f"Disconnected node at {i}")
        result[i] = points
        previous = v
    if unknown != {2475, 2476, 2492, 2497, 2591, 2597}:
        raise ValueError("Review direction changes")
    for i, j in zip(CIRCUIT, CIRCUIT[1:] + CIRCUIT[:1]):
        if result[i][-1] != result[j][0]:
            raise ValueError(f"Centerline gap between {i} and {j}")
    return result


def cumulative(points):
    out = [0.]
    for a, b in zip(points, points[1:]):
        out.append(out[-1] + math.dist(a, b))
    return out


def split(points, start):
    dist = cumulative(points)
    for i in range(1, len(points)):
        if dist[i] >= start:
            t = (start - dist[i - 1]) / (dist[i] - dist[i - 1])
            p = tuple(a + (b - a) * t for a, b in zip(points[i - 1], points[i]))
            return points[:i] + [p], [p] + points[i:]
    raise ValueError(start)


def route(paths, parts):
    # Put the grid 100 feet past Putnam Square. Only this edge appears in
    # two legs, once on either side of the finish. Both leg indices inclusive.
    start = CIRCUIT[0]
    finish, depart = split(parts[start], 100)
    points, legs = [depart[0]], []
    for i in CIRCUIT + [start]:
        name = paths[abs(i)][0]
        edge = parts[i] if i != start else (finish if legs else depart)
        if points[-1] != edge[0]:
            raise ValueError(f"Discontinuous racing line at {i}")
        if not legs or name != legs[-1]["name"]:
            legs.append(dict(name=name, start=len(points) - 1, paths=[]))
        legs[-1]["paths"].append(i)
        points.extend(edge[1:])
        legs[-1]["end"] = len(points) - 1
    points = [[round(x, 3), round(y, 3)] for x, y in points]
    if not sh.LineString(points).is_ring or any(a == b for a, b in zip(points, points[1:])):
        raise ValueError("The course must be a single closed loop")
    dist = cumulative(points)
    for leg in legs:
        leg["s"] = round(dist[leg["start"]], 3)
        leg["length"] = round(dist[leg["end"]] - dist[leg["start"]], 3)
    return dict(points=points, legs=legs, length=round(dist[-1], 3))


# Fitted against City road polygons and the Cambridge_2026 aerial layer.
# https://gisserver.cambridgema.gov/arcgis/rest/services/Images/Cambridge_2026/MapServer
# The selected positions approximate the paved turns. They are separate from
# the street graph. No surveyed lane center coordinates are implied.
def fit(t):
    # Fitted vertices in the same local US survey feet as the source lines.
    # Some street centerlines represent both sides of a divided road. Others
    # pass straight through the center of a rotary or under a bridge. Route
    # through the corresponding pavement, preserving the sequence of links.

    # The surface turn beside the Harvard Bridge uses the westbound on-ramp.
    t[-2061] = [t[-2061][0], (5172, -7282), (5207, -7394), (5223, -7438), (5231, -7464),
                (5233, -7476), (5231, -7485), (5226, -7493)]
    t[869] = [t[-2061][-1], (5217, -7499), (5175, -7518), (4901, -7643), (4856, -7663),
              (4780, -7699), t[869][-1]]

    # Keep the right deck through the divided Reid Overpass above the rotary.
    t[2497] = [t[2497][0], (959, -8898), (893, -8884), (844, -8871), (782, -8851),
               (709, -8829), (656, -8806), (594, -8779), (544, -8750), (505, -8724),
               (474, -8704), (420, -8664), (351, -8613), (291, -8569), (204, -8504),
               (65, -8402), (-124, -8261), (-224, -8185), t[2497][-1]]

    # The right fork turns toward the northbound carriageway before the
    # intersection represented by node 929. Do not enter Eliot Bridge.
    t[774] = [pt for pt in t[774] if pt[0] > -5600] + [
        (-5650, -1572), (-5721, -1641), (-5765, -1686), (-5810, -1720), (-5860, -1745),
        (-5917, -1758), (-5960, -1761), (-6000, -1757), (-6038, -1748)]
    t[2030] = [t[774][-1], (-6079, -1733), (-6117, -1716), (-6160, -1692), (-6198, -1662),
               (-6283, -1589), (-6369, -1516), (-6412, -1481), (-6456, -1448),
               (-6502, -1415), (-6551, -1386), (-6600, -1361), (-6655, -1336),
               (-6709, -1319), (-6776, -1304), (-6861, -1269), (-6941, -1234), t[2030][-1]]

    # Northbound lanes from Mt Auburn to Brattle. The original line crosses
    # the planted median. Then take the first exit of the Concord Ave rotary.
    t[2113] = [t[2113][0], (-7063, -1169), (-7096, -1134), (-7170, -1107), (-7244, -1075), (-7316, -1039),
               (-7383, -1000), (-7449, -958), (-7514, -913), (-7575, -865), (-7635, -813),
               (-7692, -758), (-7745, -698)]
    t[1464] = [t[2113][-1], (-7803, -643)] + t[1464][2:]
    t[1929] = t[1929][:6] + [(-7883, 2880), (-7874, 2931), (-7861, 2987), (-7846, 3030),
                             (-7832, 3057), (-7815, 3079), (-7795, 3097)]
    t[-1930] = [t[1929][-1], (-7773, 3110), (-7755, 3116), (-7737, 3119), (-7710, 3120),
                (-7685, 3114), (-7653, 3100)] + t[-1930][-3:]

    # Refuge islands on Concord and the west end of the Common.
    t[-1225] = t[-1225][:2] + [(-7390, 2943), (-7338, 2907), (-7299, 2884), (-7275, 2870)]
    t[-1080] = [t[-1225][-1], (-7222, 2838.4), (-7167, 2814)] + t[-1080][-2:]
    t[-562] = t[-562][:-1] + [(-3199, 140), (-3182, 126), (-3167, 109)]
    t[-390] = [t[-562][-1], (-3140, 72)] + t[-390][2:]

    # The southbound direction at Harvard Square swings west of the station.
    # Traffic east toward Putnam follows Brattle and Mt Auburn. The short
    # Mass Ave link on the other side of the station goes the opposite way.
    t[-1730] = t[-1730][:-2] + [(-1984, -1654)]
    t[823] = [t[-1730][-1], (-2033, -1669), (-2096, -1679), t[823][-1]]
    # Keep right of the pedestrian island near Linden.
    t[-1762] = t[-1762][:2] + [(-1696, -2224), (-1630, -2257), (-1585, -2281), (-1570, -2288)]
    t[-1761] = [t[-1762][-1], (-1518, -2315)]
    t[-1760] = [t[-1761][-1]] + t[-1760][2:]
    return t


def pavement(city, track):
    """Close sub-foot seams where City paving polygons meet, then remove islands."""
    region = sh.LineString(track["points"]).envelope.buffer(60)
    sh.prepare(region)

    def ring(a):
        return np.asarray(a).reshape(-1, 2) / 10

    def layer(name):
        area = []
        for p in city[name]:
            shell = sh.Polygon(ring(p[0]), [ring(a) for a in p[1:]])
            if region.intersects(shell):
                area.append(shell if shell.is_valid else sh.make_valid(shell))
        return sh.union_all(area)

    # A 0.36 ft pavement seam crosses the Reid approach. Close gaps only in
    # the road layer, before removing even the smallest mapped refuge islands.
    road = layer("roads").buffer(0.35, quad_segs=4).buffer(-0.35, quad_segs=4)
    return road.difference(layer("islands"))


def widths(city, track):
    """Normal distances from the fitted line to the first pavement boundary."""
    area = pavement(city, track)
    line = sh.LineString(track["points"])
    if not area.covers(line.buffer(6)):
        raise ValueError("Revisit the road alignment to keep six feet clear on each side")
    points = np.asarray(track["points"])
    dist = np.asarray(cumulative(points))
    step, cap = 10, 22
    # Include the approach and exit of each ten-foot interval, including
    # the end of the previous lap at the start. Sample every foot so short
    # refuge islands and divider noses cannot hide between stations.
    stations = np.arange(-step, dist[-1] + step)

    def at(t):
        t = t % dist[-1]
        return np.column_stack([np.interp(t, dist, a) for a in points.T])

    origin = at(stations)
    delta = at(stations + 18) - at(stations - 18)
    normal = delta[:, ::-1] * [1, -1] / np.linalg.norm(delta, axis=1)[:, None]

    # Index short boundary segments so each probe visits only nearby edges.
    lines = sh.get_parts(area.boundary)
    coords, idx = sh.get_coordinates(lines, return_index=True)
    same_line = idx[:-1] == idx[1:]
    edges = sh.linestrings(np.stack([coords[:-1], coords[1:]], axis=1)[same_line])
    tree = sh.STRtree(edges)
    ends = []
    for sign in (-1, 1):
        rays = sh.linestrings(np.stack([origin, origin + sign * cap * normal], axis=1))
        i, j = tree.query(rays, predicate="intersects")
        hits = sh.intersection(rays[i], edges[j])
        distances = np.full(len(origin), float(cap))
        np.minimum.at(distances, i, sh.distance(sh.points(origin[i]), hits))
        spans = np.lib.stride_tricks.sliding_window_view(distances, 2 * step + 1)
        minimum = spans[::step].min(axis=1)
        ends.append(np.floor(minimum * 10) / 10)
    # Pairs are [left, right] at stations 0, 10, ... strictly before the end.
    # Use the minimum clearance within ten feet in either direction to
    # account for the overhang of the car and interpolation between samples.
    # The last interval wraps back to 0 and is usually shorter than 10 ft.
    track.update(clearanceStep=step, clearance=np.column_stack(ends).tolist())
    return track


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check the saved course without writing")
    args = parser.parse_args()
    with gzip.open(HERE / "streets.json.gz") as f:
        city = json.load(f)
    parts = segments(city["paths"])
    track = widths(city, route(city["paths"], fit(parts)))
    payload = json.dumps(track, separators=(",", ":"), allow_nan=False) + "\n"
    destination = HERE / "circuit-route.json"
    if args.check:
        if destination.read_text() != payload:
            raise SystemExit("Regenerate walk/circuit-route.json")
    else:
        destination.write_text(payload)
    print(f"{len(CIRCUIT)} centerlines, {track['length']} feet, {len(track['clearance'])} width samples")


if __name__ == "__main__":
    main()
