#!/usr/bin/env python3
"""Step 7. Score the model against the laser and the assessor. No AI. Writes check.json.

  python check.py building-models/work/9544

Laser returns over the footprint are compared with the top of the model, and with the shape Walk shows today.
Misses over 2 ft are listed by place, so a missing dormer or a tree shows up as a cluster.
"""

import json, pickle, sys
from collections import Counter
from pathlib import Path
import numpy as np, shapely
from manifold3d import Manifold, Mesh
from shapely.geometry import Polygon
from shapely.ops import unary_union
from look import walk_shape


def top(V, F, xy):
    z = np.full(len(xy), -np.inf)
    for a, b, d in V[F]:
        D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
        if abs(D) < 1e-6:
            continue
        j = np.where(
            (xy[:, 0] >= min(a[0], b[0], d[0]))
            & (xy[:, 0] <= max(a[0], b[0], d[0]))
            & (xy[:, 1] >= min(a[1], b[1], d[1]))
            & (xy[:, 1] <= max(a[1], b[1], d[1]))
        )[0]
        x, y = xy[j].T
        s = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / D
        u = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D
        i = (s >= 0) & (u >= 0) & (s + u <= 1)
        j = j[i]
        z[j] = np.maximum(z[j], a[2] + s[i] * (b[2] - a[2]) + u[i] * (d[2] - a[2]))
    return z


def score(z, h):
    e = (z - h)[np.isfinite(z)]
    return dict(
        returns=len(h),
        covered=round(len(e) / len(h), 3),
        median_ft=round(float(np.median(abs(e))), 2),
        bias_ft=round(float(np.median(e)), 2),
        within_1ft=round(float(np.mean(abs(e) < 1)), 3),
        over_3ft=round(float(np.mean(abs(e) > 3)), 3),
    )


def main(d):
    d = Path(d)
    facts = json.load(open(d / "facts.json"))
    P = pickle.load(open(d / "parts.pkl", "rb"))["parts"]
    pts = np.load(d / "points.npy")
    fp = unary_union([Polygon(r).buffer(0) for r in facts["footprint"]])
    out = {}
    q = pts[(pts[:, 3] == 6) & (pts[:, 4] == 1) & shapely.contains_xy(fp.buffer(-0.75), pts[:, 0], pts[:, 1])][:, :3]
    q = q[q[:, 2] > 6]
    body = [p for p in P if p[1] != "ground"]
    z = np.max([top(V, F, q[:, :2]) for *_, V, F in body], axis=0)
    out["model"] = score(z, q[:, 2])
    v, t = walk_shape(d)
    if v is not None:
        out["walk_today"] = score(top(v, t, q[:, :2]), q[:, 2])
        out["walk_is_box"] = not (d / "mesh.npz").exists()
    for k, v in out.items():
        if k == "walk_is_box":
            continue
        print(f"{k:11s}", v)
    e = z - q[:, 2]
    bad = np.where(abs(np.where(np.isfinite(e), e, 99)) > 2)[0]
    cells = Counter((int(np.floor(x / 4)) * 4, int(np.floor(y / 4)) * 4) for x, y in q[bad, :2])
    print("misses over 2 ft:", len(bad), "of", len(q))
    for (x, y), n in cells.most_common(8):
        i = bad[(q[bad, 0] // 4 * 4 == x) & (q[bad, 1] // 4 * 4 == y)]
        print(
            f"  x {x}..{x + 4}, y {y}..{y + 4}: {n} returns, laser about {np.median(q[i, 2]):.1f}, model {np.median(z[i]):.1f}"
        )
    # ground-floor area: slice of the walls 4 ft above the assessor's first floor guess
    lvl = json.load(open(d / "spec.json")).get("slice", 11)
    A = []
    for n, mat, _, V, F in body:
        if V[:, 2].min() > lvl or V[:, 2].max() < lvl or mat in ("glass", "frame"):
            continue
        A += [
            Polygon(r).buffer(0)
            for r in Manifold(Mesh(vert_properties=V.astype(np.float32), tri_verts=F.astype(np.uint32)))
            .slice(lvl)
            .to_polygons()
            if len(r) > 2
        ]
    A = [a for a in A if a.area > 60]
    area = unary_union(A).buffer(0.6).buffer(-0.6).area if A else 0
    rec = sum(x[2] for a in facts["assessor"] for x in a.get("areas", []) if x[0] == "BAS")
    out["first_floor"] = dict(model_sqft=round(area), assessor_sqft=round(rec), slice_ft=lvl)
    print("first floor", out["first_floor"])
    out["parts_by_source"] = dict(Counter(p[2] for p in P))
    print("parts by source", out["parts_by_source"])
    json.dump(out, open(d / "check.json", "w"), indent=1)


if __name__ == "__main__":
    main(sys.argv[1])
