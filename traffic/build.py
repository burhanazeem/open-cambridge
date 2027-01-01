"""Estimate a typical day of traffic on every street, and expected crashes by place.

    python3 traffic/build.py          rebuild data.json from inputs/ (needs requirements.txt, scipy, pyproj)
    python3 traffic/build.py --test   hide each counter in turn and compare

Method and limits are in README.md.
"""
import collections, csv, io, json, math, pathlib, re, statistics, sys, zipfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
INPUTS = HERE / "inputs"
OX, OY = 761000, 2963000  # the project's local origin, US survey feet, EPSG:2249
DAYS = ("weekday", "saturday", "sunday")
# All of Cambridge, from Alewife to East Cambridge.
VIEW = (-71.1610, 42.3515, -71.0630, 42.4045)
COMPASS = dict(N=0, NE=45, E=90, SE=135, S=180, SW=225, W=270, NW=315)
# Counter leg to the bearing of the street it watches. "i" arrivals, "o" departures.
# Left out: legs that cover several streets, and readings that look wrong, such as
# Hampshire at Portland and arrivals from the east at Galilei Way.
LEG = {
 "Cambridge Street and Springfield Street": {"E":(100,"io"),"N":(9,"io")},
 "Prospect Street and Massachusetts Avenue": {"E":(129,"io"),"W":(309,"io"),"N":(39,"io")},
 "Broadway and Third Street": {"N":(30,"io"),"E":(133,"io"),"W":(299,"i")},
 "Garden Street and Huron Avenue": {"N":(41,"io"),"E":(119,"o"),"S":(220,"io"),"W":(296,"io")},
 "First Street and Thorndike Street": {"N":(9,"io"),"S":(189,"io"),"W":(280,"i")},
 "First Street and Binney Street": {"N":(10,"io"),"E":(100,"io"),"S":(189,"io"),"W":(279,"io")},
 "Garden Street and Massachusetts Avenue": {"N":(345,"i"),"W":(300,"i"),"S":(161,"o")},
 "Cambridge St at First Street and N. First Street": {"N":(18,"io"),"E":(101,"io"),"S":(189,"io"),"W":(280,"io")},
 "Third Street and Cambridge Street": {"N":(10,"io"),"E":(100,"io"),"S":(190,"io"),"W":(280,"io")},
 "Galileo Galilei Way and Broadway": {"N":(11,"io"),"E":(117,"o"),"S":(191,"io"),"W":(297,"io")},
 "Third Street and Binney Street": {"N":(23,"io"),"E":(99,"io"),"S":(203,"io"),"W":(280,"io")},
 "Hampshire Street and Portland Street": {"N":(23,"io"),"S":(203,"io")},
 "Fawcett Street and Concord Avenue": {"E":(109,"io"),"W":(286,"io"),"N":(357,"io")},
 "Mount Auburn Street and Sparks Street": {"N":(5,"i"),"E":(94,"io"),"W":(275,"io")},
 "Massachusetts Avenue and Somerville Avenue": {"E":(127,"io"),"S":(163,"io"),"N":(336,"io")},
 "Concord Avenue and Blanchard Road": {"E":(98,"io"),"S":(167,"io"),"W":(279,"io"),"N":(344,"io")},
 "Massachusetts Avenue and Vassar Street": {"N":(56,"io"),"E":(130,"io"),"S":(236,"io"),"W":(309,"io")},
 "Binney Street and Fulkerson Street": {"N":(11,"io"),"E":(95,"io"),"W":(250,"io"),"NW":(302,"io")},
 "Massachusetts Avenue and Alewife Brook Parkway": {"N":(32,"io"),"E":(122,"io"),"S":(217,"io"),"W":(302,"io")},
}

