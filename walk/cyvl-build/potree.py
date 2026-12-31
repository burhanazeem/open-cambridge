"""Read Potree 2.0 (BROTLI) tiles over HTTP ranges, full density, inside a UTM box."""
import json,struct,sys,os,hashlib,numpy as np,brotli,requests
from concurrent.futures import ThreadPoolExecutor
BASE='https://dmz7m1d5igkju.cloudfront.net/v1/scans/'
S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=16,max_retries=requests.adapters.Retry(total=6,backoff_factor=.7,status_forcelist=[429,500,502,503])))
C='cache'; os.makedirs(C,exist_ok=True)
def get(url,rng=None):
    k=os.path.join(C,hashlib.sha1((url+str(rng)).encode()).hexdigest())
    if os.path.exists(k): return open(k,'rb').read()
    r=S.get(url,headers={'Range':f'bytes={rng[0]}-{rng[0]+rng[1]-1}'} if rng else {},timeout=90); r.raise_for_status(); b=r.content
    if rng is None: open(k,'wb').write(b)
    return b
def dealign(x):
    x=((x&0b001000001000001000001000)>>2)|(x&0b000001000001000001000001)
    x=((x&0b000011000000000011000000)>>4)|(x&0b000000000011000000000011)
    x=((x&0b000000001111000000000000)>>8)|(x&0b000000000000000000001111)
    return x&0xffff
def morton(b,n):
    m=np.frombuffer(b,'<u4',n*4).reshape(n,4).astype(np.uint64); m1,m0,m3,m2=m[:,0],m[:,1],m[:,2],m[:,3]
    lo=m3&0xffffff; hi=(m3>>np.uint64(24))|((m2<<np.uint64(8))&0xffffffff); lo2=m1&0xffffff; hi2=(m1>>np.uint64(24))|((m0<<np.uint64(8))&0xffffffff)
    out=np.empty((n,3),np.int64)
    for k in range(3):
        s=np.uint64(k); out[:,k]=(dealign(lo>>s)|(dealign(hi>>s)<<np.uint64(8))|(dealign(lo2>>s)<<np.uint64(16))|(dealign(hi2>>s)<<np.uint64(24))).astype(np.int64)
    return out
class Tile:
    def __init__(s,scan,tid):
        s.url=f'{BASE}{scan}/lidar/{tid}.potree/'; s.m=json.loads(get(s.url+'metadata.json')); s.h=get(s.url+'hierarchy.bin'); s.at={}; o=0
        for a in s.m['attributes']:
            z={'position':16,'rgb':8}.get(a['name'],a['size']); s.at[a['name']]=(o,a['type'],a['size']); o+=z
        s.per=o; bb=s.m['boundingBox']; s.nodes=[]; s._walk(dict(min=np.array(bb['min']),max=np.array(bb['max']),lv=0),0,s.m['hierarchy']['firstChunkSize'])
    def _walk(s,root,off,size):
        q=[root]; i=0
        while i<size//22:
            n=q[i]; ty,mask,cnt,o,sz=struct.unpack_from('<BBIqq',s.h,off+i*22); i+=1
            if ty==2 and i>1: s._walk(n,o,sz); continue
            n['cnt'],n['at'],n['size']=cnt,o,sz; 
            if cnt and sz: s.nodes.append(n)
            half=(n['max']-n['min'])/2
            for c in range(8):
                if mask>>c&1:
                    mn=n['min']+half*np.array([c>>2&1,c>>1&1,c&1]); q.append(dict(min=mn,max=mn+half,lv=n['lv']+1))
    def read(s,box,keep=None,cut=None,O=0,want=('intensity','classification','gps-time','range','ring','near_ir','reflectivity')):
        x0,y0,x1,y1=box; N=[n for n in s.nodes if n['max'][0]>x0 and n['min'][0]<x1 and n['max'][1]>y0 and n['min'][1]<y1]; N=[n for n in N if keep is None or keep(n)]; N.sort(key=lambda n:n['at'])
        runs=[]
        for n in N:
            if runs and n['at']-runs[-1][1]<400000 and runs[-1][1]-runs[-1][0]<1.2e7: runs[-1][1]=n['at']+n['size']; runs[-1][2].append(n)
            else: runs.append([n['at'],n['at']+n['size'],[n]])
        sc,of=np.array(s.m['scale']),np.array(s.m['offset'])
        def fetch(r):
            for k in range(6):
                try:
                    b=get(s.url+'octree.bin',(r[0],r[1]-r[0]))
                    if len(b)==r[1]-r[0]: return b,[brotli.decompress(b[n['at']-r[0]:n['at']-r[0]+n['size']]) for n in r[2]]
                except (brotli.error,requests.RequestException) as e: err=e
                import time; time.sleep(1.5**k)
            if len(r[2])==1: print('skipped one bad chunk',n0(r[2][0]),flush=True); return b'',[None]
            return None,None
        n0=lambda n:(n['lv'],n['cnt'])
        def job(r):
            b,ds=fetch(r)
            if ds is None: return [x for n in r[2] for x in job([n['at'],n['at']+n['size'],[n]])]
            out=[]
            for n,d in zip(r[2],ds):
                if d is None: continue
                c=n['cnt']; p=morton(d,c)*sc+of; k=(p[:,0]>x0)&(p[:,0]<x1)&(p[:,1]>y0)&(p[:,1]<y1)
                if cut is not None and k.any(): k&=cut(p)
                if not k.any(): continue
                rec={'p':(p[k]-O).astype('f4')}
                for w in want:
                    o,t,z=s.at[w]; rec[w]=np.frombuffer(d,{'uint8':'u1','uint16':'<u2','double':'<f8','float':'<f4','int16':'<i2','uint32':'<u4','int32':'<i4'}[t],c,o*c)[k].copy()
                out.append(rec)
            return out
        with ThreadPoolExecutor(8) as ex: return [r for l in ex.map(job,runs) for r in l]
def utm(lat,lon,zone=19):
    a=6378137.;f=1/298.257223563;n=f/(2-f);e=np.sqrt(f*(2-f));A=a/(1+n)*(1+n*n/4+n**4/64);al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240]
    p=np.radians(lat);l=np.radians(np.asarray(lon)-(zone*6-183));t=np.sinh(np.arctanh(np.sin(p))-e*np.arctanh(e*np.sin(p)));xi=np.arctan2(t,np.cos(l));eta=np.arctanh(np.sin(l)/np.sqrt(1+t*t));x,y=eta,xi
    for j,c in enumerate(al): k=2*(j+1);y=y+c*np.sin(k*xi)*np.cosh(k*eta);x=x+c*np.cos(k*xi)*np.sinh(k*eta)
    return 500000+.9996*A*x,.9996*A*y
