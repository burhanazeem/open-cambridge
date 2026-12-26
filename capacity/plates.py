"""One illustrative footprint and floor schedule within a packed walk envelope.

See PLATES.md for dimensions, assumptions and deliberate limits. District
eligibility, the permitted height and the applicable percentages come from
the caller. All distances are in Massachusetts State Plane feet (EPSG:2249).
"""
import math

import numpy as np
import shapely as shp
from shapely.affinity import affine_transform

# Keep in sync with envelopes.py:ring and atlas.py.
ORIGIN = (761000, 2963000)
EPS = 1e-6
# The street is simplified at .01 ft, then x and y are rounded to .1 ft.
FACE_TOLERANCE = .01 + math.hypot(.05, .05)


def _polygons(g):
    if g.is_empty:
        return
    if g.geom_type == "Polygon":
        yield g
    elif g.geom_type in ("MultiPolygon", "GeometryCollection"):
        for part in g.geoms:
            yield from _polygons(part)


def _decode(outline):
    def coords(ring):
        return np.asarray(ring, dtype=float).reshape(-1, 2) / 10 + ORIGIN
    parts = []
    for rings in outline:
        if not rings:
            continue
        shell, *holes = map(coords, rings)
        if len(shell) < 3:
            continue
        poly = shp.Polygon(shell, [h for h in holes if len(h) >= 3])
        # Rounding or simplification in the viewer can collapse narrow rings.
        parts.extend(_polygons(poly if poly.is_valid else shp.make_valid(poly)))
    return parts[0] if len(parts) == 1 else shp.union_all(parts)


def _frame(lot, fronts, primary):
    """Face the longest primary frontage, or the longest available frontage."""
    segments = [(name in primary, part.length, part) for name, line in fronts.items()
                for part in shp.get_parts(line) if part.geom_type == "LineString" and part.length]
    face = max(segments, key=lambda item: item[:2])[2] if segments else None
    if face is None or face.is_closed:
        edge = lot.minimum_rotated_rectangle.exterior
        (x, y), (u, v) = edge.coords[:2]
    else:
        (x, y), (u, v) = face.coords[0], face.coords[-1]
    length = math.hypot(u - x, v - y)
    a, b = (u - x) / length, (v - y) / length
    # In this frame the street runs along x and the rear is towards +y.
    if (lot.centroid.y - y) * a < (lot.centroid.x - x) * b:
        a, b = -a, -b
    matrix = (a, b, -b, a, -a*x - b*y, b*x - a*y)
    return matrix, face


def _restore(frame, polygon):
    """Return from the street-aligned frame to State Plane coordinates."""
    a, b, _, _, x, y = frame
    return affine_transform(polygon, (a, -b, b, a, -a*x+b*y, -b*x-a*y))


def _trim(plate, target):
    """Remove area from the back only if the current plate exceeds target."""
    if plate.area <= target + EPS:
        return plate
    x0, y0, x1, y1 = plate.bounds
    lo, hi = y0, y1
    # Use clip_by_rect only for the search. Use a full intersection to
    # preserve interior holes and valid edges in the final polygon.
    for _ in range(29):
        mid = (lo + hi) / 2
        if shp.clip_by_rect(plate, x0-1, y0-1, x1+1, mid).area <= target:
            lo = mid
        else:
            hi = mid
    return plate.intersection(shp.box(x0-1, y0-1, x1+1, lo))


def _court(lot, need):
    """Fit one private rectangle in the rear, preserving the most depth."""
    x0, y0, x1, y1 = lot.bounds
    w, h = x1-x0, y1-y0
    if min(w, h) < 15 - EPS:
        return None
    # A whole-width rear garden is efficient on a rectangular lot. On a
    # skewed/curved boundary try narrower and off-centre rectangles.
    depth = max(15, need/w)
    if depth > h + EPS:
        return None
    padded = lot.buffer(EPS)
    if padded.covers(shp.box(x0, y1-depth, x1, y1)):
        return y1-depth, w, depth
    widths = np.maximum(15, w*np.array([.99, .95, .875, .75, .6, .45, .3, 0]))
    depths = np.maximum(15, need/widths)
    # Vectorize the bounded search to keep work per parcel predictable.
    left = x0 + (w-widths) * np.array([.5, .2, .8, 0, 1])[:, None]
    top = y1 - h*np.array([0, .005, .02, .05, .1, .2, .3])[:, None, None]
    base = top - depths
    boxes = shp.box(left, base, left + widths, top)
    # Each candidate must fit in the actual lot, accounting for holes.
    fit = shp.covers(padded, boxes)
    if not np.any(fit):
        return None
    row, _, col = np.unravel_index(np.argmax(np.where(fit, base, -np.inf)), fit.shape)
    return float(base[row, 0, col]), float(widths[col]), float(depths[col])


def _plaza(lot, face, target):
    """A connected public amenity touching the street, yards included."""
    if face is None:
        return None
    x0, y0, x1, y1 = lot.bounds
    lo, hi = 0, math.hypot(x1-x0, y1-y0)
    best = None
    for _ in range(26):
        mid = (lo + hi) / 2
        parts = _polygons(lot.intersection(face.buffer(mid)))
        space = max((p for p in parts if p.distance(face) <= FACE_TOLERANCE),
                    key=shp.area, default=None)
        if space is not None and space.area >= target:
            best, hi = space, mid
        else:
            lo = mid
    return best


