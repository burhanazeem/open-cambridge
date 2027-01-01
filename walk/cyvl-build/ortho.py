"""Straighten photos onto one wall: relief from the scan, color from every photo that can see it."""
import numpy as np,cv2,json,os
from geo import to_m,FT,O
PX=.02                                            # meters per texel
class Pics:
    def __init__(s,n=14): s.c={}; s.n=n
    def __call__(s,i):
        if i not in s.c:
            if len(s.c)>=s.n: s.c.pop(next(iter(s.c)))
            s.c[i]=cv2.imread('pics/'+i.replace('/','_')+'.jpg')
        return s.c[i]
def frame(w,pts=None):
    """Wall frame in meters: origin at the left end seen from the street, u right, n out."""
    a,b=to_m(w['a']),to_m(w['b']); 
    # outward normal: footprints run counterclockwise, so the street is on the right hand of a->b
    u=(b-a)/np.hypot(*(b-a)); n=np.array([u[1],-u[0]]); return a,u,n,float(np.hypot(*(b-a)))
def relief(P,w,front=2.6,back=1.2,cell=.05):
    """Nearest solid surface to the street for each cell. Returns offset grid, mask, z range and plane shift."""
    a,u,n,L=frame(w); q=P[:,:2]-a; s=q@u; d=q@n; k=(s>-.4)&(s<L+.4)&(d<front)&(d>-back); s,d,z=s[k],d[k],P[k,2]
    return a,u,n,L,s,d,z
def equi(v,W,H): 
    r=np.linalg.norm(v,axis=-1); return (.5-np.arctan2(v[...,1],v[...,0])/(2*np.pi))*W-.5,(.5-np.arcsin(v[...,2]/r)/np.pi)*H-.5,r
