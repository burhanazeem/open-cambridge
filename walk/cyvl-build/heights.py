"""Check: at every 10 m, how far apart are the drives' road heights, before and after the correction (raw tiles, not the solver's pairs)."""
import numpy as np,json,os,fixes
from store import read,tiles
from register import blocks
B=blocks(); raw={};new={}
for d in tiles():
    s=os.path.basename(d).split('_')[0]; D=read(d); n=len(D['t'])
    if n<1000: continue
    st=max(1,n//12000000); p=np.array(D['p'][::st]); t=np.array(D['t'][::st]); g=np.array(D['cls'][::st])==40; p,t=p[g],t[g]; f=fixes.move(s,t,p)-p
    for b,c in enumerate(B):
        k=(np.abs(p[:,0]-c[0])<2)&(np.abs(p[:,1]-c[1])<2)
        if k.sum()<30: continue
        for q in np.unique(np.round(t[k]/60)):
            j=np.flatnonzero(k)[np.round(t[k]/60)==q]
            if len(j)>=30: raw.setdefault(b,{})[(s,q)]=np.median(p[j,2]); new.setdefault(b,{})[(s,q)]=np.median(p[j,2]+f[j,2])
r=np.array([np.ptp(list(v.values())) for v in raw.values()]); a=np.array([np.ptp(list(v.values())) for v in new.values()]); z=lambda x:np.percentile(x,[50,75,90,100]).round(3)
print('blocks',len(r),'spread before',z(r),'after',z(a))
for b,v in new.items():
    if np.ptp(list(v.values()))>.08: print('block',b,{f'{s} {int(q*60)%1000000}':(round(float(raw[b][(s,q)]),2),round(float(x),2)) for (s,q),x in v.items()})
