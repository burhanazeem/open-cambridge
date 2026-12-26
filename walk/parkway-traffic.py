"""Fit purely illustrative traffic to the pinned road surfaces in survey feet.

This independent scenery cache is never used for routing, direction, public
transit, street design or collision data. Run with --check to verify the fit.
"""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import numpy as np
import shapely as geo

HERE = Path(__file__).resolve().parent


def build():
    sources = {}

    def read(name):
        raw = (HERE / name).read_bytes()
        sources[name] = hashlib.sha256(raw).hexdigest()
        return json.loads(gzip.decompress(raw) if raw.startswith(b'\x1f\x8b') else raw)

    city = read('streets.json.gz')
    river = read('memorial-ground.json')
    bike = geo.LineString([row[:2] for row in read('memorial-paths.json')['bikePath']])
    cars = read('avenue-life.json')['cars']

    def unpack(data):
        return np.asarray(data).reshape(-1, 2) / 10

    def spines(street):
        roads = geo.MultiLineString([unpack(p) for name, p, *_ in city['paths'] if name == street])
        return sorted(geo.get_parts(geo.line_merge(roads)), key=lambda l: -l.length)

    # The intervening branches in Harvard Square are deliberately omitted.
    north, central = spines('Massachusetts Ave')[:2]
    bend, _, _, continuation, link = spines('Memorial Dr')[:5]
    east = geo.line_merge(geo.MultiLineString([bend, link, continuation]))
    if east.coords[0][0] > east.coords[-1][0]:
        east = geo.reverse(east)
    assert north.coords[0][1] < north.coords[-1][1] and central.coords[0][1] < central.coords[-1][1]
    zone = geo.union_all([north, central, east]).buffer(70)
    geo.prepare(zone)

    def surface(data, kind):
        pieces = []
        for outer, *holes in data[kind]:
            p = unpack(outer)
            if zone.intersects(geo.box(*p.min(axis=0), *p.max(axis=0))):
                pieces.append(geo.Polygon(p, list(map(unpack, holes))).buffer(0).intersection(zone))
        return geo.union_all(pieces)

    road = surface(city, 'roads').difference(surface(city, 'islands'))
    parkway = surface(river, 'roads').difference(surface(river, 'islands')).intersection(road)
    paths, lines = [], []
    parked = set()

    def fit(line, start, stop, profile, gap, bus=False):
        t = np.arange(start, stop, 5)
        axis = geo.get_coordinates(line.interpolate(t))
        delta = np.gradient(axis, axis=0)
        norm = delta[:, ::-1] * [1, -1] / np.linalg.norm(delta, axis=1)[:, None]
        shift = np.interp(t, *zip(*profile))
        xy = axis + norm * shift[:, None]
        # Damp kinks at vertices and avoid extrapolating beyond the last sample.
        kernel = np.array([1, 2, 3, 4, 5, 4, 3, 2, 1]) / 25
        xy = np.column_stack([np.convolve(col, kernel, mode='valid') for col in xy.T])
        if shift[0] < 0:
            xy = xy[::-1]
        line2 = geo.LineString(xy).simplify(.105)
        packed = np.rint(geo.get_coordinates(line2) * 10).astype(int).ravel().tolist()
        curve = geo.LineString(unpack(packed))
        on_river = line is east
        # Validate the actual rounded output, including clearance between samples.
        clearance = 6 if bus else 4.25
        floor = parkway if on_river else road
        missing = curve.difference(floor.buffer(-clearance))
        if not missing.is_empty:
            bad = [round(line.project(geo.Point(p))) for p in geo.get_coordinates(missing)]
            raise ValueError(f'Check road fit of track {len(paths)} near {min(bad)}–{max(bad)} feet')
        if on_river:
            assert curve.distance(bike) > 12
            drive = geo.LineString(np.asarray(river['drive'])[:, :2])
            assert curve.distance(drive) > 12
        for x, y, angle, key in cars:
            # Allow for an angled parking space and each model's wing mirrors.
            delta = np.array([np.cos(angle), np.sin(angle)]) * 7.75
            spine = geo.LineString([[x, y] - delta, [x, y] + delta])
            if spine.distance(curve) < (9.8 if bus else 8.2):
                parked.add(key)
        paths.append(dict(area='memorial' if on_river else 'avenue', bus=bus, gap=gap, xy=packed))
        lines.append(curve)

    # Hand-tuned offsets for median tips, turn pockets and narrow approaches.
    fit(north, 40, 9690, [(0, 11.7), (3170, 11.7), (3360, 16), (3500, 16), (3670, 11.7)], 330, True)
    fit(north, 40, 9690, [(0, -11.6), (2990, -11.6), (3150, -15), (3280, -15), (3430, -11.6), (4010, -12.8), (4220, -12.8), (4500, -11.6)], 350, True)
    for direction in (1, -1):
        profile = [(0, 6.3), (2870, 6.3), (3250, 9.1), (4210, 9.1), (4550, 6.4),
                   (7090, 6.4), (7280, 4.93), (7530, 4.93), (7810, 6.1)]
        fit(central, 230, 8160, [(t, a * direction) for t, a in profile], 267 if direction == 1 else 298)
    # The westbound grade comes from the through course at runtime. Use only
    # flat reaches of the opposite carriageway, away from bridge transitions.
    fit(east, 315, 10965, [(0, 6.25)], 315)
    fit(east, 12220, 14610, [(0, 6.5)], 365)
    assert lines[0].distance(lines[1]) > 13 and lines[2].distance(lines[3]) > 9
    return dict(sources=sources, omit=sorted(parked), paths=paths)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    out = HERE / 'parkway-traffic.json'
    data = build()
    content = json.dumps(data, separators=(',', ':')) + '\n'
    if parser.parse_args().check:
        if out.read_text() != content:
            raise SystemExit(f'Regenerate {out.name}')
    else:
        out.write_text(content)
    print(len(data['paths']), 'illustrative paths,', len(data['omit']), 'omitted parking spaces')
