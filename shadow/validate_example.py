"""Independently calculate the hypothetical 225 Broadway / Market Street Park example.

Run python3.13 shadow/validate_example.py [--daily | --compare | --fine] with
the repository requirements and ephem==4.2.1. This reads the original municipal shapefiles,
not the application data or its solar or shadow functions. It checks a model
of flat terrain and opaque vertical prisms, not the actual building heights.
The optional comparison runs the application separately using Node 24.
"""

import argparse
from datetime import datetime, timedelta, timezone
import json
from math import cos, radians, sin, tan
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo

import ephem
import numpy as np
import shapefile
import shapely as geo


HERE = Path(__file__).resolve().parent
DATES = ("2026-03-20", "2026-06-21", "2026-09-22", "2026-12-21")
ZONE = ZoneInfo("America/New_York")
# EPSG:2249 factors at the study origin, clockwise from true north.
LAT, LON = 42.36686601896, -71.09433819620
SCALE, CONVERGENCE = 0.99996874739, radians(0.27249466553)
HEIGHTS = (46.7, 140.0, 95.0)


def displacement(local):
    """Return the ground shadow vector per vertical foot, or None at night."""
    site = ephem.Observer()
    site.lat, site.lon = radians(LAT), radians(LON)
    site.pressure = site.elevation = 0
    site.date = local.astimezone(timezone.utc)
    sun = ephem.Sun(site)
    if sun.alt <= 0:
        return None
    bearing = sun.az - CONVERGENCE
    return -SCALE / tan(sun.alt) * np.array([sin(bearing), cos(bearing)])


def edges(footprint):
    """Collect edges of every exterior and courtyard wall."""
    result = []
    for part in geo.get_parts(footprint):
        for ring in geo.get_rings(part):
            xy = geo.get_coordinates(ring)
            result.append(np.stack((xy[:-1], xy[1:]), axis=1))
    return np.concatenate(result)


