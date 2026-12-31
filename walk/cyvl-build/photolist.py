import json,time,sys,requests,math,os
from collections import Counter
S=requests.Session()
def ask(lat,lon,r,cam):
    for k in range(7):
        q=S.get('https://openstreet3d.org/v1/photos',params=dict(at=f'{lat},{lon}',radius=r,limit=200,camera=cam),timeout=40)
        if q.ok: return q.json()
        time.sleep(.7*2**k)
    raise SystemExit(q.status_code)
def sweep(lat0,lon0,lat1,lon1,cam,step=45,out={}):
    """Cover a line of street with small circles, splitting any circle that overflows 200."""
    n=max(1,round(math.hypot((lat1-lat0)*111080,(lon1-lon0)*82350)/step))
    def go(la,lo,r):
        d=ask(la,lo,r,cam)
        for p in d['photos']: out[p['id']]=p
        if d['found']>d['returned'] and r>9:
            h=r*.5
            for a,b in((-h,-h),(-h,h),(h,-h),(h,h)): go(la+a/111080,lo+b/82350,r*.72)
    for i in range(n+1): go(lat0+(lat1-lat0)*i/n,lon0+(lon1-lon0)*i/n,32)
    return out
if __name__=='__main__':
    # Mass Ave through Central Square, Sidney St to Inman/Bigelow
    o={}
    sweep(42.36335,-71.10010,42.36690,-71.10610,'360',45,o); print(len(o),flush=True)
    json.dump(list(o.values()),open('central360.json','w')); print(Counter(p['id'].rsplit('-',1)[0] for p in o.values()))
