#!/usr/bin/env python3
"""Build one model from building-models/work/ROW/reading.json and print what to look at.

  python apply_row.py ROW --model ID --thinking LEVEL      an AI model wrote the reading
  python apply_row.py ROW --by-hand                        a person did

Run it again after every change to the reading. No network.
"""
import json
import pickle
import subprocess
import sys
import tempfile
from pathlib import Path

from common import KIT, WORK, flat_things

LISTS = ("notes", "unresolved")  # later steps need lists


def run(*args):
    r = subprocess.run([sys.executable, *map(str, args)], capture_output=True, text=True)
    text = (r.stdout + r.stderr).strip()
    if r.returncode:
        sys.exit(f"Stopped:\n{text[-1800:]}")
    return text


def twice(d, solved):
    """Pairs of openings read from different photos that land on each other in world space."""
    import numpy as np
    from shorthand import expand

    out = {"front": (-1, 0), "back": (1, 0), "left": (0, 1), "right": (0, -1)}

    def world(p, box):
        u = (box[0] + box[1]) / 2
        if "turn" in p:
            a = np.radians(p["turn"][2])
            c, s = np.cos(a), np.sin(a)
            nx, ny = out[p["wall"]]
            n = (c * nx - s * ny, s * nx + c * ny)
            at = p.get("at", 0)
            lx, ly = (at, u) if p["wall"] in ("front", "back") else (u, at)
            return n, (p["turn"][0] + c * lx - s * ly, p["turn"][1] + s * lx + c * ly)
        at = p["at"]
        return out[p["wall"]], ((at, u) if p["wall"] in ("front", "back") else (u, at))

    spec, facts = (json.loads((d / n).read_text()) for n in ("spec.json", "facts.json"))
    seen = [p for p in expand(spec, facts, solved["boxes"]) if "px" in p and p["name"] in solved["boxes"] and not p.get("hidden")]
    for i, p in enumerate(seen):
        np_v, cp = world(p, solved["boxes"][p["name"]])
        for q in seen[i + 1 :]:
            if p["px"][0] == q["px"][0]:
                continue
            nq_v, cq = world(q, solved["boxes"][q["name"]])
            if np_v[0] * nq_v[0] + np_v[1] * nq_v[1] < 0.8 or np.hypot(cp[0] - cq[0], cp[1] - cq[1]) > 2.5:
                continue
            (a0, a1, b0, b1), (c0, c1, d0, d1) = solved["boxes"][p["name"]], solved["boxes"][q["name"]]
            both = max(0, min(a1, c1) - max(a0, c0)) * max(0, min(b1, d1) - max(b0, d0))
            if both > 0.3 * min((a1 - a0) * (b1 - b0), (c1 - c0) * (d1 - d0)):
                yield p["name"], q["name"]


def moved(d, solved, least=0.35):
    """Openings that ended up in another place than their mark, in feet along the wall. The kit moves sides to
    nearby edges, which can be a reflection or a sash, and limits windows on steep walls to 2.4 to 3.1 ft wide."""
    from shorthand import expand
    from solve import WALL, back, wall_camera

    spec, facts = (json.loads((d / n).read_text()) for n in ("spec.json", "facts.json"))
    for p in expand(spec, facts, solved["boxes"]):
        cam, now = solved["cameras"].get(p["px"][0]) if "px" in p else None, solved["boxes"].get(p["name"])
        if not cam or not now or p.get("hidden") or "turn" in p or len(p["px"]) != 5:
            continue
        fx, run = WALL[p["wall"]]
        (a, b) = (back(wall_camera(cam["cam"], p), uv, fx, p["at"], cam["size"]) for uv in (p["px"][1:3], p["px"][3:5]))
        mark = [min(a[run], b[run]), max(a[run], b[run]), min(a[2], b[2]), max(a[2], b[2])]
        if max(abs(n - m) for n, m in zip(now, mark)) >= least:
            yield p["name"], [round(float(v), 1) for v in (mark[1] - mark[0], mark[3] - mark[2], now[1] - now[0], now[3] - now[2])]


