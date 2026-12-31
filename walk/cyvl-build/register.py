"""The drives' GPS disagrees by up to a meter. Measure each pass against the others every 10 m and solve for one shift per moment."""
import numpy as np,cv2,json,glob,os,sys,time
from concurrent.futures import ProcessPoolExecutor
from store import read,tiles
from geo import LINE,to_m
PXR=.05; HALF=16; N=int(2*HALF/PXR); STEP=10
def blocks():
    L=to_m(LINE); out=[]
    for a,b in zip(L[:-1],L[1:]):
        n=int(np.hypot(*(b-a))//STEP); out+=[a+(b-a)*i/n for i in range(n)]
    return np.array(out+[L[-1]])
def paths():
    """Where the scanner was, per scan, from every tile's own path."""
    by={}
    for f in glob.glob('poses_20*_traj.npy'):
        T=np.load(f); s=os.path.basename(f)[6:].split('_')[0]
        if np.ndim(T)==2 and len(T): by.setdefault(s,[]).append(T[:,:4])
    return {s:(lambda T:T[np.argsort(T[:,0])])(np.concatenate(v)) for s,v in by.items()}
def visits():
    B=blocks(); out=[]
    for s,T in paths().items():
        for b,c in enumerate(B):
            near=np.hypot(T[:,1]-c[0],T[:,2]-c[1])<12; e=np.flatnonzero(np.diff(np.r_[0,near.astype(int),0]))
            for i,j in zip(e[::2],e[1::2]):
                if j-i>8: out.append(dict(scan=s,block=b,t0=T[i,0],t1=T[j-1,0]))
    return B,out
def raster(a):
    v,c=a; G=[];O=[]
    for d in tiles():
        if os.path.basename(d).split('_')[0]!=v['scan']: continue
        D=read(d); t=D['t']; i,j=np.searchsorted(t,[v['t0'],v['t1']])
        if j-i<2000: continue
        st=max(1,(j-i)//6000000); P=np.array(D['p'][i:j:st]); k=(np.abs(P[:,0]-c[0])<HALF)&(np.abs(P[:,1]-c[1])<HALF)
        if k.sum()<1000: continue
        q=P[k]; cl=np.array(D['cls'][i:j:st])[k]; n=np.array(D['nir'][i:j:st])[k].astype(np.float32); g=cl==40; G.append(np.c_[q[g],n[g]]); O.append(q[~g])
    if not G or sum(map(len,G))<3000: return None
    G,O=np.concatenate(G),np.concatenate(O); ix=lambda q,s:(np.floor((q[:,1]-c[1]+HALF)/s).astype(int),np.floor((q[:,0]-c[0]+HALF)/s).astype(int))
    m=int(2*HALF/.2); y,x=ix(G,.2); key=y*m+x; o=np.lexsort((G[:,2],key)); u,s,ct=np.unique(key[o],return_index=True,return_counts=True); z=np.full(m*m,np.nan,np.float32); w=ct>=3; z[u[w]]=G[o,2][(s+ct//2)[w]]; z=z.reshape(m,m); med=float(np.nanmedian(z))
    y,x=ix(G,PXR); A=np.zeros((N,N),np.float32); C=np.zeros((N,N),np.float32); np.add.at(A,(y,x),np.log1p(G[:,3])); np.add.at(C,(y,x),1); r=cv2.GaussianBlur(A,(0,0),1)/np.maximum(cv2.GaussianBlur(C,(0,0),1),1e-3); ok=cv2.GaussianBlur(C,(0,0),1)>.05; b=cv2.GaussianBlur(r*ok,(0,0),12)/np.maximum(cv2.GaussianBlur(ok.astype(np.float32),(0,0),12),1e-3); paint=np.where(ok,np.clip(r-b,-1,1.5),0).astype(np.float32)
    h=O[:,2]-med; O=O[(h>1.5)&(h<9)]; y,x=ix(O,PXR); W=np.zeros((N,N),np.float32); np.add.at(W,(y,x),1); W=cv2.GaussianBlur(np.log1p(W),(0,0),1.2); return dict(z=z,paint=paint,wall=W,med=med)
def shift(a,b,lim=1.5):
    """How far b must move to sit on a, in meters, with how sure that is."""
    pad=int(lim/PXR)+4; S=0
    for k,w in (('wall',1.),('paint',.7)):
        A,B=a[k]-a[k].mean(),b[k]-b[k].mean(); f=np.fft.rfft2(A)*np.conj(np.fft.rfft2(B)); c=np.fft.irfft2(f,A.shape)/(np.linalg.norm(A)*np.linalg.norm(B)+1e-6); S=S+w*np.roll(c,(pad,pad),(0,1))[:2*pad+1,:2*pad+1]
    y,x=np.unravel_index(S[3:-3,3:-3].argmax(),S[3:-3,3:-3].shape); y+=3;x+=3; pk=S[y,x]; q=lambda l,m,r:.5*(l-r)/(l-2*m+r+1e-12); dx,dy=(x-pad+q(S[y,x-1],pk,S[y,x+1]))*PXR,(y-pad+q(S[y-1,x],pk,S[y+1,x]))*PXR
    T=S.copy(); T[max(0,y-7):y+8,max(0,x-7):x+8]=-1; i,j=int(round(dy/.2)),int(round(dx/.2)); zb=np.roll(b['z'],(i,j),(0,1)); d=a['z']-zb; yy,xx=np.nonzero(np.isfinite(d))
    if len(yy)<150: return None
    flat=0; h=d[yy,xx]; m=d.shape[0]; G=np.c_[np.ones(len(h)),(xx+.5)*.2-HALF,(yy+.5)*.2-HALF]; w=np.ones(len(h)); c=np.array([np.median(h),0,0])
    if np.hypot(G[:,1].mean(),G[:,2].mean())<8 and min(np.ptp(G[:,1]),np.ptp(G[:,2]))>8:      # one drive's height can drift as it goes: fit a slope, take the middle
        flat=1
        for _ in range(12):
            e=np.abs(h-G@c); w=1/(1+(e/max(1.5*np.median(e),.01))**2); c=np.linalg.solve((G*w[:,None]).T@G+np.diag([0,1.,1.]),(G*w[:,None]).T@h)
        if np.hypot(c[1],c[2])>.08: c=np.array([np.median(h),0,0]); flat=0
    return dx,dy,float(c[0]),float(pk),float(pk-T.max()),float(np.median(np.abs(h-G@c))),float(c[1]),float(c[2]),flat
def one_block(a):
    b,c,V=a; R=[(v,raster((v,c))) for v in V]; R=[(v,r) for v,r in R if r]; out=[]
    for i in range(len(R)):
        for j in range(i): 
            s=shift(R[i][1],R[j][1])
            if s: out.append((R[i][0]['k'],R[j][0]['k'])+s)
    return b,out,{v['k']:r['med'] for v,r in R}
if __name__=='__main__':
    t0=time.time(); B,V=visits(); [v.update(k=i) for i,v in enumerate(V)]; print(len(B),'blocks',len(V),'visits',flush=True); jobs=[(b,B[b],[v for v in V if v['block']==b]) for b in range(len(B))]; E=[]
    with ProcessPoolExecutor(5) as ex:
        for b,o,z in ex.map(one_block,jobs):
            E+=o
            for k,x in z.items(): V[k]['z']=x
    for v in V: v['c']=B[v['block']].tolist()
    json.dump(dict(visits=V,edges=E),open('register.json','w')); E=np.array(E); print(len(E),'pairs',round(time.time()-t0),'s'); print('peak',np.percentile(E[:,5],[10,50,90]).round(2),'margin',np.percentile(E[:,6],[10,50,90]).round(2)); g=E[:,6]>.05; print('clear',g.sum(),'|sideways|',np.percentile(np.hypot(E[g,2],E[g,3]),[50,75,95]).round(2),'|height|',np.percentile(np.abs(E[g,4]),[50,75,95]).round(2))
