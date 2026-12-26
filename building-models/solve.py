#!/usr/bin/env python3
"""Step 4. Find each photo's camera from marked corners, then turn window and door pixels into feet. No AI.

  python solve.py building-models/work/9544        reads spec.json, writes solved.json

spec.json "photos": {"photo-0": {"marks": [[u, v, x, y, z], ...],            corners seen in the photo and known from laser
                                 "edges": [[u1, v1, u2, v2, x, y], ...]}}    vertical wall corners at x, y
Any part with "px": ["photo-0", u0, v0, u1, v1] gets its "box" [from, to, bottom, top] on its wall.
"""

import itertools, json, sys
from pathlib import Path
import cv2, numpy as np
from scipy.optimize import least_squares
from shorthand import expand, face, spot, surface

WALL = {"front": (0, 1), "back": (0, 1), "left": (1, 0), "right": (1, 0)}  # fixed axis, running axis


def project(cam, X, size):
    p, f = np.array(cam[:6]), cam[6]
    R = cv2.Rodrigues(p[:3])[0]
    q = (np.atleast_2d(np.asarray(X, float)) - p[3:]) @ R.T
    return np.c_[size[0] / 2 + f * q[:, 0] / q[:, 2], size[1] / 2 + f * q[:, 1] / q[:, 2]], q[:, 2]


def back(cam, uv, axis, at, size):
    p, f = np.array(cam[:6]), cam[6]
    R = cv2.Rodrigues(p[:3])[0]
    d = np.array([(uv[0] - size[0] / 2) / f, (uv[1] - size[1] / 2) / f, 1]) @ R
    return p[3:] + d * (at - p[3 + axis]) / d[axis]


def camera(marks, edges, focal, size, ground, turns=range(0, 360, 30), far=(50, 110), effort=200):
    M = np.array(marks, float)
    uv, X = M[:, :2], M[:, 2:5]
    mid = X.mean(0)
    f0 = focal or size[0] * 0.75
    best = None

    def res(p, clean=False):
        c = np.r_[p[:6], f0 * np.exp(p[6])]
        q, z = project(c, X, size)
        r = q - uv
        if clean:
            return np.hypot(*r.T)
        r = list(r.ravel() / 3)
        for u1, v1, u2, v2, x, y in edges:
            a, b = np.array([u1, v1], float), np.array([u2, v2], float)
            n = np.array([b[1] - a[1], a[0] - b[0]]) / np.hypot(*(b - a))
            q, _ = project(c, [(x, y, mid[2]), (x, y, mid[2] / 2 + ground / 2)], size)
            r += list((q - a) @ n / 3)
        return np.r_[
            r,
            100 * np.minimum(z - 3, 0),
            p[6] / (0.02 if focal else 0.25),
            max(0, ground - 1 - p[5]) * 5,
            max(0, p[5] - ground - 25),
        ]

    for az in np.radians(np.array(turns, float)):
        for dist in far:
            C = mid + [dist * np.cos(az), dist * np.sin(az), 0]
            C[2] = ground + 5.5
            z = mid - C
            z /= np.linalg.norm(z)
            x = np.cross(z, [0, 0, 1])
            x /= np.linalg.norm(x)
            s = least_squares(
                res,
                np.r_[cv2.Rodrigues(np.array([x, np.cross(z, x), z]))[0][:, 0], C, 0],
                loss="soft_l1",
                f_scale=2,
                x_scale="jac",
                max_nfev=effort,
            )
            if best is None or s.cost < best.cost:
                best = s
    return np.r_[best.x[:6], f0 * np.exp(best.x[6])], res(best.x, True), float(best.cost)


def rename(spec, ph, focal, size, ground):
    """A corner given the wrong wing's name is the usual mistake. Try the others of its kind; keep a much better fit only."""
    C = spec["corners"]

    def like(n):
        k = n.split(".")[-1]
        same = [c for c in C if (c.split(".")[1][0] == "r") == (k[0] == "r") and (k[0] == "r" or c.split(".")[1][1] == k[1]) and c[0] != "c"]
        if n in C:  # nearest first, on the plan
            same.sort(key=lambda c: np.hypot(C[c][0] - C[n][0], C[c][1] - C[n][1]))
        else:
            same.sort(key=lambda c: C[c][0])
        return same[:5]

    given = sorted({m[2] for m in ph["marks"] if len(m) == 3} | {e[4] for e in ph.get("edges", []) if len(e) == 5})
    wing = lambda n: n[0].isupper()

    def place(names):
        try:
            M = [m if len(m) == 5 else [*m[:2], *spot(spec, names[m[2]])] for m in ph["marks"]]
            return M, [e if len(e) == 6 else [*e[:4], *spot(spec, names[e[4]], True)[:2]] for e in ph.get("edges", [])]
        except SystemExit:
            return None

    tries = []
    sets = [like(n) for n in given]
    while np.prod([len(s) for s in sets]) > 130:
        max(sets, key=len).pop()
    for combo in itertools.product(*sets):
        names = dict(zip(given, combo))
        if len(set(combo)) < len(combo) or any(wing(n) and not wing(c) for n, c in names.items()):
            continue
        if (at := place(names)) is None:
            continue
        _, err, cost = camera(*at, focal, size, ground, (150, 180, 210), (60,), 40)
        tries.append((cost + 1.5 * sum(a != b for a, b in names.items()), names))
    tries.sort(key=lambda t: t[0])
    return tries[0][1] if tries else {n: n for n in given}


