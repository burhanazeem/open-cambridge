"""Build everything Walk needs: wall and pavement meshes, their textures, and a map of what they replace.
usage: export.py OUT proto|full"""
import sys,os,json,glob,time,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from facade import *; from ground import raster,clean,G; from pave import patch
from geo import *
OUT,MODE=sys.argv[1:3] if len(sys.argv)>2 else ('out','proto'); LIFT=95.3; Q=84     # half a foot over the scan, where Walk's own road lies on average
if MODE=='proto': FILES=['area/proto_b4']; POSES=['poses_b4.json']; BOX=(np.array([8.,-28.]),np.array([112.,76.]))
else: FILES=__import__('store').tiles(); POSES=sorted(glob.glob('poses_20*.json')); BOX=None
def fill(im,ok):
    """Fill what no photo saw from its surroundings, coarse to fine."""
    ok=ok.astype(np.float32); lv=[(im.astype(np.float32)*ok[...,None],ok)]
    while min(lv[-1][1].shape)>2: a,b=lv[-1]; lv.append((cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.resize(b,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)))
    a,b=lv[-1]; cur=a/np.maximum(b,1e-6)[...,None] if b.max()>0 else a
    for a,b in lv[-2::-1]: up=cv2.resize(cur,(b.shape[1],b.shape[0])); t=np.clip(b*1.0,0,1)[...,None]; cur=np.where(b[...,None]>1e-3,a/np.maximum(b,1e-6)[...,None]*t+up*(1-t),up)
    soft=cv2.GaussianBlur(cv2.erode((ok>0).astype(np.float32),np.ones((3,3))),(0,0),2)[...,None]*(ok>0)[...,None]; return np.clip(im*soft+cur*(1-soft),0,255).astype(np.uint8)
