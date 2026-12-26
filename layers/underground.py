"""Which stretches of each service shape are underground, and an estimated track depth.

Grade comes from the MassGIS MBTA rapid transit arcs (GRADE 7 is underground subway).
Depth is ESTIMATED from the MBTA schedule feed's pathways: the net number of steps from
each platform up to street level, times an assumed riser height, plus an assumed platform
height above the rails. Between stations the depth is interpolated, falling to zero at a
portal where the grade changes. Nothing here is a survey. No requests.
"""
import argparse
from collections import defaultdict
from hashlib import sha256
import heapq
import io
import json
import math
from pathlib import Path
import struct
from zipfile import ZipFile

from layers.mbta import records
from layers.shapes import cumulative, snap, local

MASSGIS_URL = "https://s3.us-east-1.amazonaws.com/download.massgis.digital.mass.gov/shapefiles/state/mbta_rapid_transit.zip"
MASSGIS_EDITION = "2025-11"
GRADES = {1: "Above ground, private right of way", 2: "Light rail with reservation in street",
          3: "Light rail or bus in street with traffic", 4: "Elevated", 6: "Open cut", 7: "Underground subway"}
LINE_OF = {"Red": "RED", "Green-D": "GREEN", "Green-E": "GREEN"}
RISER_IN = 7.0               # assumed height of one step
PLATFORM_ABOVE_RAIL_FT = {"Red": 4.0, "Green-D": 0.67, "Green-E": 0.67}   # assumed platform height above the rails
BEYOND_FT = 3000.0   # a platform past the end of a clipped shape still counts, measured from that end
MATCH_FT = 150.0
METRE_TO_US_FOOT = 3937 / 1200
ORIGIN = (761000.0, 2963000.0)


def read_arcs(zip_path):
    """Polyline arcs and their LINE and GRADE from MBTA_ARC in the MassGIS ZIP, in local feet."""
    with ZipFile(zip_path) as z:
        shp, dbf = z.read("MBTA_ARC.shp"), z.read("MBTA_ARC.dbf")
    # dBASE header, field descriptors, then fixed-width records.
    count, header, size = struct.unpack("<IHH", dbf[4:12])
    fields, pos = [], 32
    while dbf[pos] != 0x0D:
        name = dbf[pos:pos + 11].split(b"\0")[0].decode()
        fields.append((name, dbf[pos + 16]))
        pos += 32
    rows = []
    for i in range(count):
        rec, at, row = dbf[header + i * size: header + (i + 1) * size], 1, {}
        for name, width in fields:
            row[name] = rec[at:at + width].decode("latin-1").strip()
            at += width
        rows.append(row)
    arcs, pos = [], 100
    while pos < len(shp):
        _, length = struct.unpack(">ii", shp[pos:pos + 8])
        body = shp[pos + 8: pos + 8 + length * 2]
        pos += 8 + length * 2
        if struct.unpack("<i", body[:4])[0] != 3:
            arcs.append([])
            continue
        parts, points = struct.unpack("<ii", body[36:44])
        starts = list(struct.unpack(f"<{parts}i", body[44:44 + 4 * parts])) + [points]
        xy = struct.unpack(f"<{2 * points}d", body[44 + 4 * parts: 44 + 4 * parts + 16 * points])
        pts = [(xy[2 * k] * METRE_TO_US_FOOT - ORIGIN[0], xy[2 * k + 1] * METRE_TO_US_FOOT - ORIGIN[1])
               for k in range(points)]
        arcs.append([pts[starts[j]:starts[j + 1]] for j in range(parts)])
    if len(arcs) != len(rows):
        raise ValueError("MBTA_ARC shapes and records differ in count")
    return [(row["LINE"], int(row["GRADE"] or 0), parts) for row, parts in zip(rows, arcs)]


def nearest_grade(p, arcs, line):
    best, grade = MATCH_FT, None
    for name, g, parts in arcs:
        if name != line:
            continue
        for part in parts:
            for (a, b), (c, d) in zip(part, part[1:]):
                dx, dy = c - a, d - b
                k = max(0.0, min(1.0, ((p[0] - a) * dx + (p[1] - b) * dy) / (dx * dx + dy * dy or 1.0)))
                gap = math.hypot(a + k * dx - p[0], b + k * dy - p[1])
                if gap < best:
                    best, grade = gap, g
    return grade if grade in GRADES else None