def depthmap(P,C,R,W=1800,rmax=45):
    v=(P-C); r=np.linalg.norm(v,axis=1); k=(r<rmax)&(r>1.2); v=v[k]@R.T; r=r[k].astype(np.float32); x,y,_=equi(v,W,W//2); D=np.full(W*W//2,1e3,np.float32)
    np.minimum.at(D,np.clip(y.round().astype(int),0,W//2-1)*W+np.clip(x.round().astype(int),0,W-1),r); D=D.reshape(W//2,W); return cv2.erode(D,np.ones((3,3)))
def heights(P,w,near=5.0):
    """Ground and roof line of a wall, in scan meters, from the points themselves."""
    a,u,n,L=frame(w); q=P[:,:2]-a; s=q@u; d=q@n
    g=P[(s>0)&(s<L)&(d>.6)&(d<near),2]; g=np.percentile(g,8) if len(g)>200 else None
    return g
def build(P,w,poses,pics,top=None,px=PX,front=2.4,back=1.0,maxviews=14,cell=.06,verbose=False):
    a,u,n,L=frame(w); g=heights(P,w)
    if g is None: return None
    H=(top if top else w['h']*FT)+.6; z0=g-.25; nw,nh=int(np.ceil(L/px)),int(np.ceil((H+.25)/px)); q=P[:,:2]-a; s=q@u; d=q@n; z=P[:,2]-z0
    k=(s>-.3)&(s<L+.3)&(z>0)&(z<H+.25)&(d>-back)&(d<front); s,d,z=s[k],d[k],z[k]
    if len(s)<3000: return None
    # wall plane: the strongest offset above the ground floor
    hi=z>3.2 if (z>3.2).sum()>4000 else z>.5; h,e=np.histogram(d[hi],np.arange(-back,front,.03)); h=np.convolve(h,[1,2,1],'same'); d0=e[h.argmax()]+.015
    # relief: per cell, the most common depth, limited to things attached to the wall
    cw,ch=int(np.ceil(L/cell)),int(np.ceil((H+.25)/cell)); ci=np.clip((s/cell).astype(int),0,cw-1); cj=np.clip((z/cell).astype(int),0,ch-1); key=cj*cw+ci
    lim=np.where(z>2.3,1.9,.45); ok=(d-d0<lim)&(d-d0>-.9); key,dd=key[ok],(d-d0)[ok]; o=np.lexsort((dd,key)); key,dd=key[o],dd[o]; U,st,ct=np.unique(key,return_index=True,return_counts=True)
    rel=np.full(cw*ch,np.nan,np.float32); rel[U]=dd[st+(ct*.6).astype(int)]; rel=rel.reshape(ch,cw); m=np.isfinite(rel)
    f=np.where(m,rel,0).astype(np.float32); wt=m.astype(np.float32); F=np.zeros_like(f); W_=np.zeros_like(f)
    for sig in (1,3,8,25):
        A,B=cv2.GaussianBlur(f*wt,(0,0),sig),cv2.GaussianBlur(wt,(0,0),sig); t=(W_==0)&(B>.12 if sig<8 else B>1e-4); F[t]=(A/np.maximum(B,1e-9))[t]; W_[t]=1
    F=np.where(m,rel,F); F=cv2.medianBlur(F.astype(np.float32),5); cover=m.mean()
    big=cv2.resize(F,(nw,nh),interpolation=cv2.INTER_LINEAR); xs=(np.arange(nw)+.5)*px; zs=(np.arange(nh)+.5)*px; X,Z=np.meshgrid(xs,zs)
    XYZ=np.stack([a[0]+u[0]*X+n[0]*(d0+big),a[1]+u[1]*X+n[1]*(d0+big),z0+Z],-1)
    cand=[]
    for p in poses:
        C=np.array(p['C']); v=C[:2]-a; dn=v@n-d0; sx=v@u
        if dn<2.5 or p['n']<100: continue
        off=max(0,-sx,sx-L); D=np.hypot(dn,off)
        if D<26 and np.degrees(np.arctan2(off,dn))<65: cand.append((D+abs(sx-L/2)*.1,p))
    cand.sort(key=lambda c:c[0]); 
    # spread the views along the wall instead of taking a cluster at one spot
    pick=[]; 
    for c,p in cand:
        x=(np.array(p['C'])[:2]-a)@u
        if sum(abs(x-y)<1.2 for y in [t[1] for t in pick])<2: pick.append((p,x))
        if len(pick)>=maxviews: break
    if len(pick)<2: return None
    cols=[];wts=[]; near=np.hypot(*(P[:,:2]-a-u*L/2).T)<L/2+30; Pn=P[near]
    for p,x in pick:
        im=pics(p['id']); 
        if im is None: continue
        h_,w_=im.shape[:2]; R=np.array(p['R']); C=np.array(p['C']); v=(XYZ-C)@R.T; ex,ey,r=equi(v,w_,h_); c=cv2.remap(im,ex.astype(np.float32),ey.astype(np.float32),cv2.INTER_LINEAR if r.min()>7 else cv2.INTER_AREA,borderMode=cv2.BORDER_WRAP)
        D=depthmap(Pn,C,R); dx,dy,_=equi(v,D.shape[1],D.shape[0]); dm=cv2.remap(D,dx.astype(np.float32),dy.astype(np.float32),cv2.INTER_NEAREST,borderMode=cv2.BORDER_WRAP); vis=(r<dm*1.02+.35)
        cosn=np.abs((XYZ-C)[...,:2]@n)/r; W=vis*(cosn**2)/(r*r)*np.clip((85-np.degrees(np.arcsin(np.clip(-v[...,2]/r,-1,1))))/20,0,1)
        W*=np.where(ey/h_>.80,0,1); cols.append(c); wts.append(cv2.GaussianBlur((W>0).astype(np.float32),(0,0),6)**2*W)
    return dict(cols=np.array(cols),wts=np.array(wts,np.float32),rel=F,cell=cell,d0=float(d0),z0=float(z0),H=nh*px,L=L,a=a.tolist(),u=u.tolist(),n=n.tolist(),cover=float(cover),views=[p['id'] for p,_ in pick])
def gains(cols,wts):
    """One gain per photo and channel, so exposures agree where photos overlap."""
    K=len(cols); s=8; L=np.log(cols[:,::s,::s].astype(np.float32)+4); W=wts[:,::s,::s]>0; A=[];b=[]
    M=np.zeros((K,K));Y=np.zeros((K,3))
    for i in range(K):
        for j in range(i+1,K):
            k=W[i]&W[j]
            if k.sum()<80: continue
            d=np.median(L[i][k]-L[j][k],0); c=min(k.sum(),4000)/4000; M[i,i]+=c;M[j,j]+=c;M[i,j]-=c;M[j,i]-=c; Y[i]-=c*d; Y[j]+=c*d
    g=np.linalg.solve(M+.02*np.eye(K),Y); return np.exp(np.clip(g,-.8,.8))
def blend(b,keep=4):
    c=b['cols'].astype(np.float32)*gains(b['cols'],b['wts'])[:,None,None,:]; W=b['wts'].copy(); K=len(c)
    # agreement: weighted median across photos, then the best photos near it
    lum=c.mean(-1); lum[W<=0]=np.nan
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore'); med=np.nanmedian(np.where(np.isnan(lum)[...,None],np.nan,c),0)
    dev=np.abs(c-med[None]).max(-1); dev=np.array([cv2.GaussianBlur(np.nan_to_num(x,nan=0),(0,0),4) for x in dev]); A=W*np.exp(-(dev/28)**2)+W*1e-4
    top=np.sort(A,0)[-1]; A=np.where(A>=top*.35,A,0)**3; A=np.array([cv2.GaussianBlur(x,(0,0),2) for x in A])*(W>0); S=A.sum(0); out=(c*A[...,None]).sum(0)/np.maximum(S,1e-20)[...,None]
    return np.clip(out,0,255).astype(np.uint8),(W>0).sum(0)
