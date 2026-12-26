#!/usr/bin/env python3
"""Judge a photo reading without knowing the answer, so a cheap model can go first and a better one only when needed. No AI.

  python gate.py building-models/work/9544 [...]      after solve.py and build.py; writes gate.json, prints pass or the reasons

outline: do the model's roof and wall edges land on real edges in the photo? The camera comes from a few marked corners,
         so the rest of the outline is an independent test. 0.5 is chance, 1 is perfect.
boxes:   the same for the sides of each window and door box.
"""

import json, pickle, sys
from pathlib import Path
import cv2, numpy as np
from look import raster
from shorthand import expand

OFF = [o for o in range(-60, 61, 6) if abs(o) > 11]


def slope(im):
    g = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 1.6).astype(np.float32)
    return cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)


def rank(G, p, n, reach=4, off=OFF):
    """How often the photo's edge at p, across direction n, beats the same line moved sideways."""

    def at(o):
        best = 0
        for k in range(-reach, reach + 1, 2):
            q = (p + n * (o + k)).astype(np.float32)
            gx, gy = (cv2.remap(g, q[:, 0], q[:, 1], cv2.INTER_LINEAR, borderValue=0).ravel() for g in G)
            best = np.maximum(best, abs(gx * n[:, 0] + gy * n[:, 1]))
        return best

    here = at(0)
    return np.mean([here > at(o) for o in off], axis=0)


def outline(d, G, size, cam):
    K = pickle.load(open(d / "parts.pkl", "rb"))
    P = [p for p in K["parts"] if p[1] != "ground"]
    im = raster(P, K["colors"], cam, None, size)
    m = (np.any(im != (244, 240, 236), axis=2)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9)))
    C, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not C:
        return None
    c = max(C, key=len)[:, 0].astype(float)
    t = np.roll(c, -9, 0) - np.roll(c, 9, 0)
    n = np.c_[t[:, 1], -t[:, 0]] / (np.hypot(*t.T)[:, None] + 1e-9)
    y0, y1 = c[:, 1].min(), c[:, 1].max()
    inside = (c[:, 0] > 20) & (c[:, 0] < size[0] - 20) & (c[:, 1] > 20) & (c[:, 1] < y0 + 0.6 * (y1 - y0))  # cars and shrubs hide the foot
    c, n = c[inside][::5], n[inside][::5]
    k = max(size) / 1600
    return float(rank(G, c, n, round(10 * k), [o * k for o in (-100, -75, -50, -28, 28, 50, 75, 100)]).mean()) if len(c) > 20 else None


def main(d):
    d = Path(d)
    spec, facts, sol = (json.load(open(d / f)) for f in ("spec.json", "facts.json", "solved.json"))
    out, why = {}, []
    if not sol["cameras"]:
        why.append("no camera")
    for name, cam in sol["cameras"].items():
        im = cv2.imread(str(d / f"{name}.png"))
        G, W = slope(im), im.shape[1]
        out["corner_px"] = round(cam["median_px"] * 1600 / max(im.shape), 1)
        s = outline(d, G, (W, im.shape[0]), cam)
        out["outline"] = s and round(s, 2)
        parts = expand(spec, facts)
        B = [p["px"][1:] for p in parts if "px" in p and not p.get("hidden")]
        r = []
        for u0, v0, u1, v1 in B:
            for a, b, n in (((u0, v0), (u0, v1), (1, 0)), ((u1, v0), (u1, v1), (1, 0)), ((u0, v0), (u1, v0), (0, 1)), ((u0, v1), (u1, v1), (0, 1))):
                t = np.linspace(0.1, 0.9, 15)[:, None]
                r.append(rank(G, np.array(a) * (1 - t) + np.array(b) * t, np.tile(np.array(n, float), (15, 1))).mean())
        out["openings"], out["boxes"] = len(B), round(float(np.mean(r)), 2) if r else None
        kept = {p["name"]: p for p in expand(spec, facts, sol["boxes"])}
        real = [p for p in parts if "px" in p and not p.get("hidden")]
        lost = [p["name"] for p in real if p["name"] not in kept]
        odd = []
        for p in real:
            if p["name"] in kept and p["type"] == "window":
                u0, u1, z0, z1 = sol["boxes"][p["name"]]
                k = p.get("panes", 1)
                w = (u1 - u0) / (k if np.ndim(k) == 0 else len(k))
                if not (1.2 < w < 6 and 1.3 < z1 - z0 < 8.5):
                    odd.append(p["name"])
        out["off_the_wall"], out["odd_size"] = lost, odd
        low = np.load(d / "points.npy")
        low = low[low[:, 3] == 2]
        for p in real:  # roof corners alone can fit a camera that is feet off at the ground: doors show it
            if p["type"] == "door" and p["name"] in kept:
                u0, u1, z0, z1 = sol["boxes"][p["name"]]
                axis = 0 if p["wall"] in ("front", "back") else 1
                at = [p["at"], (u0 + u1) / 2][:: 1 if axis == 0 else -1]
                sill = z0 - float(np.median(low[np.argsort(np.hypot(*(low[:, :2] - at).T))[:15], 2]))
                out["door_ft"], out["sill_ft"] = round(z1 - z0, 1), round(sill, 1)
                if not 5.8 < z1 - z0 < 8.8:
                    why.append(f"a door {z1 - z0:.1f} ft tall")
                if not -0.4 < sill < 7:
                    why.append(f"a door sill {sill:.1f} ft above the ground")
        if out["corner_px"] > 20:
            why.append(f"corners miss by {out['corner_px']} px")
        if s is not None and s < 0.58:
            why.append("outline does not match the photo")
        if len(B) < 3:
            why.append("almost no openings read")
        elif out["boxes"] < 0.60:
            why.append("window boxes do not sit on edges in the photo")
        if len(lost) + len(odd) > max(1, 0.2 * len(B)):
            why.append(f"{len(lost)} openings off the wall, {len(odd)} an odd size")
        if (d / "windows.json").exists():
            out["buried"] = [n for n, v in json.load(open(d / "windows.json"))["windows"].items() if v["buried"]]
            if out["buried"]:
                why.append(f"{len(out['buried'])} windows buried in a wall")
    if (d / "check.json").exists():  # a photo cannot show most of the roof, the laser can
        out["roof_ft"] = json.load(open(d / "check.json"))["model"]["median_ft"]
        if out["roof_ft"] > 0.5:
            why.append(f"roof is {out['roof_ft']} ft off the laser")
    out["pass"], out["why"] = not why, why
    json.dump(out, open(d / "gate.json", "w"), indent=1)
    print(d.name, "pass" if not why else "ESCALATE: " + "; ".join(why), {k: v if not isinstance(v, list) else len(v) for k, v in out.items() if k not in ("pass", "why")})


if __name__ == "__main__":
    for d in sys.argv[1:]:
        main(d)
