"""Rail service shapes and stations through Cambridge from a local MBTA schedule ZIP.

No requests, credentials or changes to the map. The output keeps the service
shapes in use on one date, clipped to the City boundary, and the stations on
them. It keeps no trips or times: the map shows only live positions and dated
history. A service shape is a drawing aid, not a surveyed track.
"""
import argparse
from datetime import date, datetime, timedelta
from hashlib import sha256
import json
import math
from pathlib import Path
from zipfile import ZipFile

from layers.mbta import feed_date, records

ORIGIN = (761000.0, 2963000.0)
ROUTES = ("Red", "Green-D", "Green-E", "CR-Fitchburg", "CR-Lowell")
# Lines are kept inside the City boundary plus this margin, so a train can be
# seen entering and leaving. Stations are listed only inside the boundary.
MARGIN_FT = 800.0
BOUNDARY_URL = ("https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/main/"
                "Boundary/City_Boundary/BOUNDARY_CityBoundary.geojson")
# Last commit to that file when checked. The repository gives no survey date for the boundary itself.
BOUNDARY_COMMIT = ("9a0a1c731dccf2e916142cac045397c12e2c3d77", "2020-06-15")
SIMPLIFY_FT = 2.0

# Massachusetts State Plane, Mainland zone (EPSG:2249): Lambert Conformal Conic
# on GRS 1980, in US survey feet. Checked against City centerline exports.
_A = 6378137.0
_F = 1 / 298.257222101
_E2 = _F * (2 - _F)
_E = math.sqrt(_E2)
_LAT1, _LAT2, _LAT0, _LON0 = map(math.radians, (42 + 41 / 60, 41 + 43 / 60, 41.0, -71.5))
_FE, _FN = 200000.0, 750000.0
_US_FOOT = 1200 / 3937


def _m(p):
    return math.cos(p) / math.sqrt(1 - _E2 * math.sin(p) ** 2)


def _t(p):
    s = math.sin(p)
    return math.tan(math.pi / 4 - p / 2) / ((1 - _E * s) / (1 + _E * s)) ** (_E / 2)


_N = (math.log(_m(_LAT1)) - math.log(_m(_LAT2))) / (math.log(_t(_LAT1)) - math.log(_t(_LAT2)))
_FC = _m(_LAT1) / (_N * _t(_LAT1) ** _N)
_R0 = _A * _FC * _t(_LAT0) ** _N


def local(lon, lat):
    """WGS84 longitude and latitude to local east and north in US survey feet.

    GTFS uses WGS84. The difference from NAD83 near Cambridge is about a meter,
    well inside the uncertainty of a service shape."""
    r = _A * _FC * _t(math.radians(lat)) ** _N
    theta = _N * (math.radians(lon) - _LON0)
    east = (_FE + r * math.sin(theta)) / _US_FOOT
    north = (_FN + _R0 - r * math.cos(theta)) / _US_FOOT
    return east - ORIGIN[0], north - ORIGIN[1]


def load_boundary(path):
    """The City boundary polygon (Cambridge GIS, PDDL) as a local ring, plus its digest."""
    raw = path.read_bytes()
    feature = json.loads(raw)["features"][0]["geometry"]
    if feature["type"] != "Polygon":
        raise ValueError("Expected the City boundary as a single polygon")
    ring = [local(lon, lat) for lon, lat in feature["coordinates"][0]]
    return ring, sha256(raw).hexdigest()


def inside(p, ring):
    x, y, hit, j = p[0], p[1], False, len(ring) - 1
    for i in range(len(ring)):
        (xi, yi), (xj, yj) = ring[i], ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def near(p, ring, margin=MARGIN_FT):
    if inside(p, ring):
        return True
    for (a, b), (c, d) in zip(ring, ring[1:]):
        dx, dy = c - a, d - b
        length2 = dx * dx + dy * dy or 1.0
        k = max(0.0, min(1.0, ((p[0] - a) * dx + (p[1] - b) * dy) / length2))
        if math.hypot(a + k * dx - p[0], b + k * dy - p[1]) <= margin:
            return True
    return False


def services_on(archive, day):
    """Service IDs that run on one date, from calendar plus calendar_dates exceptions."""
    key, weekday = day.strftime("%Y%m%d"), day.strftime("%A").lower()
    active = set()
    if "calendar.txt" in archive.namelist():
        for row in records(archive, "calendar"):
            if row["start_date"] <= key <= row["end_date"] and row[weekday] == "1":
                active.add(row["service_id"])
    if "calendar_dates.txt" in archive.namelist():
        for row in records(archive, "calendar_dates"):
            if row["date"] == key:
                (active.add if row["exception_type"] == "1" else active.discard)(row["service_id"])
    return active


