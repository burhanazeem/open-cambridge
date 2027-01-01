"""Trace paint and cracks from strip.npy as shapes in Walk's feet."""
import sys; sys.path.insert(0,'../pave')
import numpy as np,cv2,json
from strip import K,W,feet
s=np.load('../pave/strip.npy',mmap_mode='r'); seen=np.load('../pave/seen.npy',mmap_mode='r'); H,WW=seen.shape
def el(ft): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(max(1,int(ft*K))|1,)*2)
def classes(im,ok):
    """0 none, 1 white, 2 yellow, 3 green, 4 red, 5 blue/other"""
    f=im.astype(np.float32); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32); k=ok.astype(np.float32)
    sm=cv2.resize(np.where(ok>0,g,0),None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA).astype(np.uint8); base=cv2.resize(cv2.medianBlur(np.where(sm==0,112,sm).astype(np.uint8),31),(im.shape[1],im.shape[0])).astype(np.float32)
    b,gr,r=cv2.split(f); up=g-base; hi=np.max(f,2); sat=(hi-np.min(f,2))/np.maximum(hi,1)
    c=np.zeros(g.shape,np.uint8)
    c[(up>26)&(sat<.17)]=1
    c[(r-b>34)&(gr-b>22)&(up>-22)]=2
    c[(gr-r>18)&(gr-b>18)]=3
    c[(r-gr>34)&(r-b>26)]=4
    c[ok==0]=0
    return c,up,base
def polys(mask,least,eps):
    cs,hr=cv2.findContours(mask,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); out=[]
    if hr is None: return out
    for i,h in enumerate(hr[0]):
        if h[3]>=0 or cv2.contourArea(cs[i])<least*K*K: continue
        rs=[cs[i]]; j=h[2]
        while j>=0:
            if cv2.contourArea(cs[j])>.035*K*K: rs.append(cs[j])
            j=hr[0][j][0]
        rs=[cv2.approxPolyDP(r,eps*K,True)[:,0] for r in rs]; rs=[r for r in rs if len(r)>2]
        if rs: out.append(rs)
    return out
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]); im=np.array(s[:,a*K:b*K]); ok=np.array(seen[:,a*K:b*K]); im=cv2.bilateralFilter(im,7,18,3)
    c,up,base=classes(im,ok); V=np.full_like(im,95); V[ok==0]=60; col={1:(235,235,235),2:(60,190,230),3:(90,170,90),4:(70,70,190)}
    n=0
    for k in col:
        m=cv2.morphologyEx((c==k).astype(np.uint8),cv2.MORPH_CLOSE,el(.16)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,el(.12))
        for rs in polys(m,.12,.045): cv2.fillPoly(V,[r.reshape(-1,1,2) for r in rs],col[k]); n+=sum(map(len,rs))
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); bh=cv2.morphologyEx(cv2.GaussianBlur(g,(0,0),1),cv2.MORPH_BLACKHAT,el(.45)); m=((bh>13)&(cv2.dilate((c>0).astype(np.uint8),el(.25))==0)&(cv2.erode(ok,el(1))>0)).astype(np.uint8); nc,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=8); L=np.hypot(st[:,2],st[:,3]); keep=(L>1.6*K)&(st[:,4]/np.maximum(L,1)<.3*K); keep[0]=False; V[keep[lab]]=(25,25,25)
    print(n,'points',keep.sum(),'cracks'); y0,y1=int((W-36)*K),int((W+36)*K); q=np.vstack([im[y0:y1],V[y0:y1]]); cv2.imwrite('../pave/t.jpg',q)
