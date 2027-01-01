"""List the photos not matched yet that look at Mass Ave, and fetch them a few at a time."""
import requests,json,numpy as np,os,time,urllib.request,calendar
from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
from potree import utm
from geo import to_ft,dist,O
A=json.load(open('central360.json')); sel={p['id'] for p in json.load(open('central360_sel.json'))}
x,y=utm(np.array([p['lat'] for p in A]),np.array([p['lon'] for p in A])); far=dist(to_ft(np.c_[x-O[0],y-O[1]]))
out=[]
for p,d_ in zip(A,far):
    if p['id'] in sel: continue
    if d_<85: p['t']=datetime.fromisoformat(p['taken'].replace('Z','+00:00')).timestamp(); out.append(p)
out.sort(key=lambda p:(p['scan'],p['t'])); json.dump(out,open('central360_more.json','w')); print('to fetch',len(out),flush=True)
def get(p):
    f='pics/'+p['id'].replace('/','_')+'.jpg'
    if os.path.exists(f): return 1
    for k in range(4):
        try:
            r=requests.get(p['files']['full'],timeout=90); r.raise_for_status(); b=r.content
            if b[:2]!=b'\xff\xd8' or b[-2:]!=b'\xff\xd9': raise IOError('cut short')
            open(f+'.part','wb').write(b); os.rename(f+'.part',f); return 1
        except Exception as e: err=e; time.sleep(3*2**k)
    print('missed',p['id'],err,flush=True); return 0
with ThreadPoolExecutor(4) as ex:
    n=0
    for i,r in enumerate(ex.map(get,out)):
        n+=r
        if i%200==199: print(i+1,n,flush=True)
print('fetched',n,'of',len(out))