def _recess(ground):
    """Corridor street wall. Break long spans at intervals of <=200 feet."""
    left, front, right, back = ground.bounds
    n = math.ceil((right-left-EPS)/200)
    if n <= 1:
        return ground
    cuts = []
    for i in range(1, n):
        x = left + i*(right-left)/n
        strip = ground.intersection(shp.box(x-7.5, front-1, x+7.5, back+1))
        if not strip.is_empty:
            cuts.append(shp.box(x-7.5, front-1, x+7.5, strip.bounds[1]+15))
    return ground.difference(shp.union_all(cuts)) if cuts else ground


def _usable(shape):
    # Model one building, excluding detached shards just as the viewer
    # omits components without space for a 10-foot-diameter interior disk.
    return next((p for p in sorted(_polygons(shape), key=shp.area, reverse=True)
                 if not p.buffer(-5).is_empty), None)


def plates(lot, stack, stories, height, open_pct, fronts, primary, active, corridor, *,
           private_pct=None, outline=False):
    """Return unrounded ft² for one proposal, or None if no layout was found.

    open_pct and private_pct are percentages of the whole lot. For an ordinary
    C-1 lot the default assumes half of the 30% must be private. Pass an
    explicit private_pct to distinguish other districts. 'active' is true
    only for scenarios needing the corridor ground-story active-use test.
    Request outline=True for the EPSG:2249 Shapely ground polygon.
    """
    if private_pct is None:
        private_pct = 15 if open_pct == 30 else 0
    if (not isinstance(stories, int) or stories < 1 or not math.isfinite(height)
            or height <= 0 or not 0 <= private_pct <= open_pct <= 100):
        raise ValueError("Check stories, height and open-space percentages")
    if (not stack or not stack[0][2] or height > stack[-1][0] + EPS
            or lot.is_empty or not lot.is_valid or lot.area <= EPS or open_pct == 100):
        return None
    try:
        return _layout(lot, stack, stories, height, open_pct, fronts, primary,
                       active, corridor, private_pct, outline)
    except shp.errors.GEOSException:
        # A failed overlay cannot establish buildable area.
        return None


def _layout(lot, stack, stories, height, open_pct, fronts, primary, active, corridor, private_pct, outline):
    area = lot.area
    frame, face = _frame(lot, fronts, primary)
    ground = lot.intersection(_decode(stack[0][2]))
    public = 0.
    if corridor and stories >= 9:
        plaza = _plaza(lot, face, .10*area)
        if plaza is None:
            return None
        public = plaza.area
        ground = ground.difference(plaza)
    if ground.is_empty:
        return None
    ground = affine_transform(ground, frame)
    court = 0.
    if private_pct:
        local = affine_transform(lot, frame)
        garden = _court(local, area*private_pct/100)
        if garden is None:
            return None
        y, width, depth = garden
        x0, y0, x1, _ = local.bounds
        ground = ground.intersection(shp.box(x0-1, y0-1, x1+1, y))
        court = width*depth
    ground = _usable(ground)
    if ground is None:
        return None
    before = ground.area
    if corridor:
        ground = _recess(ground)
    recess = before-ground.area
    ground = _usable(_trim(ground, area*(1-open_pct/100)))
    if ground is None:
        return None

    # §§17.705.4.7 and 17.805.4.7 measure to the second finished floor.
    # Assume sidewalk grade equals ground floor and no flood elevation.
    lines = [line for name, line in fronts.items() if name in primary and not line.is_empty]
    first = height/stories
    if corridor and lines and stories > 1:
        first = max(15, first)
        if first >= height:
            return None
    pitch = (height-first)/(stories-1) if stories > 1 else 0
    tops = [first + i*pitch for i in range(stories-1)] + [height]
    # A story straddling a tier uses the tighter upper footprint. Keep
    # each level inside the one below.
    tier = 0
    plate = ground
    floors = []
    for top in tops:
        while top > stack[tier][0] + EPS:
            tier += 1
            next_shape = stack[tier][2]
            if next_shape:
                upper = affine_transform(_decode(next_shape), frame)
                plate = _usable(plate.intersection(upper))
                if plate is None:
                    return None
        if corridor and top > 100 + EPS and plate.area > 15_000:
            plate = _usable(_trim(plate, 15_000))
            if plate is None:
                return None
        if not floors:
            ground = plate
        floors.append(plate.area)
    active_area = 0.
    if active:
        if not lines:
            return None
        band = affine_transform(shp.union_all(lines), frame).buffer(50)
        active_area = .60 * ground.intersection(band).area
        if active_area <= EPS:
            return None

    plan = {"floors": floors, "tops": tops, "active": active_area, "open": area-ground.area,
            "court": court, "public": public, "lot": area, "recess": recess}
    if outline:
        plan["outline"] = _restore(frame, ground)
    return plan
