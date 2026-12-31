"""Trace Central Square's paint, cracks and stains into walk/central-street.json, in hundredths of a foot from the origin."""
import sys; sys.path.insert(0,'../pave')
import numpy as np,cv2,json
from strip import K,W,feet,O,U,N
from trace import s,seen,el,polys
R='/path/to/open-cambridge/'
H,WW=seen.shape; D=2                                      # work at 7 px a foot for masks, 14 for shapes
def road_mask():
    """Pavement between the curbs, from the City's sidewalk and island shapes."""
    import gzip,glob,subprocess
    d=json.load(open('../pave/walks.json')); m=np.full((H,WW),255,np.uint8); inv=np.linalg.inv(np.stack([U,N],1))
    for ring in d: 
        p=np.array(ring).reshape(-1,2)/10; q=(inv@(p-O).T).T; px=np.c_[q[:,0]*K,(W-q[:,1])*K].round().astype(np.int32); cv2.fillPoly(m,[px.reshape(-1,1,2)],0)
    return m
def hyst(lo,hi):
    n,l=cv2.connectedComponents(lo.astype(np.uint8),connectivity=8); k=np.zeros(n,bool); k[np.unique(l[hi])]=True; k[0]=False; return k[l]
def lines(bh,m,paint):
    # long thin dark lines: average the darkness along 3 ft in every direction, and keep what stands out from the directions around it
    f=np.where(m,np.minimum(bh,24),0).astype(np.float32); n=int(3*K)|1; R=[]
    for t in range(24):
        k=np.zeros((n,n),np.float32); d=np.array([np.cos(t*np.pi/24),np.sin(t*np.pi/24)])*n/2; cv2.line(k,tuple(int(v) for v in (n//2-d).round()),tuple(int(v) for v in (n//2+d).round()),1.,1); R.append(cv2.filter2D(f,-1,k/k.sum()))
    R=np.array(R); top=R.max(0); rest=np.median(R,0); s=top-rest*1.25; grain=cv2.GaussianBlur(f,(0,0),3*K); s=s-grain*.55; on=hyst(m&(s>2.7),m&(s>5.2)); on&=(bh>3); return cv2.morphologyEx(on.astype(np.uint8),cv2.MORPH_CLOSE,el(.35))>0
def classify(im,ok):
    f=cv2.bilateralFilter(im,7,20,3).astype(np.float32); g=cv2.cvtColor(f.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); sm=cv2.resize(np.where(ok>0,g,0),None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA).astype(np.uint8); base=cv2.resize(cv2.medianBlur(np.where(sm==0,110,sm).astype(np.uint8),45),(im.shape[1],im.shape[0])).astype(np.float32)
    b,gr,r=cv2.split(f); up=g-base; hi=f.max(2); sat=(hi-f.min(2))/np.maximum(hi,1); on=ok>0
    w=hyst(on&(up>13)&(sat<.17),on&(up>30)&(sat<.15)); y=hyst(on&(r-b>17)&(gr-b>11)&(gr-r<9),on&(r-b>36)&(gr-b>24)); g_=hyst(on&(gr-r>10)&(gr-b>10),on&(gr-r>22)&(gr-b>20)); rd=hyst(on&(r-gr>20)&(r-b>14),on&(r-gr>40)&(r-b>30)); bl=hyst(on&(b-r>24)&(b-gr>8),on&(b-r>45)&(b-gr>16))
    return {'white':w,'yellow':y&~w,'green':g_&~w,'red':rd&~w&~y,'blue':bl&~w},up,g
def tidy(mask,x0,kind):
    """Bars and dashes become rectangles, long lines an even width. Worn or odd shapes keep their traced edge."""
    out=[]; m=cv2.morphologyEx(mask.astype(np.uint8),cv2.MORPH_CLOSE,el(.2)); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,el(.15)); n,l,st,ce=cv2.connectedComponentsWithStats(m,connectivity=8)
    for i in range(1,n):
        x,y,w,h,a=st[i]
        if a<.16*K*K: continue
        c=(l[y:y+h,x:x+w]==i).astype(np.uint8); cs,_=cv2.findContours(c,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); q=max(cs,key=cv2.contourArea); (cx,cy),(rw,rh),ang=cv2.minAreaRect(q); long,short=max(rw,rh)/K,max(.05,min(rw,rh)/K); fill=a/K/K/(long*short)
        if kind=='green': c=cv2.morphologyEx(c,cv2.MORPH_CLOSE,el(2)); cv2.drawContours(c,[q],-1,1,-1); fill=cv2.contourArea(cv2.convexHull(q))/max(rw*rh,1)
        off=lambda p:np.asarray(p,float).reshape(-1,2)+[x+x0,y]
        if kind=='white' and long<1.0: continue                       # litter and specks
        if fill>.8 and (long<16 or kind=='green'): out.append([off(cv2.boxPoints(((cx,cy),(rw,rh),ang)))]); continue
        ys,xs=np.nonzero(c); P=np.c_[xs,ys]/K; mu=P.mean(0); e,v=np.linalg.eigh(np.cov((P-mu).T)); d=v[:,1]; nn=np.array([-d[1],d[0]]); t=(P-mu)@d; o=(P-mu)@nn; b=np.floor((t-t.min())/.5).astype(int); cnt=np.bincount(b); wide=np.median(cnt[cnt>0])/K/K/.5
        if long>4 and wide<1.0 and long/wide>7:
            mid=np.bincount(b,o)/np.maximum(cnt,1); spread=np.sqrt(np.maximum(np.bincount(b,o*o)/np.maximum(cnt,1)-mid**2,0))
            if np.median(spread)<wide*.55:
                hw=wide/2; on=cnt>.35*wide*.5*K*K; mids=np.array([np.median(mid[max(0,j-4):j+5][on[max(0,j-4):j+5]]) if on[max(0,j-4):j+5].any() else 0 for j in range(len(mid))]); mids=cv2.blur(mids[:,None].astype(np.float32),(1,7))[:,0]; j=0
                while j<len(on):
                    if not on[j]: j+=1; continue
                    k=j
                    while k+1<len(on) and (on[k+1] or (k+2<len(on) and on[k+2])): k+=1
                    if k-j>=1:
                        idx=list(range(j,k+1,6)); idx+= [k] if idx[-1]!=k else []; tt=t.min()+(np.array(idx)+.5)*.5; tt[0]-=.25; tt[-1]+=.25; cen=mu+tt[:,None]*d+mids[idx][:,None]*nn; ring=np.vstack([cen+nn*hw,(cen-nn*hw)[::-1]])*K; out.append([off(ring)])
                    j=k+1
                continue
        # traced: smooth the outline a little and keep worn-through holes
        for rs in polys(c,.16,.06): out.append([off(cv2.approxPolyDP(r.reshape(-1,1,2).astype(np.int32),.07*K,True)) for r in rs])
    return [r for r in out if len(r[0])>2]
def main():
    rd=road_mask(); ok=((np.array(seen)>0)&(rd>0)).astype(np.uint8); ok=cv2.erode(ok,el(.35)); C=1400; shapes={k:[] for k in('white','yellow','green','red','blue')}; dark=[]; cracks=[]; gray=np.zeros((H//4,WW//4),np.float32)
    pm=np.zeros((H,WW),np.uint8)
    for x in range(0,WW,C):
        a,b=max(0,x-420),min(WW,x+C+420); cl,up,g=classify(np.array(s[:,a:b]),ok[:,a:b]); 
        for i,k in enumerate(shapes): pm[:,x:x+C]|=cl[k][:,x-a:x-a+C].astype(np.uint8)<<i
    # one pass over the whole strip per color so nothing is cut at a chunk edge
    for i,k in enumerate(shapes): shapes[k]=tidy((pm>>i)&1,0,k); print(k,len(shapes[k]),sum(len(r) for q in shapes[k] for r in q),flush=True)
    city=json.load(open('../pave/marks.json')); inv=np.linalg.inv(np.stack([U,N],1)); px=lambda ring:(lambda q:np.c_[q[:,0]*K,(W-q[:,1])*K])((inv@(np.array(ring).reshape(-1,2)/10-O).T).T)
    C2=[[px(r) for r in m] for m in city]; C2=[m for m in C2 if (lambda c:0<c[0]<WW and 0<c[1]<H)(m[0].mean(0))]
    A=np.zeros((H//4,WW//4),np.float32); [cv2.fillPoly(A,[np.round(r/4).astype(np.int32).reshape(-1,1,2) for r in m],1) for m in C2]; T=cv2.resize(((pm&3)>0).astype(np.float32),(WW//4,H//4),interpolation=cv2.INTER_AREA); okk=cv2.resize(ok,(WW//4,H//4),interpolation=cv2.INTER_NEAREST); best=max(((float((np.roll(A,(dy,dx),(0,1))*T*okk).sum()),dx,dy) for dx in range(-7,8) for dy in range(-7,8))); print('city paint',len(C2),'shift ft',best[1]*4/K,best[2]*4/K,'gain',best[0]/float((A*T*okk).sum()))
    sh=np.array([best[1]*4,best[2]*4],float); kept=[]; gone=0; mine=np.zeros((H,WW),np.uint8); near=cv2.dilate(((pm&3)>0).astype(np.uint8),el(.35)); wide=[cv2.dilate(((pm>>i)&1).astype(np.uint8),el(.7)) for i in range(5)]
    names=list(shapes)
    for m in C2:
        q=[np.round(r).astype(np.int32).reshape(-1,1,2) for r in m]; x,y,w,h=cv2.boundingRect(q[0]); x0,y0,x1,y1=max(0,x),max(0,y),min(WW,x+w),min(H,y+h)
        if x1<=x0 or y1<=y0: continue
        t=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillPoly(t,[r-[x0,y0] for r in q],1); on=t>0; a=on.sum()
        if a<4 or ok[y0:y1,x0:x1][on].mean()<.6: 
            if a>=4 and ok[y0:y1,x0:x1][on].mean()>.02: kept.append((m,'white',.8)); cv2.fillPoly(mine,q,1)
            continue
        sub=pm[y0:y1,x0:x1][on]; f=[float(((sub>>i)&1).mean()) for i in range(5)]; hit=float(near[y0:y1,x0:x1][on].mean()); thin=a/K/K/max(np.hypot(w,h)/K,1)<1; F=[float(v[y0:y1,x0:x1][on].mean()) for v in wide] if thin else f; F[2]=F[2]*.3; c=int(np.argmax(F)); f=[max(u,v*.9) for u,v in zip(f,F)] if thin else f
        tint=None
        if not thin:
            px_=np.array(s[y0:y1,x0:x1])[on].astype(np.float32); md=np.median(px_,0); hi,lo_=md.max(),md.min(); sat=(hi-lo_)/max(hi,1)
            if sat>.12 and a/K/K>2: tint='#%02x%02x%02x'%tuple(int(v) for v in md[::-1])
        if max(f)<.12 and hit<.3 and not tint: gone+=1; continue
        kept.append((m,tint or (names[c] if f[c]>.2 else 'white'),round(min(1,.46+.62*f[c]),2) if not tint else .92)); cv2.fillPoly(mine,q,1)
    print('kept',len(kept),'gone',gone); mine=cv2.dilate(mine,el(.9)); 
    def new(q,k):
        p=np.asarray(q[0]); x,y,w,h=cv2.boundingRect(p.round().astype(np.int32).reshape(-1,1,2)); x0,y0=max(0,x),max(0,y); t=np.zeros((h+1,w+1),np.uint8); cv2.fillPoly(t,[np.round(np.asarray(r)-[x0,y0]).astype(np.int32).reshape(-1,1,2) for r in q],1); on=t[:min(t.shape[0],H-y0),:min(t.shape[1],WW-x0)]>0
        if not on.any() or mine[y0:y0+on.shape[0],x0:x0+on.shape[1]][on].mean()>.35: return False
        a=on.sum()/K/K; sol=a/(cv2.contourArea(cv2.convexHull(p.astype(np.float32).reshape(-1,1,2)))/K/K+1e-6); rect=len(p)==4 and len(q)==1
        L=max(w,h)/K; line=L>4 and len(p)>4 and a/L<1
        if k=='white': return (rect and a>1.1 and L>2) or (line and wiggle(p)<.35) 
        if k=='yellow': return (line or a>3) and p[:,0].mean()>43*K
        return a>7
    def wiggle(p):
        n=len(p)//2; c=(p[:n]+p[::-1][:n])/2
        if n<4: return 0
        return float(np.abs(c[:-2]-2*c[1:-1]+c[2:]).mean()/K)
    for k in shapes: shapes[k]=[(q,k,1.) for q in shapes[k] if new(q,k)]; print(k,'traced',len(shapes[k]))
    for m,k,f in kept: shapes.setdefault(k,[]).append((m,k,f))
    print({k:len(v) for k,v in shapes.items() if k[0]=='#'})
    # City Hall's colored crosswalks, read stripe by stripe: corners in strip feet, first edge to last edge
    C_=dict(c='#b9b6aa',m='#aab8a8',w='#c4c3be',b='#6f8bb3',r='#b0667a',g='#8d878a',v='#8a7c86',p='#7d6a88',G='#5f8a70',y='#b5a75a',o='#bd7a58',R='#b0686f')
    bars=[([(48.9,41.3),(57.8,41.2)],[(52.9,-5.3),(61.9,-5.6)],'cbcrcgmrmbcgcbcrcgmrcbc'),([(113.6,31.4),(122.6,31.4)],[(112.4,-6.9),(121.4,-7.2)],'cbcvmrcbcvmrcbcvmrw'),([(73.6,48.9),(74.3,58)],[(101.5,48.8),(101.4,57.7)],'pcbcGcycocRc-w')]
    hall=np.zeros((H,WW),np.uint8); pt=lambda q:np.array([q[0]*K,(W-q[1])*K])
    for A_,B_,seq in bars: cv2.fillPoly(hall,[np.array([pt(A_[0]),pt(A_[1]),pt(B_[1]),pt(B_[0])]).round().astype(np.int32).reshape(-1,1,2)],1)
    def clear(q): c=np.asarray(q[0]).mean(0).astype(int); return not hall[min(H-1,max(0,c[1])),min(WW-1,max(0,c[0]))]
    for k in shapes: shapes[k]=[t for t in shapes[k] if clear(t[0])]
    for A_,B_,seq in bars:
        n=len(seq); at=lambda i,t:pt(np.array(A_[i])*(1-t)+np.array(B_[i])*t)
        for i,k in enumerate(seq):
            if k!='-': shapes.setdefault(C_[k],[]).append(([np.array([at(0,i/n),at(1,i/n),at(1,(i+1)/n),at(0,(i+1)/n)])],C_[k],.9 if k not in 'gv' else .72))
    # The buffer beside City Hall's bike lane was too faint to trace. Its lines were read by eye, in strip feet.
    hatch=[[(63.6, 0.36), (111.1, -0.93)], [(63.6, -2.64), (110.7, -3.79)], [(77.4, -0.2), (75, -2.8)], [(92.8, -0.7), (90.1, -3.4)], [(107.7, -0.9), (105, -3.6)], [(122.7, -1.14), (141.1, -2.93), (164.4, -4.64)], [(122.6, -4.14), (140.1, -4.93), (164.4, -5.8)], [(164.4, -4.5), (164.4, -6)], [(127.2, -1.64), (124.6, -4.2)], [(141, -3.1), (139.2, -4.86)], [(155.9, -4.14), (154.7, -5.14)]]
    def bar(p,q,w=.48): v=np.subtract(q,p); m=np.array([-v[1],v[0]])/np.hypot(*v)*w/2; return np.array([pt(np.add(p,m)),pt(np.add(q,m)),pt(np.subtract(q,m)),pt(np.subtract(p,m))])
    beside=lambda q:(lambda c:62<c[0]/K<165 and -5.6<W-c[1]/K<0)(np.asarray(q[0]).mean(0))
    shapes['white']=[t for t in shapes['white'] if not beside(t[0])]+[([bar(a,b)],'white',.85) for L in hatch for a,b in zip(L,L[1:])]+[([np.array([pt((88.3,-5.1)),pt((91.1,-6.3)),pt((88.2,-7.4))])],'white',.85)]
    paint=cv2.dilate((pm>0).astype(np.uint8),el(.3))
    for x in range(0,WW,C):
        a,b=max(0,x-60),min(WW,x+C+60); g=cv2.cvtColor(np.array(s[:,a:b]),cv2.COLOR_BGR2GRAY); g=cv2.GaussianBlur(g,(0,0),1.2); bh=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,el(.5)); m=(ok[:,a:b]>0)&(cv2.dilate(paint[:,a:b],el(1.1))==0); m&=cv2.erode(ok[:,a:b],el(4))>0; c=lines(bh,m,paint[:,a:b]).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(c,connectivity=8)
        for i in range(1,n):
            X,Y,w,h,ar=st[i]; L=np.hypot(w,h)/K
            if L<2.6 or ar/K/K/L>.3 or not(x<=a+X<x+C): continue
            ys,xs=np.nonzero(l[Y:Y+h,X:X+w]==i); t=xs if w>=h else ys; o=ys if w>=h else xs; bt=t//6; cnt=np.bincount(bt); mid=np.bincount(bt,o)/np.maximum(cnt,1); q=[(j*6+3,mid[j]) for j in range(len(cnt)) if cnt[j]]; P=np.array(q if w>=h else [(v,u) for u,v in q],np.float32); P=cv2.approxPolyDP((P+[a+X,Y]).reshape(-1,1,2).astype(np.float32),.05*K,False)[:,0]; cracks.append((P,float(np.clip(ar/K/K/L*.5,.022,.055))))
    f=8; sm=np.zeros((H//f,WW//f),np.float32); kk=np.zeros_like(sm)
    for x in range(0,WW,C):
        g=cv2.cvtColor(np.array(s[:,x:x+C]),cv2.COLOR_BGR2GRAY).astype(np.float32); m=((ok[:,x:x+C]>0)&(paint[:,x:x+C]==0)).astype(np.float32); sm[:,x//f:x//f+g.shape[1]//f]=cv2.resize(g*m,(g.shape[1]//f,H//f),interpolation=cv2.INTER_AREA); kk[:,x//f:x//f+g.shape[1]//f]=cv2.resize(m,(g.shape[1]//f,H//f),interpolation=cv2.INTER_AREA)
    B=lambda ft:cv2.GaussianBlur(sm,(0,0),ft*K/f)/np.maximum(cv2.GaussianBlur(kk,(0,0),ft*K/f),1e-3); d=np.log(np.maximum(B(.35),20)/np.maximum(B(7),20))
    for sign in(-1,1):
        m=((d*sign>.05)&(kk>.4)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for q in cs:
            ar=cv2.contourArea(q)*(f/K)**2
            if ar<2 or ar>400: continue
            t=np.zeros_like(m); cv2.fillPoly(t,[q],1); lev=float(d[t>0].mean()); r=cv2.approxPolyDP(q,.9,True)[:,0]*f+f/2
            if len(r)>2 and abs(lev)<.24: dark.append((r,round(lev,2)))
    cs,_=cv2.findContours(cv2.morphologyEx(cv2.resize(ok,(WW//8,H//8),interpolation=cv2.INTER_AREA),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cover=[cv2.approxPolyDP(q,1.6,True)[:,0]*8.+4 for q in cs if cv2.contourArea(q)*(8/K)**2>300]
    lids=json.load(open('../pave/lids.json')); kinds=dict(plain=[0,3,14,43,45,49,52,54,68,82,84,92,98,99,111,127,135,136,137,155,158,159,160,173,174,176,183,186,188,192,193,199,206,212,214,216],slot=[2,35,51,56,96,132,148,156,175,215],tread=[4,5,50,87,88,110,217],grate=[144,224],bikes=[1,15,16,17,53,55,57,58,89,95,128,129,130,157,184,185]); covers=[]
    for k,v in kinds.items():
        for i in v:
            u,w,r_=lids[i]; q=int(r_*.6); c=np.median(np.array(s[int(w)-q:int(w)+q,int(u)-q:int(u)+q]).reshape(-1,3),0); e=feet(np.array([u/K]),np.array([W-w/K]))[0]; covers.append([k,round(float(e[0]),2),round(float(e[1]),2),round(r_/K,2),'#%02x%02x%02x'%tuple(int(t) for t in c[::-1]),int(rd[int(w),int(u)]>0)])
    o=feet(np.array([WW/K/2]),np.array([0.]))[0].round(); I=lambda p:((feet(np.asarray(p,float)[:,0]/K,W-np.asarray(p,float)[:,1]/K)-o)*100).round().astype(int).ravel().tolist()
    out=dict(note="Traced from Cyvl's October 2026 street photos. No photo is included. Hundredths of a foot, east and north. The first point of each shape counts from the origin, and each later point from the one before. See walk/cyvl-build/README.md.",credit='Measured from OpenStreet3D, built by Cyvl and contributors, CC BY-NC 4.0',origin=o.tolist(),cover=[I(q) for q in cover],covers=covers,along=[round(float(U[0]),4),round(float(U[1]),4)],paint={k:[[round(f,2),*[I(r) for r in q]] for q,_,f in v] for k,v in shapes.items()},cracks=[[round(w,3),I(p)] for p,w in cracks],tone=[[l,I(q)] for q,l in dark])
    # Past 55 feet from the middle of the street, green is City Hall's lawn.
    out['paint']['green']=[e for e in out['paint']['green'] if abs((np.array(e[1]).reshape(-1,2)/100)@np.array([-U[1],U[0]])).mean()<55]
    # Ragged yellow by the curbs is fallen leaves. Paint there has straight edges.
    out['paint']['yellow']=[e for e in out['paint']['yellow'] if len(e[1])<=12 or abs((np.array(e[1]).reshape(-1,2)/100)@np.array([-U[1],U[0]])).mean()<18]
    # Offsets from point to point take a third less room in Walk's first download.
    step=lambda r:r[:2]+[r[i]-r[i-2] for i in range(2,len(r))]
    out['cover']=[step(r) for r in out['cover']]; out['paint']={k:[[q[0],*map(step,q[1:])] for q in v] for k,v in out['paint'].items()}; out['cracks']=[[w,step(r)] for w,r in out['cracks']]; out['tone']=[[l,step(r)] for l,r in out['tone']]
    t=json.dumps(out,separators=(',',':')); open(R+'walk/central-street.json','w').write(t); print('cracks',len(cracks),round(sum(np.hypot(*np.diff(p,axis=0).T).sum() for p,_ in cracks)/K),'ft; tone',len(dark),'; cover',len(cover),len(t)//1024,'KB')
    V=np.full((H//2,WW//2,3),96,np.uint8); V[ok[::2,::2][:H//2,:WW//2]==0]=58; z=lambda q:(np.asarray(q)/2).round().astype(np.int32).reshape(-1,1,2)
    for q,l in dark: cv2.fillPoly(V,[z(q)],[int(np.clip(96*(1+2*l),20,230))]*3)
    for k,cc in dict({k:(int(k[5:7],16),int(k[3:5],16),int(k[1:3],16)) for k in shapes if k[0]=='#'},white=(238,238,238),yellow=(60,190,235),green=(100,175,80),red=(70,70,190),blue=(190,130,70)).items():
        for q,_,f_ in shapes[k]: cv2.fillPoly(V,[z(r) for r in q],[int(96+(u-96)*f_) for u in cc])
    for p,w in cracks: cv2.polylines(V,[z(p)],False,(20,20,20),1)
    cv2.imwrite('../pave/V.png',V); y0,y1=int((W-45)*K/2),int((W+45)*K/2); q=V[y0:y1]; n=q.shape[1]//5; cv2.imwrite('../pave/v.jpg',cv2.resize(np.vstack([q[:,i*n:(i+1)*n] for i in range(5)]),None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA))
main()
