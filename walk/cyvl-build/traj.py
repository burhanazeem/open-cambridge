import numpy as np
def frames(d,minpts=3000):
    gs=np.array(d['gps-time']); o=np.arange(len(gs)) if (np.diff(gs)>=0).all() else np.argsort(gs,kind='stable'); gs=gs[o]; b=np.r_[0,np.flatnonzero(np.diff(gs)>.01)+1,len(gs)]
    return [(gs[a:z].mean(),o[a:z]) for a,z in zip(b[:-1],b[1:]) if z-a>=minpts]
def solve(P,r,c):
    w=np.ones(len(r))
    for i in range(12):
        v=c-P; n=np.linalg.norm(v,axis=1); J=v/n[:,None]; e=n-r; s=max(np.median(np.abs(e))*1.5,.004); w=1/(1+(e/s)**2)
        H=(J*w[:,None]).T@J; dx=np.linalg.solve(H,-(J*w[:,None]).T@e); c=c+dx
        if np.abs(dx).max()<1e-5: break
    return c,np.median(np.abs(e))
def trajectory(d,ringmin=300):
    P0=np.array(d['p'][::max(1,len(d['p'])//20000)],float).mean(0); out=[]; c=None; rng=np.random.default_rng(0)
    for t,i in frames(d):
        k=i[d['range'][i]>2]; k.sort()
        if len(k)>9000: k=np.sort(rng.choice(k,9000,False))
        r=np.array(d['range'][k],float); p=np.array(d['p'][k],float)-P0
        if c is None:
            best=None
            for s in (p[np.argsort(r)[:200]].mean(0),p.mean(0)): 
                q=solve(p,r,s+[0,0,1.]); best=q if best is None or q[1]<best[1] else best
        else: best=solve(p,r,c)
        c,e=best; v=(p-c)/np.linalg.norm(p-c,axis=1)[:,None]; ring=d['ring'][k]; M=np.zeros((3,3)); 
        for u in np.unique(ring):
            q=v[ring==u]; 
            if len(q)>25: q=q-q.mean(0); M+=q.T@q
        w,V=np.linalg.eigh(M); z=V[:,0]*np.sign(V[2,0]); out.append(np.r_[t,c+P0,z,e,len(i),w[0]/max(w[1],1e-9)])
    return np.array(out)
if __name__=='__main__':
    d=dict(np.load('b4.npz')); T=trajectory(d); np.save('traj4.npy',T); np.set_printoptions(precision=4,suppress=True,linewidth=170)
    print(len(T)); g=T[(T[:,8]>20000)]; print(g[::25][:26]); v=np.diff(g[:,1:4],axis=0)/np.diff(g[:,0])[:,None]; print('speed',np.percentile(np.linalg.norm(v,axis=1),[0,25,50,75,100]),'range err med',np.median(g[:,7]))