def tiny(d, solved):
    """Openings that were dropped because they are too small, not because they missed the wall."""
    from shorthand import expand

    spec, facts = (json.loads((d / n).read_text()) for n in ("spec.json", "facts.json"))
    kept = {p["name"] for p in expand(spec, facts, solved["boxes"])}
    for name, (u0, u1, z0, z1) in solved["boxes"].items():
        if name not in kept and "outline" not in name and (u1 - u0 <= 0.6 or z1 - z0 <= 1):
            yield name, (round(u1 - u0, 1), round(z1 - z0, 1))


def layered(d):
    """Panes drawn over each other on one wall, as (first, second, feet wide, feet tall). Two copies in one place flicker."""
    import numpy as np
    from close_review import pane_overlaps
    from walk_details import pane

    glass = [(n, V, F) for n, m, _, V, F in pickle.loads((d / "parts.pkl").read_bytes())["parts"] if m == "glass"]
    middle = np.mean([V[:, :2].mean(0) for _, V, _ in glass], axis=0) if glass else None
    flat = [(n, p) for n, V, F in glass if (p := pane(V, F, middle))]
    data = np.array([p for _, p in flat], "<f4").tobytes()
    for o in pane_overlaps(data, len(flat)):
        a, b = (flat[i][0].removesuffix(" glass") for i in o["panes"])
        yield a, b, o["width_ft"], o["height_ft"]


