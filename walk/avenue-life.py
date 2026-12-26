"""Build the Mass Ave streetscape in local feet from the walk's pinned City layers."""
import argparse
from collections import defaultdict, Counter
import gzip
import hashlib
import json
import math
from pathlib import Path
import random

import shapefile
import shapely as geo
from shapely.ops import nearest_points
from furniture import HERE, SOURCES, layer, ORIGIN

AVE = 'Massachusetts Ave'


def lines(data):
    for name, p, *_ in data['paths']:
        yield name, geo.LineString([(x/10, y/10) for x, y in zip(p[::2], p[1::2])])


def streetside(data, kind, zone):
    for rings in data[kind]:
        pts = [[(a/10, b/10) for a, b in zip(r[::2], r[1::2])] for r in rings]
        shape = geo.Polygon(pts[0], pts[1:])
        if zone.intersects(shape):
            yield shape.buffer(0).intersection(zone)


def inventory(raw, zone):
    previous = {(k, x, y) for k, x, y, *_ in json.loads((HERE/'furniture.json').read_bytes())}
    for name, (k, _, fields) in SOURCES.items():
        with layer(name, raw) as src:
            for r in src.iterRecords(fields=fields+(['Location'] if k == 'signal' else [])):
                if k == 'signal' and (not r.ID or 'Mass Ave.' not in r.Location): continue
                if k == 'hydrant' and not (r.ENABLED and r.LIFECYCLES == 'ACT'): continue
                if k == 'grate' and not (r.ENABLED and r.LIFECYCLES == 'IS'): continue
                if k == 'rack' and r.Status != 'Existing': continue
                if k == 'pole' and r.TYPE != 'UTILITY-POLE': continue
                if k == 'metered' and r.Status != 'In Service': continue
                try:
                    s = src.shape(r.oid)
                except shapefile.ShapefileException as err:
                    if 'non-empty' not in str(err): raise
                    continue
                if not s.points: continue
                if not all(math.isfinite(v) for pt in s.points for v in pt[:2]): continue
                if not (753950 < s.points[0][0] < 766600 and 2955100 < s.points[0][1] < 2971900): continue
                obj = geo.force_2d(geo.geometry.shape(s.__geo_interface__))
                x, y = [round((v-b)*10) for v, b in zip(obj.centroid.coords[0], ORIGIN)]
                if (k, x, y) in previous or not zone.contains(geo.Point(x/10, y/10)): continue
                previous.add((k, x, y))
                info = 0
                if k == 'signal': info = [int(r.ID), r.Location]
                if k == 'rack': info = int(r.RackType == 'Classic Post & Ring Rack')
                if k == 'bin': info = int(r.TYPE == 'BB')
                if k in ('bench', 'metered'):
                    pts = obj.minimum_rotated_rectangle.exterior.coords if k == 'metered' else obj.coords
                    a,b = max(zip(pts, pts[1:]), key=lambda pair: math.dist(*pair))
                    info = [round(b[0]-a[0],2), round(b[1]-a[1],2)]
                yield [k, x, y, info, r.oid+1]


def heading(path, p):
    t = path.project(p)
    a, b = path.interpolate(max(0, t-10)), path.interpolate(t+10)
    return math.atan2(b.y-a.y, b.x-a.x)


