"""Check the bodies of Walk's illustrative parked cars against the parking study.

Run python3 walk/curb-clearance.py after rebuilding traffic/data.json. The compact
table is bundled into the existing extras pack. Neither map gains a new request.
"""
from collections import Counter
from pathlib import Path
import argparse
import base64
import hashlib
import json
import math
import sys

import numpy as np
from shapely import Point, Polygon, STRtree

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "parking")]
from parking.build import City, HYDRANT, runs, table
from parking.spots import Curbs

TRAFFIC = ROOT / "traffic/data.json"
AVENUE = ROOT / "walk/avenue-life.json"
OUTPUT = ROOT / "viewer/curb-clearance.json"
SHIFTS = (0, 2, -2, 4, -4, 6, -6)
ORIGIN = 761000, 2963000  # local US survey feet in EPSG:2249


def room_at_curb(city):
    """Feet of continuous unobstructed curb either way, measured at one-foot stations."""
    room = np.zeros(city.edge.shape, dtype=np.int32)
    for n, (r, k) in enumerate(city.index):
        # Use the study's central corner and crosswalk buffers and the same
        # exclusions for curb cuts, hydrants, bus stops and missing curb.
        clear = ~np.logical_or.reduce(city.clear(n, 20, 5)) & city.in_city[r, k]
        clear &= ((city.yes[r, k] & ~city.taken[r, k]) | city.stall_mask["In Service"][r, k])
        for a, b in runs(clear):
            i = np.arange(a, b)
            room[r[i], k[i]] = np.minimum(i - a, b - 1 - i)
    return room


def position(flat, distance, off):
    """The same centerline segment and right-hand offset as Walk's beside()."""
    for i in range(2, len(flat), 2):
        ax, ay = flat[i - 2] / 10, flat[i - 1] / 10
        dx, dy = flat[i] / 10 - ax, flat[i + 1] / 10 - ay
        length = math.hypot(dx, dy)
        if distance <= length or i == len(flat) - 2:
            dx, dy = dx / (length or 1), dy / (length or 1)
            return ax + distance * dx + off * dy, ay + distance * dy - off * dx, dx, dy
        distance -= length


def check_slot(city, room, curbs, avenue, hydrants, street, flat, distance, off):
    x, y, dx, dy = position(flat, distance, off)
    if len(avenue.query(Point(x, y), predicate="dwithin", distance=23)):
        return 0, "Mass Ave vehicle"
    side = 1 if off > 0 else -1
    u, v = dy * side, -dx * side
    near = city.nearest(x + ORIGIN[0] + 4 * u, y + ORIGIN[1] + 4 * v, 15)
    if not near:
        return 0, "unmatched curb"
    row, edge, _ = near
    if city.segments[city.segment[row]][0]["Street"] != street or city.out[row, edge] @ [u, v] < .8:
        return 0, "other curb"
    span = room[row, edge]

    def fits(half):
        # Include the full range of the seeded position variation.
        body = Polygon([(x + dx * a + dy * b, y + dy * a - dx * b)
                        for a, b in ((half, 3.5), (half, -3.5), (-half, -3.5), (-half, 3.5))])
        # A hydrant near a corner can be assigned to a different curb.
        return (curbs.pavement.contains(body)
                and not len(hydrants.query(body, predicate="dwithin", distance=HYDRANT))
                and not len(curbs.raised.query(body, predicate="intersects"))
                and not len(curbs.ink.query(body, predicate="intersects"))
                and not any(curbs.streets[i] != street for i in curbs.street_tree.query(body, predicate="dwithin", distance=6)))

    if span < 9:
        return 0, "too little continuous curb"
    if not fits(8.5):
        return 0, "pavement, bike paint, side street or hydrant"
    if span >= 11 and fits(10.5):
        return 2, "car or van"
    return 1, "car only"


def build():
    city = City()
    room, curbs = room_at_curb(city), Curbs()
    cars = json.loads(AVENUE.read_bytes())["cars"]
    avenue = STRtree([Point(x, y) for x, y, *_ in cars])
    hydrants = STRtree([Point(float(r["x"]) - ORIGIN[0], float(r["y"]) - ORIGIN[1]) for r in table("hydrants.csv")])
    traffic = json.loads(TRAFFIC.read_bytes())
    slots, tally, shifts = [], Counter(), Counter()
    for row in traffic["streets"]:
        flat = row[7]
        length = sum(math.hypot(flat[i] - flat[i - 2], flat[i + 1] - flat[i - 1]) / 10 for i in range(2, len(flat), 2))
        for d, off in zip(row[11][::2], row[11][1::2]):
            # Uniform estimates can straddle a driveway even with enough
            # curb nearby. Try the smallest correction, up to six feet.
            code, reason = 0, "endpoint"
            for i, delta in enumerate(SHIFTS):
                if not 12 < d + delta < length - 12:
                    continue
                flag, reason = check_slot(city, room, curbs, avenue, hydrants, row[0], flat, d + delta, off)
                if flag:
                    code = 2 * i + flag
                    shifts[abs(delta)] += 1
                    break
            slots.append(code)
            tally[reason] += 1
    print(len(slots), "traffic spaces", dict(tally), "adjustments in feet", dict(shifts))
    # Four bits per space in row order. Zero is blocked. Otherwise the
    # position in the list of corrections is followed by a car/van choice.
    pairs = zip(slots[::2], (slots + [0])[1::2])
    bits = base64.b64encode(bytes(a + 16 * b for a, b in pairs)).decode("ascii")
    return dict(traffic=hashlib.sha256(TRAFFIC.read_bytes()).hexdigest(), avenue=hashlib.sha256(AVENUE.read_bytes()).hexdigest(),
                spaces=len(slots), shifts=SHIFTS, bits=bits)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    result = json.dumps(build(), separators=(",", ":")) + "\n"
    if args.check:
        if OUTPUT.read_text() != result:
            raise SystemExit("Rebuild viewer/curb-clearance.json with python3 walk/curb-clearance.py")
    else:
        OUTPUT.write_text(result, newline="\n")
