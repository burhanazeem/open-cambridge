"""Derive measurements from original EPSG:2249 shapes. No viewer geometry enters a test."""
from collections import defaultdict
import csv
from itertools import combinations
from math import hypot
from pathlib import Path

import shapefile
import shapely as s
from shapely.geometry import LineString, Point, Polygon, shape

ROOT = Path(__file__).resolve().parents[1]


def table(name):
    with (ROOT / "data" / (name + ".csv")).open(encoding="utf8", newline="") as f:
        yield from csv.DictReader(f)


def shapes(name):
    with shapefile.Reader(str(ROOT / "sources" / (name + ".shp.zip"))) as f:
        for i in range(1, len(f)+1):
            # Two known empty physical rows. Keep every subsequent source row stable.
            if (name, i) in {("BASEMAP_Buildings", 18210), ("TRANS_Centerlines", 2643)}:
                continue
            row = f.shapeRecord(i-1)
            if not row.shape.points:
                continue
            geom = shape(row.shape.__geo_interface__)
            if not geom.is_valid:
                geom = s.make_valid(geom)
            if not geom.is_empty:
                yield i, row.record.as_dict(), geom


def number(x):
    return float(x) if x else None


def words(x):
    return x.split("|") if x else []


def unit(a, b):
    x, y = b[0]-a[0], b[1]-a[1]
    length = hypot(x, y) or 1
    return x/length, y/length


def dot(a, b):
    return a[0]*b[0] + a[1]*b[1]


def tangent(line):
    return unit(line.coords[0], line.coords[-1])


def span(geometry, axis):
    if geometry.is_empty:
        return None
    xs = s.get_coordinates(geometry) @ axis
    return float(xs.max() - xs.min())


def polygons(geom):
    if geom.is_empty:
        return
    if geom.geom_type == "Polygon":
        if geom.area >= 1:
            yield geom
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield from polygons(g)


def rings(geom):
    # Decifeet relative to a local origin for display only. Keep holes.
    return [points(list(ring.coords)[:-1]) for g in polygons(geom.simplify(.09))
            for ring in (g.exterior, *g.interiors)]


def points(coords):
    return [v for x, y in coords for v in (round((x-740000)*10), round((2980000-y)*10))]


def nearest_street(line, streets, street_index):
    """Exterior is on the right of CCW parcels. Reject oblique or inward matches."""
    mid = line.centroid
    axis = tangent(line)
    out = (axis[1], -axis[0])
    choices = []
    for i in street_index.query(mid, predicate="dwithin", distance=80):
        name, g = streets[i]
        loc = g.project(mid)
        foot = g.interpolate(loc)
        direction = unit(g.interpolate(max(0, loc-5)).coords[0], g.interpolate(loc+5).coords[0])
        facing = dot(unit(mid.coords[0], foot.coords[0]), out)
        parallel = abs(dot(direction, axis))
        d = foot.distance(mid)
        if facing > .68 and parallel > .69 and d >= 2:
            choices.append((d + 40*(1-parallel) + 40*(1-facing), name, d))
    return min(choices)[1:] if choices else ("", None)


def edges(poly, others, streets, street_index):
    """Classify directed boundary segments. Do not force an interior lot to have a street."""
    if poly.geom_type != "Polygon" or poly.interiors:
        return [], {}
    # Retain the original endpoints to preserve bends and changes of street direction.
    vertices = list(s.orient_polygons(poly).exterior.coords)
    raw, by_street = [], defaultdict(float)
    for a, b in zip(vertices, vertices[1:]):
        seg = LineString([a, b])
        if seg.length < .01:
            continue
        name, d = "", None
        if all(other.distance(seg.centroid) > .15 for other in others):
            name, d = nearest_street(seg, streets, street_index)
            if name:
                by_street[name] += seg.length
        raw.append((seg, name, d))
    faces = {n: size for n, size in by_street.items() if size >= 4}
    if not faces:
        return [], {}
    main = max(faces, key=faces.get)
    reference = max((seg for seg, name, d in raw if name == main), key=lambda e: e.length)
    axis = tangent(reference)
    # Through lots have two street lines too. Small chamfers on a corner do not create a rear.
    multi = len(faces) > 1 or any(name in faces and seg.length > 5 and
        dot(tangent(seg), axis) < -.6 for seg, name, d in raw)
    kinds = []
    for seg, name, d in raw:
        t = tangent(seg)
        if name in faces:
            kind = "front"
        elif not multi and dot(t, axis) < -.66:
            kind = "rear"
        else:
            kind = "side"
        kinds.append((seg, kind, name if kind == "front" else "", d))
    return kinds, faces