def load(spacing):
    with shapefile.Reader(str(HERE / "RECREATION_OpenSpace.shp.zip")) as reader:
        park, = [r for r in reader.iterRecords() if r.JOIN_ID == 287]
        assert park.NAME == "Market Street Park"
        ground = geo.geometry.shape(reader.shape(park.oid).__geo_interface__)
    buildings = []
    heights = []
    with shapefile.Reader(str(HERE.parent / "sources/BASEMAP_Buildings.shp.zip")) as reader:
        for r in reader.iterRecords(fields=["BldgID", "TOP_GL", "Shape_area"]):
            if r.oid + 1 == 18210:  # Empty PolygonZ record in the 2026 snapshot.
                assert r.Shape_area == 0 and not r.BldgID
                continue
            footprint = geo.geometry.shape(reader.shape(r.oid).__geo_interface__)
            if r.oid + 1 == 14560:
                assert r.BldgID == "561-12" and r.TOP_GL == HEIGHTS[0]
                project = edges(footprint)
                height = 0  # The three scenarios add this footprint separately.
            else:
                height = max(0, r.TOP_GL or 0)
            buildings.append(footprint)
            heights.append(height)

    # Shared ground, excluding even buildings with unknown height. Unknown
    # heights cast no modeled shadow. Use full-precision source coordinates.
    lo_x, lo_y, hi_x, hi_y = ground.bounds

    def axis(lo, hi):
        return np.arange((lo // spacing + 0.5) * spacing, hi, spacing)

    x, y = np.meshgrid(axis(lo_x, hi_x), axis(lo_y, hi_y))
    inside = geo.contains_xy(ground, x, y)
    points = geo.points(x[inside], y[inside])
    covered, _ = geo.STRtree(buildings).query(points, predicate="intersects")
    points = np.delete(points, np.unique(covered))
    receptors = geo.STRtree(points)

    # Conservative candidate filter. Each footprint fits in a disk about
    # its bounding box center. Sweep the entire disk to its shadow limit.
    # Discard it only if that capsule cannot reach any park sample.
    bounds = geo.bounds(buildings)
    centers = (bounds[:, :2] + bounds[:, 2:]) / 2
    center = np.mean(geo.get_coordinates(points), axis=0)
    radius = np.linalg.norm(geo.get_coordinates(points) - center, axis=1).max()
    radii = np.linalg.norm(bounds[:, 2:] - centers, axis=1) + radius
    delta = center - centers
    heights = np.asarray(heights)
    cache = {}

    def shade(mask, walls, shift):
        # A cast shadow outside the footprint must cross at least one wall,
        # including for concave footprints and courtyards. The union of
        # these wall projections is therefore exact at our open samples.
        quads = np.concatenate((walls, walls[:, ::-1] + shift), axis=1)
        _, hits = receptors.query(geo.polygons(quads), predicate="intersects")
        mask[hits] = True

    def calculate(local):
        vector = displacement(local)
        if vector is None:
            return None
        offset = np.clip((delta @ vector) / (vector @ vector), 0, heights)
        distance = np.linalg.norm(delta - offset[:, None] * vector, axis=1)
        shared = np.zeros(len(points), dtype=bool)
        for i in np.flatnonzero((heights > 0) & (distance <= radii)):
            if i not in cache:
                cache[i] = edges(buildings[i])
            shade(shared, cache[i], heights[i] * vector)
        masks = np.tile(shared, (3, 1))
        for mask, height in zip(masks, HEIGHTS):
            shade(mask, project, vector * height)
        baseline, proposed, reduced = masks
        assert not np.any((baseline & ~reduced) | (reduced & ~proposed))
        return masks

    return len(points), calculate


def reference(daily, spacing=5, step=2):
    n, calculate = load(spacing)
    output = {}
    print(f"{n} open park samples at {spacing ** 2} square feet per sample")
    print("Local time        Shaded counts at 46.7, 140, 95 ft   Added at 140, 95 ft")
    for date in DATES:
        midnight = datetime.fromisoformat(date).replace(tzinfo=ZONE)
        row = output[date] = {"n": n, "snaps": []}
        for hour in (9, 12, 15, 18):
            local = midnight + timedelta(hours=hour)
            masks = calculate(local)
            if masks is None:
                row["snaps"].append(None)
                continue
            counts = masks.sum(axis=1)
            row["snaps"].append(counts)
            print(f"{local:%F %R}  {counts}  {counts[1:] - counts[0]}")
        if daily:
            sun = np.zeros((3, n), dtype=int)
            run = np.zeros_like(sun)
            longest = np.zeros_like(sun)
            for minute in range(0, 1440, step):
                masks = calculate(midnight + timedelta(minutes=minute + step / 2))
                if masks is None:
                    continue
                sun += ~masks
                run = np.where(masks, 0, run + 1)
                longest = np.maximum(longest, run)
            row["hours"] = sun.mean(axis=1) * step / 60
            row["five"] = (longest * step >= 300).sum(axis=1)
            print("  Mean direct sun hours", row["hours"].round(5))
            print("  Points with at least five continuous sun hours", row["five"])
            print("  Additional shade in point-minutes", (sun[0] - sun[1:]).sum(axis=1) * step)
    return output


def compare(expected):
    """Compare two implementations while allowing for a grazing shadow edge."""
    script = """
    global.window = {};
    require('./city.js');
    const engine = require('./engine.js');
    const bytes = Buffer.from(window.SHADOW_PACK, 'base64');
    const city = JSON.parse(require('node:zlib').gunzipSync(bytes).toString());
    const study = engine.prepare(engine.dataset(city), {
        changes: [{row: 14560, h: 140}], cap: 95,
        target: city.parks.find(p => p.join === 287)
    });
    const n = study.pts.length, output = {};
    for (const date of engine.dates) {
        const result = engine.daily(study, date, 2);
        output[date] = { n, snaps: result.snaps.map(x => x && x.slice(0,3)),
            hours: result.mean.map(x => x / 60), five: result.five.map(x => Math.round(x * n)) };
    }
    console.log(JSON.stringify(output));
    """
    app = json.loads(subprocess.check_output(["node", "-e", script], cwd=HERE))
    assert app.keys() == expected.keys()
    differences = []
    seconds = []
    for date, row in expected.items():
        js = app[date]
        assert js["n"] == row["n"]
        for hour, a, b in zip((9, 12, 15, 18), row["snaps"], js["snaps"], strict=True):
            if a is None or b is None:
                assert a is b, f"Daylight mismatch on {date} at {hour}"
                continue
            diff = np.abs(a - b)
            if diff.any():
                print(f"  {date} {hour}:00 reference {a} vs application {b}")
            differences.extend(diff)
        np.testing.assert_array_equal(row["five"], js["five"])
        seconds.extend(np.abs(row["hours"] - js["hours"]) * 3600)
    print(f"Matched {differences.count(0)}/{len(differences)} shade counts exactly.")
    print(f"Largest differences were {max(differences)} point(s) and {max(seconds):.2f} s of mean sun.")
    # Regression limits for this fixture only, not uncertainty in a real project.
    # A different solar ephemeris and sub-foot geometry can move a boundary.
    if sum(differences) > 1 or max(seconds) > 5:
        raise SystemExit("Check changes in the benchmark results.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--daily", action="store_true", help="Integrate sunlight at two-minute midpoints.")
    mode.add_argument("--compare", action="store_true", help="Check snapshots and daily results against the app.")
    mode.add_argument("--fine", action="store_true", help="Repeat independently at 2.5 ft and one-minute intervals.")
    args = parser.parse_args()
    result = reference(True, 2.5, 1) if args.fine else reference(args.daily or args.compare)
    if args.compare:
        compare(result)
