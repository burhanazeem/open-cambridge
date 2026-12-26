"""Select raised residential decks from the existing Cambridge snapshot. Run at the project root."""
import argparse
from collections import Counter
import csv
import gzip
from hashlib import sha256
import io
import json
from math import atan2, cos, pi, sin
import math
from pathlib import Path
import struct
import sys

import numpy as np
import shapely as g

OUT = Path(__file__).parent
SNAPSHOT = "cambridge-2026-12-23"

# The existing illustrated entry rises through these six platform interiors.
# Key by footprint row and City deck feature row (each is part 1). Retain
# independent second landings on the Arlington and Mt Vernon buildings.
ENTRY_CONFLICTS = {(8670, 2579), (10880, 3780), (11652, 4568),
                   (11745, 4488), (11765, 4623), (11854, 4622)}


def data(name):
    with gzip.open("walk/" + name, "rt") as src:
        return json.load(src)


def polygon(ring):
    return g.Polygon(np.array(ring).reshape(-1, 2) * .1)


def footprint(parts):
    def ring(r):
        return np.array(r).reshape(-1, 2) / 10
    result = g.union_all([g.Polygon(ring(outer), [ring(h) for h in holes]) for outer, *holes in parts])
    return result if result.is_valid else g.make_valid(result)


def projections(needed):
    """The actual rendered solid can extend beyond the footprint at the eaves."""
    result = {}
    folder = Path("walk/tiles")
    for tile in json.loads((folder / "index.json").read_text())["tiles"]:
        if tile["id"] not in needed.values():
            continue
        raw = (folder / tile["file"]).read_bytes()
        if sha256(raw).hexdigest() != tile["sha256"]:
            raise ValueError(tile["file"])
        count, = struct.unpack_from("<I", raw)
        pos = 4
        for _ in range(count):
            row, _, n, m = struct.unpack_from("<IfII", raw, pos)
            pos += 16
            if needed.get(row) == tile["id"]:
                vertices = np.frombuffer(raw, "<f4", 3*n, pos).reshape(-1, 3)
                triangles = np.frombuffer(raw, "<u4", 3*m, pos + 12*n).reshape(-1, 3)
                faces = g.polygons(vertices[triangles, :2].astype(float))
                result[row] = g.union_all(faces[g.area(faces) > .00001])
            pos += 12*(n + m)
    if result.keys() != needed.keys():
        raise ValueError("Missing deck host model")
    return result


def frame(p, solid, features):
    """Leave clear gaps along the host, adjacent stair treads and neighboring landings."""
    steps = g.union_all([polygon(r) for r in features.get("steps", [])])
    landings = g.union_all([polygon(r) for r in features.get("porches", [])])
    gap = solid.distance(p)
    if p.intersection(solid).area > .08*p.area or gap > 1.25:
        raise ValueError("Deck/house fit changed")
    edge = p.buffer(-.19, join_style="mitre").boundary
    blocked = solid.buffer(max(.65, gap+.42)).union(steps.buffer(.4))
    rails, legs, ties = [], [], []
    for line in g.get_parts(edge.difference(blocked)):
        run = list(line.simplify(.07).coords)
        for a, b in zip(run, run[1:]):
            length = math.dist(a, b)
            if length < .6:
                continue
            # An older wall can sit a foot back from a long surveyed edge.
            # Never run balusters across that doorway side of the deck.
            if all(g.Point(*pt).distance(solid) < 1.65 for pt in (a, b)):
                continue
            rails.append([round(z, 2) for z in (*a, *b)])
            for pt in (g.Point(a), g.Point(b)):
                if (pt.distance(solid) > 2.9 and (steps.is_empty or pt.distance(steps) > .7)
                        and (landings.is_empty or pt.distance(landings) > .7) and all(pt.distance(q) > 2.5 for q in legs)):
                    legs.append(pt)
    # Small registration discrepancies between the 2018 survey and older building
    # models get short under-deck ties. Preserve the true walking surface.
    for run in g.get_parts(edge.intersection(solid.buffer(1.65))):
        count = max(1, math.ceil(run.length/3))
        for i in range(count):
            pt = run.interpolate((i+.5)/count, normalized=True)
            line = g.shortest_line(pt, solid)
            if line.length > .15:
                ties.append([round(z, 2) for xy in line.coords for z in xy])
    return rails, [[round(pt.x, 2), round(pt.y, 2)] for pt in legs], ties


