"""A proposed passenger rail service on the Grand Junction through Cambridge, from local inputs.

This is a what-could-be layer. It draws the service described in the Grand Junction Transit Study
(WSP for the Cambridge Redevelopment Authority, final report October 2024): two tracks from Memorial
Drive to the Fitchburg Line, trains every 15 minutes between a future West Station and North Station,
and four Cambridge stations at the study's preferred platform sites. Nothing here is planned, funded
or built. Positions come from today's track; the study's own figures give the rest.

Inputs, all kept outside the repository:
- MassGIS Trains (TRAINS_ARC), the Grand Junction features as GeoJSON in WGS84
- FRA Highway-Rail Crossing Inventory rows for Cambridge (data.transportation.gov m2f8-22s6), JSON
- City of Cambridge street centerlines (TRANS_Centerlines.geojson) and City boundary
No requests, credentials or changes to the map.
"""
import argparse
import json
import math
from pathlib import Path

from layers.shapes import MARGIN_FT, BOUNDARY_URL, BOUNDARY_COMMIT, load_boundary, local, near

STUDY = {
    "title": "Grand Junction Transit Study, Final Report",
    "author": "WSP for the Cambridge Redevelopment Authority",
    "date": "2024-10",
    "url": ("https://static1.squarespace.com/static/51f173a6e4b04fc573b07c0c/t/66fdb181a166dc7a69381c93/"
            "1727902087322/CRA_GrandJunctionTransitStudy_10.02.2024.pdf"),
    "page": "https://www.cambridgeredevelopment.org/grand-junction-transit-feasibility-study",
}
TRAINS_URL = "https://www.mass.gov/info-details/massgis-data-trains"
FRA_URL = "https://data.transportation.gov/Railroads/Crossing-Inventory-Data-Form-71-Current/m2f8-22s6"
CENTERLINES_URL = ("https://raw.githubusercontent.com/cambridgegis/cambridgegis_data/main/"
                   "Trans/Street_Centerlines/TRANS_Centerlines.geojson")

# Study, Table 56 (p. 5-31): side platforms, high level.
PLATFORM = {"length_ft": 250, "width_ft": 12, "height_in": 8, "edge_from_track_center_ft": 5 + 7 / 12,
            "track_centers_ft": 14}
GAP_FT = 40  # Platform end to the edge of the crossing. ESTIMATE, not from the study.
# Study, Tables 43 and 44 (p. 5-15): minutes from the start of the trip, arrival and departure.
TIMETABLE = {
    "northbound": {"from": "West Station", "to": "North Station", "minutes": 17.5, "stops": [
        ["West Station", None, 0.0], ["Cambridgeport", 4.5, 5.0], ["Mass. Ave", 6.2, 6.7],
        ["Kendall Square", 8.0, 8.5], ["Eastern Cambridge", 9.8, 10.3], ["North Station", 17.5, None]]},
    "southbound": {"from": "North Station", "to": "West Station", "minutes": 17.5, "stops": [
        ["North Station", None, 0.0], ["Eastern Cambridge", 7.2, 7.7], ["Kendall Square", 9.0, 9.5],
        ["Mass. Ave", 10.8, 11.3], ["Cambridgeport", 12.5, 13.0], ["West Station", 17.5, None]]},
}


def thin(ring, step):
    """Keep ring points at least step feet apart, rounded to a tenth of a foot."""
    out = [ring[0]]
    for p in ring[1:]:
        if math.dist(p, out[-1]) >= step:
            out.append(p)
    return [[round(x, 1), round(y, 1)] for x, y in out]


def cumulative(line):
    out = [0.0]
    for (a, b), (c, d) in zip(line, line[1:]):
        out.append(out[-1] + math.hypot(c - a, d - b))
    return out


