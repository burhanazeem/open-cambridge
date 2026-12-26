"""Expands the short forms a photo reading uses into ordinary parts. Used by solve.py and build.py. No AI.

  "openings": [{"on": "front A", "px": [[u0, v0, u1, v1], ...], "door": [[...]], ...window options}]
  "bays":     [{"on": "front A", "px": [u0, v0, u1, v1], "depth": 2.5, "floors": 2}]
  "dormers":  [{"on": "front A", "px": [...], "head": "flat|triangle|arc", "inset": 0.6}]     for steep roofs
  "porches":  {"bay 1": {"top": 13, "levels": [3, 12.5], "open": ["front"]}}     or with its own "area"
  "fill":     true     plain guessed windows on walls no photo shows
  "blank":    ["left A"]     walls seen to have no windows
"""

from fnmatch import fnmatchcase as fnmatch
import numpy as np, shapely
from shapely.geometry import Polygon, box

SIDE = dict(front=(0, -1), back=(0, 1), left=(1, 1), right=(1, -1))
KEEP = ("shutters", "hood", "panes", "post", "grid", "both", "style", "trim", "lintel", "sill")


def shape(area):
    return box(area[0], area[2], area[1], area[3]) if np.ndim(area[0]) == 0 else Polygon(area)


def face(spec, on):
    """Where a wall stands: (wall, at, from, to)."""
    wall, name = on.split(" ", 1)
    part = next((p for p in spec["parts"] if p["name"] == name and "area" in p), None)
    if part is None:
        raise SystemExit(f"'{on}': no part named {name}")
    g = shape(part["area"])
    x0, y0, x1, y1 = g.bounds
    ax, sg = SIDE[wall]
    # the longest stretch of wall facing that way, so a small bump does not move the wall
    P, found = np.array(g.exterior.coords), {}
    for a, b in zip(P[:-1], P[1:]):
        L, d = np.hypot(*(b - a)), abs(b - a)
        if d[ax] < 0.12 * L + 1e-6:
            m = (a + b) / 2
            probe = m.copy()
            probe[ax] += sg * 0.05
            if not g.contains(shapely.Point(probe)):
                k = round(m[ax] * 2) / 2
                found[k] = (found.get(k, (0, 0))[0] + L, m[ax])
    front = [m for L, m in found.values() if L > 1.5]
    if name.startswith("bay") and front:  # a bay is named for its projecting face, however short
        return wall, float(max(front, key=lambda m: sg * m)), *((y0, y1) if ax == 0 else (x0, x1))
    at = max(found.values())[1] if found else dict(front=x0, back=x1, left=y1, right=y0)[wall]
    return wall, float(at), *((y0, y1) if ax == 0 else (x0, x1))


