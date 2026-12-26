"""Make the separate, drawing-only street route pack. See README.md for inputs."""
import argparse
import csv
import math
import re
import statistics
from collections import Counter, defaultdict
from pathlib import Path

import shapely as geo
from shapely.ops import nearest_points, substring

from layers.street_grid import E, N, ROOT, STAMP, Grid, cell, key, read, write

HERE = Path(__file__).resolve().parent
KINDS = ("electric", "gas", "comcast", "verizon", "telecom")
CODES = ("Electric", "HistoricGas", "Comcast", "Verizon")
# One explicitly reviewed set of DWGs. Keys refer to the numbered archive and
# member in grid/route-cad.csv. No provider attribution from a street, code or point.
DRAWINGS = {
    "000-1": "Western Avenue",
    "001-0": "Broadway · Prospect to Portland",
    "002-0": "Huron Avenue",
    "003-2": "Harvard Street",
    "005-1": "The Port",
    "008-0": "Pearl Street",
    "012-0": "Concord Avenue",
    "013-0": "Binney Street",
    "015-0": "Prentiss Street",
    "025-0": "Huron Avenue · road project",
    "026-0": "Grand Junction",
    "031-0": "Massachusetts Avenue · C and D",
    "038-0": "Kendall Square",
    "039-0": "Lawn Street",
    "042-1": "Belmont Street",
    "046-1": "Chestnut Street",
    "047-1": "Harvard Square · Mount Auburn",
    "054-1": "Decatur Street",
    "055-0": "Dana Street",
    "058-0": "Routes 2 and 16",
    "059-0": "Porter and Harding",
    "068-1": "Maple Avenue",
    "073-0": "Fulkerson and Thorndike",
    "088-0": "Cottage and Lopez",
    "091-0": "Harvard Underpass",
    "092-0": "North Point",
    "096-0": "Willard Street",
    "108-0": "Shepard Street",
    "112-0": "Massachusetts Avenue · B",
    "129-2": "Franklin Street",
    "130-1": "Bay Street",
    "148-0": "Kenwood Street",
    "156-0": "Vassar Street",
    "166-1": "Anglim Street",
    "167-2": "MIT area",
    "181-1": "Massachusetts Avenue · A",
    "200-1": "North Point · Verizon proposal",
    "211-0": "Bishop Allen Drive",
    "230-1": "Hamilton Street",
    "231-1": "Harvard and Linnaean",
    "233-1": "Main Street · baseline",
    "234-1": "Murray Hill",
    "246-3": "Dodge Street",
    "247-3": "Walden Street",
    "249-0": "Chetwynd Road",
    "250-0": "Gray Street",
    "251-0": "Haskell Street",
    "272-0": "Harvard Square",
    "275-2": "Broadway · Third to Ames",
    "276-0": "Main Street",
}
BROADWAY = {
    "CEA-UTIL NSTAR ELECTRIC LINE": ("UG_ELEC_LINE", "electric", "NSTAR electric"),
    "CEA-UTIL NSTAR GAS PIPE": ("GAS_LINE", "gas", "NSTAR gas"),
    "CEA-UTIL COMCAST LINE": ("UG_FIBER_LINE", "comcast", "Comcast fiber"),
    "CEA-UTIL VERIZON TELCO LINE": ("UG_TEL_LINE", "verizon", "Verizon telephone"),
}
LABELS = {"electric":"Electric", "gas":"Gas", "telecom":"Telecom"}
# Names specific to the reviewed survey standards, anchored to the entire layer.
LAYERS = {
    "electric": r"EX-UT-ELEC-UGND|VF_UTIL_ELEC_UNDR|V-POWR-UGND|V-ECTR-UNDR|(?:MASSDOTBASE_)?EX-ELECTRIC[ -]CONDUIT",
    "telecom": r"EX-UT-(?:CATV|TELE)-UGND|VF_UTIL_(?:CABL|TELE)_UNDR|(?:MASSDOTBASE_)?EX-(?:TELEPHONE|CABLE|TELCO)[ -]CONDUIT",
    "gas": r"EX-UT-GAS-UGND|VF_UTIL_NGAS_UNDR|EXIST-GAS-PIPE|V-NGAS-(?:PIPE|UNDR)|(?:MASSDOTBASE_)?EX-GAS ?PIPE|V-GASP(?:-COMPILED)?|(?:V-)?UTL-GAS-LINES|(?:REC-)?UTIL-GAS-LINE",
}
# These surveys have an explicit, separate overhead-wire network.
SEPARATE = {
    "005-1": {"UTIL-ELECTRIC-LINE":"electric", "UTIL-TELEPHONE-LINE":"telecom", "UTIL-CABLE-LINE":"telecom"},
    "002-0": {"V-ELEC":"electric", "V-COMM":"telecom", "V-CATV":"telecom"},
    "013-0": {"V-UTL-ELECTRIC-LINES":"electric", "V-UTL-TELEPHONE-LINES":"telecom", "V-UTL-CATV-LINES":"telecom"},
    "038-0": {"UTL-ELECTRIC-LINES":"electric", "UTL-TELEPHONE-LINES":"telecom", "UTL-CATV-LINES":"telecom"},
    "088-0": {"V-COMM-TELE":"telecom", "V-COMM-CATV":"telecom"},
}


