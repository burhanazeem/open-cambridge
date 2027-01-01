"""Wall textures with relief for every street-facing wall, from the scan and all photos that see it."""
import numpy as np,cv2,json,os,sys,glob,time
from geo import to_m,to_ft,FT,O
from ortho import equi,gains,Pics,frame
from car import clear
from store import chunks; from shade import wall_tint; from light import sun
cv2.setNumThreads(1); PX=.02; CELL=.06; BACK,FRONT=1.3,2.2
def load_poses(files,verbose=False):
    by={}
    for f in files:
        for p in json.load(open(f)):
            if p['n']>=120: p['drive']=p['id'].rsplit('-',1)[0]; q=by.setdefault(p['drive'],{}); q[p['id']]=max(p,q.get(p['id'],p),key=lambda t:t['n'])
    # a drive with a long pause in it is really two runs, and the clocks drift apart between them
    runs={}
    for k,L in by.items():
        L=sorted(L.values(),key=lambda p:p['t']); g=0
        for i,p in enumerate(L): g+=i>0 and p['t']-L[i-1]['t']>240; p['drive']=f'{k}#{g}'; runs.setdefault(p['drive'],{})[p['id']]=p
    import fixes
    for L in runs.values():
        for p in L.values(): s=p['id'].split('/')[2]; p['C']=fixes.move(s,p['t']+.316,[p['C']])[0].tolist(); p['R']=(np.array(p['R'])@fixes.turn(s,p['t']+.316).T).tolist()
    by=runs; out=[]
    for k,L in by.items():
        L=list(L.values()); Q=np.array([p['rig'] for p in L]); v=np.array([p['speed'] for p in L]); w=np.array([min(p['n'],800) for p in L],float); A=np.c_[np.ones(len(v)),v]; g=np.ones(len(L),bool); c=[0,.3]
        # the camera sits over the scanner; its clock offset shows up as a forward shift that grows with speed
        for _ in range(6):
            if len(L)>=8 and np.ptp(v[g])>2: W=w*g; c=np.linalg.solve((A*W[:,None]).T@A+np.diag([200.,.1]),(A*W[:,None]).T@Q[:,3])
            elif g.any(): c=[0,np.median(Q[g,3]/np.maximum(v[g],1))]
            m=np.median(Q[g],0) if g.any() else np.median(Q,0); g=(np.abs(Q[:,3]-A@c)<.4)&(np.abs(Q[:,4]-m[4])<.4)&(np.abs(Q[:,5]-m[5])<.3)&(np.abs(Q[:,0]-m[0])<.06)&(np.abs(Q[:,1]-m[1])<.06)
        if verbose: print(k,len(L),'kept',int(g.sum()),'forward %.2f lag %.3f'%tuple(c),m.round(3))
        out+=[p for p,x in zip(L,g) if x]
    return out
DM={}
def depth(i):
    if i not in DM:
        if len(DM)>60: DM.pop(next(iter(DM)))
        f='depth/'+i.replace('/','_')+'.npz'; d=np.load(f)['d'].astype(np.float32)/100 if os.path.exists(f) else None
        if d is not None: d[d>600]=1e3; d=cv2.erode(d,np.ones((3,3)))
        DM[i]=d
    return DM[i]
def visible(XYZ,C,R,i,slack=.3):
    v=(XYZ-C)@R.T; D=depth(i); r=np.linalg.norm(v,axis=-1)
    if D is None: return v,r,np.ones(r.shape,bool)
    x,y,_=equi(v,D.shape[1],D.shape[0]); d=cv2.remap(D,x.astype(np.float32),y.astype(np.float32),cv2.INTER_NEAREST,borderMode=cv2.BORDER_WRAP); return v,r,r<d*1.015+slack
