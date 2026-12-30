#!/usr/bin/env python3
"""Step 5. Build the model from spec.json + solved.json. No AI.

  python build.py building-models/work/9544        writes model.glb, parts.pkl

SPEC.md describes every part type. All sizes are feet in the building's own frame.
"""

import fnmatch, json, pickle, sys
from pathlib import Path
import numpy as np, trimesh
from manifold3d import CrossSection, JoinType, Manifold, Mesh, OpType
from scipy.interpolate import NearestNDInterpolator, LinearNDInterpolator
from scipy.ndimage import gaussian_filter
import made
from shorthand import expand

FROM = {"laser", "photo", "record", "reported", "guess"}
COLORS = dict(
    brick="#8a5546",
    stone="#c9b48d",
    concrete="#c8bda6",
    wood="#8b8c7f",
    trim="#c4bca3",
    slate="#6f7378",
    asphalt="#706f6e",
    metal="#5a5f63",
    panel="#5b2a27",
    glass="#46545f",
    frame="#33363d",
    door="#2a2c3a", shutter="#2f3436",
    deck="#969180",
    ground="#7e8a70",
    lattice="#bcb59e",
    roof="#706f6e",
    wall="#8b8c7f",
)
SIDE = dict(front=(0, -1), back=(0, 1), left=(1, 1), right=(1, -1))
FIXED_TINTS = ("glass", "ground", "brick", "wood", "wall", "roof", "slate")
FENCE_STYLES = dict(picket=("trim", 8, 0.5), iron=("metal", 6, 0.42), chain=("metal", 8, 0.6), board=("deck", 0, 0), wall=("concrete", 0, 0))


def tints(colors):
    """Parse "MATERIAL on NAME" tint entries as (key, material, pattern)."""
    out = [(k, *k.split(" on ", 1)) for k in colors if " on " in k]
    for key, mat, _ in out:
        if mat in FIXED_TINTS:
            raise SystemExit(
                f'colors: "{key}" is not supported for {mat}. For a wall use "paint", '
                'for a roof or trim block give the part its own "material".'
            )
    return out


def fitted_window(p, b):
    """Drop window casing if box b leaves too little room for glass, or stop if too small."""
    panes = p.get("panes", 1)
    share = np.array(panes if np.ndim(panes) else [1.0] * panes, float)
    share = share.min() / share.sum()
    posts = p.get("post", 0.35) * (np.size(panes) - 1 if np.ndim(panes) else panes - 1)
    room = lambda c: min((b[1] - b[0] - 2 * c - posts) * share, b[3] - b[2] - (0.66 if c else 0))  # noqa: E731
    least = 0.33  # two frame edges of 0.16 ft
    if p.get("trim", "casing") == "casing" and room(0.36) < least:
        print(f'{p["name"]}: {b[1] - b[0]:.1f} by {b[3] - b[2]:.1f} ft is too small for a casing, so it has none')
        p = {**p, "trim": "none"}
    if p.get("trim", "casing") != "casing" and room(0) < least:
        raise SystemExit(
            f'{p["name"]}: {b[1] - b[0]:.1f} by {b[3] - b[2]:.1f} ft is too small for a window. '
            "Correct its box, or draw it as a thin block."
        )
    return p


def fitted_door(p, b):
    """Keep glass_from low enough to leave valid glass geometry, or stop if the door is too small."""
    wide, high = b[1] - b[0], b[3] - b[2]
    if wide <= 1.05 or high <= 1.2:
        raise SystemExit(
            f'{p["name"]}: {wide:.1f} by {high:.1f} ft is too small for a door. '
            "Correct its box, or draw it as a thin block."
        )
    most = 1 - 0.6 / high
    if p.get("glass_from", 0.55) > most:
        print(f'{p["name"]}: "glass_from" {p["glass_from"]} leaves no glass, so it is {most:.2f}. For a solid door, paint a thin block')
        p = {**p, "glass_from": most}
    return p


def box(x0, x1, y0, y1, z0, z1):
    return Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0])


def total(items):
    items = [i for i in items if i is not None]
    return Manifold.batch_boolean(items, OpType.Add) if items else None


def hull(p):
    return Manifold.hull_points(np.array(p, float))


def outline(area):
    p = np.array(area, float)
    a = np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    return CrossSection([p if a > 0 else p[::-1]])


def slab(area, z0, z1):
    return (
        box(*area, z0, z1) if np.ndim(area[0]) == 0 else Manifold.extrude(outline(area), z1 - z0).translate([0, 0, z0])
    )


def grow(area, o):
    """Overhang: one number, or [front, back, left, right]."""
    o = [o] * 4 if np.ndim(o) == 0 else o
    if np.ndim(area[0]) == 0:
        return [area[0] - o[0], area[1] + o[1], area[2] - o[3], area[3] + o[2]]
    return outline(area).offset(o[0], JoinType.Miter).to_polygons()[0].tolist()


