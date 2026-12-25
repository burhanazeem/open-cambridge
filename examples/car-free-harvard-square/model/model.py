"""Sketch traffic model: weekday peak hour. OD matrix fitted to published counts, then reassigned with streets closed."""
import shapely.ops
import pyarrow.parquet as pq, shapely, json, math, numpy as np, collections, time, sys
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
OX,OY=-71.12,42.373; KX,KY=82230.,111080.
xy=lambda lo,la:((lo-OX)*KX,(la-OY)*KY)
CL={'motorway':(1700,2,75),'trunk':(850,2,38),'primary':(750,1,29),'secondary':(700,1,28),'tertiary':(600,1,26),'unclassified':(400,1,24),'residential':(350,1,20),'living_street':(150,1,10)}
#        cap/lane, lanes/dir, effective free speed km/h (includes signal delay)
rows=[r for r in pq.read_table('roads.parquet').to_pylist() if r['subtype']=='road' and r['class'] in CL]
links=[] # u,v,len,cls,name,coords,segid,dir
nodes={};pos=[]
def nid(k,p):
    if k not in nodes: nodes[k]=len(pos); pos.append(p)
    return nodes[k]
MOT=('motor_vehicle','car')
ban={}
for r in rows:
    g=shapely.from_wkb(r['geometry']); L=g.length; nm=(r['names'] or {}).get('primary') or ''
    fwd=bwd=True
    for a in r['access_restrictions'] or []:
        w=a['when'] or {}; m=w.get('mode'); h=w.get('heading')
        if a['access_type']!='denied' or w.get('during') or w.get('vehicle'): continue
        if m and not set(m)&set(MOT): continue
        if w.get('using') or w.get('recognized'): continue
        if h=='forward': fwd=False
        elif h=='backward': bwd=False
        else:
            fwd=bwd=False
    if not(fwd or bwd): continue
    cs=sorted((c['at'],c['connector_id']) for c in r['connectors'])
    for (a0,c0),(a1,c1) in zip(cs,cs[1:]):
        if a1-a0<1e-9: continue
        s=shapely.ops.substring(g,a0,a1,normalized=True) if hasattr(shapely,'ops') else None
        co=[xy(*p[:2]) for p in s.coords]
        ln=sum(math.dist(p,q) for p,q in zip(co,co[1:]))
        u=nid(c0,co[0]);v=nid(c1,co[-1])
        if fwd: links.append([u,v,ln,r['class'],nm,co,r['id'],1])
        if bwd: links.append([v,u,ln,r['class'],nm,co[::-1],r['id'],-1])
    for p in r['prohibited_transitions'] or []:
        if (p.get('when') or {}).get('during') or len(p['sequence'])!=1: continue
        h=(p.get('when') or {}).get('heading') or 'forward'
        ban[(r['id'],1 if h=='forward' else -1,p['sequence'][0]['segment_id'],1 if p['final_heading']=='forward' else -1)]=1
# contraflow links that exist only in some scenarios
EXTRA={}
for i in range(len(links)):
    l=links[i]; x,y=np.mean(l[5],0)
    la=y/KY+OY; lo=x/KX+OX
    if l[4]=='John F. Kennedy Street' and 42.3714<la<42.3736: EXTRA[len(links)]='jfk2'
    elif l[4]=='Brattle Street' and -71.1246<lo<-71.1207 and la>42.3732: EXTRA[len(links)]='brattle2'
    else: continue
    links.append([l[1],l[0],l[2],l[3],l[4],l[5][::-1],l[6],-l[7]])
