"""Give curbs a finer mesh than flat pavement, so their edges run straight. usage: curbs.py RAW OUT"""
import numpy as np,json,sys,cv2
from geo import to_m,FT
G=.10; LIFT=95.3; K=3; RAW,OUT=sys.argv[1:3]
z=np.load('F.npz'); F,lo=z['F'],z['lo']; rd=lambda n,t:np.fromfile(f'{RAW}/mesh-{n}.bin',t)
V,U,I,E,D=rd('position','<f4').reshape(-1,3),rd('uv','<f4').reshape(-1,2),rd('index','<u4'),rd('edge',np.uint8),rd('fade',np.uint8); ix=json.load(open(RAW+'/index.json'))
def high(p):
    m=to_m(p.reshape(-1,2).astype(float)); x,y=((m[:,0]-lo[0])/G-.5).astype(np.float32),((m[:,1]-lo[1])/G-.5).astype(np.float32); n=len(x); w=20000; o=np.zeros(n,np.float32)
    for i in range(0,n,w): o[i:i+w]=cv2.remap(F,x[None,i:i+w],y[None,i:i+w],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
    return (o/FT+LIFT).reshape(p.shape[:-1])
s=np.arange(K+1)/K; a,b=np.meshgrid(s,s); B=np.stack([(1-a)*(1-b),a*(1-b),a*b,(1-a)*b],-1).reshape(-1,4)      # corner weights: sw, se, ne, nw
rim={(0,-1):b.ravel()==0,(0,1):b.ravel()==1,(-1,0):a.ravel()==0,(1,0):a.ravel()==1}; J,H=np.meshgrid(np.arange(K),np.arange(K),indexing='ij'); q=(J*(K+1)+H).ravel(); tri=np.c_[q,q+1,q+K+2,q,q+K+2,q+K+1].ravel()
nV,nU,nI,nE,nD=[],[],[],[],[]; nv=ni=split=0
for m in ix['meshes']:
    v,n=m['v']; f,c=m['i']; p,u,e,d,i=V[v:v+n],U[v:v+n],E[v:v+n],D[v:v+n],I[f:f+c]
    if m['kind']=='ground':
        k=i.reshape(-1,6)[:,[0,1,2,5]]; P=p[k][...,:2]; W=int(round(20.48/.32))+1; col,row=k[:,0].astype(int)%W,k[:,0].astype(int)//W
        g=high(np.einsum('kc,ncx->nkx',B,P)); flat=np.einsum('kc,nc->nk',B,high(P)); fine=np.abs(g-flat).max(1)*FT>.02; split+=fine.sum(); S={(x,y) for x,y in zip(col[fine],row[fine])}
        if fine.any():
            L=np.einsum('kc,nc->nk',B,p[k][...,2]); g[~np.isfinite(g)]=0; off=np.array([[(x+dx,y+dy) not in S for dx,dy in rim] for x,y in zip(col[fine],row[fine])]); G_=g[fine]
            for r,mask in enumerate(rim.values()): G_=np.where(off[:,r][:,None]&mask[None],L[fine],G_)      # meet the coarse squares next door
            w=lambda a:np.einsum('kc,nc...->nk...',B,a[k[fine]].astype(float)).reshape((-1,)+a.shape[1:]); xy=w(p[:,:2]); base=n+np.arange(fine.sum())*(K+1)**2
            p=np.r_[p,np.c_[xy,G_.ravel()].astype('<f4')]; u=np.r_[u,w(u).astype('<f4')]; e=np.r_[e,w(e).astype(np.uint8)]; d=np.r_[d,w(d).astype(np.uint8)]; i=np.r_[i.reshape(-1,6)[~fine].ravel(),(base[:,None]+tri[None]).ravel()].astype('<u4')
    m['v']=[nv,len(p)]; m['i']=[ni,len(i)]; nv+=len(p); ni+=len(i); nV.append(p);nU.append(u);nE.append(e);nD.append(d);nI.append(i)
for n,a in (('position',nV),('uv',nU),('index',nI),('edge',nE),('fade',nD)): np.concatenate(a).tofile(f'{OUT}/mesh-{n}.bin')
json.dump(ix,open(OUT+'/index.json','w')); print('split',split,'squares; vertices',len(V),'->',nv)