def planes(top):
    """A top is a height, or {"gable": "x"|"y", "at", "z", "slope" or [low side, high side], "cap"}, {"hip": [area], "slope", "eave"}, {"planes": [[a, b, c], ...]}."""
    if np.ndim(top) == 0 and not isinstance(top, dict):
        return [[0, 0, top]]
    if "planes" in top:
        P = [list(p) for p in top["planes"]]
    elif "gable" in top:
        s = top["slope"]
        lo, hi = s if np.ndim(s) else (s, s)
        c, z = top["at"], top["z"]
        P = (
            [[0, lo, z - lo * c], [0, -hi, z + hi * c]]
            if top["gable"] == "x"
            else [[lo, 0, z - lo * c], [-hi, 0, z + hi * c]]
        )
    elif "hip" in top:
        x0, x1, y0, y1 = top["hip"]
        s, e = top["slope"], top["eave"]
        P = [[s, 0, e - s * x0], [-s, 0, e + s * x1], [0, s, e - s * y0], [0, -s, e + s * y1]]
    if "cap" in top:
        P.append([0, 0, top["cap"]])
    return P


def under(m, P, drop=0):
    for a, b, c in P:
        n = np.array([a, b, -1.0])
        k = np.linalg.norm(n)
        m = m.trim_by_plane((n / k).tolist(), float(-(c - drop) / k))
    return m


def extent(p):
    """Ground covered by a part, as [x0, x1, y0, y1] boxes, so the modeled ground reaches past it."""
    if "area" in p:
        a = p["area"]
        return (
            [a]
            if np.ndim(a[0]) == 0
            else [[min(q[0] for q in a), max(q[0] for q in a), min(q[1] for q in a), max(q[1] for q in a)]]
        )
    if p["type"] == "steps":
        ax, sg = SIDE[p["wall"]]
        r = p.get("run", 0.95) * (p["count"] - 1)
        w = p.get("wrap", [0, 0])
        u = [p["span"][0] - w[0] * r, p["span"][1] + w[1] * r]
        e = sorted((p["at"], p["at"] + sg * r))
        return [[*e, *u] if ax == 0 else [*u, *e]]
    if p["type"] == "fence" and p.get("line"):
        x, y = np.array(p["line"], float).T
        return [[x.min(), x.max(), y.min(), y.max()]]
    return [[x, x, y, y] for x, y in p.get("at", [])] if p["type"] == "column" else []