def pair_average(left, right):
    if len(left) == len(right) == 1:
        return (left[0]+right[0])/2, min(left[0], right[0])
    return None, None


def combine(items):
    return s.union_all(items) if items else Polygon()


def envelope(poly, parts, faces, main):
    """Aggregate every principal footprint. Return line segments to reproduce measurements."""
    out = dict.fromkeys(("front side rear width depth frontage centerline sides_sum side85 back85 "
                         "front_wall side_wall rear_wall wall_front wall_side wall_rear").split())
    out.update(corner=False, street="", streets=[], gaps={}, face_gaps={}, lines=[], irregular=True, faces={})
    if not parts:
        return out
    by_kind, by_name = defaultdict(list), defaultdict(list)
    for seg, kind, name, d in parts:
        by_kind[kind].append(seg)
        if name:
            by_name[name].append(seg)
        out["lines"].append([kind, points(seg.coords), name])
    ref = max(by_kind["front"], key=lambda x: x.length)
    axis = tangent(ref)
    inward = (-axis[1], axis[0])
    out["corner"] = len(faces) > 1 or any(dot(tangent(seg), axis) < -.6 and seg.length > 5
                                             for seg in by_kind["front"])
    out["streets"] = sorted(faces)
    out["frontage"] = max(faces.values())
    out["width"], out["depth"] = span(poly, axis), span(poly, inward)
    left, right = [], []
    for seg in by_kind["side"]:
        along = dot(tangent(seg), inward)
        if abs(along) > .65:
            (left if along < 0 else right).append(seg)
    # No synthetic rear on triangular or irregular lots. Respect Art. 2's ten-foot minimum.
    if sum(x.length for x in by_kind["rear"]) < 10:
        by_kind.pop("rear", None)
    out["irregular"] = bool(not by_kind["side"] or (not out["corner"] and
        (not left or not right or not by_kind.get("rear") or
         poly.area < .80*out["width"]*out["depth"] or
         any(dot(tangent(x), axis) < -.66 and x.distance(ref.centroid) < .55*out["depth"]
             for x in by_kind["rear"]))))
    if main.is_empty:
        out["street"] = max(faces, key=faces.get)
        return out
    for name, lines in by_name.items():
        line = combine(lines)
        out["faces"][name] = main.distance(line)
        out["face_gaps"][name] = points(s.shortest_line(main, line).coords)
    out["street"] = min(out["faces"], key=out["faces"].get)
    out["centerline"] = min((main.distance(seg), d) for seg, k, name, d in parts if name)[1]
    # Sensitivity test only. A rounded opening can erase a projecting bay. It cannot
    # identify a legally exempt projection, wall or a party wall.
    core = main.buffer(-5).buffer(5).intersection(main)
    for kind, segs in by_kind.items():
        if not segs:
            continue
        line = combine(segs)
        out[kind] = main.distance(line)
        closest = min(segs, key=main.distance)
        out["wall_"+kind] = span(main, tangent(closest))
        out["gaps"][kind] = points(s.shortest_line(main, line).coords)
        if not core.is_empty:
            out[kind+"_wall"] = line.distance(core)
    if not out["corner"] and not out["irregular"]:
        out["sides_sum"] = sum(main.distance(combine(items)) for items in (left, right))
        if out["side"] is not None:
            # Street-parallel cut, meaningful only for an approximately straight frontage.
            x, y = ref.coords[0]
            clip = Polygon([(x+u*axis[0]+v*inward[0], y+u*axis[1]+v*inward[1])
                            for u, v in ((-5000,-5000),(5000,-5000),(5000,85),(-5000,85))])
            for key, portion in (("side85", main.intersection(clip)), ("back85", main.difference(clip))):
                if not portion.is_empty:
                    boundary = combine(by_kind["side"])
                    out[key] = portion.distance(boundary)
                    if key == "back85":
                        out["deep_gap"] = points(s.shortest_line(portion, boundary).coords)
    return out