# City turning counts, 2022 to 2025, gathered in examples/car-free-harvard-square.
# name there | street | cross street | side of the crossing | travel to or from it
TURNS = """JFK St northbound below Mt Auburn 2022|JFK|Auburn|S|to
JFK St northbound into the Square 2022|JFK|Auburn|N|from
Mt Auburn eastbound west of JFK 2022|Auburn|JFK|W|to
Mt Auburn eastbound east of JFK 2022|Auburn|JFK|E|from
Mt Auburn eastbound west of DeWolfe 2022|Auburn|DeWolfe|W|to
Mt Auburn eastbound east of DeWolfe 2022|Auburn|DeWolfe|E|from
DeWolfe southbound below Mt Auburn 2022|DeWolfe|Auburn|S|from
Kirkland westbound east of Quincy 2024|Kirkland|Quincy|E|to
Kirkland eastbound east of Quincy 2024|Kirkland|Quincy|E|from
Kirkland eastbound west of Quincy 2024|Kirkland|Quincy|W|to
Kirkland westbound west of Quincy 2024|Kirkland|Quincy|W|from
Quincy southbound below Kirkland 2024|Quincy|Kirkland|S|from
Quincy northbound below Kirkland 2024|Quincy|Kirkland|S|to
Concord Ave eastbound at Buckingham 2023|Concord|Buckingham|W|to
Concord Ave westbound at Buckingham 2023|Concord|Buckingham|W|from
Broadway eastbound west of Trowbridge 2024|Broadway|Trowbridge|W|to
Broadway westbound west of Trowbridge 2024|Broadway|Trowbridge|W|from
Broadway eastbound east of Trowbridge 2024|Broadway|Trowbridge|E|from
Broadway westbound east of Trowbridge 2024|Broadway|Trowbridge|E|to
Trowbridge St northbound at Broadway 2024|Trowbridge|Broadway|S|to
Ellery St southbound at Broadway 2024|Ellery|Broadway|N|to
Oxford St southbound at Kirkland 2025|Oxford|Kirkland|N|to
Oxford St northbound at Kirkland 2025|Oxford|Kirkland|N|from
Cambridge St eastbound west of Prospect 2024|Cambridge|Prospect|W|to
Cambridge St westbound west of Prospect 2024|Cambridge|Prospect|W|from"""
FIT = dict(prior=0.5, corner=0.01, block=0.4, along=0.22)  # chosen with --test; results barely depend on them
# Rough vehicles per hour one lane can carry in a city, then lanes each way on the few wide roads.
LANE = {"1": 750, "2": 700, "0": 400}
WIDE = {"Galilei Way": 2, "Alewife Brook Pkwy": 2, "Fresh Pond Pkwy": 2, "Charlestown Ave": 2, "BU Bridge": 2, "Memorial Dr": 2.3, "Land Blvd": 2, "Edwin H Land Blvd": 2, "Monsignor OBrien Hwy": 2.3, "Longfellow Bridge": 1.5,
        "River Street Bridge": 2.3, "Western Avenue Bridge": 2.3}


def project(lon, lat):
    global _forward
    try:
        t = _forward
    except NameError:
        from pyproj import Transformer
        t = _forward = Transformer.from_crs("EPSG:4326", "EPSG:2249", always_xy=True)
    x, y = t.transform(lon, lat)
    return x - OX, y - OY


def read_shapes(layer):
    import shapefile
    z = zipfile.ZipFile(ROOT / f"sources/{layer}.shp.zip")
    base = [n for n in z.namelist() if n.endswith(".shp")][0][:-4]
    r = shapefile.Reader(**{k: io.BytesIO(z.read(f"{base}.{k}")) for k in ("shp", "dbf", "shx")})
    for i, record in enumerate(r.iterRecords()):
        try:
            yield record.as_dict(), r.shape(i)
        except shapefile.ShapefileException:
            continue  # a few City rows have no line