class Building:
    def __init__(s, d):
        s.d = Path(d)
        s.spec = json.load(open(s.d / "spec.json"))
        s.facts = json.load(open(s.d / "facts.json"))
        f = s.d / "solved.json"
        s.boxes = json.load(open(f))["boxes"] if f.exists() else {}
        parts = expand(s.spec, s.facts, s.boxes)
        lost = [o for o in s.boxes if o not in {p["name"] for p in parts} and "outline" not in o]
        parts = [p for p in parts if not p.get("hidden")]
        if lost:
            print("off the wall, left out:", ", ".join(lost))
        s.spec["parts"] = [p for p in parts if "px" not in p or p["name"] in s.boxes]  # no camera, no measured windows
        s.out, s.walls, s.holes = [], {}, []
        s.color = {**COLORS, **s.spec.get("colors", {})}
        known = {p["name"] for p in s.spec["parts"]}
        for q in s.spec.get("paint", []):
            assert q["on"] in known, f"paint: no part named {q['on']}"
            assert q["z"][0] < q["z"][1], f"paint on {q['on']}: z must be [bottom, top]"
            assert q.get("wall", "front") in SIDE, f"paint on {q['on']}: wall must be one of {list(SIDE)}"
        s.terrain()

    def terrain(s):
        P = np.load(s.d / "points.npy")
        G = P[P[:, 3] == 2][:, :3]
        pts = np.vstack([np.array(r) for r in s.facts["footprint"]])
        ext = [e for p in s.spec["parts"] for e in extent(p)]
        x0, y0 = pts.min(0)
        x1, y1 = pts.max(0)
        m = s.spec.get("margin", 7)
        x0, x1 = min([x0] + [e[0] for e in ext]) - m, max([x1] + [e[1] for e in ext]) + m
        y0, y1 = min([y0] + [e[2] for e in ext]) - m, max([y1] + [e[3] for e in ext]) + m
        s.gx, s.gy = np.linspace(x0, x1, int((x1 - x0) / 1.5) + 1), np.linspace(y0, y1, int((y1 - y0) / 1.5) + 1)
        X, Y = np.meshgrid(s.gx, s.gy, indexing="ij")
        Z = LinearNDInterpolator(G[:, :2], G[:, 2])(X, Y)
        Z = np.where(np.isnan(Z), NearestNDInterpolator(G[:, :2], G[:, 2])(X, Y), Z)
        s.gz = gaussian_filter(Z, 1.0)
        s.floor = float(s.gz.min()) - 2
        n, k = X.size, s.gz.shape
        V = np.r_[np.c_[X.ravel(), Y.ravel(), s.gz.ravel()], np.c_[X.ravel(), Y.ravel(), np.full(n, s.floor)]]
        I = np.arange(n).reshape(k)
        a, b, c, d = (q.ravel() for q in (I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]))
        r = np.r_[I[:, 0], I[-1, 1:], I[-2::-1, -1], I[0, -2:0:-1]]
        q = np.roll(r, -1)
        F = np.vstack(
            [
                np.c_[a, b, c],
                np.c_[a, c, d],
                np.c_[a, c, b] + n,
                np.c_[a, d, c] + n,
                np.c_[r, r + n, q + n],
                np.c_[r, q + n, q],
            ]
        )
        s.add(
            "ground",
            "ground",
            "laser",
            Manifold(Mesh(vert_properties=V.astype(np.float32), tri_verts=F.astype(np.uint32))),
        )

    def ground(s, x, y):
        return float(s.gz[abs(s.gx - x).argmin(), abs(s.gy - y).argmin()])

    def add(s, name, mat, src, m):
        if m is not None and not m.is_empty():
            s.out.append([name, mat, src, m])

    # part types -----------------------------------------------------------------
    def mass(s, p):
        P = planes(p["top"])
        hi = max(80, 2 * max(c for *_, c in P))
        base = p.get("base")
        a = p["area"]
        roof = p.get("roof")
        t = p.get("thick", 0.5) if roof else 0
        m = under(slab(a, s.floor + 0.5 if base is None else base, hi), P, t - 0.02 if t else 0)
        src = p["from"]
        if "plinth" in p:  # a different material near the ground
            q = p["plinth"]
            s.add(
                p["name"] + " plinth",
                q["material"],
                src,
                m.trim_by_plane([0, 0, -1], -q["to"])
                + (under(slab(grow(a, q.get("out", 0.15)), s.floor + 0.5, q["to"]), P, t)),
            )
            m = m.trim_by_plane([0, 0, 1], q["to"])
        s.walls[p["name"]] = [p.get("material", "wall"), src, m]
        if roof:
            body = slab(grow(a, p.get("overhang", 0)), -20, hi)
            s.add(p["name"] + " roof", roof, src, under(body, P) - under(body, P, t))
        if p.get("lip"):
            L = slab(a, p["top"] - 0.3, p["top"] + p["lip"]) - slab(grow(a, -0.6), p["top"] - 1, p["top"] + 9)
            s.add(p["name"] + " lip", p.get("lip_material", p.get("material", "wall")), src, L)

    def block(s, p):  # plain solid: chimneys, caps, sills, decks, beams. "top" may be sloped
        z0, z1 = p["z"]
        m = slab(p["area"], s.floor + 0.5 if z0 == "ground" else z0, z1 - p["cap"]["h"] if "cap" in p else z1)
        s.add(p["name"], p["material"], p["from"], under(m, planes(p["top"])) if "top" in p else m)
        if "cap" in p:
            c = p["cap"]
            s.add(
                p["name"] + " cap",
                c.get("material", p["material"]),
                p["from"],
                slab(grow(p["area"], c.get("out", 0.3)), z1 - c["h"], z1),
            )

    def coping(s, p):  # stone strip following a gable end
        P = planes(p["top"])
        m = slab(p["area"], -20, 90)
        s.add(p["name"], p["material"], p["from"], under(m, P) - under(m, P, p.get("thick", 0.6)))

    def on(s, wall, at, u0, u1, d0, d1, z0, z1):  # box on a wall: u along it, d outward from it
        ax, sg = SIDE[wall]
        a, b = sorted((at + sg * d0, at + sg * d1))
        return box(a, b, u0, u1, z0, z1) if ax == 0 else box(u0, u1, a, b, z0, z1)

    def window(s, p, box_=None, tag=""):
        p = fitted_window(p, box_ or p.get("box") or s.boxes[p["name"]])
        u0, u1, z0, z1 = box_ or p.get("box") or s.boxes[p["name"]]
        W, A, n, src = p["wall"], p["at"], p["name"] + tag, p["from"]

        def place(m):
            return m.rotate([0, 0, p["turn"][2]]).translate([*p["turn"][:2], 0]) if "turn" in p else m

        def on(*a):
            return place(s.on(W, A, *a))

        if p.get("style") in ("round", "arched"):
            # The marked box circumscribes the outside of the casing. Cut the
            # actual curved aperture, including on a turned gable wall.
            axis, sign = SIDE[W]
            u, z = (u0 + u1) / 2, (z0 + z1) / 2
            ru, rz = (u1 - u0) / 2, (z1 - z0) / 2
            arch = p["style"] == "arched"
            if arch:
                rz, z = ru, z1 - ru  # semicircle springs from the tops of the jambs
            if min(ru, rz) <= .52 or (arch and z - z0 <= 1.04):
                raise ValueError(f"{n} is too small for {p['style']} trim and frame")

            def opening(inset, near, far):
                t = np.linspace(0, np.pi, 21) if arch else np.linspace(0, 2 * np.pi, 40, endpoint=False)
                rim = np.c_[u + (ru - inset) * np.cos(t), z + (rz - inset) * np.sin(t)]
                if arch:
                    rim = np.vstack([rim, [u0 + inset, z0 + inset], [u1 - inset, z0 + inset]])
                return place(hull([np.insert(q, axis, A + sign * d) for d in (near, far) for q in rim]))

            hole = opening(.36, -.35, .6)
            s.holes.append((W, hole))
            s.add(n + " casing", "trim", src, opening(0, -.02, .14) - hole)
            frame = opening(.36, -.33, -.1) - opening(.52, -.38, 0)
            if arch:
                for rail in (z, (z0 + .36 + z) / 2):
                    frame += on(u0 + .43, u1 - .43, -.32, -.1, rail - .08, rail + .08)
            s.add(n + " frame", "frame", src, frame)
            s.add(n + " glass", "glass", src, opening(.36, -.37, -.24))
            return

        panes = p.get("panes", 1)
        w = np.array(panes if np.ndim(panes) else [1.0] * panes, float)
        trim = p.get("trim", "casing")
        post = p.get("post", 0.35)
        c = 0.36 if trim == "casing" else 0
        a, b, lo, hi = u0 + c, u1 - c, z0 + (0.3 if c else 0), z1 - c
        w = w / w.sum() * (b - a - post * (len(w) - 1))
        hole = on(a, b, -0.35, 0.6, lo, hi)
        s.holes.append((W, hole))
        if c:
            s.add(
                n + " casing",
                "trim",
                src,
                on(u0, u1, -0.02, 0.14, z0, z1) + on(u0 - 0.08, u1 + 0.08, -0.02, 0.26, z0, z0 + 0.18) - hole,
            )
        if p.get("shutters"):
            v = (u1 - u0) * 0.42
            s.add(n + " shutters", "shutter", src, on(u0 - v, u0 - 0.05, -0.02, 0.16, z0, z1) + on(u1 + 0.05, u1 + v, -0.02, 0.16, z0, z1))
        if trim in ("sill", "stone"):
            s.add(n + " sill", p.get("sill", "stone"), src, on(u0 - 0.35, u1 + 0.35, -0.05, 0.22, z0 - 0.45, z0))
        if trim == "stone":
            s.add(n + " lintel", "stone", src, on(u0 - 0.35, u1 + 0.35, -0.05, 0.06, z1, z1 + p.get("lintel", 1.2)))
        if trim == "keystone":
            s.add(
                n + " keystone",
                "stone",
                src,
                total(
                    [
                        on((a + b) / 2 + o - 0.22, (a + b) / 2 + o + 0.22, -0.05, 0.1, z1, z1 + 1.1)
                        for o in p.get("stones", [0])
                    ]
                )
                + on(u0 - 0.25, u1 + 0.25, -0.05, 0.2, z0 - 0.4, z0),
            )
        F, P_, G, u = [], [], on(a, b, -0.37, -0.24, lo, hi), a
        g = p.get("grid", [0, 0])
        r = 0.16
        mid = (lo + hi) / 2
        hung = p.get("style", "hung") == "hung"
        for i, k in enumerate(w):
            f = on(u, u + k, -0.33, -0.1, lo, hi) - on(u + r, u + k - r, -1, 1, lo + r, hi - r)
            if hung:
                f += on(u, u + k, -0.33, -0.1, mid - r / 2, mid + r / 2)
            nx, nz = g[i] if np.ndim(g) == 2 else g  # one pattern, or one for each joined sash
            za = mid if hung and not p.get("both") else lo
            f = total(
                [f]
                + [on(u + k * j / nx - 0.035, u + k * j / nx + 0.035, -0.28, -0.14, za, hi) for j in range(1, nx)]
                + [
                    on(u, u + k, -0.28, -0.14, za + (hi - za) * j / nz - 0.035, za + (hi - za) * j / nz + 0.035)
                    for j in range(1, nz)
                ]
            )
            F.append(f)
            u += k
            if i < len(w) - 1:
                P_.append(on(u, u + post, -0.33, -0.06 if trim != "casing" else 0.14, lo, hi))
                u += post
        s.add(n + " frame", "frame", src, total(F))
        if P_:  # between joined windows: more trim on a wooden house, more sash in a masonry opening
            s.add(n + " post", "trim" if trim == "casing" else "frame", src, total(P_))
        s.add(n + " glass", "glass", src, G)

    def windows(s, p):  # the same window repeated along a wall
        for i, c in enumerate(p["centers"]):
            s.window(p, [c - p["width"] / 2, c + p["width"] / 2, *p["z"]], f" {i + 1}")

    def door(s, p):
        u0, u1, z0, z1 = p.get("box") or s.boxes[p["name"]]
        p = fitted_door(p, (u0, u1, z0, z1))

        def on(*a):
            m = s.on(p["wall"], p["at"], *a)
            return m.rotate([0, 0, p["turn"][2]]).translate([*p["turn"][:2], 0]) if "turn" in p else m
        hole = on(u0, u1, -0.4, 0.6, z0, z1)
        s.holes.append((p["wall"], hole))
        src = p["from"]
        if p.get("trim", "casing") == "casing":
            s.add(p["name"] + " casing", "trim", src, on(u0 - 0.4, u1 + 0.4, -0.02, 0.14, z0, z1 + 0.4) - hole)
        if p.get("hood"):
            s.add(p["name"] + " hood", "roof", src, on(u0 - 1, u1 + 1, -0.1, 2.3, z1 + 0.5, z1 + 1.0))
        gl = on(u0 + 0.5, u1 - 0.5, -0.3, 0.5, z0 + (z1 - z0) * p.get("glass_from", 0.55), z1 - 0.5)
        s.add(p["name"], "door", src, on(u0, u1, -0.42, -0.2, z0, z1) - gl)
        s.add(p["name"] + " glass", "glass", src, on(u0 + 0.4, u1 - 0.4, -0.42, -0.24, z0 + 0.5, z1 - 0.4))

    def dormer(s, p):
        """Front face on a side; peak: triangle, arc, shed or flat."""
        W, A, c, w, z0, ze, zr, src = (
            p["wall"],
            p["at"],
            p["center"],
            p["width"],
            p["z0"],
            p["eave"],
            p["peak"],
            p["from"],
        )
        ax, sg = SIDE[W]
        L = p["depth"]
        o = p.get("overhang", 0.4)
        kind = p.get("head", "triangle")
        h = zr - ze

        def prof(hw, e, k):
            return [(-hw, e), (hw, e)] + (
                [(0, e + k)]
                if kind == "triangle"
                else [(hw * np.cos(t), e + k * np.sin(t)) for t in np.linspace(0.1, np.pi - 0.1, 9)]
                if kind == "arc"
                else []
            )

        def ext(q, d0, d1):
            return hull(
                [((A + sg * d, c + u, z) if ax == 0 else (c + u, A + sg * d, z)) for u, z in q for d in (d0, d1)]
            )

        s.walls[p["name"]] = [
            p.get("material", "trim"),
            src,
            s.on(W, A, c - w / 2, c + w / 2, -L, 0, z0, ze + 0.05)
            + (
                ext(prof(w / 2, ze, h * 0.8), -L, 0)
                if kind in ("triangle", "arc")
                else s.on(W, A, c - w / 2, c + w / 2, -L, 0, z0, ze + 0.02)
            ),
        ]
        if "cheeks" in p:
            s.add(
                p["name"] + " cheeks",
                p["cheeks"],
                src,
                s.on(W, A, c - w / 2 - 0.08, c - w / 2 + 0.02, -L, -0.35, z0, ze)
                + s.on(W, A, c + w / 2 - 0.02, c + w / 2 + 0.08, -L, -0.35, z0, ze),
            )
        if kind in ("triangle", "arc"):
            s.add(
                p["name"] + " roof",
                p.get("roof", "roof"),
                src,
                ext(prof(w / 2 + o, ze + 0.25, h - 0.2), -L, o * 0.6)
                - ext(prof(w / 2 + o - 0.5, ze - 0.1, h - 0.25), -0.02, 3),
            )
            s.add(
                p["name"] + " cornice",
                "trim",
                src,
                s.on(W, A, c - w / 2 - o, c + w / 2 + o, -L * 0.8, o * 0.6, ze - 0.1, ze + 0.27),
            )
        else:
            s.add(
                p["name"] + " roof", p.get("roof", "roof"), src, s.on(W, A, c - w / 2 - o, c + w / 2 + o, -L, o, ze, zr)
            )

    def brackets(s, p):
        """A row of small blocks under a cornice: from u0 to u1 along a wall, one every `every` feet."""
        u0, u1 = p["span"]
        n = max(1, round((u1 - u0) / p["every"]))
        w = p.get("width", 0.5)
        s.add(
            p["name"],
            p.get("material", "trim"),
            p["from"],
            total(
                [
                    s.on(p["wall"], p["at"], u - w / 2, u + w / 2, -0.1, p["out"], *p["z"])
                    for u in np.linspace(u0, u1, n + 1)
                ]
            ),
        )

    def column(s, p):
        z0, z1 = p["z"]
        r = p["d"] / 2
        for i, (x, y) in enumerate(p["at"]):
            if p.get("square"):
                m = box(x - r, x + r, y - r, y + r, z0, z1)
            else:
                m = Manifold.cylinder(z1 - z0, r, r * 0.84, 24).translate([x, y, z0])
            if p.get("order"):
                m += box(x - r * 1.35, x + r * 1.35, y - r * 1.35, y + r * 1.35, z0, z0 + 0.4) + box(
                    x - r * 1.2, x + r * 1.2, y - r * 1.2, y + r * 1.2, z1 - 0.35, z1
                )
            s.add(f"{p['name']} {i + 1}", p.get("material", "trim"), p["from"], m)

    def steps(s, p):
        """Steps leading outward from the edge `at` of a floor at `z`, down to measured ground (or `to`). `count` includes the floor."""
        ax, sg = SIDE[p["wall"]]
        (u0, u1), n, run = p["span"], p["count"], p.get("run", 0.95)
        mid = (u0 + u1) / 2
        if p["from"] == "guess" and "to" not in p:  # a guessed count must give steps a person could climb
            e = p["at"] + sg * run * (n - 1)
            rise = p["z"] - (s.ground(e, mid) if ax == 0 else s.ground(mid, e))
            if rise < 0.5:
                return
            n = max(2, round(rise / 0.6))
        e = p["at"] + sg * run * (n - 1)
        to = p.get("to", s.ground(e, mid) if ax == 0 else s.ground(mid, e))
        r = (p["z"] - to) / n
        print(f"  {p['name']}: {n} risers of {r * 12:.1f} in")
        wrap = p.get("wrap", [0, 0])
        s.add(
            p["name"],
            p.get("material", "deck"),
            p["from"],
            total(
                [
                    s.on(
                        p["wall"],
                        p["at"],
                        u0 - wrap[0] * run * k,
                        u1 + wrap[1] * run * k,
                        -(p.get("back", 0.2)),
                        run * k,
                        s.floor + 0.5,
                        p["z"] - r * k,
                    )
                    for k in range(1, n)
                ]
            ),
        )

    def rail(s, p):
        A, B = np.array(p["line"], float)
        L = np.hypot(*(B - A)[:2])
        u = (B - A)[:2] / L
        nn = np.array([-u[1], u[0]])
        h = p.get("h", 2.9)

        def bar(a, b, z0, z1, w):
            return hull(
                [
                    np.r_[(A + (B - A) * t)[:2] + nn * k * w / 2, (A + (B - A) * t)[2] + z]
                    for t in (a, b)
                    for k in (-1, 1)
                    for z in (z0, z1)
                ]
            )

        m = [bar(0, 1, h - 0.2, h, 0.28), bar(0, 1, 0.3, 0.48, 0.16)]
        n = max(2, int(L / 0.42))
        m += [bar(i / n - 0.05 / L, i / n + 0.05 / L, 0.35, h - 0.1, 0.1) for i in range(1, n)]
        s.add(p["name"], p.get("material", "trim"), p["from"], total(m))

    def lattice(s, p):
        (x0, y0), (x1, y1) = p["line"]
        z0, z1 = p["z"]
        P, Q = np.array([x0, y0], float), np.array([x1, y1], float)
        L = np.hypot(*(Q - P))
        u = (Q - P) / L
        nn = np.array([-u[1], u[0]])
        H = z1 - z0
        f = lambda pts, a, b: hull([np.r_[P + u * d + nn * t, z] for d, z in pts for t in (a, b)])
        full = [(0, z0), (L, z0), (L, z1), (0, z1)]
        edge = f([(0, z1 - 0.2), (L, z1 - 0.2), (L, z1), (0, z1)], -0.09, 0.09)
        slats = [
            f([(d + a, z0), (d + a + 0.2, z0), (d + b + 0.2, z1), (d + b, z1)], *t)
            for d in np.arange(-H, L, 0.5)
            for a, b, t in ((0, H, (-0.07, 0)), (H, 0, (0, 0.07)))
        ]
        m = total([edge] + slats) ^ f(full, -0.2, 0.2)
        s.add(p["name"], "lattice", p["from"], m)

    def pergola(s, p):
        x0, x1, y0, y1 = p["area"]
        z = p["z"]
        g = [
            box(x - 0.25, x + 0.25, y - 0.25, y + 0.25, s.floor + 0.5, z)
            for x in np.linspace(x0 + 0.3, x1 - 0.3, p.get("posts", [2, 3])[0])
            for y in np.linspace(y0 + 0.3, y1 - 0.3, p.get("posts", [2, 3])[1])
        ]
        s.add(
            p["name"],
            p.get("material", "metal"),
            p["from"],
            total(
                g
                + [box(x0, x1, y - 0.15, y + 0.15, z - 0.7, z) for y in np.linspace(y0 + 0.3, y1 - 0.3, 3)]
                + [box(x - 0.08, x + 0.08, y0, y1, z - 0.1, z + 0.35) for x in np.arange(x0 + 0.3, x1, 1.5)]
            ),
        )

    def fence(s, p):
        """Fence or yard wall following a polyline on the ground or between level/sloped z bounds."""
        style, line = p.get("style"), np.array(p.get("line", []), float)
        if style not in FENCE_STYLES:
            raise SystemExit(f'{p["name"]}: "style" must be one of {", ".join(FENCE_STYLES)}')
        if line.ndim != 2 or line.shape[1] != 2 or len(line) < 2 or (np.hypot(*np.diff(line, axis=0).T) < 0.5).any():
            raise SystemExit(f'{p["name"]}: "line" must be two or more [x, y] points, at least 0.5 ft apart')
        if ("h" in p) == ("z" in p):
            raise SystemExit(f'{p["name"]}: give "h", feet above the ground, or "z", [from, to]')
        mat, apart, gap = FENCE_STYLES[style]
        mat, apart, gap = p.get("material", mat), p.get("post", apart), p.get("gap", gap)
        cap = p.get("cap")
        if cap and style != "wall":
            raise SystemExit(f'{p["name"]}: only a wall has a "cap"')
        for v in p.get("z", []):
            if isinstance(v, list) and len(v) != len(line):
                raise SystemExit(f'{p["name"]}: a list in "z" needs one height for each of the {len(line)} points')
        wide = p.get("wide", 0.29)
        if style == "picket" and gap < wide + 0.08:
            raise SystemExit(f'{p["name"]}: "gap" {gap} is center-to-center, so pickets {wide} ft wide would touch')
        on_top = "z" in p and p["z"][0] != "ground"
        out, caps = [], []
        for n, (A, B) in enumerate(zip(line[:-1], line[1:])):
            L = np.hypot(*(B - A))
            u = (B - A) / L
            side = np.array([-u[1], u[0]])
            bays = max(1, round(L / (apart or 6)))
            at = np.linspace(0, L, bays + 1)
            earth = np.array([s.ground(*(A + u * d)) for d in at])
            given = lambda v, d, n=n, L=L: v[n] + (v[n + 1] - v[n]) * d / L if isinstance(v, list) else v  # noqa: E731
            low = lambda d, at=at, earth=earth, given=given: given(p["z"][0], d) if on_top else float(np.interp(d, at, earth))  # noqa: E731
            high = lambda d, low=low, given=given: given(p["z"][1], d) if "z" in p else low(d) + p["h"]  # noqa: E731

            def solid(pts, t0, t1, A=A, u=u, side=side):
                return hull([np.r_[A + u * d + side * t, z] for d, z in pts for t in (t0, t1)])

            def bar(d0, d1, z, tall, t0, t1, solid=solid):
                return solid([(d0, z(d0)), (d1, z(d1)), (d1, z(d1) + tall), (d0, z(d0) + tall)], t0, t1)

            def stick(d, w, t, z0, z1, point=0, solid=solid):
                e = [(d - w / 2, z0), (d + w / 2, z0), (d + w / 2, z1 - point), (d - w / 2, z1 - point)]
                return solid([*e, (d, z1)] if point else e, -t, t)

            foot = (lambda d, low=low: low(d) - 0.05) if on_top else (lambda d, low=low: max(low(d) - 1.2, s.floor + 0.5))  # noqa: E731
            spans = list(zip(at[:-1], at[1:]))
            if style in ("wall", "board"):
                t = p.get("thick", 0.8 if style == "wall" else 0.12) / 2
                ends = [(a - (t if n and not i else 0), b + (t if n < len(line) - 2 and i == bays - 1 else 0)) for i, (a, b) in enumerate(spans)]
                rise = cap["h"] if cap else 0
                for a, b in ends:
                    out.append(solid([(a, foot(a)), (b, foot(b)), (b, high(b) - rise), (a, high(a) - rise)], -t, t))
                    if cap:
                        e = cap.get("out", 0.1)
                        caps.append(bar(a, b, lambda d, high=high, rise=rise: high(d) - rise - 0.02, rise + 0.02, -t - e, t + e))
                if style == "wall":
                    continue
            thin = dict(picket=(0.17, 0.17), iron=(0.07, 0.07), chain=(0.08, 0.08), board=(0.17, 0.17))[style]
            if apart or style == "board":
                top = 0.25 if style in ("picket", "board") else 0.12
                out += [stick(d, 2 * thin[0], thin[1], foot(d), high(d) + top) for d in at[1 if n else 0 :]]
            if style == "board":
                continue
            for a, b in spans:
                tall = min(high(a) - low(a), high(b) - low(b))
                if style == "picket":
                    out += [bar(a, b, lambda d, k=k, low=low, tall=tall: low(d) + tall * k, 0.28, -0.13, 0.0) for k in (0.2, 0.72)]
                    m = max(1, round((b - a) / gap))
                    out += [
                        stick(
                            a + (b - a) * (i + 0.5) / m,
                            wide,
                            0.045,
                            low(a + (b - a) * (i + 0.5) / m) + 0.2,
                            high(a + (b - a) * (i + 0.5) / m),
                            0.18,
                        )
                        for i in range(m)
                    ]
                elif style == "iron":
                    out += [
                        bar(a, b, z, 0.09, -0.055, 0.055)
                        for z in (lambda d, high=high: high(d) - 0.35, lambda d, low=low: low(d) + 0.25)
                    ]
                    m = max(1, round((b - a) / gap))
                    out += [
                        stick(
                            a + (b - a) * i / m,
                            0.06,
                            0.03,
                            low(a + (b - a) * i / m) + 0.1,
                            high(a + (b - a) * i / m),
                        )
                        for i in range(1, m)
                    ]
                else:  # chain link
                    out.append(bar(a, b, lambda d, high=high: high(d) - 0.12, 0.12, -0.06, 0.06))
                    out.append(bar(a, b, lambda d, low=low: low(d) + 0.12, 0.06, -0.06, 0.06))
                    full, w = tall - 0.2, 0.05
                    for k, (t0, t1) in ((1, (-0.05, -0.01)), (-1, (0.01, 0.05))):
                        for c in np.arange(a - full if k > 0 else a, b if k > 0 else b + full, gap):
                            d0, d1 = sorted((np.clip(c, a, b), np.clip(c + k * full, a, b)))
                            if d1 - d0 > 0.15:
                                z = lambda d, low=low, c=c, k=k: low(d) + 0.15 + (d - c) * k  # noqa: E731
                                out.append(solid([(d0, z(d0)), (d1, z(d1)), (d1, z(d1) + w), (d0, z(d0) + w)], t0, t1))
        s.add(p["name"], mat, p["from"], total(out))
        if caps:
            s.add(p["name"] + " cap", cap.get("material", mat), p["from"], total(caps))

    def fill(s, p):
        """Guess plain windows on a wall no photo shows, in the size and spacing given. Always labelled a guess."""
        s.windows({**p, "from": "guess"})

    # -----------------------------------------------------------------------------
    def make(s):
        keys = tints(s.spec.get("colors", {}))
        names = [p["name"] for p in s.spec["parts"]]
        assert len(names) == len(set(names)), "part names must be unique"
        for p in s.spec["parts"]:
            p.setdefault("from", "guess")
            assert p["from"] in FROM, f"{p['name']}: from must be one of {sorted(FROM)}"
            getattr(s, p["type"])(p)
        holes = total([h for _, h in s.holes])
        for n, (mat, src, m) in s.walls.items():
            m = m - holes if holes else m
            for i, q in enumerate(s.spec.get("paint", [])):  # a stretch of this wall in its own color
                if q["on"] == n:
                    x0, y0, _, x1, y1, _ = m.bounding_box()
                    a = dict(front=[x0 - 1, x0 + 0.2, y0 - 1, y1 + 1], back=[x1 - 0.2, x1 + 1, y0 - 1, y1 + 1], left=[x0 - 1, x1 + 1, y1 - 0.2, y1 + 1], right=[x0 - 1, x1 + 1, y0 - 1, y0 + 0.2])
                    cut = box(*a.get(q.get("wall"), [x0 - 1, x1 + 1, y0 - 1, y1 + 1]), *q["z"])
                    s.color[f"{mat} on {n} {i + 1}"] = q["color"]
                    s.add(f"{n} on {i + 1}", f"{mat} on {n} {i + 1}", src, m ^ cut)
                    m = m - cut
            s.add(n, mat, src, m)
        if keys:
            ordered = sorted((p["name"] for p in s.spec["parts"]), key=len, reverse=True)
            used = set()
            for q in s.out:
                part = next((n for n in ordered if q[0] == n or q[0].startswith(n + " ")), q[0])
                hit = [k for k, mat, name in keys if mat == q[1] and (fnmatch.fnmatchcase(part, name) or fnmatch.fnmatchcase(q[0], name))]
                if hit:
                    q[1] = hit[-1]
                    used.update(hit)
            for k, *_ in keys:
                if k not in used:
                    print(f'colors: "{k}" matches nothing, so it does nothing')
        return s.out