def clear_rectangle(available, parts):
    """One constructive example. Failure cannot prove that a site lacks usable space."""
    def example(center, axis, sides):
        x, y = center
        a, b = axis
        left, right, low, high = sides
        return Polygon([(x+a*u-b*v,y+b*u+a*v)
                        for u,v in ((-left,-low),(right,-low),(right,high),(-left,high))])

    street = max((seg for seg,kind,_,_ in parts if kind == "front"),
                 key=lambda line:line.length, default=None)
    axes = [tangent(street)] if street is not None else [(1,0)]
    best = None
    # Search a few clear components. Largest-inscribed-circle centers are
    # starting points, not a test of eligibility or a guaranteed optimum.
    for poly in sorted(polygons(available),key=lambda g:-g.area)[:3]:
        if poly.area < 225:
            break
        centerline = s.maximum_inscribed_circle(poly,tolerance=.25)
        if centerline.length < 7.5:
            continue
        center = centerline.coords[0]
        # The longest edge supplies a second common alignment on curved
        # streets and lots with buildings turned away from the street.
        vertices = list(poly.exterior.coords)
        a,b = max(zip(vertices,vertices[1:]),key=lambda e:hypot(e[0][0]-e[1][0],e[0][1]-e[1][1]))
        direction = unit(a,b)
        s.prepare(poly)
        for axis in [*axes, direction]:
            extent = [7.5]*4
            candidate = example(center,axis,extent)
            if not poly.covers(candidate):
                continue
            # Grow each face on a half-foot grid while retaining the full polygon.
            for step in (64,32,16,8,4,2,1,.5):
                for side in (0,1,2,3):
                    extent[side] += step
                    larger = example(center,axis,extent)
                    if poly.covers(larger):
                        candidate = larger
                    else:
                        extent[side] -= step
            w,h = sum(extent[:2]), sum(extent[2:])
            if best is None or w*h > best[0]*best[1]:
                best = w,h,rings(candidate)
    return best


def split_envelope(parts, majority, cover):
    """§3.32.1 distance only. Do not assume ownership, use or relative restrictiveness."""
    if not majority or majority not in parts or parts[majority].is_empty:
        return [], []
    band = parts[majority].buffer(25, quad_segs=32)
    visible, areas = [], []
    for z, part in parts.items():
        if z == majority:
            continue
        eligible = part.intersection(band)
        areas.append((z, eligible.area, eligible.intersection(cover).area,
                      part.difference(band).intersection(cover).area))
        visible.extend(rings(eligible))
    return areas, visible


