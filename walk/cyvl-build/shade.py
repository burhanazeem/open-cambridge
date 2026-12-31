"""Even out sun and shade in a picture of the ground. Shade is darker and bluer; paint and brick differ in only one of the two."""
import numpy as np,cv2
SUN=np.log(np.array([150.,174.,194.])+6); SHADE=np.log(np.array([78.,70.,69.])+6)      # asphalt in each, B G R
def box(a,r): return cv2.blur(a,(2*r+1,2*r+1),borderType=cv2.BORDER_REFLECT)
def guided(I,p,w,r,eps):
    """Snap a rough mask p to the edges of I, using only texels with weight w."""
    n=box(w,r)+1e-6; mI,mp=box(I*w,r)/n,box(p*w,r)/n; a=(box(I*p*w,r)/n-mI*mp)/(box(I*I*w,r)/n-mI*mI+eps); b=mp-a*mI; return (box(a*w,r)*I+box(b*w,r))/n
def share(L,ok,px,sun=SUN,shade=SHADE):
    """How much sun each texel got, 0 to 1."""
    f=max(1,int(round(.06/px))); h,w=ok.shape; hw=(max(1,w//f),max(1,h//f)); l=cv2.resize(L,hw,interpolation=cv2.INTER_AREA); k=cv2.resize(ok.astype(np.float32),hw,interpolation=cv2.INTER_AREA); k=np.where(k>.8,k,0).astype(np.float32); p=px*f
    lum=(l.mean(-1)-(sun+shade).mean()/2)/(sun-shade).mean(); d=l[...,2]-l[...,0]; m1,m0=sun[2]-sun[0],shade[2]-shade[0]; hue=(d-(m1+m0)/2)/(m1-m0)
    v=np.clip(.75*lum+.6*hue,-.6,.6); q=(v>0).astype(np.float32); r=max(1,int(.35/p)); n=box(k,r)+1e-6
    for _ in range(3): q=((box((.6*q+.4*(v/1.2+.5))*k,r)/n)>.5).astype(np.float32)
    # thin shadows, such as a lamppost's: both much darker and much bluer than the sunlit ground beside them
    R=int(.9/p); lit=k*q; nb=box(lit,R)+1e-6; thin=((lum-box(lum*lit,R)/nb<-.38)&(hue-box(hue*lit,R)/nb<-.38)&(q>0)&(nb>.15)).astype(np.uint8); thin=cv2.morphologyEx(thin,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); q=np.where(thin>0,0,q).astype(np.float32)
    g=.5*lum+.5*hue; t=guided(g.astype(np.float32),q,k,max(2,int(.3/p)),.004); t=np.clip((t-.12)/.76,0,1); return cv2.resize(t.astype(np.float32),(w,h),interpolation=cv2.INTER_LINEAR)
def step(L,t,ok,px,default=SUN-SHADE):
    """The sun-to-shade step this photo really has, measured on both sides of its shadow edges."""
    f=max(1,int(round(.1/px))); l=L[::f,::f]; q=t[::f,::f]; k=ok[::f,::f]; e=np.ones((9,9),np.uint8); a,b=(q>.95)&k,(q<.05)&k; s=.8/(px*f); w1,w0=cv2.GaussianBlur(a.astype(np.float32),(0,0),s),cv2.GaussianBlur(b.astype(np.float32),(0,0),s); m=(w1>.12)&(w0>.12)
    if m.sum()<80: return default
    d=cv2.GaussianBlur(l*a[...,None],(0,0),s)/np.maximum(w1,1e-6)[...,None]-cv2.GaussianBlur(l*b[...,None],(0,0),s)/np.maximum(w0,1e-6)[...,None]; d=np.median(d[m],0); return np.clip(d,default*.6,default*1.4)
def even(im,ok,px,target=np.log(np.array([112.,114.,114.])+6)):
    """Return the picture as if one soft, neutral light fell on all of it."""
    L=np.log(im.astype(np.float32)+6); t=share(L,ok,px); s=step(L,t,ok,px); base=SUN-(1-t)[...,None]*s                                   # asphalt's color under this light
    D=L-base; f=max(1,int(round(.1/px))); d=D[::f,::f]; c=d-d.mean(-1,keepdims=True); w=(ok[::f,::f]&(np.abs(d.mean(-1))<.55)&(np.abs(c).max(-1)<.15)).astype(np.float32); sg=1.1/(px*f)
    n=cv2.GaussianBlur(w,(0,0),sg); low=cv2.GaussianBlur(d*w[...,None],(0,0),sg)/np.maximum(n,1e-4)[...,None]; low*=np.clip(n/.25,0,1)[...,None]; tone=low.mean(-1,keepdims=True); low=cv2.resize((low-tone)*.9+tone*.65,(L.shape[1],L.shape[0]))   # window reflections and the last of the tint
    return np.clip(np.exp(D-low+target)-6,0,255),t

MID=np.log(np.array([150.,152.,153.])+6)
def wall_tint(n,d):
    """Brightness and color change for a whole wall, from whether it faced the sun when the photo was taken. A wall's own shadows stay."""
    s=float(np.clip((n@d[:2])/.35,0,1)); g=MID-(SUN*s+SHADE*(1-s)); return np.exp(np.clip(g*.62,-.3,.42)).astype(np.float32)