def platform_steps(archive):
    """Net steps from each platform up to a street-level node, over walkways and stairs only.

    Escalators and elevators record no step count, so paths through them are not used.
    Returns {stop_id: steps} using the largest climb found, since a shorter count can stop
    at an intermediate street-level node such as a busway."""
    levels = {r["level_id"]: float(r["level_index"]) for r in records(archive, "levels")}
    stops = {r["stop_id"]: r for r in records(archive, "stops")}
    graph = defaultdict(list)
    for p in records(archive, "pathways"):
        if p["pathway_mode"] in ("4", "5") or (p["pathway_mode"] == "2" and not p["stair_count"]):
            continue
        steps = int(p["stair_count"] or 0)
        graph[p["from_stop_id"]].append((p["to_stop_id"], steps))
        if p["is_bidirectional"] == "1":
            graph[p["to_stop_id"]].append((p["from_stop_id"], -steps))
    out = {}
    for sid, stop in stops.items():
        if stop.get("location_type") not in ("", "0") or not stop.get("level_id"):
            continue
        seen, queue, found = {sid: 0}, [(0, sid, 0)], []
        while queue:
            hops, node, steps = heapq.heappop(queue)
            if node != sid and levels.get(stops.get(node, {}).get("level_id")) == 0:
                found.append(steps)
                continue
            for nxt, k in graph[node]:
                if nxt not in seen or seen[nxt] > hops + 1:
                    seen[nxt] = hops + 1
                    heapq.heappush(queue, (hops + 1, nxt, steps + k))
        if found:
            out[sid] = max(found, key=abs)
    return out, stops


