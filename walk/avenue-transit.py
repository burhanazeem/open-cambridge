"""Reproduce the avenue shelter geometry and illustrative bus-pole positions."""
import argparse
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import urllib.request
import zipfile

import shapely as geo
from shapely.ops import nearest_points
from furniture import HERE, ORIGIN, shapefile

SOURCE = 'TRANS_BusShelters'
FILE = SOURCE + '.shp.zip'
URL = 'https://gis.cambridgema.gov/download/shp/' + FILE
DIGEST = '1a382467aef60c5e27a8332f42686729d06a0f8980f3738639b5d9267c001158'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def shelters(raw):
    if raw:
        archive = raw / FILE
    else:
        with urllib.request.urlopen(URL, timeout=60) as response:
            archive = io.BytesIO(response.read())
    with zipfile.ZipFile(archive) as z:
        payload = {k: z.read(SOURCE+'.'+k) for k in ['cpg', 'dbf', 'prj', 'shp', 'shx']}
    if sha(b''.join(payload.values())) != DIGEST or b'FIPS_2001_Feet' not in payload['prj']:
        raise ValueError('Recheck the City shelter polygons and coordinate system')
    return shapefile.Reader(**{k: io.BytesIO(payload[k]) for k in ['shp', 'shx', 'dbf']})


def pairs(r):
    return [(a / 10, b / 10) for a, b in zip(r[::2], r[1::2])]


def central(p):
    # The old Pearl, Essex and Prospect structures predate the plaza project.
    return p.distance(geo.Point(2250, -4600)) < 335


def roof_frames(raw, axis):
    with shelters(raw) as source:
        for r in source.iterShapeRecords():
            points = [(x-ORIGIN[0], y-ORIGIN[1]) for x, y in r.shape.points]
            if not points:
                continue
            shape = geo.Polygon(points)
            center = shape.centroid
            if center.distance(axis) > 62 or central(center):
                continue
            name = r.record.STREET
            if name and name != 'Massachusetts Avenue':
                continue
            # Work around the shelter's center to keep rectangle fitting local.
            local = geo.Polygon([(x-center.x, y-center.y) for x, y in points])
            rect = local.minimum_rotated_rectangle
            ring = list(rect.exterior.coords)
            a, b = max(zip(ring, ring[1:]), key=lambda p: math.dist(*p))
            length = math.dist(a, b)
            depth = rect.area / length
            x = center.x + rect.centroid.x
            y = center.y + rect.centroid.y
            curb = nearest_points(center, axis)[1]
            angle = math.atan2(b[1]-a[1], b[0]-a[0])
            if (curb.x-x)*math.sin(angle) - (curb.y-y)*math.cos(angle) < 0:
                angle += math.pi
            yield shape, [r.record.oid+1, round(x, 2), round(y, 2), round(angle, 6),
                          round(length, 2), round(depth, 2), r.record.TOP_GL]


def build(raw):
    streets = gzip.decompress((HERE/'streets.json.gz').read_bytes())
    transit = (HERE.parent/'data/bus-routes.json').read_bytes()
    people = (HERE/'avenue-life.json').read_bytes()
    sites = (HERE/'sites.dat').read_bytes()
    data, bus, life = map(json.loads, (streets, transit, people))
    axis = geo.MultiLineString([pairs(r) for name, r, *_ in data['paths'] if name == 'Massachusetts Ave'])
    roofs = list(roof_frames(raw, axis))
    # Select surface stops on the avenue by the stop's own street. Do not use
    # a route shape or a radius around Harvard's underground bus platforms.
    stops = []
    for s in bus['stops']:
        if not (s['name'].startswith('Massachusetts Ave ') or s['id'] in ('75', '97')):
            continue
        point = geo.Point(s['point'])
        if not central(point) and point.distance(axis) <= 65:
            stops.append((point, s))
    focus = geo.union_all([p.buffer(42) for p, _ in stops] + [p.buffer(10) for p, _ in roofs])
    geo.prepare(focus)

    def shapes(polys):
        for rings in polys:
            r = rings[0]
            if not focus.intersects(geo.box(min(r[::2])/10, min(r[1::2])/10,
                                            max(r[::2])/10, max(r[1::2])/10)):
                continue
            yield geo.Polygon(pairs(r), [pairs(h) for h in rings[1:]]).buffer(0).intersection(focus)
    road = geo.union_all(list(shapes(data['roads'])))
    walk = geo.union_all(list(shapes(data['walks']+data['islands'])))
    buildings = (p for _, _, k, rings, *_ in json.loads(gzip.decompress(sites))['B']
                 if k in ('BLDG', 'OUTBLDG') for p in rings)
    walls = geo.union_all(list(shapes(buildings)))
    for shape, row in roofs:
        if shape.intersection(walls).area > .5 or shape.distance(road) < 1:
            raise ValueError(f'Review conflicts for shelter row {row[0]}')
    avoid = [walls.buffer(3)] + [p.buffer(1.5) for p, _ in roofs]
    for kind in ('trees', 'lights'):
        avoid.extend(geo.Point(a/10, b/10).buffer(2.8) for a, b, *_ in data[kind]
                     if geo.contains_xy(focus, a/10, b/10))
    for k, x, y, detail, *_ in life['fixtures']:
        if k == 'signal':
            x, y = detail[1:3]
        if k == 'ramp':
            x, y = detail[:2]
        if geo.contains_xy(focus, x/10, y/10):
            avoid.append(geo.Point(x/10, y/10).buffer(dict(bench=4.5, rack=3.3, ramp=4.2).get(k, 2.5)))
    avoid.extend(geo.Point(x, y).buffer(2.3) for x, y, *_ in life['people'] if geo.contains_xy(focus, x, y))
    # Select a point at the curb with a clear parallel walking strip behind it.
    free = walk.difference(geo.union_all(avoid)).difference(road)
    pad = free.buffer(-.8)
    room = free.buffer(-1.95)
    geo.prepare(pad)
    geo.prepare(room)
    poles = []
    for pt, stop in stops:
        edge = nearest_points(pt, road.boundary)[1]
        target = nearest_points(pt, axis)[1]
        yaw = math.atan2(target.x-pt.x, pt.y-target.y)
        u, v = math.cos(yaw), math.sin(yaw)
        candidates = []
        for i in range(-28, 29):
            for j in range(-4, 5):
                x = round(edge.x+i*u-j*v, 1)
                y = round(edge.y+i*v+j*u, 1)
                if not geo.contains_xy(pad, x, y) or not geo.contains_xy(room, x-2.9*v, y+2.9*u):
                    continue
                p = geo.Point(x, y)
                curb = road.distance(p)
                if curb > 3 or pt.distance(p) > 23 or central(p):
                    continue
                candidates.append((pt.distance(p)+2*abs(curb-1.8), x, y))
        if candidates:
            _, x, y = min(candidates)
            poles.append([stop['id'], x, y, round(yaw, 6), stop['routes']])
        else:
            print('Omitted pole', stop['id'], stop['name'])
    return dict(source=URL, shelterDigest=DIGEST, streets=sha(streets), routes=sha(transit),
                life=sha(people), sites=sha(sites), roofs=[r for _, r in roofs], poles=poles)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--raw', type=Path)
    group.add_argument('--fetch', action='store_true')
    parser.add_argument('--out', type=Path, default=HERE/'avenue-transit.json')
    options = parser.parse_args()
    result = build(options.raw)
    print(len(result['roofs']), 'shelters and', len(result['poles']), 'poles')
    options.out.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n')
