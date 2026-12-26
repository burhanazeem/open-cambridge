"""Match street names, addresses and regulation rows to sides of City centerline segments.

Side 0 is the left of a centerline in its digitized direction and side 1 the right.
Distances are EPSG 2249, US survey feet.
"""
import collections, difflib, heapq, math, re
from functools import lru_cache
from pathlib import Path

SOURCES = Path(__file__).resolve().parent.parent / "sources"
TYPES = {"street": "st", "st": "st", "avenue": "ave", "ave": "ave", "av": "ave", "road": "rd", "rd": "rd",
         "place": "pl", "pl": "pl", "terrace": "ter", "terr": "ter", "ter": "ter", "tr": "ter", "court": "ct",
         "ct": "ct", "drive": "dr", "dr": "dr", "lane": "ln", "ln": "ln", "park": "pk", "pk": "pk",
         "parkway": "pkwy", "pkwy": "pkwy", "pky": "pkwy", "circle": "cir", "cir": "cir", "square": "sq",
         "sq": "sq", "way": "way", "highway": "hwy", "hwy": "hwy", "blvd": "blvd", "boulevard": "blvd",
         "turnpike": "tpke", "tpke": "tpke", "bridge": "brg", "ext": "ext", "extension": "ext"}
WORDS = {"massachusetts": "mass", "mount": "mt", "first": "1st", "second": "2nd", "third": "3rd", "fourth": "4th",
         "fifth": "5th", "sixth": "6th", "seventh": "7th", "eighth": "8th", "eight": "8th", "saint": "st",
         "monsignor": "msgr", "mgr": "msgr", "msr": "msgr", "medieros": "medeiros", "mederios": "medeiros",
         "john": "jf", "hawthorne": "hawthorn", "n": "north"}
# Spellings and former names in the schedules and tickets. Tested in order, by the start of the name.
ALIASES = [("gray garden e", "Gray Gardens East"), ("gray gardens e", "Gray Gardens East"), ("gray gardens w", "Gray Gardens West"),
           ("kendell", "Kendall St"), ("little mass", "Massachusetts Ave"), ("mass", "Massachusetts Ave"),
           ("cardinal", "Cardinal Medeiros Ave"), ("card", "Cardinal Medeiros Ave"), ("crd", "Cardinal Medeiros Ave"),
           ("mederios", "Cardinal Medeiros Ave"), ("medeiros", "Cardinal Medeiros Ave"), ("commercial", "Land Blvd"),
           ("bshp", "Bishop Allen Dr"), ("cambridge p", "Cambridgepark Dr"), ("cpl mc", "Corporal McTernan St"),
           ("cpl burn", "Corporal Burns Rd"), ("esses", "Essex St"), ("haravrd", "Harvard St"),
           ("jfk", "JFK St"), ("boylston", "JFK St"), ("obrien", "Monsignor OBrien Hwy"), ("austin", "Bishop Allen Dr")]
# Cardinal Medeiros Avenue was Portland Street when these rows were written.
ONCE_PORTLAND = {"Bristol St", "Hardwick St", "Marcella St", "Marney St", "Plymouth St", "Van Norden St", "Vandine St",
                 "Cornelius Way", "James Way", "Michael Way", "Binney St", "Lincoln St", "Webster Ave"}
COMPASS = {"n": (0, 1), "s": (0, -1), "e": (1, 0), "w": (-1, 0),
           "ne": (.7, .7), "nw": (-.7, .7), "se": (.7, -.7), "sw": (-.7, -.7)}
SPELLED = {"north": "n", "south": "s", "east": "e", "west": "w"}
OFFSET = re.compile(r"^\s*(\d+)\s*(?:'|’|ft|feet)?\s*(ne|nw|se|sw|n|s|e|w|north|south|east|west)\w*\s*(?:of\s+)?(.*)$", re.I)
FILLER = re.compile(r"\b(opposite|opp\.?|(e|w|n|s|sw|nw|ne|se)c?\.?\s*curb\s*line|[news]cl|ext\.? of|curb line|on median|w side|e side|from start)\b( of)?", re.I)


def key(point):
    return round(point[0]), round(point[1])


