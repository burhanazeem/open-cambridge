"""Where a parked car belongs beside the curb, for the cars that Walk draws.

A car normally parks at the curb. Where the City's pavement markings or a raised curb show a bike lane
at the curb, it parks outside the lane instead: in the painted bay if there is one, or 4 feet from the edge of
the lane and its buffer. Beside a lane that runs outside the parked cars, it keeps within the line. The
City's list of separated lanes helps where a lane's edge is mapped as parking, or its paint has a gap.
Used by walk/avenue-life.py and traffic/lanes.py. Coordinates are feet from (761000, 2963000) in EPSG:2249.
"""
import collections, csv, gzip, json, math, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HALF = 4  # feet from the curb, or the edge of a bike lane, to the middle of a parked car
CURBSIDE = 6.5  # a bike symbol nearer the curb than this is in a curbside lane. Most others are 8 feet out or more
REACH = 28  # feet from the curb to look for paint
NEAR = 150  # feet along the street to look for a bike symbol
GAP = 250  # feet along the curb to look for a bike lane past a gap in its paint
BUFFER = 4.5  # feet. Lines closer together than this are a buffer, not a parking bay
HALF_WIDE, HALF_LONG = 3.4, 8  # feet from the middle of a car to its side and its end
BAY = 6, 10.5  # feet across a painted bay
LONG = 15, 30  # feet along a painted bay


