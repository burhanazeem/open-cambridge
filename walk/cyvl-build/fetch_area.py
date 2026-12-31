"""All scan points in a corridor, one compact file per tile. Origin is the corridor's own."""
import numpy as np,json,sys,time,requests
from potree import *
O=np.array([326800.,4692400.,0.])
LINE=[(42.36320,-71.09985),(42.36475,-71.10263),(42.36700,-71.10640)]
def tiles(line,r=60):
    o={}
    for (a,b),(c,d) in zip(line[:-1],line[1:]):
        for s in np.linspace(0,1,8):
            for k in range(6):
                q=S.get('https://openstreet3d.org/v1/lidar',params=dict(at=f'{a+(c-a)*s},{b+(d-b)*s}',radius=r),timeout=40)
                if q.ok: break
                time.sleep(1.5**k)
            for t in q.json()['tiles']: o[t['scan'],t['id']]=t
    return o
if __name__=='__main__':
    T={(t['scan'],t['id']):t for t in json.load(open('tiles.json'))}
    from geo import LINE as ROAD,to_m; L=to_m(ROAD)+O[:2]; 
    def dist(p):
        m=np.full(len(p),1e9)
        for a,b in zip(L[:-1],L[1:]):
            u=b-a; s=np.clip(((p-a)@u)/(u@u),0,1); m=np.minimum(m,np.hypot(*(p-a-s[:,None]*u).T))
        return m
    lo,hi=L.min(0)-48,L.max(0)+48
    from store import write
    want=('gps-time','range','ring','near_ir','classification'); names={'gps-time':'t','range':'r','near_ir':'nir','classification':'cls'}
    mine=[k for i,k in enumerate(sorted(T)) if i%2==int(sys.argv[1])]
    for (scan,tid) in mine:
        name=f"{scan.split('/')[-1]}_{tid}"
        if os.path.isdir('area/'+name): continue
        t0=time.time(); near=lambda n:dist(((n['min']+n['max'])/2)[None,:2])[0]<44+np.hypot(*(n['max']-n['min'])[:2])/2
        parts=Tile(scan,tid).read((lo[0],lo[1],hi[0],hi[1]),near,lambda p:dist(p[:,:2])<44,O,want)
        for x in parts:
            for a,b in names.items(): x[b]=x.pop(a)
        print(name,write(name,parts),round(time.time()-t0),flush=True); del parts
