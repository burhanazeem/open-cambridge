"""Mass Ave's centre line from Walk's own streets, northwest from Central. prints distance along it."""
import gzip,json,sys,numpy as np
from geo import to_ll,LINE
d=json.loads(gzip.open(sys.argv[1]+'/walk/streets.json.gz').read()); S=[np.array(p[1],float).reshape(-1,2)/10 for p in d['paths'] if p[0].startswith('Massachusetts Ave')]
at=np.array(LINE[-1],float); line=[at]; used=set(); D=np.array([-.63,.77])      # start where Central's export stops, heading northwest
best=min(range(len(S)),key=lambda i:min(np.hypot(*(np.array(q)-at)) for q in S[i])); print('start gap',min(np.hypot(*(q-at)) for q in S[best]).round(1))
for _ in range(80):
    c=[]
    for i,s in enumerate(S):
        if i in used: continue
        for r in (s,s[::-1]):
            j=int(np.hypot(*(r-line[-1]).T).argmin()); g=np.hypot(*(r[j]-line[-1])); rest=r[j:] if g>1 else r[j+1:]
            if len(rest)==0: continue
            v=rest[-1]-line[-1]; n=np.hypot(*v)
            if g<60 and n>5 and v@D/n>.35: c.append((g,-(v@D/n),i,rest))
    if not c: break
    g,_,i,rest=min(c,key=lambda x:(round(x[0]/15),x[1])); used.add(i)
    for q in rest:
        if np.hypot(*(q-line[-1]))>12: line.append(q)
    v=line[-1]-line[max(0,len(line)-6)]; D=v/np.hypot(*v)
L=np.array(line); s=np.r_[0,np.cumsum(np.hypot(*np.diff(L,axis=0).T))]; json.dump(L.tolist(),open('massave_nw.json','w'))
for a in range(0,int(s[-1]),500): q=[np.interp(a,s,L[:,k]) for k in(0,1)]; print(a,np.round(q),to_ll(q)[0].round(5))
