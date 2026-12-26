#!/usr/bin/env python3
"""Model a Cambridge building from public records. Two commands, with one human or AI step between them.

python building-models/model.py start https://www.cambridgema.gov/propertydatabase/20144
      gathers photos, sketch, laser and footprint, measures the roof, drafts spec.json
(read the photo into readings.json, see READING.md, then: batch.py apply readings.json --model ID --thinking LEVEL. Or edit spec.json by hand, see SPEC.md)
python building-models/model.py finish building-models/work/9544
      solves the photo camera, builds the GLB, draws comparisons, scores against the laser, packages
python building-models/model.py save building-models/work/9544 [--model ID --thinking LEVEL | --by-hand]
      (the flags say who wrote or changed spec.json, if apply did not already record it)
      writes building-models/specs/9544.json, the small file to share in a pull request
python building-models/model.py rebuild building-models/specs/9544.json
      gathers the sources again and rebuilds the model from a shared file
"""

import json, subprocess, sys, time
from pathlib import Path
import made

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
WORK = HERE / "work"


def step(name, *args):
    t = time.time()
    r = subprocess.run([sys.executable, str(HERE / f"{name}.py"), *map(str, args)])
    if r.returncode:
        sys.exit(f"{name}.py stopped; fix the message above and run again.")
    print(f"[{name} {time.time() - t:.1f} s]\n", flush=True)


def newest(before):
    return next(
        p
        for p in sorted(WORK.iterdir(), key=lambda p: -p.stat().st_mtime)
        if (p / "facts.json").exists() and (p / "facts.json").stat().st_mtime >= before
    )


def start(target):
    WORK.mkdir(exist_ok=True)
    t = time.time() - 1
    step("gather", target, "--repo", REPO, "--out", WORK)
    d = newest(t)
    step("survey", d)
    step("draft", d)
    step("sheet", d)
    print(f"Next: read {d}/read.png as READING.md explains, or edit {d}/spec.json by hand")
    return d


def finish(d):
    for s in ("solve", "build", "look", "panes", "drape", "paint", "check", "gate", "pack"):
        step(s, d)
    print(f"Review {d}/drape.png, {d}/paint.png, {d}/windows.png, {d}/compare.png and {d}/views.png")


def main(a):
    who, a = made.flags(a)
    if len(a) < 2 or a[0] not in ("start", "finish", "save", "rebuild"):
        sys.exit(__doc__)
    if a[0] == "start":
        start(a[1])
    elif a[0] == "finish":
        finish(Path(a[1]))
    elif a[0] == "save":
        import pack

        made.sign(Path(a[1]), who)
        r = pack.record(Path(a[1]))
        for p in made.problems(r):
            print("Before sharing:", p)
        f = HERE / "specs" / f"{r['row']}.json"
        f.parent.mkdir(exist_ok=True)
        f.write_text(json.dumps(r, indent=1) + "\n")
        print(f"{f}: {f.stat().st_size // 1024} KB, no photos inside")
    else:
        r = json.load(open(a[1]))
        d = WORK / str(r["row"])
        WORK.mkdir(exist_ok=True)
        if (d / "spec.json").exists() and json.load(open(d / "spec.json")) != r["spec"]:
            sys.exit(f"{d}/spec.json has different local edits. Move it first.")
        step("gather", f"row:{r['row']}", "--repo", REPO, "--out", WORK)
        (d / "spec.json").write_text(json.dumps(r["spec"], indent=1))
        made.restore(d, r["made_with"])
        step("survey", d)
        finish(d)


if __name__ == "__main__":
    main(sys.argv[1:])
