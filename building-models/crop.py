#!/usr/bin/env python3
"""Optional. Zoom into a photo with a pixel grid, to read corners accurately.   python crop.py building-models/work/9544 photo-0 440 440 800 800"""

import sys
from pathlib import Path
import cv2

d = Path(sys.argv[1])
n = sys.argv[2]
x0, y0, x1, y1 = map(int, sys.argv[3:7])
im = cv2.imread(str(d / f"{n}-full.jpg"))
k = max(im.shape[:2]) / 1600
c = im[int(y0 * k) : int(y1 * k), int(x0 * k) : int(x1 * k)]
s = 1100 / (x1 - x0)
c = cv2.resize(c, (1100, int((y1 - y0) * s)), interpolation=cv2.INTER_AREA)
step = 20 if x1 - x0 <= 500 else 50
for v in range(-(-x0 // step) * step, x1, step):
    X = int((v - x0) * s)
    cv2.line(c, (X, 0), (X, c.shape[0]), (0, 255, 255) if v % 100 else (0, 0, 255), 1)
    cv2.putText(c, str(v), (X + 2, 11), 0, 0.4, (0, 0, 255), 1)
for v in range(-(-y0 // step) * step, y1, step):
    Y = int((v - y0) * s)
    cv2.line(c, (0, Y), (1100, Y), (0, 255, 255) if v % 100 else (0, 0, 255), 1)
    cv2.putText(c, str(v), (2, Y - 2), 0, 0.4, (0, 0, 255), 1)
cv2.imwrite(str(d / (sys.argv[7] if len(sys.argv) > 7 else "crop.png")), c)
