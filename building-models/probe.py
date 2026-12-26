#!/usr/bin/env python3
"""Optional. Convert photo pixels to feet on a plane.   python probe.py building-models/work/9544 photo-0 y=25 671,793 596,785"""

import json, sys
from solve import back

d, ph, pl, *pts = sys.argv[1:]
c = json.load(open(f"{d}/solved.json"))["cameras"][ph]
for q in pts:
    print(
        q,
        "->",
        back(c["cam"], [float(v) for v in q.split(",")], "xyz".index(pl[0]), float(pl[2:]), c["size"])
        .round(1)
        .tolist(),
    )
