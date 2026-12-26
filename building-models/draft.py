#!/usr/bin/env python3
"""Step 3. Write a first spec.json from the laser and City layers. No AI.

  python draft.py building-models/work/9544      (never overwrites an existing spec.json; --force does)

Splits the footprint into wings (A, B, ...), fits a roof to each (flat, shed, gable, hip, mansard, gambrel), then adds
what sticks up above those roofs (dormers, chimneys) and the porches and steps the City has mapped.
Names every roof corner for the photo step: A.fl is wing A, front left as seen from the street; b is back, r is right.
"""

import json, sys
from pathlib import Path
import numpy as np, shapely
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, box

WALL = {"brick": "brick", "stone": "stone", "wood": "wood", "clapb": "wood", "shing": "wood", "vinyl": "wood", "alumn": "wood", "alumin": "wood", "stucco": "concrete", "concr": "concrete", "metal": "metal"}  # fmt: skip
COST = {"flat": 0, "shed": 0.06, "gable": 0.03, "hip": 0.06, "mansard": 0.08, "gambrel": 0.12}
EAVE = 0.8  # City footprints follow the roof edge more often than the wall


def largest(m):
    """Largest all-true rectangle in a grid: (area, row0, row1, col0, col1)."""
    H, best = np.zeros(m.shape[1], int), (0,)
    for i, row in enumerate(m):
        H, st = np.where(row, H + 1, 0), []
        for j in range(len(H) + 1):
            h, s = H[j] if j < len(H) else 0, j
            while st and st[-1][1] >= h:
                s, hh = st.pop()
                if hh * (j - s) > best[0]:
                    best = (hh * (j - s), i - hh + 1, i + 1, s, j)
            st.append((s, h))
    return best


def wings(g, most=6):
    x0, y0, x1, y1 = g.bounds
    st = max(0.5, (x1 - x0) / 150)
    xs, ys = np.arange(x0 + st / 2, x1, st), np.arange(y0 + st / 2, y1, st)
    X, Y = np.meshgrid(xs, ys)
    m = shapely.contains_xy(g, X.ravel(), Y.ravel()).reshape(X.shape)
    tot, out = m.sum(), []
    for _ in range(most):
        b = largest(m)
        if b[0] < max(0.05 * tot, 45 / st**2):
            break
        _, i0, i1, j0, j1 = b
        out.append([x0 + j0 * st, x0 + j1 * st, y0 + i0 * st, y0 + i1 * st])
        m[i0:i1, j0:j1] = False
    return out


def height(k, p, u, v, a, b):
    """Roof height at u (along the ridge), v (across), from the middle of a 2a x 2b rectangle."""
    if k == "flat":
        return np.full(len(u), p[0])
    if k == "shed":
        return p[0] + p[1] * v + p[2] * u
    if k == "gable":
        return p[0] - abs(p[1]) * abs(v - p[2])
    if k == "hip":
        return p[0] - abs(p[1]) * np.maximum(abs(v - p[2]), abs(u) - (a - min(b, a) * np.clip(p[3], 0.1, 1.5)))
    d = np.minimum(a - abs(u), b - abs(v)) if k == "mansard" else b - abs(v)
    lo = p[1] + abs(p[2]) * d
    return np.minimum(lo, p[0] + (abs(p[3]) * d if k == "gambrel" else 0))


def starts(k, z, b):
    t, m, l = np.percentile(z, [97, 50, 8])
    s = max((t - l) / b, 0.2)
    return {"flat": [[m]], "shed": [[m, 0, 0]], "gable": [[t, s, 0], [t, 2 * s, 0]], "hip": [[t, s, 0, 1.0], [t, s, 0, 0.5]], "mansard": [[t, l, 3.0], [t, l - 5, 2.0]], "gambrel": [[t - 3, l - 3, 2.0, 0.4], [t - 6, l, 1.5, 0.6], [t - 5, 2, 5.0, 0.4]]}[k]  # fmt: skip