def normalize(name):
    name = re.sub(r"\(.*?\)", " ", name.lower()).replace("o'brien", "obrien")
    words = [WORDS.get(w, w) for w in re.sub(r"[.,'’]", " ", name).split()]
    kind = TYPES[words.pop()] if len(words) > 1 and words[-1] in TYPES else ""
    return " ".join(words), kind


@lru_cache(1)
def centerlines():
    """List of (record, coordinates) in file order. A multipart feature gives one entry per part."""
    import shapefile
    out, reader = [], shapefile.Reader(str(SOURCES / "TRANS_Centerlines.shp.zip"))
    for i in range(len(reader)):
        try:
            shape = reader.shape(i)
        except shapefile.ShapefileException:
            continue                        # one City row has no geometry
        breaks = [*shape.parts, len(shape.points)]
        for a, b in zip(breaks, breaks[1:]):
            if b - a > 1:
                out.append((reader.record(i).as_dict(), [tuple(p[:2]) for p in shape.points[a:b]]))
    return out


class Streets:
    def __init__(self):
        self.segments = centerlines()
        self.lengths = [sum(math.dist(a, b) for a, b in zip(line, line[1:])) for _, line in self.segments]
        self.by_street, self.nodes = collections.defaultdict(list), collections.defaultdict(list)
        self.names, self.bases = collections.defaultdict(set), collections.defaultdict(set)
        for i, (row, line) in enumerate(self.segments):
            self.by_street[row["Street"]].append(i)
            self.nodes[key(line[0])].append((i, 0))
            self.nodes[key(line[-1])].append((i, 1))
            for name in (row["Street"], row["Alias"]):
                if name:
                    self.names[normalize(name)].add(row["Street"])
        for (base, _), streets in self.names.items():
            self.bases[base] |= streets
        self.find = lru_cache(None)(self._find)

    def _find(self, text):
        text = re.sub(r"^\s*\W+|[*`#?\-]+\s*$", "", FILLER.sub(" ", text))
        text = re.sub(r"\s+\d{1,4}$", "", text).strip()
        base, kind = normalize(text)
        found = self.names.get((base, kind)) or self.bases.get(base)
        if not found:
            found = next(({street} for start, street in ALIASES if base.startswith(start) and street in self.by_street), None)
        if not found and len(base) > 3:
            close = difflib.get_close_matches(base, list(self.bases), 1, .82)
            if close:
                found = self.bases[close[0]]
                if kind:
                    found = {s for s in found if normalize(s)[1] == kind} or found
        return frozenset(found or ())

    # Regulation rows -------------------------------------------------------

    def on(self, node, streets):
        return [(i, end) for i, end in self.nodes[node] if self.segments[i][0]["Street"] in streets]

    def junctions(self, a, b):
        """Nodes where a street in a meets one in b. Allow for offset corners up to 130 feet apart."""
        both = [n for n in self.nodes if self.on(n, a) and self.on(n, b)]
        first, second = [n for n in self.nodes if self.on(n, a)], [n for n in self.nodes if self.on(n, b)]
        pairs = sorted((min(math.dist(p, q) for q in second), p) for p in first) if second else []
        near = [p for gap, p in pairs if gap < 60 and all(math.dist(p, n) > 130 for n in both)]
        return both + near or [p for gap, p in pairs[:1] if gap < 130]

    def routes(self, streets, source):
        """Shortest distances along the named street from a node."""
        far, back, queue = {source: 0}, {}, [(0, source)]
        while queue:
            d, node = heapq.heappop(queue)
            if d > far[node]:
                continue
            for i, end in self.on(node, streets):
                line = self.segments[i][1]
                other, total = key(line[0] if end else line[-1]), d + self.lengths[i]
                if total < far.get(other, math.inf):
                    far[other], back[other] = total, (node, i)
                    heapq.heappush(queue, (total, other))
        return far, back

    def path(self, back, source, target):
        out = []
        while target != source:
            target, i = back[target]
            out.append((i, 0, self.lengths[i]))
        return out

    def direction(self, i, end):
        line = self.segments[i][1]
        a, b = (line[-1], line[0]) if end else (line[0], line[-1])
        size = max(math.dist(a, b), 1e-6)
        return (b[0] - a[0]) / size, (b[1] - a[1]) / size

    def walk(self, streets, node, feet, compass, setback):
        """Point the given feet along the street from the near curb of the cross street."""
        want = COMPASS[compass]
        legs = [(self.direction(i, end)[0] * want[0] + self.direction(i, end)[1] * want[1], i, end) for i, end in self.on(node, streets)]
        if not legs or max(legs)[0] < .1:
            return None
        _, i, end = max(legs)
        left, seen = feet + setback(node, streets), set()
        while i not in seen:
            seen.add(i)
            if left <= self.lengths[i] + 25:
                left = min(left, self.lengths[i])
                return i, self.lengths[i] - left if end else left
            left -= self.lengths[i]
            line, u = self.segments[i][1], self.direction(i, end)
            node = key(line[0] if end else line[-1])
            onward = [(sum(p * q for p, q in zip(u, self.direction(j, f))), j, f) for j, f in self.on(node, streets) if j != i]
            if not onward or max(onward)[0] < 0:
                return None
            _, i, end = max(onward)
        return None

    def between(self, streets, a, b):
        (i, s), (j, t) = a, b
        if i == j:
            return [(i, min(s, t), max(s, t))]
        best = None
        for end in (0, 1):
            node = key(self.segments[i][1][-1 if end else 0])
            far, back = self.routes(streets, node)
            first = (i, s, self.lengths[i]) if end else (i, 0, s)
            for stop in (0, 1):
                goal = key(self.segments[j][1][-1 if stop else 0])
                last = (j, t, self.lengths[j]) if stop else (j, 0, t)
                if goal in far:
                    total = far[goal] + first[2] - first[1] + last[2] - last[1]
                    if best is None or total < best[0]:
                        best = total, [first, *self.path(back, node, goal), last]
        return best and best[1]

    def end(self, text):
        text = text.strip()
        offset = OFFSET.match(text)
        if offset:
            compass = offset[2].lower()
            return {"feet": float(offset[1]), "compass": SPELLED.get(compass, compass), "street": self.find(offset[3])}
        if re.search(r"city line|town line|somerville|som\.|bend|private|city of", text, re.I):
            return {"end": True, "compass": None}
        last = re.match(r"^(n|s|e|w|north\w*|south\w*|east\w*|west\w*)?\s*(to)?\s*(the)?\s*(dead)?\s*-?\s*end\b", text, re.I)
        if last:
            word = (last[1] or "").lower()
            return {"end": True, "compass": next((v for k, v in SPELLED.items() if word.startswith(k)), word or None)}
        return {"feet": 0, "compass": None, "street": self.find(re.sub(r"\b(easterly|westerly|northerly|southerly)\b", "", text, flags=re.I))}

    def resolve(self, street, start, end, setback):
        """Intervals (segment, from, to) for one schedule row, or None."""
        streets = self.find(street)
        tidy = []
        for text in (start, end):
            if streets & ONCE_PORTLAND:
                text = re.sub(r"(?i)portland st\.?(\(.*\))?", "Cardinal Medeiros Ave", text)
            text = re.sub(r"\(.*?\)", " ", text)
            text = re.sub(r"(?i)(?:^|(?<= ))austin st\.?", "Bishop Allen Dr", text)
            text = re.sub(r"(?i)elmwood st\b", "Elmwood Ave", text)
            tidy.append(re.sub(r"(?i)^(n&w|north|northerly|e|w|s|n|east|west|of|to|\s)+\s*(to|of)?\s*end$|^\w*erly$", "End", text))
        found = self._resolve(streets, *tidy, setback)
        for sibling in sorted(set().union(*(self.bases[normalize(s)[0]] for s in streets)) - streets) if not found else ():
            found = found or self._resolve(frozenset([sibling]), *tidy, setback)
        return found

    def _resolve(self, streets, start, end, setback):
        a, b = self.end(start), self.end(end)
        if a.get("end"):
            a, b = b, a
        if not streets:
            return None
        if a.get("end"):
            return [(i, 0, self.lengths[i]) for s in sorted(streets) for i in self.by_street[s]]
        if not a["street"] or not (b.get("end") or b["street"]) or a["street"] == streets:
            return None
        corner = lambda node: next((i, self.lengths[i] if e else 0) for i, e in self.on(node, streets))
        options = []
        others = [] if b.get("end") else self.junctions(streets, b["street"])
        for node in self.junctions(streets, a["street"]):
            far, back = self.routes(streets, node)
            here = self.walk(streets, node, a["feet"], a["compass"], setback) if a["feet"] else corner(node)
            if here is None:
                continue
            goals = [(n, corner(n)) for n in others if not b["feet"]] + [
                (None, self.walk(streets, n, b["feet"], b["compass"], setback)) for n in others if b.get("feet")]
            if b.get("end"):
                tips = [n for n in far if n != node and len(self.nodes[n]) == 1]
                tips = tips or ([max(far, key=far.get)] if len(far) > 1 else [])
                if b["compass"] in COMPASS:
                    toward = COMPASS[b["compass"]]
                    tips = [n for n in tips if (n[0] - node[0]) * toward[0] + (n[1] - node[1]) * toward[1] > 0] or tips
                goals = [(n, corner(n)) for n in sorted(tips, key=far.get)[:1]]
            for goal, there in goals:
                if there is None or (goal == node and not a["feet"]):
                    continue
                if goal is not None and not a["feet"]:
                    piece = self.path(back, node, goal) if goal in far else None
                else:
                    piece = self.between(streets, here, there)
                if piece:
                    options.append((sum(t - s for _, s, t in piece), piece))
        options = [o for o in options if o[0] > 3] or options
        return min(options, key=lambda o: o[0])[1] if options else None

    def sides(self, text, i, start, stop):
        """Sides of segment i that a schedule’s compass letters mean."""
        text = text.lower().replace(".", " ")
        letters = re.findall(r"\b(ne|nw|se|sw|n|s|e|w|north|south|east|west)\w{0,2}\b", text)
        if "both" in text or "all" in text or len(letters) > 1:
            return [0, 1]
        if not letters:
            return []
        middle = (start + stop) / 2
        a, b = self.at(i, max(start, middle - 40)), self.at(i, min(stop, middle + 40))
        if math.dist(a, b) < 1:
            a, b = self.segments[i][1][0], self.segments[i][1][-1]
        x, y = COMPASS[SPELLED.get(letters[0], letters[0])]
        lean = (-(b[1] - a[1]) * x + (b[0] - a[0]) * y) / max(math.dist(a, b), 1e-6)
        return [] if abs(lean) < .12 else [0 if lean > 0 else 1]

    def at(self, i, distance):
        line = self.segments[i][1]
        for a, b in zip(line, line[1:]):
            step = math.dist(a, b)
            if distance <= step:
                f = distance / max(step, 1e-9)
                return a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])
            distance -= step
        return line[-1]