N=len(pos);M=len(links);pos=np.array(pos)
U=np.array([l[0] for l in links]);V=np.array([l[1] for l in links]);LEN=np.array([l[2] for l in links])
NAME=[l[4] for l in links]
cap=np.array([CL[l[3]][0]*CL[l[3]][1] for l in links],float); spd=np.array([CL[l[3]][2] for l in links],float)
MID=np.array([shapely.LineString(l[5]).interpolate(.5,normalized=True).coords[0] for l in links])
# lane overrides, one place to see them. Mass Ave north of Waterhouse has two lanes a side; Memorial Dr two; Garden/Mason/Mt Auburn/JFK one.
for i,l in enumerate(links):
    x,y=MID[i]
    if l[4]=='Massachusetts Avenue' and (y>480 or x>900): cap[i]=1300
    if l[4] in('River Street','Western Avenue'): cap[i]=1300
    if l[4] in('Fresh Pond Parkway',"Gerry's Landing Road"): cap[i]=2000
    if l[4]=='Mount Auburn Street' and x<-1100: cap[i]=1300
    if l[4]=='Cambridge Street' and l[3]=='primary': cap[i]=max(cap[i],900)
for i,l in enumerate(links):
    la=MID[i][1]/KY+OY; lo=MID[i][0]/KX+OX
    if l[4]=='' and 42.3749<la<42.3752 and -71.1192<lo<-71.1185: cap[i]=1100   # turnaround: 900 counted in one hour
    if l[4]=='Garden Street' and 42.3750<la<42.3766 and -71.1222<lo<-71.1190: cap[i]=1100 # 966 counted
    if l[4]=='Peabody Street' and la>42.37512: cap[i]=1600
    if l[4]=='Massachusetts Avenue' and 42.3754<la<42.3775 and lo>-71.1205: cap[i]=1300
    if l[4]=='Cambridge Street' and 42.3753<la<42.3766 and -71.1196<lo<-71.1143: cap[i]=1400
t0=LEN/1000/spd*60  # minutes
# turn graph: link -> link
out=collections.defaultdict(list)
for i in range(M): out[U[i]].append(i)
I=[];J=[];TP=[]
hd=lambda c,e:math.atan2(c[-1][1]-c[-2][1],c[-1][0]-c[-2][0]) if e else math.atan2(c[1][1]-c[0][1],c[1][0]-c[0][0])
for i in range(M):
    for j in out[V[i]]:
        if V[j]==U[i] and len(out[V[i]])>1: continue
        if (links[i][6],links[i][7],links[j][6],links[j][7]) in ban: continue
        d=(hd(links[j][5],0)-hd(links[i][5],1)+math.pi)%(2*math.pi)-math.pi
        I.append(i);J.append(j);TP.append(.03+(.18 if d>.8 else .08 if d<-.8 else 0))
I=np.array(I);J=np.array(J);TP=np.array(TP)
print('nodes',N,'links',M,'turns',len(I),'bans',len(ban),file=sys.stderr)
def find(name,lo,la,hx=None):
    """links called name whose nearest point is within 40 m of a location, both directions of the single closest segment"""
    p=shapely.Point(xy(lo,la)); best=min((shapely.LineString(l[5]).distance(p),i) for i,l in enumerate(links) if l[4]==name and i not in EXTRA)
    assert best[0]<90,(name,best)
    i=best[1]; return [k for k in range(M) if k not in EXTRA and links[k][6]==links[i][6] and {U[k],V[k]}=={U[i],V[i]}]

import os
PER=os.environ.get('PER','am'); PI=0 if PER=='am' else 1
def dirof(i):
    d=pos[V[i]]-pos[U[i]]; return ('E' if d[0]>0 else 'W') if abs(d[0])>abs(d[1]) else ('N' if d[1]>0 else 'S')
def one(name,lo,la,di):
    p=shapely.Point(xy(lo,la)); c=[(shapely.LineString(l[5]).distance(p),i) for i,l in enumerate(links) if l[4]==name and i not in EXTRA and dirof(i) in di]
    d,i=min(c); assert d<60,(name,lo,la,di,d); return [i]