def project(line, cum, p):
    """Distance along the line of the closest point to p, and how far p is from it."""
    best = (math.inf, 0.0)
    for i in range(len(line) - 1):
        (a, b), (c, d) = line[i], line[i + 1]
        dx, dy = c - a, d - b
        L2 = dx * dx + dy * dy or 1e-9
        t = max(0.0, min(1.0, ((p[0] - a) * dx + (p[1] - b) * dy) / L2))
        x, y = a + t * dx, b + t * dy
        off = math.hypot(p[0] - x, p[1] - y)
        if off < best[0]:
            best = (off, cum[i] + t * math.sqrt(L2))
    return best[1], best[0]


def chain(segments, tol=6.0):
    """Join line segments end to end into the longest single run."""
    segs = [list(s) for s in segments if len(s) > 1]
    runs = []
    while segs:
        run = segs.pop(0)
        grown = True
        while grown:
            grown = False
            for i, s in enumerate(segs):
                for cand, flip_run, flip_s in ((s, False, False), (s, False, True), (s, True, False), (s, True, True)):
                    r = run[::-1] if flip_run else run
                    c = cand[::-1] if flip_s else cand
                    if math.dist(r[-1], c[0]) <= tol:
                        run = r + c[1:]
                        segs.pop(i)
                        grown = True
                        break
                if grown:
                    break
        runs.append(run)
    return max(runs, key=lambda r: cumulative(r)[-1])


def crossing_with(line, cum, streets, names):
    """Distances along the line where a street with one of these names crosses it."""
    hits = []
    for st in streets:
        if st["name"] not in names:
            continue
        for (a, b), (c, d) in zip(st["line"], st["line"][1:]):
            for i in range(len(line) - 1):
                (p, q), (r, t) = line[i], line[i + 1]
                den = (c - a) * (t - q) - (d - b) * (r - p)
                if abs(den) < 1e-9:
                    continue
                u = ((p - a) * (t - q) - (q - b) * (r - p)) / den
                v = ((p - a) * (d - b) - (q - b) * (c - a)) / den
                if 0 <= u <= 1 and 0 <= v <= 1:
                    hits.append(cum[i] + v * math.hypot(r - p, t - q))
    return sorted(hits)


def closest_approach(line, cum, streets, names, within=120.0):
    """Distance along the line where a street with one of these names comes closest, if within reach."""
    best = None
    for st in streets:
        if st["name"] not in names:
            continue
        for p in st["line"]:
            d, off = project(line, cum, p)
            if off <= within and (best is None or off < best[1]):
                best = (d, off)
    return best


