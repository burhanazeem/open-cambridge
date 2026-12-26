import json, math,sys
from pathlib import Path
p=Path(sys.argv[1])
load=lambda n:json.loads((p/n).read_text())
s,m,n=load('scenario.json'),load('map.json'),load('native-receipt.json')
poses=n['poses']; ext=s['extension']
def sub(a,b):return (a[0]-b[0],a[1]-b[1])
def cross(a,b):return a[0]*b[1]-a[1]*b[0]
def dot(a,b):return a[0]*b[0]+a[1]*b[1]
def seg_pt(p,a,b):
 d=sub(b,a); l=dot(d,d);t=max(0,min(1,dot(sub(p,a),d)/l)) if l else 0
 return math.dist(p,(a[0]+d[0]*t,a[1]+d[1]*t))
def edges(p):return zip(p,p[1:]+p[:1])
def segdist(a,b,c,d):
 u,v=sub(b,a),sub(d,c);det=cross(u,v);q=sub(c,a)
 if abs(det)>1e-12 and 0<=cross(q,v)/det<=1 and 0<=cross(q,u)/det<=1:return 0
 return min(seg_pt(a,c,d),seg_pt(b,c,d),seg_pt(c,a,b),seg_pt(d,a,b))
def inside(p,poly):
 cr=[cross(sub(b,a),sub(p,a)) for a,b in edges(poly)]
 return all(x>=-1e-10 for x in cr) or all(x<=1e-10 for x in cr)
def segpoly(a,b,p):
 if inside(a,p) or inside(b,p):return 0
 return min(segdist(a,b,c,d) for c,d in edges(p))
def poly_dist(p,q):
 if any(inside(x,p) for x in q) or any(inside(x,q) for x in p):return 0
 return min(segdist(a,b,c,d) for a,b in edges(p) for c,d in edges(q))
def polygon(depth):
 a=ext['anchor']; u=ext['alongEdge'];v=ext['depthAxis'];b=ext['halfBaseM'];t=ext['halfPlateauM']
 return [[a[i]+q*u[i]+z*v[i] for i in range(2)] for q,z in [(-b,0),(-t,depth),(t,depth),(b,0)]]
mincurb=min((segpoly(*c['points'],p['body']),p['stationM'],c['id']) for p in poses for c in m['curbs'])
print('source curb sample minimum distance, station, ID',mincurb)
for d in [0.05,.5,1,1.5,2,2.1,2.2,2.3,2.4,2.5,3]:
 q=polygon(d); v=min((poly_dist(p['body'],q),p['stationM']) for p in poses)
 print('extension m',d,'nearest sampled body m, station',v)
print('crossing span source',s['crossing']['pavedSpanM'])