def classify(stem, layer, style):
    if stem=="001-0" and layer in BROADWAY:
        typ, kind, label = BROADWAY[layer]
        if style==typ:
            return kind, label, "provider layer"
    for kind, pattern in LAYERS.items():
        if re.fullmatch(pattern, layer):
            return kind, LABELS[kind], "system layer"
    kind = SEPARATE.get(stem, {}).get(layer)
    if kind:
        return kind, LABELS[kind], "separate overhead layer"


def coordinates(path):
    return [(E+x/10,N+y/10) for x,y in zip(path[::2],path[1::2])]


def line(r):
    if r["type"]=="LINE":
        pts = [r["startPoint"],r["endPoint"]]
    elif r["type"] in ("LWPOLYLINE","POLYLINE2D"):
        closed = 512 if r["type"]=="LWPOLYLINE" else 1
        pts = r.get("vertices", [])
        if r.get("flag",0) & closed:
            return None
    else:
        return None
    if len(pts)<2:
        return None
    xy=[(pts[0]["x"],pts[0]["y"])]
    for p,q in zip(pts,pts[1:]):
        u,v=q["x"],q["y"]
        x,y=xy[-1]
        b=p.get("bulge",0)
        if b and (x,y)!=(u,v):
            # DWG bulge = tan(signed central angle / 4). Approximate at
            # <= 0.05 ft sagitta before the viewer's decifeet quantization.
            sweep=4*math.atan(b)
            h=(1-b*b)/(4*b)
            cx,cy=(x+u)/2-(v-y)*h,(y+v)/2+(u-x)*h
            radius=math.hypot(x-cx,y-cy)
            start=math.atan2(y-cy,x-cx)
            count=math.ceil(abs(sweep)*math.sqrt(radius/.4))
            if count>4096:
                return None
            for j in range(1,count):
                a=start+sweep*j/count
                xy.append((cx+radius*math.cos(a),cy+radius*math.sin(a)))
        xy.append((u,v))
    g=geo.LineString(xy)
    if g.is_simple and not g.is_closed and g.length>0:
        return g


def controls(core):
    trees={}
    for kind in ("manhole","inlet","hydrant"):
        trees[kind]=geo.STRtree([geo.Point(coordinates(r[8][0])[0]) for r in core["rows"] if r[0]==kind])
    for kind in ("water","sewer","storm"):
        trees[kind]=geo.STRtree([geo.LineString(coordinates(p)) for r in core["rows"]
                                 if r[0]==kind for p in r[8] if len(p)>=4])
    return trees


WET_ALIASES = {
    "water": {"V-DOMW","UTL-WLN","EWATER","EX-WATER PIPE","X-UT-WATER-L"},
    "sewer": {"V-SSWR","UTL-SLN","ESEWER","EX-SEWER PIPE","X-UT-SEWER-L"},
    "storm": {"V-STRM","UTL-DLN","EDRAIN","EX-DRAIN PIPE","X-UT-DRAIN-L"},
}