D7=.70   # 2010s counts: median change since then, to 2022-2026, at nine places counted in both (s/compare2.py) is -28%
D04=.665 # 2004 counts: another 5% lower by 2010-13 (median of 23 places in the City table, s/trend.py)
D99=.595 # 1998-2000 counts: another 15% lower by 2010-13 (median of 23 places)
K=.075
NEW,OLD=1.,.35
# label, street, lon, lat, directions ('' = both), (am, pm) vehicles in the peak hour, weight
COUNTS=[
('Turnaround beside burying ground 2026','',-71.1190,42.37505,'E',(900,760),NEW),
('Mass Ave SB into the Square 2026','Massachusetts Avenue',-71.1190,42.3748,'S',(683,519),NEW),
('Peabody St NB leaving the Square 2026','Peabody Street',-71.1187,42.3748,'N',(472,598),NEW),
('Garden St EB at Mass Ave 2026','Garden Street',-71.1196,42.37535,'E',(966,805),NEW),
('Mass Ave SB at Garden St 2026','Massachusetts Avenue',-71.1192,42.37535,'S',(617,474),NEW),
('JFK St NB below Mt Auburn 2022','John F. Kennedy Street',-71.12035,42.3724,'N',(652,667),NEW),
('JFK St NB into the Square 2022','John F. Kennedy Street',-71.1198,42.3730,'N',(621,701),NEW),
('Mt Auburn EB west of JFK 2022','Mount Auburn Street',-71.12045,42.3727,'E',(402,370),NEW),
('Mt Auburn EB east of JFK 2022','Mount Auburn Street',-71.1198,42.37245,'E',(432,336),NEW),
('Mt Auburn EB west of DeWolfe 2022','Mount Auburn Street',-71.1166,42.3713,'E',(535,500),NEW),
('Mt Auburn EB east of DeWolfe 2022','Mount Auburn Street',-71.1157,42.37095,'E',(491,466),NEW),
('DeWolfe SB below Mt Auburn 2022','DeWolfe Street',-71.1163,42.3707,'S',(363,352),NEW),
('Mass Ave WB at Arrow 2022','Massachusetts Avenue',-71.1143,42.37105,'WN',(310,459),NEW),
('Putnam Ave NB 2022','Putnam Avenue',-71.1134,42.3695,'N',(258,272),NEW),
('Trowbridge St NB 2022','Trowbridge Street',-71.1128,42.3703,'NE',(215,224),NEW),
('Kirkland WB east of Quincy 2024','Kirkland Street',-71.1131,42.3768,'W',(237,279),NEW),
('Kirkland EB east of Quincy 2024','Kirkland Street',-71.1131,42.3768,'E',(386,286),NEW),
('Kirkland EB west of Quincy 2024','Kirkland Street',-71.1150,42.3763,'E',(491,256),NEW),
('Kirkland WB west of Quincy 2024','Kirkland Street',-71.1150,42.3763,'W',(127,187),NEW),
('Quincy SB below Kirkland 2024','Quincy Street',-71.1142,42.3763,'S',(390,313),NEW),
('Quincy NB below Kirkland 2024','Quincy Street',-71.1142,42.3763,'N',(175,251),NEW),
('Mass Ave SB below Porter 2026','Massachusetts Avenue',-71.1197,42.3878,'S',(550,380),NEW),
('Mass Ave NB below Porter 2026','Massachusetts Avenue',-71.1195,42.3878,'N',(429,730),NEW),
('Mass Ave EB west of Prospect 2026','Massachusetts Avenue',-71.1048,42.3660,'ES',(293,241),NEW),
('Mass Ave WB west of Prospect 2026','Massachusetts Avenue',-71.1048,42.3660,'WN',(211,281),NEW),
('Prospect SB above Mass Ave 2026','Prospect Street',-71.1036,42.3662,'S',(364,370),NEW),
('Prospect NB above Mass Ave 2026','Prospect Street',-71.1036,42.3662,'N',(325,458),NEW),
('Garden SB below Huron 2026','Garden Street',-71.1285,42.3832,'ES',(352,247),NEW),
('Concord Ave WB at Fawcett 2026','Concord Avenue',-71.1450,42.3889,'WN',(570,425),NEW),
('Concord Ave EB at Fawcett 2026','Concord Avenue',-71.1450,42.3889,'ES',(632,606),NEW),
('Mt Auburn WB at Homer 2026','Mount Auburn Street',-71.1468,42.3755,'W',(637,785),NEW),
('Mt Auburn EB at Homer 2026','Mount Auburn Street',-71.1468,42.3755,'E',(828,719),NEW),
('Cambridge St EB at Springfield 2026','Cambridge Street',-71.1013,42.3737,'E',(586,519),NEW),
('Cambridge St WB at Springfield 2026','Cambridge Street',-71.1013,42.3737,'W',(503,576),NEW),
('Concord Ave eastbound at Buckingham 2023','Concord Avenue',-71.1275,42.3805,'ES',(534,436),NEW),
('Concord Ave westbound at Buckingham 2023','Concord Avenue',-71.1275,42.3805,'WN',(416,620),NEW),
('Broadway EB west of Trowbridge 2024','Broadway',-71.11221,42.37375,'E',(421,415),NEW),
('Broadway WB west of Trowbridge 2024','Broadway',-71.11221,42.37375,'W',(403,500),NEW),
('Broadway EB east of Trowbridge 2024','Broadway',-71.11062,42.37312,'E',(501,496),NEW),
('Broadway WB east of Trowbridge 2024','Broadway',-71.11062,42.37312,'W',(292,400),NEW),
('Trowbridge St NB at Broadway 2024','Trowbridge Street',-71.11107,42.37286,'N',(191,182),NEW),
('Ellery St SB at Broadway 2024','Ellery Street',-71.10931,42.37338,'S',(281,225),NEW),
('Oxford St SB at Kirkland 2025','Oxford Street',-71.11581,42.37658,'S',(552,215),NEW),
('Oxford St NB at Kirkland 2025','Oxford Street',-71.11581,42.37658,'N',(99,132),NEW),
('Cambridge St EB west of Prospect 2024','Cambridge Street',-71.0992,42.37352,'E',(244,275),NEW),
('Cambridge St WB west of Prospect 2024','Cambridge Street',-71.0992,42.37352,'W',(316,323),NEW),
('Chauncy St EB at Garden 2023','Chauncy Street',-71.12290,42.37940,'E',(253,193),NEW),
('JFK St at the river 2010','John F. Kennedy Street',-71.1218,42.3706,'',(1620*D7,1370*D7),OLD),
('Memorial Dr east of JFK 2010','Memorial Drive',-71.1205,42.3696,'',(1670*D7,1520*D7),OLD),
('Memorial Dr at Hingham 2004','Memorial Drive',-71.11603,42.36472,'',(1787*D04,1825*D04),OLD),
('Mason St 1999','Mason Street',-71.1230,42.3764,'',(1133*D99,1164*D99),OLD),
('Brattle St at Ash 1999','Brattle Street',-71.1229,42.3752,'',(149*D99,276*D99),OLD),
('Cambridge St at Prescott 2000','Cambridge Street',-71.1128,42.3751,'',(1170*D99,1040*D99),OLD),
('Harvard St at Prescott 1999','Harvard Street',-71.1146,42.3722,'',(347*D99,283*D99),OLD),
('Western Ave 1998','Western Avenue',-71.11528,42.36437,'',(983*D99,1290*D99),OLD),
('River St 2013','River Street',-71.1153,42.36167,'',(778*D7,771*D7),OLD),
('Fresh Pond Pkwy 2016','Fresh Pond Parkway',-71.1425,42.3780,'',(2127*D7,2082*D7),OLD),
('Plympton St near the river 1998','Plympton Street',-71.1181,42.3697,'N',(174*D99,205*D99),OLD),
('Mt Auburn at Hawthorn 2004','Mount Auburn Street',-71.12623,42.37442,'',(875*D04,825*D04),OLD),
('Hawthorn St at Memorial Dr 1998','Hawthorn Street',-71.12647,42.37423,'',(644*D99,668*D99),OLD),
('Mt Auburn west of Eliot 2008','Mount Auburn Street',-71.12185,42.37297,'',(400*D7,360*D7),OLD),
('Concord Ave at Chauncy 1999','Concord Avenue',-71.12428,42.37863,'',(1210*D99,1013*D99),OLD),
('Quincy St north of Cambridge 2003','Quincy Street',-71.11424,42.37609,'',(919*D04,985*D04),OLD),
('Everett St west of Oxford 2003','Everett Street',-71.11676,42.37984,'E',(323*D04,307*D04),OLD),
('Mt Auburn at Traill 2013','Mount Auburn Street',-71.13684,42.37506,'',(743*D7,906*D7),OLD),
]
CI=[]
for c in COUNTS: CI.append(one(c[1],c[2],c[3],c[4]) if c[4] else find(c[1],c[2],c[3]))
WT=np.array([c[6] for c in COUNTS]); TGT=np.array([c[5][PI] for c in COUNTS],float)
# zones: gateways at the edge plus an internal grid
b=np.array([xy(-71.1500,42.3540),xy(-71.0960,42.3930)])
big={'motorway':3000,'trunk':1600,'primary':900,'secondary':500,'tertiary':300}
gin=[];gout=[]
outd=np.bincount(U,minlength=N);ind=np.bincount(V,minlength=N)
nodeL=collections.defaultdict(list)
def edge(p): return p[0]<b[0,0]+60 or p[0]>b[1,0]-60 or p[1]<b[0,1]+60 or p[1]>b[1,1]-60
for i,l in enumerate(links):
    if l[3] in big:
        if edge(pos[U[i]]) or (not I[J==i].size): gin.append(i)
        if edge(pos[V[i]]) or (not J[I==i].size): gout.append(i)
