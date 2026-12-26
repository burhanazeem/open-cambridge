"""Clear width along the Grand Junction in Cambridge.

Every 50 ft along today's track centerline (MassGIS, as stored in
data/grand-junction-proposal.json) this measures the perpendicular distance
to the nearest mapped building face on each side, capped at 150 ft, and the
width of the railroad right-of-way parcel where one exists. It compares the
result with the width that two tracks plus the city's path would need under
the 2024 Grand Junction Transit Study's own dimensions.

Inputs are all in the repository:
  data/grand-junction-proposal.json  line, boundary, crossings, stations
  walk/sites.dat                     City footprints ("B") and parcels ("P"),
                                     local grid, tenths of a foot
  walk/streets.json.gz               named street centerlines ("paths")
  data/cambridge-parcels-fy2027.csv  parcel type (RAIL_ROW etc.) by loc_id

Run from the repository root:  python3 analysis/gj-2026/clear_width.py
Writes analysis/gj-2026/clear_width.json and clear_width_pinch.geojson.
"""
import csv
import gzip
import json
import math
from pathlib import Path

from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, mapping
from shapely.ops import unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
STEP = 50.0      # ft between samples
CAP = 150.0      # ft, max distance searched on each side
OX, OY = 761000.0, 2963000.0

# Widths from the study (page numbers are the printed page labels).
TRACK_CENTERS = 14.0   # p. 5-31, Table 56: 14 ft track centers
SIDE_CLEAR = 8.5       # p. 5-6: "at least 8.5 feet of clearance at any pinch point"
PATH_MIN = 18.0        # p. 1-11: 12 ft path + 3 ft buffer to rail fence + 3 ft to walls (2001 report)
PATH_SETBACK = 20.0    # p. 1-11: 2006 Rail + Trail, 20 ft from track centerline to path edge
PATH_WIDTH = 12.0
WALL_BUFFER = 3.0

NEED = {
    "rail_only_ft": SIDE_CLEAR + TRACK_CENTERS + SIDE_CLEAR,                       # 31
    "rail_plus_path_min_ft": SIDE_CLEAR + TRACK_CENTERS + SIDE_CLEAR + PATH_MIN,   # 49
    "rail_plus_path_2006_setback_ft": SIDE_CLEAR + TRACK_CENTERS + PATH_SETBACK + PATH_WIDTH + WALL_BUFFER,  # 57.5
}
# Which side the path is on, from the study (p. 2-10 and pp. 5-4 to 5-6).
# Second track is east of the existing one throughout (p. 5-4).
# "left" is the left side facing up the line (increasing d), which is the west/northwest side.
PATH_SIDE = [  # (from crossing name or None, path side)
    ("start", "left"),            # south of Mass Ave: path west of the track (p. 5-4)
    ("Main Street", "right"),     # shifts west to east at Main (p. 2-10); east of track Broadway-Binney (p. 5-5)
    ("Binney Street", "left"),    # shifts east to west at Binney (p. 5-6)
    ("Cambridge Street", "right"),  # shifts west to east at Cambridge St (p. 5-6)
]
OBSTRUCTING = {"BLDG", "OUTBLDG", "MOBILE", "CONSTRUCT", "GAS-STATION", "FOUNDATION", "RUINS", "PAD-CONC"}


def rings(shape):
    """sites.dat shape: list of polygons, each a list of flat rings in tenths of a foot."""
    polys = []
    for part in shape:
        rs = [[(part_r[i] / 10, part_r[i + 1] / 10) for i in range(0, len(part_r), 2)] for part_r in part]
        p = Polygon(rs[0], rs[1:])
        if not p.is_valid:
            p = p.buffer(0)
        if not p.is_empty:
            polys.append(p)
    return unary_union(polys) if polys else None


