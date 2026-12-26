#!/usr/bin/env python3
"""Step 6c. Project the photo onto the model and look at it from other places. No AI.

  python drape.py building-models/work/9544        writes drape.png: photo, then the draped model from the left, the right and above

From the camera's own position any model looks right. From the side, a wall or roof in the wrong place shows sky, trees or the house
next door painted on it, or a window bent around a corner. Plain gray is what the photo cannot see. Trees and cars in front of the
house are painted on too: ignore those.
"""

import json, pickle, sys
from pathlib import Path
import cv2, numpy as np
from look import raster


def frame(cam=None, view=None):
    """Rotation, position and zoom, the way raster() uses them."""
    if cam:
        c = np.array(cam["cam"])
        return cv2.Rodrigues(c[:3])[0], c[3:6], c[6]
    o = np.array(view[0], float)
    z = np.array(view[1], float) - o
    z /= np.linalg.norm(z)
    x = np.cross(z, [0, 0, 1])
    x /= np.linalg.norm(x)
    return np.array([x, np.cross(z, x), z]), o, view[2]


def drape(K, photo, cam, seen, view, size):
    im, deep, *_ = raster(K["parts"], K["colors"], None, view, size, depth=True)
    R, o, f = frame(view=view)
    W, H = size
    X, Y = np.meshgrid(np.arange(W) + 0.5, np.arange(H) + 0.5)
    hit = np.isfinite(deep)
    z = np.where(hit, deep, 1)
    P = np.stack([(X - W / 2) / f * z, (Y - H / 2) / f * z, z], -1) @ R + o
    Rc, oc, fc = frame(cam)
    q = (P - oc) @ Rc.T
    d = np.where(q[..., 2] > 0.5, q[..., 2], 1e9)
    w, h = cam["size"]
    u, v = (w / 2 + fc * q[..., 0] / d).astype("f4"), (h / 2 + fc * q[..., 1] / d).astype("f4")
    near = cv2.remap(seen.astype("f4"), u, v, cv2.INTER_NEAREST, borderValue=0)
    ok = hit & (u > 0) & (u < w - 1) & (v > 0) & (v < h - 1) & (d < near + 0.35 + 0.004 * d)
    k = photo.shape[1] / w
    paint = cv2.remap(photo, u * k, v * k, cv2.INTER_LINEAR)
    gray = np.repeat(im.mean(-1, keepdims=True) * 0.5 + 110, 3, -1)
    out = np.where(hit[..., None], gray, 255).astype(np.uint8)
    out[ok] = paint[ok]
    return out


def main(d):
    d = Path(d)
    K = pickle.load(open(d / "parts.pkl", "rb"))
    rows = []
    for name, cam in json.load(open(d / "solved.json"))["cameras"].items():
        full = d / f"{name}-full.jpg"
        photo = cv2.imread(str(full if full.exists() else d / f"{name}.png"))
        photo = cv2.resize(photo, None, fx=min(1, 2600 / photo.shape[1]), fy=min(1, 2600 / photo.shape[1]), interpolation=cv2.INTER_AREA)
        _, seen, *_ = raster(K["parts"], K["colors"], cam, None, tuple(cam["size"]), depth=True)
        V = np.vstack([p[3] for p in K["parts"] if p[1] != "ground"])
        lo, hi = V.min(0), V.max(0)
        mid, r = (lo + hi) / 2, np.linalg.norm(hi - lo) / 2
        eye = np.array(cam["cam"][3:6])
        mid[0] = lo[0] + min(15, (hi[0] - lo[0]) / 2)  # turn about the front of the house, which is what the photo shows
        a0 = np.arctan2(eye[1] - mid[1], eye[0] - mid[0])
        H = 720
        cells = [cv2.resize(photo, (round(H * photo.shape[1] / photo.shape[0]), H), interpolation=cv2.INTER_AREA)]
        for turn, up, label in ((-38, 0.12, "from the left"), (38, 0.12, "from the right"), (0, 0.9, "from above")):
            a = a0 + np.radians(turn)
            e = mid + 2.6 * r * np.array([np.cos(a) * (1 - up / 3), np.sin(a) * (1 - up / 3), up])
            c = drape(K, photo, cam, seen, (tuple(e), tuple(mid), 1000), (900, H))
            cv2.putText(c, label, (10, 28), 0, 0.8, (40, 40, 40), 2, cv2.LINE_AA)
            cells.append(c)
        w = max(c.shape[1] for c in cells)
        cells = [np.hstack([c, np.full((H, w - c.shape[1], 3), 255, np.uint8)]) for c in cells]
        rows += [np.hstack(cells[:2]), np.hstack(cells[2:])]
    if rows:
        cv2.imwrite(str(d / "drape.png"), np.vstack(rows))
        print("drape.png: the photo painted on the model, from other viewpoints")


if __name__ == "__main__":
    main(sys.argv[1])