def camera(i, p, height, shapes, tree, buildings):
    """Survey surrounding rooflines from 43 directions, including the longer phone view."""
    center = p.centroid
    if not p.contains(center) or p.boundary.distance(center) < .65:
        center = g.Point(g.maximum_inscribed_circle(p).coords[0])
    x, y = center.x, center.y
    start = g.shortest_line(shapes[i].boundary, center).coords[0]
    theta = atan2(x-start[0], y-start[1])
    if shapes[i].contains(center):
        theta += pi
    radius = min(65, max(42, 32+1.25*math.sqrt(p.area)))
    angles = theta + np.arange(-84, 85, 4)*pi/180
    xy = np.stack([np.sin(angles), np.cos(angles)], axis=1)
    rays = g.linestrings(np.stack([np.array([x, y])+xy*.4, np.array([x, y])+xy*radius*2], axis=1))
    pitch = np.full(len(angles), math.radians(25))
    for j in tree.query(center, predicate="dwithin", distance=radius*2+5):
        top = max(buildings[j][1] or 20, buildings[j][6][4] if buildings[j][6] else 0)
        if top <= height-5:
            continue
        hit = g.intersection(shapes[j].buffer(.8), rays)
        distance = g.distance(hit, center)
        rise = (top+6-height)/np.maximum(.2, distance)
        pitch = np.fmax(pitch, np.arctan(rise))
    best = np.argmin(pitch + .21*np.abs(np.abs(angles-theta)-.43))
    angle = angles[best]+pi
    # Two neighboring walls project beyond the survey footprints at eye level.
    # A small sideways shift keeps the full railing in the frame.
    angle += {9845: .22, 14707: .36}.get(buildings[i][4], 0)
    # The pitched roof trim on York Pl and Leonard Ave extends beyond the
    # footprint screen. Raise these views to clear the new eaves.
    minimum = {5385: 39, 7766: 34}.get(buildings[i][4], 25)
    degrees = max(minimum, min(67, math.ceil(pitch[best]*180/pi)))
    return [round(x, 2), round(y, 2), round(radius), round(atan2(sin(angle), cos(angle)), 4),
            degrees, round(height+1.8, 1)]


def neighborhood_labels(source, selected):
    """Only the labels use CDD geography. The checked-in row lookup suffices offline."""
    if not source:
        return json.loads((OUT/"areas.json").read_text())
    sys.path.insert(0, str(Path.cwd()))
    from layers.shapes import local
    raw = source.read_bytes()
    if sha256(raw).hexdigest() != "8e1ffa1fdb710a759948e0fd98e94a33f10b6d81567b7674b68b9ea9c5373a68":
        raise ValueError("Review the changed CDD layer")
    areas = {}
    for feature in json.loads(raw)["features"]:
        polygon = g.geometry.shape(feature["geometry"])
        areas[feature["properties"]["NAME"]] = g.transform(polygon, lambda p: np.array([local(*q) for q in p]))
    result = {}
    for row, shape in selected.items():
        name, = [name for name, area in areas.items()
                 if area.contains(shape) or (area.intersects(shape) and area.intersection(shape).area > shape.area*.5)]
        result[str(row)] = name
    return result


def audit_sources():
    manifest = json.loads(Path("walk/porch-sources.json").read_text())
    for name, source in manifest["outputs"].items():
        with gzip.open(Path("walk", name), "rb") as raw:
            if sha256(raw.read()).hexdigest() != source["sha256_uncompressed"]:
                raise ValueError(f"Changed attachment archive {name}")


