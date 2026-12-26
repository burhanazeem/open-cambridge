#!/usr/bin/env python3
"""Step 4. Merge photo readings into the drafted specs. No AI.

  python apply.py readings.json --model ID --thinking LEVEL    (or --by-hand)

readings.json: {"9544": {"material": "brick", "colors": {...}, "marks": [[u, v, "A.fl"], ...], ...}}

Pixels are read off read.png. Keys: material, roof (material names), colors, photo, marks, edges, openings, windows, paint, porches, bays, dormers, blank, notes, unresolved,
drop (part names to remove), set ({part: {field: value}}), parts (extra parts). SPEC.md explains them.
"""

import json, sys
from pathlib import Path
import made
from sheet import shown

WORK = Path(__file__).resolve().parent / "work"


def to_photo(r, k):
    """Readings are in read.png pixels. Convert every pixel to photo pixels."""
    for m in r.get("marks", []):  # [u, v, "A.fl"] or [u, v, x, y, z]
        m[:2] = [round(v * k) for v in m[:2]]
    for e in r.get("edges", []):
        e[:4] = [round(v * k) for v in e[:4]]
    for o in r.get("openings", []):
        for kind in ("px", "door"):
            o[kind] = [[round(v * k) for v in q] for q in o.get(kind, [])]
    for o in r.get("bays", []) + r.get("dormers", []):
        o["px"] = [round(v * k) for v in o["px"]]
    return r


def apply(spec, r):
    spec["parts"] = [p for p in spec["parts"] if p["name"] not in r.get("drop", [])]
    for p in spec["parts"]:
        if p["type"] == "mass":
            p["material"], p["roof"] = r.get("material", p.get("material")), r.get("roof", p.get("roof", "roof"))
        p.update(r.get("set", {}).get(p["name"], {}))
    have = {p["name"] for p in r.get("parts", [])}
    spec["parts"] = [p for p in spec["parts"] if p["name"] not in have] + r.get("parts", [])
    if r.get("marks"):
        spec["photos"] = {r.get("photo", "photo-0"): dict(marks=r["marks"], edges=r.get("edges", []))}
    for k in ("colors", "openings", "porches", "bays", "dormers", "windows", "paint", "blank", "stoop", "notes", "unresolved"):
        if k in r:
            spec[k] = r[k]
    spec["fill"] = r.get("fill", True)
    return spec


if __name__ == "__main__":
    who, args = made.flags(sys.argv[1:])
    if not who:
        sys.exit(made.WHO)
    for row, r in json.load(open(args[0])).items():
        if args[1:] and row not in args[1:]:
            continue
        f = WORK / row / "spec.json"
        size = next(p["size"] for p in json.load(open(WORK / row / "facts.json"))["photos"] if p["file"] == r.get("photo", "photo-0") + ".png")
        r = to_photo(r, 1 / shown(*size))
        f.write_text(json.dumps(apply(json.load(open(f)), r), indent=1))
        made.wrote(WORK / row, who)
