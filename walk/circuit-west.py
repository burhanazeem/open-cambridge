"""Rebuild the western circuit's City inventory from pinned Cambridge layers."""
import argparse
from collections import Counter, defaultdict
import gzip
import hashlib
import importlib
import json
import math
from pathlib import Path
import sys

import shapely as geo
from shapely.ops import nearest_points
import furniture

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import streets
life = importlib.import_module("avenue-life")

# Indices in the pinned paths array. Order is Gerry's Landing to Putnam.
LEGS = [2030, 2113, 1464, 1465, 1466, 1467, 508, 507, 1468, 2424, 1927, 1929,
        -1930, -1225, -1080, -1079, -1078, -1077, -1076, -2450, -1387, -988,
        -749, -748, -747, -1156, -746, -557, -558, -559, -562, -390, -561,
        -389, -552, -2085, -388, -663, -1731, -1730, 823, 2247, 242, -2016,
        -1764, -1763, -1762, -1761, -1760, -1759, -1758, -1757, -1756, -2476, -2475]
PARK = 'INFRA_StreetLightsNotCityOwned'
furniture.EXPECTED[PARK] = 'f833022db686187448570b4c414e57252666cdfe81e22efc1ef7839eb0f66aa4'
# Label the crossing on each approach. Multi-way junctions are simplified.
STREETS = {
    101: ('Appian Way', 'Garden St'), 105: ('Mason St', 'Garden St'),
    109: ('Garden St', 'Concord Ave'), 113: ('Craigie St', 'Concord Ave'),
    117: ('Huron Ave', 'Concord Ave'), 121: ('Walden St', 'Concord Ave'),
    125: ('Alpine St', 'Concord Ave'), 126: ('Birch St', 'Concord Ave'),
    251: ('Mass Ave', 'Mt Auburn St'), 259: ('JFK St', 'Mass Ave'),
    265: ('Mass Ave', 'Garden St'), 477: ('JFK St', 'Mt Auburn St'),
    481: ('DeWolfe St', 'Mt Auburn St'), 959: ('Mt Auburn St', 'Fresh Pond Pkwy'),
    971: ('Vassal Ln', 'Fresh Pond Pkwy')
}


def fixtures(raw, route, zone):
    seen = {(k, e, n) for k,e,n,*_ in json.loads((HERE/'furniture.json').read_text())}
    for name, (k, _, fields) in furniture.SOURCES.items():
        if k in ('metered', 'ramp'):
            continue
        with furniture.layer(name, raw) as reader:
            for r in reader.iterRecords(fields=fields):
                if k == 'signal' and r.ID not in STREETS: continue
                if k == 'hydrant' and not (r.ENABLED and r.LIFECYCLES == 'ACT'): continue
                if k == 'grate' and not (r.ENABLED and r.LIFECYCLES == 'IS'): continue
                if k == 'rack' and r.Status != 'Existing': continue
                if k == 'pole' and r.TYPE != 'UTILITY-POLE': continue
                shape = reader.shape(r.oid)
                if not shape.points or not all(math.isfinite(v) for p in shape.points for v in p[:2]):
                    continue
                if not geo.contains_xy(zone, shape.points[0][0]-761000, shape.points[0][1]-2963000):
                    continue
                obj = geo.force_2d(geo.geometry.shape(shape.__geo_interface__))
                e,n = [round((q-o)*10) for q,o in zip(obj.centroid.coords[0],furniture.ORIGIN)]
                if (k,e,n) in seen: continue
                seen.add((k,e,n))
                pt = geo.Point(e/10,n/10)
                q = 0
                if k == 'signal': q = int(r.ID)
                if k == 'rack': q = int(r.RackType == 'Classic Post & Ring Rack')
                if k == 'bin': q = int(r.TYPE == 'BB')
                if k == 'bench':
                    a,b = max(zip(obj.coords,obj.coords[1:]),key=lambda pair:math.dist(*pair))
                    q = [round(b[0]-a[0],2), round(b[1]-a[1],2)]
                yield [k,e,n,q,r.oid+1,round(life.heading(route,pt),4)]


def lamps(raw, route, road, obstacles):
    with furniture.layer(PARK,raw) as src:
        for s in src.iterShapes():
            if not s.points: continue
            e,n = [round((q-o)*10) for q,o in zip(s.points[0],furniture.ORIGIN)]
            p = geo.Point(e/10,n/10)
            q = route.interpolate(route.project(p))
            if q.distance(p)>58 or road.distance(p)<.55 or obstacles.distance(p)<3: continue
            yield [e,n,round(math.atan2(q.y-p.y,q.x-p.x),4),s.oid+1]


def signals(rows, walk, road, barriers):
    clusters = defaultdict(list)
    for k,e,n,q,*_ in rows:
        if k=='signal': clusters[q].append(geo.Point(e/10,n/10))
    free = walk.buffer(-1.35).difference(road.buffer(1.1)).difference(barriers.buffer(2.4))
    supports = []
    for row in rows:
        k,e,n,q,_,angle = row
        if k!='signal':
            yield row
            continue
        p = geo.Point(e/10,n/10)
        center = geo.MultiPoint(clusters[q]).centroid
        dx,dy = p.x-center.x,p.y-center.y
        if abs(dx*math.sin(angle)-dy*math.cos(angle)) > abs(dx*math.cos(angle)+dy*math.sin(angle)):
            angle += math.pi/2
            label = STREETS[q][1]
        else:
            label = STREETS[q][0]
        if math.cos(angle)*dx+math.sin(angle)*dy > 0: angle += math.pi
        pole = nearest_points(p,free)[1]
        pole = next((o for o in supports if pole.distance(o)<5),pole)
        if p.distance(pole)>47: continue
        supports.append(pole)
        # Every signal has its own label. Use the shared primary face convention.
        row[3] = [q,round(pole.x*10),round(pole.y*10),round(angle,4),1,label]
        yield row