def rejoin(rows):
    """A few City corner numbers join streets that are far apart, up to two miles.
    Keep each number for the largest group of line ends that really meet.
    A few lines are also stored back to front. One-way rules follow the corner numbers."""
    spots = collections.defaultdict(list)
    for s in rows:
        spots[s["a"]].append(s["pts"][0])
        spots[s["b"]].append(s["pts"][-1])
    miss = lambda s, a, b: sum(statistics.median(math.dist(p, q) for q in spots[n]) for p, n in ((s["pts"][0], a), (s["pts"][-1], b)))
    turned = [s for s in rows if miss(s, s["b"], s["a"]) + 60 < miss(s, s["a"], s["b"])]
    for s in turned:
        s["pts"].reverse()
    ends = collections.defaultdict(list)
    for s in rows:
        ends[s["a"]].append((s["pts"][0], s, "a"))
        ends[s["b"]].append((s["pts"][-1], s, "b"))
    fresh, loose = max(ends) + 1, []
    for n in sorted(ends):
        groups = []
        for end in ends[n]:
            touching = [g for g in groups if any(math.dist(end[0], e[0]) < 60 for e in g)]
            groups = [g for g in groups if g not in touching] + [[end, *(e for g in touching for e in g)]]
        loose += sorted(groups, key=len)[:-1]
    kept = [(p, s, w) for es in ends.values() for p, s, w in es]
    moving = {(id(s), w) for g in loose for _, s, w in g}
    for g in loose:
        near = min(((math.dist(g[0][0], p), s[w]) for p, s, w in kept if (id(s), w) not in moving and s[w] not in {e[1]["b" if e[2] == "a" else "a"] for e in g}), default=(99, None))
        for _, s, w in g:
            s[w] = near[1] if near[0] < 20 else fresh
            moving.discard((id(s), w))
        fresh += near[0] >= 20
    # Close the last gaps, up to 60 feet, so a car can drive from one line onto the next.
    spots = collections.defaultdict(list)
    for s in rows:
        spots[s["a"]].append(s["pts"][0])
        spots[s["b"]].append(s["pts"][-1])
    for s in rows:
        first, last = (tuple(statistics.median(v) for v in zip(*spots[s[w]])) for w in "ab")
        s["pts"] = [first] * (1 < math.dist(s["pts"][0], first) < 60) + s["pts"] + [last] * (1 < math.dist(s["pts"][-1], last) < 60)
        s["len"] = sum(map(math.dist, s["pts"], s["pts"][1:]))
    print("street lines turned around", len(turned), "corner numbers corrected", len(loose), file=sys.stderr)


def load_streets():
    rows = []
    for a, shape in read_shapes("TRANS_Centerlines"):
        pts = [(x - OX, y - OY) for x, y in shape.points]
        if len(pts) > 1 and a["FromNode"] and a["ToNode"] and "Footbridge" not in a["Street"]:
            rows.append(dict(id=a["ID"], street=a["Street"].strip(), a=int(a["FromNode"]), b=int(a["ToNode"]), dir=a["Direction"], major=str(a["MajorRoad"]),
                             private=a["Restrictio"] == "T", pts=pts, len=sum(map(math.dist, pts, pts[1:]))))
    rejoin(rows)
    degree = collections.Counter(n for s in rows for n in (s["a"], s["b"]))
    return [s for s in rows if not s["private"] or s["major"] != "0" or (s["street"] and degree[s["a"]] > 1 and degree[s["b"]] > 1)]


def plain(name):
    """One spelling for a street in City tables and in the street file."""
    t = re.sub(r"[^a-z0-9 ]", "", name.lower())
    for long, short in (("avenue", "ave"), ("street", "st"), ("drive", "dr"), ("road", "rd"), ("highway", "hwy"), ("parkway", "pkwy"), ("boulevard", "blvd"),
                        ("place", "pl"), ("square", "sq"), ("mount", "mt"), ("mass ave", "massachusetts ave"), ("john f kennedy", "jfk"), ("j f k", "jfk"),
                        ("monsignor obrien", "obrien"), ("msgr obrien", "obrien"), ("galileo galilei", "galilei"), ("edwin h land", "land"), ("edwin land", "land"),
                        ("de wolfe", "dewolfe")):
        t = re.sub(rf"\b{long}\b", short, t)
    return " ".join(t.split())


def corners(streets):
    """Join nodes that belong to one junction. Returns node to junction and junction centers."""
    parent = {}

    def root(n):
        while parent.setdefault(n, n) != n:
            n = parent[n]
        return n

    for s in streets:
        a, b = root(s["a"]), root(s["b"])
        if s["len"] < 85 and a != b:
            parent[max(a, b)] = min(a, b)
    where = collections.defaultdict(list)
    for s in streets:
        where[root(s["a"])].append(s["pts"][0])
        where[root(s["b"])].append(s["pts"][-1])
    return root, {n: (sum(p[0] for p in ps) / len(ps), sum(p[1] for p in ps) / len(ps)) for n, ps in where.items()}


