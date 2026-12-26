#!/usr/bin/env python3
"""Optional. Draw slices through the laser points where the survey table is unclear. No AI.

python section.py building-models/work/9544 x:-18:-10 y:-25:-17      (up to 9 slices)
"""

import sys
from pathlib import Path
import numpy as np
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

d = Path(sys.argv[1])
P = np.load(d / "points.npy")
P = P[P[:, 3] != 2]
cuts = [(c[0], *map(float, c[2:].split(":"))) for c in sys.argv[2:11]]
b = P[P[:, 3] == 6]
k = int(np.ceil(len(cuts) / 3))
fig, ax = plt.subplots(k, min(3, len(cuts)), figsize=(7 * min(3, len(cuts)), 5 * k), squeeze=False)
for a in ax.ravel()[len(cuts) :]:
    a.axis("off")
for a, (n, lo, hi) in zip(ax.ravel(), cuts):
    i = "xy".index(n)
    m = (P[:, i] > lo) & (P[:, i] < hi)
    a.scatter(P[m, 1 - i], P[m, 2], s=5, c=np.where(P[m, 3] == 6, "#c33", "#9b9"))
    a.set_title(f"{n} from {lo:g} to {hi:g}   across: {'xy'[1 - i]}")
    a.set_aspect("equal")
    a.grid(alpha=0.4)
    a.set_xlim(-48, 48)
    a.set_ylim(-8, 55)
    a.set_xticks(range(-45, 46, 5))
    a.set_yticks(range(-5, 56, 5))
    a.tick_params(labelsize=7)
plt.tight_layout()
plt.savefig(d / "sections.png", dpi=60)