def build(trains_path, fra_path, centerlines_path, boundary_path, checked):
    trains = json.loads(trains_path.read_text())
    main = []
    for f in trains["features"]:
        p = f["properties"]
        # TRACK 1 marks the main track; the other Grand Junction features are sidings, yards and
        # disused pieces east of the river.
        if p.get("LINE_BRNCH") != "GRAND JUNCTION" or p.get("SPUR") or p.get("TRACK") != 1:
            continue
        geom = f["geometry"]
        parts = geom["coordinates"] if geom["type"] == "MultiLineString" else [geom["coordinates"]]
        for part in parts:
            main.append([local(lon, lat) for lon, lat in part])
    line = chain(main, tol=260.0)  # the layer leaves short gaps between main-track pieces
    ring, boundary_digest = load_boundary(boundary_path)
    # Keep the run that passes through Cambridge, south (Charles River) to north (Somerville).
    first = next(i for i, p in enumerate(line) if near(p, ring))
    last = len(line) - 1 - next(i for i, p in enumerate(reversed(line)) if near(p, ring))
    line = line[first:last + 1]
    if line[0][1] > line[-1][1]:
        line = line[::-1]
    line = [[round(x, 1), round(y, 1)] for x, y in line]
    cum = cumulative(line)

    streets = []
    for f in json.loads(centerlines_path.read_text())["features"]:
        g = f["geometry"]
        parts = g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]
        for part in parts:
            streets.append({"name": f["properties"].get("Street"), "line": [local(x, y) for x, y in part]})

    fra = json.loads(fra_path.read_text())
    crossings = []
    for r in fra:
        if "Grand Jct" not in (r.get("branchname") or "") + (r.get("railroadsubdivision") or ""):
            continue
        if r.get("crossingposition") != "At Grade" or r.get("crossingtype") != "Public":
            continue
        e, n = local(float(r["longitude"]), float(r["latitude"]))
        d, off = project(line, cum, (e, n))
        name = r["street"].title().replace("Massachusetts Avenue", "Massachusetts Ave")
        # Where the City centerline of the same street crosses the track is more exact than the FRA
        # point (Massachusetts Avenue's sits 88 ft off the track). Use the crossing nearest the FRA point.
        hits = crossing_with(line, cum, streets, {name.replace(" Street", " St")})
        located = "FRA inventory point projected onto the track"
        if hits:
            near_hit = min(hits, key=lambda h: abs(h - d))
            if abs(near_hit - d) < 300:
                d, located = near_hit, "City street centerline crossing the track"
        crossings.append({"street": name, "located": located,
                          "fra_id": r["crossingid"], "at_ft": round(d, 1), "fra_offset_ft": round(off, 1),
                          "today": {"gate_arms": int(r.get("countroadwaygatearms") or 0),
                                    "flashing_light_pairs": int(r.get("countflashinglightpair") or 0),
                                    "main_tracks": int(r.get("numberofmaintracks") or 0),
                                    "timetable_mph": int(r.get("maximumtimetablespeed") or 0),
                                    "night_trains": int(r.get("totalnighttimethrutrains") or 0),
                                    "day_trains": int(r.get("totaldaylightthrutrains") or 0)},
                          "revised": (r.get("revisiondate") or "")[:10]})
    crossings.sort(key=lambda c: c["at_ft"])
    by = {c["street"]: c["at_ft"] for c in crossings}

    # The study names "Medford / Gore St". In the City centerlines Gore Street ends beside the track
    # and Medford Street is not listed in Cambridge, so the closest point of Gore Street is used.
    gore = closest_approach(line, cum, streets, {"Gore St"})
    if not gore:
        raise ValueError("Gore Street does not come within reach of the track in the centerlines")
    gore_at = gore[0]

    L = PLATFORM["length_ft"]

    def span(a, b):
        return [round(a, 1), round(b, 1)]

    fw, ma, bw = by["Fort Washington Park"], by["Massachusetts Ave"], by["Broadway"]
    stations = [
        {"name": "Cambridgeport", "site": "Fort Washington Park, platforms staggered on either side of the crossing",
         "northbound": span(fw + GAP_FT, fw + GAP_FT + L), "southbound": span(fw - GAP_FT - L, fw - GAP_FT)},
        {"name": "Mass. Ave", "site": "North side of Massachusetts Avenue",
         "northbound": span(ma + GAP_FT, ma + GAP_FT + L), "southbound": span(ma + GAP_FT, ma + GAP_FT + L)},
        {"name": "Kendall Square", "site": "North side of Broadway",
         "northbound": span(bw + GAP_FT, bw + GAP_FT + L), "southbound": span(bw + GAP_FT, bw + GAP_FT + L)},
        {"name": "Eastern Cambridge", "site": "South of Gore Street (the study's Medford / Gore St site)",
         "northbound": span(gore_at - GAP_FT - L, gore_at - GAP_FT),
         "southbound": span(gore_at - GAP_FT - L, gore_at - GAP_FT)},
    ]
    return {
        "schema_version": 1,
        "layer": "grand-junction-proposal",
        "status": "proposal",
        "checked": checked,
        "meaning": ("What passenger rail on the Grand Junction could look like, drawn from the Grand Junction "
                    "Transit Study (2024). Not planned, funded or built. Today the line has one track and "
                    "four freight and equipment moves a night."),
        "grid": {"crs": "EPSG:2249", "unit": "US survey foot", "origin_east_north": [761000.0, 2963000.0],
                 "order": ["east", "north"], "precision_ft": 0.1},
        "line": line,
        "length_ft": round(cum[-1], 1),
        # The City boundary, thinned to points at least 25 ft apart, so the street view can tone down the
        # land outside Cambridge where it has no City map data.
        "boundary": thin(ring, 25.0),
        "track": dict(PLATFORM, tracks=2, basis=(
            "Study p. 5-31, Table 56: side platforms 250 ft long and 12 ft wide, 8 in above the rail, 14 ft "
            "track centers. The second track is drawn 7 ft each side of today's centerline: ESTIMATE, the "
            "study gives no alignment.")),
        "stations": stations,
        "station_basis": ("Study p. 5-32, Figure 69 and its list of preferred platform sites. Each platform is "
                          f"placed {GAP_FT} ft beyond the crossing it names (ESTIMATE); the study places sites, "
                          "not exact platform ends. Crossing positions are where the City street centerline "
                          "crosses the MassGIS track, or the FRA point projected onto it (see each crossing)."),
        "crossings": crossings,
        "gates": {"closures_per_hour": 8, "seconds_per_closure": 40, "approach_seconds": 30, "basis": (
            "Study p. 5-13: about eight gate closures an hour with trains every 15 minutes each way, each "
            "about 40 seconds (30 seconds of approach plus about 10 for the train).")},
        "service": {"headway_min": 15, "max_mph": 40, "dwell_s": 30, "vehicle": (
            "Electric multiple units (EMU or battery EMU), the study's recommendation (p. 2 and p. 5-14). "
            "Drawn as a plain two-car train sized like current MBTA coaches: ILLUSTRATIVE, no make or livery."),
            "timetable": TIMETABLE, "basis": "Study p. 5-13 (15-minute headways) and p. 5-15, Tables 43 and 44."},
        "sources": [
            dict(STUDY, used="Stations, track layout, platform size, timetable, speed, gate closures."),
            {"title": "MassGIS Data: Trains (TRAINS_ARC)", "url": TRAINS_URL,
             "used": "Today's Grand Junction centerline, the line the proposal follows."},
            {"title": "FRA Highway-Rail Crossing Inventory, current (Form 71)", "url": FRA_URL,
             "used": "Which streets cross at grade, today's warning devices and train counts, and a fallback position."},
            {"title": "City of Cambridge street centerlines", "url": CENTERLINES_URL,
             "used": "Where streets cross the track, and where Gore Street comes closest (Eastern Cambridge station)."},
            {"title": "City of Cambridge boundary", "url": BOUNDARY_URL, "commit": BOUNDARY_COMMIT[0], "sha256": boundary_digest,
             "used": f"Clip the line to the City plus {int(MARGIN_FT)} ft."},
        ],
    }


def summary(data):
    s = [f"{data['length_ft'] / 5280:.2f} mi of line, {len(data['crossings'])} crossings"]
    s += [f"  {c['street']}: {c['at_ft']:.0f} ft ({c['located']}; FRA point {c['fra_offset_ft']:.0f} ft off)"
          for c in data["crossings"]]
    s += [f"  station {x['name']}: NB {x['northbound']} SB {x['southbound']}" for x in data["stations"]]
    return "\n".join(s)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trains", type=Path, help="MassGIS TRAINS_ARC Grand Junction features, GeoJSON (WGS84)")
    parser.add_argument("fra", type=Path, help="FRA crossing inventory rows for Cambridge, JSON")
    parser.add_argument("centerlines", type=Path, help="Local TRANS_Centerlines.geojson")
    parser.add_argument("boundary", type=Path, help="Local BOUNDARY_CityBoundary.geojson")
    parser.add_argument("--checked", required=True, help="Date the inputs were checked, YYYY-MM-DD")
    parser.add_argument("--write", type=Path)
    args = parser.parse_args()
    data = build(args.trains, args.fra, args.centerlines, args.boundary, args.checked)
    if args.write:
        args.write.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(summary(data))


if __name__ == "__main__":
    main()