def cumulative(points):
    out = [0.0]
    for (a, b), (c, d) in zip(points, points[1:]):
        out.append(out[-1] + math.hypot(c - a, d - b))
    return out


def snap(points, cum, p, start=0):
    """Distance along the line of the nearest point, searching from one segment on."""
    best, where = math.inf, cum[min(start, len(cum) - 1)]
    for i in range(start, len(points) - 1):
        (a, b), (c, d) = points[i], points[i + 1]
        dx, dy = c - a, d - b
        length2 = dx * dx + dy * dy
        k = 0.0 if not length2 else max(0.0, min(1.0, ((p[0] - a) * dx + (p[1] - b) * dy) / length2))
        gap = math.hypot(a + k * dx - p[0], b + k * dy - p[1])
        if gap < best:
            best, where = gap, cum[i] + k * math.sqrt(length2)
    return where, best


def simplify(points, tolerance):
    """Douglas-Peucker on local feet. Keeps both ends."""
    if len(points) < 3:
        return list(points)
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        (a, b), (c, d) = points[i], points[j]
        dx, dy = c - a, d - b
        norm = math.hypot(dx, dy) or 1.0
        far, at = -1.0, None
        for k in range(i + 1, j):
            gap = abs((points[k][0] - a) * dy - (points[k][1] - b) * dx) / norm
            if gap > far:
                far, at = gap, k
        if at is not None and far > tolerance:
            keep[at] = True
            stack += [(i, at), (at, j)]
    return [p for p, flag in zip(points, keep) if flag]


def clip_range(points, cum, ring):
    """The along-line interval near the city, padded by one vertex at each end."""
    keep = [i for i, p in enumerate(points) if near(p, ring)]
    if not keep:
        return None
    i, j = max(keep[0] - 1, 0), min(keep[-1] + 1, len(points) - 1)
    return i, j, cum[i], cum[j]


