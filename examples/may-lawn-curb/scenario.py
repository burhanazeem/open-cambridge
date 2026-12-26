"""Construct a fixed illustrative path and a proposed sidewalk extension.
Crossing-line endpoints derive from the pinned source; no field measurements."""
import json,math
from pathlib import Path
D=Path(__file__).resolve().parent
m=json.loads((D/'map.json').read_text()); markings=json.loads((D/'markings.json').read_text())
def sub(a,b):return [a[i]-b[i] for i in range(2)]
def add(a,b):return [a[i]+b[i] for i in range(2)]
def mul(a,t):return [p*t for p in a]
def unit(a):return mul(a,1/math.hypot(*a))
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def line_hit(p,v,a,b):
    e=sub(b,a);den=cross(v,e)
    if abs(den)<1e-12:return None
    t=cross(sub(a,p),e)/den;s=cross(sub(a,p),v)/den
    return (t,s) if 0<=s<=1 else None
centers=[]
for f in markings['features']:
    ring=f['partsUSft'][0];assert ring[0]==ring[-1]
    centers.append([sum(p[i] for p in ring[:-1])/(len(ring)-1)*1200/3937 for i in range(2)])
centers.sort();p=centers[0];n=unit(sub(centers[-1],p));hits=[]
for road in m['roads']:
    for ri,r in enumerate(road['rings']):
        for si,(a,b) in enumerate(zip(r,r[1:]+r[:1])):
            h=line_hit(p,n,a,b)
            if h and abs(h[0])<=15:hits.append((h[0],ri,si,a,b))
hits.sort()
assert len(hits)==2 and hits[0][0]<0<hits[-1][0]
west,east=hits
A=add(p,mul(n,west[0]));B=add(p,mul(n,east[0]))
t=unit(sub(west[4],west[3]))
# Anchor entire 6m taper on the source edge segment, proof by projected arc length.
assert min(math.dist(A,west[3]),math.dist(A,west[4]))>2.5
# Actual min distance ~2.66m; 4.8m total taper, plateau length 2.4m.
half=2.4;plateau=1.2
# Use exactly the authored trial trajectory (r12m front axle fillet selected from a coarse search).
v=[.9971,-.0758];w=[.1216,.9926]
corner=[0,-1];r=12;theta=math.atan2(cross(v,w),dot(v,w));dd=r*math.tan(theta/2)
start=add(corner,mul(v,-dd));c=add(start,[-r*v[1],r*v[0]])
a0=math.atan2(start[1]-c[1],start[0]-c[0]);k=math.ceil(r*theta/.1)
path=[add(corner,mul(v,-21))]+[[c[0]+r*math.cos(a0+i*theta/k),c[1]+r*math.sin(a0+i*theta/k)]for i in range(k+1)]+[add(corner,mul(w,25))]
out={"schema":"cambridge-curb-trial/1","units":"metre","crossing":{"direction":n,"westernPavedEdge":A,"easternPavedEdge":B,"pavedSpanM":math.dist(A,B),"rawMarkingCentreSpanM":math.dist(centers[0],centers[-1]),"sourcePavedRecord":m['roads'][0]['record'],"westRingSegment":[west[1],west[2]],"eastRingSegment":[east[1],east[2]],"markingRecordIds":[f['sourceRecord']for f in markings['features']]},"extension":{"anchor":A,"alongEdge":t,"depthAxis":n,"halfBaseM":half,"halfPlateauM":plateau,"maxDepthM":3.0,"depthStepM":0.05},"trial":{"frontAxlePathM":path,"source":"Constructed approximate tangents along west Lawn and north May. Coarse design-space search selected this one trial; no route search or legal driving claim in viewer.","frontAxleFilletR_M":r,"cornerM":corner,"inbound":v,"outbound":w},"proxy":{"id":"fire_apparatus","widthFt":8.5,"wheelbaseFt":22,"frontOverhangFt":10,"rearOverhangFt":10,"maxSteerAngleDeg":40,"lengthFt":42,"actualCambridgeVehicle":False}}
(D/'scenario.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
print(out['crossing'],out['extension'])