def check_archives(selection, decks):
    """Trace the rendered rings all the way back to the municipal SHP and DBF."""
    sys.path.insert(0, str(Path.cwd()))
    from walk.porches import archive, features, flat
    import shapefile

    sources = {name: archive(Path("sources"), name, False) for name in ("Buildings", "Decks")}
    expected = {(int(s["deck_source_row"]), int(s["deck_source_part"])): d
                for s, d in zip(selection, decks, strict=True)}
    if len(expected) != len(decks):
        raise ValueError("A source deck was used twice")
    with shapefile.Reader(str(sources["Buildings"])) as src:
        for row, building_id in sorted({(d["row"], d["id"]) for d in decks}):
            record = src.record(row-1, fields=["BldgID", "TYPE"])
            if record.TYPE != "BLDG" or record.BldgID != building_id:
                raise ValueError(f"Source building changed at {row}")
    seen = Counter()
    for row, poly, attrs in features(sources, "Decks", ["ELEV_GL"]):
        seen[row] += 1
        d = expected.pop((row, seen[row]), None)
        if d is None:
            continue
        ring = flat(g.set_precision(poly, .1).exterior.coords[:-1])
        if ring != d["ring"] or round(attrs.ELEV_GL, 1) != d["height"]:
            raise ValueError(f"Source deck changed at {row}")
    if expected:
        raise ValueError("Some deck source parts were not found")


def screen(p, height, owner, b, parcel, solid, tree, perimeter):
    """First reason a source polygon fails, or None if it clears all checks."""
    peak = b[6][4] if b[6] else b[1] or 0
    if not (26 <= p.area <= 450 and 5.2 <= height <= 36 and height+2 < peak):
        return "size_or_height"
    if p.intersection(parcel).area < .95*p.area:
        return "parcel"
    neighbors = tree.query(p, predicate="intersects")
    if sum(p.intersection(tree.geometries[j]).area for j in neighbors if owner != j) > .5:
        return "neighbor"
    if len(perimeter.query(p.buffer(-.3), predicate="intersects")):
        return "wall_or_fence"
    if p.intersection(solid).area > .08*p.area:
        return "inside_host"
    if solid.distance(p) > 1.25 or p.boundary.intersection(solid.boundary.buffer(1.25, quad_segs=2)).length < 4:
        return "poor_wall_fit"
    return None


