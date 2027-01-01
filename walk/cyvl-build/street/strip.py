"""Straighten the overhead pavement picture into one strip along Mass Ave: 16 pixels a foot. strip.npy (BGR), seen.npy."""
import sys; sys.path.insert(0,'/path/to/work/cyvl')
import numpy as np,cv2,json,os
from geo import to_m
R='/path/to/open-cambridge/walk/cyvl/central/'
K=14; O=np.array([1700.,-4035.])-78*np.array([.6189,.7855]); U=np.array([.7855,-.6189]); U/=np.linalg.norm(U); N=np.array([-U[1],U[0]]); L=2200; W=84   # x along the street, y to its left
def feet(x,y): return O+np.outer(x,U)+np.outer(y,N)
if __name__=='__main__':
    lo=np.load('F.npz')['lo']; h,w=2*W*K,L*K; out=np.lib.format.open_memmap('../pave/strip.npy','w+',np.uint8,(h,w,3)); seen=np.zeros((h,w),np.uint8); TS=20.48; cache={}
    rep=cv2.imread(R+'replaced.png')[...,2]
    for c in range(0,w,2048):
        n=min(2048,w-c); X,Y=np.meshgrid((c+np.arange(n)+.5)/K,W-(np.arange(h)+.5)/K); ft=feet(X.ravel(),Y.ravel()); m=to_m(ft); g=((m-lo)/TS); i=np.floor(g).astype(int); f=g-i; o=np.zeros((h*n,3),np.uint8); s=np.zeros(h*n,np.uint8)
        for k in np.unique(i,axis=0):
            p=R+f'g{k[0]}-{k[1]}.webp'
            if not os.path.exists(p): continue
            im=cv2.imread(p)[::-1]; q=(i==k).all(1); u=(f[q]*im.shape[0]-.5).astype(np.float32); o[q]=cv2.remap(im,u[:,0].reshape(1,-1)[:, :],u[:,1].reshape(1,-1),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0] if len(u)<32000 else np.concatenate([cv2.remap(im,u[a:a+30000,0][None],u[a:a+30000,1][None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0] for a in range(0,len(u),30000)]); s[q]=1
        r=cv2.remap(rep,((ft[:,0]-1359)/.5-.5).astype(np.float32).reshape(h,n),(rep.shape[0]-1-((ft[:,1]+5601)/.5-.5)).astype(np.float32).reshape(h,n),cv2.INTER_LINEAR); out[:,c:c+n]=o.reshape(h,n,3); seen[:,c:c+n]=s.reshape(h,n)*(r>127)
    np.save('../pave/seen.npy',seen); print(out.shape,seen.mean())
    sm=cv2.resize(np.where(seen[...,None]>0,out,60).astype(np.uint8),(w//8,h//8),interpolation=cv2.INTER_AREA); q=sm.shape[1]//3; cv2.imwrite('../pave/all.jpg',np.vstack([sm[:,a*q:(a+1)*q] for a in range(3)]))
