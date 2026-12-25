"""MBTA bus routes through Cambridge from a local schedule ZIP: each route variant in each
direction, its stops in order, the days it runs and its path, clipped to the City boundary.

No requests, credentials or changes to the map. No trips or times are kept. A route pattern
is the MBTA's name for one variant of a route; its typicality says whether it is the usual
service (1), a regular deviation (2) or atypical (3). Detours (4) are temporary and left out,
as are rail replacement shuttles.
"""
import argparse
from collections import defaultdict
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

from layers.mbta import feed_date, records
from layers.shapes import (BOUNDARY_COMMIT, BOUNDARY_URL, SIMPLIFY_FT, cumulative, inside, load_boundary,
                           local, near, simplify)

TYPICALITY = {1: "typical", 2: "deviation", 3: "atypical"}
DAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")


def clip(points, ring):
    """The longest run of the path near the city, padded by one vertex at each end."""
    keep = [i for i, p in enumerate(points) if near(p, ring)]
    if not keep:
        return []
    return points[max(keep[0] - 1, 0): min(keep[-1] + 1, len(points) - 1) + 1]


def build(feed, boundary, checked=None):
    ring, boundary_digest = load_boundary(boundary)
    with ZipFile(feed) as archive:
        (info,) = records(archive, "feed_info")
        if info.get("feed_id") != "mbta-ma-us":
            raise ValueError("Expected the MBTA schedule feed (mbta-ma-us)")
        stops = {s["stop_id"]: s for s in records(archive, "stops")}
        cambridge = {k for k, s in stops.items() if s.get("municipality") == "Cambridge"}
        routes = {r["route_id"]: r for r in records(archive, "routes")
                  if r["route_type"] == "3" and not r["route_id"].startswith("Shuttle")}
        directions = {(d["route_id"], d["direction_id"]): d for d in records(archive, "directions")}
        patterns = {p["route_pattern_id"]: p for p in records(archive, "route_patterns")
                    if p["route_id"] in routes and p["route_pattern_typicality"] in ("1", "2", "3")}
        calendar = {c["service_id"]: c for c in records(archive, "calendar")}
        days, shape_of = defaultdict(set), {}
        rep = {p["representative_trip_id"]: pid for pid, p in patterns.items()}
        for t in records(archive, "trips"):
            pid = t.get("route_pattern_id")
            if pid in patterns:
                c = calendar.get(t["service_id"])
                if c:
                    days[pid].update(d for d in DAYS if c[d] == "1")
            if t["trip_id"] in rep:
                shape_of[rep[t["trip_id"]]] = t["shape_id"]
        sequence = defaultdict(list)
        for row in records(archive, "stop_times"):
            if row["trip_id"] in rep:
                sequence[rep[row["trip_id"]]].append((int(row["stop_sequence"]), row["stop_id"]))
        wanted = set(shape_of.values())
        raw = defaultdict(list)
        for row in records(archive, "shapes"):
            if row["shape_id"] in wanted:
                raw[row["shape_id"]].append((int(row["shape_pt_sequence"]),
                                             local(float(row["shape_pt_lon"]), float(row["shape_pt_lat"]))))
    digest = sha256(feed.read_bytes()).hexdigest()

    out_routes, out_stops = {}, {}
    for pid, p in sorted(patterns.items(), key=lambda kv: kv[1]["route_pattern_sort_order"]):
        order = [sid for _, sid in sorted(sequence.get(pid, []))]
        # A route belongs here if any of its variants stops in Cambridge.
        if not any(s in cambridge for s in order) or pid not in shape_of or not days.get(pid):
            continue
        path = clip([q for _, q in sorted(raw[shape_of[pid]])], ring)
        if len(path) < 2:
            continue
        here = []
        for sid in order:
            s = stops[sid]
            pt = local(float(s["stop_lon"]), float(s["stop_lat"]))
            if not inside(pt, ring):
                continue
            here.append(sid)
            stop = out_stops.setdefault(sid, {"id": sid, "name": s["stop_name"], "point": [round(pt[0], 1), round(pt[1], 1)],
                                              "routes": []})
            if p["route_id"] not in stop["routes"]:
                stop["routes"].append(p["route_id"])
        r = routes[p["route_id"]]
        route = out_routes.setdefault(p["route_id"], {
            "id": p["route_id"], "name": r["route_short_name"] or r["route_id"], "long_name": r["route_long_name"],
            "kind": r.get("route_desc", ""), "color": "#" + (r["route_color"] or "FFC72C"), "patterns": []})
        d = directions.get((p["route_id"], p["direction_id"]), {})
        route["patterns"].append({
            "id": pid, "name": p["route_pattern_name"], "direction": int(p["direction_id"]),
            "direction_name": d.get("direction", ""), "toward": d.get("direction_destination", ""),
            "typicality": TYPICALITY[int(p["route_pattern_typicality"])],
            "when": p["route_pattern_time_desc"] or None,
            "days": [x[:3].title() for x in DAYS if x in days[pid]],
            "stops": here,
            "line": [[round(e, 1), round(n, 1)] for e, n in simplify(path, SIMPLIFY_FT)],
        })
    return {
        "schema_version": 1,
        "layer": "bus-routes",
        "checked": checked or datetime.now().date().isoformat(),
        "meaning": ("MBTA bus routes with at least one stop in Cambridge, by route pattern (one variant in one "
                    "direction). Stops are listed in order, inside the City boundary only. days are the weekdays "
                    "on which the feed schedules any trip of that variant during its coverage. Paths are GTFS "
                    "service shapes clipped to the boundary plus margin: drawing aids, not surveyed lanes. No "
                    "trips or times are kept."),
        "grid": {"crs": "EPSG:2249", "unit": "US survey foot", "origin_east_north": [761000, 2963000],
                 "order": ["east", "north"], "precision_ft": 0.1},
        "feed": {"url": "https://cdn.mbta.com/MBTA_GTFS.zip", "feed_id": info["feed_id"], "feed_version": info["feed_version"],
                 "start": feed_date(info["feed_start_date"]), "end": feed_date(info["feed_end_date"]), "sha256": digest},
        "boundary": {"url": BOUNDARY_URL, "publisher": "City of Cambridge GIS", "license": "PDDL 1.0",
                     "commit": BOUNDARY_COMMIT[0], "commit_date": BOUNDARY_COMMIT[1], "sha256": boundary_digest},
        "routes": sorted(out_routes.values(), key=lambda r: (len(r["name"]), r["name"])),
        "stops": sorted(out_stops.values(), key=lambda s: s["id"]),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path, help="Local MBTA_GTFS.zip")
    parser.add_argument("boundary", type=Path, help="Local BOUNDARY_CityBoundary.geojson")
    parser.add_argument("--write", type=Path, help="Write the JSON record here")
    args = parser.parse_args()
    data = build(args.feed, args.boundary)
    if args.write:
        args.write.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"{data['feed']['feed_version']} · {len(data['routes'])} routes, "
          f"{sum(len(r['patterns']) for r in data['routes'])} variants, {len(data['stops'])} stops in Cambridge")
    for r in data["routes"]:
        print(f"  {r['name']}: {r['long_name']} · " + "; ".join(
            f"{p['name']} ({p['typicality']}, {','.join(p['days'])})" for p in r["patterns"]))


if __name__ == "__main__":
    main()
