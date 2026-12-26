#!/usr/bin/env python3
"""Step 6b. Set every window in the photo beside the same window in the model. No AI.

  python panes.py building-models/work/9544        writes windows.png, windows.json and openings.png, prints the trim and sash colors it measured

Each window is cut from the full-size photo and straightened with the solved camera. Left is the photo, right is the model.
openings.png is the photo with measured openings in green and guessed windows in red. A red box on a wall you can see is a mistake: read
the real window there, or list the wall in "blank".

Use the sheet to set "windows" (muntins, sash type) and the trim and frame colors in the reading. READING.md explains the keys.
"""

import json, pickle, sys
from pathlib import Path
import cv2, numpy as np
from look import raster
from shorthand import SIDE, expand
from solve import WALL, project

PX = 44  # pixels per foot in the straightened pictures


def corners(p, box, cam):
    """The window's outline in photo pixels: top left, top right, bottom right, bottom left as seen in the photo."""
    axis, run = WALL[p["wall"]]
    X = np.zeros((4, 3))
    X[:, axis], X[:, run], X[:, 2] = p["at"], [box[0], box[1], box[1], box[0]], [box[3], box[3], box[2], box[2]]
    uv = project(cam["cam"], X, cam["size"])[0]
    return uv if uv[0, 0] < uv[1, 0] else uv[[1, 0, 3, 2]]


def straight(im, uv, w, h):
    return cv2.warpPerspective(im, cv2.getPerspectiveTransform(uv.astype("f4"), np.array([[0, 0], [w, 0], [w, h], [0, h]], "f4")), (w, h), flags=cv2.INTER_AREA)


def ring(im, a, b):
    """Pixels between a and b feet in from the left and right edges, away from the top and bottom."""
    h, a, b = len(im), round(a * PX), round(b * PX)
    q = im[h // 6 : -h // 6]
    return np.vstack([q[:, a:b].reshape(-1, 3), q[:, -b:-a].reshape(-1, 3)])


def hexed(bgr):
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in bgr[::-1])


def outlines(d, spec, facts, sol):
    rows = []
    for name, cam in sol["cameras"].items():
        im = cv2.imread(str(d / f"{name}.png"))
        for p in expand(spec, facts, sol["boxes"]):
            if p["type"] not in ("window", "door", "fill") or p.get("hidden") or "turn" in p or p.get("px", [name])[0] != name:
                continue
            axis, _ = WALL[p["wall"]]
            if (cam["cam"][3 + axis] - p["at"]) * SIDE[p["wall"]][1] < 1:  # the camera is behind this wall
                continue
            many = [[c - p["width"] / 2, c + p["width"] / 2, *p["z"]] for c in p["centers"]] if p["type"] == "fill" else [p.get("box") or sol["boxes"].get(p["name"])]
            for b in many:
                if b:
                    cv2.polylines(im, [np.int32(corners(p, b, cam))], True, (0, 0, 255) if p["type"] == "fill" else (0, 200, 0), 2, cv2.LINE_AA)
        rows.append(im)
    if rows:
        w = max(q.shape[1] for q in rows)
        cv2.imwrite(str(d / "openings.png"), np.vstack([np.hstack([q, np.full((len(q), w - q.shape[1], 3), 255, np.uint8)]) for q in rows]))


def main(d):
    d = Path(d)
    spec, facts, sol = (json.load(open(d / f)) for f in ("spec.json", "facts.json", "solved.json"))
    K = pickle.load(open(d / "parts.pkl", "rb"))
    outlines(d, spec, facts, sol)
    photos, drawn, cells, seen = {}, {}, [], {}
    glass = np.array([int(K["colors"]["glass"][i : i + 2], 16) for i in (5, 3, 1)], float)
    for p in expand(spec, facts, sol["boxes"]):
        if p["type"] != "window" or "px" not in p or p["name"] not in sol["boxes"] or p.get("hidden"):
            continue
        name, box = p["px"][0], sol["boxes"][p["name"]]
        cam = sol["cameras"][name]
        if name not in photos:
            full = d / f"{name}-full.jpg"
            photos[name] = cv2.imread(str(full if full.exists() else d / f"{name}.png"))
            drawn[name] = raster(K["parts"], K["colors"], cam, None, tuple(cam["size"]))
        uv = corners(p, box, cam)
        w, h = round((box[1] - box[0]) * PX), round((box[3] - box[2]) * PX)
        shot = straight(photos[name], uv * photos[name].shape[1] / cam["size"][0], w, h)
        wide = np.linalg.norm(uv[1] - uv[0]) / (box[1] - box[0]) / (np.linalg.norm(uv[3] - uv[0]) / (box[3] - box[2]))
        model = straight(drawn[name], uv, w, h)
        q = model[h // 5 : -h // 5, w // 5 : -w // 5]
        shade = np.median(q.reshape(-1, 3), 0) / glass
        flat = q.std(0).max() < 3 and shade.std() > 0.03 * shade.mean()  # one plain color, and not a shade of glass
        seen[p["name"]] = dict(buried=bool(flat), facing=round(float(wide), 2), trim=hexed(np.median(ring(shot, 0.08, 0.26), 0)), frame=hexed(np.median(ring(shot, 0.40, 0.50), 0)), grid=p.get("grid", [0, 0]))
        cells.append((p["name"], shot, model, wide))
    if not cells:
        return print("no windows measured from a photo")
    good = [v for v in seen.values() if v["facing"] > 0.5] or list(seen.values())
    mid = {k: hexed(np.median([[int(v[k][i : i + 2], 16) for i in (5, 3, 1)] for v in good], 0)) for k in ("trim", "frame")}
    json.dump(dict(colors=mid, windows=seen), open(d / "windows.json", "w"), indent=1)
    H, out = 250, []
    for n, a, b, wide in cells:
        pair = [cv2.resize(q, None, fx=H / len(q), fy=H / len(q), interpolation=cv2.INTER_AREA) for q in (a, b)]
        c = np.full((H + 24, max(230, pair[0].shape[1] * 2 + 14), 3), 255, np.uint8)
        x = pair[0].shape[1]
        c[24:, :x], c[24:, x + 4 : 2 * x + 4] = pair
        cv2.putText(c, n + ("" if wide > 0.5 else " (edge-on)") + (" BURIED" if seen[n]["buried"] else ""), (2, 16), 0, 0.45, (0, 0, 160), 1, cv2.LINE_AA)
        out.append(c)
    rows, line = [], []
    for c in out + [None]:
        if c is None or sum(q.shape[1] for q in line) + c.shape[1] > 1500:
            row = np.hstack(line)
            rows.append(np.hstack([row, np.full((H + 24, max(0, 1500 - row.shape[1]), 3), 255, np.uint8)])[:, :1500])
            line = []
        if c is not None:
            line.append(c)
    cv2.imwrite(str(d / "windows.png"), np.vstack(rows))
    hid = [n for n, v in seen.items() if v["buried"]]
    if hid:
        print("buried in a wall, not visible in the model:", ", ".join(hid))
    print(f"windows.png: {len(cells)} windows, photo left, model right. Measured trim {mid['trim']}, frame {mid['frame']}")


if __name__ == "__main__":
    main(sys.argv[1])
