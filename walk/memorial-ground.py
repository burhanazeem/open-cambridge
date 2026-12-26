"""Clip Walk GIS to the parkway. Course offsets and vertical profile are for play only."""
import gzip
import json
from pathlib import Path
import numpy as np
import shapely as s

base = Path(__file__).resolve().parent
axis = s.LineString(json.loads((base/'memorial-route.json').read_text()))
city = json.load(gzip.open(base/'streets.json.gz'))
water = json.load(gzip.open(base/'sites.dat'))['water']
# Positive is right, towards Cambridge. Keep the through lanes at the forks.
keys = [(0,2),(110,3),(245,-1),(540,1),(1110,1),(1280,-5),(1380,-2),
        (3600,-4),(3700,-6),(3790,-13),(3890,-25),(3990,-37),(4060,-36),
        (4320,-26),(4640,-25),(4730,-22),(4810,-16),(4930,-2),(5300,-3),
        (6260,-2),(6440,-1),(6550,3),(6750,8),(7300,10),(7940,9),(8790,9),
        (8870,14),(9020,23),(9160,25),(9280,23),(9510,22),(9620,18),
        (9800,12),(9900,11),(10230,12),(10530,10),(11800,9),(12900,10),
        (14800,10),(16100,9),(16900,7.5),(17200,10),(19300,11),(20880,11),
        (20980,14),(21050,24),(21115,33),(21170,32),(21210,25),(21281,5)]

def smooth(a, radius):
    k=np.arange(-radius,radius+1)
    kernel=np.exp(-.5*(k/(radius/2.4))**2)
    return np.convolve(np.pad(a,radius,'edge'),kernel/kernel.sum(),mode='valid')

def profile(t, a, b, c, d):
    u=np.minimum(np.clip((t-a)/(b-a),0,1),np.clip((d-t)/(d-c),0,1))
    return u*u*(3-2*u)

step=5
t=np.arange(0,axis.length,step)
xy=s.get_coordinates(s.line_interpolate_point(axis,t))
tangent=np.gradient(xy,axis=0)
norm=tangent[:,::-1]*[1,-1]/np.linalg.norm(tangent,axis=1)[:,None]
path=xy+norm*np.interp(t,*zip(*keys))[:,None]
for i in (0,1):
    # Linear extension at the termini preserves speed and heading.
    v=path[:,i]
    v[:]=smooth(np.pad(v,15,'reflect',reflect_type='odd'),13)[15:-15]
elev=16*profile(t,260,620,710,1200)-14*profile(t,3835,4270,4425,4870)+23*profile(t,8960,9500,9800,10330)
tangent=np.gradient(path,axis=0)
norm=tangent[:,::-1]*[1,-1]/np.linalg.norm(tangent,axis=1)[:,None]
line=s.LineString(path)
out={'drive':np.round(np.column_stack((path,elev)),3).tolist()}
def coords(x):return np.array(x).reshape((-1,2))*.1
def shape(poly):return s.Polygon(coords(poly[0]), [coords(x) for x in poly[1:]])
def pack(ring):
    return np.rint(np.array(ring.coords[:-1])*10).astype(int).ravel().tolist()
def polys(g):
    for p in s.get_parts(g):
        if p.geom_type=='Polygon' and p.area>.01:
            yield [pack(p.exterior)]+[pack(r) for r in p.interiors]
        elif p.geom_type in ('MultiPolygon','GeometryCollection'):
            yield from polys(p)

# Remove the lower carriageway from the otherwise flat ground model.
cut = s.LineString(path[3810//5:4890//5+1]).buffer(11.9,cap_style='flat')
edge = line.buffer(510)
s.prepare(edge)
for key in ('roads','islands','walks','drives','parking','footpaths','markings','lawns'):
    areas=[shape(row) for row in city[key] if edge.intersects(s.Point(row[0][0]*.1,row[0][1]*.1))
           or (key not in ('markings','drives') and shape(row).intersects(edge))]
    out[key]=[]
    if key=='markings':
        out['yellow']=[]
    for p in areas:
        if not p.is_valid: p=p.buffer(0)
        if p.intersects(cut): p=p.difference(cut)
        style=key
        if key=='markings' and not p.is_empty:
            # Recolor only mapped longitudinal strokes close to the center of
            # undivided cross sections. Retain crosswalks, stops and dividers.
            if p.length > 20 and p.distance(axis) < 5:
                pts=s.points(s.get_coordinates(p))
                q=s.line_locate_point(axis,pts)
                mid=np.median(q)
                if ((6600<mid<8890 or 10340<mid<21060) and
                    np.median(s.distance(axis,pts))<4.5 and np.ptp(q)>.35*p.length):
                    style='yellow'
        out[style].extend(polys(p))
    if key=='roads':
        pavement=s.union_all([p.buffer(0) for p in areas])
        for r in (0,4.2,8.0):
            for i in (-1,1):
                test=path+norm*r*i
                bad=t[~s.contains_xy(pavement,*test.T) & (elev<.11)]
                if len(bad): print('pavement check at',i*r,'ft:',bad)
curbs=[]
for p in city['curbs']:
    c=s.LineString(coords(p))
    if not c.intersects(edge): continue
    for g in s.get_parts(c.difference(cut)):
        if g.length<.1:continue
        curbs.append(np.rint(np.array(g.coords)*10).astype(int).ravel().tolist())
out['curbs']=curbs
river=max(map(shape,water),key=lambda g:g.area).buffer(0)
land=line.buffer(1700).difference(river).difference(cut)
# Split large ground polygons so the GPU can cull sectors.
def split(poly):
    x1,y1,x2,y2=map(lambda n:int(n//800),poly.bounds)
    for x in range(x1,x2+1):
        for y in range(y1,y2+1):
            yield from polys(poly.intersection(s.box(x*800,y*800,(x+1)*800,(y+1)*800)))
out['land']=list(split(land))
out['water']=list(split(river))
# Only show the bank along this course.
out['bank']=[np.rint(np.array(g.coords)*10).astype(int).ravel().tolist()
             for g in s.get_parts(river.exterior.intersection(line.buffer(450))) if g.length>10]
(base/'memorial-ground.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print('Westbound axis',axis.length,'ft, game line',line.length,'ft', {k:len(v) for k,v in out.items()})
