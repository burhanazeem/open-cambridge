"""Take the sun of the moment out of each photo, so Walk's own sun can light the street instead.
Where the sun reached is worked out from the time of the photo and the heights around it, then settled against the photo."""
import numpy as np,cv2,json
from geo import *
S=.25; LON0=-69.
def sun(t,lat=42.366,lon=-71.104):
    """Unit vector toward the sun, east-north-up on the UTM grid."""
    d=t/86400+2440587.5-2451545.0; g=np.radians((357.529+.98560028*d)%360); q=280.459+.98564736*d; l=np.radians(q+1.915*np.sin(g)+.020*np.sin(2*g)); e=np.radians(23.439-3.6e-7*d)
    ra=np.arctan2(np.cos(e)*np.sin(l),np.cos(l)); dec=np.arcsin(np.sin(e)*np.sin(l)); H=np.radians((18.697374558+24.06570982441908*d)%24*15+lon)-ra; f=np.radians(lat)
    E,N,U=-np.cos(dec)*np.sin(H),np.sin(dec)*np.cos(f)-np.cos(dec)*np.cos(H)*np.sin(f),np.sin(dec)*np.sin(f)+np.cos(dec)*np.cos(H)*np.cos(f)
    c=np.radians((lon-LON0)*np.sin(f)); return np.array([E*np.cos(c)-N*np.sin(c),E*np.sin(c)+N*np.cos(c),U])
class Heights:
    """The tallest lasting thing in each 25 cm cell: footprints at their recorded height, and everything the scan met above head height."""
    def __init__(s,files,lo,hi,ground,G):
        from store import chunks
        s.lo=lo; nx,ny=((hi-lo)/S).astype(int); g=cv2.resize(ground,(nx,ny),interpolation=cv2.INTER_NEAREST).copy(); hole=(np.abs(g)<1e-3)|~np.isfinite(g)
        if hole.any(): _,lab=cv2.distanceTransformWithLabels(hole.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); val=np.zeros(lab.max()+1,np.float32); val[lab[~hole]]=g[~hole]; g=val[lab]
        H=np.full(nx*ny,-1e3,np.float32); N=np.zeros(nx*ny,np.int32); gf=g.ravel()
        for P in (c[k!=40] for f in files for c,k in chunks(f)):
            x,y=((P[:,0]-lo[0])/S).astype(int),((P[:,1]-lo[1])/S).astype(int); k=(x>=0)&(x<nx)&(y>=0)&(y<ny); q=(y[k]*nx+x[k]); z=P[k,2]; u=(z>gf[q]+2.6)&(z<gf[q]+60); np.maximum.at(H,q[u],z[u]); np.add.at(N,q[u],1)
        H[N<3]=-1e3; H=H.reshape(ny,nx); s.scan=H.copy(); B=np.full((ny,nx),-1e3,np.float32); roofs=json.load(open('roofs.json')); inside=np.zeros((ny,nx),bool)
        for b in json.load(open('sites.json')):
            for poly in (b[3] if b else []):
                q=(to_m(np.array(poly[0],float).reshape(-1,2)/10)-lo)/S
                if q.max(0)[0]<0 or q.min(0)[0]>nx or q.max(0)[1]<0 or q.min(0)[1]>ny: continue
                x0,y0=np.maximum(np.floor(q.min(0)).astype(int)-8,0); x1,y1=np.minimum(np.ceil(q.max(0)).astype(int)+8,[nx,ny]); at=(slice(y0,y1),slice(x0,x1)); m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(m,[(q-[x0,y0]).round().astype(np.int32)],1)
                if not m.any(): continue
                # The street front's own roofline, from the scan, carried back over the building. City roof height elsewhere.
                foot=float(np.median(g[at][m>0])); eave,peak=roofs[b[4]-1]; edge=(cv2.dilate(m,np.ones((5,5)))>0)&(cv2.erode(m,np.ones((7,7)))==0); t=np.where(edge,s.scan[at],-1e3); cap=foot+(peak or b[1] or 20)*FT+3.5; s.scan[at][(m>0)&(s.scan[at]>cap)]=-1e3; t=np.where((t>foot+3)&(t<cap),t,-1e3); inside[at]|=m>0; top=cv2.dilate(t.astype(np.float32),np.ones((9,9))); have=(top>foot+3)&edge; out=np.full(m.shape,foot+(eave or b[1])*FT,np.float32)
                if have.sum()>20:
                    dist,lab=cv2.distanceTransformWithLabels((~have).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); val=np.zeros(lab.max()+1,np.float32); val[lab[have]]=top[have]; out=np.where(dist<30/S,val[lab],out)
                k=m>0; B[at][k]=np.maximum(B[at][k],out[k])
        near=cv2.dilate(inside.astype(np.uint8),np.ones((9,9)))>0; H=np.where(~near&(s.scan>g+15),-1e3,s.scan); H=np.where(near&~inside&(H>cv2.dilate(B,np.ones((13,13)))+1.5),-1e3,H); s.H=np.maximum(H,B); s.nx,s.ny=nx,ny
    def lit(s,XYZ,d,start=.6,reach=110):
        """1 where the sun reaches, 0 where something stands in the way."""
        h=np.hypot(d[0],d[1]); u=d[:2]/h; rise=d[2]/h; out=np.ones(XYZ.shape[:-1],np.float32); x,y,z=((XYZ[...,0]-s.lo[0])/S-.5).astype(np.float32),((XYZ[...,1]-s.lo[1])/S-.5).astype(np.float32),XYZ[...,2].astype(np.float32)
        for q in np.r_[np.arange(start,12,.25),np.arange(12,min(reach,45/rise),.5)]:
            v=cv2.remap(s.H,x+np.float32(u[0]*q/S),y+np.float32(u[1]*q/S),cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT,borderValue=-1e3); out[v>z+q*rise]=0
        return out
def blur(a,s): return cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
def split(L,g,ok,px):
    """Share of sun at each texel. L is log color, g the sun from geometry, ok what the photo saw. Also the sun-to-shade step."""
    f=max(1,int(round(.08/px))); l=cv2.resize(L,None,fx=1/f,fy=1/f,interpolation=cv2.INTER_AREA); hw=l.shape[1::-1]; G=cv2.resize(g,hw,interpolation=cv2.INTER_AREA); k=(cv2.resize(ok.astype(np.float32),hw,interpolation=cv2.INTER_AREA)>.9); p=px*f
    e=int(.7/p)|1; sure1=(cv2.erode((G>.5).astype(np.uint8),np.ones((e,e)))>0)&k; sure0=(cv2.erode((G<.5).astype(np.uint8),np.ones((e,e)))>0)&k
    if min(sure1.sum(),sure0.sum())<150: return None
    near=1.6/p; w1,w0=blur(sure1,near),blur(sure0,near); a=np.stack([blur(l[...,c]*sure1,near) for c in range(3)],-1)/np.maximum(w1,1e-6)[...,None]; b=np.stack([blur(l[...,c]*sure0,near) for c in range(3)],-1)/np.maximum(w0,1e-6)[...,None]
    both=(w1>.08)&(w0>.08)
    if both.sum()<60: return None
    return np.median((a-b)[both],0)