def fit(q, r, kinds=COST, most=400):
    """Best roof for the points inside rectangle r: dict(score, kind, swap, p)."""
    i = (q[:, 0] > r[0] + 0.6) & (q[:, 0] < r[1] - 0.6) & (q[:, 1] > r[2] + 0.6) & (q[:, 1] < r[3] - 0.6)
    q = q[i]
    if len(q) < 14:
        return None
    if len(q) > most:
        q = q[np.random.default_rng(0).choice(len(q), most, False)]
    x, y, z = q[:, 0] - (r[0] + r[1]) / 2, q[:, 1] - (r[2] + r[3]) / 2, q[:, 2]
    hx, hy = (r[1] - r[0]) / 2, (r[3] - r[2]) / 2
    best = None
    for sw in (0, 1):
        u, v, a, b = (y, x, hy, hx) if sw else (x, y, hx, hy)
        for k in kinds:
            if sw and k in ("flat", "shed", "mansard"):
                continue
            for s in starts(k, z, b):
                f = least_squares(lambda p: height(k, p, u, v, a, b) - z, s, loss="soft_l1", f_scale=0.4, max_nfev=40)
                e = abs(height(k, f.x, u, v, a, b) - z)
                c = float(np.mean(np.minimum(e, 3))) + COST[k]
                if best is None or c < best["score"]:
                    best = dict(score=c, kind=k, swap=sw, p=f.x.tolist(), n=len(q))
    return best


def split(q, r, depth=2):
    """Fit one rectangle, or cut it in two where that explains the laser clearly better."""
    f = fit(q, r)
    if f is None or depth == 0 or f["score"] < 0.45:
        return [(r, f)]
    best = None
    for ax in (0, 2):
        L = r[ax + 1] - r[ax]
        for t in (0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8):
            c = r[ax] + t * L
            if min(t, 1 - t) * L < 6:
                continue
            a, b = list(r), list(r)
            a[ax + 1], b[ax] = c, c
            fa, fb = (fit(q, s, ("flat", "shed", "gable"), 120) for s in (a, b))
            if fa and fb:
                sc = t * fa["score"] + (1 - t) * fb["score"]
                if best is None or sc < best[0]:
                    best = (sc, a, b)
    if best is None or best[0] > f["score"] * 0.72:
        return [(r, f)]
    return split(q, best[1], depth - 1) + split(q, best[2], depth - 1)