def build(path, boundary, day=None, checked=None):
    """Read the feed and return the service shapes and stations in use on one service date."""
    with path.open("rb") as stream:
        digest = sha256(stream.read()).hexdigest()
    with ZipFile(path) as archive:
        (info,) = records(archive, "feed_info")
        if info.get("feed_id") != "mbta-ma-us":
            raise ValueError("Expected the MBTA schedule feed (mbta-ma-us)")
        start = datetime.strptime(info["feed_start_date"], "%Y%m%d").date()
        end = datetime.strptime(info["feed_end_date"], "%Y%m%d").date()
        if day is None:
            # The first Wednesday in the feed: an ordinary weekday, chosen without judgement.
            day = start + timedelta(days=(2 - start.weekday()) % 7)
        if not start <= day <= end:
            raise ValueError(f"{day} is outside the feed's stated coverage {start} to {end}")
        services = services_on(archive, day)
        routes = {r["route_id"]: r for r in records(archive, "routes") if r["route_id"] in ROUTES}
        missing = set(ROUTES) - set(routes)
        if missing:
            raise ValueError(f"Routes missing from the feed: {sorted(missing)}")
        trips = {t["trip_id"]: t for t in records(archive, "trips")
                 if t["route_id"] in routes and t["service_id"] in services}
        if not trips:
            raise ValueError(f"No scheduled trips on {day} for {ROUTES}")
        shape_ids = {t["shape_id"] for t in trips.values()}
        raw = {}
        for row in records(archive, "shapes"):
            if row["shape_id"] in shape_ids:
                raw.setdefault(row["shape_id"], []).append(
                    (int(row["shape_pt_sequence"]), local(float(row["shape_pt_lon"]), float(row["shape_pt_lat"]))))
        stops = {s["stop_id"]: s for s in records(archive, "stops")}
        times = {}
        for row in records(archive, "stop_times"):
            if row["trip_id"] in trips:
                times.setdefault(row["trip_id"], []).append(row)

    ring, boundary_digest = load_boundary(boundary)
    shapes, shape_index = [], {}
    for sid in sorted(raw):
        pts = [p for _, p in sorted(raw[sid])]
        cum = cumulative(pts)
        span = clip_range(pts, cum, ring)
        if span is None:
            continue
        i, j, d0, d1 = span
        part = simplify(pts[i:j + 1], SIMPLIFY_FT)
        shape_index[sid] = (pts, cum, d0, d1, len(shapes))
        shapes.append({"id": sid, "line": [[round(e, 1), round(n, 1)] for e, n in part],
                       "length_ft": round(d1 - d0, 1)})

    route_order = list(ROUTES)
    stations, shape_route = {}, {}
    for tid in sorted(trips):
        trip = trips[tid]
        if trip["shape_id"] not in shape_index or tid not in times:
            continue
        pts, cum, d0, d1, s_index = shape_index[trip["shape_id"]]
        shape_route.setdefault(s_index, (trip["route_id"], int(trip["direction_id"] or 0)))
        for row in times[tid]:
            stop = stops[row["stop_id"]]
            p = local(float(stop["stop_lon"]), float(stop["stop_lat"]))
            dist, gap = snap(pts, cum, p)
            if not (d0 <= dist <= d1 and inside(p, ring)):
                continue
            parent = stop.get("parent_station") or stop["stop_id"]
            station = stations.setdefault(parent, {"id": parent, "name": (stops.get(parent) or stop)["stop_name"],
                                                   "routes": set(), "points": [], "max_snap_ft": 0.0})
            station["routes"].add(trip["route_id"])
            station["points"].append(p)
            station["max_snap_ft"] = max(station["max_snap_ft"], gap)
    for i, shape in enumerate(shapes):
        route, direction = shape_route.get(i, (None, None))
        shape["route"], shape["direction"] = route, direction

    out_stations = []
    for sid in sorted(stations):
        s = stations[sid]
        e = sum(p[0] for p in s["points"]) / len(s["points"])
        n = sum(p[1] for p in s["points"]) / len(s["points"])
        out_stations.append({"id": sid, "name": s["name"], "point": [round(e, 1), round(n, 1)],
                             "routes": sorted(s["routes"], key=route_order.index),
                             "max_snap_ft": round(s["max_snap_ft"], 1)})
    return {
        "schema_version": 1,
        "layer": "service-shapes",
        "checked": checked or date.today().isoformat(),
        "service_date": day.isoformat(),
        "grid": {"crs": "EPSG:2249", "unit": "US survey foot", "origin_east_north": list(ORIGIN),
                 "order": ["east", "north"], "precision_ft": 0.1},
        "feed": {"url": "https://cdn.mbta.com/MBTA_GTFS.zip", "feed_id": info["feed_id"],
                 "feed_version": info["feed_version"], "start": feed_date(info["feed_start_date"]),
                 "end": feed_date(info["feed_end_date"]), "sha256": digest},
        "boundary": {"url": BOUNDARY_URL, "publisher": "City of Cambridge GIS", "license": "PDDL 1.0",
                     "commit": BOUNDARY_COMMIT[0], "commit_date": BOUNDARY_COMMIT[1],
                     "sha256": boundary_digest, "margin_ft": MARGIN_FT},
        "meaning": ("GTFS service shapes in use on service_date, clipped to the City boundary plus margin_ft, with "
                    "the stations on them. A shape is a drawing aid, not a surveyed track centerline. The Red Line "
                    "runs underground through Cambridge; data/rail-depth.json estimates where and how deep. No trips "
                    "or times are kept."),
        "routes": [{"id": r, "name": routes[r]["route_long_name"], "color": "#" + routes[r]["route_color"],
                    "type": int(routes[r]["route_type"])} for r in route_order],
        "shapes": shapes,
        "stations": out_stations,
    }


def summary(data):
    counts = {}
    for shape in data["shapes"]:
        counts[shape["route"]] = counts.get(shape["route"], 0) + 1
    lines = [f"{data['feed']['feed_version']} · shapes in use on {data['service_date']}",
             f"{len(data['shapes'])} shapes, {len(data['stations'])} stations"]
    lines += [f"  {k}: {v} shapes" for k, v in counts.items()]
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path, help="Local MBTA_GTFS.zip")
    parser.add_argument("boundary", type=Path, help="Local BOUNDARY_CityBoundary.geojson")
    parser.add_argument("--date", help="Service date YYYY-MM-DD (default: first Wednesday in the feed)")
    parser.add_argument("--write", type=Path, help="Write the JSON record here")
    args = parser.parse_args()
    day = date.fromisoformat(args.date) if args.date else None
    data = build(args.feed, args.boundary, day)
    if args.write:
        args.write.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(summary(data))


if __name__ == "__main__":
    main()
