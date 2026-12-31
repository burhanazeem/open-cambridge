"""Camera pose for every chosen 360 photo, from matches between the photo and the scan's near-infrared picture."""
import numpy as np,json,cv2,sys,os,glob,time; from scipy.spatial.transform import Rotation as Ro
from rend import *; from traj import trajectory; from store import read,tiles
O=np.array([326800.,4692400.,0.])
def solve(A,B,q,ths=(.03,.012,.006,.004,.004,.004)):
    """A: unit rays in the camera; B: points in the scanner frame. q: rotation vector and camera center."""
    R=Ro.from_rotvec(q[:3]).as_matrix(); c=np.array(q[3:],float)
    for th in ths:
        for _ in range(6):
            v=(B-c)@R.T; n=np.linalg.norm(v,axis=1)[:,None]; u=v/n; e=u-A; r=np.linalg.norm(e,axis=1); w=1/(1+(r/(th*.4))**2); w[r>th]=0
            if (w>0).sum()<12: return None
            Pj=np.eye(3)-u[:,:,None]*u[:,None,:]                       # d(unit)/d(vector) * n
            sk=np.zeros((len(u),3,3)); sk[:,0,1]=-u[:,2];sk[:,0,2]=u[:,1];sk[:,1,0]=u[:,2];sk[:,1,2]=-u[:,0];sk[:,2,0]=-u[:,1];sk[:,2,1]=u[:,0]
            J=np.concatenate([-sk,-(Pj@R)/n[:,:,None]],2); H=np.einsum('nki,n,nkj->ij',J,w,J); g=np.einsum('nki,n,nk->i',J,w,e); dx=-np.linalg.solve(H+1e-9*np.eye(6),g)
            R=Ro.from_rotvec(dx[:3]).as_matrix()@R; c=c+dx[3:]
            if np.abs(dx).max()<1e-6: break
    v=(B-c)@R.T; r=np.linalg.norm(v/np.linalg.norm(v,axis=1)[:,None]-A,axis=1); return R,c,r