def centerlines(raw, fetch, route):
    source = streets.source(raw, 'TRAFFIC_PavementMarkings', fetch)
    median = route.buffer(9)
    geo.prepare(median)
    lanes = []
    for record, shape in streets.read(source, ['TYPE'], Counter()):
        if record.TYPE!='PM-LANEMARKER': continue
        for points in streets.lines(shape):
            line = geo.LineString([(x-761000,y-2963000) for x,y in points])
            if line.length>12 and median.contains(line):
                lanes.append((record.oid+1,line))
    for oid,line in lanes:
        for other,neighbor in lanes:
            if other == oid or line.distance(neighbor)>1.3: continue
            if all(.58<neighbor.distance(line.interpolate(t, normalized=True))<1.3 for t in (.1,.5,.9)):
                yield [oid, [round(i*10) for p in line.coords for i in p]]
                break


def parkland(atlas,road,occupied):
    # Crown strips traced in six 2026 City orthophotos. The two endpoints of
    # each band are in feet. Individual diameters and intervals are illustrative.
    strips = [
        (-6174,-1779,-6367,-1614),(-6246,-1790,-6484,-1586),
        (-6409,-1559,-6698,-1379),(-6459,-1575,-6759,-1393),
        (-6661,-1265,-6928,-1177),(-6742,-1354,-6930,-1290),
        (-7588,-763,-7749,-604),(-7665,-699,-7759,-524),
        (-8896,759,-8848,1041),(-8967,638,-8883,1062),
        (-8879,1056,-8818,1176),(-8837,1157,-8617,1471),
        (-8582,1501,-8453,1682),(-8289,2004,-8105,2372),
        (-8234,2001,-8055,2371),(-8048,2463,-7987,2604),
        (-8123,2376,-8032,2616),(-8021,2613,-7996,2969),
        (-7969,2655,-7936,3001),(-7988,2823,-7977,2980)
    ]
    zone = geo.MultiLineString([[(a,b),(c,d)] for a,b,c,d in strips]).buffer(20)
    geo.prepare(zone)
    park_road = list(life.streetside(atlas,'roads',zone))
    street_trees = geo.MultiPoint([(e/10,n/10) for e,n,*_ in atlas['trees']
                                   if geo.contains_xy(zone,e/10,n/10)])
    obstacles = geo.union_all([road,geo.MultiPoint(occupied).buffer(8),street_trees.buffer(15)] + park_road +
                              [s for k in ('parking','drives','walks','footpaths')
                               for s in life.streetside(atlas,k,zone)])
    for _,_,kind,polys,*_ in json.load(gzip.open(HERE/'sites.dat'))['B']:
        if kind not in ('BLDG','OUTBLDG'): continue
        for poly in polys:
            ring = poly[0]
            e,n = ring[::2],ring[1::2]
            if not zone.intersects(geo.box(min(e)/10,min(n)/10,max(e)/10,max(n)/10)): continue
            solid = geo.Polygon([(x/10,y/10) for x,y in zip(e,n)]).buffer(7)
            obstacles = obstacles.union(solid)
    points=[]
    for i,(a,b,c,d) in enumerate(strips):
        line=geo.LineString([(a,b),(c,d)])
        for j,t in enumerate(range(0,int(line.length),23+i%11)):
            p=line.interpolate(t)
            s=i*137.92+j*47.91
            e,n=round(p.x+8*math.sin(s)), round(p.y+7*math.cos(3*s))
            q=geo.Point(e,n)
            if obstacles.distance(q)<4 or any(q.distance(p)<19 for p in points): continue
            points.append(q)
            yield [e,n,11+(17*i+7*j)%15]


def build(raw, fetch):
    data = gzip.decompress((HERE/'streets.json.gz').read_bytes())
    atlas = json.loads(data)
    paths = list(life.lines(atlas))
    route = geo.LineString([p for i in LEGS for p in paths[abs(i)][1].coords[::1 if i>0 else -1]])
    assert abs(route.length-17688)<1
    zone = route.buffer(84)
    geo.prepare(zone)
    rows = list(fixtures(raw,route,zone))
    walk,road = [geo.union_all(list(life.streetside(atlas,k,zone))) for k in ('walks','roads')]
    occupied = [(e/10,n/10) for k,e,n,*_ in rows if k not in ('grate','signal')]
    occupied.extend((x/10,y/10) for key in ('lights','trees') for x,y,*_ in atlas[key]
                    if geo.contains_xy(zone,x/10,y/10))
    parkway = list(lamps(raw,route,road,geo.MultiPoint(occupied)))
    occupied.extend((x/10,y/10) for x,y,*_ in parkway)
    members = list(signals(rows,walk,road,geo.MultiPoint(occupied)))
    paint = list(centerlines(raw,fetch,route))
    canopy = list(parkland(atlas,road,occupied))
    print(len(canopy), "illustrative park trees")
    print(Counter(row[0] for row in members),len(parkway),'park lamps,',len(paint),'paired stripes')
    return dict(streets=hashlib.sha256(data).hexdigest(), fixtures=members, lamps=parkway, paint=paint, canopy=canopy)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw',type=Path,required=True)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--out',type=Path,default=HERE/'circuit-west.json')
    args=parser.parse_args()
    result=build(args.raw,args.fetch)
    args.out.write_text(json.dumps(result,separators=(',',':'),allow_nan=False)+'\n')