def unmodeled(d, least=12):
    """Patches of laser roof with no model under them: decks, ells and porches, or a part torn down since."""
    import numpy as np
    import shapely
    from check import top
    from shapely.geometry import Polygon

    facts, P = json.loads((d / "facts.json").read_text()), np.load(d / "points.npy")
    parts = [p for p in pickle.loads((d / "parts.pkl").read_bytes())["parts"] if p[1] != "ground"]
    here, beside = (shapely.union_all([Polygon(r).buffer(0) for r in rings] or [Polygon()]) for rings in (facts["footprint"], facts["around"]["neighbors"]))
    near = shapely.contains_xy(here.buffer(8).difference(beside.buffer(1.5)), P[:, 0], P[:, 1])
    P = P[near & (P[:, 3] == 6) & (P[:, 4] == 1) & (P[:, 2] > 6)]
    for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):  # an eave a foot short is not a missing part
        if len(P):
            P = P[~np.isfinite(np.max([top(V, F, P[:, :2] + [dx, dy]) for *_, V, F in parts], axis=0))]
    cells = {}
    for i, c in enumerate(np.floor(P[:, :2] / 2).astype(int)):
        cells.setdefault((int(c[0]), int(c[1])), []).append(i)
    found = []
    while cells:
        todo, group = [next(iter(cells))], []
        while todo:
            x, y = todo.pop()
            if (x, y) in cells:
                group += cells.pop((x, y))
                todo += [(x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        if len(group) >= least:
            found.append(P[group])
    return sorted(found, key=len, reverse=True)[:4]


def standing(d, least=8):
    """Flat-topped things the laser saw on a roof that the model lacks, or has much too small, as (points, share covered)."""
    import numpy as np
    import shapely
    from check import top
    from shapely.geometry import Polygon

    facts, P = json.loads((d / "facts.json").read_text()), np.load(d / "points.npy")
    parts = [p for p in pickle.loads((d / "parts.pkl").read_bytes())["parts"] if p[1] != "ground"]
    here = shapely.union_all([Polygon(r).buffer(0) for r in facts["footprint"]])
    P = P[(P[:, 4] == 1) & ~np.isin(P[:, 3], (2, 7, 18)) & shapely.contains_xy(here, P[:, 0], P[:, 1])]
    if not len(P):
        return
    big = [(V, F) for *_, V, F in parts if np.ptp(V[:, 0]) * np.ptp(V[:, 1]) > 60]
    roof = np.max([top(V, F, P[:, :2]) for V, F in big] or [np.full(len(P), -np.inf)], axis=0)
    for q in flat_things(P[:, :4], roof, least):
        z, whole = np.median(q[:, 2]), shapely.MultiPoint(q[:, :2]).convex_hull
        tall = [shapely.MultiPoint(V[:, :2]).convex_hull.buffer(0.2) for *_, V, _ in parts if abs(V[:, 2].max() - z) < 1.5]
        have = shapely.union_all(tall or [Polygon()]).intersection(whole).area / max(whole.area, 0.01)
        if have < 0.5:
            yield q, have


def main(row, *flags):
    from sheet import shown

    d = WORK / row
    f = d / "reading.json"
    if not d.exists():
        sys.exit(f"building-models/work/{row} is not there. Run prepare.py {row} first")
    if not f.exists():
        sys.exit(f"Write {f} first")
    try:
        reading = json.loads(f.read_text())
    except ValueError as e:
        sys.exit(f"reading.json is not valid JSON: {e}")
    if list(reading) == [row]:
        sys.exit("reading.json holds the reading itself. Take off the row number around it")
    if reading.get("skip"):
        sys.exit(f"The reading says skip: {reading['skip']}")
    for k in LISTS:
        if isinstance(reading.get(k), str):
            reading[k] = [reading[k]]
    with tempfile.TemporaryDirectory() as t:
        wrapped = Path(t) / "readings.json"
        wrapped.write_text(json.dumps({row: reading}))
        applied = run(KIT / "apply.py", wrapped, *flags)
    built = run(KIT / "model.py", "finish", d)
    print(run(KIT / "review.py", d, "--quick"))
    say = ("loose pieces", "ouches nothing", "Not watertight", "near x", "off the wall", "renamed to fit")
    print("\n".join(line for line in built.splitlines() if any(s in line for s in say)))
    print("\n".join(line for line in applied.splitlines() if line.startswith("LOOK")))
    solved, facts = (json.loads((d / n).read_text()) for n in ("solved.json", "facts.json"))
    for a, b in twice(d, solved):
        print(f"LOOK: {a} and {b} are the same place, seen in two photos. Keep the one that shows it best")
    for name, (w, h, w1, h1) in moved(d, solved):
        print(f"LOOK: the kit changed {name}. Your mark is {w} by {h} ft, the model has {w1} by {h1} ft, or it sits elsewhere. Compare openings.png with the whole frame. See 'Keep a window box' in review.md")
    for a, b, w, h in layered(d):
        print(f"LOOK: the glass of {a} and {b} overlaps by {w:.1f} by {h:.1f} ft on one wall. If one is a guess, put its wall in blank. If both are in the photo, correct their edges")
    for q in unmodeled(d):
        (x0, y0), (x1, y1) = q[:, :2].min(0), q[:, :2].max(0)
        print(f"LOOK: the laser has {len(q)} roof points at about {sorted(q[:, 2])[len(q) // 2]:.0f} ft with no model under them, x {x0:.0f} to {x1:.0f}, y {y0:.0f} to {y1:.0f}. Model that part, or say in unresolved why not")
    found = sorted(standing(d), key=lambda t: -len(t[0]))
    if found[4:]:
        print(f"LOOK: the laser has {len(found)} things standing on the roof that the model lacks. The largest four:")
    for q, have in found[:4]:
        (x0, y0), (x1, y1) = q[:, :2].min(0), q[:, :2].max(0)
        from laser import labels as laser_labels

        print(f"LOOK: the laser has {len(q)} points ({laser_labels(q)}) with a flat top at about {sorted(q[:, 2])[len(q) // 2]:.1f} ft, standing on the roof at x {x0:.1f} to {x1:.1f}, y {y0:.1f} to {y1:.1f}. The model covers {have:.0%} of it. Is it a chimney, a hatch or a vent?")
    for name, (w, h) in tiny(d, solved):
        print(f"LOOK: {name} is {w} by {h} ft, too small for openings, so it was left out. The camera isn't at fault. See 'Small lights' in parts.md")
    sizes = {p["file"][:-4]: p["size"] for p in facts["photos"]}
    if not solved["cameras"]:
        print("LOOK: no camera was solved. Add marks or edges")
    for name, c in solved["cameras"].items():
        print(f"{name}: 1 read.png pixel = {1 / shown(*sizes[name]):.3f} {name}.png pixels")
        lo, hi = c.get("eye_range") or (1, 12)
        if not lo <= c["eye_ft"] <= hi:
            print(f"LOOK: the camera is {c['eye_ft']:g} ft above the ground, not {lo:g} to {hi:g}. A mark is probably on the wrong corner")


if __name__ == "__main__":
    main(*sys.argv[1:]) if len(sys.argv) > 2 else sys.exit(__doc__)
