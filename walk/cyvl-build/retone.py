"""Even out the light left in the pavement, over the whole street at once so tiles match. Works on a 10 cm map and changes only broad tone:
cracks, seams, paint, brick and lane color stay as photographed. usage: retone.py RAW OUT [preview]"""
import numpy as np,cv2,glob,os,sys
from ground import bounds; from pave import norm_blur
G=.10; TS=20.48; RAW,OUT=sys.argv[1:3]
def build():
    z=np.load('F.npz'); F,lo=z['F'],z['lo']; ny,nx=F.shape; im=np.zeros((ny,nx,3),np.float32); on=np.zeros((ny,nx),np.uint8); T={}
    for f in glob.glob(RAW+'/g*.webp'):
        i,j=map(int,os.path.basename(f)[1:-5].split('-')); t=cv2.imread(f)[::-1]; T[i,j]=f; x=(np.arange(nx)+.5)*G; a,b=int(np.ceil((i*TS)/G-.5)),int(np.ceil(((i+1)*TS)/G-.5)); c,d=int(np.ceil((j*TS)/G-.5)),int(np.ceil(((j+1)*TS)/G-.5)); d=min(d,ny); b=min(b,nx)
        s=cv2.GaussianBlur(t,(0,0),2); u,v=np.meshgrid((((np.arange(a,b)+.5)*G-i*TS)/.02-.5).astype(np.float32),(((np.arange(c,d)+.5)*G-j*TS)/.02-.5).astype(np.float32)); im[c:d,a:b]=cv2.remap(s,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); on[c:d,a:b]=1
    # only what the finished pavement shows
    import json; from geo import to_m
    ix=json.load(open(OUT+'/index.json')); V=np.fromfile(OUT+'/mesh-position.bin','<f4').reshape(-1,3); I=np.fromfile(OUT+'/mesh-index.bin','<u4'); real=np.zeros((ny,nx),np.uint8)
    for q in ix['meshes']:
        if q['kind']=='ground': k=np.unique(I[q['i'][0]:sum(q['i'])]); p=((to_m(V[q['v'][0]:sum(q['v'])][k][:,:2].astype(float))-lo)/G).astype(int); p=np.clip(p,0,[nx-1,ny-1]); real[p[:,1],p[:,0]]=1
    on&=cv2.morphologyEx(real,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); return F,lo,im,on,T
def gains(F,im,on):
    n=np.array([.62,.86,.98],np.float32); L=np.log(im+6); lum=L@(n/n.sum()); rb=L[...,2]-L[...,0]; gg=L[...,1]-(L[...,0]+L[...,2])/2
    q=cv2.resize(F,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); low=cv2.erode(q,np.ones((23,23),np.uint8)); low=cv2.GaussianBlur(low,(0,0),4); up=(F-cv2.resize(low,F.shape[::-1])>.0); 
    # the road is the low side of the curb: compare with the local floor, allowing for its slope
    curb=F-cv2.GaussianBlur(cv2.resize(low,F.shape[::-1]),(0,0),10); up=curb>np.minimum(.17,.17); up=cv2.medianBlur(up.astype(np.uint8),9)>0
    w0=(on>0)&(im.max(-1)>18); W=w0.astype(np.float32); m=norm_blur(lum,W,2.5/G); mr=norm_blur(rb,W,2.5/G); d=lum-m; paint=(d>.2)&(rb-mr<.32*d); yellow=(rb-mr>.22)&(d>-.02); lane=(gg>.09)
    # flecks of sun are small and round; paint is long or large
    nc,lab,st,_=cv2.connectedComponentsWithStats((paint&~lane&~yellow).astype(np.uint8)); side=np.maximum(st[:,2],st[:,3]); fleck=(st[:,4]<45)&(side<9)&(st[:,4]>.35*st[:,2]*st[:,3]); fleck[0]=False; paint&=~fleck[lab]; brick=cv2.GaussianBlur((L[...,2]-L[...,1]-.0)*W,(0,0),4)>.1
    keep=cv2.dilate((paint|yellow|lane).astype(np.uint8),np.ones((3,3)))>0
    corr=np.zeros_like(lum); cb=np.zeros_like(lum); cr=np.zeros_like(lum)
    for r in (up,~up):
        w=(w0&r&~keep).astype(np.float32); near=norm_blur(lum,w,.17/G); far=norm_blur(lum,w,4/G); c=np.clip(far-near,-.8,.8)*.85; c=np.minimum(c,np.maximum(0,far+.1-cv2.GaussianBlur(lum,(0,0),1))); corr=np.where(r,c,corr)
        if r is up: continue
        k=w>0; b,g,rd=[norm_blur(L[...,q],w,.4/G) for q in range(3)]; tb=np.median((L[...,0]-L[...,1])[k]); tr=np.median((L[...,2]-L[...,1])[k]); cb=np.where(r,(tb-(b-g))*.9,cb); cr=np.where(r,(tr-(rd-g))*.9,cr)      # asphalt is gray, whatever the sky was doing
    s=lambda a:cv2.GaussianBlur(a.astype(np.float32),(0,0),1); u=n/n.mean(); road=(~up).astype(np.float32); one=np.array([1,1,1],np.float32)
    ax=np.where(road[...,None]>0,one,u); out=np.stack([s(corr*ax[...,0]+np.clip(cb,-.6,.6)*(~lane&~brick)),s(corr*ax[...,1]),s(corr*ax[...,2]+np.clip(cr,-.6,.6)*(~lane&~brick))],-1); return out,up,keep
if __name__=='__main__':
    F,lo,im,on,T=build(); g,up,keep=gains(F,im,on); print('correction',np.percentile(np.abs(g[on>0]),[50,90,99]).round(3))
    if len(sys.argv)>3:
        from geo import to_m; R=[]
        new=np.clip(np.exp(np.log(im+6)+g)-6,0,255)
        for c in ((2846,-5035),(2574,-4820),(3000,-5100)):
            x,y=((to_m(np.array(c,float))-lo)/G).astype(int); s=np.s_[y-170:y+170,x-170:x+170]; v=im[s].copy(); k=im[s].copy(); k[up[s]]=k[up[s]]*.5+(120,0,0); k[keep[s]]=(0,255,255); R.append(np.hstack([v[::-1],new[s][::-1],k[::-1]]))
        cv2.imwrite('tone.jpg',cv2.resize(np.vstack(R),None,fx=1.8,fy=1.8,interpolation=cv2.INTER_CUBIC)); sys.exit()
    for (i,j),f in T.items():
        t=cv2.imread(f)[::-1]; c=(np.arange(1024)+.5)*.02; u,v=np.meshgrid(((i*TS+c)/G-.5).astype(np.float32),((j*TS+c)/G-.5).astype(np.float32)); a=cv2.remap(g,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); t=np.clip(np.exp(np.log(t.astype(np.float32)+6)+a)-6,0,255).astype(np.uint8); n=os.path.basename(f)[:-5]
        cv2.imwrite(f'{OUT}/{n}.webp',t[::-1],[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(f'{OUT}/{n}-far.webp',cv2.resize(t,(256,256),interpolation=cv2.INTER_AREA)[::-1],[cv2.IMWRITE_WEBP_QUALITY,80])
    print('toned',len(T))