def register(drawing, trees, extended=False):
    """Check alignment against independent point symbols or wet network lines."""
    points, wet = {}, {}
    for r in drawing["arr"]:
        if not r.get("isVisible"):
            continue
        if r["type"]=="INSERT":
            name = r.get("name","").upper()
            kind = ("manhole" if re.search("DMH|SMH|WMH|MH[DSW]",name)
                    else "inlet" if re.match("^CB|BASIN",name)
                    else "hydrant" if re.match("^HYD|^FH",name) else "")
            if not kind:
                continue
            p = r["insertionPoint"]
            pt, hits = geo.Point(p["x"],p["y"]), points
        else:
            layer = r["layer"]
            alternate=next((k for k,names in WET_ALIASES.items() if layer in names),None) if extended else None
            if not alternate and not re.fullmatch(r"VF_UTIL_WATR_UNDR|XUT[AB]_ALL[$]0[$]3106eut[$]0[$]E-(WATER|SEWER|DRAIN)(?:-PREFERRED)?|EX-UT-(WATERSYS|DRAIN|SEWER)-UGND|(?:V-)?UTL-(WATER|SEWER|DRAIN)-LINES|V-DOMW-PIPE|V-SSWR-PIPE-CNTR|UTIL-(WATER|SEWER|DRAIN)-LINE",layer):
                continue
            kind = "storm" if "DRAIN" in layer else "sewer" if "SEWER" in layer or "SSWR" in layer else "water"
            kind=alternate or kind
            g = line(r)
            if g is None or g.length<20:
                continue
            pt, hits = g.interpolate(.5, normalized=True), wet
        tree = trees[kind]
        idx = tree.nearest(pt)
        gap = tree.geometries[idx].distance(pt)
        if gap<=4:
            hits[kind,int(idx)] = min(gap,hits.get((kind,int(idx)),math.inf))
    hits,desc=(points,"point symbols") if len(points)>=6 else (wet,"wet lines")
    return len(hits),round(statistics.median(hits.values()),2) if hits else None,desc


class Roads:
    def __init__(self):
        paths=read(ROOT/"walk/streets.json.gz")["paths"]
        roads=[(name,geo.LineString(coordinates(path))) for name,path,*_ in paths if name and len(path)>=4]
        self.names, lines = zip(*roads)
        self.tree = geo.STRtree(lines)

    def closest(self, p):
        i=self.tree.nearest(p)
        return self.names[i],self.tree.geometries[i]

    def corridor(self,g):
        # Screen out short stubs, crossings to buildings, and lines outside
        # the public street corridor. Do not project accepted paths onto roads.
        if g.length<35 or g.length>6000:
            return
        mids=geo.line_interpolate_point(g, [0,.20,.40,.60,.80,1], normalized=True)
        roads=self.tree.geometries.take(self.tree.nearest(mids))
        if max(geo.distance(mids,roads))>40 or statistics.median(geo.distance(mids,roads))>28:
            return
        u,v=g.coords[0],g.coords[-1]
        span=math.dist(u,v)
        if span<.70*g.length:
            return
        name,rd=self.closest(g.interpolate(.5,normalized=True))
        t=rd.project(g.interpolate(.5,normalized=True))
        a=rd.interpolate(max(t-15,0))
        b=rd.interpolate(min(t+15,rd.length))
        dot=(b.x-a.x)*(v[0]-u[0])+(b.y-a.y)*(v[1]-u[1])
        if not a.distance(b) or abs(dot)<.83*a.distance(b)*span:
            return
        return name


# Never propagate one annotation to a layer or an adjoining handle.
ANNOTATIONS = {
    ("200-1","104226"): ("verizon","Verizon duct bank","VERIZON DUCT BANK",["FF85A"]),
    ("058-0","8A62E"): ("comcast","Comcast cable","CABLE - COMCAST",["8A62F","8A630","8A631"]),
}