class Ranges(Streets):
    """Place a ticket’s street address on one side of one block, using the City address ranges."""
    def __init__(self):
        super().__init__()
        self.ranges = collections.defaultdict(list)
        for i, (row, _) in enumerate(self.segments):
            for side, (a, b) in enumerate(((row["L_From"], row["L_To"]), (row["R_From"], row["R_To"]))):
                if a and b and a > 0 and b > 0:
                    self.ranges[row["Street"]].append((min(a, b), max(a, b), side, i))

    def locate(self, text):
        found = re.match(r"^\W*(OPP\.?(?:OSITE)?)?\s*#?\s*(\d+)[A-Z]?(?:\s*-\s*\d+)?\s+(.+?)$", text.upper().replace("0PP", "OPP").strip())
        if not found:
            return None                     # corners, lots and landmarks do not identify a side
        number, street = int(found[2]), re.sub(r"\s*@.*", "", found[3])
        street = re.sub(r",.*|\s+(POSTED|CAMB.*|OPP.*|@.*|\(.*|FRONT|REAR|HP|HHP|RES.*|PERMIT.*)$", "", street).strip()
        options = [(max(a - number, number - b, 0), i, side) for name in self.find(street)
                   for a, b, side, i in self.ranges.get(name, ()) if a % 2 == number % 2 and a - 2 <= number <= b + 2]
        if not options:
            return None
        _, i, side = min(options)
        return self.segments[i][0]["ID"], "LR"[1 - side if found[1] else side]