def as_mesh(m):
    k = m.to_mesh()
    return trimesh.Trimesh(np.array(k.vert_properties)[:, :3], np.array(k.tri_verts), process=False)


def _near(points, tri, far=0.01):
    lo, hi = tri.min(1) - far, tri.max(1) + far
    out = np.zeros(len(points), bool)
    for i, p in enumerate(points):
        t = tri[((p >= lo) & (p <= hi)).all(1)]
        if len(t):
            c = trimesh.triangles.closest_point(t, np.repeat(p[None], len(t), 0))
            out[i] = np.linalg.norm(c - p, axis=1).min() < far
    return out


def _places(points, reach=1.5):
    left, out = list(range(len(points))), []
    while left:
        spot, frontier = [], [left.pop(0)]
        while frontier:
            i = frontier.pop()
            spot.append(i)
            close = [j for j in left if np.linalg.norm(points[j] - points[i]) < reach]
            frontier += close
            left = [j for j in left if j not in close]
        out.append(spot)
    return sorted(out, key=len, reverse=True)


def faults(parts, whole, bodies=None, most=5):
    """Describe which parts meet at non-watertight edges and where loose pieces sit."""
    out = []
    solid = [(n, m) for n, _, _, m in parts]
    if not whole.is_watertight:
        count = np.bincount(whole.edges_unique_inverse)
        middle = whole.vertices[whole.edges_unique[count != 2]].mean(1)
        shown = np.linspace(0, len(middle) - 1, min(len(middle), 400)).astype(int)
        middle = middle[shown]
        spots, seen = _places(middle), {}
        tri = {n: as_mesh(m).triangles for n, m in solid}
        for spot in spots:
            some = middle[spot[:12]]
            here = tuple(n for n, t in tri.items() if _near(some, t).any())
            seen.setdefault(here, []).append(some.mean(0))
        out.append(f"Not watertight at {len(spots)} place{'s' * (len(spots) > 1)}. Parts sharing an edge there:")
        for here, at in list(seen.items())[:most]:
            x, y, z = at[0]
            more = f", and {len(at) - 1} more like it" if len(at) > 1 else ""
            out.append(f"  {' + '.join(here) or 'unknown'}{' (its own bars)' if len(here) == 1 else ''}   near x {x:.1f}, y {y:.1f}, z {z:.1f}{more}")
        if len(seen) > most:
            out.append(f"  and {len(seen) - most} other pairs")
        out.append("  Move or thicken one of each pair by 0.03 ft so they overlap or stand apart. For a lattice alone, change its height by 0.05 ft.")
    if bodies is None:
        bodies = sorted(total([m for _, m in solid]).decompose(), key=lambda m: -m.volume())
    for b in [b for b in bodies[1:] if b.volume() > 0.01][:most]:
        q = np.array(b.bounding_box())
        here = [
            n
            for n, m in solid
            if (np.array(m.bounding_box())[:3] > q[:3] - 0.02).all() and (np.array(m.bounding_box())[3:] < q[3:] + 0.02).all()
        ]
        out.append(f"Touches nothing: {', '.join(here[:4]) or 'a piece of a part'}, near x {(q[0] + q[3]) / 2:.1f}, y {(q[1] + q[4]) / 2:.1f}, z {q[2]:.1f} to {q[5]:.1f}")
    return out