def drawing_runs(folder, trees, selection=DRAWINGS, classifier=classify):
    for stem, label in selection.items():
        archive = read(folder/(stem[:3]+".json"))
        member = next(f for f in archive["files"] if f["stem"]==stem)
        data = read(folder/(stem+".gz"))
        n,gap,method = register(data,trees,selection is not DRAWINGS)
        if n<6 or gap>2:
            print("Insufficient registration checks",stem,n,gap)
            continue
        filename = member["dwg"].split("/")[-1]
        m = re.search(r"(?<!\d)(?:199\d|20[012]\d)(?!\d{5})", filename+" "+archive["name"])
        date = m.group(0)+" (filename)" if m else "Undated"
        source = dict(label=label, date=date, url=archive["source"], checked=STAMP,
                      note=f"{filename} · {n} nearby {method} matched within 4 ft. Median separation {gap:g} ft.",
                      dwg=member["dwg"],sha256=member["sha"],zipSha256=archive["zipsha"],
                      records=archive["ids"],matched=n,medianFt=gap,check=method)
        layers={name:style for name,style,frozen,off in data["layers"] if not frozen and not off}
        for r in data["arr"]:
            layer = r["layer"]
            if layer not in layers or not r.get("isVisible"):
                continue
            style=layers[layer]
            if (r.get("lineType") or style)!=style:
                continue
            result=classifier(stem,layer,style)
            if stem=="200-1":
                if r["handle"]!="104226" or layer!="prop_rev":
                    continue
                result="verizon","Verizon duct bank","plan note"
            if not result:
                continue
            g=line(r)
            if g is None:
                continue
            kind,name,basis=result
            handle=r["handle"]
            extra=dict(layer=layer,style=style,handle=handle,basis=basis,status="historical")
            if (stem,handle) in ANNOTATIONS:
                kind,name,text,ids=ANNOTATIONS[stem,handle]
                labels=[a for a in data["arr"] if a["handle"] in ids and text in a.get("text","").upper()]
                if len(labels)!=len(ids):
                    raise ValueError("Source labels changed for "+stem)
                extra.update(annotations=ids, basis="inline drawing text")
                if stem=="200-1":
                    # Check the coordinate and length in the proposal. Show
                    # only its street portion, excluding the 31 ft sidewalk stub.
                    note=labels[0]["text"]
                    if ("PROP. 126 LF" not in note or "2960473.57" not in note or "771985.74" not in note
                            or abs(g.length-126)>.5 or math.dist(g.coords[0],(771985.74,2960473.57))>.01):
                        raise ValueError("Duct-bank proposal changed")
                    g=substring(g,31,g.length)
                    extra.update(status="proposed",basis="dimensioned plan note")
            yield "dwg"+stem,source,kind,name,g,extra


def manual(grid,sources):
    for slug,region in [("inman","Inman Square"),("concord","Concord Avenue")]:
        for i,r in enumerate(read(HERE/(slug+".json")),1):
            sheet = r["sheet"]
            src = slug+"-"+sheet
            sources[src] = dict(label=region+" · "+sheet,date=r["date"],
                                url=r["source"]+"#page="+str(r["page"]), checked=STAMP,
                                note="PDF page "+str(r["page"])+". Manual trace. See "+slug+".md for registration.")
            g=geo.LineString([(x+E,y+N) for x,y in r["points"]])
            status="proposed" if r["status"]=="proposed" else "historical"
            info=("Proposed. " if status=="proposed" else "Historical plan. ")+r["note"]
            grid.add(src,slug+"-"+str(i),g,r["kind"],r["label"],info,
                     extra=dict(layer=sheet,status=status,basis="manual trace"))