def blockers(i,XYZ,C,R,ground=False):
    """Soft mask that also keeps clear of a blocker's edge, since the scan is sparser than the photo."""
    v,r,ok=visible(XYZ,C,R,i)
    if ground:      # seen at a low angle, the road's own depth jumps between laser rings, so only count what stands up off it
        D=depth(i)
        if D is not None: x,y,_=equi(v,D.shape[1],D.shape[0]); d=cv2.remap(D,x.astype(np.float32),y.astype(np.float32),cv2.INTER_NEAREST,borderMode=cv2.BORDER_WRAP); ok=ok|((r-d)*np.clip(-v[...,2]/r,0,1)<.22)
    k=cv2.erode(ok.astype(np.uint8),np.ones((9,9))); return v,r,cv2.GaussianBlur(k.astype(np.float32),(0,0),5)*ok*clear(v)
def layers(F,m):
    """A front is a few flat layers: wall, trim, glass. Snap the scan to them, since a gradual slope between two would bend the picture."""
    n=min(F.shape); w=(m&(np.abs(F)<.25)).astype(np.float32)+1e-4; sg=min(3/CELL,n/3); T=cv2.GaussianBlur(np.clip(F,-.25,.25)*w,(0,0),sg)/cv2.GaussianBlur(w,(0,0),sg)*.8; r=F-T      # the wall itself can lean or bow a little
    h,e=np.histogram(r[m],np.arange(-.5,2,.02)); h=np.convolve(h.astype(float),np.array([1,2,3,2,1])/9,'same'); c=e[:-1]+.01; pk=[]; H=h.copy()
    while len(pk)<9 and H.max()>max(12,.006*m.sum()): k=int(H.argmax()); pk.append(c[k]); H[np.abs(c-c[k])<.10]=0
    if not pk: return np.zeros_like(F)
    ms=m.astype(np.float32)+.04; V=np.array([cv2.GaussianBlur(np.minimum(np.abs(r-p),.2)*ms,(0,0),1.3)/cv2.GaussianBlur(ms,(0,0),1.3) for p in pk]); lab=V.argmin(0)
    lines=lambda x:.5*(cv2.blur(x,(21,3))+cv2.blur(x,(3,21)))+.5*np.maximum(cv2.blur(x,(21,3)),cv2.blur(x,(3,21)))      # edges on a front mostly run level or upright
    for _ in range(6): lab=np.array([lines((lab==q).astype(np.float32))-1.5*V[q] for q in range(len(pk))]).argmax(0)
    return (np.array(pk)[lab]+T).astype(np.float32)