def meters():
    """The middle of each metered space on the City's map that is in service, or only paused."""
    from shapely import Polygon
    out = []
    with open(ROOT / "parking/inputs/meters.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["status"] in ("In Service", "Temp Out of Service"):
                v = [float(n) for n in row["outline"].split()]
                p = Polygon([(x - 761000, y - 2963000) for x, y in zip(v[::2], v[1::2])]).buffer(0).centroid
                out.append((p.x, p.y))
    return out


class Curbs:
    def __init__(self):
        sys.path.insert(0, str(ROOT))
        import streets
        from bikes.lanes import paint
        from shapely import LineString, Point, Polygon, STRtree, prepare, union_all
        data = json.loads(gzip.decompress((ROOT / "walk/streets.json.gz").read_bytes()))
        ring = lambda r: list(zip((v / 10 for v in r[::2]), (v / 10 for v in r[1::2])))
        area = lambda name: union_all([Polygon(ring(p[0]), [ring(h) for h in p[1:]]).buffer(0) for p in data[name]])
        road = area("roads").difference(area("islands"))
        self.pavement = road
        prepare(road)
        self.edges = [LineString(pair) for g in getattr(road, "geoms", [road]) for r in (g.exterior, *g.interiors) for pair in zip(r.coords, r.coords[1:])]
        self.edge_tree = STRtree(self.edges)
        # Curbs inside the road, which divide a bike lane from parked cars or traffic.
        curbs = [LineString(pair) for flat in data["curbs"] for pair in zip(ring(flat), ring(flat)[1:]) if math.dist(*pair) > 0.1]
        middles = [c.interpolate(0.5, normalized=True) for c in curbs]
        raised = [c for c, m in zip(curbs, middles) if road.contains(m) and self.edges[self.edge_tree.nearest(m)].distance(m) > 1.5]
        self.raised = STRtree(raised)
        # Metered spaces mapped well out from their own curb.
        self.metered = [p for p in map(Point, meters()) if self.edges[self.edge_tree.nearest(p)].distance(p) > 8.5]
        self.meter_tree = STRtree(self.metered)
        with open(ROOT / "parking/inputs/bike-lanes.csv", encoding="utf-8") as f:
            rows = [(r["street"], [float(v) for v in r["line"].split()], r["type"]) for r in csv.DictReader(f) if r["status"] == "existing"]
        self.separated = STRtree([LineString([(x - 761000, y - 2963000) for x, y in zip(v[::2], v[1::2])]) for _, v, _ in rows])
        # The street of each one at road level. A grade-separated lane is up at the sidewalk.
        self.road_level = [None if kind.startswith("Grade") else name for name, _, kind in rows]
        symbols, bike = paint()
        # A symbol with no lane line beside it is for a road that bikes and cars share.
        lane_lines = STRtree(bike)
        near = lambda tree, p, far: len(tree.query(Point(p), predicate="dwithin", distance=far)) > 0
        symbols = [p for p in symbols if near(lane_lines, p, 5) or near(self.separated, p, 45)]
        paths = [LineString(ring(line)) for _, line, *_ in data["paths"]]
        tree = STRtree(paths)
        self.streets, self.street_tree = [name for name, *_ in data["paths"]], tree

        def street(p):
            """The street a symbol is on. In an intersection, that is the one with the separated lane."""
            at = Point(p)
            beside = {data["paths"][i][0] for i in tree.query(at, predicate="dwithin", distance=45) if 2 < paths[i].project(at) < paths[i].length - 2}
            lanes = [rows[i][0] for i in self.separated.query(at, predicate="dwithin", distance=45) if rows[i][0] in beside]
            return lanes[0] if lanes else data["paths"][tree.nearest(at)][0]
        self.symbols = [(p, street(p)) for p in symbols]
        self.symbol_tree = STRtree([Point(p) for p in symbols])
        # Each straight stretch of paint, and what it marks.
        self.lines = [(LineString(pair), "bike") for line in bike for pair in zip(line.coords, line.coords[1:])]
        ink = []  # every stroke of bike paint, with the dashes and symbols
        source = streets.source(ROOT / "sources", "TRAFFIC_PavementMarkings", False)
        for row, shape in streets.read(source, ["TYPE"], collections.Counter()):
            if row.TYPE in ("PM-BIKE", "PM-BUFFER"):
                ink += [LineString([(x - 761000, y - 2963000) for x, y in (q[:2] for q in part)]) for part in streets.lines(shape) if len(part) > 1]
            if row.TYPE == "PM-PARKING":
                for part in streets.lines(shape):
                    p = [(x - 761000, y - 2963000) for x, y in (q[:2] for q in part)]
                    self.lines += [(LineString(pair), "parking") for pair in zip(p, p[1:]) if math.dist(*pair) > 1]
        self.line_tree = STRtree([line for line, _ in self.lines])
        self.ink = STRtree(ink)

    def across(self, x, y, u, v, far, tree=None):
        """Feet to each road edge, or line of another tree, that a line from x, y toward u, v crosses."""
        from shapely import LineString, Point
        p, probe = Point(x, y), LineString([(x, y), (x + far * u, y + far * v)])
        tree = tree or self.edge_tree
        return sorted(tree.geometries[i].intersection(probe).distance(p) for i in tree.query(probe, predicate="intersects"))

    def paint(self, x, y, u, v):
        """Paint beside a spot on the curb: lines along the street as (feet out, kind), and the ends
        of painted bays as (feet along, feet out to their middle)."""
        from shapely import LineString
        lines, ends = [], []
        probe = LineString([(x, y), (x + REACH * u, y + REACH * v)])
        for i in self.line_tree.query(probe, predicate="dwithin", distance=LONG[1]):
            line, kind = self.lines[i]
            (ax, ay), (bx, by) = [((py - y) * u - (px - x) * v, (px - x) * u + (py - y) * v) for px, py in line.coords]
            if abs(by - ay) < 0.25 * abs(bx - ax):
                # Dashes and joints leave gaps, so accept a line that ends just short.
                if min(ax, bx) < 6 and max(ax, bx) > -6:
                    lines.append((ay + (by - ay) * min(1, max(0, -ax / (bx - ax))), kind))
            elif kind == "parking" and abs(bx - ax) < 0.35 * abs(by - ay) and 4 < abs(by - ay) < 12:
                ends.append(((ax + bx) / 2, (ay + by) / 2))
        return sorted(lines), sorted(ends)

    def beyond_gap(self, x, y, u, v, street):
        """The edge of the curbside bike lane on both sides of a gap in its paint at x, y, or None."""
        found = []
        for way in (1, -1):
            for along in range(10, GAP + 1, 10):
                # Start 10 feet out, since the curb may bend. Skip a corner, where it curves into a side street.
                px, py = x + 10 * u - way * along * v, y + 10 * v + way * along * u
                back, ahead = (next(iter(self.across(px - t * v, py + t * u, -u, -v, 20)), None) for t in (0, 4 * way))
                if back is None or ahead is None or abs(ahead - back) > 0.6:
                    continue
                px, py = px - back * u, py - back * v
                lines = self.paint(px, py, u, v)[0]
                edge = self.lane(px, py, u, v, street, lines, False)
                if edge is not None:
                    found.append((along, edge))
                if edge is not None or any(kind == "bike" and o < 16 for o, kind in lines):
                    break  # a bike lane, at the curb or not
        return min(found)[1] if len(found) == 2 else None

    def lane(self, x, y, u, v, street, lines, gaps=True):
        """Feet from the curb to the outside of a curbside bike lane and its buffer, or None."""
        from shapely import Point
        p, seen = Point(x, y), []
        for i in self.symbol_tree.query(p, predicate="dwithin", distance=NEAR):
            (sx, sy), name = self.symbols[i]
            out = (sx - x) * u + (sy - y) * v
            if name == street and 0 < out < 16:
                seen.append((abs((sy - y) * u - (sx - x) * v), out))
        beside = [o for o, kind in lines if kind == "bike"]
        if min(seen, default=(99,))[0] > 25 and any(a > 6.8 and 4.2 < b - a < 6.5 for a in beside[:1] for b in beside):
            return None  # both lines of a lane outside the parked cars
        if seen:
            near = [out for along, out in seen if along < min(seen)[0] + 25]
            if min(near) > CURBSIDE:
                return None  # the bike lane is outside the parked cars
            # A two-way track has a second row of symbols.
            middle = max(out for out in near if out < min(near) + 6)
            edge = next((o for o, _ in lines if middle + 1 < o < middle + 6), middle + 2.5)
        else:
            listed = self.separated.query(p, predicate="dwithin", distance=45)
            most = 8 if len(listed) else CURBSIDE
            separated = any(self.road_level[i] == street for i in listed)
            edge = next((o for o, kind in lines if kind == "bike" and 3.5 < o < most), None)
            if edge is None and separated:
                # The edge of the lane may be mapped as parking, like the bays outside it.
                parking = [o for o, kind in lines if kind == "parking"]
                bays = [a for a in parking for b in parking if BAY[0] <= b - a <= BAY[1]]
                edge = next((o for o in parking if 3.5 < o < CURBSIDE and any(o + 1 < a < o + BUFFER for a in bays)), None)
            if edge is None and not beside:
                # With no paint, metered spaces mapped well out from the curb show there is a lane inside them.
                near = [(abs((m.y - y) * u - (m.x - x) * v), (m.x - x) * u + (m.y - y) * v) for m in (self.metered[i] for i in self.meter_tree.query(p, predicate="dwithin", distance=70))]
                out = min(((along, out) for along, out in near if 0 < out < 18), default=(0, 0))[1]
                if out > 8.5:
                    return out - HALF
            if edge is None and separated and gaps and not any(o < 16 for o in beside):
                return self.beyond_gap(x, y, u, v, street)
        if edge is not None:
            for o, _ in lines:
                if edge < o < edge + BUFFER:
                    edge = o
        return edge

    def place(self, x, y, u, v, street):
        """Where a car at x, y belongs, or None to leave it. u, v points from the curb to the middle of
        the street. Returns its place and "bay", "lane" or "curb" for what it was fitted to."""
        back = next(iter(self.across(x, y, -u, -v, 14)), HALF)
        x, y = x - back * u, y - back * v
        lines, ends = self.paint(x, y, u, v)
        wide = next((w for w in self.across(x + u, y + v, u, v, 90) if w > 8), 90)
        ends = [(t, o) for t, o in ends if o < min(REACH - 6, wide / 2)]  # not a bay on the far side
        # Parked against the curb, but clear of it, and of a bike lane that runs outside the parked cars.
        line = next((o for o, kind in lines if kind == "bike" and o > 5), 99)
        out = max(HALF_WIDE, min(back, line - HALF_WIDE - 0.2))
        at_curb = None if abs(out - back) < 0.2 else ((x + out * u, y + out * v), "curb")
        raised = max((o for o in self.across(x, y, u, v, min(16, wide / 2), self.raised) if o > 3.5), default=None)
        if any(o < CURBSIDE for _, o in ends) and not raised:
            return at_curb  # the bays are at the curb
        edge = raised or self.lane(x, y, u, v, street, lines)
        if edge is None and not ends:
            return at_curb if back < CURBSIDE else None
        out, along, why = (edge or 0) + HALF, 0, "lane"
        ends = [(t, o) for t, o in ends if edge is None or abs(o - out) < 6]
        if ends:
            out, why = min(ends, key=lambda e: abs(e[0]))[1], "bay"
            marks = [t for t, o in ends if abs(o - out) < 2]
            along = min(((s + t) / 2 for s, t in zip(marks, marks[1:]) if LONG[0] <= t - s <= LONG[1] and abs(s + t) < LONG[1] + 2), key=abs, default=0)
        else:
            bays = [(a + b) / 2 for a, _ in lines for b, kind in lines if edge - 1 < a < edge + 2 and BAY[0] <= b - a <= BAY[1] and kind == "parking"]
            if bays:
                out, why = bays[0], "bay"
        return (x + out * u - along * v, y + out * v + along * u), why

    def fits(self, x, y, u, v, street):
        """Whether a car at x, y is all on the road, off raised curbs and bike paint, and not in the mouth of a side street."""
        from shapely import Polygon
        car = Polygon([(x + a * -v + b * u, y + a * u + b * v) for a, b in ((HALF_LONG, HALF_WIDE), (HALF_LONG, -HALF_WIDE), (-HALF_LONG, -HALF_WIDE), (-HALF_LONG, HALF_WIDE))])
        mouth = any(self.streets[i] != street for i in self.street_tree.query(car, predicate="dwithin", distance=6))
        inner = car.buffer(-0.4)
        if len(self.raised.query(inner, predicate="intersects")):
            return False
        return self.pavement.contains(inner) and not mouth and not len(self.ink.query(car, predicate="intersects"))

    def fitted(self, x, y, u, v, street):
        """The nearest place out from x, y where a car fits, up to 2 feet, or None. A curb that bends may need it."""
        return next(((x + by * u, y + by * v) for by in (0, 1, 2) if self.fits(x + by * u, y + by * v, u, v, street)), None)

    def room(self, x, y, u, v, street, far):
        """Feet of road left for traffic outside a car at x, y. far says whether cars park across the street."""
        wide = next(iter(self.across(x, y, u, v, 90)), 90)
        cx, cy = x + wide * u, y + wide * v
        edge = self.lane(cx, cy, -u, -v, street, self.paint(cx, cy, -u, -v)[0]) or 0
        return wide - HALF - edge - 2 * HALF * far