def add_drawings(grid,sources,folder,trees,roads):
    runs=[]
    for src,source,kind,name,g,extra in drawing_runs(folder,trees):
        if grid.city.intersects(g):
            street="North Point" if extra["status"]=="proposed" else roads.corridor(g)
            if street:
                runs.append((src,source,kind,name,g,extra,street))
    # Prefer attributed sources and explicit underground symbols, then longer
    # entities. Keep contacts and parallel runs distinct. Never join endpoints.
    runs.sort(key=lambda a:(a[2] not in ("comcast","verizon"),a[5]["basis"]=="separate overhead layer",-a[4].length))
    prior=defaultdict(list)
    for r in grid.packs["core"]["rows"]:
        if r[9]["status"]!="proposed":
            prior[r[0]].extend(geo.LineString(coordinates(path)) for path in r[8])
    coverage={}
    for k in KINDS:
        lines=[g for kind,paths in prior.items() if kind==k for g in paths]
        coverage[k]=geo.union_all([g.buffer(3) for g in lines])
    tree=geo.STRtree([run[4] for run in runs])
    kept=set()
    seen=set()
    for i,(src,source,kind,name,g,extra,street) in enumerate(runs):
        signature=(kind,geo.normalize(geo.set_precision(g,.1)).wkb)
        if signature in seen or g.intersection(coverage[kind]).length>.6*g.length:
            continue
        overlap=False
        for j in tree.query(g,predicate="dwithin",distance=1):
            if j not in kept:
                continue
            other,_,k,_,prev,_,_=runs[j]
            if src==other or (k!=kind and not (kind=="telecom" and k in ("comcast","verizon"))):
                continue
            if g.intersection(prev.buffer(1)).length>.85*g.length:
                overlap=True
                break
        if overlap:
            continue
        ident=src+"-"+extra["handle"]
        info="Historical drawing. Position and service status may have changed."
        if extra["status"]=="proposed":
            info="Proposed. Verizon duct bank. Street portion only. Installation unverified."
        if extra["basis"]=="separate overhead layer":
            info+=" Underground interpretation based on separate overhead linework."
        if kind=="telecom":
            info+=" Provider unconfirmed."
        if "annotations" in extra:
            info+=" Label handles "+", ".join(extra["annotations"])+"."
        sources[src]=source
        grid.add(src,ident,g,kind,street+" · "+name,info,extra=extra)
        seen.add(signature)
        kept.add(i)


def viewpoint(grid,k,rows,roads):
    best=None
    for r in rows:
        for p in r[8]:
            g=geo.LineString(coordinates(p)).intersection(grid.geom[k])
            for part in geo.get_parts(g):
                if part.length<1:
                    continue
                for f in (.5,.25,.75):
                    mid=part.interpolate(f,normalized=True)
                    name,road=roads.closest(mid)
                    pt=nearest_points(road,mid)[0]
                    a=[round(pt.x-E),round(pt.y-N)]
                    gap=mid.distance(pt)
                    if gap>45 or key(cell(a[0]+E,a[1]+N))!=k or pt.distance(grid.geom[k].boundary)<2:
                        continue
                    score=(r[0] in ("verizon","comcast"),part.length-3*gap,-abs(f-.5))
                    if best is None or score>best[0]:
                        best=score,a,name
    if best:
        return (*best[1:],None)
    # A few short traces just clip an adjacent cell, with its road on the
    # other side of the border. Offer an off-street point in the same cell.
    for row in rows:
        for path in row[8]:
            g=geo.LineString(coordinates(path)).intersection(grid.geom[k])
            if g.length>0:
                for fraction in (.5,.25,.75):
                    pt=g.interpolate(fraction,normalized=True)
                    point=[round(pt.x-E),round(pt.y-N)]
                    if key(cell(E+point[0],N+point[1]))==k:
                        return None,None,point
    return None,None,None


def csv_file(path,fields,rows):
    with path.open("w",encoding="utf8",newline="") as f:
        w=csv.writer(f,lineterminator="\n")
        w.writerow(fields)
        w.writerows(rows)