def main(files):
    from match import crop,loftr
    clahe=cv2.createCLAHE(3,(8,8)); ph=json.load(open(os.environ.get('PHOTOS','central360_sel.json'))); done={}
    for f in files:
        out='poses_'+os.path.basename(f)+os.environ.get('TAG','')+'.json'
        if os.path.exists(out): continue
        d=read(f)
        if len(d['t'])<2e5: json.dump([],open(out,'w')); continue
        D=dict(p=d['p'],range=d['r'],ring=d['ring']); D['gps-time']=d['t']; T=trajectory(D)
        if np.ndim(T)<2 or not len(T): json.dump([],open(out,'w')); continue
        T=T[T[:,8]>4000]
        if not os.environ.get('TAG'): np.save(out[:-5]+'_traj.npy',T)
        rig=np.zeros(6); rigs=[]; res=[]
        old='poses_'+os.path.basename(f)+'.json'
        if os.environ.get('TAG') and os.path.exists(old):      # start from what this tile already taught us about the mount
            rigs=[np.array(p['rig']) for p in json.load(open(old)) if p['n']>150 and p['speed']>2][-40:]
            if len(rigs): rig=np.median(rigs,0)
        ts=np.array(d['t'])
        for p in ph:
            t=p['t']+.316; i=np.searchsorted(T[:,0],t)     # the camera's clock runs behind the scanner's
            if i<8 or i>len(T)-8 or T[i+5,0]-T[i-5,0]>1.2: continue
            t0=time.time(); at=lambda t:np.array([np.interp(t,T[:,0],T[:,j]) for j in range(1,7)]); c=at(t)
            for w in(.4,1.5,4,12,30):
                a,b=at(t-w)[:3],at(t+w)[:3]; v=b-a
                if np.hypot(*v[:2])>1.5: break
            else: continue
            R=basis(c[3:]/np.linalg.norm(c[3:]),np.arctan2(v[1],v[0]))
            a_,b_=np.searchsorted(ts,t-4),np.searchsorted(ts,t+4); st=max(1,(b_-a_)//2500000); Pk=np.array(d['p'][a_:b_],float); X=Pk[::st]-c[:3]; nir=np.array(d['nir'][a_:b_])[::st]; W=3000; I=pano(X,None,np.zeros(3),R,W); m=I>=0
            if m.mean()<.08: continue
            g=np.zeros(I.shape,np.float32); g[m]=np.log1p(nir[I[m]]); lo,hi=np.percentile(g[m],[2,99]); g=fill(np.clip((g-lo)/(hi-lo+1e-6),0,1)*255,m)[0].astype(np.uint8)
            pf='pics/'+p['id'].replace('/','_')+'.jpg'
            for _ in range(200):
                if os.path.exists(pf): break
                time.sleep(6)
            img=cv2.imread(pf,cv2.IMREAD_REDUCED_GRAYSCALE_2)
            if img is None: continue
            img=cv2.resize(img,(W,W//2),interpolation=cv2.INTER_AREA); A=[];B=[]
            for yaw in ((45,90,135,180,225,270,315,0) if len(rigs)<8 else ((50,130,230,310) if os.environ.get('TAG') else (50,100,150,210,260,310))):
                a,da=crop(img,yaw,8,75,640,512); b,_=crop(g,yaw,8,75,640,512); idx,_=crop(I.astype(np.float64).astype(np.float32),yaw,8,75,640,512,cv2.INTER_NEAREST)
                if (idx>=0).mean()<.05: continue
                x,y=loftr(clahe.apply(a),clahe.apply(b),.4)
                for (u,v_),(s,z) in zip(x,y.round().astype(int)):
                    j=idx[max(z-1,0):z+2,max(s-1,0):s+2]; j=j[j>=0]
                    if len(j): A.append(da[min(int(v_+.5),511),min(int(u+.5),639)]); B.append(X[int(j[0])])
            if len(A)<60: continue
            A,B=np.array(A),np.array(B)@R.T; best=None
            for q in [rig]+([np.r_[np.radians([0,0,y]),0,0,0] for y in(-6,6)] if len(rigs)<4 else []):
                s=solve(A,B,q)
                if s and (best is None or (s[2]<.004).sum()>(best[2]<.004).sum()): best=s
            if best is None or (best[2]<.004).sum()<.3*len(A):      # turning: the direction of travel is not where the car points
                for y in range(-40,41,5):
                    q=rig.copy(); q[2]+=np.radians(y); s=solve(A,B,q,(.06,.025,.01,.004,.004))
                    if s and (best is None or (s[2]<.004).sum()>(best[2]<.004).sum()): best=s
            if not best: continue
            r,cc,e=best; n=int((e<.004).sum()); rv=Ro.from_matrix(r).as_rotvec(); speed=float(np.hypot(*(at(t+.3)-at(t-.3))[:2])/.6)
            res.append(dict(id=p['id'],t=t,n=n,m=len(A),err=float(np.median(e[e<.004])*1e3),rig=np.r_[rv,cc].tolist(),speed=speed,R=(r@R).tolist(),C=(c[:3]+R.T@cc).tolist(),S=R.tolist(),sc=c[:3].tolist()))
            C=c[:3]+R.T@cc; j=slice(np.searchsorted(ts,t-1.1)-a_,np.searchsorted(ts,t+1.1)-a_); v=(Pk[j]-C)@(r@R).T; q=np.linalg.norm(v,axis=1); f=(q>1.5)&(q<60); v,q=v[f],q[f]; w,h=2000,1000
            x=np.clip(((.5-np.arctan2(v[:,1],v[:,0])/(2*np.pi))*w).astype(int),0,w-1); y=np.clip(((.5-np.arcsin(v[:,2]/q)/np.pi)*h).astype(int),0,h-1); dm=np.full(w*h,65535,np.uint16); np.minimum.at(dm,y*w+x,(q*100).astype(np.uint16))
            np.savez_compressed('depth/'+p['id'].replace('/','_')+'.npz',d=dm.reshape(h,w))
            if n>150 and speed>2 and abs(np.degrees(rv[2]-(rig[2] if len(rigs)>5 else rv[2])))<1.5: rigs.append(np.r_[rv,cc]); rig=np.median(rigs[-15:],0)
            if len(res)%4==1: print(p['id'][-22:],len(A),n,'%.2f mrad'%res[-1]['err'],'v%.1f'%speed,np.degrees(rv).round(2),cc.round(2),'%.1fs'%(time.time()-t0),flush=True)
        json.dump(res,open(out,'w')); print(out,len(res),flush=True)
if __name__=='__main__':
    if sys.argv[1:]: main(sys.argv[1:])
    else:
        want=len(json.load(open('tiles.json')))
        while True:
            main(tiles())
            if len(glob.glob('poses_20*.json'))-0>=want or (os.path.exists('area.done') and len(glob.glob('poses_20*.json'))>=len(tiles())): break
            time.sleep(20)
    print('all solved',flush=True)