def save(name,im):
    """The full picture, and one a quarter as wide for walls seen from far away."""
    assert os.path.isdir(OUT),OUT
    cv2.imwrite(f'{OUT}/{name}.webp',im[::-1],[cv2.IMWRITE_WEBP_QUALITY,Q]); h,w=im.shape[:2]; cv2.imwrite(f'{OUT}/{name}-far.webp',cv2.resize(im,(max(1,w//4),max(1,h//4)),interpolation=cv2.INTER_AREA)[::-1],[cv2.IMWRITE_WEBP_QUALITY,80])
def one_wall(a):
    w,g,po=a; global PICS
    try: PICS
    except NameError: PICS=Pics(18)
    if g is None: return None
    try: b=wall(w,g,po,PICS)
    except Exception as e: print('wall',w['row'],w['i'],repr(e),flush=True); return None
    if b is None: return None
    seen=(b['seen']>0); un=float((~seen)[b['alpha']].mean())
    if un>.6 or b['agree']<.27 or b['cover']<(.35 if b['agree']>=.5 and un<.06 else .45): return None     # Walk's drawing is better than a smear
    im=fill(b['im'],seen&b['alpha']); name=f"w{w['row']}-{w['ring']}-{w['i']}"; h,wd=im.shape[:2]; s=min(1,4096/max(h,wd)); im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA) if s<1 else im
    save(name,im)
    ST=.24; nx,nz=max(2,int(np.ceil(b['L']/ST))+1),max(2,int(np.ceil(b['H']/ST))+1); xs,zs=np.linspace(0,b['L'],nx),np.linspace(0,b['H'],nz); F=cv2.blur(b['F'],(3,3)); D=cv2.remap(F,*np.meshgrid((xs/CELL-.5).astype(np.float32),(zs/CELL-.5).astype(np.float32)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); top=np.interp(xs,(np.arange(len(b['top']))+.5)*CELL,b['top'])
    X,Z=np.meshgrid(xs,zs); Zc=np.minimum(Z,top[None]); xy=b['a']+b['u']*X[...,None]+b['n']*(b['d0']+D)[...,None]; ft=to_ft(xy.reshape(-1,2)); pos=np.c_[ft,(b['z0']+Zc.ravel())/FT+LIFT].astype('<f4'); uv=np.c_[X.ravel()/b['L'],Zc.ravel()/b['H']].astype('<f4')
    J,I=np.meshgrid(np.arange(nz-1),np.arange(nx-1),indexing='ij'); k=(Z[:-1,:-1]<np.maximum(top[:-1],top[1:])[None]).ravel(); i=(J*nx+I).ravel()[k]; idx=np.c_[i,i+1,i+nx+1,i,i+nx+1,i+nx].astype('<u4').ravel()
    e0,e1=to_ft(np.array([b['a']+b['n']*b['d0'],b['a']+b['u']*b['L']+b['n']*b['d0']]))
    return dict(meta=dict(row=w['row'],image=name,unseen=round(un,3),photos=len(b['used']),agree=round(b['agree'],2),cover=round(b['cover'],2)),pos=pos,uv=uv,idx=idx,strip=(e0,e1,((b['z0']+top)/FT+LIFT),float((b['z0'])/FT+LIFT)),used=b['used'])
def one_patch(a):
    k,x0,y0,n,F,lo,po,zone=a; global PICS
    try: PICS
    except NameError: PICS=Pics(18)
    if zone.mean()<.004: return None
    r=patch(x0,y0,n,F,lo,po,PICS)
    if r is None: return None
    im,seen,used=r; z=cv2.resize(zone.astype(np.uint8),(n,n),interpolation=cv2.INTER_NEAREST)>0; seen=seen>.3; un=float((~seen)[z].mean())
    if un>.93: return None
    im=fill(im,(seen>0)&z); name=f'g{k}'; save(name,im); return dict(name=name,un=un,k=k,seen=cv2.resize(seen.astype(np.float32),(205,205),interpolation=cv2.INTER_AREA),used=[p['id'] for p in used])
WALK='/path/to/open-cambridge/walk/cyvl/'
SKIP={'w5030-0-4'}      # City Hall stands behind a hedge and a lawn, and its lower wall came out smeared
def done():
    """What earlier stretches already show: their walls by name, and their pavement maps."""
    me=json.load(open('area.json')) if os.path.exists('area.json') else {}; names=set(SKIP); maps=[]
    for a in me.get('after',[]):
        ix=json.load(open(f'{WALK}{a}/index.json')); names|={m['image'] for m in ix['meshes'] if m['kind']=='wall'}
        maps.append((np.array(ix['map']['origin']),cv2.erode((cv2.imread(f'{WALK}{a}/replaced.png')[::-1][...,2]>127).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))))
    return names,maps
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); t0=time.time(); po=load_poses(POSES); print('poses',len(po),flush=True); W=json.load(open('walls.json')); C=np.array([p['C'][:2] for p in po]); L=[]; names,maps=done()
    for w in W:
        a,u,n,l=frame(w); v=C-a; 
        if ((v@n>2.5)&(v@n<27)&(v@u>-12)&(v@u<l+12)).sum()>=2 and f"w{w['row']}-{w['ring']}-{w['i']}" not in names: L.append(w)
    print('walls to try',len(L),flush=True); import cache; g=cache.walls([W.index(w) for w in L],FILES); print('gathered',round(time.time()-t0),flush=True)
    slim=lambda c,r:[dict(id=p['id'],C=p['C'],R=p['R'],n=p['n'],t=p['t'],drive=p['drive']) for p in po if np.hypot(p['C'][0]-c[0],p['C'][1]-c[1])<r]
    jobs=[(w,q,slim((to_m(w['a'])+to_m(w['b']))/2,w['L']*FT/2+34)) for w,q in zip(L,g)]; del g
    N=6
    with ProcessPoolExecutor(N) as ex: R=[r for r in ex.map(one_wall,jobs,chunksize=2) if r]
    print('walls made',len(R),round(time.time()-t0),flush=True)
    lo,hi=BOX or __import__('ground').bounds(); Z,NN=cache.ground(FILES,lo,hi); F,ok=clean(Z); ny,nx=F.shape; print('ground',F.shape,round(time.time()-t0),flush=True)
    # outside the buildings, near enough to a camera, and close to measured pavement
    zone=np.ones((ny,nx),np.uint8); px=lambda p:((np.asarray(p)-lo)/G).round().astype(np.int32)
    for b in json.load(open('sites.json')):
        for poly in (b[3] if b else []):
            r=np.array(poly[0],float).reshape(-1,2)/10; q=to_m(r)
            if q.max(0)[0]<lo[0] or q.min(0)[0]>hi[0] or q.max(0)[1]<lo[1] or q.min(0)[1]>hi[1]: continue
            cv2.fillPoly(zone,[px(q)],0)
    zone=cv2.dilate(zone,np.ones((7,7)))      # run a little under the walls
    cam=np.ones((ny,nx),np.uint8); 
    for c in C:
        q=px(c); 
        if 0<=q[0]<nx and 0<=q[1]<ny: cam[q[1],q[0]]=0
    far=cv2.distanceTransform(cam,cv2.DIST_L2,5)*G; m=cv2.distanceTransform((~ok).astype(np.uint8),cv2.DIST_L2,5)*G; line=np.zeros((ny,nx),np.uint8); cv2.polylines(line,[px(to_m(LINE))],False,1,1); near=cv2.distanceTransform(1-line,cv2.DIST_L2,5)*G
    zone=(zone>0)&(far<13.5)&(m<2.5)&(near<38); zone=cv2.morphologyEx(zone.astype(np.uint8),cv2.MORPH_OPEN,np.ones((15,15))); 
    for mo,mr in maps:      # reach about a meter under the neighbor's edge and stop there
        yy,xx=np.nonzero(zone); f=to_ft(lo+(np.c_[xx,yy]+.5)*G); q=((f-mo)/.5).astype(int); k=(q[:,0]>=0)&(q[:,1]>=0)&(q[:,0]<mr.shape[1])&(q[:,1]<mr.shape[0]); k[k]=mr[q[k,1],q[k,0]]>0; zone[yy[k],xx[k]]=0
    TS=20.48; n=1024; k=int(TS/G); jobs=[]; 
    for j in range(int(np.ceil((hi[1]-lo[1])/TS))):
        for i in range(int(np.ceil((hi[0]-lo[0])/TS))):
            x0,y0=lo+np.array([i,j])*TS; a,b=int(round(j*TS/G)),int(round(i*TS/G)); z=np.zeros((205,205),bool); s=zone[a:a+205,b:b+205]>0; z[:s.shape[0],:s.shape[1]]=s; jobs.append((f'{i}-{j}',x0,y0,n,F,lo,slim((x0+TS/2,y0+TS/2),TS+16),z))
    with ProcessPoolExecutor(N) as ex: S=[r for r in ex.map(one_patch,jobs) if r]
    print('pavement tiles',len(S),'of',len(jobs),round(time.time()-t0),flush=True)
    # one 16-bit-free layout: all vertices, then all indices
    V=[];U=[];I=[];E=[];meshes=[]; nv=ni=0
    def add(name,pos,uv,idx,**kw):
        global nv,ni; V.append(pos);U.append(uv);E.append(np.zeros(len(pos),np.uint8));I.append(idx); meshes.append(dict(image=name,v=[nv,len(pos)],i=[ni,len(idx)],**kw)); nv+=len(pos);ni+=len(idx)
    for r in R: add(r['meta'].pop('image'),r['pos'],r['uv'],r['idx'],kind='wall',**r['meta'])
    real=np.zeros((ny,nx),np.uint8); ST=.32
    # keep only pavement the photos really show: close pinholes, then drop ragged tongues and small islands
    good=np.zeros((ny,nx),np.float32)
    for s in S: i,j=map(int,s['k'].split('-')); a,b=int(round(j*TS/G)),int(round(i*TS/G)); d=good[a:a+205,b:b+205]; np.maximum(d,s['seen'][:d.shape[0],:d.shape[1]],out=d)
    ball=lambda m: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(m/G)|1,)*2); good=((good>.5)&(zone>0)).astype(np.uint8); good=cv2.morphologyEx(good,cv2.MORPH_CLOSE,ball(.7)); good=cv2.morphologyEx(good,cv2.MORPH_OPEN,ball(1.5)); nc,lab,st,_=cv2.connectedComponentsWithStats(1-good); hole=np.isin(lab,np.flatnonzero(st[:,4]<6/G**2)); good[hole]=1; nc,lab,st,_=cv2.connectedComponentsWithStats(good); good=np.where((lab>0)&(st[lab,4]>12/G**2),1,0).astype(np.float32); print('pavement kept',round(float(good.sum()*G*G)),'of',round(float((zone>0).sum()*G*G)),'square meters',flush=True); zone=good
    for s in S:
        i,j=map(int,s['k'].split('-')); x0,y0=lo+np.array([i,j])*TS; m=int(TS/ST)+1; xs=np.linspace(0,TS,m); X,Y=np.meshgrid(x0+xs,y0+xs); mx,my=((X-lo[0])/G-.5).astype(np.float32),((Y-lo[1])/G-.5).astype(np.float32); z=cv2.remap(F,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        zz=cv2.remap(zone.astype(np.float32),mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)>.4; c=zz[:-1,:-1]&zz[1:,:-1]&zz[:-1,1:]&zz[1:,1:]
        J,K=np.nonzero(c); q=J*m+K; idx=np.c_[q,q+1,q+m+1,q,q+m+1,q+m].astype('<u4').ravel(); 
        if not len(idx): continue
        a,b=int(round(j*TS/G)),int(round(i*TS/G)); cc=cv2.resize(c.astype(np.uint8),(205,205),interpolation=cv2.INTER_NEAREST); d=real[a:a+205,b:b+205]; d|=cc[:d.shape[0],:d.shape[1]]
        ft=to_ft(np.c_[X.ravel(),Y.ravel()]); uv=np.c_[(X.ravel()-x0)/TS,(Y.ravel()-y0)/TS]; add(s['name'],np.c_[ft,z.ravel()/FT+LIFT].astype('<f4'),uv.astype('<f4'),idx,kind='ground',unseen=round(s['un'],3))
    # how far each pavement point leans on Walk's own surface: all the way at the outer edge, not at all 2.3 m in; and how solid it is, from nothing at the edge to all of it 1 m in
    pad=np.pad(real,1); inn=cv2.distanceTransform(pad,cv2.DIST_L2,5)[1:-1,1:-1]*G; fade=np.clip((inn-.42)/.5,0,1).astype(np.float32); fade=fade*fade*(3-2*fade); FD=[np.full(len(v),255,np.uint8) for v in V]; lean=np.clip((2.3-inn)/1.2,0,1).astype(np.float32); lean=cv2.dilate(lean*(real>0),np.ones((3,3))); q=0
    for m_ in meshes:
        if m_['kind']=='ground': k=slice(m_['v'][0],sum(m_['v'])); mm_=to_m(V[q][:,:2]); E[q]=(255*cv2.remap(lean,((mm_[:,0]-lo[0])/G-.5).astype(np.float32)[None],((mm_[:,1]-lo[1])/G-.5).astype(np.float32)[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]).astype(np.uint8); FD[q]=(255*cv2.remap(fade,((mm_[:,0]-lo[0])/G-.5).astype(np.float32)[None],((mm_[:,1]-lo[1])/G-.5).astype(np.float32)[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]).astype(np.uint8)
        q+=1
    np.concatenate(E).tofile(OUT+'/mesh-edge.bin'); np.concatenate(FD).tofile(OUT+'/mesh-fade.bin'); np.concatenate(V).tofile(OUT+'/mesh-position.bin'); np.concatenate(U).tofile(OUT+'/mesh-uv.bin'); np.concatenate(I).tofile(OUT+'/mesh-index.bin')
    # replacement map in local feet: red = pavement replaced, green = height (NAVD88 ft) up to which a wall is replaced
    A=to_ft(np.array([lo,[hi[0],lo[1]],hi,[lo[0],hi[1]]])); o=np.floor(A.min(0)); e=np.ceil(A.max(0)); s=.5; w,h=((e-o)/s).astype(int); X,Y=np.meshgrid(o[0]+(np.arange(w)+.5)*s,o[1]+(np.arange(h)+.5)*s); mm=to_m(np.stack([X.ravel(),Y.ravel()],1)); real=(cv2.distanceTransform(np.pad(real,1),cv2.DIST_L2,5)[1:-1,1:-1]*G>1.3).astype(np.uint8); red=cv2.remap(real*255,((mm[:,0]-lo[0])/G-.5).reshape(h,w).astype(np.float32),((mm[:,1]-lo[1])/G-.5).reshape(h,w).astype(np.float32),cv2.INTER_LINEAR); grn=np.zeros((h,w),np.uint8)
    for r in R:
        a,b,top,foot=r['strip']; d=b-a; Lf=np.hypot(*d); d/=Lf; nn=np.array([d[1],-d[0]]); m=max(2,int(Lf/3)); 
        for q in range(m):
            s0,s1=Lf*q/m,Lf*(q+1)/m; t=top[int(len(top)*q/m):max(int(len(top)*(q+1)/m),int(len(top)*q/m)+1)].min(); P4=[a+d*s0-nn*2.2,a+d*s1-nn*2.2,a+d*s1+nn*7,a+d*s0+nn*7]; tmp=np.zeros_like(grn); cv2.fillPoly(tmp,[((np.array(P4)-o)/s).round().astype(np.int32)],int(np.clip(t+.6,1,255))); grn=np.maximum(grn,tmp)
    gz=cv2.remap(F,((mm[:,0]-lo[0])/G-.5).reshape(h,w).astype(np.float32),((mm[:,1]-lo[1])/G-.5).reshape(h,w).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)/FT+LIFT; zb=float(np.floor(np.percentile(gz[red>0],.5)-2)); cv2.imwrite(OUT+'/replaced.png',np.dstack([np.clip((gz-zb)*4,0,255).astype(np.uint8),grn,red])[::-1]); used=sorted({x for r in R for x in r['used']}|{x for s in S for x in s['used']})
    keep={m['image']+e for m in meshes for e in('.webp','-far.webp')}
    for q in glob.glob(OUT+'/[wg]*.webp'):
        if os.path.basename(q) not in keep: os.remove(q)     # left by an earlier export
    json.dump(dict(credit='OpenStreet3D, built by Cyvl and contributors',license='CC BY-NC 4.0',source='https://openstreet3d.org/cities/ma/cambridge/',captured='October to November 2026',map=dict(origin=o.tolist(),size=[int(w*s),int(h*s)],base=zb),photos=len(used),meshes=meshes),open(OUT+'/index.json','w')); print('done',len(meshes),'meshes',nv,'vertices',len(used),'photos',round(time.time()-t0),'s')
