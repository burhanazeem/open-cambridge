"""Fit illustrative STOP signs to matching Schedule B approaches and City paint.

All coordinates and lengths below use local tenths of US survey feet.
See APPROACH-SIGNS.md for reconstruction, dates and exclusions.
"""
import argparse
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import streets
import shapely as geo
from walk.tactile import surfaces

SCHEDULE = "6534e52ee5b323f9ed81ad1bbe381b9581e2f63634d89ab940c958d3ac6d9d0a"
HEADINGS = ("E", "NE", "N", "NW", "W", "SW", "S", "SE")
INDEX = HERE / "approach-signs.csv"
OUTPUT = HERE / "approach-signs.json"


def normalize(name):
    return (name.lower().replace(".", "").replace("mt auburn", "mount auburn")
            .replace("mass ave", "massachusetts ave").replace(" terr", " ter")
            .replace(" lane", " ln"))


def schedule_row(line):
    # Require one installation date and no later removal column. Leave
    # bike-only controls, signal notes, yields and unclear labels unresolved.
    row = re.fullmatch(
        r"(.+?) {2,}(.+?) {2,}([NEWS]{1,2}(?: *& *[NEWS]{1,2})?|Both|North|SB|w)"
        r" +Stop +\d+/\d+/\d{4}(?: +[\w-]+)?", line.strip())
    if not row:
        return
    street, cross, heading = row.groups()
    for d in heading.replace(" ", "").split("&"):
        d = {"North": "N", "SB": "S", "w": "W"}.get(d, d)
        if d == "Both" or d in HEADINGS:
            yield normalize(street), normalize(cross), d


