#!/usr/bin/env python3
"""Step 6. Draw the model for review. No AI.

  python look.py building-models/work/9544         writes compare.png (photo | model edges on photo | model), views.png, before-after.png
  python look.py building-models/work/9544 --zoom photo-0 400 420 900 800      the same comparison, closer

compare.png is the picture to check. Red edges should land on the real edges.
"""

import json, pickle, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import cv2, numpy as np, trimesh
from shapely.geometry import Polygon


def raster(P, colors, cam=None, view=None, size=(1600, 1200), light=(-0.5, 0.45, 0.8), depth=False):
    """P: parts [(name, material, source, vertices, faces)]. cam: solved photo camera. view: (eye, target, zoom).
    With depth, also returns for each pixel its distance, the number of the part it shows, and which way that surface faces."""
    W, H = size
    Zb = np.full((H, W), np.inf)
    part, face = np.full((H, W), -1), np.zeros((H, W, 3))
    C = np.full((H, W, 3), (244, 240, 236), float)
    l = np.array(light)
    l = l / np.linalg.norm(l)
    if cam:
        c = np.array(cam["cam"])
        R = cv2.Rodrigues(c[:3])[0]
        o, f = c[3:6], c[6]
    else:
        o = np.array(view[0], float)
        z = np.array(view[1], float) - o
        z /= np.linalg.norm(z)
        x = np.cross(z, [0, 0, 1])
        x /= np.linalg.norm(x)
        R, f = np.array([x, np.cross(z, x), z]), view[2]
    for k, (n, m, _, V, F) in enumerate(P):
        base = np.array([int(colors[m][j : j + 2], 16) for j in (5, 3, 1)], float)
        q = (V - o) @ R.T
        d = q[:, 2]
        safe = np.where(d > 0.5, d, 1e9)
        uv = np.c_[W / 2 + f * q[:, 0] / safe, H / 2 + f * q[:, 1] / safe]
        N = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        N = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
        keep = (np.einsum("ij,ij->i", N, V[F[:, 0]] - o) < 0) & (d[F].min(1) > 0.5)
        for t, nn in zip(F[keep], N[keep]):
            a, b, c_ = uv[t]
            x0, y0 = np.maximum(np.floor(uv[t].min(0)), 0).astype(int)
            x1, y1 = np.minimum(np.ceil(uv[t].max(0)), [W - 1, H - 1]).astype(int)
            D = (b[0] - a[0]) * (c_[1] - a[1]) - (c_[0] - a[0]) * (b[1] - a[1])
            if x0 > x1 or y0 > y1 or abs(D) < 1e-9:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            s = ((X - a[0]) * (c_[1] - a[1]) - (c_[0] - a[0]) * (Y - a[1])) / D
            u = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D
            w = 1 - s - u
            i = (s >= -1e-6) & (u >= -1e-6) & (w >= -1e-6)
            iz = w / d[t[0]] + s / d[t[1]] + u / d[t[2]]
            z = np.where(iz > 0, 1 / np.where(iz > 0, iz, 1), np.inf)
            sub = Zb[y0 : y1 + 1, x0 : x1 + 1]
            i &= z < sub
            sub[i] = z[i]
            part[y0 : y1 + 1, x0 : x1 + 1][i], face[y0 : y1 + 1, x0 : x1 + 1][i] = k, nn
            C[y0 : y1 + 1, x0 : x1 + 1][i] = base * (0.55 + 0.55 * max(0, nn @ l))
    im = np.clip(C, 0, 255).astype(np.uint8)
    dz = np.where(np.isfinite(Zb), Zb, 400)
    e = abs(cv2.Laplacian(1 / dz, cv2.CV_64F, ksize=1)) * dz
    im[e > 0.015] = (im[e > 0.015] * 0.55).astype(np.uint8)
    return (im, Zb, part, face) if depth else im


def edges(photo, im):
    e = cv2.Canny(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), 50, 120)
    out = photo.copy()
    out[e > 0] = (0, 0, 255)
    return out


