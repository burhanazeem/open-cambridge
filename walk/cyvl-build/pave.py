"""Pavement seen from straight above, mixed from every photo that has a good look at it."""
import numpy as np,cv2,warnings
from facade import blockers,equi,Pics
from shade import even
G=.10; PAD=64
hp=lambda x,s:x-cv2.GaussianBlur(x,(0,0),s)
def norm_blur(x,w,s):
    n=cv2.GaussianBlur(w,(0,0),s); y=cv2.GaussianBlur(x*(w if x.ndim==2 else w[...,None]),(0,0),s); return y/np.maximum(n if x.ndim==2 else n[...,None],1e-4)
def fleck(im,ok,px):
    """Take out small patches of sun or shade the first pass missed. Sunlight is warmer than shade; white paint isn't, and yellow paint and brick lean another way."""
    L=np.log(im.astype(np.float32)+6); w=ok.astype(np.float32); a=norm_blur(L,w,.05/px); b=norm_blur(L,w,.9/px); d=a-b
    rb=d[...,2]-d[...,0]; gb=d[...,1]-d[...,0]; rg=d[...,2]-d[...,1]; lum=d.mean(-1)
    s=np.where(np.sign(rb)==np.sign(lum),np.sign(lum)*np.minimum(np.abs(rb)/.36,np.abs(lum)/.82),0)
    kind=np.exp(-((rg-.12*s)/.09)**2-((gb-.24*s)/.13)**2)      # how much the color shift looks like light and not like paint
    s=np.clip(s*kind,-1,1)*np.clip(np.abs(s)*5-.35,0,1); s=cv2.GaussianBlur(s.astype(np.float32),(0,0),.03/px)
    return np.clip(np.exp(L-s[...,None]*np.array([.62,.86,.98],np.float32)*.95)-6,0,255)
def views(x0,y0,n,px,F,lo,poses,pics,maxviews,reach=12.5):
    X,Y=np.meshgrid(x0+(np.arange(n)+.5)*px,y0+(np.arange(n)+.5)*px); z=cv2.remap(F,((X-lo[0])/G-.5).astype(np.float32),((Y-lo[1])/G-.5).astype(np.float32),cv2.INTER_LINEAR); XYZ=np.stack([X,Y,z],-1); S=n*px; c=np.array([x0+S/2,y0+S/2]); out=[]; got=np.zeros((n,n),np.uint8)
    for D,p in sorted(((np.hypot(*(np.array(p['C'][:2])-c)),p) for p in poses),key=lambda t:t[0]):
        if D>S*.6+9 or len(out)>=maxviews: break
        C,R=np.array(p['C']),np.array(p['R']); near=np.hypot(X[::16,::16]-C[0],Y[::16,::16]-C[1])<reach
        if near.mean()<.03: continue
        if (got[::16,::16][near]>=9).mean()>.85: continue            # plenty of looks at this already
        v,r,ok=blockers(p['id'],XYZ,C,R,True); q=np.clip(-v[...,2]/r,0,1)/(r**2)*(r<reach)
        # thin slivers are gaps in the scan and not real views, and right beside a car or planter the photo shows its side
        k=(ok>.05).astype(np.uint8); k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((int(.34/px),)*2,np.uint8)); k=cv2.erode(k,np.ones((int(.12/px),)*2,np.uint8)); q=(q*np.minimum(ok,cv2.GaussianBlur(k.astype(np.float32),(0,0),.05/px))*(k>0)).astype(np.float32)
        if (q>0).mean()<.02: continue
        im=pics(p['id'])
        if im is None: continue
        ex,ey,_=equi(v,im.shape[1],im.shape[0]); a=cv2.remap(im,ex.astype(np.float32),ey.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP); e,t=even(a,q>0,px); e=fleck(e,q>0,px).astype(np.uint8); out.append([p,e,q]); got+=(q>0)
    return out