def build(feed, massgis, schedule_path):
    schedule = json.loads(schedule_path.read_text())
    arcs = read_arcs(massgis)
    with ZipFile(feed) as archive:
        steps, stops = platform_steps(archive)
        wanted = {s["id"] for s in schedule["shapes"]}
        trips = {t["shape_id"]: t["trip_id"] for t in records(archive, "trips") if t["shape_id"] in wanted}
        trip_stops = defaultdict(list)
        want_trips = set(trips.values())
        for row in records(archive, "stop_times"):
            if row["trip_id"] in want_trips:
                trip_stops[row["trip_id"]].append(row["stop_id"])
    shape_route = {i: s["route"] for i, s in enumerate(schedule["shapes"])}
    out_shapes, out_stations = [], {}
    for i, shape in enumerate(schedule["shapes"]):
        route, line = shape_route.get(i), LINE_OF.get(shape_route.get(i))
        pts = [tuple(p) for p in shape["line"]]
        cum = cumulative(pts)
        if not line:
            out_shapes.append({"id": shape["id"], "route": route, "grade": None, "depth_ft": None,
                               "note": "Not in the MassGIS rapid transit layer. Drawn at the surface."})
            continue
        grade = [nearest_grade(p, arcs, line) for p in pts]
        # Control points: platforms on this shape with a step count, and portals or ramps.
        under, over = [], []
        for sid in trip_stops.get(trips.get(shape["id"]), []):
            stop = stops[sid]
            if sid not in steps:
                continue
            p = local(float(stop["stop_lon"]), float(stop["stop_lat"]))
            d, gap = snap(pts, cum, p)
            if d <= 0 or d >= cum[-1]:
                if gap > BEYOND_FT:
                    continue
                d = -gap if d <= 0 else cum[-1] + gap
                k = 0 if d < 0 else len(cum) - 1
            elif gap > 400:
                continue
            else:
                k = min(range(len(cum)), key=lambda j: abs(cum[j] - d))
            rise, allowance = steps[sid] * RISER_IN / 12, PLATFORM_ABOVE_RAIL_FT[route]
            parent = stop.get("parent_station") or sid
            row = {"stop_id": sid, "station": stops.get(parent, stop)["stop_name"],
                   "platform": stop.get("platform_name") or stop["stop_name"], "steps_to_street": steps[sid]}
            if grade[k] == 7 and rise > 0:
                under.append((d, rise + allowance))
                out_stations.setdefault(sid, {**row, "rise_ft": round(rise, 1), "track_depth_ft": round(rise + allowance, 1)})
            elif grade[k] == 4 and rise < 0:
                over.append((d, -rise - allowance))
                out_stations.setdefault(sid, {**row, "rise_ft": round(rise, 1), "track_height_ft": round(-rise - allowance, 1)})
        for k in range(1, len(pts)):
            if None in (grade[k], grade[k - 1]):
                continue
            mid = (cum[k] + cum[k - 1]) / 2
            if (grade[k] == 7) != (grade[k - 1] == 7):
                under.append((mid, 0.0))
            if (grade[k] == 4) != (grade[k - 1] == 4):
                over.append((mid, 0.0))

        def profile(control, wanted):
            control = sorted(control)
            out = []
            for k, g in enumerate(grade):
                if g != wanted or not control:
                    out.append(None if g is None or g == wanted else 0.0)
                    continue
                d = cum[k]
                before = [c for c in control if c[0] <= d]
                after = [c for c in control if c[0] >= d]
                if before and after:
                    (d0, z0), (d1, z1) = before[-1], after[0]
                    z = z0 if d1 == d0 else z0 + (z1 - z0) * (d - d0) / (d1 - d0)
                else:
                    z = (before or after)[-1 if before else 0][1]
                out.append(round(z, 1))
            return out
        out_shapes.append({"id": shape["id"], "route": route, "grade": grade,
                           "depth_ft": profile(under, 7), "height_ft": profile(over, 4)})
    return {
        "schema_version": 1,
        "layer": "rail-depth",
        "meaning": ("grade follows the MassGIS MBTA rapid transit arcs. depth_ft (underground, grade 7) and "
                    "height_ft (elevated, grade 4) are ESTIMATES of how far the rails lie below or above street level "
                    "at each vertex of the service shape in data/service-shapes.json. At a platform they come from the "
                    "net steps to the street times the assumed riser, with the assumed platform height above the rails. "
                    "Between platforms they are interpolated, and they fall to zero where the grade changes. "
                    "Where grade is unknown, depth_ft and height_ft are both null. "
                    "They are not a survey, a datum, a tunnel profile or a structure height."),
        "assumptions": {"riser_in": RISER_IN, "platform_above_rail_ft": PLATFORM_ABOVE_RAIL_FT, "beyond_end_ft": BEYOND_FT,
                        "match_ft": MATCH_FT, "paths": "walkways and stairs only; escalators and elevators have no step count"},
        "grades": GRADES,
        "sources": {
            "massgis": {"url": MASSGIS_URL, "edition": MASSGIS_EDITION, "layer": "MBTA_ARC",
                        "sha256": sha256(massgis.read_bytes()).hexdigest()},
            "feed": {"url": schedule["feed"]["url"], "feed_version": schedule["feed"]["feed_version"],
                     "sha256": sha256(feed.read_bytes()).hexdigest(), "tables": ["pathways", "levels", "stops"]},
            "shapes": "data/service-shapes.json",
        },
        "stations": sorted(out_stations.values(), key=lambda s: s["stop_id"]),
        "shapes": out_shapes,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path, help="Local MBTA_GTFS.zip")
    parser.add_argument("massgis", type=Path, help="Local mbta_rapid_transit.zip from MassGIS")
    parser.add_argument("--shapes", type=Path, default=Path("data/service-shapes.json"))
    parser.add_argument("--write", type=Path, help="Write the JSON record here")
    args = parser.parse_args()
    data = build(args.feed, args.massgis, args.shapes)
    if args.write:
        args.write.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    for s in data["stations"]:
        where = (f"about {s['track_depth_ft']} ft down to the rails" if "track_depth_ft" in s
                 else f"about {s['track_height_ft']} ft up to the rails")
        print(f"{s['station']} · {s['platform']}: {s['steps_to_street']} steps, {where}")


if __name__ == "__main__":
    main()