Z=[] # name, in-links, out-links, prod, attr
key=lambda p:(round(p[0]/250),round(p[1]/250))
G=collections.defaultdict(lambda:[[],[]])
for i in gin: G[key(pos[U[i]])][0].append(i)
for i in gout: G[key(pos[V[i]])][1].append(i)
for k,(a,c) in G.items():
    pa=max([big[links[i][3]] for i in a],default=0);pc=max([big[links[i][3]] for i in c],default=0)
    Z.append((np.array([k[0]*250.,k[1]*250.]),a,c,pa*.6,pc*.6,'gate'))
res=[i for i in range(M) if links[i][3] in('residential','tertiary') and not edge(MID[i])]
H=collections.defaultdict(list)
for i in res: H[(round(MID[i][0]/550),round(MID[i][1]/550))].append(i)
for k,v in H.items():
    c=np.array([k[0]*550.,k[1]*550.]); v=sorted(v,key=lambda i:np.hypot(*(MID[i]-c)))[:6]
    core=np.hypot(*c)<500
    Z.append((c,v,v,130*(1.4 if core else 1),130*(1.4 if core else 1),'in'))
nz=len(Z);print('zones',nz,'gates',sum(z[5]=='gate' for z in Z),file=sys.stderr)
P=np.array([z[3] for z in Z]);A=np.array([z[4] for z in Z]);C=np.array([z[0] for z in Z])
D=np.hypot(*(C[:,None]-C[None]).transpose(2,0,1))
F=np.exp(-D/2500.)*(D>400); 
for a in range(nz):
    if not Z[a][1]: F[a]=0
    if not Z[a][2]: F[:,a]=0