def settle(E,Q,px,most=.22,smooth=1.5):
    """Nudge each photo's picture onto the others. Their solved positions differ by a few centimeters."""
    f=2; H,n=E[0].shape[0]//f,E[0].shape[1]//f; g=[hp(cv2.cvtColor(cv2.resize(e[:H*f,:n*f],(n,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32),.35/(px*f)) for e in E]; w=[cv2.resize(q[:H*f,:n*f],(n,H),interpolation=cv2.INTER_AREA) for q in Q]; g=[np.clip(a*(b>0)*2.2+128,0,255).astype(np.uint8) for a,b in zip(g,w)]
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); Y,X=np.mgrid[:H,:n].astype(np.float32); fl=[np.zeros((H,n,2),np.float32) for _ in E]; lim=most/(px*f)
    for it in range(3):
        cur=np.array([cv2.remap(a,X+u[...,0],Y+u[...,1],cv2.INTER_LINEAR) for a,u in zip(g,fl)],np.float32); W=np.array([np.where(b>0,b,0)**1.5 for b in w])+1e-12; sm=W.sum(0)
        for i in range(len(E)):
            o=sm-W[i]; ref=((cur*W).sum(0)-cur[i]*W[i])/np.maximum(o,1e-9); ref=np.where(o>1e-7,ref,128); both=((o>1e-7)&(w[i]>0)).astype(np.float32)
            if both.mean()<.01: continue
            a=np.where(both>0,ref,128).astype(np.uint8); b=np.where(both>0,g[i],128).astype(np.uint8); u=dis.calc(a,b,None); tex=cv2.GaussianBlur(np.abs(a.astype(np.float32)-128),(0,0),4)*both*(np.hypot(u[...,0],u[...,1])<lim)+1e-3*both
            s=smooth/(px*f); N=cv2.GaussianBlur(tex,(0,0),s); u=cv2.GaussianBlur(u*tex[...,None],(0,0),s)/np.maximum(N,1e-6)[...,None]; share=np.clip(o/np.maximum(sm,1e-9),0,1); u*=np.clip(N/.25,0,1)[...,None]; fl[i]=u*cv2.GaussianBlur(share.astype(np.float32),(0,0),6)[...,None]
    Y,X=np.mgrid[:H*f,:n*f].astype(np.float32); out=[]; Qo=[]
    for e,q,u in zip(E,Q,fl):
        u=cv2.resize(u,(n*f,H*f))*f; out.append(cv2.remap(e,X+u[...,0],Y+u[...,1],cv2.INTER_LINEAR)); Qo.append(cv2.remap(q,X+u[...,0],Y+u[...,1],cv2.INTER_NEAREST))
    return out,Qo,float(np.mean([np.hypot(u[...,0],u[...,1])[b>0].mean() for u,b in zip(fl,w)])*px*f)
