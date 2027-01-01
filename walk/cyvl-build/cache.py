"""What the walls and the pavement need from each scan tile, worked out once and kept."""
import numpy as np,os,json,sys,time
from store import read,tiles,fixed
from ortho import frame
G=.10; CAP=250000
def one(d):
    out='cache3/'+os.path.basename(d)
    if os.path.exists(out+'.npz'): return
    t0=time.time(); a=read(d); n=len(a['t']); W=json.load(open('walls.json')); fr=[frame(w) for w in W]; acc=[[] for _ in W]; H={}
    A=np.array([f[0] for f in fr]); B=np.array([f[0]+f[1]*f[3] for f in fr]); lo=np.minimum(A,B)-6; hi=np.maximum(A,B)+6
    for i in range(0,n,3000000):
        P=fixed(d,a,i,i+3000000); c=np.array(a['cls'][i:i+3000000]); g=P[c==40]
        if len(g):      # lowest third of the ground heights in each 10 cm cell
            x,y=np.floor(g[:,0]/G).astype(np.int64),np.floor(g[:,1]/G).astype(np.int64); key=(y+100000)*1000000+x+100000; o=np.lexsort((g[:,2],key)); key=key[o]; z=g[o,2]; U,s,k=np.unique(key,return_index=True,return_counts=True); m=k>=2; H.setdefault('k',[]).append(U[m]); H.setdefault('z',[]).append(z[s+(k*.3).astype(int)][m]); H.setdefault('n',[]).append(k[m])
        g=P[c!=40]
        if len(g):      # lowest thing that isn't ground in each cell, to find what stands on the road
            x,y=np.floor(g[:,0]/G).astype(np.int64),np.floor(g[:,1]/G).astype(np.int64); key=(y+100000)*1000000+x+100000; o=np.lexsort((g[:,2],key)); U,s,k=np.unique(key[o],return_index=True,return_counts=True); m=k>=3; H.setdefault('sk',[]).append(U[m]); H.setdefault('sz',[]).append(g[o,2][s+(k*.1).astype(int)][m]); H.setdefault('sn',[]).append(k[m])
        o=np.argsort(P[:,0]//4,kind='stable'); P=P[o]; xs=P[:,0]
        for j,(p,u,nn,L) in enumerate(fr):
            q=P[np.searchsorted(xs,lo[j,0]):np.searchsorted(xs,hi[j,0])] if False else P[slice(*np.searchsorted(xs//4,[lo[j,0]//4,hi[j,0]//4+1]))]
            if not len(q): continue
            q=q[(q[:,1]>lo[j,1])&(q[:,1]<hi[j,1])]
            if not len(q): continue
            s=(q[:,:2]-p)@u; t=(q[:,:2]-p)@nn; k=(s>-.2)&(s<L+.2)&(t>-1.35)&(t<5)
            if k.sum()>50: e=np.c_[s[k],t[k],q[k,2]].astype(np.float32); acc[j].append(e[::max(1,len(e)//CAP)])
    r={f'w{j}':np.concatenate(v) for j,v in enumerate(acc) if v}; r.update({'g'+k:np.concatenate(v) for k,v in H.items()}); np.savez(out+'.tmp.npz',**r); os.rename(out+'.tmp.npz',out+'.npz'); print(d,n,len(r),round(time.time()-t0),flush=True)
def walls(ids,files):
    """Same as facade.gather, from the kept files."""
    Z=[np.load(f'cache3/{os.path.basename(f)}.npz') for f in files]; out=[]
    for j in ids:
        A=[z[f'w{j}'] for z in Z if f'w{j}' in z.files]
        if not A: out.append(None); continue
        A=np.concatenate(A)
        if len(A)>2.5e6: A=A[np.random.default_rng(0).choice(len(A),2500000,False)]
        out.append((A[:,0],A[:,1],A[:,2],(A[:,1]>1)&(A[:,1]<4)&(A[:,2]<np.percentile(A[:,2],50))))
    return out
def ground(files,lo,hi):
    nx,ny=((hi-lo)/G).round().astype(int); Z=np.full(nx*ny,np.nan,np.float32); N=np.zeros(nx*ny,np.int32); ox,oy=(lo/G).round().astype(int)
    for f in files:
        a=np.load(f'cache3/{os.path.basename(f)}.npz')
        if 'gk' not in a.files: continue
        K,v,c=a['gk'],a['gz'],a['gn']; x,y=K%1000000-100000-ox,K//1000000-100000-oy; m=(x>=0)&(x<nx)&(y>=0)&(y<ny); x,y,v,c=x[m],y[m],v[m],c[m]; o=np.argsort(y*nx+x,kind='stable'); U=(y*nx+x)[o]; v,c=v[o],c[o]
        while len(U):      # a cell can come up once per block of points
            first=np.r_[True,U[1:]!=U[:-1]]; u,w,k=U[first],v[first],c[first]; old=Z[u]; Z[u]=np.where(np.isnan(old),w,np.where(np.abs(w-old)<.08,(old*N[u]+w*k)/np.maximum(N[u]+k,1),np.minimum(old,w))); N[u]+=k; U,v,c=U[~first],v[~first],c[~first]
    return Z.reshape(ny,nx),N.reshape(ny,nx)
def standing(files,lo,F):
    """Cells of road or sidewalk with something standing on them in most of the scans that saw them: barriers, poles, planters. Passing cars don't count."""
    ny,nx=F.shape; ox,oy=(lo/G).round().astype(int); obj=np.zeros((ny,nx),np.int16); saw=np.zeros((ny,nx),np.int16)
    for f in files:
        a=np.load(f'cache3/{os.path.basename(f)}.npz'); o=np.zeros((ny,nx),bool); g=np.zeros((ny,nx),bool)
        for k,z,b in (('gk','gz',g),('gsk','gsz',o)):
            if k not in a.files: continue
            x,y=a[k]%1000000-100000-ox,a[k]//1000000-100000-oy; m=(x>=0)&(x<nx)&(y>=0)&(y<ny); x,y,v=x[m],y[m],a[z][m]; h=v-F[y,x]; m=(np.abs(h)<.15) if k=='gk' else (h>.15)&(h<1.3); b[y[m],x[m]]=True
        obj+=o&~g; saw+=o|g
    return (obj>=1)&(obj*2>saw)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    os.makedirs('cache3',exist_ok=True)
    with ProcessPoolExecutor(3) as ex: list(ex.map(one,sys.argv[1:] or tiles()))
