"""Dated rail lines and stations in Cambridge, drawn on today's MBTA service shapes.

Reads the hand-written records in layers/rail_history_records.json, a local MBTA
schedule ZIP and the City boundary. Writes geometry for each record. No requests.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

from layers.mbta import records
from layers.shapes import (BOUNDARY_COMMIT, BOUNDARY_URL, SIMPLIFY_FT, cumulative, inside, load_boundary, local, near,
                             simplify, snap)

RECORDS = Path(__file__).with_name("rail_history_records.json")


def slice_line(points, cum, d0, d1):
    """The part of a line between two distances, with interpolated ends."""
    lo, hi = min(d0, d1), max(d0, d1)
    out = []
    for i in range(len(points) - 1):
        a, b = cum[i], cum[i + 1]
        if b < lo or a > hi or b == a:
            continue
        (x0, y0), (x1, y1) = points[i], points[i + 1]
        s, e = max(lo, a), min(hi, b)
        for d in ((s,) if not out else ()) + (e,):
            k = (d - a) / (b - a)
            out.append((x0 + k * (x1 - x0), y0 + k * (y1 - y0)))
    return out


def clip_runs(points, ring):
    """Runs of the line near the city. A line can leave and come back (Red Line via Davis)."""
    runs, run = [], []
    for p in points:
        if near(p, ring):
            run.append(p)
        elif run:
            runs.append(run)
            run = []
    if run:
        runs.append(run)
    return [r for r in runs if len(r) > 1]


def build(feed, boundary, records_path=RECORDS):
    data = json.loads(records_path.read_text())
    ring, boundary_digest = load_boundary(boundary)
    wanted = {r["route"] for r in data["records"] if r.get("route")}
    with ZipFile(feed) as archive:
        (info,) = records(archive, "feed_info")
        if info.get("feed_id") != "mbta-ma-us":
            raise ValueError("Expected the MBTA schedule feed (mbta-ma-us)")
        counts = Counter((t["route_id"], t["shape_id"]) for t in records(archive, "trips")
                         if t["route_id"] in wanted and t["direction_id"] == "0")
        stops = {s["stop_id"]: s for s in records(archive, "stops")}
        # The most frequent outbound shape stands for each route.
        chosen = {}
        for (route, shape), n in counts.most_common():
            chosen.setdefault(route, shape)
        raw = {}
        for row in records(archive, "shapes"):
            if row["shape_id"] in chosen.values():
                raw.setdefault(row["shape_id"], []).append(
                    (int(row["shape_pt_sequence"]), local(float(row["shape_pt_lon"]), float(row["shape_pt_lat"]))))
    feed_digest = sha256(feed.read_bytes()).hexdigest()
    missing = wanted - set(chosen)
    if missing:
        raise ValueError(f"Routes missing from the feed: {sorted(missing)}")
    lines = {}
    for route, shape in chosen.items():
        pts = [p for _, p in sorted(raw[shape])]
        lines[route] = (shape, pts, cumulative(pts))

    def stop_point(stop_id):
        if stop_id not in stops:
            raise ValueError(f"Stop {stop_id} is not in the feed")
        s = stops[stop_id]
        return local(float(s["stop_lon"]), float(s["stop_lat"]))

    out = []
    for r in data["records"]:
        item = {k: v for k, v in r.items() if k not in ("point_lonlat",)}
        if r["kind"] == "line":
            shape, pts, cum = lines[r["route"]]
            part = pts
            if r.get("from") and r.get("to"):
                d0, _ = snap(pts, cum, stop_point(r["from"]))
                d1, _ = snap(pts, cum, stop_point(r["to"]))
                part = slice_line(pts, cum, d0, d1)
            runs = clip_runs(part, ring)
            if not runs:
                raise ValueError(f"{r['id']}: no part of the line is near Cambridge")
            item["shape_id"] = shape
            item["lines"] = [[[round(e, 1), round(n, 1)] for e, n in simplify(run, SIMPLIFY_FT)] for run in runs]
        else:
            p = local(*r["point_lonlat"]) if r.get("point_lonlat") else stop_point(r["stop"])
            if not inside(p, ring):
                raise ValueError(f"{r['id']}: station point falls outside the City boundary")
            item["point"] = [round(p[0], 1), round(p[1], 1)]
        out.append(item)
    return {
        "schema_version": 1,
        "layer": "rail-history",
        "checked": data["checked"],
        "scope": data["scope"],
        "compiled_from": data["compiled_from"],
        "meaning": data["meaning"],
        "geometry": ("Lines follow the most frequent outbound shape in the MBTA schedule feed below, cut between "
                     "the named stations and clipped to the City boundary. Today's shape stands in for older "
                     "alignments. Estimated station points are marked."),
        "grid": {"crs": "EPSG:2249", "unit": "US survey foot", "origin_east_north": [761000, 2963000],
                 "order": ["east", "north"], "precision_ft": 0.1},
        "feed": {"url": "https://cdn.mbta.com/MBTA_GTFS.zip", "feed_version": info["feed_version"],
                 "sha256": feed_digest},
        "boundary": {"url": BOUNDARY_URL, "publisher": "City of Cambridge GIS", "license": "PDDL 1.0",
                     "commit": BOUNDARY_COMMIT[0], "commit_date": BOUNDARY_COMMIT[1], "sha256": boundary_digest},
        "records": out,
        "events": data.get("events", []),
        "not_yet_covered": data["not_yet_covered"],
    }


def markdown(records_path=RECORDS):
    """The dated records and events as a readable page, generated from the records file."""
    data = json.loads(records_path.read_text())

    def cite(src):
        label = src.get("title") or src.get("publisher") or src["url"]
        by = ", ".join(x for x in (src.get("publisher") if src.get("title") else None, src.get("published")) if x)
        mark = " (secondary)" if src.get("kind") == "secondary" else ""
        checked = f" Checked {src['checked']}." if src.get("checked") else (" Not re-checked." if src.get("kind") != "secondary" else "")
        quote = f' "{src["quote"]}"' if src.get("quote") else ""
        where = f" {src['locator']}." if src.get("locator") and src.get("locator") != "web article" else ""
        return f"[{label}]({src['url']}){' (' + by + ')' if by else ''}{mark}.{where}{quote}{checked}"

    def span(r):
        text = ", ".join(f"{a} to {b if b else 'today'}" for a, b in r["periods"])
        dates = r.get("dates")
        return text + (" (" + ", ".join(f"{k} {v}" for k, v in dates.items()) + ")" if dates else "")

    out = ["# Cambridge rail history: dated records and sources", "",
           "Generated from [rail_history_records.json](rail_history_records.json) by `python3 -m layers.history "
           "--markdown`. Edit the records file, not this page.", "", data["compiled_from"], "", data["meaning"], "",
           "## Lines and stations", ""]
    for r in data["records"]:
        name = r.get("name") or r["names"][-1][1]
        names = "" if r.get("name") or len(r["names"]) < 2 else " Names: " + ", ".join(f"{n} ({y})" for y, n in r["names"]) + "."
        out += [f"### {name}", "", f"Open {span(r)}.{names}" + (" Place estimated." if r.get("estimated") else ""), "",
                r["limits"], ""] + [f"- {cite(src)}" for src in r["sources"]] + [""]
    out += ["## Events", ""]
    for e in data.get("events", []):
        out += [f"### {e['year']}: {e['text']}", ""] + ([e["limits"], ""] if e.get("limits") else []) + \
               [f"- {cite(src)}" for src in e["sources"]] + [""]
    out += ["## Not yet covered", ""] + [f"- {x}" for x in data["not_yet_covered"]] + [""]
    return "\n".join(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feed", type=Path, nargs="?", help="Local MBTA_GTFS.zip")
    parser.add_argument("boundary", type=Path, nargs="?", help="Local BOUNDARY_CityBoundary.geojson")
    parser.add_argument("--write", type=Path, help="Write the JSON record here")
    parser.add_argument("--markdown", type=Path, help="Write the readable page of records and sources here")
    args = parser.parse_args()
    if args.markdown:
        args.markdown.write_text(markdown())
        if not args.feed:
            return
    data = build(args.feed, args.boundary)
    if args.write:
        args.write.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    for r in data["records"]:
        span = ", ".join(f"{a}-{b or 'today'}" for a, b in r["periods"])
        where = f"{len(r['lines'])} part(s)" if "lines" in r else ("estimated point" if r.get("estimated") else "station")
        print(f"{r['id']}: {span} · {where}")


if __name__ == "__main__":
    main()
