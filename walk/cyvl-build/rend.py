import numpy as np,cv2
def basis(z,h):
    """Sensor axes in world: x forward along heading h, y left, z up along the scanner's axis."""
    x=np.r_[np.cos(h),np.sin(h),0]; x-=z*(x@z); x/=np.linalg.norm(x); return np.stack([x,np.cross(z,x),z])
def pano(P,val,c,R,W=2400,rmin=2.5,rmax=70):
    """Equirect image looking along R's x axis at the middle column. Returns value, range and point index."""
    v=(P-c)@R.T; r=np.linalg.norm(v,axis=1); k=np.flatnonzero((r>rmin)&(r<rmax)); v=v[k]; r=r[k]
    u=(.5-np.arctan2(v[:,1],v[:,0])/(2*np.pi))*W; w=(.5-np.arcsin(v[:,2]/r)/np.pi)*W/2
    o=np.argsort(-r); I=np.full((W//2,W),-1,np.int64); ui=np.clip(u.astype(int),0,W-1); wi=np.clip(w.astype(int),0,W//2-1)
    I[wi[o],ui[o]]=k[o]; D=np.full(I.shape,np.inf,np.float32); D[I>=0]=np.linalg.norm(P[I[I>=0]]-c,axis=1)
    # splat: fill gaps with the nearest surface around, and drop points seen through a nearer one
    m=cv2.erode(np.where(np.isfinite(D),D,1e6).astype(np.float32),np.ones((5,5)))
    I[(D>m*1.06+.15)]=-1; 
    return I
def fill(img,mask,n=4):
    img=img.astype(np.float32).copy(); mask=mask.astype(np.float32).copy()
    for _ in range(n):
        a=cv2.blur(img*mask,(3,3)); b=cv2.blur(mask,(3,3)); new=(mask==0)&(b>0); img[new]=(a/np.maximum(b,1e-6))[new]; mask[new]=1
    return img,mask