def build(areas=None):
    audit_sources()
    city = data("sites.dat")
    buildings, parcels = city["B"], city["P"]
    index = {b[4]: i for i, b in enumerate(buildings)}
    shapes = [footprint(b[3]) for b in buildings]
    tree = g.STRtree(shapes)
    porches = data("porches.json.gz")
    anc = data("ancillaries.json.gz")
    perimeter = g.STRtree([g.LineString(np.array(line).reshape(-1, 2)/10)
                           for layer in ("walls", "fences") for *_, line in anc[layer] if len(line) >= 4])
    with open("data/building-detail.csv") as src:
        details = {int(d["building_row"]): d for d in csv.DictReader(src)}
    with open("data/building-parcel-overlaps.csv") as src:
        links = {}
        for rec in csv.DictReader(src):
            links.setdefault(int(rec["source_row"]), []).append(rec)
    with open("data/cambridge-parcels-fy2027.csv") as src:
        locs = {r["parcel_globalid"]: r["loc_id"] for r in csv.DictReader(src)}

    counts = Counter()
    candidates, selected, decks, selection = [], {}, [], []
    with gzip.open("walk/porch-matches.csv.gz", "rt") as src:
        for match in csv.DictReader(src):
            if match["source_layer"] != "Decks":
                continue
            if match["result"] != "direct":
                counts["unassigned"] += 1
                continue
            row, k = int(match["building_row"]), int(match["ring_index"])
            features = porches[str(row)]
            height = features["deckHeights"][k]
            if height != float(match["deck_elevation_ft"]):
                raise ValueError(f"Changed elevation at {row}/{k}")
            if height < 5.2:
                counts["low_or_unknown"] += 1
                continue
            b, d = buildings[index[row]], details[row]
            if d["batch_candidate"] != "1" or d["parcel_use"] != "Residential":
                counts["host"] += 1
                continue
            parcel = parcels[b[5][0][0]]
            overlaps = links[row]
            if (d["building_id"] != b[0] or b[2] != "BLDG" or parcel[2] != d["loc_id"]
                    or parcel[7] != "Residential" or b[5][0][1] < 85 or d["main_on_parcel"] != "1"
                    or len(overlaps) != len(b[5]) or not all(
                        rec["building_id"] == b[0] and locs[rec["parcel_globalid"]] == parcels[i][2]
                        and abs(float(rec["footprint_share_pct"])-pct) < .00011
                        for rec, (i, pct) in zip(overlaps, b[5]))):
                raise ValueError(f"Review changed parcel links at {row}/{k}")
            candidates.append((b, k, height, match))

    models = projections({b[4]: b[6][3] for b, *_ in candidates if b[6]})
    for b, k, height, match in sorted(candidates, key=lambda item: (item[0][4], item[1])):
        row = b[4]
        i = index[row]
        features = porches[str(row)]
        ring = features["decks"][k]
        p = polygon(ring)
        if not p.is_valid or p.area <= 0:
            raise ValueError(f"Invalid archived deck at {row}/{k}")
        own = parcels[b[5][0][0]]
        parcel = footprint(own[8])
        solid = models.get(row, shapes[i])
        reason = screen(p, height, i, b, parcel, solid, tree, perimeter)
        if reason:
            counts[reason] += 1
            continue
        rails, legs, ties = frame(p, solid, features)
        if not rails:
            counts["no_exposed_edge"] += 1
            continue
        if (row, int(match["feature_row"])) in ENTRY_CONFLICTS and match["part"] == "1":
            counts["entry_conflict"] += 1
            continue
        counts["selected"] += 1
        selected[row] = shapes[i]
        decks.append(dict(row=row, id=b[0], parcels=b[5], index=k, height=height,
                          ring=ring, rails=rails, legs=legs, ties=ties))
        gids = [r["parcel_globalid"] for r in links[row]]
        selection.append(dict(snapshot=SNAPSHOT, neighborhood="", street=details[row]["street"],
                              building_row=row, building_id=b[0], loc_id=own[2], primary_globalid=gids[0],
                              other_parcel_globalids="|".join(gids[1:]), ring_index=k,
                              deck_source_row=match["feature_row"], deck_source_part=match["part"],
                              elevation_ft=height, area_sqft=round(p.area, 2),
                              parcel_coverage_pct=round(100*p.intersection(parcel).area/p.area, 2),
                              body_source="mesh" if row in models else "footprint",
                              body_overlap_pct=round(100*p.intersection(solid).area/p.area, 2),
                              wall_gap_ft=round(p.distance(solid), 2)))
    print(SNAPSHOT, "deck polygons by first screen", dict(counts), flush=True)
    print(len(selected), "buildings", len({d["street"] for d in selection}), "streets", flush=True)
    if counts["entry_conflict"] != len(ENTRY_CONFLICTS):
        raise ValueError("Review changed illustrative entry conflicts")
    check_archives(selection, decks)
    labels = neighborhood_labels(areas, selected)
    if set(labels) != set(map(str, selected)):
        raise ValueError("Neighborhood label mismatch. Rebuild with --areas")
    for rec in selection:
        rec["neighborhood"] = labels[str(rec["building_row"])]

    views = {}
    for deck in decks:
        row = deck["row"]
        i = index[row]
        b = buildings[i]
        address, _, loc, *_ = parcels[b[5][0][0]]
        cam = camera(i, polygon(deck["ring"]), deck["height"], shapes, tree, buildings)
        if row not in views or cam[4] < views[row]["camera"][4]:
            views[row] = dict(row=row, parcel=loc, address=address, camera=cam)
    print(len(views), "test cameras")
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=selection[0], lineterminator="\n")
    writer.writeheader()
    writer.writerows(selection)

    def array(items):
        return "[\n" + ",\n".join(json.dumps(x, separators=(",", ":")) for x in items) + "\n]\n"

    return {"selection.csv": buf.getvalue(), "decks.json": array(decks),
            "deck-views.json": array(views.values()), "areas.json": json.dumps(labels, indent=2)+"\n"}


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--check", action="store_true")
    args.add_argument("--areas", type=Path, help="Recompute the display labels with the pinned CDD GeoJSON")
    options = args.parse_args()
    for name, text in build(options.areas).items():
        path = OUT / name
        if options.check:
            if path.read_text() != text:
                raise SystemExit(f"Stale output {path}")
        else:
            path.write_text(text)
