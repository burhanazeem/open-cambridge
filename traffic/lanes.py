"""Where cars drive and park beside each street's center line, for the 3D view.

Measured from the road and island outlines Walk already draws. Positive is to the
right of travel, in feet. The lane itself is estimated: the City maps road edges,
not which part of the road a car uses.
"""
import collections, gzip, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
REACH = 60
USUAL = 6.0, 14.0  # lane and parked car where no road edge is mapped, as on some bridges
# The Red Line runs down the middle of this bridge, with a roadway on each side.
KNOWN = {"Longfellow Bridge": (27.0, 33.0)}


def outlines():
    from shapely.geometry import Polygon
    from shapely.strtree import STRtree
    data = json.loads(gzip.decompress((ROOT / "walk/streets.json.gz").read_bytes()))
    ring = lambda r: [(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)]
    roads = [Polygon(ring(p[0]), [ring(h) for h in p[1:]]).buffer(0) for p in data["roads"]]
    islands = [Polygon(ring(p[0])).buffer(0) for p in data["islands"]]
    return roads, STRtree(roads), islands, STRtree(islands)


def beside(street, one_way, right, left, start):
    """Lane and parking offsets from the road's width right and left of the line.

    start is how far right the road begins, when the line itself is not on a road.
    """
    if street in KNOWN:
        return KNOWN[street]
    if start is not None and start[0]:
        near, wide = start
        return near + min(7, wide / 2), near + max(wide / 2, wide - 4)
    if right + left < 8:
        return USUAL
    if one_way:
        return max(-8.0, min(8.0, (right - left) / 2)), max(0.0, right - 4)
    middle, half = 0.0, right
    if min(right, left) < 10 and right + left >= 20:
        middle, half = (right - left) / 2, (right + left) / 2  # the line is off center here
    drive = half - 8 if half >= 17 else half
    return middle + max(4.5, min(7.0, drive / 2)), middle + max(5.0, half - 4)


def pair(one_way, right, left, start):
    """Outer and inner lane offsets, where the pavement on one side has room for two."""
    if start is not None and start[0]:
        near, wide = start
        wide = min(wide, 24)
        return (near + 0.75 * wide, near + 0.25 * wide) if wide >= 19 else None
    if one_way:
        apart = min(6, (right + left) / 4)
        return ((right - left) / 2 + apart, (right - left) / 2 - apart) if right + left >= 19 else None
    middle, half = (right - left) / 2, min(24, (right + left) / 2)
    return (middle + 0.75 * half, middle + 0.27 * half) if half >= 19 else None


def measure(rows, wide={}):
    """[lane, parked, inner lane or None] for every street row of data.json.

    Only the streets named in wide, with two lanes each way, get an inner lane.
    """
    from shapely.geometry import LineString, Point
    roads, road_tree, islands, island_tree = outlines()
    out = []
    for street, _, _, _, _, _, one_way, flat, *_ in rows:
        line = LineString([(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)])
        seen, both = [], []
        for share in (0.3, 0.5, 0.7):
            a, b = line.interpolate(share * line.length), line.interpolate(share * line.length + 2)
            size = a.distance(b) or 1
            ux, uy = (b.x - a.x) / size, (b.y - a.y) / size

            def road(by):
                p = Point(a.x + uy * by, a.y - ux * by)
                return any(roads[i].covers(p) for i in road_tree.query(p)) and not any(islands[i].covers(p) for i in island_tree.query(p))

            def run(first, step):
                by = first
                while abs(by - first) < REACH and road(by):
                    by += step
                return abs(by - first)

            begin = next((by for by in range(0, 40, 2) if road(by)), None)
            start = None if begin is None else (begin, run(begin, 2))
            if start and begin and start[1] < 9:
                start = None
            right, left = run(0, 2), run(0, -2)
            seen.append(beside(street, one_way, right, left, start))
            both.append(pair(one_way, right, left, start) if wide.get(street, 1) >= 2 else None)
        seen.sort()
        lane, parked = seen[1]
        inner = None
        if all(both):
            lane, inner = sorted(both)[1]
            parked = max(parked, lane)
        out.append([round(lane, 1), round(parked, 1), None if inner is None else round(inner, 1)])
    return out


