#!/usr/bin/env python3
"""Run the no-AI steps for many buildings at once.

  python batch.py start rows.txt          gather, survey, draft and make read.png for each target in the file
  python batch.py apply readings.json [rows] --model ID --thinking LEVEL   (or --by-hand)
                                          redraft, merge the readings (see apply.py), then finish
  python batch.py finish 9544 10683 ...   solve, build, draw, score and package; prints one line each
  python batch.py review 9544 10683 ...   one contact sheet, work/review.png: model edges on photo, before (Walk today), after
"""

import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import made

HERE = Path(__file__).resolve().parent
WORK = HERE / "work"


def run(name, *args):
    r = subprocess.run([sys.executable, str(HERE / f"{name}.py"), *map(str, args)], capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr).strip()


def start(target):
    code, text = run("gather", target, "--repo", HERE.parent, "--out", WORK)
    if code:
        return f"{target}: {text.splitlines()[-1]}"
    return draft(text.splitlines()[-1 if "->" in text.splitlines()[-1] else next(i for i, t in enumerate(text.splitlines()) if "->" in t)].split("-> ")[1].split("/")[-1])


def draft(row):
    for s in ("survey", "draft", "sheet"):
        code, text = run(s, WORK / row, *(["--force"] if s == "draft" else []))
        if code:
            return f"{row}: {s} stopped: {text.splitlines()[-1]}"
        if s == "draft":
            said = text.splitlines()[-1]
    return f"{row}: {said}"


def reading(row):
    """Fresh draft, then the photo reading, then everything else, so a corrected reading never builds on old edits."""
    said = draft(row)
    if "stopped" in said:
        return said
    code, text = run("apply", READ, row, *WHO)
    return finish(row) if code == 0 else f"{row}: apply stopped: {text.splitlines()[-1]}"


def finish(row):
    d, warn = WORK / row, ""
    for s in ("solve", "build", "look", "panes", "drape", "paint", "check", "gate", "pack"):
        code, text = run(s, d)
        if code:
            return f"{row}: {s} stopped: {text.splitlines()[-1]}"
        if s == "solve":
            cam = next((t.split("pixels: ")[1] for t in text.splitlines() if "pixels: " in t), "no camera")
        if s == "gate" and "ESCALATE" in text:
            warn += " | " + text.split(" {")[0].split(" ", 1)[1]
        if s == "build" and "loose pieces none" not in text:
            warn += " loose pieces"
        if s == "build" and "off the wall" in text:
            warn += " | " + next(t for t in text.splitlines() if "off the wall" in t)
        if s == "build" and "watertight True" not in text:
            warn += " NOT WATERTIGHT"
    c = json.load(open(d / "check.json"))
    m, w, f = c["model"], c.get("walk_today", {}), c["first_floor"]
    return f"{row}: roof {m['median_ft']} ft, {m['within_1ft']:.0%} in 1 ft (Walk {w.get('median_ft', '-')}, {w.get('within_1ft', 0):.0%}); floor {f['model_sqft']} vs {f['assessor_sqft']}; px {cam}{warn}"


def review(rows):
    import cv2, numpy as np

    cells = []
    for r in rows:
        c = cv2.imread(str(WORK / r / "compare.png"))
        b = cv2.imread(str(WORK / r / "before-after.png"))
        w = np.full((450, 1230, 3), 255, np.uint8)
        if c is not None:
            o = c[:, c.shape[1] // 3 : c.shape[1] * 2 // 3]
            k = min(396 / o.shape[1], 450 / o.shape[0])
            o = cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            w[: o.shape[0], : o.shape[1]] = o
        if b is not None:  # first column is the view from the front left; top row is Walk today
            H, W = b.shape[0] // 2, b.shape[1] // 4
            for i, label in enumerate(("before (Walk Geometry)", "after")):
                v = cv2.resize(b[H * i : H * (i + 1), W // 8 : W - W // 8], (412, 392), interpolation=cv2.INTER_AREA)
                x = 400 + i * 415
                w[: v.shape[0], x : x + v.shape[1]] = v
                cv2.putText(w, label, (x + 6, 414), 0, 0.55, (40, 40, 40), 1, cv2.LINE_AA)
        cv2.rectangle(w, (0, 0), (80, 24), (255, 255, 255), -1)
        cv2.putText(w, r, (4, 18), 0, 0.6, (0, 0, 200), 2)
        cells.append(w)
    if len(cells) % 2:
        cells.append(np.full_like(cells[0], 255))
    cv2.imwrite(str(WORK / "review.png"), np.vstack([np.hstack(cells[i : i + 2]) for i in range(0, len(cells), 2)]))
    print(WORK / "review.png")


if __name__ == "__main__":
    what, args = sys.argv[1], sys.argv[2:]
    if what == "review":
        review(args)
    else:
        if what == "start":
            args = [t.strip() for t in open(args[0]) if t.strip()]
        if what == "apply":
            who, rest = made.flags(args)
            if not who:
                sys.exit(made.WHO)
            WHO = [a for a in args if a not in rest]
            READ, args = rest[0], rest[1:] or list(json.load(open(rest[0])))
        with ThreadPoolExecutor(5) as ex:
            for line in ex.map(dict(start=start, draft=draft, finish=finish, apply=reading)[what], args):
                print(line, flush=True)