def places(streets):
    """Two ways to put a crash on the map: by position or by the names of two streets."""
    from shapely import LineString, Point, STRtree
    root, center = corners(streets)
    names = collections.defaultdict(set)
    for s in streets:
        for n in (s["a"], s["b"]):
            names[root(n)].add(plain(s["street"]))
    real = [n for n in center if len(names[n] - {""}) > 1]
    nodes, lines = STRtree([Point(center[n]) for n in real]), [LineString(s["pts"]) for s in streets]
    tree = STRtree(lines)

    def place(x, y):
        p = Point(x, y)
        n = real[int(nodes.nearest(p))]
        if math.dist(center[n], (x, y)) < 110:
            return f"n{n}"
        i = int(tree.nearest(p))
        return f"s{streets[i]['id']}" if lines[i].distance(p) < 150 else None

    pairs = collections.defaultdict(list)
    for n in real:
        for a in names[n]:
            for b in names[n]:
                if a != b:
                    pairs[a, b].append(n)

    def at_corner(a, b):
        found = pairs.get((plain(a), plain(b)))
        return f"n{min(found)}" if found else None

    return place, at_corner


def bearing(pts, reach=120):
    far = next((q for q in pts[1:] if math.dist(pts[0], q) >= reach), pts[-1])
    return math.degrees(math.atan2(far[0] - pts[0][0], far[1] - pts[0][1])) % 360


def turn(a, b):
    return abs((a - b + 180) % 360 - 180)


