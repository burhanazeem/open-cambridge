#!/usr/bin/env python3
"""Step 6d. Measure paint from the photo through the model. No AI.

  python paint.py building-models/work/9544        writes paint.png and paint.json, prints measured colors and bands

The solved camera says which surface each photo pixel shows. This takes the middle color of every material, then of every photographed
wall at each height, and lists stretches that differ from the rest of that wall: a painted foundation, a band between floors.
paint.png shows each wall straightened: photo, model, and the measured color by height. Nothing here changes the model. Trees, cars,
snow and shade are measured too, so look at the picture before using a number. READING.md explains "colors" and "paint".
"""

import json, pickle, sys
from pathlib import Path
import cv2, numpy as np
from look import raster
from panes import hexed

STEP = 0.25  # feet of height measured together
PX = 16  # pixels per foot in paint.png
WAYS = dict(front=(-1, 0), back=(1, 0), left=(0, 1), right=(0, -1))


def lab(bgr):
    return cv2.cvtColor(np.float32(bgr).reshape(-1, 1, 3) / 255, cv2.COLOR_BGR2LAB).reshape(-1, 3)


def apart(a, b):
    """Color difference that counts hue fully and brightness by half, since shade changes brightness."""
    return np.linalg.norm((lab(a) - lab(b)) * [0.5, 1, 1], axis=1)


def bands(z, bgr, across):
    """Stretches of height whose color differs from the wall's own. Each must be even in color and cross most of the wall."""
    body = np.median(bgr, 0)
    k = np.floor(z / STEP).astype(int)
    wide = np.ptp(np.percentile(across, [2, 98]))
    rows = []
    for i in range(k.min(), k.max() + 1):
        q = bgr[k == i]
        if len(q) < 40 or np.ptp(across[k == i]) < 0.6 * wide:
            rows.append((i, None, 0))
            continue
        m = np.median(q, 0)
        rows.append((i, m, float(apart(m, body)[0]) if np.mean(apart(q, np.tile(m, (len(q), 1))) < 9) > 0.6 else 0))
    out, run = [], []
    for i, m, far in rows + [(None, None, 0)]:
        if far > 8 and (not run or apart(m, run[-1][1])[0] < 8):
            run.append((i, m))
            continue
        if len(run) * STEP >= 0.75:
            out.append(dict(z=[run[0][0] * STEP, (run[-1][0] + 1) * STEP], color=hexed(np.median([r[1] for r in run], 0))))
        run = [(i, m)] if far > 8 else []
    return hexed(body), out, [(i, m) for i, m, _ in rows if m is not None]


def main(d):
    d = Path(d)
    K = pickle.load(open(d / "parts.pkl", "rb"))
    P, found, sheets = K["parts"], dict(colors={}, walls={}), []
    pool = {}
    for name, cam in json.load(open(d / "solved.json"))["cameras"].items():
        w, h = cam["size"]
        photo = cv2.imread(str(d / f"{name}.png"))
        im, deep, part, face = raster(P, K["colors"], cam, None, (w, h), depth=True)
        c = np.array(cam["cam"])
        R, o, f = cv2.Rodrigues(c[:3])[0], c[3:6], c[6]
        X, Y = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
        hit = part >= 0
        z = np.where(hit, deep, 1)
        at = np.stack([(X - w / 2) / f * z, (Y - h / 2) / f * z, z], -1) @ R + o
        toward = np.einsum("ijk,ijk->ij", face, o - at) / np.linalg.norm(o - at, axis=-1)
        inside = cv2.erode(np.uint8(hit), np.ones((5, 5))) > 0  # stay off the outlines of parts, where the match is least exact
        for q in (part,):
            inside &= (cv2.dilate(np.float32(q), np.ones((5, 5))) == q) & (cv2.erode(np.float32(q), np.ones((5, 5))) == q)
        for i, (n, mat, *_) in enumerate(P):
            mine = inside & (part == i) & (toward > 0.2)
            if mat in ("ground", "glass") or mine.sum() < 30:
                continue
            pool.setdefault(mat.split(" on ")[0], []).append(photo[mine])
            if n.split(" on ")[0] not in K["walls"]:
                continue
            for way, (a, b) in WAYS.items():
                m = mine & (face[..., 0] * a + face[..., 1] * b > 0.6)
                if m.sum() < 1500:
                    continue
                run = 1 if a else 0
                key = f"{n.split(' on ')[0]} {way}"
                found["walls"].setdefault(key, []).append((at[m][:, 2], photo[m], at[m][:, run], im[m]))
    for key, got in found["walls"].items():
        z, bgr, u, mod = (np.concatenate(q) for q in zip(*got))
        body, some, rows = bands(z, bgr, u)
        found["walls"][key] = dict(color=body, bands=some)
        z0, u0 = z.min(), u.min()
        H, W = int((z.max() - z0) * PX) + 1, int((u.max() - u0) * PX) + 1
        r, k = np.clip(H - 1 - ((z - z0) * PX).astype(int), 0, H - 1), ((u - u0) * PX).astype(int)
        if key.endswith((" front", " right")):
            k = W - 1 - k if key.endswith(" front") else k
        cell = np.full((H + 24, max(2 * W + 50, 260), 3), 255, np.uint8)
        cell[24 + r, k], cell[24 + r, W + 6 + k] = bgr, mod
        for i, m in rows:
            a, b = (int(H - 1 - (v * STEP - z0) * PX) for v in (i + 1, i))
            cell[24 + max(a, 0) : 24 + max(b, 0), 2 * W + 12 : 2 * W + 26] = m
        for b in some:
            a, e = (int(np.clip(H - 1 - (v - z0) * PX, 0, H - 1)) for v in b["z"][::-1])
            cell[24 + a : 24 + e, 2 * W + 30 : 2 * W + 36] = (0, 0, 220)
        cv2.putText(cell, key, (2, 16), 0, 0.5, (0, 0, 160), 1, cv2.LINE_AA)
        sheets.append(cell)
    found["colors"] = {m: hexed(np.median(np.vstack(q), 0)) for m, q in pool.items()}
    json.dump(found, open(d / "paint.json", "w"), indent=1)
    print("measured " + ", ".join(f"{m} {c} (model {K['colors'][m]})" for m, c in found["colors"].items()))
    for key, v in found["walls"].items():
        for b in v["bands"]:
            print(f"  {key} ({v['color']}): {b['color']} from {b['z'][0]:.1f} to {b['z'][1]:.1f} ft")
    if sheets:
        T = max(len(c) for c in sheets)
        cv2.imwrite(str(d / "paint.png"), np.hstack([np.vstack([c, np.full((T - len(c), c.shape[1], 3), 255, np.uint8)]) for c in sheets]))


if __name__ == "__main__":
    main(sys.argv[1])