def wall(w,pts,poses,pics,maxviews=22):
    a,u,n,L=frame(w); s,d,z,near=pts
    if len(s)<4000: return None
    g=z[near]; 
    if len(g)<100: return None
    z0=float(np.percentile(g,20))-.12; z=z-z0; Hmax=w['h']*FT+1.0
    k=(z>0)&(z<Hmax)&(d>-BACK)&(d<FRONT); s,d,z=s[k],d[k],z[k]
    hi=z>3 if (z>3).sum()>3000 else z>.6
    if hi.sum()<1500: return None
    h,e=np.histogram(d[hi],np.arange(-BACK,1.3,.03)); h=np.convolve(h,[1,2,1],'same'); d0=float(e[h.argmax()]+.015)
    cw,ch=int(np.ceil(L/CELL)),int(np.ceil(Hmax/CELL)); ok=(d-d0<np.where(z>2.2,1.9,.5))&(d-d0>-.8)&(s>0)&(s<L); s,d,z=s[ok],d[ok]-d0,z[ok]
    key=np.clip((z/CELL).astype(int),0,ch-1)*cw+np.clip((s/CELL).astype(int),0,cw-1); o=np.lexsort((d,key)); key,d=key[o],d[o]; U,st,ct=np.unique(key,return_index=True,return_counts=True)
    keep=ct>=2; U,st,ct=U[keep],st[keep],ct[keep]; rel=np.full(cw*ch,np.nan,np.float32); rel[U]=d[st+(ct*.55).astype(int)]; rel=rel.reshape(ch,cw); rel[rel<-.42]=np.nan; m=np.isfinite(rel)
    # roofline: the highest well-covered cell in each column that belongs to this wall
    solid=(m&(np.abs(np.nan_to_num(rel,nan=9))<.75)).astype(np.uint8); solid=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,np.ones((15,15))); solid=cv2.morphologyEx(solid,cv2.MORPH_OPEN,np.ones((7,7)))
    top=np.where(solid.any(0),ch-1-solid[::-1].argmax(0),0)*CELL; 
    if (top>2).mean()<.35: return None
    x=np.arange(cw); g=top>2; top=np.interp(x,x[g],top[g]); pad=np.pad(top,20,'edge'); top=np.array([np.median(pad[i:i+41]) for i in range(cw)])*.7+top*.3; top=np.minimum(top+.12,Hmax)
    if L>10:      # a taller neighbour showing at either end is not this wall
        for t in (top,top[::-1]): e,f=int(2.5/CELL),int(6.5/CELL); lim=float(np.median(t[e:f]))+.5; t[:e]=np.minimum(t[:e],lim) if t[0]>lim+1 else t[:e]
    H=float(top.max())+.05; ch=int(np.ceil(H/CELL)); rel=rel[:ch]; m=m[:ch]; f=np.where(m,rel,0).astype(np.float32); wt=m.astype(np.float32); F=np.zeros_like(f); have=np.zeros_like(f)
    for sg in (1,2.5,7,30):
        A,B=cv2.GaussianBlur(f*wt,(0,0),sg),cv2.GaussianBlur(wt,(0,0),sg); t=(have==0)&(B>(.15 if sg<7 else 1e-5)); F[t]=(A/np.maximum(B,1e-9))[t]; have[t]=1
    F=layers(np.where(m,rel,F).astype(np.float32),m)
    nw,nh=int(np.ceil(L/PX)),int(np.ceil(H/PX)); big=cv2.resize(F,(nw,nh),interpolation=cv2.INTER_NEAREST); big=cv2.GaussianBlur(big,(0,0),1.5); X,Z=np.meshgrid((np.arange(nw)+.5)*L/nw,(np.arange(nh)+.5)*H/nh); XYZ=np.stack([a[0]+u[0]*X+n[0]*(d0+big),a[1]+u[1]*X+n[1]*(d0+big),z0+Z],-1)
    cand=[]
    for p in poses:
        C=np.array(p['C']); v=C[:2]-a; dn=v@n-d0; sx=v@u
        if dn<2.5: continue
        off=max(0,-sx,sx-L); D=np.hypot(dn,off)
        if D<30 and np.degrees(np.arctan2(off,dn))<62: cand.append((D-min(p['n'],1500)/500,p,sx))
    cand.sort(key=lambda c:c[0]); pick=[]
    for c,p,x in cand:
        if sum(abs(x-y)<1.6 and p['drive']==q['drive'] for q,y in pick)<1: pick.append((p,x))
        if len(pick)>=maxviews: break
    if len(pick)<2: return None
    cols=[];W=[];used=[]
    for p,x in pick:
        C=np.array(p['C']);R=np.array(p['R']); v,r,ok=blockers(p['id'],XYZ,C,R)
        el=np.degrees(np.arcsin(np.clip(v[...,2]/r,-1,1))); cs=np.abs((XYZ-C)[...,:2]@n)/r; q=ok*cs**1.5/(r*r)*(cs>.2)
        if (q>0).mean()<.02: continue
        im=pics(p['id'])
        if im is None: continue
        ex,ey,_=equi(v,im.shape[1],im.shape[0]); cols.append(np.clip(cv2.remap(im,ex.astype(np.float32),ey.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)*wall_tint(n,sun(p['t'])),0,255).astype(np.uint8)); W.append(q.astype(np.float32)); used.append(p['id'])
    if len(cols)<2: return None
    if len(cols)>1: from pave import settle; cols,W,_=settle(cols,W,PX,.3,1.); h_,w_=cols[0].shape[:2]; X,Z=X[:h_,:w_],Z[:h_,:w_]
    im,seen=mix(np.array(cols),np.array(W)); T=np.interp(X[0],(np.arange(cw)+.5)*CELL,top); alpha=(Z<T[None])
    return dict(im=im,seen=seen,alpha=alpha,F=F,top=top,H=nh*PX if 0 else H,L=L,a=a,u=u,n=n,d0=d0,z0=z0,used=used,agree=mix.agree,cover=float(m[(np.arange(m.shape[0])[:,None]+.5)*CELL<top[None]].mean()),rect=float(m.mean()))