def build(raw):
    street_bytes = gzip.decompress((HERE/'streets.json.gz').read_bytes())
    data = json.loads(street_bytes)
    paths = list(lines(data))
    ave = [line for name, line in paths if name == AVE]
    centers = geo.MultiLineString(ave)
    tree = geo.STRtree(ave)
    zone = centers.buffer(85)
    geo.prepare(zone)
    items = list(inventory(raw, zone))
    walk, road = [geo.union_all(list(streetside(data, k,zone))) for k in ('walks','roads')]
    print(len(items), walk.area,road.area,flush=True)
    clusters = defaultdict(list)
    barriers = []
    for kind,x,y,info,_ in items:
        pt = geo.Point(x/10,y/10)
        if kind == 'signal': clusters[info[0]].append(pt)
        if kind in ('rack','pole','hydrant','bin','ramp','bench'):
            barriers.append(pt.buffer(dict(rack=3.3, bench=4.8, ramp=2.6).get(kind,2.2)))
    for kind in ('trees','lights'):
        for x,y,*_ in data[kind]:
            if geo.contains_xy(zone,x/10,y/10): barriers.append(geo.Point(x/10,y/10).buffer(3))
    station = json.loads((HERE.parent/'data'/'central-transit.json').read_text())
    barriers.extend(geo.Polygon(f['ring']).buffer(1) for f in station['headhouses']+station['shelters'])
    # A City sidewalk and a footprint may overlap. Reserve a buffer for
    # facade relief as well as for street furniture and the station stairs.
    sites = json.load(gzip.open(HERE/'sites.dat'))
    for _,_,kind,rings,*_ in sites['B']:
        if kind not in ('BLDG','OUTBLDG'): continue
        for poly in rings:
            line = poly[0]
            e, n = line[::2], line[1::2]
            if not zone.intersects(geo.box(min(e)/10,min(n)/10,max(e)/10,max(n)/10)): continue
            face = geo.Polygon([(a/10,b/10) for a,b in zip(e,n)]).buffer(0)
            if zone.intersects(face): barriers.append(face.buffer(3.8))
    block = geo.union_all(barriers)
    free = walk.buffer(-1.65).difference(block)
    curb = walk.buffer(-1)
    poles, fixtures, parking = [], [], []
    for row in items:
        k,x,y,info,key = row
        p = geo.Point(x/10, y/10)
        axis = ave[tree.nearest(p)]
        yaw = heading(axis,p)
        if k == 'metered':
            parking.append((key,p,info))
            continue
        if k == 'signal':
            id,loc = info
            j = geo.MultiPoint(clusters[id]).centroid
            dx,dy = p.x-j.x,p.y-j.y
            u,v = math.cos(yaw), math.sin(yaw)
            main = abs(dx*u+dy*v) >= abs(dy*u-dx*v)
            # Signal centroids mark the heads. Estimate supports on a clear sidewalk.
            pole = nearest_points(p,free)[1]
            pole = next((s for s in poles if pole.distance(s) < 6),pole)
            if pole.distance(p)>42 or road.distance(pole)<0.6: continue
            poles.append(pole)
            if not main: u,v = -v,u
            if u*dx+v*dy>0: u,v = -u,-v
            cross = loc.replace('Mass Ave.', '').strip(' &').replace('.', '').replace('Street','St')
            if cross in ('#77','Holyoke Ctr'): cross=''
            if id == 337: cross = 'Alewife Brook Pkwy'
            row[3] = [id,round(pole.x*10),round(pole.y*10),round(math.atan2(v,u),4),int(main),cross]
        if k == 'ramp':
            edge = nearest_points(p,road.boundary)[1]
            q = nearest_points(edge,curb)[1]
            if q.distance(p)>7 or edge.distance(q)>3: continue
            row[3] = [round(q.x*10),round(q.y*10), round(math.atan2(q.x-edge.x,edge.y-q.y),4)]
        if k in ('rack','bin','pole','grate','hydrant'): row.append(round(yaw,4))
        fixtures.append(row)

    # One deterministic illustrative moment. Nothing below is a count survey.
    rng = random.Random(675)
    open_walk = free.difference(geo.union_all([q.buffer(2.4) for q in poles]))
    geo.prepare(open_walk)
    occupants, cars = [], []
    for line in ave:
        t = rng.uniform(2,24)
        while t < line.length:
            c = line.interpolate(t)
            angle = heading(line,c)
            busy = c.distance(geo.Point(2187.6,-4507)) < 1280 or c.distance(geo.Point(-1901,-1552)) < 850
            for side in (-1,1):
                if rng.random() > (.68 if busy else .43): continue
                for i in range(18):
                    offset = side*rng.uniform(19,54)
                    x,y = round(c.x-offset*math.sin(angle),1),round(c.y+offset*math.cos(angle),1)
                    if not geo.contains_xy(open_walk,x,y): continue
                    if any(math.hypot(x-a,y-b)<5 for a,b,*_ in occupants): continue
                    a = angle+(math.pi if rng.random()<.5 else 0)+rng.uniform(-.32,.32)
                    occupants.append([x,y,round(a,3)])
                    if busy and rng.random()<.30:
                        # A companion walking alongside, not a repeating parade.
                        a2,b2 = round(x-3.7*math.sin(a),1),round(y+3.7*math.cos(a),1)
                        if geo.contains_xy(open_walk,a2,b2) and all(math.hypot(a2-q,b2-r)>3.2 for q,r,*_ in occupants):
                            occupants.append([a2,b2,round(a+.18,3)])
                    break
            t += rng.uniform(11,34) if busy else rng.uniform(25,63)

    # Only draw cars that fit an in-service space away from the walk centerline.
    streets = geo.MultiLineString([p for _,p in paths if p.intersects(zone)])
    no_people = geo.STRtree([geo.Point(x,y) for x,y,*_ in occupants])
    assert not no_people.query(streets,predicate="dwithin",distance=3).size
    geo.prepare(road)
    occupied = []
    for key,p,(dx,dy) in parking:
        if rng.random() > .57 or math.hypot(dx,dy)<15: continue
        ang = math.atan2(dy,dx)
        u,v = math.cos(ang),math.sin(ang)
        box = geo.Polygon([(p.x+u*a-v*b,p.y+v*a+u*b) for a,b in [(-8,-3.35),(-8,3.35),(8,3.35),(8,-3.35)]])
        if not road.contains(box) or box.distance(streets)<4 or box.intersects(block): continue
        if no_people.query(box,predicate="dwithin",distance=2).size: continue
        if any(box.intersects(b) for b in occupied): continue
        closest = nearest_points(p,streets)[1]
        if (closest.x-p.x)*v > (closest.y-p.y)*u: ang += math.pi
        occupied.append(box)
        cars.append([p.x,p.y,round(ang,4),key])
    summary = dict(streets=hashlib.sha256(street_bytes).hexdigest(),
                   sites=hashlib.sha256((HERE/'sites.dat').read_bytes()).hexdigest(),
                   station=hashlib.sha256((HERE.parent/'data'/'central-transit.json').read_bytes()).hexdigest(),
                   fixtures=fixtures,
                   people=occupants,cars=cars)
    print(Counter(row[0] for row in fixtures), len(occupants),'figures,',len(cars),'cars')
    return summary


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument('--raw',type=Path)
    group.add_argument('--fetch', action='store_true')
    p.add_argument('--out',type=Path,default=HERE/'avenue-life.json')
    opt = p.parse_args()
    opt.out.write_text(json.dumps(build(opt.raw),separators=(',',':'),allow_nan=False)+'\n')
