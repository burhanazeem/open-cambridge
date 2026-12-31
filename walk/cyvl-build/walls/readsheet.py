"""One straightened picture per wall for reading, each section from its single best photo, with a grid in feet.
Also says which photo each section came from. usage: readsheet.py OUT [wall ...]"""
import sys,os,json,glob,time,numpy as np,cv2,cache
from concurrent.futures import ProcessPoolExecutor
from facade import *; from geo import *; from store import tiles
OUT=sys.argv[1]; P=.0254*.8; SEG=12*FT      # pixels of about 0.8 inch, sections of 12 feet
def one(a):
    w,g,po=a; global PICS; name=f"w{w['row']}-{w['ring']}-{w['i']}"; r=dict(name=name,row=w['row'],L=round(w['L'],2),a=w['a'],b=w['b'],n=w['n'])
    try: PICS
    except NameError: PICS=Pics(12)
    try: b=wall(w,g,po,PICS) if g is not None else None
    except Exception as e: return r|dict(why=repr(e)[:90])
    if b is None: return r|dict(why='too little of it was scanned or photographed')
    a_,u,n,L=b['a'],b['u'],b['n'],b['L']; H=min(float(b['top'].max())+.6,34); nw,nh=int(L/P),int(H/P); X,Z=np.meshgrid((np.arange(nw)+.5)*P,(np.arange(nh)+.5)*P)
    D=cv2.remap(cv2.blur(b['F'],(3,3)),(X/CELL-.5).astype(np.float32),(Z/CELL-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); D=np.clip(D,-.5,1.2)
    XYZ=np.stack([a_[0]+u[0]*X+n[0]*(b['d0']+D),a_[1]+u[1]*X+n[1]*(b['d0']+D),b['z0']+Z],-1); by={p['id']:p for p in po}; im=np.zeros((nh,nw,3),np.uint8); src=[]; ns=max(1,int(round(L/SEG))); S=[]
    small=XYZ[::6,::6]
    for i in b['used']:
        p=by[i]; C,R=np.array(p['C']),np.array(p['R']); v,rr,ok=blockers(i,small,C,R); cs=np.abs((small-C)[...,:2]@n)/rr; S.append(ok*cs**2/np.maximum(rr,6))
    S=np.array(S); 
    for k in range(ns):
        x0,x1=int(nw*k/ns),int(nw*(k+1)/ns); s=S[:,:,x0//6:max(x1//6,x0//6+1)]; low=s[:,:max(1,int(5/P/6))].mean((1,2)); score=s.mean((1,2))+1.5*low; o=int(score.argmax()); i=b['used'][o]
        p=by[i]; C,R=np.array(p['C']),np.array(p['R']); pic=PICS(i); v=(XYZ[:,x0:x1]-C)@R.T; ex,ey,_=equi(v,pic.shape[1],pic.shape[0]); im[:,x0:x1]=cv2.remap(pic,ex.astype(np.float32),ey.astype(np.float32),cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_WRAP)
        src.append(dict(ft=[round(x0*P/FT,1),round(x1*P/FT,1)],photo=i))
    im=im[::-1].copy(); cv2.imwrite(f'{OUT}/{name}.png',im)
    pad=26; q=np.full((nh+pad,nw+pad,3),30,np.uint8); q[:nh,pad:]=im
    for f in range(0,int(L/FT)+1,5): x=pad+int(f*FT/P); cv2.line(q,(x,0),(x,nh),(0,255,255) if f%10==0 else (0,150,150),1); cv2.putText(q,str(f),(x-8,nh+18),0,.45,(255,255,255),1)
    for f in range(0,int(H/FT)+1,5): y=nh-int(f*FT/P); cv2.line(q,(pad,y),(nw+pad,y),(255,255,0) if f%10==0 else (150,150,0),1); cv2.putText(q,str(f),(1,y+4),0,.4,(255,255,255),1)
    cv2.imwrite(f'{OUT}/{name}-grid.jpg',q,[1,88]); t=b['top']/FT
    return r|dict(H=round(H/FT,1),roof=[round(float(np.median(t[int(len(t)*k/8):int(len(t)*(k+1)/8)+1])),1) for k in range(8)],z0=round(b['z0']/FT+94.8,2),d0=round(b['d0']/FT,2),agree=round(float(b['agree']),2),cover=round(float(b['cover']),2),sources=src)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); po=load_poses(sorted(glob.glob('poses_20*.json'))); W=json.load(open('walls.json')); C=np.array([p['C'][:2] for p in po]); L=[]
    for w in W:
        a,u,n,l=frame(w); v=C-a; k=((v@n>2.5)&(v@n<27)&(v@u>-12)&(v@u<l+12)).sum()
        if k>=2 and (not sys.argv[2:] or f"w{w['row']}-{w['ring']}-{w['i']}" in sys.argv[2:]): L.append(w)
    g=cache.walls([W.index(w) for w in L],tiles()); slim=lambda c,r:[dict(id=p['id'],C=p['C'],R=p['R'],n=p['n'],t=p['t'],drive=p['drive']) for p in po if np.hypot(p['C'][0]-c[0],p['C'][1]-c[1])<r]
    jobs=[(w,q,slim((to_m(w['a'])+to_m(w['b']))/2,w['L']*FT/2+34)) for w,q in zip(L,g)]; print(len(jobs),'walls',flush=True); t=time.time()
    with ProcessPoolExecutor(6) as ex: R=list(ex.map(one,jobs))
    if not sys.argv[2:]: json.dump(R,open(OUT+'/walls.json','w'),indent=0)
    for r in sorted(R,key=lambda r:-r['L']): print(r['name'],r['L'],r.get('H'),r.get('roof'),r.get('why',''))
    print(round(time.time()-t),'s')