def main(d):
    d = Path(d)
    spec, facts, survey = (json.load(open(d / f)) for f in ("spec.json", "facts.json", "survey.json"))
    sizes = {p["file"][:-4]: p for p in facts["photos"]}
    out = dict(cameras={}, boxes={})
    g = np.median([v for v in survey["ground"].values() if v is not None])
    for name, ph in spec.get("photos", {}).items():
        if 2 * len(ph.get("marks", [])) + len(ph.get("edges", [])) < 8:
            print(f"{name}: {len(ph.get('marks', []))} marks, needs 4, or 3 and two wall edges; skipped")
            continue
        size = sizes[name]["size"]
        focal, low = sizes[name].get("focal_px"), ph.get("ground", g)
        known = all(n in spec["corners"] for n in [m[2] for m in ph["marks"] if len(m) == 3] + [e[4] for e in ph.get("edges", []) if len(e) == 5])

        def fitted(new):
            M = [m if len(m) == 5 else [*m[:2], *spot(spec, new.get(m[2], m[2]))] for m in ph["marks"]]
            return camera(M, [e if len(e) == 6 else [*e[:4], *spot(spec, new.get(e[4], e[4]), True)[:2]] for e in ph.get("edges", [])], focal, size, low)

        cam, err, cost = fitted({}) if known else (None, None, 1e9)
        changed = {}
        if not known or np.median(err) > 14 * max(size) / 1600:
            new = rename(spec, ph, focal, size, low)
            again = fitted(new)
            if again[2] < 0.5 * cost:
                (cam, err, cost), changed = again, {a: b for a, b in new.items() if a != b}
                print(f"{name}: corners renamed to fit: {changed}")
        out["cameras"][name] = dict(cam=cam.tolist(), size=size, median_px=float(np.median(err)), renamed=changed)
        print(
            f"{name}: camera at {cam[3:6].round(1)}, zoom {cam[6]:.0f}px; corner misses in pixels: {err.round(0).astype(int).tolist()} (median {np.median(err):.1f})"
        )
    parts = expand(spec, facts)
    for p in parts:
        if "px" not in p:
            continue
        ph, *q = p["px"]
        if ph not in out["cameras"]:
            sys.exit(f"{p['name']} is read from {ph}, which has no solved camera")
        c = out["cameras"][ph]
        fx, run = WALL[p["wall"]]
        for _ in range(3):  # where the wall steps, move to the face at this opening and measure again
            a, b = (back(c["cam"], uv, fx, p["at"], c["size"]) for uv in (q[:2], q[2:]))
            box = [min(a[run], b[run]), max(a[run], b[run]), min(a[2], b[2]), max(a[2], b[2])]
            if not p.get("auto"):
                break
            p["at"] = surface(parts, p, box) + p.get("out", 0) * (1 if p["wall"] in ("back", "left") else -1)
        # a wall seen almost edge-on gives poor widths: keep the middle, use a normal window
        mid = np.array([p["at"], (box[0] + box[1]) / 2]) if fx == 0 else np.array([(box[0] + box[1]) / 2, p["at"]])
        ray = mid - np.array(c["cam"][3:5])
        if abs(ray[fx]) / np.hypot(*ray) < 0.42 and p["type"] == "window" and p.get("panes", 1) == 1 and p.get("auto"):
            m, w = (box[0] + box[1]) / 2, float(np.clip(box[1] - box[0], 2.4, 3.1))
            box[:2] = [m - w / 2, m + w / 2]
        if p.get("auto"):
            try:
                _, _, lo, hi = face(spec, p["name"].rsplit(" ", 2)[0])
            except SystemExit:
                lo, hi = -999, 999
            over = max(lo + 0.3 - box[0], 0) - max(box[1] - hi + 0.3, 0)
            if 0 < abs(over) < 2.5 and box[1] - box[0] < hi - lo - 0.6:  # camera error put it just past the corner
                box[:2] = [box[0] + over, box[1] + over]
                out.setdefault("moved_onto_wall", {})[p["name"]] = round(float(over), 2)
        out["boxes"][p["name"]] = [round(float(v), 2) for v in box]
        print(
            f"  {p['name']:<28} {box[0]:6.1f} to {box[1]:6.1f}   z {box[2]:5.1f} to {box[3]:5.1f}   {box[1] - box[0]:.1f} x {box[3] - box[2]:.1f} ft"
        )
    json.dump(out, open(d / "solved.json", "w"), indent=1)


if __name__ == "__main__":
    main(sys.argv[1])