def surface(parts, p, b):
    """Where the wall really is at an opening. Fronts often step in and out by a foot or two; use the outermost face there."""
    ax, sg = SIDE[p["wall"]]
    u, z, best = (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, None
    for q in parts:
        if q["type"] != "mass" or q.get("base", -9) > b[2] + 0.5:
            continue
        g = shape(q["area"])
        x0, y0, x1, y1 = g.buffer(9).bounds
        cut = g.intersection(shapely.LineString([(x0, u), (x1, u)] if ax == 0 else [(u, y0), (u, y1)]))
        for s in getattr(cut, "geoms", [cut]):
            if s.is_empty:
                continue
            c = [v[ax] for v in s.coords]
            at = max(c) if sg > 0 else min(c)
            x, y = (at - sg * 0.3, u) if ax == 0 else (u, at - sg * 0.3)
            if abs(at - p["at"]) < 2.3 and top_at(q, x, y) > z and (best is None or sg * at > sg * best):
                best = at
    return p["at"] if best is None else best


def spot(spec, name, wall=False):
    """A named corner in feet; for vertical wall edges, moved in under the eave."""
    if name not in spec.get("corners", {}):
        raise SystemExit(f"No corner named {name}. Known: {', '.join(spec.get('corners', {}))}")
    x, y, z = spec["corners"][name]
    if not wall:
        return [x, y, z]
    part = next((p for p in spec["parts"] if p["name"] == name.split(".")[0]), None)
    if part is None:
        return [x, y, z]
    x0, y0, x1, y1 = shape(part["area"]).bounds
    k = name.split(".")[1]
    return [x0 if k[0] == "f" else x1, y1 if k[1] == "l" else y0, z]


def top_at(p, x, y):
    t = p["top"]
    if isinstance(t, dict) and "gable" in t:
        d = x - t["at"] if t["gable"] == "y" else y - t["at"]
        return t["z"] - abs(d) * (min(t["slope"]) if np.ndim(t["slope"]) else t["slope"])
    return min(a * x + b * y + c for a, b, c in t["planes"]) if isinstance(t, dict) and "planes" in t else t if not isinstance(t, dict) else 0


def expand(spec, facts, boxes=None):
    """Return the full list of parts. With solved boxes, also places the guessed windows."""
    parts, boxes, n = list(spec["parts"]), boxes or {}, {}
    for name, o in spec.get("porches", {}).items():
        parts = porch(name, o, parts)
    photo = next(iter(spec.get("photos", {})), "photo-0")
    for o in spec.get("openings", []):
        wall, at, *_ = face(spec, o["on"])
        for kind in ("px", "door"):
            for q in o.get(kind, []):
                k = f"{o['on']} {'door' if kind == 'door' else 'window'}"
                n[k] = n.get(k, 0) + 1
                parts.append({"type": "door" if kind == "door" else "window", "name": f"{k} {n[k]}", "wall": wall, "at": at, "auto": True, "out": o.get("out", 0), "px": [o.get("photo", photo), *q], "from": "photo", **{k: o[k] for k in KEEP if k in o}})  # fmt: skip
    for p in parts:  # muntins and sash type by window name; a later, narrower pattern wins
        if p["type"] == "window" and "px" in p:
            for k, o in spec.get("windows", {}).items():
                if fnmatch(p["name"], k):
                    p.update(o)
    for p in parts:
        if p.get("auto") and p["name"] in boxes:
            p["at"] = surface(parts, p, boxes[p["name"]]) + p.pop("out", 0) * SIDE[p["wall"]][1]
    for i, o in enumerate(spec.get("bays", [])):
        wall, at, *_ = face(spec, o["on"])
        name, depth, (ax, sg) = f"bay p{i + 1}", o.get("depth", 2.5), SIDE[wall]
        parts.append({"type": "window", "name": f"{name} outline", "wall": wall, "at": at + sg * depth, "px": [o.get("photo", photo), *o["px"]], "from": "photo", "hidden": True})
        if f"{name} outline" not in boxes:
            continue
        u0, u1, z0, z1 = boxes[f"{name} outline"]
        host = next(p for p in spec["parts"] if p["name"] == o["on"].split(" ", 1)[1])
        z1 = min(z1, *(top_at(host, *((at, u) if ax == 0 else (u, at))) - 0.3 for u in (u0 + 0.5, u1 - 0.5)))
        c = min(depth * 0.7, (u1 - u0) * 0.28)
        pts = [(u0, -0.5), (u0, 0), (u0 + c, depth), (u1 - c, depth), (u1, 0), (u1, -0.5)]
        pts = [[round(at + sg * d, 2), round(u, 2)] if ax == 0 else [round(u, 2), round(at + sg * d, 2)] for u, d in pts]
        mat = o.get("material") or next(p.get("material", "wood") for p in spec["parts"] if p["name"] == o["on"].split(" ", 1)[1])
        low = z0 < 5
        parts.append({"type": "mass", "name": name, "area": pts, "top": round(z1, 1), "material": mat, "roof": "roof", "overhang": 0.3, "from": "photo", **({} if low else {"base": round(z0, 1)})})
        fl, z0 = o.get("floors", 1), max(z0, 2.0)
        h = (z1 - z0) / fl
        for k in range(fl):
            parts.append({"type": "window", "name": f"{name} window {k + 1}", "wall": wall, "at": at + sg * depth, "box": [u0 + c + 0.3, u1 - c - 0.3, z0 + h * k + h * 0.27, z0 + h * k + h * 0.83], "from": "photo"})
    for i, o in enumerate(spec.get("dormers", [])):
        wall, at, *_ = face(spec, o["on"])
        name, (ax, sg) = f"dormer p{i + 1}", SIDE[wall]
        at -= sg * o.get("inset", 0.6)
        parts.append({"type": "window", "name": f"{name} outline", "wall": wall, "at": at, "px": [o.get("photo", photo), *o["px"]], "from": "photo", "hidden": True})
        if f"{name} outline" not in boxes:
            continue
        u0, u1, z0, z1 = boxes[f"{name} outline"]
        head = o.get("head", "flat")
        eave = z1 if head == "flat" else z0 + (z1 - z0) * o.get("eave", 0.75)
        parts.append({"type": "dormer", "name": name, "wall": wall, "at": at, "center": (u0 + u1) / 2, "width": u1 - u0, "z0": z0 - 1.5, "eave": eave, "peak": z1 + 0.5 if head == "flat" else z1, "depth": o.get("depth", 7), "head": head, "material": o.get("material", "trim"), "roof": "roof", "from": "photo"})
        if o.get("window", True):
            w = (u1 - u0) * 0.2
            parts.append({"type": "window", "name": f"{name} glass", "wall": wall, "at": at, "box": [u0 + w, u1 - w, z0 + 0.3, eave - 0.5], "trim": "none", "from": "photo"})
    turned = beside(spec, parts, boxes)  # first, since a window on a bay's slant is off its front wall
    parts = [p for p in parts if p.get("hidden") or not off_wall(p, parts, boxes)] + turned
    if spec.get("stoop", True):  # a door above the ground gets plain steps, unless the City mapped some there
        have = [p for p in parts if p["type"] == "steps" or "porch" in p["name"] or p["name"].rsplit(" floor", 1)[0] in spec.get("porches", {})]
        for p in [p for p in parts if p["type"] == "door" and p["name"] in boxes]:
            u0, u1, z0, _ = boxes[p["name"]]
            ax, sg = SIDE[p["wall"]]
            at = shapely.Point((p["at"], (u0 + u1) / 2) if ax == 0 else ((u0 + u1) / 2, p["at"]))
            near = [q for q in have if q["type"] == "steps" and q["wall"] == p["wall"] and at.distance(shapely.Point((q["at"], sum(q["span"]) / 2) if ax == 0 else (sum(q["span"]) / 2, q["at"]))) < 8] + [q for q in have if "area" in q and shape(q["area"]).distance(at) < 2]
            for q in [q for q in near if q["type"] == "steps" and q.get("from") == "guess"][:1]:  # the City's outline is rough: the photo places the door
                c, w = (u0 + u1) / 2, q["span"][1] - q["span"][0]
                q["span"] = [round(c - w / 2, 2), round(c + w / 2, 2)]
                if abs(q["at"] - p["at"]) < 3 and z0 > 0.9:
                    q["z"], q["count"] = round(z0, 2), max(2, round(z0 / 0.6))
            if z0 > 0.9 and not near:
                parts.append({"type": "block", "name": f"{p['name']} landing", "wall": p["wall"], "area": sorted([p["at"], p["at"] + sg * 3]) + [u0 - 0.6, u1 + 0.6] if ax == 0 else [u0 - 0.6, u1 + 0.6] + sorted([p["at"], p["at"] + sg * 3]), "z": ["ground", z0], "material": "concrete", "from": "photo"})
                parts.append({"type": "steps", "name": f"{p['name']} steps", "wall": p["wall"], "at": p["at"] + sg * 3, "z": z0, "span": [u0 - 0.6, u1 + 0.6], "count": max(2, round(z0 / 0.6)), "material": "concrete", "from": "guess"})
    if spec.get("fill") and boxes is not None:
        parts += guesses(spec, facts, parts, boxes)
    for p in parts:  # guessed windows take the house style
        if p.get("from") == "guess" and p["type"] in ("window", "windows", "fill"):
            for k, v in spec.get("windows", {}).get("*", {}).items():  # unless they already copy a neighbor
                p.setdefault(k, v)
    return parts


def beside(spec, parts, boxes):
    """Windows on a bay's slanted sides. One marked there in the photo is turned onto that side; a side with none marked repeats the front ones."""
    out = []
    for p in [p for p in parts if p["type"] == "mass" and p["name"].startswith("bay") and np.ndim(p["area"][0])]:
        P = np.array(p["area"])
        c = P.mean(0)
        own = [w for w in parts if w["type"] == "window" and not w.get("hidden") and w["name"].split(" ", 1)[1].startswith(p["name"] + " ") and w["name"] in boxes]
        flat = [sorted((a[1], b[1])) for a, b in zip(P, np.roll(P, -1, 0)) if abs(a[0] - b[0]) < 0.12 * abs(a[1] - b[1]) and min(a[0], b[0]) < P[:, 0].min() + 0.3]
        aside = [w for w in own if w["wall"] == "front" and flat and P[:, 1].min() - 0.5 < np.mean(boxes[w["name"]][:2]) < P[:, 1].max() + 0.5 and not flat[0][0] - 0.3 < np.mean(boxes[w["name"]][:2]) < flat[0][1] + 0.3]
        rows = [boxes[w["name"]] for w in own if w not in aside]
        rows += [w["box"] for w in parts if w["type"] == "window" and w["name"].startswith(p["name"] + " window")]
        for a, b in zip(P, np.roll(P, -1, 0)):
            e, L = b - a, np.hypot(*(b - a))
            if L < 2.2 or min(abs(e)) < 0.25 * L:
                continue
            m, n = (a + b) / 2, np.array([e[1], -e[0]]) / L
            n = n if n @ (m - c) > 0 else -n
            here = [w for w in aside if n[0] < 0 and (np.mean(boxes[w["name"]][:2]) - np.mean(flat[0])) * n[1] > 0]
            for w in here:
                w["hidden"] = True  # drawn on the slanted side instead of facing the street
            floors = []
            for r in sorted([boxes[w["name"]] for w in here] or rows, key=lambda r: r[2]):  # one window a floor
                if not floors or r[2] > floors[-1][1] - 1:
                    floors.append((round(r[2], 1), round(r[3], 1)))
            for z in floors:
                w = min(2.6, L - 0.7) / 2
                out.append({"type": "window", "name": f"{p['name']} side {len(out) + 1}", "wall": "front", "at": 0, "box": [-w, w, *z], "turn": [*m.round(2).tolist(), float(np.degrees(np.arctan2(n[1], n[0]))) - 180], "from": "photo"})
    return out


def off_wall(p, parts, boxes):
    """True for a measured opening that lands beside or above every wall there: a misread pixel or the wrong wall."""
    if not p.get("auto") or p["name"] not in boxes:  # a wall position written by hand is trusted
        return False
    u0, u1, z0, z1 = boxes[p["name"]]
    ax, sg = SIDE[p["wall"]]
    if not (0.6 < u1 - u0 < 26 and 1 < z1 - z0 < 14):
        return True
    for u in (u0 * 0.75 + u1 * 0.25, u0 * 0.25 + u1 * 0.75):
        x, y = (p["at"] - sg * 0.35, u) if ax == 0 else (u, p["at"] - sg * 0.35)
        if not any(q["type"] in ("mass", "dormer") and "area" in q and q.get("base", -9) < z0 + 0.5 and shape(q["area"]).buffer(0.3).contains(shapely.Point(x, y)) and top_at(q, x, y) > z1 - 0.8 for q in parts):
            return True
    return False


def porch(name, o, parts):
    """Turn a drafted block of the footprint (or a given area) into an open porch: floors, posts, rails and a roof."""
    old = next((p for p in parts if p["name"] == name), None)
    if old is None and not o.get("area"):
        have = ", ".join(p["name"] for p in parts if p["type"] == "mass" or "porch" in p["name"])
        raise SystemExit(f"porches: no part named {name}, so give it an area. Drafted parts: {have}")
    parts = [p for p in parts if p["name"] != name]
    solid = shapely.union_all([shape(p["area"]) for p in parts if p["type"] == "mass" and "base" not in p] or [Polygon()])
    g = shape(o.get("area") or old["area"]).difference(solid)
    g = g.buffer(-0.95, join_style=2).buffer(0.95, join_style=2)  # drop slivers along the house
    g = max(getattr(g, "geoms", [g]), key=lambda q: q.area).simplify(0.4)
    ring = [[round(x, 2), round(y, 2)] for x, y in g.exterior.coords[:-1]]
    w = g.buffer(0.5, join_style=2)
    wide = [[round(x, 2), round(y, 2)] for x, y in max(getattr(w, "geoms", [w]), key=lambda q: q.area).exterior.coords[:-1]]
    top, floors = o.get("top") or (old["top"] if old and np.ndim(old["top"]) == 0 and not isinstance(old["top"], dict) else 11), o.get("levels", [2.6])
    if o.get("roof", True):
        parts.append({"type": "block", "name": f"{name} roof", "area": wide, "z": [top - 0.9, top], "material": o.get("roof_material", "trim"), "from": "photo"})
    if o.get("gable"):  # a small pitched roof over the porch, rising this many feet, facing the street
        x0, y0, x1, y1 = w.bounds
        m, s = (y0 + y1) / 2, 2 * o["gable"] / (y1 - y0)
        parts.append({"type": "mass", "name": f"{name} gable", "area": wide, "base": top - 0.1, "top": {"planes": [[0, s, top + o["gable"] - s * m], [0, -s, top + o["gable"] + s * m]]}, "material": o.get("material", "wood"), "roof": "roof", "thick": 0.4, "overhang": 0.3, "from": "photo"})
    if o.get("steps"):  # the side the steps leave from
        x0, y0, x1, y1 = g.bounds
        ax, sg = SIDE[o["steps"]]
        lo, hi = (y0, y1) if ax == 0 else (x0, x1)
        lo, hi = o.get("span", [lo + 0.8, hi - 0.8])
        parts.append({"type": "steps", "name": f"{name} steps", "wall": o["steps"], "at": dict(front=x0, back=x1, left=y1, right=y0)[o["steps"]], "z": floors[0], "span": [lo, hi], "count": max(2, round(floors[0] / 0.6)), "material": o.get("steps_material", "deck"), "from": "photo"})
    inner = g.buffer(-0.35, join_style=2)
    Q = [np.array(c) for c in inner.exterior.coords[:-1]]
    posts, runs = {}, []
    for a, b in zip(Q, Q[1:] + Q[:1]):
        L = np.hypot(*(b - a))
        if L < 2:
            continue
        m, u = (a + b) / 2, (b - a) / L
        if min(solid.distance(shapely.Point(m + s * 0.9 * np.array([-u[1], u[0]]))) for s in (1, -1)) < 0.3:
            continue  # this side is against the house
        k = max(1, round(L / 9))
        for i in range(k + 1):
            q = a + u * L * i / k
            if solid.distance(shapely.Point(q)) > 0.8:
                posts[tuple(q.round(1).tolist())] = 1
        side = ("back" if m[0] > g.centroid.x else "front") if abs(u[1]) > abs(u[0]) else ("left" if m[1] > g.centroid.y else "right")
        runs.append((side, a, b))
    for i, z in enumerate(floors):
        parts.append({"type": "block", "name": f"{name} floor {i + 1}", "area": ring, "z": ["ground" if i == 0 and not o.get("raised") else z - 0.8, z], "material": o.get("floor", "deck" if i == 0 else "trim"), "from": "photo"})
        for j, (side, a, b) in enumerate(runs):
            if o.get("rail", True) and not (i == 0 and side in o.get("open", [])) and z > 1.4:
                parts.append({"type": "rail", "name": f"{name} rail {i + 1}.{j + 1}", "line": [[*a, z], [*b, z]], "from": "photo"})
    if o.get("deck"):
        for j, (side, a, b) in enumerate(runs):
            parts.append({"type": "rail", "name": f"{name} deck rail {j + 1}", "line": [[*a, top], [*b, top]], "from": "photo"})
    if posts and o.get("roof", True):
        parts.append({"type": "column", "name": f"{name} post", "at": [list(q) for q in posts], "z": [floors[0], top - 0.8], "d": o.get("post", 0.6), "square": True, "material": "trim", "from": "photo"})
    return parts


def levels(parts, boxes, eave):
    """Sill and head heights by floor, copied from windows a photo shows, otherwise typical ones."""
    z = sorted((b[2], b[3]) for p in parts if p["type"] == "window" and not p.get("hidden") and (b := boxes.get(p["name"])) and 3 < b[3] - b[2] < 7.5)
    rows = []
    for lo, hi in z:
        if rows and lo - rows[-1][0][0] < 3:
            rows[-1].append((lo, hi))
        else:
            rows.append([(lo, hi)])
    rows = [tuple(np.median(r, 0)) for r in rows if len(r) > 1]
    if not rows:
        return [(5 + 9.5 * i, 9.6 + 9.5 * i) for i in range(12) if 9.6 + 9.5 * i < eave - 0.8]
    while rows[0][0] > 11:
        rows.insert(0, (rows[0][0] - 9.7, rows[0][1] - 9.7))
    while rows[-1][1] + 9.7 < eave - 0.8:
        rows.append((rows[-1][0] + 9.7, rows[-1][1] + 9.7))
    return rows


LOOK = ("style", "grid", "both", "trim", "sill", "lintel", "shutters")


def neighbor(parts, boxes, at, z):
    """The nearest measured window on the same floor, as (width, looks). Picture windows, tiny ones and other floors do not count."""
    best = None
    for p in parts:
        b = boxes.get(p["name"])
        if p["type"] != "window" or "px" not in p or b is None or np.ndim(p.get("panes", 1)) or p.get("panes", 1) != 1:
            continue
        w, m = b[1] - b[0], ((p["at"], (b[0] + b[1]) / 2) if SIDE[p["wall"]][0] == 0 else ((b[0] + b[1]) / 2, p["at"]))
        if not 1.8 < w < 4.2 or min(b[3], z[1]) - max(b[2], z[0]) < 0.6 * (z[1] - z[0]):
            continue
        d = np.hypot(m[0] - at[0], m[1] - at[1])
        if best is None or d < best[0]:
            best = d, round(w, 1), {k: p[k] for k in LOOK if k in p}
    return best and best[1:]


def guesses(spec, facts, parts, boxes):
    out, seen = [], {" ".join(o["on"].split()) for o in spec.get("openings", [])} | set(spec.get("blank", []))
    body = [p for p in spec["parts"] if p["type"] == "mass" and "base" not in p and p["name"] not in spec.get("porches", {})]
    near = shapely.union_all([Polygon(r).buffer(3) for r in facts["around"]["neighbors"]] or [Polygon()])
    for p in body:
        others = shapely.union_all([shape(q["area"]) for q in parts if q is not p and q["type"] == "mass"] or [Polygon()])
        for wall, (ax, sg) in SIDE.items():
            if f"{wall} {p['name']}" in seen:
                continue
            _, at, a, b = face(spec, f"{wall} {p['name']}")
            U = np.arange(a + 0.5, b, 0.5)
            pt = lambda u, d: (at + sg * d, u) if ax == 0 else (u, at + sg * d)
            poly = shape(p["area"])
            free = np.array([poly.distance(shapely.Point(pt(u, 0))) < 0.1 and not others.contains(shapely.Point(pt(u, 0.4))) and not near.contains(shapely.Point(pt(u, 1))) for u in U])
            for run in np.split(np.arange(len(U)), np.where(np.diff(free.astype(int)) != 0)[0] + 1):
                if not len(run) or not free[run[0]] or U[run[-1]] - U[run[0]] < 5:
                    continue
                lo, hi = U[run[0]], U[run[-1]]
                k = max(1, round((hi - lo) / 9))
                cs = [lo + (hi - lo) * (i + 0.5) / k for i in range(k)]
                eave = min(top_at(p, *pt(c, 0)) for c in cs)
                for j, (z0, z1) in enumerate(levels(parts, boxes, eave)):
                    if z1 < eave - 0.7:
                        width, looks = neighbor(parts, boxes, pt((lo + hi) / 2, 0), (z0, z1)) or (2.8, {})
                        out.append({"type": "fill", "name": f"{wall} {p['name']} {len(out)}", "wall": wall, "at": at, "centers": [round(c, 1) for c in cs], "width": width, "z": [round(float(z0), 1), round(float(z1), 1)], **looks})
    return out