ST=None
def patch(x0,y0,n,F,lo,poses,pics,px=.02,maxviews=34):
    """A square of pavement n texels a side, from its south-west corner in meters. Row 0 is the south edge."""
    m=n+2*PAD; V=views(x0-PAD*px,y0-PAD*px,m,px,F,lo,poses,pics,maxviews)
    if len(V)<1: return None
    E,Q=[v[1] for v in V],[v[2] for v in V]
    if len(V)>1: E,Q,patch.shift=settle(E,Q,px)
    E=np.array(E).astype(np.float32); Q=np.array(Q); on=Q>0; f=4
    # what most photos agree on, coarsely: whatever moved or shone in only one of them stands out from it
    with warnings.catch_warnings(): warnings.simplefilter('ignore'); s=np.array([cv2.resize(e,(m//f,m//f),interpolation=cv2.INTER_AREA) for e in E]); k=on[:,::f,::f]; s=np.where(k[...,None],s,np.nan); d=np.array([v[0]['drive'] for v in V]); med=np.nan_to_num(np.nanmedian(np.array([np.nanmedian(s[d==u],0) for u in np.unique(d)]),0),nan=114.)      # one vote per drive
    # dappled shade makes a photo patchy at the scale of leaves, so favor whichever photo is calmest there
    L=np.array([np.log(cv2.cvtColor(cv2.resize(e,(m//f,m//f),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY)+6) for e in E]); kw=k.astype(np.float32); p4=px*f; rough=[]
    for l,w in zip(L,kw): b=(norm_blur(l,w,.06/p4)-norm_blur(l,w,.4/p4))*w; rough.append(np.where(w>0,np.sqrt(norm_blur(b*b,w,.35/p4)),9))
    rough=np.array(rough); calm=np.exp(-np.clip(rough-rough.min(0)-.012,0,None)/.03); calm=[cv2.resize(c.astype(np.float32),(m,m)) for c in calm]
    med=cv2.resize(med.astype(np.float32),(m,m)); cnt=on.sum(0); A=np.zeros_like(Q)
    for i in range(len(E)):
        dev=cv2.GaussianBlur((np.abs(E[i]-med).max(-1)*on[i]).astype(np.float32),(0,0),4); trust=np.exp(-(dev/20)**2)+1e-3; A[i]=np.where(on[i],Q[i]*np.where(cnt>2,trust,1)*calm[i],0)
    # mostly the best look, with a soft change from one photo to the next
    B=np.array([cv2.GaussianBlur(a.astype(np.float32),(0,0),5) for a in A])*on; B=(B/np.maximum(B.max(0),1e-20))**5*on; B=np.array([cv2.GaussianBlur(b.astype(np.float32),(0,0),2) for b in B])*on; S=B.sum(0); im=(E*B[...,None]).sum(0)/np.maximum(S,1e-12)[...,None]
    best=(Q*on).max(0); c=np.clip((best-.0011)/.0011,0,1)*(cnt>0); lone=(np.abs(im-114).max(-1)>70)&(cnt<2); c=np.where(cv2.GaussianBlur(lone.astype(np.float32),(0,0),5)>.4,0,c)
    global ST
    if ST is None: ST=np.load('F.npz')['st']
    gx,gy=((x0-PAD*px+(np.arange(m)+.5)*px-lo[0])/G).astype(int),((y0-PAD*px+(np.arange(m)+.5)*px-lo[1])/G).astype(int); st=ST[np.clip(gy,0,ST.shape[0]-1)][:,np.clip(gx,0,ST.shape[1]-1)].astype(np.uint8); el=lambda d:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(d/px)|1,)*2)
    st=cv2.dilate(st,el(.36)); wide=cv2.dilate(cv2.morphologyEx(st,cv2.MORPH_OPEN,el(1.3)),el(.4))&st; narrow=(st>0)&(wide==0)
    good=((c>.3)&(st==0)).astype(np.uint8); reach=cv2.morphologyEx(good,cv2.MORPH_CLOSE,el(1.4)); fill=(reach>0)&(good==0)&(narrow|(cnt==0)|(c<=.3))&(wide==0)      # carry the pavement under narrow things and across small gaps
    if fill.any():
        h=2; t=cv2.resize(np.clip(im,0,255).astype(np.uint8),(m//h,m//h),interpolation=cv2.INTER_AREA); u=cv2.dilate((cv2.resize(1-good,(m//h,m//h),interpolation=cv2.INTER_NEAREST)),np.ones((3,3),np.uint8)); far=(reach==0)[::h,::h]; g2=good[::h,::h].astype(np.float32); base=norm_blur(t.astype(np.float32),g2,.5/(px*h)); t=np.where((far&(g2==0))[...,None],base,t).clip(0,255).astype(np.uint8); t=cv2.inpaint(t,(u&~far).astype(np.uint8),4,cv2.INPAINT_TELEA); t=cv2.resize(t,(m,m)).astype(np.float32); soft=cv2.GaussianBlur(fill.astype(np.float32),(0,0),2)[...,None]; im=im*(1-soft)+t*soft
        src=good>0; grain=(E*B[...,None]).sum(0)/np.maximum(S,1e-12)[...,None]; grain=(grain-cv2.GaussianBlur(grain,(0,0),4))*src[...,None]; j=np.roll(grain,(int(1.7/px),int(1.1/px)),(0,1)); im=np.where(fill[...,None],im+np.clip(j,-9,9),im)
    c=np.where(wide>0,0,np.where(fill,.6,c)).astype(np.float32)
    s=slice(PAD,-PAD); return np.clip(im,0,255).astype(np.uint8)[s,s],c[s,s].astype(np.float32),[v[0] for v in V]
if __name__=='__main__':
    import sys,glob,time
    from geo import to_m; from facade import load_poses
    z=np.load('F.npz'); po=load_poses(sorted(glob.glob('poses_20*.json'))); print(len(po)); P=Pics(30); T=[]
    from ground import patch as old
    for c in (eval(sys.argv[1]) if len(sys.argv)>1 else ((2850,-5010),(2250,-4600),(2574,-4820),(3000,-5100))):
        x,y=to_m(np.array(c,float)); t=time.time(); im,cf,u=patch(x-10.24,y-10.24,1024,z['F'],z['lo'],po,P); print(c,len(u),'shift cm',round(100*getattr(patch,'shift',0),1),'good',round(float((cf>.3).mean()),2),round(time.time()-t,1),'s',flush=True); a=im.copy(); a[cf<.3]=(40,0,60); T.append(a[::-1])
    cv2.imwrite('pave.jpg',np.vstack([np.hstack(T[:2]),np.hstack(T[2:])]) if len(T)>3 else np.hstack(T))