def sharp(c):
    g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(np.float32); return cv2.GaussianBlur(np.abs(cv2.Laplacian(g,cv2.CV_32F)),(0,0),7)
def mix(cols,W):
    c=cols.astype(np.float32)*gains(cols,W)[:,None,None,:]; on=W>0; s=4
    small=np.where(on[:,::s,::s,None],c[:,::s,::s],np.nan)
    import warnings
    with warnings.catch_warnings(): warnings.simplefilter('ignore'); med=np.nanmedian(small,0)
    med=np.nan_to_num(med,nan=0).astype(np.float32); med=cv2.resize(med,(c.shape[2],c.shape[1])); A=np.empty_like(W)
    sh=np.array([sharp(x) for x in cols])*on; ref=np.sort(sh,0)[-min(3,len(sh))]+1.5
    for i in range(len(c)):
        dev=cv2.GaussianBlur(np.abs(c[i]-med).max(-1),(0,0),4); A[i]=W[i]*(np.exp(-(dev/26)**2)+2e-4)*np.clip((sh[i]+.8)/ref,.08,1)**1.5
    A=np.where(A>=A.max(0)*.4,A,0); A=np.array([cv2.GaussianBlur(x,(0,0),2.5) for x in A])*on; S=A.sum(0); out=(c*A[...,None]).sum(0)/np.maximum(S,1e-25)[...,None]
    # how well single photos agree with the blend in their fine detail, where at least two saw the spot
    f=lambda x:(lambda g:g-cv2.GaussianBlur(g,(0,0),6))(cv2.cvtColor(np.clip(x,0,255).astype(np.uint8)[::2,::2],cv2.COLOR_BGR2GRAY).astype(np.float32)); base=f(out); sc=[]
    for i in range(len(c)):
        k=(on[i]&(on.sum(0)>1))[::2,::2]
        if k.sum()>4000: a,b=f(c[i])[k],base[k]; sc.append((np.corrcoef(a,b)[0,1],k.sum()*W[i][::2,::2][k].mean()))
    mix.agree=float(np.average([a for a,_ in sc],weights=[b for _,b in sc])) if sc else 0.
    return np.clip(out,0,255).astype(np.uint8),on.sum(0)
def gather(walls,files,voxel=None):
    """Points near each wall, from every scan, in that wall's own frame."""
    fr=[frame(w) for w in walls]; acc=[[] for _ in walls]
    for P in (c for f in files for c,_ in chunks(f)):
        gx=(P[:,0]//4).astype(np.int32); gy=(P[:,1]//4).astype(np.int32); x0,y0=gx.min(),gy.min(); nx=gx.max()-x0+1; key=(gy-y0)*nx+gx-x0; o=np.argsort(key,kind='stable'); ks=key[o]; 
        for i,(a,u,n,L) in enumerate(fr):
            cells=set(); 
            for s in np.arange(-2,L+3,2):
                for t in (-1.3,0,2,4,5): q=a+u*s+n*t; cells.add((int(q[1]//4)-y0,int(q[0]//4)-x0))
            idx=[o[np.searchsorted(ks,cy*nx+cx):np.searchsorted(ks,cy*nx+cx+1)] for cy,cx in cells if 0<=cx<nx and cy>=0]
            if not idx: continue
            q=P[np.concatenate(idx)]; s=(q[:,:2]-a)@u; t=(q[:,:2]-a)@n; k=(s>-.2)&(s<L+.2)&(t>-1.35)&(t<5)
            if k.any(): e=np.c_[s[k],t[k],q[k,2]].astype(np.float32); acc[i].append(e[::max(1,len(e)//400000)])
    out=[]
    for A in acc:
        if not A: out.append(None); continue
        A=np.concatenate(A); 
        if len(A)>3e6: A=A[np.random.default_rng(0).choice(len(A),3000000,False)]
        # the sidewalk in front sets the wall's foot
        out.append((A[:,0],A[:,1],A[:,2],(A[:,1]>1)&(A[:,1]<4)&(A[:,2]<np.percentile(A[:,2],50))))
    return out