def from_pdf(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SCHEDULE:
        raise ValueError("Schedule B has changed. Review dates and removals before use.")
    text = subprocess.check_output(["pdftotext", "-layout", str(path), "-"], text=True)
    pages = text.rstrip().split("\f")
    if len(pages) != 15:
        raise ValueError("Unexpected Schedule B pagination")
    for page, body in enumerate(pages, 1):
        rows = [line for line in body.splitlines() if re.match(r"^    \S", line)
                and "Street Stopped" not in line]
        if len(rows) != {1: 40, 15: 9}.get(page, 43):
            raise ValueError(f"Review Schedule B table layout on page {page}")
        for number, line in enumerate(rows, 1):
            for street, cross, heading in schedule_row(line):
                yield page, number, street, cross, heading


def layers(name, fields):
    archive = streets.source(ROOT / "sources", name, False)
    east, north = streets.ORIGIN
    for record, shape in streets.read(archive, fields, Counter()):
        if len(shape.parts) == 1:
            yield record, [((x - east) * 10, (y - north) * 10)
                           for x, y in shape.points]


def approaches():
    nodes = defaultdict(list)
    for r, points in layers("TRANS_Centerlines", ["Street", "Direction", "ROADWAYS"]):
        for step in (1, -1):
            # Trace outward from the junction. Drivers must be able to travel
            # *towards* it in the City's one-way field.
            line = geo.LineString(points[::step])
            key = tuple(map(round, line.coords[0]))
            inbound = r.Direction in ("0", str(-step)) and r.ROADWAYS == "F"
            nodes[key].append((r.Street, inbound, r.oid + 1, line, r.Direction == "0"))
    index = defaultdict(list)
    for arms in nodes.values():
        for name, inbound, row, line, two_way in arms:
            if not inbound:
                continue
            for other in sorted({arm[0] for arm in arms} - {name}):
                index[normalize(name), normalize(other)].append((name, other, row, line, two_way))
    return index


def matches_heading(angle, heading):
    return heading == "Both" or math.cos(angle - HEADINGS.index(heading) * math.pi / 4) < -0.75


def matching_bar(g, node, dx, dy, two_way, length):
    # dx,dy faces approaching traffic. -dy,dx is the driver's right.
    def local(x, y):
        x, y = x - node.x, y - node.y
        return x * dx + y * dy, -x * dy + y * dx

    center = g.centroid
    station, offset = local(center.x, center.y)
    along, across = zip(*(local(x, y) for x, y in g.coords))
    width = max(across) - min(across)
    return (120 <= station <= min(600, length * .8) and
            (0 if two_way else -40) <= offset <= 130 and
            min(across) <= 70 and max(across) >= 50 and 75 <= width <= 400 and
            max(along) - min(along) <= .5 * width + 15)


def near(index, point, distance):
    return len(index.query(point, predicate="dwithin", distance=distance)) > 0


class Street:
    def __init__(self):
        with gzip.open(HERE / "streets.json.gz") as f:
            city = json.load(f)
        self.walks = surfaces(city, "walks")
        self.roads = surfaces(city, "roads")
        self.drives = surfaces(city, "drives", "parking")
        with gzip.open(ROOT / "grid/core.json.gz") as f:
            rows = json.load(f)["rows"]
        points = defaultdict(list)
        for r in rows:
            if r[0] in ("ramp", "signal", "sign", "pole", "extraLight", "bin", "hydrant"):
                points[r[0]].append(geo.Point(r[8][0]))
        self.signals = geo.STRtree(points.pop("signal"))
        ramps = points.pop("ramp")
        ramps.extend(geo.Point(x, y) for _, x, y, _ in json.loads((HERE / "tactile.json").read_text()))
        self.ramps = geo.STRtree(ramps)
        posts = [p for group in points.values() for p in group]
        posts.extend(geo.Point(x, y) for k in ("trees", "lights") for x, y, *_ in city[k])
        posts.extend(geo.Point(x, y) for k, x, y, *_ in json.loads((HERE / "furniture.json").read_text())
                     if k == "rack")
        self.posts = geo.STRtree(posts)
        bars = [(r.oid + 1, geo.LineString(p)) for r, p in layers("TRAFFIC_PavementMarkings", ["TYPE"])
                if r.TYPE == "PM-STOPLINE"]
        self.bar_rows, lines = zip(*bars)
        self.bars = geo.STRtree(lines)

    def post(self, bar, dx, dy):
        # Trace toward the right-hand curb. Try small shifts to avoid
        # fixtures and ramps. Check clearance after rounding the final pose.
        for shift in (0, 20, -20, 40, -40, 60, -60):
            p = geo.Point(bar.x + shift * dx, bar.y + shift * dy)
            ray = geo.LineString([p, (p.x - 260 * dy, p.y + 260 * dx)])
            walk = geo.union_all(self.walks.geometries[self.walks.query(ray)])
            if not walk.intersects(ray):
                continue
            curb = p.distance(walk.intersection(ray))
            if curb > 235 or not near(self.roads, ray.interpolate(max(0, curb - 10)), 0):
                continue
            q = geo.Point(*map(round, ray.interpolate(curb + 20).coords[0]))
            if (walk.contains(q) and q.distance(walk.boundary) >= 13 and
                    not near(self.roads, q, 14) and not near(self.drives, q, 10) and
                    not near(self.posts, q, 35) and not near(self.ramps, q, 45)):
                return int(q.x), int(q.y)

    def pose(self, line, two_way, heading):
        node = geo.Point(line.coords[0])
        probe = line.interpolate(400)
        angle = math.atan2(probe.y - node.y, probe.x - node.x)
        if not matches_heading(angle, heading) or near(self.signals, node, 1000):
            return
        dx, dy = math.cos(angle), math.sin(angle)
        matches = [i for i in self.bars.query(node, predicate="dwithin", distance=650)
                   if matching_bar(self.bars.geometries[i], node, dx, dy, two_way, line.length)]
        if len(matches) != 1:
            return
        i = matches[0]
        bar = self.bars.geometries[i].centroid
        if not near(self.roads, bar, 0):
            return
        post = self.post(bar, dx, dy)
        if post:
            return *post, round(angle, 5), self.bar_rows[i]


def build(rows):
    street, index = Street(), approaches()
    result, links, seen = [], [], set()
    for page, number, name, cross, heading in rows:
        if cross == "river st" and name in {"kinnaird st", "pleasant st", "cottage st", "william st"}:
            continue  # River Street has its own sign and curb study.
        if name == "franklin st" and cross in {"river st", "western ave"}:
            continue  # The 2026 reconstruction notice specifies new signals.
        arms = index[name, cross]
        if len({line.coords[0] for _, _, _, line, _ in arms}) != 1:
            continue
        for road, other, axis, line, two_way in arms:
            pose = street.pose(line, two_way, heading)
            if not pose or pose[3] in seen:
                continue
            seen.add(pose[3])
            links.append([page, number, road, other, heading, axis, pose[3]])
            result.append(["stop", *pose, page, number])
    return links, {"signs": result}


def offline():
    with INDEX.open() as f:
        for r in csv.DictReader(f):
            yield (int(r["page"]), int(r["row"]), normalize(r["street"]),
                   normalize(r["cross"]), r["heading"])


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--schedule", type=Path, help="Reconsider every row using the pinned City PDF")
    parser.add_argument("--check", action="store_true", help="Compare without changing either output")
    options = parser.parse_args()
    links, data = build(from_pdf(options.schedule) if options.schedule else offline())
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(["page", "row", "street", "cross", "heading", "centerline_row", "paint_row"])
    writer.writerows(links)
    if options.schedule and not options.check:
        INDEX.write_text(buffer.getvalue())
    elif INDEX.read_text() != buffer.getvalue():
        raise SystemExit("Recheck the approach index with the pinned Schedule B PDF")
    encoded = json.dumps(data, separators=(",", ":")) + "\n"
    if options.check:
        if OUTPUT.read_text() != encoded:
            raise SystemExit("Rebuild the illustrated approach signs")
    else:
        OUTPUT.write_text(encoded)
    print(len(links), "illustrative STOP signs")


if __name__ == "__main__":
    run()
