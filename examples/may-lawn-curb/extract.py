"""Extract public May/Lawn horizontal geometry from the pinned City GIS layers."""
import hashlib, json, math, random, struct, zipfile
from pathlib import Path
from fractions import Fraction
HERE=Path(__file__).resolve().parent
MM_PER_USFT=Fraction(1200000,3937)
CROP=120.0
def blob(x): return hashlib.sha1(f"blob {len(x)}\0".encode()+x).hexdigest()
def records(data,stem):
    from io import BytesIO
    z=zipfile.ZipFile(BytesIO(data));a=z.read(stem+".shp");d=z.read(stem+".dbf")
    assert b'UNIT["Foot_US",0.3048006096012192]' in z.read(stem+".prj")
    n,hlen,rlen=struct.unpack_from("<IHH",d,4)
    fields=[];k=32
    while d[k]!=13:
        f=d[k:k+32];fields.append((f[:11].split(b"\0")[0].decode(),f[16]));k+=32
    pos=100
    for i in range(n):
        no,count=struct.unpack_from(">2i",a,pos);pos+=8
        rec=a[pos:pos+count*2];pos+=count*2
        assert no==i+1
        typ=struct.unpack_from("<i",rec)[0]
        row=d[hlen+i*rlen:hlen+(i+1)*rlen];off=1;val={}
        for name,w in fields:val[name]=row[off:off+w].decode("cp1252").strip();off+=w
        if typ:
            assert typ in (3,5,13,15),typ
            box=struct.unpack_from("<4d",rec,4);np,nv=struct.unpack_from("<2i",rec,36)
            ix=list(struct.unpack_from("<%di"%np,rec,44))+[nv]
            pts=list(struct.iter_unpack("<2d",rec[44+np*4:44+np*4+nv*16]))
            parts=[pts[a:b] for a,b in zip(ix,ix[1:])]
            if typ in (13,15):
                zz=44+np*4+nv*16+16
                rawZ=list(struct.unpack_from("<%dd"%nv,rec,zz))
                rawZ=[z if math.isfinite(z) and abs(z)<1e20 else None for z in rawZ]
                val["_rawZParts"]=[rawZ[a:b]for a,b in zip(ix,ix[1:])]
            yield no,val,box,parts
    assert pos==len(a)
def bbox(points):return tuple(map(float,(min(x for x,y in points),min(y for x,y in points),max(x for x,y in points),max(y for x,y in points))))
def overlaps(b,r=CROP):return b[0]<=r and b[2]>=-r and b[1]<=r and b[3]>=-r
def in_ring(p,ring):
    x,y=p;c=False
    for (ax,ay),(bx,by) in zip(ring,ring[1:]+ring[:1]):
        if (ay>y)!=(by>y) and x<ax+(y-ay)*(bx-ax)/(by-ay):c=not c
    return c
def in_poly(p,rings):return sum(in_ring(p,r) for r in rings)%2==1
def clip_ring(ring,r=CROP):
    # Sutherland-Hodgman by four crop halfplanes. This is for sampled parity
    # and drawing only; weakly-simple clip bridges are not native site boundaries.
    out=list(ring)
    if len(out)>1 and out[0]==out[-1]:out.pop()
    for axis,sign in [(0,1),(0,-1),(1,1),(1,-1)]:
        src=out;out=[]
        if not src:break
        def inside(p):return p[axis]*sign<=r
        for a,b in zip(src[-1:]+src[:-1],src):
            ia,ib=inside(a),inside(b)
            if ia!=ib:
                t=(sign*r-a[axis])/(b[axis]-a[axis])
                p=[a[i]+t*(b[i]-a[i]) for i in range(2)];p[axis]=sign*r;out.append(tuple(p))
            if ib:out.append(b)
    return out if len(out)>=3 else []
def clip_segment(a,b,r=CROP):
    dx=b[0]-a[0];dy=b[1]-a[1];lo=0.;hi=1.
    for p,q in [(-dx,a[0]+r),(dx,r-a[0]),(-dy,a[1]+r),(dy,r-a[1])]:
        if p==0:
            if q<0:return None
        elif p<0:lo=max(lo,q/p)
        else:hi=min(hi,q/p)
    if lo>hi:return None
    c=(a[0]+lo*dx,a[1]+lo*dy);d=(a[0]+hi*dx,a[1]+hi*dy)
    return [c,d] if math.dist(c,d)>1e-9 else None
