"""Pavement: height raster from every scan, then straight-down color from the photos."""
import numpy as np,cv2,json,glob,sys,os,time
from scipy.ndimage import percentile_filter
from facade import *
from shade import even
from geo import to_ft,LINE,dist,to_m
G=.10                                            # meters per height cell
def bounds(reach=52): 
    L=to_m(LINE); lo=np.floor(L.min(0)-reach); hi=np.ceil(L.max(0)+reach); return lo,hi
def raster(files,lo,hi):
    nx,ny=((hi-lo)/G).round().astype(int); Z=np.full(nx*ny,np.nan,np.float32); N=np.zeros(nx*ny,np.int32)
    for P in (c[k==40] for f in files for c,k in chunks(f)):
        if not len(P): continue
        k=(P[:,0]>lo[0])&(P[:,0]<hi[0])&(P[:,1]>lo[1])&(P[:,1]<hi[1]); P=P[k]; key=((P[:,1]-lo[1])/G).astype(np.int64)*nx+((P[:,0]-lo[0])/G).astype(np.int64); o=np.lexsort((P[:,2],key)); key=key[o]; z=P[o,2]
        U,s,c=np.unique(key,return_index=True,return_counts=True); g=c>=2; U,s,c=U[g],s[g],c[g]; v=z[s+(c*.3).astype(int)]; old=Z[U]; new=np.where(np.isnan(old),v,np.where(np.abs(v-old)<.08,(old*N[U]+v*c)/np.maximum(N[U]+c,1),np.minimum(old,v))); Z[U]=new; N[U]+=c
    return Z.reshape(ny,nx),N.reshape(ny,nx)
def clean(Z):
    """Keep the ground, drop cars, benches and people, and bridge the gaps they leave."""
    m=np.isfinite(Z); s=5; h,w=Z.shape; c=np.full((h//s,w//s),np.nan,np.float32)
    B=Z[:h//s*s,:w//s*s].reshape(h//s,s,w//s,s).transpose(0,2,1,3).reshape(h//s,w//s,-1); import warnings
    with warnings.catch_warnings(): warnings.simplefilter('ignore'); c=np.nanpercentile(B,40,axis=2).astype(np.float32)
    def filled(a):
        k=np.isfinite(a); f=np.where(k,a,0).astype(np.float32); o=np.zeros_like(f); hv=np.zeros(a.shape,bool)
        for sg in (1,3,9,30): 
            A,W_=cv2.GaussianBlur(f,(0,0),sg),cv2.GaussianBlur(k.astype(np.float32),(0,0),sg); t=~hv&(W_>(.1 if sg<30 else 1e-6)); o[t]=(A/np.maximum(W_,1e-9))[t]; hv|=t
        return np.where(k,a,o)
    base=percentile_filter(filled(c),12,size=9); base=cv2.GaussianBlur(base,(0,0),3); big=cv2.resize(base,(w,h)); ok=m&(np.abs(Z-big)<.33)
    c2=np.where(ok,Z,np.nan); c2[ok]=Z[ok]; F=filled(c2.astype(np.float32)); F=cv2.medianBlur(F.astype(np.float32),5)
    for _ in range(3): F=cv2.bilateralFilter(F,11,.035,3.5)      # the road is smoother than the scan's noise; curbs stay
    return F,ok
def patch(x0,y0,n,F,lo,poses,pics,px=.02,maxviews=26,view=False):
    """A square of pavement, n texels a side, from its south-west corner in meters. Row 0 is the south edge."""
    X,Y=np.meshgrid(x0+(np.arange(n)+.5)*px,y0+(np.arange(n)+.5)*px); z=cv2.remap(F,((X-lo[0])/G-.5).astype(np.float32),((Y-lo[1])/G-.5).astype(np.float32),cv2.INTER_LINEAR); XYZ=np.stack([X,Y,z],-1); S=n*px; c=np.array([x0+S/2,y0+S/2]); cand=[]
    for p in poses:
        D=np.hypot(*(np.array(p['C'][:2])-c))
        if D<S*.5+13: cand.append((D,p))
    cand.sort(key=lambda t:t[0]); cols=[];W=[];used=[];per={}
    for D,p in cand:
        if len(cols)>=maxviews: break
        C=np.array(p['C']);R=np.array(p['R']); 
        if any(np.hypot(*(C[:2]-np.array(q['C'][:2])))<1.0 and q['drive']==p['drive'] for q in used): continue
        v,r,ok=blockers(p['id'],XYZ,C,R,True); el=np.degrees(np.arcsin(np.clip(v[...,2]/r,-1,1))); q=ok*np.clip(-v[...,2]/r,0,1)/(r**2)*(r<17)
        if (q>0).mean()<.04: continue
        im=pics(p['id'])
        if im is None: continue
        ex,ey,_=equi(v,im.shape[1],im.shape[0]); c_=cv2.remap(im,ex.astype(np.float32),ey.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); cols.append(even(c_,q>0,px)[0].astype(np.uint8)); W.append(q.astype(np.float32)); used.append(p)
    if len(cols)<2: return None
    im,seen=mix(np.array(cols),np.array(W)); return im,seen,used
if __name__=='__main__':
    lo,hi=np.array([20.,-25.]),np.array([110.,65.]); Z,N=raster(['proto/b4.npz'],lo,hi); F,ok=clean(Z); print('range',F.min(),F.max(),'measured',ok.mean()); po=load_poses(['poses_b4.json']); pics=Pics(26)
    C=np.array([p['C'][:2] for p in po]); print(C[:12].round(1)); m=C[len(C)//3]; t=time.time(); r=patch(m[0]-13,m[1]-13,1300,F,lo,po,pics); im,seen,u=r; print(len(u),time.time()-t); im=im.copy(); im[seen==0]=(255,0,255); cv2.imwrite('g.jpg',im[::-1]); sys.exit()
    d=np.load('proto/b4.npz'); P=d['p']; c=d['cls']; z=P[:,2]
    for k in np.unique(c): q=z[c==k]; print('class',k,len(q),np.percentile(q,[1,25,50,75,99]).round(1))
