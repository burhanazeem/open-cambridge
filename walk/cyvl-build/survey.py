"""What OpenStreet3D holds along this folder's street. usage: survey.py"""
import json,numpy as np,time
from geo import *; from photolist import ask,S; from collections import Counter
s=np.r_[0,np.cumsum(np.hypot(*np.diff(LINE,axis=0).T))]; at=np.array([[np.interp(x,s,LINE[:,k]) for k in(0,1)] for x in np.arange(0,s[-1]+75,150).clip(0,s[-1])]); o={}; T={}
def go(la,lo,r):
    d=ask(la,lo,r,'360')
    for p in d['photos']: o[p['id']]=p
    if d['found']>d['returned'] and r>9:
        h=r*.5
        for a,b in((-h,-h),(-h,h),(h,-h),(h,h)): go(la+a/111080,lo+b/82350,r*.72)
for la,lo in to_ll(at):
    go(la,lo,32)
    for k in range(7):
        q=S.get('https://openstreet3d.org/v1/lidar',params=dict(at=f'{la},{lo}',radius=45),timeout=40)
        if q.ok: break
        time.sleep(.7*2**k)
    q.raise_for_status()
    for t in q.json()['tiles']: T[t['scan'],t['id']]=t
json.dump(list(o.values()),open('central360.json','w')); json.dump(list(T.values()),open('tiles.json','w'))
print('feet',s[-1].round(),'photos',len(o),'tiles',len(T),'points %.0fM'%(sum(t['points'] for t in T.values())/1e6)); print(Counter(p['id'].rsplit('-',1)[0] for p in o.values()))
