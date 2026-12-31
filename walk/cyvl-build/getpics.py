import json,sys,os,datetime as D,numpy as np,requests
from concurrent.futures import ThreadPoolExecutor
from potree import S,utm
def T(p): return D.datetime.fromisoformat(p['taken'].replace('Z','+00:00')).timestamp()
def choose(ph,space=2.2):
    """Per drive, keep a photo every few meters, using positions smoothed over repeats."""
    g={}
    for p in ph: p['t']=T(p); g.setdefault(p['id'].rsplit('-',1)[0],[]).append(p)
    out=[]
    for k,v in g.items():
        v.sort(key=lambda p:p['t']); last=None
        for p in v:
            q=np.array(utm(p['lat'],p['lon']))
            if last is None or np.hypot(*(q-last))>space or p['t']-lt>60: out.append(p); last=q; lt=p['t']
    return out
def get(p):
    f='pics/'+p['id'].replace('/','_')+'.jpg'
    if not os.path.exists(f):
        r=S.get(p['files']['full'],timeout=90); r.raise_for_status(); open(f+'.p','wb').write(r.content); os.rename(f+'.p',f)
    return os.path.getsize(f)
if __name__=='__main__':
    ph=choose(json.load(open(sys.argv[1]))); print(len(ph),flush=True); json.dump(ph,open(sys.argv[1].replace('.json','_sel.json'),'w'))
    with ThreadPoolExecutor(6) as ex: z=list(ex.map(get,ph)); print(sum(z)/1e9,'GB')