OD=P[:,None]*A[None]*F; OD*=P.sum()/OD.sum()
def graph(t,closed):
    # node = link; edge weight = turn penalty + time on next link. origins/dests via virtual nodes
    ok=~closed[I]&~closed[J]
    r=[I[ok]];c=[J[ok]];w=[TP[ok]+t[J[ok]]]
    for z in range(nz):
        a=[i for i in Z[z][1] if not closed[i]]; d=[i for i in Z[z][2] if not closed[i]]
        r+=[np.full(len(a),M+z),np.array(d,int)];c+=[np.array(a,int),np.full(len(d),M+nz+z)];w+=[t[a]+1e-3 if a else np.zeros(0),np.full(len(d),1e-3)]
    return csr_matrix((np.concatenate(w),(np.concatenate(r).astype(int),np.concatenate(c).astype(int))),shape=(M+2*nz,)*2)
bpr=lambda x:t0*(1+.6*np.minimum(x/cap,3)**4)
import multiprocessing as mp
def _one(a):
    o,g,od,ns=a
    dd,p=dijkstra(g,indices=M+o,return_predecessors=True)
    x=np.zeros(M+2*nz); x[M+nz:]=od; fin=np.isfinite(dd[M+nz:]); lost=od[~fin].sum(); x[M+nz:][~fin]=0
    sp=(od[fin]*dd[M+nz:][fin]).sum()
    # accumulate back along the tree, farthest first
    order=np.argsort(-np.where(np.isfinite(dd),dd,-1)); xl=x.tolist(); pl=p.tolist()
    for v in order.tolist():
        if xl[v]>0 and pl[v]>=0: xl[pl[v]]+=xl[v]
    S=[]
    if ns:
        for q in range(nz):
            if od[q]>0 and fin[q]:
                v=M+nz+q
                while v>=0 and v!=M+o:
                    if v<M and v in SELPOS:
                        for s_ in SELPOS[v]: S.append((o,q,s_))
                    v=pl[v]
    return np.array(xl[:M]),sp,lost,S
