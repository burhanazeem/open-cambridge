"""One small shift and tilt per pass of the car, that brings all the passes together.
move(scan,t,p) gives the corrected points; turn(scan,t) the rotation that goes with it."""
import numpy as np,json,functools
def graph(n,I,J,D,W,S,sw,ridge):
    M=np.zeros((n,n)); b=np.zeros((n,D.shape[1])); q=sw**2      # X[j]-X[i] = what moves j onto i
    np.add.at(M,(I,I),W);np.add.at(M,(J,J),W);np.add.at(M,(I,J),-W);np.add.at(M,(J,I),-W); np.add.at(b,J,W[:,None]*D);np.add.at(b,I,-W[:,None]*D)
    a,c=S.T; np.add.at(M,(a,a),q);np.add.at(M,(c,c),q);np.add.at(M,(a,c),-q);np.add.at(M,(c,a),-q); M[np.arange(n),np.arange(n)]+=1/ridge**2; return np.linalg.solve(M,b)
def robust(n,E,cols,S,sw,sig,ridge):
    I,J=E[:,0].astype(int),E[:,1].astype(int); D=E[:,cols]; w=np.ones(len(E))
    for _ in range(40): X=graph(n,I,J,D,w/sig**2,S,sw,ridge); r=np.linalg.norm(X[J]-X[I]-D,axis=1); w=1/(1+(r/(1.7*sig))**2)
    return X,X[J]-X[I]-D
def solve(verbose=False):
    R=json.load(open('register.json')); V=R['visits']; E=np.array([e for e in R['edges'] if e[6]>.08 and e[7]<.08]); n=len(V); mid=np.array([(v['t0']+v['t1'])/2 for v in V]); S=[]; scans=sorted({v['scan'] for v in V})
    by={s:sorted([i for i in range(n) if V[i]['scan']==s],key=lambda i:mid[i]) for s in scans}
    for k in by.values(): S+=[(a,b,mid[b]-mid[a]) for a,b in zip(k[:-1],k[1:]) if mid[b]-mid[a]<60]
    P=np.array([(a,b) for a,b,_ in S]); dt=np.array([x for *_,x in S])
    X,q=robust(n,E,[2,3,4],P,1/(.03+.02*dt),.03,.5); F=E[E[:,10]>0]; G,g=robust(n,F,[8,9],P,1/(.002+.0006*dt),.002,.02)
    if verbose:
        z=lambda a:np.percentile(a,[50,75,95]).round(4); D=E[:,2:5]; print('pairs',len(E),'of',len(R['edges']),'with a slope',len(F)); print('sideways',z(np.hypot(*D[:,:2].T)),'->',z(np.hypot(*q[:,:2].T))); print('height',z(np.abs(D[:,2])),'->',z(np.abs(q[:,2]))); print('slope',z(np.hypot(*F[:,8:10].T)),'->',z(np.hypot(*g.T)))
    T={}
    for s,k in by.items():
        k=[i for i in k if 'z' in V[i]]
        if not k: continue
        c=np.array([V[i]['c']+[V[i]['z']] for i in k]); w=np.c_[G[k,1],-G[k,0],np.zeros(len(k))]; T[s]=(mid[k],X[k]-np.cross(w,c),w)      # shift = a + w x p
    return T
@functools.lru_cache(1)
def table(): return solve()
def at(scan,t):
    t=np.atleast_1d(np.asarray(t,float))
    if scan not in table(): return np.zeros((len(t),3)),np.zeros((len(t),3))
    m,a,w=table()[scan]; j=np.clip(np.searchsorted(m,t),1,max(len(m)-1,1)); i=j-1; j=np.minimum(j,len(m)-1); gap=np.maximum(m[j]-m[i],1e-6); f=np.clip((t-m[i])/gap,0,1); f=np.where(gap>15,(f>.5).astype(float),f)[:,None]; ok=(np.abs(m[None]-t[:,None]).min(1)<60)[:,None] if len(t)<1000 else (np.minimum(np.abs(m[i]-t),np.abs(m[j]-t))<60)[:,None]; return ok*(a[i]*(1-f)+a[j]*f),ok*(w[i]*(1-f)+w[j]*f)
def move(scan,t,p): p=np.asarray(p,float); a,w=at(scan,t); return p+a+np.cross(w,p)
def turn(scan,t):
    x,y,z=at(scan,t)[1][0]; U,_,Vt=np.linalg.svd(np.eye(3)+np.array([[0,-z,y],[z,0,-x],[-y,x,0]])); return U@Vt
if __name__=='__main__': solve(True)
