#!/usr/bin/env python3
"""Step 3b. One picture to read a photo from: the photo with a pixel grid, beside a plan with every named corner. No AI.

  python sheet.py building-models/work/9544 [photo-0]        writes read.png
"""

import io, json, sys
from pathlib import Path
import matplotlib

matplotlib.use("Agg")
import cv2, matplotlib.pyplot as plt, numpy as np


def shown(W, H):
    """The sheet's zoom. Readings use the sheet's own pixels; apply.py converts them."""
    return 960 / H if H >= W else 1300 / W


def main(d, name="photo-0"):
    d = Path(d)
    spec, facts = json.load(open(d / "spec.json")), json.load(open(d / "facts.json"))
    im = cv2.imread(str(d / f"{name}.png"))
    H, W = im.shape[:2]
    s = shown(W, H)
    im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    lay = im.copy()
    for k in range(50, 1300, 50):
        c = (0, 255, 255) if k % 100 else (0, 0, 255)
        cv2.line(lay, (k, 0), (k, im.shape[0]), c, 1)
        cv2.line(lay, (0, k), (im.shape[1], k), c, 1)
    im = cv2.addWeighted(lay, 0.4, im, 0.6, 0)
    for k in range(100, 1300, 100):
        for p in ((k + 2, 12), (2, k - 3)):
            if p[0] > im.shape[1] or p[1] > im.shape[0]:
                continue
            cv2.putText(im, str(k), p, 0, 0.45, (255, 255, 255), 3)
            cv2.putText(im, str(k), p, 0, 0.45, (0, 0, 200), 1)
    fig, ax = plt.subplots(figsize=(5.6, im.shape[0] / 100), dpi=100)
    pts = np.vstack([np.array(r) for r in facts["footprint"]])
    for r in facts["footprint"]:
        ax.plot(-np.array(r)[:, 1], np.array(r)[:, 0], "k", lw=1.5)
    for r in facts["around"]["porches"]:
        ax.plot(-np.array(r)[:, 1], np.array(r)[:, 0], "m", lw=1)
    seen = {}
    for n, (x, y, z) in spec["corners"].items():
        w, k = n.split(".")
        seen.setdefault(w, []).append((x, y))
        c = plt.get_cmap("tab10")(sum(map(ord, w)) % 10)
        ax.plot(-y, x, "o", ms=3, color=c)
        if len(w) == 1 or k in ("fl", "r0"):
            ax.text(-y, x, f"{n} {z:.0f}", fontsize=7.5, color=c, ha="right" if k[-1] == "r" else "left", va="bottom" if k[0] == "f" else "top")
    for w, q in seen.items():
        q = np.array(q[:4])
        ax.fill(-q[[0, 1, 3, 2], 1], q[[0, 1, 3, 2], 0], alpha=0.12, color=plt.get_cmap("tab10")(sum(map(ord, w)) % 10))
        if len(w) == 1:
            ax.text(-q[:, 1].mean(), q[:, 0].mean(), w, fontsize=20, alpha=0.5, ha="center", va="center")
    for p in spec["parts"]:
        if p["name"].startswith("bay"):
            q = np.array(p["area"])
            ax.fill(-q[:, 1], q[:, 0], color="#d80", alpha=0.35)
            ax.text(-q[:, 1].mean(), q[:, 0].mean(), f"{p['name']}\n{p['top']:.0f}", fontsize=8, color="#a50", ha="center", va="center", weight="bold")
    ax.set_xlim(-pts[:, 1].max() - 12, -pts[:, 1].min() + 12)
    ax.set_ylim(pts[:, 0].min() - 10, pts[:, 0].max() + 8)
    ax.set_aspect("equal")
    ax.set_title(f"{facts['row']}  {facts['address']}\nstreet at the bottom, heights in ft", fontsize=9)
    ax.tick_params(labelsize=7)
    plt.tight_layout()
    b = io.BytesIO()
    fig.savefig(b)
    plt.close(fig)
    p = cv2.imdecode(np.frombuffer(b.getvalue(), np.uint8), 1)
    p = cv2.resize(p, (p.shape[1], im.shape[0]))
    cv2.imwrite(str(d / "read.png"), np.hstack([im, p]))


if __name__ == "__main__":
    main(*sys.argv[1:3])