def load():
    prop = json.loads((ROOT / "data/grand-junction-proposal.json").read_text())
    sites = json.loads(gzip.decompress((ROOT / "walk/sites.dat").read_bytes()))
    streets = json.loads(gzip.decompress((ROOT / "walk/streets.json.gz").read_bytes()))
    parcels = {r["loc_id"]: r for r in csv.DictReader(open(ROOT / "data/cambridge-parcels-fy2027.csv"))}
    addresses = {}
    for r in csv.DictReader(open(ROOT / "data/building-detail.csv")):
        addresses.setdefault(int(r["building_row"]), r["address"])
    return prop, sites, streets, parcels, addresses


def main():
    prop, sites, streets, parcel_rows, addresses = load()
    line = LineString(prop["line"])
    city = Polygon(prop["boundary"])
    inside = line.intersection(city)
    d0, d1 = line.project(Point(inside.coords[0])), line.project(Point(inside.coords[-1]))
    corridor = line.buffer(CAP + 20)

    # Footprints near the line
    feats = []
    for rec in sites["B"]:
        bid, peak, kind, shape, row = rec[:5]
        g = rings(shape)
        if g is None or not g.intersects(corridor):
            continue
        lots = [sites["P"][i][2] for i, _ in rec[5]] if rec[5] else []
        addr = addresses.get(row) or (next((sites["P"][i][0] for i, _ in rec[5] if sites["P"][i][0]), "") if rec[5] else "")
        feats.append({"building_id": bid, "row": row, "kind": kind, "peak_ft": peak, "geom": g,
                      "loc_ids": lots, "address": addr})

    # Footprints the centerline passes under (overhead structures or mapping overlap)
    spans = []
    for f in feats:
        over = f["geom"].intersection(line)
        if over.length > 0.5:
            a = line.project(Point(over.coords[0])) if over.geom_type == "LineString" else min(line.project(Point(g.coords[0])) for g in over.geoms)
            b = line.project(Point(over.coords[-1])) if over.geom_type == "LineString" else max(line.project(Point(g.coords[-1])) for g in over.geoms)
            f["spans_track"] = True
            spans.append({"building_id": f["building_id"], "row": f["row"], "kind": f["kind"],
                          "peak_ft": f["peak_ft"], "address": f["address"], "loc_ids": f["loc_ids"],
                          "from_d_ft": round(min(a, b), 1), "to_d_ft": round(max(a, b), 1),
                          "length_over_track_ft": round(over.length, 1)})
    notes = {
        "666-3": ("First footprint over the track north of Mass Ave, on the 68 Albany St parcel. Consistent with the "
                  "study's co-generation plant that spans the track (p. 5-5, Figure 44). No matched 3D model."),
        "666-4": "38-50 Albany St. Footprint has no height; the matched 2020 model is roof-only.",
        "999-3380": "City OVHD-WALKWAY feature, an overhead bridge.",
        "667-3": ("51 Vassar St. The City development log in work-dev/r5mv-isth.json lists 51 Vassar Street as the "
                  "Schwarzman College of Computing, complete 2024. The 2024 study does not mention it."),
        "667-2": ("On parcel 53-72 ('New York Centrl') just south of Main St. Consistent with the study's Brain and "
                  "Cognitive Sciences Complex that spans the track (p. 5-5); Table 57 (p. 5-33) notes its support columns."),
    }
    for sp in spans:
        sp["note"] = notes.get(sp["building_id"], "")
    ground = [f for f in feats if f["kind"] in OBSTRUCTING and not f.get("spans_track")]
    gtree = STRtree([f["geom"] for f in ground])

    # Railroad right-of-way parcels and all parcels near the line
    plist = []
    for p in sites["P"]:
        g = rings(p[8])
        if g is None or not g.intersects(corridor):
            continue
        row = parcel_rows.get(p[2], {})
        plist.append({"loc_id": p[2], "address": p[0], "ml": p[1], "poly_type": row.get("poly_type", ""),
                      "use": row.get("cdd_use_category", ""), "geom": g})
    ptree = STRtree([p["geom"] for p in plist])

    # Named streets for labels
    named = []
    for name, flat, *_ in streets["paths"]:
        pts = [(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)]
        if len(pts) > 1:
            ls = LineString(pts)
            if ls.intersects(corridor):
                named.append((name, ls))

    crossings = sorted(prop["crossings"], key=lambda c: c["at_ft"])

    def path_side(d):
        side = "left"
        for name, s in PATH_SIDE:
            if name == "start":
                continue
            c = next(c for c in crossings if c["street"] == name)
            if d >= c["at_ft"]:
                side = s
        return side

    def ray_hit(origin, direction, tree, geoms, cap=CAP):
        ray = LineString([origin, (origin[0] + direction[0] * cap, origin[1] + direction[1] * cap)])
        best, who = cap, None
        for i in tree.query(ray):
            inter = geoms[i].boundary.intersection(ray) if not geoms[i].contains(Point(origin)) else Point(origin)
            if inter.is_empty:
                continue
            pts = [inter] if inter.geom_type == "Point" else (
                [Point(c) for g in getattr(inter, "geoms", [inter]) for c in g.coords])
            for q in pts:
                dist = math.hypot(q.x - origin[0], q.y - origin[1])
                if dist < best:
                    best, who = dist, i
        return best, who

    def parcel_extent(origin, n):
        """Width of the RAIL_ROW parcel under the centerline, measured along the normal."""
        here = [i for i in ptree.query(Point(origin)) if plist[i]["geom"].contains(Point(origin))]
        out = {"loc_id": None, "poly_type": None}
        if not here:
            return out
        p = plist[here[0]]
        rail = (p["poly_type"] in ("RAIL_ROW", "PRIV_ROW") or p["use"] == "Transportation"
                or any(k in p["address"] for k in ("Central", "Centrl", " RR")))
        out.update(loc_id=p["loc_id"], poly_type=p["poly_type"] or "lot", address=p["address"],
                   parcel_use=p["use"], rail_parcel=rail)
        if not rail:
            return out
        cross = LineString([(origin[0] - n[0] * CAP, origin[1] - n[1] * CAP),
                            (origin[0] + n[0] * CAP, origin[1] + n[1] * CAP)])
        seg = p["geom"].intersection(cross)
        parts = [seg] if seg.geom_type == "LineString" else list(getattr(seg, "geoms", []))
        for s in parts:
            if s.distance(Point(origin)) < 0.01:
                out["row_parcel_width_ft"] = round(s.length, 1)
                ends = [Point(c) for c in s.coords]
                lefts = [((e.x - origin[0]) * n[0] + (e.y - origin[1]) * n[1]) for e in ends]
                out["row_left_ft"] = round(max(lefts), 1)
                out["row_right_ft"] = round(-min(lefts), 1)
        return out

    ground_geoms = [f["geom"] for f in ground]

    def measure(d):
        p = line.interpolate(d)
        a, b = line.interpolate(max(0, d - 25)), line.interpolate(min(line.length, d + 25))
        tx, ty = b.x - a.x, b.y - a.y
        L = math.hypot(tx, ty)
        tx, ty = tx / L, ty / L
        n = (-ty, tx)  # left normal
        left, li = ray_hit((p.x, p.y), n, gtree, ground_geoms)
        right, ri = ray_hit((p.x, p.y), (-n[0], -n[1]), gtree, ground_geoms)
        under = [s["building_id"] for s in spans if s["from_d_ft"] - 0.1 <= d <= s["to_d_ft"] + 0.1]
        street = min(named, key=lambda t: t[1].distance(p))
        s = {
            "d_ft": round(d, 1),
            "left_ft": round(left, 1), "right_ft": round(right, 1), "total_ft": round(left + right, 1),
            "left_building": ground[li]["building_id"] if li is not None else None,
            "right_building": ground[ri]["building_id"] if ri is not None else None,
            "nearest_street": street[0], "nearest_street_ft": round(street[1].distance(p), 1),
            "under_structure": under,
            "path_side": path_side(d),
        }
        s.update(parcel_extent((p.x, p.y), n))
        # Side-aware test: second track east (right), path on path_side.
        need_right = TRACK_CENTERS + SIDE_CLEAR + (PATH_MIN if s["path_side"] == "right" else 0)
        need_left = SIDE_CLEAR + (PATH_MIN if s["path_side"] == "left" else 0)
        s["need_left_ft"], s["need_right_ft"] = need_left, need_right
        s["side_ok"] = left >= need_left and right >= need_right
        return s

    start = math.ceil(d0 / STEP) * STEP
    samples = [measure(start + i * STEP) for i in range(int((d1 - start) // STEP) + 1)]
    FINE = 10.0
    fstart = math.ceil(d0 / FINE) * FINE
    fine = [measure(fstart + i * FINE) for i in range(int((d1 - fstart) // FINE) + 1)]

    # Pinch stretches: consecutive samples under the rail-plus-path minimum.
    def stretches(test, pool=None):
        runs, cur = [], []
        for s in (samples if pool is None else pool):
            if test(s):
                cur.append(s)
            elif cur:
                runs.append(cur)
                cur = []
        if cur:
            runs.append(cur)
        return runs

    def describe(run, step=STEP):
        lo = min(run, key=lambda s: s["total_ft"])
        bids = sorted({b for s in run for b in (s["left_building"], s["right_building"]) if b})
        info = {f["building_id"]: f for f in ground}
        return {
            "from_d_ft": run[0]["d_ft"], "to_d_ft": run[-1]["d_ft"],
            "length_ft": round(run[-1]["d_ft"] - run[0]["d_ft"] + step, 1),
            "min_total_ft": lo["total_ft"], "min_at_d_ft": lo["d_ft"],
            "row_parcel": sorted({f'{s["loc_id"]} {s.get("address", "")}'.strip() for s in run if s.get("rail_parcel")}),
            "min_left_ft": min(s["left_ft"] for s in run), "min_right_ft": min(s["right_ft"] for s in run),
            "path_side": sorted({s["path_side"] for s in run}),
            "streets": sorted({s["nearest_street"] for s in run}),
            "buildings": [{"building_id": b, "address": info[b]["address"], "kind": info[b]["kind"]} for b in bids],
            "under_structure": sorted({u for s in run for u in s["under_structure"]}),
            "row_parcel_width_ft_min": min((s["row_parcel_width_ft"] for s in run if "row_parcel_width_ft" in s), default=None),
        }

    pinch = [describe(r) for r in stretches(lambda s: s["total_ft"] < NEED["rail_plus_path_min_ft"])]
    rail_pinch = [describe(r) for r in stretches(lambda s: s["total_ft"] < NEED["rail_only_ft"])]
    side_fail = [describe(r) for r in stretches(lambda s: not s["side_ok"])]
    # Same tests on a 10 ft pass, to catch short pinches the 50 ft grid skips.
    measured = lambda s: not s["under_structure"]
    fine_pinch = [describe(r, FINE) for r in stretches(lambda s: measured(s) and s["total_ft"] < NEED["rail_plus_path_min_ft"], fine)]
    fine_side = [describe(r, FINE) for r in stretches(lambda s: measured(s) and not s["side_ok"], fine)]
    parcel_narrow = [describe(r, FINE) for r in stretches(
        lambda s: s.get("row_parcel_width_ft") is not None and s["row_parcel_width_ft"] < NEED["rail_only_ft"], fine)]
    under_runs = [describe(r, FINE) for r in stretches(lambda s: bool(s["under_structure"]), fine)]

    # Context for the study's trouble spots
    spots = {
        "Charles River bridge approach (river to Memorial Drive)": (d0, 3800),
        "Fort Washington Park / Cambridgeport station": (4950, 5650),
        "Long siding to Mass Ave": (5650, 8036),
        "Under the MIT cogeneration plant, Mass Ave to Vassar St": (8036, 8700),
        "Vassar Street / MIT buildings to Main St": (8700, 9532),
        "Main St to Broadway (Grand Junction Park)": (9532, 10385),
        "Kendall stop north of Broadway": (10385, 10700),
        "Broadway to Binney St": (10385, 11183),
        "Binney St to Cambridge St": (11183, 13036),
        "Cambridge St to the Somerville line": (13036, d1),
    }
    seg = {}
    for name, (a, b) in spots.items():
        ss = [s for s in samples if a <= s["d_ft"] <= b]
        if not ss:
            continue
        seg[name] = {
            "from_d_ft": round(a, 1), "to_d_ft": round(b, 1), "samples": len(ss),
            "min_total_ft": min(s["total_ft"] for s in ss),
            "median_total_ft": sorted(s["total_ft"] for s in ss)[len(ss) // 2],
            "share_meeting_rail_plus_path_min": round(sum(s["total_ft"] >= NEED["rail_plus_path_min_ft"] for s in ss) / len(ss), 3),
            "share_meeting_side_aware": round(sum(s["side_ok"] for s in ss) / len(ss), 3),
            "min_left_ft": min(s["left_ft"] for s in ss), "min_right_ft": min(s["right_ft"] for s in ss),

            "min_row_parcel_width_ft": min((s["row_parcel_width_ft"] for s in ss if "row_parcel_width_ft" in s), default=None),
            "under_structure": sorted({u for s in ss for u in s["under_structure"]}),
        }

    # Side platforms at the study's sites: 12 ft wide, edge 5.58 ft from track center (Table 56, p. 5-31).
    edge = prop["track"]["edge_from_track_center_ft"]
    plat_w = prop["track"]["width_ft"]
    station_checks = []
    for st in prop["stations"]:
        lo = min(st["northbound"][0], st["southbound"][0])
        hi = max(st["northbound"][1], st["southbound"][1])
        ss = [s for s in fine if lo <= s["d_ft"] <= hi and not s["under_structure"]]
        side = path_side((lo + hi) / 2)
        need_l = edge + plat_w + (PATH_MIN if side == "left" else 0)
        need_r = TRACK_CENTERS + edge + plat_w + (PATH_MIN if side == "right" else 0)
        bad = [s for s in ss if s["left_ft"] < need_l or s["right_ft"] < need_r]
        station_checks.append({
            "station": st["name"], "from_d_ft": lo, "to_d_ft": hi, "path_side": side,
            "need_left_ft": round(need_l, 1), "need_right_ft": round(need_r, 1),
            "min_left_ft": min(s["left_ft"] for s in ss), "min_right_ft": min(s["right_ft"] for s in ss),
            "ft_short_of_need": round(len(bad) * FINE, 1),
            "note": "Platform positions are estimates in data/grand-junction-proposal.json; needs exclude any clearance behind the platform.",
        })

    n = len(samples)
    summary = {
        "samples": n,
        "from_d_ft": samples[0]["d_ft"], "to_d_ft": samples[-1]["d_ft"],
        "share_ge_rail_only": round(sum(s["total_ft"] >= NEED["rail_only_ft"] for s in samples) / n, 3),
        "share_ge_rail_plus_path_min": round(sum(s["total_ft"] >= NEED["rail_plus_path_min_ft"] for s in samples) / n, 3),
        "share_ge_rail_plus_path_2006_setback": round(sum(s["total_ft"] >= NEED["rail_plus_path_2006_setback_ft"] for s in samples) / n, 3),
        "share_side_aware_ok": round(sum(s["side_ok"] for s in samples) / n, 3),

        "samples_under_structure": sum(bool(s["under_structure"]) for s in samples),
        "samples_on_rail_row_parcel": sum(s.get("poly_type") == "RAIL_ROW" for s in samples),
        "corridor_in_cambridge_ft": round(d1 - d0, 1),
        "fine_pass_step_ft": FINE,
        "fine_ft_side_aware_short_outside_structures": round(sum(FINE for s in fine if not s["under_structure"] and not s["side_ok"]), 1),
        "fine_ft_under_structure": round(sum(FINE for s in fine if s["under_structure"]), 1),
        "fine_min_total_ft_outside_structures": min(s["total_ft"] for s in fine if not s["under_structure"]),
        "fine_share_side_aware_ok_outside_structures": round(
            sum(s["side_ok"] for s in fine if not s["under_structure"]) / sum(1 for s in fine if not s["under_structure"]), 3),
    }

    result = {
        "meaning": ("Measured clear width between mapped building footprints along today's Grand Junction "
                    "centerline in Cambridge, compared with the widths the 2024 study and the City's path "
                    "plans assume. Footprints are roof or wall outlines from City GIS, not fences, walls, "
                    "loading docks, columns or utilities."),
        "method": {
            "step_ft": STEP, "cap_ft": CAP,
            "centerline": "data/grand-junction-proposal.json line (MassGIS TRAINS_ARC), EPSG:2249 minus (761000, 2963000)",
            "range": f"d = {d0:.1f} to {d1:.1f} ft along the line, where it is inside the City boundary",
            "left_right": "left = west/northwest side facing up the line toward Somerville; right = east/southeast",
            "rays": "perpendicular to the line direction over a 50 ft chord; nearest crossing with a footprint edge",
            "obstructions": sorted(OBSTRUCTING),
            "excluded": ("Footprints the centerline passes under are listed in spans_track and left out of the "
                         "width, since trains already run beneath them; overhead walkways (OVHD-WALKWAY) are left out."),
            "row_parcel": "Width of the FY2027 assessing parcel of type RAIL_ROW under the centerline, along the same normal.",
        },
        "assumptions": {
            "track_centers_ft": TRACK_CENTERS, "side_clearance_ft": SIDE_CLEAR,
            "path_min_cross_section_ft": PATH_MIN, "path_width_ft": PATH_WIDTH,
            "path_setback_from_track_center_ft_2006": PATH_SETBACK, "wall_buffer_ft": WALL_BUFFER,
            **NEED,
            "side_aware": ("Second track east (right) of today's track; right needs 14 + 8.5 = 22.5 ft, left 8.5 ft; "
                           "the path side adds 18 ft. Path side: west south of Main, east Main to Binney, west Binney "
                           "to Cambridge St, east north of Cambridge St."),
            "notes": [
                "8.5 ft is the study's minimum clearance at pinch points (p. 5-6), not a typical section.",
                "The 2016 assessment cited on p. 1-5 put double track at 47 to 51 ft of ROW without stations or path.",
                "The 2001 Bicycle Committee report (p. 1-11) put two light rail tracks, one freight track and the path at 68 ft.",
                "The MIT 2014 study (p. 1-12) needs at least 23 ft for path plus MIT service road; not included here.",
                "Platforms are 12 ft wide each side (p. 5-31, Table 56) and are not included.",
            ],
        },
        "study_quotes": [
            {"page": "Executive summary (PDF p. 82, printed 5-1)", "text": "There is enough ROW space to safely accommodate both projects"},
            {"page": "5-6", "text": "at least 8.5 feet of clearance at any pinch point"},
            {"page": "5-31, Table 56", "text": "14 ft track centers (side platforms 250 ft by 12 ft)"},
            {"page": "1-11", "text": "12-foot-wide path, 3 ft buffers, minimum cross-section of 18 feet (2001); 20 ft setback from track centerline to path edge (2006)"},
            {"page": "1-5", "text": "double-tracking requires 47-51 feet of ROW (2016 assessment)"},
            {"page": "5-5", "text": "horizontal room to the east under the co-generation plant, but the second track would eliminate the MIT service aisle"},
        ],
        "summary": summary,
        "segments": seg,
        "pinch_points_rail_plus_path_min": pinch,
        "pinch_points_rail_only": rail_pinch,
        "side_aware_failures": side_fail,
        "fine_pass": {"step_ft": FINE, "pinch_points_rail_plus_path_min": fine_pinch,
                      "side_aware_failures": fine_side,
                      "rail_parcel_narrower_than_rail_only": parcel_narrow, "under_structure_stretches": under_runs},
        "platform_checks": station_checks,
        "spans_track": spans,
        "samples": samples,
        "sources": [
            {"title": "Grand Junction Transit Study, Final Report (WSP for the Cambridge Redevelopment Authority, Oct 2024)",
             "url": "https://static1.squarespace.com/static/51f173a6e4b04fc573b07c0c/t/66fdb181a166dc7a69381c93/1727902087322/CRA_GrandJunctionTransitStudy_10.02.2024.pdf"},
            {"title": "City of Cambridge building footprints, October 28, 2026 revision, via walk/sites.dat (Open Cambridge Dec 23, 2026 snapshot)"},
            {"title": "City of Cambridge FY2027 assessing parcels (poly_type RAIL_ROW), via walk/sites.dat and data/cambridge-parcels-fy2027.csv",
             "url": "https://www.cambridgema.gov/gis/gisdatadictionary/assessing/fy2027/assessing_parcelsfy2027"},
            {"title": "MassGIS Trains (TRAINS_ARC), via data/grand-junction-proposal.json",
             "url": "https://www.mass.gov/info-details/massgis-data-trains"},
        ],
    }
    (OUT / "clear_width.json").write_text(json.dumps(result, indent=1))

    # GeoJSON of pinch stretches, WGS84
    to_ll = Transformer.from_crs("EPSG:2249", "EPSG:4326", always_xy=True)
    def ll(ls):
        return [[round(v, 7) for v in to_ll.transform(x + OX, y + OY)] for x, y in ls.coords]
    from shapely.ops import substring
    features = []
    for kind, runs in (("rail_plus_path_min", pinch), ("rail_only", rail_pinch),
                       ("side_aware", fine_side), ("rail_parcel_under_31ft", parcel_narrow)):
        for r in runs:
            a = max(d0, r["from_d_ft"] - STEP / 2)
            b = min(d1, r["to_d_ft"] + STEP / 2)
            part = substring(line, a, b)
            features.append({"type": "Feature", "geometry": {"type": "LineString", "coordinates": ll(part)},
                             "properties": {"test": kind, "need_ft": NEED.get(kind + "_ft", NEED["rail_only_ft"] if kind.startswith("rail_parcel") else None), **{k: v for k, v in r.items() if k != "buildings"},
                                            "buildings": ", ".join(f"{x['building_id']} {x['address']}".strip() for x in r["buildings"])}})
    for s in spans:
        part = substring(line, s["from_d_ft"], s["to_d_ft"])
        features.append({"type": "Feature", "geometry": {"type": "LineString", "coordinates": ll(part)},
                         "properties": {"test": "under_structure", **{k: v for k, v in s.items() if k != "loc_ids"}}})
    (OUT / "clear_width_pinch.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": features}))
    print(json.dumps(summary, indent=1))
    for name, runs in (("pinch50", pinch), ("side50", side_fail), ("pinch10", fine_pinch), ("side10", fine_side), ("parcel10", parcel_narrow), ("under10", under_runs)):
        for p in runs:
            print(name, p["from_d_ft"], p["to_d_ft"], p["length_ft"], p["min_total_ft"], p["min_left_ft"], p["min_right_ft"],
                  p["streets"], [(b["building_id"], b["address"]) for b in p["buildings"]][:4], p["under_structure"])
    print(json.dumps(station_checks, indent=0))


if __name__ == "__main__":
    main()