def views(P):
    """Four corners from above, sized to the building."""
    V = np.vstack([p[3] for p in P if p[1] != "ground"])
    lo, hi = V.min(0), V.max(0)
    c = (lo + hi) / 2
    r = np.linalg.norm(hi - lo) / 2
    c[2] = lo[2] + (hi[2] - lo[2]) * 0.45
    f = lambda x, y: (tuple(c + r * 2.9 * np.array([x, y, 0.55])), tuple(c), 1500)
    return dict(
        front_left=f(-0.75, 0.65), back_left=f(0.75, 0.65), back_right=f(0.75, -0.65), front_right=f(-0.75, -0.65)
    )


def walk_shape(d):
    """Vertices and triangles Walk draws today. Buildings without a City mesh are plain boxes there."""
    if (d / "mesh.npz").exists():
        m = np.load(d / "mesh.npz")
        return m["v"].astype(float), m["t"].astype(int)
    facts = json.load(open(d / "facts.json"))
    if not facts.get("city_peak_ft"):
        return None, None
    B = [trimesh.creation.extrude_polygon(Polygon(r).buffer(0), float(facts["city_peak_ft"])) for r in facts["footprint"]]
    m = trimesh.util.concatenate(B)
    return np.array(m.vertices), np.array(m.faces)


def city_mesh(d):  # the shape shown in Walk today
    v, t = walk_shape(d)
    if v is None:
        return None
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    up = abs(n[:, 2]) / (np.linalg.norm(n, axis=1) + 1e-9)
    t2, up = np.vstack([t, t[:, ::-1]]), np.r_[up, up]
    return [("walls", "wall", "", v, t2[up <= 0.1]), ("roof", "roof", "", v, t2[up > 0.1])]


def main(d, zoom=None):
    d = Path(d)
    K = pickle.load(open(d / "parts.pkl", "rb"))
    P, col = K["parts"], K["colors"]
    cams = json.load(open(d / "solved.json"))["cameras"] if (d / "solved.json").exists() else {}
    old = city_mesh(d)
    V = views(P)
    with ProcessPoolExecutor(6) as ex:
        a = {k: ex.submit(raster, P, col, c, None, tuple(c["size"])) for k, c in cams.items() if not zoom or k == zoom[0]}
        if zoom:
            k, *b = zoom
            x0, y0, x1, y1 = map(int, b)
            im = a[k].result()
            ph = cv2.imread(str(d / f"{k}.png"))
            s = 900 / (x1 - x0)
            T = [
                cv2.resize(q[y0:y1, x0:x1], None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
                for q in (ph, edges(ph, im), im)
            ]
            cv2.imwrite(str(d / "zoom.png"), np.hstack(T))
            return print(d / "zoom.png")
        n = {k: ex.submit(raster, P, col, None, v, (1400, 1000)) for k, v in V.items()}
        g = [p for p in P if p[1] == "ground"]
        q = {k: ex.submit(raster, old + g, col, None, v, (1400, 1000)) for k, v in V.items()} if old else {}
        rows = [
            np.hstack([ph, edges(ph, im), im])
            for k, r in a.items()
            for ph, im in [(cv2.imread(str(d / f"{k}.png")), r.result())]
        ]
        if rows:
            cv2.imwrite(
                str(d / "compare.png"), cv2.resize(np.vstack(rows), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
            )
        N = [r.result() for r in n.values()]
        cv2.imwrite(str(d / "views.png"), np.vstack([np.hstack(N[:2]), np.hstack(N[2:])]))
        if q:
            cv2.imwrite(
                str(d / "before-after.png"),
                cv2.resize(
                    np.vstack([np.hstack([r.result() for r in q.values()]), np.hstack(N)]),
                    None,
                    fx=0.5,
                    fy=0.5,
                    interpolation=cv2.INTER_AREA,
                ),
            )
    print("compare.png, views.png" + (", before-after.png (top: Walk's Geometry view)" if q else ""))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[sys.argv.index("--zoom") + 1 :] if "--zoom" in sys.argv else None)