def pos(p,o):return (p[0]-o[0],p[1]-o[1])
def main():
    import sys
    root=HERE.parent.parent
    expected={
        "TRANS_Centerlines.shp.zip":("c99d3b6a282dc39e5556414170dbd74dde44655c","a0531c0ec4c8c14c997d39131881d4393776369faff8d85529c099c5cfdca71d"),
        "BASEMAP_Roads.shp.zip":("b91d10cd0585e608951e1366c1ebf27995d58b47","8d3479a67f8d26a90832132c4df97b18a6641ce87e5f016b81fdaf045605d982"),
        "BASEMAP_Curbs.shp.zip":("1645910dce55b228fdd45cfa81870b324c104813","9236373a2f5c4a3e935c6d9ccfab499ee6686ee2a520a62086476b0b7b82b0da"),
    }
    def source(n):
        name=n+".shp.zip"; b=(root/'sources'/name).read_bytes()
        if (blob(b),hashlib.sha256(b).hexdigest())!=expected[name]: raise ValueError("Source pin mismatch "+name)
        return records(b,n)
    network=[r for r in source('TRANS_Centerlines') if r[1]['Street'] in ('May St','Lawn St')]
    center=next(r for r in network if r[0]==2100)
    assert center[1]['FromNode'].startswith('778.') and center[1]['ToNode'].startswith('777.')
    origin=center[3][0][0]
    def local(p): return tuple(q*float(MM_PER_USFT)/1000 for q in pos(p,origin))
    lines=[]; roads=[]; curbs=[]; raw_roads=[]
    for no,a,b,parts in network:
        for i,part in enumerate(parts):
            clips=[c for p,q in zip(part,part[1:]) if (c:=clip_segment(pos(p,origin),pos(q,origin)))]
            lines += [{"record":no,"id":a["ID"],"globalId":a["GlobalID"],"street":a["Street"],"points":[local((x+origin[0],y+origin[1])) for x,y in c]} for c in clips]
    for no,a,b,parts in source('BASEMAP_Roads'):
        if not overlaps(tuple(v-origin[i%2] for i,v in enumerate(b))):continue
        local_rings=[r for p in parts if overlaps(bbox(r:=[pos(q,origin)for q in p]))]
        if local_rings:raw_roads.append(local_rings)
        clips=[c for ring in local_rings if (c:=clip_ring(ring))]
        if clips:roads.append({"record":no,"type":a["TYPE"],"rings":[[[v*float(MM_PER_USFT)/1000 for v in p]for p in ring]for ring in clips]})
    for no,a,b,parts in source('BASEMAP_Curbs'):
        if not overlaps(tuple(v-origin[i%2] for i,v in enumerate(b))):continue
        for pi,part in enumerate(parts):
            for si,(a1,b1) in enumerate(zip(part,part[1:])):
                if (c:=clip_segment(pos(a1,origin),pos(b1,origin))):
                    curbs.append({"id":f"curb:{no}:{pi}:{si}","points":[[v*float(MM_PER_USFT)/1000 for v in p]for p in c]})
    # Independent admission parity over random crop points and every native body corner, if present.
    rng=random.Random(778);factor=float(MM_PER_USFT)/1000
    points=[(rng.uniform(-CROP,CROP),rng.uniform(-CROP,CROP))for _ in range(512)]
    native=HERE/"native-receipt.json"
    if native.exists():points += [tuple(v/factor for v in p) for q in json.loads(native.read_text())["poses"] for p in q["body"]]
    clipped=[[[tuple(v/factor for v in p)for p in ring]for ring in r["rings"]]for r in roads]
    for p in points:
        assert any(in_poly(p,r)for r in raw_roads)==any(in_poly(p,r)for r in clipped),p
    print("Raw source versus clipped road parity:",len(points),"points, no mismatches (sampled validation).")
    result={"frame":"EPSG:2249","axes":["E","N"],"originUSSurveyFt":origin,"mmPerUSSurveyFt":"1200000/3937","units":"m","verticalDatum":None,"cropM":CROP*float(MM_PER_USFT)/1000,"archivePins":expected,"centerlines":lines,"roads":roads,"curbs":curbs}
    (HERE/'map.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
    print(len(lines),len(roads),len(curbs),origin)
if __name__=='__main__':main()