def aon(t,closed,od,sel=None):
    g=graph(t,closed)
    with mp.get_context('fork').Pool(int(__import__('os').environ.get('NP','4'))) as pool: R=pool.map(_one,[(o,g,od[o],0 if sel is None else 1) for o in range(nz)],chunksize=8)
    S=None
    if sel is not None:
        S=np.zeros((nz,nz,len(sel)),bool)
        for r in R:
            for t_ in r[3]: S[t_]=True
    return sum(r[0] for r in R),sum(r[1] for r in R),sum(r[2] for r in R),S
def assign(od,closed,n=24,x=None,sel=None):
    P_=None if sel is None else np.zeros((nz,nz,len(sel)))
    for k in range(n):
        y,sp,lost,S=aon(bpr(x) if x is not None else t0,closed,od,sel)
        a=1/(k+1) if P_ is not None or x is None else 1/(k+2)
        if x is None or k==0: x=y
        else: x=x+(y-x)/(k+1)
        if S is not None: P_=S.astype(float) if k==0 else P_+(S-P_)/(k+1)
    t=bpr(x); gap=((x*t).sum()-0)
    return x,lost,P_
SELPOS={}

LO=MID[:,0]/KX+OX;LA=MID[:,1]/KY+OY
base_closed=np.zeros(M,bool)
for i in EXTRA: base_closed[i]=True
nm=np.array(NAME)
MA=nm=='Massachusetts Avenue'; PB=nm=='Peabody Street'; BR=nm=='Brattle Street'; JF=nm=='John F. Kennedy Street'
c_jfk=JF&(LA>42.3726)&(LA<42.3737)
c_br=BR&(LO>-71.1208)&(LA>42.3731)
c_br_block=c_br&(LO<-71.1194)
c_ms=(MA|PB)&(LO>-71.1196)&(LO<-71.1184)&(LA>42.37335)&(LA<42.37555)
V_east=pos[V,0]>pos[U,0]
c_gs=(nm=='Garden Street')&(LO>-71.1200)&(LA<42.37560)&(V_east)
sb_to_church=MA&(LA>42.3745)&(LA<42.3758)&(LO<-71.11885)
c_core=(MA|PB)&(LO>-71.1196)&(LO<-71.1184)&(LA>42.37335)&(LA<42.3751)
sb_core=c_core&MA&(LA>42.3744)&(LO<-71.11885)
def scen(k):
    # pilot: Council idea, Brattle block closed and JFK two-way
    # plan:  Sam's outline, stopping at the crossover beside the burying ground
    # plan2: the plan plus two-way Brattle St west of the Square
    # church: the plan, but a southbound lane stays open as far as Church St
    # max:   the plan with the crossover closed as well
    c=base_closed.copy(); ex=lambda t:[i for i,v in EXTRA.items() if v==t]
    if k=='pilot': c|=c_br_block; c[ex('jfk2')]=False
    if k in('plan','plan2','church'): c|=c_jfk|c_br|c_core; c[ex('jfk2')]=True
    if k=='max': c|=c_jfk|c_br|c_ms|c_gs; c[ex('jfk2')]=True
    if k=='plan2': c[ex('brattle2')]=False
    if k=='church': c[sb_core]=False
    return c