def main(d):
    d = Path(d)
    b = Building(d)
    parts = b.make()
    bodies = sorted(total([m for *_, m in parts]).decompose(), key=lambda m: -m.volume())
    whole = as_mesh(bodies[0])
    whole.merge_vertices()
    loose = [round(m.volume(), 2) for m in bodies[1:]]
    print(f"{len(parts)} parts, watertight {whole.is_watertight}, {len(whole.faces)} triangles, loose pieces {loose or 'none'}")
    if notes := faults(parts, whole, bodies):
        print(*notes, sep="\n")
    P = [(n, m, s, as_mesh(x).vertices, as_mesh(x).faces) for n, m, s, x in parts]
    pickle.dump(dict(parts=P, colors=b.color, walls=list(b.walls)), open(d / "parts.pkl", "wb"))
    scene = trimesh.Scene()
    Y = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]) * 0.3048006
    for i, (n, m, s_, V, F) in enumerate(P):
        c = [int(b.color[m][j : j + 2], 16) / 255 for j in (1, 3, 5)]
        c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
        t = trimesh.Trimesh(V @ Y.T, F, process=False)
        t.unmerge_vertices()
        t.visual = trimesh.visual.TextureVisuals(
            material=trimesh.visual.material.PBRMaterial(
                name=m, baseColorFactor=[*c, 1.0], metallicFactor=0.0, roughnessFactor=0.85
            )
        )
        t.metadata = {"evidence": s_}
        scene.add_geometry(t, node_name=f"{i:03d} {n}", geom_name=f"{i:03d} {n}")
    scene.export(d / "model.glb")
    made.built(d)
    return whole


if __name__ == "__main__":
    main(sys.argv[1])