def as_planes(r, f):
    """The fitted roof as planes z = a x + b y + c, lowest wins."""
    cx, cy, hx, hy = (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, (r[1] - r[0]) / 2, (r[3] - r[2]) / 2
    k, p, a, b = f["kind"], f["p"], *((hy, hx) if f["swap"] else (hx, hy))
    if k == "flat":
        P = [(0, 0, p[0])]
    elif k == "shed":
        P = [(p[2], p[1], p[0])]
    elif k in ("gable", "hip"):
        s = abs(p[1])
        P = [(0, s, p[0] - s * p[2]), (0, -s, p[0] + s * p[2])]
        if k == "hip":
            c = p[0] + s * (a - min(a, b) * np.clip(p[3], 0.1, 1.5))
            P += [(s, 0, c), (-s, 0, c)]
    else:
        s = abs(p[2])
        P = [(0, s, p[1] + s * b), (0, -s, p[1] + s * b)]
        if k == "mansard":
            P += [(s, 0, p[1] + s * a), (-s, 0, p[1] + s * a), (0, 0, p[0])]
        else:
            t = abs(p[3])
            P += [(0, t, p[0] + t * b), (0, -t, p[0] + t * b)]
    if f["swap"]:
        P = [(v, u, c) for u, v, c in P]
    return [[round(float(u), 3), round(float(v), 3), round(float(c - u * cx - v * cy), 2)] for u, v, c in P]


env = lambda P, x, y: np.min([a * x + b * y + c for a, b, c in P], axis=0)


def corners(name, r, P, out=EAVE):
    """Named points a person can find in a photo: roof corners, the ridge ends, and wall feet at ground level."""
    x0, x1, y0, y1 = r
    at = dict(fl=(x0, y1), fr=(x0, y0), bl=(x1, y1), br=(x1, y0))
    C = {f"{name}.{k}": [round(x, 1), round(y, 1), round(float(env(P, x, y)), 1)] for k, (x, y) in at.items()}
    G = np.array([(x, y, float(env(P, x, y))) for x in np.linspace(x0, x1, 41) for y in np.linspace(y0, y1, 41)])
    top = G[G[:, 2] > G[:, 2].max() - 0.25]
    if G[:, 2].max() - min(c[2] for c in C.values()) > 2:  # ridge: its street end and its far end, or left and right end
        ax = 0 if np.ptp(top[:, 0]) >= np.ptp(top[:, 1]) else 1
        for k, pick in (("r0", top[:, ax].min()), ("r1", top[:, ax].max())):
            m = top[abs(top[:, ax] - pick) < 0.1].mean(0)
            C[f"{name}.{k}"] = [round(float(v), 1) for v in m]
    return C


def ring(g):
    g = max(getattr(g, "geoms", [g]), key=lambda s: s.area).simplify(0.3)
    return np.round(g.exterior.coords[:-1], 1).tolist()


def tidy(g):
    """Drop slivers and square off jogs of about a foot: footprint noise, not steps in the wall."""
    big = lambda s: max(getattr(s, "geoms", [s]), key=lambda t: t.area)
    if g.is_empty or g.buffer(-0.9, join_style=2).is_empty:
        return g
    g = big(big(g.buffer(-0.9, join_style=2)).buffer(0.9, join_style=2).intersection(g))
    gaps = box(*g.bounds).difference(g)
    for s in getattr(gaps, "geoms", [gaps]):
        x0, y0, x1, y1 = s.bounds if not s.is_empty else (0, 0, 9, 9)
        if min(x1 - x0, y1 - y0) < 1.25:
            g = g.union(s.buffer(0.01, join_style=2))
    return big(g)


def extras(q, W):
    """Clusters standing above the fitted roofs: chimneys and dormers."""
    top = np.max([np.where((q[:, 0] > r[0]) & (q[:, 0] < r[1]) & (q[:, 1] > r[2]) & (q[:, 1] < r[3]), env(P, q[:, 0], q[:, 1]), -99) for r, P in W], axis=0)
    up = q[(q[:, 2] - top > 1.1) & (top > 0)]
    base = top[(q[:, 2] - top > 1.1) & (top > 0)]
    todo, out = set(range(len(up))), []
    if len(up) < 5:
        return out
    T = cKDTree(up[:, :2])
    while todo:
        s = todo.pop()
        got, edge = [s], [s]
        while edge:
            for i in T.query_ball_point(up[edge.pop(), :2], 2.3):
                if i in todo:
                    todo.remove(i)
                    got.append(i)
                    edge.append(i)
        c, over = up[got], up[got, 2] - base[got]
        if len(c) < 5:
            continue
        x0, x1 = np.percentile(c[:, 0], [3, 97]) + [-0.4, 0.4]
        y0, y1 = np.percentile(c[:, 1], [3, 97]) + [-0.4, 0.4]
        w, d = x1 - x0, y1 - y0
        if max(w, d) < 6.5 and w * d < 30 and np.percentile(over, 80) > 2:
            out.append(("chimney", [x0, x1, y0, y1], float(np.percentile(c[:, 2], 90)), float(base[got].min())))
        elif len(c) >= 14 and min(w, d) > 3 and len(c) / (w * d) > 0.35:
            r = [float(v) for v in (x0, x1, y0, y1)]
            f = fit(c, [r[0] - 0.6, r[1] + 0.6, r[2] - 0.6, r[3] + 0.6], ("flat", "shed", "gable"))
            if f and f["score"] < 0.8:
                out.append(("dormer", r, as_planes(r, f), float(base[got].min())))
    return out


def main(d, force=False):
    d = Path(d)
    out = d / "spec.json"
    if out.exists() and not force:
        return print("spec.json already exists, left alone")
    facts, P = json.load(open(d / "facts.json")), np.load(d / "points.npy")
    g = max((Polygon(r).buffer(0) for r in facts["footprint"]), key=lambda q: q.area)
    q = P[(P[:, 3] == 6) & (P[:, 4] == 1) & (P[:, 2] > 6) & shapely.contains_xy(g.buffer(-0.5), P[:, 0], P[:, 1])][:, :3]
    if len(q) < 60:
        sys.exit(f"Only {len(q)} roof returns: the building may be newer than the 2021 scan, or under trees")
    exterior = [(k, v.lower()) for r in facts["assessor"] for k, v in r["exterior"]]
    said = " ".join(v for k, v in exterior if k == "Exterior Wall Type")
    mat = next((m for w, m in WALL.items() if w in said), "wood")
    W, parts, named, letters = [], [], {}, iter("ABCDEFGHJKLMNPQRSTUVWXYZ")
    walls = g.buffer(-EAVE, join_style=2)
    whole = wings(g)
    for r0 in whole:
        for r, f in split(q, r0):
            if f is None:
                continue
            pl, n = as_planes(r, f), next(letters)
            W.append((r, pl))
            area = box(r[0] - 1.2, r[2] - 1.2, r[1] + 1.2, r[3] + 1.2)
            # reach into neighboring wings only: a bay or porch in front must not leave a bump in this wall
            area = area.intersection(shapely.union_all([box(o[0], o[2], o[1], o[3]) for o in whole]).buffer(0.1, join_style=2)).intersection(walls)
            area = tidy(area)
            if area.area < 20:
                continue
            flat = f["kind"] == "flat"
            parts.append(dict(type="mass", name=n, area=ring(area), top=pl[0][2] if flat else dict(planes=pl), material=mat, roof="roof", overhang=0.3 if flat else EAVE, note=f"{f['kind']} roof, mean miss {f['score']:.2f} ft", **{"from": "laser"}))  # fmt: skip
            named.update(corners(n, r, pl))
    if not parts:
        sys.exit("No roof could be fitted")
    for i, (kind, r, top, low) in enumerate(extras(q, W)):
        r = [round(float(v), 1) for v in r]
        if kind == "chimney":
            n = f"chimney {i + 1}"
            parts.append(dict(type="block", name=n, area=r, z=[round(low - 3, 1), round(top, 1)], material="brick", cap=dict(h=0.4, out=0.12), **{"from": "laser"}))
            named.update(corners(f"c{i + 1}", r, [[0, 0, round(top, 1)]]))
        else:
            n = f"dormer {i + 1}"
            parts.append(dict(type="mass", name=n, area=r, base=round(low - 1, 1), top=dict(planes=top), material=mat, roof="roof", overhang=0.3, **{"from": "laser"}))
            named.update(corners(f"d{i + 1}", r, top))
    # leftover bits of the footprint: bays, vestibules, small ells
    left = g.difference(shapely.union_all([box(r[0], r[2], r[1], r[3]).buffer(0.7, join_style=2) for r, _ in W]))
    for s in sorted(getattr(left, "geoms", [left]), key=lambda s: -s.area)[:6]:
        if s.area < 9 or s.buffer(-0.7).is_empty:
            continue
        area = s.buffer(1.8, join_style=2).intersection(g.buffer(-0.3, join_style=2))
        p = q[shapely.contains_xy(s, q[:, 0], q[:, 1])]
        x, y = s.centroid.x, s.centroid.y
        eave = min((max(r[0] - x, x - r[1], r[2] - y, y - r[3]), float(env(pl, np.clip(x, r[0], r[1]), np.clip(y, r[2], r[3])))) for r, pl in W)[1]
        z = min(float(np.median(p[:, 2])), eave - 0.2) if len(p) > 3 else eave - 0.5
        i = 1 + sum(p["name"].startswith("bay") for p in parts)
        parts.append(dict(type="mass", name=f"bay {i}", area=ring(area), top=round(z, 1), material=mat, roof="roof", overhang=0.3, **{"from": "laser" if len(p) > 3 else "guess"}))
    # porches and steps the City has mapped
    porches, k = [], 0
    for r in facts["around"]["porches"]:
        s = Polygon(r).buffer(0).difference(walls)
        for s in getattr(s, "geoms", [s]):
            if s.area < 18:
                continue
            k += 1
            x0, y0, x1, y1 = s.bounds
            p = P[(P[:, 4] == 1) & (P[:, 2] > 1.5) & shapely.contains_xy(s.buffer(-0.6), P[:, 0], P[:, 1])]
            z = float(np.median(p[:, 2])) if len(p) > 8 and np.subtract(*np.percentile(p[:, 2], [75, 25])) < 2.5 else None
            floor = 2.6 if z is None or z > 7 else round(z, 1)
            porches.append((s, floor))
            parts.append(dict(type="block", name=f"porch {k} floor", area=ring(s), z=["ground", floor], material="deck", **{"from": "guess" if z is None or z > 7 else "laser"}))
            if z and z > 7:
                parts.append(dict(type="block", name=f"porch {k} roof", area=ring(s.buffer(0.4, join_style=2)), z=[round(z - 0.8, 1), round(z, 1)], material="trim", **{"from": "laser"}))
                inner = box(x0, y0, x1, y1).buffer(-0.5, join_style=2).bounds
                posts = [[round(x, 1), round(y, 1)] for x in (inner[0], inner[2]) for y in (inner[1], inner[3]) if not walls.buffer(1.2).contains(shapely.Point(x, y)) and s.buffer(0.3).contains(shapely.Point(x, y))]
                if posts:
                    parts.append(dict(type="column", name=f"porch {k} post", at=posts, z=[floor, round(z - 0.7, 1)], d=0.55, square=True, material="trim", **{"from": "guess"}))
    for i, r in enumerate(facts["around"]["stairs"]):
        s = Polygon(r).buffer(0)
        solid = shapely.union_all([walls] + [p for p, _ in porches])
        if s.area < 6 or s.difference(solid).area < 0.5 * s.area:
            continue
        x0, y0, x1, y1 = s.bounds
        touch = [(solid.distance(shapely.Point(x, y)), w) for w, x, y in (("back", x0, (y0 + y1) / 2), ("front", x1, (y0 + y1) / 2), ("left", (x0 + x1) / 2, y0), ("right", (x0 + x1) / 2, y1))]
        dist, w = min(touch)
        floor = next((f for p, f in porches if p.distance(s) < 1), 2.6)
        run, ax = ((x1 - x0), (y0, y1)) if w in ("front", "back") else ((y1 - y0), (x0, x1))
        at = dict(back=x0, front=x1, left=y0, right=y1)[w]
        if dist < 2.5 and 1.5 < run < 16:
            n = int(np.clip(round(run / 0.95) + 1, 2, 9))
            parts.append(dict(type="steps", name=f"steps {i + 1}", wall=w, at=round(at, 1), z=floor, span=[round(v, 1) for v in ax], count=n, run=round(run / max(n - 1, 1), 2), back=dist + 0.5, **{"from": "guess"}))
    spec = dict(title=facts["address"], notes=[], unresolved=[], corners=named, photos={}, parts=parts)
    json.dump(spec, open(out, "w"), indent=1)
    top = np.max([np.where((q[:, 0] > r[0]) & (q[:, 0] < r[1]) & (q[:, 1] > r[2]) & (q[:, 1] < r[3]), env(p, q[:, 0], q[:, 1]), -99) for r, p in W], axis=0)
    e = abs(top - q[:, 2])[top > 0]
    print(f"{facts['address']}: wings " + ", ".join(f"{p['name']} {p['note'].split(' roof')[0]}" for p in parts if "note" in p) + f"; {sum(p['name'].startswith('dormer') for p in parts)} dormers, {sum(p['name'].startswith('chimney') for p in parts)} chimneys, {k} porches. Median miss {np.median(e):.2f} ft, {np.mean(e < 1):.0%} within 1 ft. Assessor wall: {said or 'unknown'}")  # fmt: skip


if __name__ == "__main__":
    main(sys.argv[1], "--force" in sys.argv)
