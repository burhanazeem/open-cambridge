"""Why each wall was turned down, with a picture of each."""
import json,glob,time,numpy as np,cv2,cache
from concurrent.futures import ProcessPoolExecutor
from facade import *; from geo import *; from store import tiles
MADE={m['image'] for m in json.load(open('raw/index.json'))['meshes']}
def one(a):
    w,g,po=a; global PICS; name=f"w{w['row']}-{w['ring']}-{w['i']}"
    try: PICS
    except NameError: PICS=Pics(14)
    r=dict(name=name,L=round(w['L']),cams=len(po),pts=0 if g is None else len(g[0])); im=None
    if g is None: return r|dict(why='no scan points'),None
    try: b=wall(w,g,po,PICS)
    except Exception as e: return r|dict(why=repr(e)[:80]),None
    if b is None: return r|dict(why='wall() gave nothing'),None
    un=float((~(b['seen']>0))[b['alpha']].mean()); r|=dict(unseen=round(un,2),agree=round(float(b['agree']),2),cover=round(float(b['cover']),2),H=round(float(b['H']),1),rect=round(b['rect'],2),used=len(b['used'])); r['why']=' '.join(k for k,t in (('unseen',un>.6),('agree',b['agree']<.27),('cover',b['cover']<.45)) if t) or 'fine'
    im=(b['im']*(b['alpha']&(b['seen']>0))[...,None]+np.array([90,0,90])*(~b['alpha'])[...,None]).astype(np.uint8)[::-1]; s=min(420/im.shape[1],300/im.shape[0]); return r,cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    po=load_poses(sorted(glob.glob('poses_20*.json'))); W=json.load(open('walls.json')); C=np.array([p['C'][:2] for p in po]); L=[]
    for w in W:
        a,u,n,l=frame(w); v=C-a
        if ((v@n>2.5)&(v@n<27)&(v@u>-12)&(v@u<l+12)).sum()>=2 and f"w{w['row']}-{w['ring']}-{w['i']}" not in MADE: L.append(w)
    g=cache.walls([W.index(w) for w in L],tiles()); slim=lambda c,r:[dict(id=p['id'],C=p['C'],R=p['R'],n=p['n'],t=p['t'],drive=p['drive']) for p in po if np.hypot(p['C'][0]-c[0],p['C'][1]-c[1])<r]
    WANT={'w5030-0-4','w14126-0-1','w14175-0-18','w14175-0-20','w14175-0-22','w14264-0-2','w14291-0-0','w14344-0-1','w14508-0-1','w14508-0-2','w14517-0-3','w16884-0-0','w16885-0-0','w17033-0-0','w17034-0-5','w14156-0-7','w14126-0-32','w16604-0-12'}
    jobs=[(w,q,slim((to_m(w['a'])+to_m(w['b']))/2,w['L']*FT/2+34)) for w,q in zip(L,g) if f"w{w['row']}-{w['ring']}-{w['i']}" in WANT]; print(len(jobs),'turned down',flush=True); cells=[]
    with ProcessPoolExecutor(6) as ex:
        for r,im in ex.map(one,jobs): 
            print(r,flush=True)
            if im is not None: c=np.zeros((330,430,3),np.uint8); c[24:24+im.shape[0],:im.shape[1]]=im; cv2.putText(c,f"{r['name']} {r['why']} a{r['agree']} c{r['cover']} u{r['unseen']}",(2,16),0,.42,(255,255,255),1); cells.append(c)
    n=6; cells+=[np.zeros((330,430,3),np.uint8)]*(-len(cells)%n); cv2.imwrite('cands.jpg',np.vstack([np.hstack(cells[i:i+n]) for i in range(0,len(cells),n)]))
