"""UTM meters (minus O) <-> Walk's local feet, and the street-facing walls of the building footprints."""
import json,numpy as np; from potree import utm
O=np.array([326800.,4692400.,0.]); FT=.3048; LIFT=94.8
g=np.array(json.load(open('grid.json'))); x,y=utm(g[:,0],g[:,1]); U=np.c_[x-O[0],y-O[1]]; Q=np.c_[U,np.ones(len(U))]
M=np.linalg.lstsq(Q,g[:,2:],rcond=None)[0]; fit=np.abs(Q@M-g[:,2:]).max(); Mi=np.linalg.inv(M[:2])
def to_ft(p): p=np.asarray(p,float); return p[...,:2]@M[:2]+M[2]
def to_m(f): return (np.asarray(f,float)-M[2])@Mi
import os
if os.path.exists('area.json'): LINE=np.array(json.load(open('area.json'))['line'],float)      # Walk's feet; each stretch of street has a folder of its own
else: LINE=to_ft(np.c_[utm(np.array([42.36320,42.36475,42.36700]),np.array([-71.09985,-71.10263,-71.10640]))]-O[:2])
_q=np.c_[g[:,2:],np.ones(len(g)),g[:,2:]**2,g[:,2]*g[:,3]]; _k=np.linalg.lstsq(_q,g[:,:2],rcond=None)[0]
def to_ll(f): f=np.atleast_2d(f); return np.c_[f,np.ones(len(f)),f**2,f[:,0]*f[:,1]]@_k
def dist(p,L=LINE):
    p=np.atleast_2d(p); m=np.full(len(p),1e9)
    for a,b in zip(L[:-1],L[1:]): u=b-a; s=np.clip(((p-a)@u)/(u@u),0,1); m=np.minimum(m,np.hypot(*(p-a-s[:,None]*u).T))
    return m
def walls(reach=135,minlen=9):
    """Runs of nearly straight footprint edge, outward normal, in feet."""
    out=[]
    for b in json.load(open('sites.json')):
        if not b or not b[3]: continue
        for k,r in [(k,r) for poly in b[3] for k,r in enumerate(poly)]:
            r=np.array(r,float).reshape(-1,2)/10; 
            if dist(r).min()>reach: continue
            if np.allclose(r[0],r[-1]): r=r[:-1]
            A=.5*np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1])
            if (A<0)==(k==0): r=r[::-1]
            n=len(r); E=[(r[i],r[(i+1)%n]) for i in range(n) if np.hypot(*(r[(i+1)%n]-r[i]))>.3]; runs=[]
            for a,c in E:
                d=(c-a)/np.hypot(*(c-a))
                if runs:
                    s,e=runs[-1]; D=e-s; L=np.hypot(*D); D/=L; q=c-s
                    if D@d>.985 and abs(D[0]*q[1]-D[1]*q[0])<.8: runs[-1]=(s,c); continue
                runs.append((a,c))
            if len(runs)>1:
                s,e=runs[-1]; a,c=runs[0]; D=(e-s)/np.hypot(*(e-s)); q=c-s
                if D@((c-a)/np.hypot(*(c-a)))>.985 and abs(D[0]*q[1]-D[1]*q[0])<.8: runs[0]=(s,c); runs.pop()
            for i,(a,c) in enumerate(runs):
                L=np.hypot(*(c-a)); d=(c-a)/L
                if L<minlen or dist((a+c)/2)[0]>reach: continue
                out.append(dict(row=b[4],id=b[0],h=b[1],ring=k,i=i,a=a.tolist(),b=c.tolist(),L=float(L),n=[float(d[1]),float(-d[0])]))
    return out
if __name__=='__main__':
    w=walls(); print('fit error ft',fit,'walls',len(w),'buildings',len({x['row'] for x in w})); c=to_ft([[59.4,16.4]]); print('block center',c); print(LINE)
    json.dump(w,open('walls.json','w'))