def measure():
    data = {r["parcel_globalid"]: r for r in table("cambridge-parcels-fy2027")}
    parcel_rows = [(data[r["GlobalID"]], g) for _, r, g in shapes("ASSESSING_ParcelsFY2027")]
    assert len(parcel_rows) == len(data) == 12920
    parcel_index = s.STRtree([g for _, g in parcel_rows])
    streets = [(r["Street"], g) for _, r, g in shapes("TRANS_Centerlines") if r["Street"] and g.length]
    street_index = s.STRtree([g for _, g in streets])
    bldgs = [(i, r, g) for i, r, g in shapes("BASEMAP_Buildings") if g.area >= 1]
    b_index = s.STRtree([g for _, _, g in bldgs])
    pavement = [g for n in ("BASEMAP_Driveways", "BASEMAP_ParkingLots")
                for _, r, g in shapes(n) if r["TYPE"].endswith(("-PAV", "-PAVED"))]
    pavement_index = s.STRtree(pavement)
    detail = {int(r["building_row"]): r for r in table("building-detail")}
    years = {int(r["building_row"]): r for r in table("building-dates")}
    districts = [(r["ZONE_TYPE"], g) for _, r, g in shapes("CDD_ZoningDistricts")]
    z_index = s.STRtree([g for _, g in districts])
    measurements, neighbors, buildings, walls = [], [], [], []
    for i, (r, poly) in enumerate(parcel_rows):
        if i % 2000 == 0:
            print("Measuring", i, flush=True)
        gid = r["parcel_globalid"]
        flags = words(r["flags"])
        use = r["cdd_use_category"]
        p = dict(gid=gid, loc=r["loc_id"], ml=r["ml"], address=r["cdd_address"],
                 area=poly.area, land=number(r["cdd_land_area_sqft"]), use=use,
                 code=r["cdd_use_code"], general=r["cdd_general_use"],
                 units=int(float(r["cdd_residential_units"])) if r["cdd_residential_units"] else None,
                 residential=use == "Residential", mixed=r["cdd_general_use"] == "Mixed Use",
                 zone=r["largest_base_zone"], zones=words(r["screened_base_zones"]),
                 all_zones=words(r["all_base_zones"]), share=number(r["largest_base_zone_pct"]),
                 overlays=words(r["overlay_names"]), pud=words(r["pud_field_values"]),
                 flags=flags, shape=rings(poly), kind=r["poly_type"], rows=[], crosses=False)
        adj = sorted(int(j) for j in parcel_index.query(poly, predicate="dwithin", distance=.15)
                     if i != j and "row_or_water" not in parcel_rows[j][0]["flags"] and
                     poly.boundary.intersection(parcel_rows[j][1].buffer(.15)).length >= 2)
        neighbors.append(adj)
        p["adjacent_zones"] = sorted({z for j in adj for z in words(parcel_rows[j][0]["screened_base_zones"])})
        parts, faces = edges(poly, [parcel_rows[j][1] for j in adj], streets, street_index)
        principal, accessory, cover = [], [], []
        peaks, acc_peaks, stories, dates, roofs = [], [], [], [], []
        for j in sorted(b_index.query(poly, predicate="intersects")):
            row, b, geometry = bldgs[j]
            clipped = geometry.intersection(poly)
            if clipped.area < 1:
                continue
            cover.append(clipped)
            share = clipped.area / geometry.area
            if share < .01 and clipped.area < 15:
                continue
            kind = b["TYPE"]
            peak = b["TOP_GL"] if (b["TOP_GL"] or 0) > 0 else None
            p["rows"].append([row, b["BldgID"], kind, round(share*100, 2)])
            if kind == "BLDG":
                if share < .999999:
                    p["crosses"] = True
                # A thin overlap is evidence of a boundary question. It should
                # not supply the height, use or footprint of the neighbor's house.
                if share < .10 and clipped.area < 150:
                    continue
                principal.append(clipped)
                peaks.append(peak)
                a, y = detail.get(row, {}), years.get(row, {})
                if (a.get("loc_id") == p["loc"] and a["building_id"] == b["BldgID"] and
                        a["assessment_link"] in ("single","condo","address","consensus")):
                    stories.append(number(a["reported_stories"]))
                    roofs.append(a["roof_form"])
                    if y.get("primary_loc_id") == p["loc"] and y.get("assessed_year_built","").isdigit():
                        dates.append(int(y["assessed_year_built"]))
            elif kind == "OUTBLDG":
                accessory.append(clipped)
                acc_peaks.append(peak)
        body, outer, all_cover = combine(principal), combine(accessory), combine(cover)
        buildings.append(body)
        # §5.40(4)(b) looks beyond the two side yards to building walls on
        # every abutting parcel, including mapped outbuildings.
        walls.append(combine([body, outer]))
        paving = combine([pavement[j] for j in sorted(pavement_index.query(poly, predicate="intersects"))])
        paved = paving.intersection(poly).difference(all_cover).area
        p.update(footprint=all_cover.area, built=bool(principal), count=len(principal),
                 stories=stories[0] if len(principal)==len(stories)==1 else None,
                 roof=roofs[0] if len(principal)==len(roofs)==1 else "",
                 year=dates[0] if len(principal)==len(dates)==1 else None,
                 height=max(peaks) if peaks and all(peaks) else None,
                 gfa=body.area*stories[0] if len(principal)==len(stories)==1 and stories[0] and not p["crosses"] else None,
                 spacing=min((a.distance(b) for a, b in combinations(principal, 2)), default=None),
                 open_pct=max(0, 100*(1-all_cover.area/poly.area)), paved_pct=100*paved/poly.area,
                 permeable_pct=max(0,100*(1-(all_cover.area+paved)/poly.area)),
                 accessory=outer.area, acc_height=max(acc_peaks) if acc_peaks and all(acc_peaks) else None,
                 acc_gap=outer.distance(poly.boundary) if accessory else None,
                 bodies=rings(body), other=rings(all_cover.difference(body)))
        if len(p["zones"]) > 1:
            sections = defaultdict(list)
            for idx in sorted(z_index.query(poly, predicate="intersects")):
                z, bounds = districts[idx]
                if z in p["zones"]:
                    sections[z].append(poly.intersection(bounds))
            p["portions"], p["district_shapes"] = [], []
            by_zone = {z: combine([g for section in sections[z] for g in polygons(section)]) for z in p["zones"]}
            ground = combine(list(polygons(all_cover)))
            for z, part in by_zone.items():
                p["portions"].append([z, part.area, part.intersection(ground).area])
                p["district_shapes"].append([z, rings(part)])
            majority = p["zone"] if p["share"] > 50 and "row_or_water" not in flags else None
            p["band_areas"], p["band_shapes"] = split_envelope(by_zone, majority, ground)
        if p["zones"] == ["C-1"] and principal and "row_or_water" not in flags:
            open_ground = poly.difference(all_cover).difference(paving)
            p["example"] = clear_rectangle(open_ground, parts)
        p.update(envelope(poly, parts, faces, body))
        measurements.append(p)
    for i, p in enumerate(measurements):
        p["neighbor_gap"] = min((buildings[i].distance(walls[j]) for j in neighbors[i]
                                 if not walls[j].is_empty and p["built"]), default=None)
        p["all_wall_gap"] = min((walls[i].distance(walls[j]) for j in neighbors[i]
                                 if not walls[j].is_empty and p["built"]), default=None)
        p["neighbor_front"] = p["min_neighbor_front"] = None
        p["neighbors"] = []
        if p["street"] and not p["corner"] and not p["irregular"]:
            left, right = [], []
            # Use the actual shared street's frontage on each neighbor, even on corner lots.
            ref = max((a for k, a, _ in p["lines"] if k == "front"),
                      key=lambda v: hypot(v[2]-v[0],v[3]-v[1]))
            origin = Point((ref[0]+ref[2])/20+740000, 2980000-(ref[1]+ref[3])/20)
            for j in neighbors[i]:
                q = measurements[j]
                val = q["faces"].get(p["street"])
                if val is None or q["crosses"]:
                    continue
                v = parcel_rows[j][1].centroid
                sign = (v.x-origin.x)*(ref[2]-ref[0]) - (v.y-origin.y)*(ref[3]-ref[1])
                (left if sign < 0 else right).append(val)
                p["neighbors"].append([q["loc"], round(val,2)])
            p["neighbor_front"], p["min_neighbor_front"] = pair_average(left, right)
        yield p


if __name__ == "__main__":
    import json, gzip, sys
    with gzip.open(sys.argv[1], "wt", encoding="utf8") as dest:
        for record in measure():
            dest.write(json.dumps(record, allow_nan=False, separators=(",",":"))+"\n")
