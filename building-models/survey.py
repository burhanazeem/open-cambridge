#!/usr/bin/env python3
"""Step 2. Turn the laser points into a short table of roof planes, walls and heights, plus one plan image. No AI.

python survey.py building-models/work/9544
"""

import json, sys
from pathlib import Path
import numpy as np, shapely
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


def planes(X, tol=0.35, least=25):
    """Grow flat patches from the smoothest points outward."""
    T = cKDTree(X[:, :2])
    _, nb = T.query(X[:, :2], 10)
    C = X[nb] - X[nb].mean(1, keepdims=True)
    w, v = np.linalg.eigh(np.einsum("nki,nkj->nij", C, C))
    N = v[:, :, 0] * np.sign(v[:, 2, 0])[:, None]
    rough = w[:, 0]
    free = np.ones(len(X), bool)
    out = []
    for s in np.argsort(rough):
        if not free[s] or rough[s] > 0.6 or N[s, 2] < 0.3:
            continue
        c = np.r_[-N[s, :2] / N[s, 2], 0]
        c[2] = X[s, 2] - c[:2] @ X[s, :2]
        got = {s}
        edge = [s]
        fit = 12
        while edge:
            q = edge.pop()
            for i in T.query_ball_point(X[q, :2], 2.2):
                if free[i] and i not in got and abs(X[i, :2] @ c[:2] + c[2] - X[i, 2]) < tol and N[i] @ N[s] > 0.85:
                    got.add(i)
                    edge.append(i)
            if len(got) > fit:
                j = np.array(list(got))
                c = np.linalg.lstsq(np.c_[X[j, :2], np.ones(len(j))], X[j, 2], rcond=None)[0]
                fit = len(got) * 1.4
        j = np.array(list(got))
        if len(j) >= least:
            free[j] = False
            out.append((c, j))
    return sorted(out, key=lambda t: -len(t[1])), free


def main(d):
    d = Path(d)
    F = json.load(open(d / "facts.json"))
    P = np.load(d / "points.npy")
    g = shapely.union_all([Polygon(r) for r in F["footprint"]])
    inn = shapely.contains_xy(g.buffer(1), P[:, 0], P[:, 1])
    roof = P[inn & (P[:, 3] == 6) & (P[:, 4] == 1) & (P[:, 2] > 7)][:, :3]
    pl, free = planes(roof)
    rows = []
    for k, (c, j) in enumerate(pl):
        q = roof[j]
        sl = np.hypot(*c[:2])
        face = (
            "flat"
            if sl < 0.06
            else ("+x back" if c[0] < 0 else "-x front")
            if abs(c[0]) > 3 * abs(c[1])
            else ("+y left" if c[1] < 0 else "-y right")
            if abs(c[1]) > 3 * abs(c[0])
            else "diagonal"
        )
        rows.append(
            dict(
                id=k,
                n=len(j),
                faces_down=face,
                slope=round(float(sl), 2),
                z_eq=[round(float(v), 3) for v in c],
                x=[round(float(v), 1) for v in np.percentile(q[:, 0], [1, 99])],
                y=[round(float(v), 1) for v in np.percentile(q[:, 1], [1, 99])],
                z=[round(float(v), 1) for v in np.percentile(q[:, 2], [1, 99])],
            )
        )
    # wall hits: building returns below the eaves, gathered into lines
    low = P[shapely.contains_xy(g.buffer(1.5), P[:, 0], P[:, 1]) & (P[:, 3] == 6) & (P[:, 2] > 3.5)]
    walls = []
    if len(roof) and len(low):
        t = cKDTree(roof[:, :2])
        dd, i = t.query(low[:, :2])
        low = low[low[:, 2] < roof[i, 2] - 2.5]
    for ax, nm in ((0, "x"), (1, "y")):
        v = low[:, ax]
        h = np.arange(v.min() - 1, v.max() + 1, 0.25) if len(v) else []
        n = np.array([np.sum(abs(v - a) < 0.35) for a in h])
        while len(n) and n.max() >= 8:
            i = n.argmax()
            m = abs(v - h[i]) < 0.5
            o = low[m, 1 - ax]
            walls.append(
                dict(
                    line=f"{nm} = {np.median(v[m]):.1f}",
                    hits=int(m.sum()),
                    along=[round(float(a), 1) for a in np.percentile(o, [3, 97])],
                    z=[round(float(a), 1) for a in np.percentile(low[m, 2], [3, 97])],
                )
            )
            n[abs(h - h[i]) < 1] = 0
    gr = P[(P[:, 3] == 2)]
    corner = {}
    x0, y0, x1, y1 = g.bounds
    for nm, x, y in (
        ("front left", x0 - 3, y1),
        ("front right", x0 - 3, y0),
        ("back left", x1 + 3, y1),
        ("back right", x1 + 3, y0),
    ):
        near = gr[np.hypot(gr[:, 0] - x, gr[:, 1] - y) < 8]
        corner[nm] = round(float(np.median(near[:, 2])), 1) if len(near) else None
    S = dict(roof_points=len(roof), explained=round(float(1 - free.mean()), 2), planes=rows, walls=walls, ground=corner)
    json.dump(S, open(d / "survey.json", "w"), indent=1)
    print(f"{F['address']}: {len(roof)} roof points, {S['explained']:.0%} on {len(rows)} planes. Ground {corner}")
    print("id     n  slopes down to   slope   x range        y range        z range       z = a x + b y + c")
    for r in rows:
        print(
            f"{r['id']:2d} {r['n']:5d}  {r['faces_down']:<15}  {r['slope']:.2f}  {str(r['x']):<14} {str(r['y']):<14} {str(r['z']):<13} {r['z_eq']}"
        )
    print("wall lines (hits below the eaves):")
    [print("  ", w["line"], "hits", w["hits"], "along", w["along"], "z", w["z"]) for w in walls]
    fig, ax = plt.subplots(figsize=(11, 9))
    cm = plt.get_cmap("tab20")
    ax.scatter(*roof[free][:, :2].T, s=4, c="#bbb")
    for k, (c, j) in enumerate(pl):
        q = roof[j]
        ax.scatter(*q[:, :2].T, s=7, color=cm(k % 20))
        m = np.median(q, 0)
        ax.text(
            m[0],
            m[1],
            f"{k}\n{m[2]:.0f}",
            ha="center",
            va="center",
            weight="bold",
            bbox=dict(fc="w", alpha=0.7, lw=0, pad=1),
        )
    ax.scatter(*low[:, :2].T, s=9, c="k", marker="x", lw=0.6)
    for r in F["footprint"]:
        ax.plot(*np.array(r).T, "k", lw=1.5)
    for r in F["around"]["porches"] + F["around"]["stairs"] + F["around"]["decks"]:
        ax.plot(*np.array(r).T, "m", lw=1)
    ax.set_aspect("equal")
    ax.grid(alpha=0.3)
    ax.set_xticks(range(int(x0) // 5 * 5 - 5, int(x1) + 10, 5))
    ax.set_yticks(range(int(y0) // 5 * 5 - 5, int(y1) + 10, 5))
    ax.set_xlabel("x: street at left, back at right (ft)")
    ax.set_ylabel("y: left side is +")
    plt.tight_layout()
    plt.savefig(d / "plan.png", dpi=75)


if __name__ == "__main__":
    main(sys.argv[1])