class Model:
    def __init__(self):
        import numpy as np
        from shapely import LineString, Point, STRtree
        self.np = np
        self.streets = S = load_streets()
        self.edges = [(i, d) for i, s in enumerate(S) for d in (1, -1) if s["dir"] != str(-d)]
        self.index = {e: k for k, e in enumerate(self.edges)}
        ends = lambda i, d: (S[i]["a"], S[i]["b"]) if d == 1 else (S[i]["b"], S[i]["a"])
        self.into, self.out = collections.defaultdict(list), collections.defaultdict(list)
        for k, e in enumerate(self.edges):
            u, v = ends(*e)
            self.out[u].append(k)
            self.into[v].append(k)
        self.counters = {n: {leg: {d: np.array(v) for d, v in days.items()} for leg, days in legs.items()} for n, legs in json.loads((INPUTS / "turns.json").read_text()).items()}
        self.at = {}
        for r in csv.DictReader(open(ROOT / "sources/Miovision-intersections-2026-12-25.csv")):
            if r["name"] in LEG:
                self.match(r["name"], project(float(r["longitude"]), float(r["latitude"])))
        lines = [LineString(s["pts"]) for s in S]
        tree, ways = STRtree(lines), collections.Counter(i for i, _ in self.edges)
        self.older = {}
        for r in csv.DictReader(open(INPUTS / "older-counts.csv")):
            p = Point(project(float(r["longitude"]), float(r["latitude"])))
            i = int(tree.nearest(p))
            head = lambda t: plain(t).replace("massachusetts", "mass").replace(" ", "")[:4]
            if lines[i].distance(p) < 60 and head(r["street"]) == head(S[i]["street"]):
                y = int(r["year"])
                # Change since then, from the same study: 30% for 2005 on, 33.5% for 2002-4, 40.5% before.
                cut = 0.70 if y >= 2005 else 0.665 if y >= 2002 else 0.595
                self.older[i] = max(self.older.get(i, (0, 0)), (y, int(r["vehicles_per_day"]) * cut))
        start = {c: statistics.median(v / ways[i] for i, (_, v) in self.older.items() if S[i]["major"] == c) for c in "12"}
        start["0"] = 550  # older side street counts were taken at busy ones
        named = collections.defaultdict(list)
        for i, (_, v) in self.older.items():
            named[S[i]["street"]].append(v / ways[i])
        self.start = np.array([statistics.median(named[S[i]["street"]]) if S[i]["street"] and named.get(S[i]["street"]) else start[S[i]["major"]] for i, _ in self.edges])
        self.study = self.read_study()

    def match(self, name, xy):
        near = {s[e] for s in self.streets for e, p in (("a", s["pts"][0]), ("b", s["pts"][-1])) if math.dist(p, xy) < 110}
        for leg, (want, ways) in LEG[name].items():
            best = min(((turn(bearing(s["pts"] if s["a"] in near else s["pts"][::-1]), want), i) for i, s in enumerate(self.streets) if (s["a"] in near) != (s["b"] in near)))
            assert best[0] < 3, (name, leg)
            i = best[1]
            away = 1 if self.streets[i]["a"] in near else -1
            for w in ways:
                self.at[name, w + leg] = self.index[i, away if w == "o" else -away]

    def read_study(self):
        published = {r["place_and_year"]: r for r in csv.DictReader(open(ROOT / "examples/car-free-harvard-square/counts.csv"))}
        found = {}
        for line in TURNS.splitlines():
            name, street, cross, side, way = line.split("|")
            best = (65, None)
            for i, s in enumerate(self.streets):
                if street.lower() not in s["street"].lower():
                    continue
                for node, pts, d in ((s["a"], s["pts"], 1), (s["b"], s["pts"][::-1], -1)):
                    touching = {self.edges[k][0] for k in self.into[node] + self.out[node]}
                    k = self.index.get((i, d if way == "from" else -d))
                    if k is not None and any(cross.lower() in self.streets[j]["street"].lower() for j in touching):
                        best = min(best, (turn(bearing(pts), COMPASS[side]), k), key=lambda t: t[0])
            assert best[1] is not None, name
            found[name] = best[1], float(published[name]["published_morning"]), float(published[name]["published_evening"])
        return found

    def shape(self, day, hidden=()):
        """Each hour's share of a weekday, typical of the counters in use."""
        rows = []
        for n, legs in self.counters.items():
            use = [v for leg, v in legs.items() if (n, leg) in self.at]
            if n in hidden or not use:
                continue
            rows.append(sum(v[day] for v in use).reshape(24, 4).sum(1) / sum(v["weekday"].sum() for v in use))
        return self.np.median(rows, 0)

    def solve(self, day, hours, hidden=()):
        """Vehicles on each street and direction over these hours."""
        import scipy.sparse as sp
        from scipy.sparse.linalg import spsolve
        np, S, E = self.np, self.streets, self.edges
        shares, week = self.shape(day, hidden), self.shape("weekday", hidden)
        f = shares[hours].sum()
        first = np.maximum(self.start * f, 0.5)
        I, J, V, B = [], [], [], []

        def want(parts, value, error):
            for k, sign in parts:
                I.append(len(B)); J.append(k); V.append(sign / error)
            B.append(value / error)

        for k in range(len(E)):
            want([(k, 1)], first[k], first[k] * FIT["prior"])
        for i, (year, v) in self.older.items():
            want([(self.index[i, d], 1) for d in (1, -1) if (i, d) in self.index], v * f, v * f * (0.25 if year >= 2005 else 0.4))
        for (n, leg), k in self.at.items():
            if n not in hidden:
                v = self.counters[n][leg][day].reshape(24, 4).sum(1)[hours].sum()
                want([(k, 1)], v, max(0.04 * v, 30 * f))
        for k, am, pm in self.study.values():
            v, error = (am + pm) / (week[8] + week[17]) * f, 0.2
            if day == "weekday" and hours in ([8], [17]):
                v, error = (am if hours == [8] else pm), 0.12
            want([(k, 1)], v, error * v)
        for node in sorted(set(self.into) | set(self.out)):
            a, b = self.into[node], self.out[node]
            touching = {E[k][0] for k in a + b}
            if len(touching) < 2 or not a or not b:
                continue
            # Cars can start or end between corners, so allow more slack beside long blocks.
            slack = FIT["corner"] * (first[a].sum() + first[b].sum()) / 2 + (12 + FIT["block"] * sum(S[i]["len"] for i in touching) / 2) * f
            want([(k, 1) for k in a] + [(k, -1) for k in b], 0, slack)
            for x in a:
                for y in b:
                    if E[x][0] != E[y][0] and S[E[x][0]]["street"] and S[E[x][0]]["street"] == S[E[y][0]]["street"]:
                        want([(x, 1), (y, -1)], 0, FIT["along"] * (first[x] + first[y]) / 2 + 60 * f)
        A, B, low = sp.csr_matrix((V, (I, J)), (len(B), len(E))), np.array(B), 0.04 * first
        held = np.zeros(len(E), bool)
        for _ in range(12):
            M, x = A[:, ~held], low.copy()
            x[~held] = spsolve((M.T @ M).tocsc(), M.T @ (B - A[:, held] @ low[held]))
            below = ~held & (x < low)
            if not below.any():
                break
            held |= below
        return np.maximum(x, low)


