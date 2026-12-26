"""Estimate on-street parking spaces for every Cambridge block face.

    python3 parking/build.py            rebuild block-faces.csv, block-faces.geojson and summary.json
    python3 parking/build.py --check    rebuild in memory and compare with the shipped files

Reads sources/ and parking/inputs/ only. The method is described in README.md.
Coordinates are EPSG 2249, US survey feet. Side 0 is left of a centerline, side 1 right.
"""
import argparse, collections, csv, io, json, math
from pathlib import Path

HERE = Path(__file__).resolve().parent
SOURCES = HERE.parent / "sources"

# Assumptions that change between the three figures.
SCENARIOS = {
    "low":     dict(space=20, corner=20, crosswalk=5, meters={"In Service"}, wide=False),
    "central": dict(space=18, corner=20, crosswalk=5, meters={"In Service", "Temp Out of Service"}, wide=False),
    "high":    dict(space=17, corner=15, crosswalk=0, meters={"In Service", "Temp Out of Service", "Out of Service"}, wide=True),
}
TOLERANCE = 2           # The last car in a run needs this much less than a full space.
HYDRANT = 10            # Feet each way. Traffic Regulations §14.1(b)(4).
BUS_BEHIND, BUS_AHEAD = 65, 15      # A bus zone around the pole, in the direction of travel.
YES, STRONG = 3, 5         # Tickets per 100 curb feet in three years.
# State parkways, highways and bridges. The City’s schedules and permit parking do not cover them.
STATE = {"Memorial Dr", "Alewife Brook Pkwy", "Fresh Pond Pkwy", "Greenough Blvd", "Monsignor OBrien Hwy", "Concord Tpk",
         "Gerrys Landing Rd", "Gerrys Lndg", "Charlestown Ave", "Soldiers Field Rd", "Alewife T Station Access Rd",
         "Land Blvd", "Cambridge Pkwy", "Terminal Rd", "Acorn Pk"}


def _projection():
    """Massachusetts Mainland Lambert projection, NAD 83, US survey feet."""
    a, f, r = 6378137.0, 1 / 298.257222101, math.radians
    e = math.sqrt(2 * f - f * f)
    p1, p2, p0, l0 = r(41 + 43 / 60), r(42 + 41 / 60), r(41), r(-71.5)
    m = lambda p: math.cos(p) / math.sqrt(1 - (e * math.sin(p)) ** 2)
    t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - e * math.sin(p)) / (1 + e * math.sin(p))) ** (e / 2)
    n = (math.log(m(p1)) - math.log(m(p2))) / (math.log(t(p1)) - math.log(t(p2)))
    big, foot = a * m(p1) / (n * t(p1) ** n), 3937 / 1200
    top = big * t(p0) ** n

    def forward(lon, lat):
        q, th = big * t(r(lat)) ** n, n * (r(lon) - l0)
        return (200000 + q * math.sin(th)) * foot, (750000 + top - q * math.cos(th)) * foot

    def inverse(x, y):
        x, y = x / foot - 200000, y / foot - 750000
        q, th = math.hypot(x, top - y), math.atan2(x, top - y)
        k = (q / big) ** (1 / n)
        p = math.pi / 2 - 2 * math.atan(k)
        for _ in range(6):
            p = math.pi / 2 - 2 * math.atan(k * ((1 - e * math.sin(p)) / (1 + e * math.sin(p))) ** (e / 2))
        return math.degrees(th / n + l0), math.degrees(p)
    return forward, inverse


forward, inverse = _projection()