def audit(grid,pack,folder,roads):
    records=read(ROOT/"grid/records.json.gz")
    lookup=defaultdict(set)
    for k,indices in records["cells"].items():
        for idx in indices:
            r=records["rows"][idx]
            if r[0]=="drawing":
                lookup[r[2]].add(k)
    checked=Counter()
    attempted=Counter()
    cad=[]
    by_source=Counter(r[1] if r[1].startswith("dwg") else "dwg"+r[9].get("stem","") for r in pack["rows"])
    for path in sorted(folder.glob("*.json")):
        meta=read(path)
        keys={k for oid in meta["ids"] for k in lookup[oid]}
        ok=sum(f["ok"] for f in meta["files"])
        attempted.update(keys)
        if ok:
            checked.update(keys)
        if meta.get("listed"):
            status="directory only"
        elif "problem" in meta:
            status="download or read failed"
        elif not meta["files"]:
            status="no usable DWG"
        else:
            status="parsed"
        for member in meta["files"] or [{}]:
            stem=member.get("stem",path.stem)
            cad.append([stem,meta["name"],meta["source"]," ".join(map(str,meta["ids"])),
                        meta.get("zipsha",""),meta.get("count",""),member.get("dwg",""),member.get("sha",""),
                        status if meta.get("listed") or member.get("ok",True) else "parse failed",bool(member.get("warning")),
                        by_source["dwg"+stem]])
    csv_file(grid.out/"route-cad.csv",["id","archive","url","GeoIndexIDs","archiveSHA256","eligibleDWGs",
                                     "member","memberSHA256","screen","parserMessage","traces"],cad)
    coverage=pack["coverage"]={}
    audit_rows=[]
    for k in grid.keys:
        refs=[records["rows"][i] for i in records["cells"].get(k,[]) if records["rows"][i][0]=="drawing"]
        ref_count=sum(any(r[9].get(tag) for tag in CODES) for r in refs)
        allrows=[pack["rows"][i] for i in pack["cells"].get(k,[])]
        rows=[r for r in allrows if not r[9].get("archive")]
        ducts=[r for r in rows if r[9].get("conduit")]
        archive=[r for r in allrows if r[9].get("archive")]
        counts=Counter(r[0] for r in rows)
        anchor,street,field=viewpoint(grid,k,rows,roads)
        keys=sorted({r[1] for r in rows})
        proposed=sum(r[9]["status"]=="proposed" for r in rows)
        coverage[k]=dict(counts=counts,anchor=anchor,field=field,street=street,refs=ref_count,checked=checked[k],
                         attempted=attempted[k],proposed=proposed)
        definite=[r for r in rows if not r[9].get("inferred")]
        for name,subset in [("direct",definite),("ducts",ducts),("archive",archive)]:
            if name=="direct" and len(rows)==len(subset):
                continue
            a,st,pt=viewpoint(grid,k,subset,roads)
            coverage[k][name]=dict(counts=Counter(r[0] for r in subset),anchor=a,street=st,field=pt)
        audit_rows.append([k,street or ("Off street" if field else ""),ref_count,*[sum(bool(r[9].get(tag)) for r in refs) for tag in CODES],
                           attempted[k],checked[k],*[counts[v] for v in KINDS],proposed,len(rows)-len(definite),len(ducts),len(archive),
                           " | ".join(dict.fromkeys(pack["sources"][s]["url"] for s in keys+sorted({r[1] for r in archive})))])
    csv_file(grid.out/"route-coverage.csv",["cell","entryStreet","indexRows",*["refs"+c for c in CODES],
         "archivesAttempted","archivesParsed",*KINDS,"ofWhichProposed","ofWhichBurialInferred","ofWhichConduits","additionalArchive","sources"],audit_rows)


def build(folder,boundary,out):
    grid=Grid(boundary,out)
    roads=Roads()
    core=read(ROOT/"grid/core.json.gz")
    trees=controls(core)
    pack=grid.packs["core"]
    sources=pack["sources"]={}
    manual(grid,sources)
    add_drawings(grid,sources,folder,trees,roads)
    from layers.plan_routes.survey import supplements, gap_audit, trace_ledger
    from layers.plan_routes.wires import build_wires
    surface=read(ROOT/"grid/surface.json.gz")
    supplements(grid,pack,folder,roads,trees,surface)
    audit(grid,pack,folder,roads)
    write(out/"routes.json.gz",pack)
    print(len(pack["rows"]),"traces in",len(pack["cells"]),"cells from",len(sources),"sheets / DWGs")
    print(dict(grid.totals))
    wires=build_wires(grid,folder,roads,core,surface)
    gap_audit(grid,pack,wires)
    trace_ledger(grid,pack,wires)
    print("Overhead",dict(Counter(r[0] for r in wires["rows"])))


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder",type=Path,help="extracted DWG directory")
    parser.add_argument("boundary",type=Path,help="same cache root as layers.street_grid")
    parser.add_argument("--out",type=Path,default=ROOT/"grid")
    options=parser.parse_args()
    build(options.folder,options.boundary,options.out)