def hidden_test(model):
    np, H = model.np, {"day": list(range(24)), "8 AM": [8], "5 PM": [17]}
    rows = []
    for n in LEG:
        for label, hours in H.items():
            x = model.solve("weekday", hours, (n,))
            for (m, leg), k in model.at.items():
                if m == n:
                    rows.append((n, label, model.counters[n][leg]["weekday"].reshape(24, 4).sum(1)[hours].sum(), x[k]))
    miss = lambda rs: round(100 * float(np.median([abs(b - a) / a for *_, a, b in rs if a])))
    return {"median_miss_percent": {h: miss([r for r in rows if r[1] == h]) for h in H},
            "within_30_percent": {h: round(100 * float(np.mean([abs(b - a) / a < 0.3 for _, t, a, b in rows if t == h and a]))) for h in H},
            "by_counter": {n: miss([r for r in rows if r[0] == n and r[1] == "day"]) for n in LEG}}


def expected_crashes(streets):
    """Crashes a year at each place, pulled toward similar places where records are few."""
    c = json.loads((INPUTS / "crashes.json").read_text())
    years, root, center = 5, *corners(streets)
    kind, spot, label = {}, {}, {}
    touching = collections.defaultdict(list)
    for s in streets:
        for n in {root(s["a"]), root(s["b"])}:
            touching[f"n{n}"].append(s)
    for key, ss in touching.items():
        names = list(dict.fromkeys(s["street"] for s in sorted(ss, key=lambda s: (s["major"] != "1", s["major"] != "2", s["street"])) if s["street"]))
        if len(names) > 1:
            big = sum(s["major"] != "0" for s in ss)
            kind[key], spot[key], label[key] = f"corner{min(big, 4) // 2}", center[int(key[1:])], f"{names[0]} at {names[1]}"
    for s in streets:
        if s["street"]:
            key = "s" + s["id"]
            kind[key], spot[key], label[key] = "block" + str(int(s["major"] != "0")), s["pts"][len(s["pts"]) // 2], s["street"]
    groups = collections.defaultdict(list)
    for key in kind:
        groups[kind[key]].append(c["places"].get(key, 0))
    fit = {}
    for g, ns in groups.items():
        mean = statistics.mean(ns)
        extra = max(statistics.pvariance(ns) - mean, 0.05 * mean)
        fit[g] = mean * mean / extra, mean / extra  # gamma shape and rate for five years
    placed = sum(c["places"].values())
    scale = c["reported"] / placed
    return {k: ((c["places"].get(k, 0) + fit[g][0]) / (1 + fit[g][1]) / years * scale, spot[k], label[k]) for k, g in kind.items()}, c


def main():
    model = Model()
    if "--test" in sys.argv:
        result = hidden_test(model)
        (HERE / "accuracy.json").write_text(json.dumps(result, indent=1) + "\n")
        return print(json.dumps(result, indent=1))
    from shapely import box, unary_union
    from shapely.geometry import shape as geometry
    np = model.np
    x0, y0 = project(VIEW[0], VIEW[1])
    x1, y1 = project(VIEW[2], VIEW[3])
    inside = lambda x, y: x0 <= x <= x1 and y0 <= y <= y1
    flows = {d: np.stack([model.solve(d, [h]) for h in range(24)]) for d in DAYS}
    counted = {k: "counter" for k in model.at.values()} | {k: "recent" for k, *_ in model.study.values() if k not in set(model.at.values())}
    rows, ids, lengths, keys = [], [], [], []
    for i, s in enumerate(model.streets):
        mid = s["pts"][len(s["pts"]) // 2]
        if not inside(*mid) or not (inside(*s["pts"][0]) or inside(*s["pts"][-1])):
            continue
        for d in (1, -1):
            k = model.index.get((i, d))
            if k is None:
                continue
            u, v = (s["a"], s["b"]) if d == 1 else (s["b"], s["a"])
            ids.append(s["id"]); lengths.append(s["len"]); keys.append(k)
            basis = counted.get(k) or ("older" if i in model.older else "estimate")
            rows.append([s["street"], s["major"], round(LANE[s["major"]] * WIDE.get(s["street"], 1)), basis, u, v, int(s["dir"] in ("1", "-1")),
                         [round(10 * c) for p in s["pts"][::d] for c in p], [[round(float(q)) for q in flows[day][:, k]] for day in DAYS]])
    inner = {n for r in rows for n in (r[4], r[5])}
    drawn = {model.edges[k][0] for k in keys}
    gates = {n for i, s in enumerate(model.streets) if i not in drawn for n in (s["a"], s["b"]) if n in inner}
    from shapely import Point, Polygon
    outline = (ROOT / "parking/inputs/boundary.csv").read_text().splitlines()[1].split()
    city = Polygon(list(zip(map(float, outline[::2]), map(float, outline[1::2]))))
    at = collections.defaultdict(list)
    for s in model.streets:
        at[s["a"]].append(s["pts"][0]); at[s["b"]].append(s["pts"][-1])
    edge = lambda p: (q := Point(p[0] + OX, p[1] + OY)) and (city.boundary.distance(q) < 90 or not city.contains(q))
    gates |= {n for n in inner if len(at[n]) == 1 and edge(at[n][0])}
    import lanes, trips
    hourly = {p: sum(model.solve(d, [h]) for h in hs)[keys] / len(hs) for p, (d, hs) in trips.PERIODS.items()}
    routes, fit, unused = trips.make(rows, ids, lengths, gates, hourly)
    share = lambda d, h: float(flows[d][h][keys].sum())
    pace = {}  # which fitted period each hour borrows its trips from, and how much busier or quieter it is
    for d in DAYS:
        pace[d] = []
        for h in range(24):
            q = "weekend" if d != "weekday" else next(p for p, (_, hs) in trips.PERIODS.items() if h in hs)
            pace[d].append([list(trips.PERIODS).index(q), round(share(d, h) / float(hourly[q].sum()), 4)])
    print("trips", len(routes), "exits", len(gates), "streets without a trip", len(unused), [rows[k][0] for k in unused][:12], fit)
    for row, beside, curb in zip(rows, lanes.measure(rows, WIDE), lanes.spaces(rows, ids, project, (OX, OY))):
        *beside, inner = beside
        row += [*beside, curb] + ([inner] if inner is not None else [])
    print("street directions with two lanes", sum(len(r) > 12 for r in rows))
    print("curb spaces", sum(len(r[11]) // 2 for r in rows), "on", sum(bool(r[11]) for r in rows), "street directions")
    rates, c = expected_crashes(model.streets)
    spots = sorted(([label, round(p[0]), round(p[1]), round(r, 3)] for r, p, label in rates.values() if inside(*p)), key=lambda t: -t[3])
    calendar = {"weekday": 5 * 52.18, "saturday": 52.18, "sunday": 52.18}
    total = sum(sum(v) for v in c["hours"].values())
    # Multiply a place's yearly rate by this to get the chance in one hour of one such day.
    clock = {d: [round(n / total / calendar[d], 8) for n in c["hours"][d]] for d in DAYS}
    water = unary_union([geometry(g.__geo_interface__).buffer(0) for _, g in read_shapes("HYDRO_WaterBodies")])
    water = water.intersection(box(x0 + OX - 6000, y0 + OY - 6000, x1 + OX + 6000, y1 + OY + 6000)).simplify(6)
    parts = getattr(water, "geoms", [water])
    out = {"about": "Typical vehicles per hour by street and direction, fall 2026. Coordinates are tenths of a foot east and north of (761000, 2963000) in EPSG:2249.",
           "view": [round(v) for v in (x0, y0, x1, y1)], "days": DAYS,
           "fields": ["street", "class", "rough_capacity", "basis", "from", "to", "one_way", "line", "vehicles", "lane", "parked", "spaces", "inner_lane"], "streets": rows,
           "crashes": {"from": c["from"], "through": c["through"], "clock": clock, "per_year": round(sum(s[3] for s in spots)),
                       "kinds": c["kinds"], "places": spots, "reported": c["reported"]},
           "trips": {"fields": ["starts_parked", "ends_parked", "per_hour", "streets"], "periods": list(trips.PERIODS), "pace": pace, "fit": fit, "routes": routes},
           "vehicles": json.loads((INPUTS / "vehicles.json").read_text()), "commutes": json.loads((INPUTS / "commutes.json").read_text()),
           "accuracy": json.loads((HERE / "accuracy.json").read_text()),
           "water": [[round(10 * (v - o)) for p in g.exterior.coords for v, o in zip(p, (OX, OY))] for g in parts if g.area > 3000]}
    text = json.dumps(out, separators=(",", ":")) + "\n"
    (HERE / "data.json").write_text(text)
    print(len(rows), "street directions,", len(spots), "crash places,", out["crashes"]["per_year"], "crashes a year in view,", len(text) // 1024, "KB")


if __name__ == "__main__":
    main()