def table(name):
    with open(HERE / "inputs" / name, encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def line(text):
    values = [float(v) for v in text.split()]
    return list(zip(values[::2], values[1::2]))


def runs(mask):
    import numpy as np
    step = np.diff(np.concatenate([[0], mask.astype(int), [0]]))
    return list(zip(np.flatnonzero(step == 1).tolist(), np.flatnonzero(step == -1).tolist()))


def grow(mask, feet):
    import numpy as np
    out = mask.copy()
    for a, b in runs(mask):
        out[max(0, a - feet):b + feet] = True
    return out


class City:
    """One station per foot of centerline, with flags for the curb on each side."""
    def __init__(self):
        import numpy as np, shapely
        from streetnames import Streets
        self.np, self.shapely = np, shapely
        self.streets = Streets()
        self.segments, self.lengths = self.streets.segments, self.streets.lengths
        self.lines = [shapely.linestrings(p) for _, p in self.segments]
        self.stations()
        self.faces = self.join_sides()
        self.obstructions()
        self.stalls_and_meters()
        self.rules()

    def layer(self, name):
        import shapefile
        from shapely.geometry import shape
        reader = shapefile.Reader(str(SOURCES / f"{name}.shp.zip"))
        for i in range(len(reader)):
            try:
                geometry = reader.shape(i)
            except shapefile.ShapefileException:
                continue                    # a few City rows have no geometry
            if geometry.shapeType and geometry.points:
                yield reader.record(i)["TYPE"], shape(geometry.__geo_interface__)

    def stations(self):
        np, shapely = self.np, self.shapely
        blocks = []
        for i, path in enumerate(self.lines):
            s = np.arange(.5, path.length, 1.)
            if len(s):
                xy = shapely.get_coordinates(shapely.line_interpolate_point(path, s))
                back = shapely.get_coordinates(shapely.line_interpolate_point(path, np.maximum(s - 3, 0)))
                ahead = shapely.get_coordinates(shapely.line_interpolate_point(path, np.minimum(s + 3, path.length)))
                u = ahead - back
                u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
                blocks.append(np.column_stack([np.full(len(s), i), s, xy, -u[:, 1], u[:, 0]]))
        every = np.concatenate(blocks)
        self.segment, self.s, self.xy, self.left = every[:, 0].astype(int), every[:, 1], every[:, 2:4], every[:, 4:6]
        self.first = np.searchsorted(self.segment, np.arange(len(self.lines) + 1))
        self.count = len(every)
        # Road edges: paved road less traffic islands.
        pieces = [(kind, shapely.make_valid(g)) for kind, g in self.layer("BASEMAP_Roads")]
        self.road = shapely.union_all([g for kind, g in pieces if kind != "RD-TRAF-ISLAND"], grid_size=.01).difference(
            shapely.union_all([g for kind, g in pieces if kind == "RD-TRAF-ISLAND"]))
        rings = [shapely.get_coordinates(p) for p in shapely.get_parts(self.road.boundary)]
        edges = np.concatenate([np.stack([c[:-1], c[1:]], 1) for c in rings])
        edges = edges[np.hypot(*(edges[:, 1] - edges[:, 0]).T) > 1e-6]
        tree, reach = shapely.STRtree(shapely.linestrings(edges)), np.full((self.count, 2), np.inf)
        for side, sign in ((0, 1), (1, -1)):
            for a in range(0, self.count, 200000):
                o, d = self.xy[a:a + 200000], self.left[a:a + 200000] * sign
                i, j = tree.query(shapely.linestrings(np.stack([o, o + d * 70], 1)), predicate="intersects")
                e, v = edges[j, 0], edges[j, 1] - edges[j, 0]
                cross = d[i, 0] * v[:, 1] - d[i, 1] * v[:, 0]
                w = e - o[i]
                with np.errstate(divide="ignore", invalid="ignore"):
                    hit = np.where(abs(cross) < 1e-9, np.inf, (w[:, 0] * v[:, 1] - w[:, 1] * v[:, 0]) / cross)
                np.minimum.at(reach[a:a + 200000, side], i, np.where(hit >= -.01, hit, np.inf))
        typical = np.full((len(self.lines), 2), np.nan)
        for i in range(len(self.lines)):
            for side in (0, 1):
                d = reach[self.first[i]:self.first[i + 1], side]
                if np.isfinite(d).any():
                    typical[i, side] = np.median(d[np.isfinite(d)])
        self.width = np.nansum(typical, 1)
        usual = typical[self.segment]
        # A curb exists where the road edge is near its usual place for this block.
        self.edge = np.isfinite(reach) & (reach <= np.nan_to_num(usual) + 9) & (reach >= 3)
        self.out = self.left[:, None, :] * np.array([1, -1])[None, :, None]
        self.curb = self.xy[:, None, :] + self.out * np.nan_to_num(np.where(self.edge, reach, usual))[:, :, None]
        self.curb_tree = shapely.STRtree(shapely.points(self.curb.reshape(-1, 2)))
        outline = shapely.union_all([shapely.Polygon(line(r["outline"])) for r in table("boundary.csv")])
        self.in_city = shapely.contains_xy(outline, self.xy[:, 0], self.xy[:, 1])

    def heading(self, i, end):
        np, path = self.np, self.lines[i]
        a = path.interpolate(path.length if end else 0)
        b = path.interpolate(max(path.length - 25, 0) if end else min(25, path.length))
        u = np.array([b.x - a.x, b.y - a.y])
        return u / max(np.hypot(*u), 1e-6)

    def join_sides(self):
        """Join segment sides through nodes where no other street leaves on that side."""
        np, link, angle = self.np, {}, lambda w: math.atan2(w[1], w[0])
        for legs in self.streets.nodes.values():
            for i, end in legs:
                name, u = self.segments[i][0]["Street"], self.heading(i, end)
                same = [(float(u @ self.heading(j, f)), j, f) for j, f in legs if j != i and self.segments[j][0]["Street"] == name]
                if not same or min(same)[0] > -.6:
                    continue
                _, j, f = min(same)
                v = self.heading(j, f)
                if min((float(self.heading(q, g) @ v), q) for q, g in legs if q != j and self.segments[q][0]["Street"] == name)[1] != i:
                    continue
                turn = (angle(v) - angle(u)) % (2 * math.pi)
                used = {(angle(self.heading(q, g)) - angle(u)) % (2 * math.pi) < turn for q, g in legs if q not in (i, j)}
                for left in {True, False} - used:
                    # Left of a heading away from the node is left of the line at its start and right at its end.
                    link[i, int(left == bool(end)), end] = j, int(left != bool(f)), f
        def follow(i, side, end):
            out, seen = [], {(i, side)}
            while (i, side, end) in link:
                i, side, f = link[i, side, end]
                if (i, side) in seen:
                    break
                seen.add((i, side))
                out.append((i, side, f))
                end = 1 - f
            return out
        done, faces = set(), []
        for i in range(len(self.segments)):
            for side in (0, 1):
                if (i, side) in done:
                    continue
                before, after = follow(i, side, 0), follow(i, side, 1)
                chain = [(j, k, f == 0) for j, k, f in before[::-1]] + [(i, side, False)] + [(j, k, f == 1) for j, k, f in after]
                chain = [c for c in chain if c[:2] not in done]
                done |= {c[:2] for c in chain}
                faces.append(chain)
        self.face_of = {(i, side): n for n, chain in enumerate(faces) for i, side, _ in chain}
        self.index = []
        for chain in faces:
            parts = [np.arange(self.first[i], self.first[i + 1])[::-1 if back else 1] for i, _, back in chain]
            self.index.append((np.concatenate(parts), np.concatenate([np.full(len(p), c[1]) for p, c in zip(parts, chain)])))
        return faces

    def blank(self):
        return self.np.zeros((self.count, 2), bool)

    def nearest(self, x, y, limit):
        np = self.np
        near = self.curb_tree.query(self.shapely.Point(x, y), predicate="dwithin", distance=limit)
        near = near[self.edge.reshape(-1)[near]]
        if not len(near):
            return None
        d = np.hypot(*(self.curb.reshape(-1, 2)[near] - [x, y]).T)
        return *divmod(int(near[d.argmin()]), 2), float(d.min())

    def mark(self, mask, station, side, behind, ahead):
        i = self.segment[station]
        mask[max(self.first[i], station - behind):min(self.first[i + 1], station + ahead + 1), side] = True

    def corners(self, feet):
        """Curb within the given distance of the near curb line of a street leaving on that side."""
        np, shapely, out = self.np, self.shapely, self.blank()
        for i, (_, points) in enumerate(self.segments):
            a, b = self.first[i], self.first[i + 1]
            for end in (0, 1):
                from streetnames import key
                u = self.heading(i, end)
                for j, f in self.streets.nodes[key(points[-1 if end else 0])]:
                    v = self.heading(j, f)
                    if j == i or not -.9 <= u @ v <= .97:
                        continue
                    left = u[0] * v[1] - u[1] * v[0] > 0
                    side = 0 if left != bool(end) else 1
                    close = self.s[a:b] > self.s[b - 1] - 160 if end else self.s[a:b] < 160
                    half = min(self.width[j] / 2, 35) if self.width[j] > 8 else 10
                    out[a:b, side] |= close & (shapely.distance(shapely.points(self.curb[a:b, side]), self.lines[j]) <= half + feet)
        return out

    def obstructions(self):
        np, shapely = self.np, self.shapely
        self.corner = {feet: self.corners(feet) for feet in sorted({s["corner"] for s in SCENARIOS.values()})}
        ways = shapely.STRtree([g for _, g in self.layer("BASEMAP_Driveways")])
        curbs = shapely.STRtree([g for _, layer in self.layer("BASEMAP_Curbs") for g in shapely.get_parts(layer) if g.length])
        paint = shapely.STRtree([g for kind, g in self.layer("TRAFFIC_PavementMarkings") if kind in ("PM-CROSSWALK", "PM-RAISE-CW")])
        behind, drawn, self.crosswalk = self.blank(), self.blank(), self.blank()
        for side in (0, 1):
            at = np.flatnonzero(self.edge[:, side])
            c, out = self.curb[at, side], self.out[at, side]
            behind[at[ways.query(shapely.linestrings(np.stack([c, c + out * 18], 1)), predicate="intersects")[0]], side] = True
            drawn[at[curbs.query(shapely.points(c), predicate="dwithin", distance=1.5)[0]], side] = True
            self.crosswalk[at[paint.query(shapely.points(c - out * 4), predicate="dwithin", distance=5)[0]], side] = True
        # The City draws no curb line across a driveway. Take a gap of 6 to 60 feet, or one with a driveway behind it.
        self.driveway, self.behind = behind.copy(), behind
        for r, k in self.index:
            gap = self.edge[r, k] & ~drawn[r, k]
            cut = behind[r, k].copy()
            for a, b in runs(gap):
                if 6 <= b - a <= 60 or behind[r, k][a:b].mean() > .4:
                    cut[a:b] = True
            self.driveway[r, k] = cut
        self.hydrant, self.bus = self.blank(), self.blank()
        for row in table("hydrants.csv"):
            spot = self.nearest(float(row["x"]), float(row["y"]), 22)
            if spot:
                self.mark(self.hydrant, *spot[:2], HYDRANT, HYDRANT)
        for row in table("bus-stops.csv"):
            spot = self.nearest(float(row["x"]), float(row["y"]), 30)
            if spot:            # Buses keep right: with the line on side 1, against it on side 0.
                self.mark(self.bus, *spot[:2], *((BUS_BEHIND, BUS_AHEAD) if spot[1] else (BUS_AHEAD, BUS_BEHIND)))

    def rules(self):
        """The July 2014 schedules, brought up to date with 2023–2025 tickets."""
        np, listed, self.unmatched = self.np, collections.defaultdict(self.blank), collections.Counter()
        from streetnames import key
        def setback(node, streets):
            half = [self.width[i] / 2 for i, _ in self.streets.nodes[node] if self.segments[i][0]["Street"] not in streets and self.width[i] > 0]
            return min(max(half), 30) if half else 15
        self.rows = collections.Counter()
        for row in table("regulations-2014.csv"):
            name = row["schedule"]
            self.rows[name] += 1
            if name == "9" and "ALL" not in row["hours"].upper():
                continue                    # no stopping at rush hour leaves the space usable at other times
            pieces = self.streets.resolve(row["street"], row["from"], row["to"], setback)
            if not pieces:
                self.unmatched[name] += 1
                continue
            for i, a, b in pieces:
                for side in self.streets.sides(row["side"], i, a, b):
                    listed[name][self.first[i] + int(a):min(self.first[i] + math.ceil(b), self.first[i + 1]), side] = True
        self.permit, self.timed = listed["7B"], (listed["10"] | listed["N"]) & ~listed["7B"]
        self.never = listed["6A"] | listed["9"] | listed["F"]
        self.zone = listed["H"] | listed["G"]
        place = collections.defaultdict(list)
        for i, (row, _) in enumerate(self.segments):
            place[row["ID"]].append(i)
        clear = self.edge & ~self.corner[20] & ~self.behind
        length = np.array([[clear[self.first[i]:self.first[i + 1], side].sum() for side in (0, 1)] for i in range(len(self.lines))])
        has = np.zeros((len(self.lines), 2), bool)
        for status, station, side in self.stalls:
            has[self.segment[station], side] |= status != "Permanently Removed"
        self.meter_side = has[self.segment] & (listed["N"] | listed["10"])
        tickets = np.zeros((len(self.lines), 2))
        for row in table("tickets-2023-2025.csv"):
            for i in place[row["centerline"]][:1]:
                # Overtime tickets show an unmetered time limit only where this side has no meters.
                side = "LR".index(row["side"])
                kinds = ("resident", "cleaning") if has[i, side] else ("resident", "cleaning", "overtime")
                tickets[i, side] = sum(int(row[k]) for k in kinds)
        self.tickets = tickets
        self.rate = 100 * tickets / np.maximum(length, 40)
        ban = np.array([[(self.never & clear)[self.first[i]:self.first[i + 1], side].sum() for side in (0, 1)] for i in range(len(self.lines))])
        self.whole = (ban >= .5 * np.maximum(length, 1))[self.segment]
        self.state = np.array([row["Street"] in STATE or "Bridge" in row["Street"] or "Ramp" in row["Street"] for row, _ in self.segments])
        # The City draws some two-way lanes up to 45 feet from the centerline, so match those by street name too.
        def beside(wanted):
            lanes = [(r["street"], self.shapely.linestrings(line(r["line"]))) for r in table("bike-lanes.csv") if wanted(r)]
            tree = self.shapely.STRtree([path for _, path in lanes])
            def near(i, f):
                point = self.lines[i].interpolate(f, normalized=True)
                return any(lanes[j][0] == self.segments[i][0]["Street"] or lanes[j][1].distance(point) < 20
                           for j in tree.query(point, predicate="dwithin", distance=50))
            return np.array([all(near(i, f) for f in (.25, .5, .75)) for i in range(len(self.lines))])
        self.bike = beside(lambda r: r["status"] == "existing" and r["year"] >= "2015")
        self.planned = beside(lambda r: r["status"] == "planned")

    def stalls_and_meters(self):
        np, shapely = self.np, self.shapely
        self.stalls, self.stall_mask = [], collections.defaultdict(self.blank)
        shapely.prepare(self.road)
        for row in table("meters.csv"):
            shape = shapely.Polygon(line(row["outline"]))
            middle = shape.centroid
            spot = self.nearest(middle.x, middle.y, 45)
            if not spot or not self.road.dwithin(middle, 3):
                continue                    # off-street lots
            self.stalls.append((row["status"], *spot[:2]))
            half = max(shape.minimum_rotated_rectangle.length / 4 - 2, 8)
            self.mark(self.stall_mask[row["status"]], *spot[:2], int(half), int(half))
        self.taken = self.stall_mask["In Service"] | self.stall_mask["Temp Out of Service"] | self.stall_mask["Out of Service"]
        self.removed = self.stall_mask["Permanently Removed"]
        self.accessible = [spot[:2] for r in table("accessible.csv") if (spot := self.nearest(float(r["x"]), float(r["y"]), 30))]

    # Where parking is allowed ------------------------------------------------

    def allowed(self, wide=False):
        """Curb where parking is judged legal, and curb with no usable evidence either way."""
        rate, across = self.rate[self.segment], self.rate[self.segment][:, ::-1]
        permit, timed, never, whole = self.permit, self.timed, self.never, self.whole
        listed = (permit | timed & (rate >= YES)) & ~(self.removed & (rate < YES) & ~permit)
        # A protected bike lane arrived after the schedules, and this side has few recent tickets for legal-side parking.
        rebuilt = self.bike[self.segment][:, None] & ((rate < YES) | (rate < across / 4))
        yes = listed & ~never & ~rebuilt
        yes |= listed & never & whole & (rate >= STRONG)
        yes |= ~listed & never & whole & (rate >= STRONG) & (rate >= across / 2)
        yes |= ~listed & ~never & (rate >= YES)
        unknown = ~listed & ~never & ~yes
        if wide:            # any recent ticket at all, on a street at least 20 feet wide
            more = unknown & (rate > 0) & (self.width[self.segment] >= 20)[:, None]
            more |= permit & ~never & rebuilt
            yes, unknown = yes | more, unknown & ~more
        city = ~self.state[self.segment][:, None]
        # Where stalls are mapped on a metered block side, the rest is loading, accessible or closed curb.
        open_curb = city & ~self.zone & ~self.meter_side
        return yes & open_curb, unknown & open_curb

    def clear(self, face, corner, crosswalk):
        """Flags along one face: no curb, corner, crosswalk, driveway, hydrant and bus stop."""
        r, k = self.index[face]
        return (~self.edge[r, k], self.corner[corner][r, k], grow(self.crosswalk[r, k], crosswalk),
                self.driveway[r, k], self.hydrant[r, k], self.bus[r, k])

    def spaces(self, scenario, area=None, allowed=None):
        """Unmetered and metered spaces on each face, optionally only within a station mask."""
        np, s = self.np, SCENARIOS[scenario]
        yes = self.allowed(s["wide"])[0] if allowed is None else allowed
        open_curb = yes & ~self.taken
        inside = self.in_city[:, None] & ~self.blank() if area is None else area
        unmetered, metered = np.zeros(len(self.faces), int), np.zeros(len(self.faces), int)
        for n, (r, k) in enumerate(self.index):
            use = open_curb[r, k] & inside[r, k]
            if use.any():
                for flag in self.clear(n, s["corner"], s["crosswalk"]):
                    use = use & ~flag
                unmetered[n] = sum((b - a + TOLERANCE) // s["space"] for a, b in runs(use))
        if allowed is None:
            for status, station, side in self.stalls:
                if status in s["meters"] and inside[station, side]:
                    metered[self.face_of[self.segment[station], side]] += 1
            for station, side in self.accessible:       # public accessible spaces outside the counted curb
                if inside[station, side] and not yes[station, side] and not self.taken[station, side]:
                    metered[self.face_of[self.segment[station], side]] += 1
        return unmetered, metered

    # Descriptions --------------------------------------------------------------

    def crossing(self, face, last):
        """Name of the street at one end of a face. Prefer one that leaves on this side."""
        from streetnames import key
        chain = self.faces[face]
        i, side, back = chain[-1 if last else 0]
        end = int(last != back)
        node, u = key(self.segments[i][1][-1 if end else 0]), self.heading(i, end)
        name, near, other = self.segments[i][0]["Street"], [], []
        for j, f in self.streets.nodes[node]:
            street = self.segments[j][0]["Street"]
            if j == i or street == name:
                continue
            v = self.heading(j, f)
            here = (0 if (u[0] * v[1] - u[1] * v[0] > 0) != bool(end) else 1) == side
            (near if here else other).append(street)
        found = sorted(near) or sorted(other)
        if found:
            return found[0]
        return "end" if len(self.streets.nodes[node]) == 1 else "bend"

    def compass(self, face):
        np, (r, k) = self.np, self.index[face]
        x, y = self.out[r, k].mean(0)
        return "NESW"[int(((math.degrees(math.atan2(x, y)) + 45) % 360) // 90)]

    def addresses(self, face):
        numbers = []
        for i, side, _ in self.faces[face]:
            row = self.segments[i][0]
            numbers += [n for n in ((row["R_From"], row["R_To"]) if side else (row["L_From"], row["L_To"])) if n and n > 0]
        return f"{min(numbers)}–{max(numbers)}" if len(set(numbers)) > 1 else str(numbers[0]) if numbers else ""

    def outline(self, face):
        np, (r, k) = self.np, self.index[face]
        path = self.shapely.linestrings(self.curb[r, k][self.edge[r, k]])
        return [[round(v, 6) for v in inverse(x, y)] for x, y in self.shapely.get_coordinates(path.simplify(1.5)).tolist()]


def describe(city):
    """One row per block face, in a stable order."""
    np = city.np
    totals = {name: city.spaces(name) for name in SCENARIOS}
    yes, unknown = city.allowed()
    spare = city.spaces("central", allowed=unknown)[0]
    s, rows, shapes = SCENARIOS["central"], [], []
    fixes = {}
    with open(HERE / "corrections.csv", encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            fixes[row["face_id"]] = row
    for n, (r, k) in enumerate(city.index):
        curb = city.edge[r, k]
        if curb.sum() < 10 or city.in_city[r].mean() < .5:
            continue
        i, side, _ = city.faces[n][0]
        left, feet = curb.copy(), {}
        _, corner, crosswalk, driveway, hydrant, bus = city.clear(n, s["corner"], s["crosswalk"])
        for name, flag in (("corner_ft", corner), ("crosswalk_ft", crosswalk), ("driveway_ft", driveway), ("hydrant_ft", hydrant),
                           ("bus_stop_ft", bus), ("metered_ft", city.taken[r, k]), ("loading_or_sight_line_ft", city.zone[r, k]),
                           ("open_ft", yes[r, k]), ("unlisted_ft", unknown[r, k])):
            feet[name] = int((left & flag).sum())
            left &= ~flag
        feet["no_parking_ft"] = int(left.sum())
        segments = [j for j, _, _ in city.faces[n]]
        use, rest = curb & yes[r, k], curb & ~corner
        permit, never = city.permit[r, k] & rest, city.never[r, k] & rest
        flags = []
        if city.state[segments].any():
            flags.append("state road")
        if (use & never).sum() > 40:
            flags.append("tickets outweigh a 2014 no-parking rule")
        if (permit & ~never & ~yes[r, k] & ~city.taken[r, k] & ~city.zone[r, k] & ~city.meter_side[r, k]).sum() > 40 and not city.state[segments].any():
            flags.append("2014 permit rule set aside")
        if feet["unlisted_ft"] > 40:
            flags.append("no public rule found for part")
        if city.bike[segments].any():
            flags.append("separated bike lane since 2015")
        if city.planned[segments].any():
            flags.append("separated bike lane planned")
        unmetered, stalls = (int(v[n]) for v in totals["central"])
        listed = (use & (city.permit[r, k] | city.timed[r, k])).sum() > use.sum() / 2
        basis = "schedule" if unmetered and listed else "tickets" if unmetered else ""
        basis = "+".join(filter(None, ("meters" if stalls else "", basis))) or "none found"
        low, central, high = (int(totals[name][0][n] + totals[name][1][n]) for name in SCENARIOS)
        low, high = min(low, central), max(high, central)
        name = city.segments[i][0]["ID"] + "-" + "LR"[side]
        if name in fixes:
            low = central = high = int(fixes[name]["spaces"])
            flags, basis = ["corrected"], "correction"
        start, stop = city.crossing(n, False), city.crossing(n, True)
        rows.append({"face_id": name, "street": city.segments[i][0]["Street"] or "Unnamed street", "from": start, "to": stop, "side": city.compass(n),
                     "addresses": city.addresses(n), "curb_ft": int(curb.sum()), **feet,
                     "tickets": int(sum(city.tickets[j, q] for j, q, _ in city.faces[n])), "metered_or_marked": stalls,
                     "low": low, "central": central, "high": high, "if_unlisted_allowed": int(spare[n]), "basis": basis, "flags": "; ".join(flags)})
        shapes.append(city.outline(n))
    missing = set(fixes) - {row["face_id"] for row in rows}
    if missing:
        raise SystemExit(f"corrections.csv names unknown faces: {sorted(missing)}")
    order = sorted(range(len(rows)), key=lambda j: (rows[j]["street"], rows[j]["face_id"]))
    return [rows[j] for j in order], [shapes[j] for j in order]


def outputs(city):
    import validate
    rows, shapes = describe(city)
    text = io.StringIO()
    writer = csv.DictWriter(text, rows[0], lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    keep = [name for name in rows[0] if name != "tickets"]
    features = [json.dumps({"type": "Feature", "properties": {k: row[k] for k in keep if row[k] or k == "central"},
                            "geometry": {"type": "LineString", "coordinates": shape}}, separators=(",", ":"), ensure_ascii=False)
                for row, shape in zip(rows, shapes)]
    total = {k: sum(row[k] for row in rows) for k in ("low", "central", "high", "metered_or_marked", "if_unlisted_allowed")}
    studies = validate.studies(city)
    miss = lambda group: round(100 * (sum(row["central"] for row in group) / sum(row["compared"] for row in group) - 1), 1)
    summary = {"snapshot": json.loads((HERE / "inputs/sources.json").read_text())["downloaded"], "block_faces": len(rows),
               "faces_with_parking": sum(row["central"] > 0 for row in rows), **total,
               "curb_miles": round(sum(row["curb_ft"] for row in rows) / 5280, 1),
               "open_miles": round(sum(row["open_ft"] for row in rows) / 5280, 1),
               "loading_or_sight_line_ft": sum(row["loading_or_sight_line_ft"] for row in rows),
               "schedule_rows": dict(sorted(city.rows.items())), "schedule_rows_not_placed": dict(sorted(city.unmatched.items())),
               "studies": studies, "all_studies_miss_percent": miss(studies),
               "held_out_miss_percent": miss([row for row in studies if row["role"] == "Held out"]),
               "blocks": validate.blocks(city), "random_points": validate.sample(city)}
    return {"block-faces.csv": text.getvalue(),
            "block-faces.geojson": '{"type":"FeatureCollection","features":[\n' + ",\n".join(features) + "\n]}\n",
            "summary.json": json.dumps(summary, indent=1, ensure_ascii=False) + "\n"}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="Compare with the shipped files without writing")
    check = parser.parse_args().check
    for name, text in outputs(City()).items():
        path = HERE / name
        if check and path.read_text(encoding="utf-8") != text:
            raise SystemExit(f"{name} is out of date. Run python3 parking/build.py")
        if not check:
            path.write_text(text, encoding="utf-8")
    result = json.loads((HERE / "summary.json").read_text(encoding="utf-8"))
    print(f"{result['block_faces']:,} block faces. Low {result['low']:,}, central {result['central']:,}, high {result['high']:,}.")


if __name__ == "__main__":
    main()