def face_spaces(features, blocks, project, origin):
    """Sample each whole curb once, then assign each point to its own segment.

    A face ID names only its first centerline. Use the parking study's full chain
    to avoid moving estimates to a nearby parallel road or across an intersection.
    """
    from shapely.geometry import LineString, Point
    chains = {blocks.face_id(n): chain for n, chain in enumerate(blocks.faces)}
    faces = collections.defaultdict(dict)
    for f in features:
        count = round(f["properties"].get("central") or 0)
        if not count:
            continue
        face = f["properties"]["face_id"]
        chain = [i for i, _, _ in chains[face]]
        # Keep track of both sides when checking room beside a bike lane.
        for i in chain:
            faces[blocks.segments[i][0]["ID"]][face] = []
        shape = f["geometry"]
        paths = [shape["coordinates"]] if shape["type"] == "LineString" else shape["coordinates"]
        parts = [LineString([project(*p[:2]) for p in part]) for part in paths if len(part) > 1]
        total = sum(p.length for p in parts)
        for n in range(count):
            left = (n + 0.5) * total / count
            for part in parts:
                if left <= part.length:
                    break
                left -= part.length
            point = part.interpolate(left)
            # The parking centerlines use full state-plane coordinates.
            city = Point(point.x + origin[0], point.y + origin[1])
            segment = min(chain, key=lambda i: blocks.lines[i].distance(city))
            faces[blocks.segments[segment][0]["ID"]][face].append(point)
    return faces


def spaces(rows, ids, project, origin):
    """Curb spaces for each street row, as [feet along, feet right of the center line, ...].

    Counts and curbs come from the parking study. Each count is spaced evenly along its face, then
    each car takes the nearest free metered space within 20 feet. parking/spots.py moves cars out of
    curbside bike lanes. A moved car is left out where it would block traffic. A two-way street's far
    side belongs to the row for the other direction. A one-way street has both sides.
    """
    import sys
    sys.path.insert(0, str(ROOT))
    from parking.build import BlockFaces
    from parking.spots import Curbs, meters
    from parking.streetnames import Streets
    from shapely.geometry import LineString, Point
    from shapely.strtree import STRtree
    features = json.loads((ROOT / "parking/block-faces.geojson").read_text())["features"]
    faces = face_spaces(features, BlockFaces(Streets()), project, origin)
    curbs, metered = Curbs(), meters()
    tree, taken, tally, out = STRtree([Point(p) for p in metered]), set(), collections.Counter(), []
    for row, name in zip(rows, ids):
        flat, found = row[7], []
        line = LineString([(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)])

        def beside(p):
            """Feet along the line and right of it, and the direction right of it."""
            d = line.project(p)
            a, b = line.interpolate(max(0, d - 2)), line.interpolate(min(line.length, d + 2))
            size = a.distance(b) or 1
            u, v = (b.y - a.y) / size, (a.x - b.x) / size
            return d, (p.x - a.x) * u + (p.y - a.y) * v, u, v

        def beyond(p, side):
            """Whether a spot is past the end of the block, or over the center line."""
            d, off, *_ = beside(p)
            return not 1 < d < line.length - 1 or off * side < 1

        for slots in faces[name].values():
            for point in slots:
                d, side, u, v = beside(point)
                if not (6 < abs(side) < 50 and (side > 0 or row[6]) and 12 < d < line.length - 12):
                    continue
                way = -1 if side > 0 else 1  # toward the middle of the street
                u, v = way * u, way * v
                at = line.interpolate(d)
                off = abs(side) - 4  # the middle of a car whose wheels are at the curb
                spot, how = Point(at.x - off * u, at.y - off * v), "curb"
                near = [i for i in tree.query(spot, predicate="dwithin", distance=20) if i not in taken and not beyond(Point(metered[i]), side)]
                if near:
                    best = min(near, key=lambda i: spot.distance(Point(metered[i])))
                    taken.add(best)
                    spot, how = Point(metered[best]), "meter"
                moved = curbs.place(spot.x, spot.y, u, v, row[0])
                if moved:
                    spot, why = Point(moved[0]), moved[1]
                    if beyond(spot, side) or why == "lane" and how == "curb" and curbs.room(spot.x, spot.y, u, v, row[0], len(faces[name]) > 1) < (10 if row[6] else 18):
                        tally["left out: no room beside the bike lane"] += 1
                        continue
                    how += {"bay": ", moved to a painted bay", "lane": ", moved outside a bike lane", "curb": ""}[why]
                spot = curbs.fitted(spot.x, spot.y, u, v, row[0])
                spot = spot and Point(spot)
                if not spot or beyond(spot, side):
                    tally["left out: over a curb, bike paint or a side street"] += 1
                    continue
                d, off, *_ = beside(spot)
                found.append((how[:5] != "meter", round(d), round(off, 1), how))
        kept = []
        for _, d, off, how in sorted(found):
            if any(abs(d - e) < 15 and abs(off - o) < 6 for e, o in kept):
                tally["left out: overlaps another car"] += 1
            else:
                kept.append((d, off))
                tally[how] += 1
        out.append([v for spot in sorted(kept) for v in spot])
    print("curb spaces by source", dict(tally))
    return out
