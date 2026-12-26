"""Second review of the street atlas. Preserve #95 and add independent traces."""
import math
import re
import shapely as geo
from layers.street_grid import E,N,ROOT,STAMP,read
from .build import HERE,DRAWINGS,coordinates,classify,drawing_runs

ADDITIONAL={
    "006-0":"Alewife","011-0":"CAM400 · Whittemore area","016-0":"Massachusetts Avenue · A",
    "020-1":"North Cambridge","022-2":"Harvard Square","024-1":"CMH6",
    "027-0":"Myrtle and Magnolia","034-0":"Mount Auburn area","036-0":"Gore Street",
    "045-1":"Webster Avenue","052-0":"Massachusetts Avenue · B",
    "056-0":"Second Street","064-0":"Amherst Alley · preliminary base",
    "070-0":"Norfolk Street","080-0":"Binney area","089-0":"Danehy area",
    "095-1":"Vassar Street","099-0":"Albany area","113-0":"Massachusetts Avenue",
    "116-0":"Gore Street · 2017","121-1":"South Massachusetts Avenue",
    "134-0":"Elm Street","159-2":"Binney and Grand Junction","179-0":"Mason Street",
    "232-0":"Memorial Drive · preliminary base",
}
# In these surveys the utility convention distinguishes aerial wiring. Keep
# this interpretation switchable, even where an ownership code is available.
INFER={
    "011-0": {"V-ELEC":"electric","V-COMM":"telecom","V-CATV":"telecom"},
    "022-2": {"Utilinv-CELEC":"electric","Utilinv-CETELE":"telecom","Utilinv-CECABL":"telecom"},
    "027-0": {"U-CATV-LINE":"telecom"},
    "099-0": {"UTL-ELN":"electric"},
    "116-0": {"X-UT-ELEC-L":"electric","X-UT-TELE-L":"telecom"},
}
for s in ("016-0","020-1","031-0","045-1","052-0","070-0","134-0","250-0"):
    INFER[s]={p+"UTIL-"+layer+"-LINE":kind for p in ("","REC-")
              for layer,kind in (("TELEPHONE","telecom"),("CABLE","telecom"),("ELECTRIC","electric"))}
for s in ("089-0","121-1"):
    INFER[s]={"UTL-ELECTRIC-LINES":"electric","UTL-TELEPHONE-LINES":"telecom","UTL-CATV-LINES":"telecom"}


def reviewed(stem,layer,style):
    kind=INFER.get(stem,{}).get(layer)
    if kind:
        return kind,kind.capitalize(),"separate overhead layer"
    if stem=="026-0" and re.fullmatch("RD-UT-(ELEC|TELE|GAS|CATV)-UGND",layer):
        layer="EX"+layer[2:]
    if stem=="092-0" and re.fullmatch("EX-UT-(ELEC|TELE|GAS|CATV)-UGND_[MP]",layer):
        layer=layer[:-2]
    if stem=="042-1" and layer=="EX-UT-GAS-UGND-HDR":
        layer="EX-UT-GAS-UGND"
    if (layer in {"UTL-GLN","EGAS","C-NGAS-EXST","X-UT-GAS-L","X19-UT-GAS-L","X48-UT-GAS-L","X51-UT-GAS-L"}
        or (stem=="024-1" and layer=="EX-GAS")):
        return "gas","Gas","system layer"
    return classify(stem,layer,style)


def cad_source(folder,stem):
    arc=read(folder/(stem[:3]+".json"))
    m=next(x for x in arc["files"] if x["stem"]==stem)
    return dict(label=arc["name"][:-4],url=arc["source"],checked=STAMP,sha256=m["sha"],
                dwg=m["dwg"],zipSha256=arc["zipsha"],records=arc["ids"],
                date="Drawing date unconfirmed",note=m["dwg"])


def traced(folder):
    for slug in ("providers","extra","broadway","gas","irving","additional","memorial","historic"):
        path=HERE/(slug+".json")
        for i,r in enumerate(read(path),1):
            proposed=r["status"]=="proposed"
            assert r["status"] in ("historical","existing","proposed")
            stem=r.get("stem")
            sheet=r["sheet"]
            key="providers-"+stem if stem else slug+"-"+sheet
            if stem:
                meta=cad_source(folder,stem)
                assert meta["url"]==r["source"]
                meta.update(date=r["date"],label=sheet,note="See the entity references in the trace notes.")
            else:
                url=r["source"].split("#")[0]
                if r.get("page"):
                    url+="#page="+str(r["page"])
                key+="-"+str(r.get("page",1))
                meta=dict(label=sheet,url=url,date=r["date"],checked=STAMP,
                          note="Manual trace. See the sheet registration notes.")
            g=geo.LineString([(E+x,N+y) for x,y in r["points"]])
            info=("Proposed. " if proposed else "Historical plan. ")+r["note"]
            extra=dict(status="proposed" if proposed else "historical",
                       basis="reviewed drawing",layer=r.get("layer",sheet))
            if stem:
                extra.update(handle=r["handle"],stem=stem)
            if slug=="irving":
                extra["layer"]="EX-UTIL"
            if slug=="gas":
                extra["layer"]=r["note"].split(",")[0]
                if stem=="089-0":
                    extra.update(inferred=True,basis="gas line without burial label")
            if slug=="historic" or (slug=="memorial" and r["page"]==23):
                extra["archive"]=True
            if r["kind"] in ("comcast","verizon"):
                extra["annotations"]=r.get("annotations",[r.get("handle",sheet)])
            yield key,meta,slug+"-"+str(i),g,r["kind"],r["label"],info,extra


class Pavement:
    """Check crossings and bends against road and sidewalk polygons, including holes."""
    def __init__(self,surface):
        self.lines=[]
        for row in surface["rows"]:
            if row[0] not in ("road","walk","bridge"):
                continue
            paths=[coordinates(p) for p in row[8] if len(p)>=8]
            if not paths:
                continue
            g=geo.Polygon(paths[0],paths[1:])
            if not g.is_valid:
                g=geo.make_valid(g)
            geo.prepare(g)
            self.lines.append(g)
        self.tree=geo.STRtree(self.lines)

    def supported(self,g):
        pts=geo.line_interpolate_point(g,[min(i*6,g.length) for i in range(math.ceil(g.length/6)+1)])
        found=self.tree.query(pts,predicate="dwithin",distance=2.5)[0]
        return len(set(found))==len(pts)


# Inline size/text immediately flanked by these entities, checked in 022-2.
ANDERSON={
    "dwg022-2-"+handle:(label,annotation)
    for annotation,label,handles in [
        ("FC5A8",'Electric · 2.5"IP-E',["FC5A6","FC5A9","FC5A7"]),
        ("FC5AC",'Electric · 4-3.5"E',["FC59E","FC5AD"]),
        ("FC6C4","Telephone · T",["FC595","FC6C6"]),
        ("FC6C2","Telephone · T",["FC598"]),
    ] for handle in handles
}


def supplements(grid,pack,folder,roads,trees,surface):
    old=set(pack["cells"])
    original=len(pack["rows"])
    pack["baseline"]=dict(records=original,cells=sorted(old))
    seen={r[2] for r in pack["rows"]}
    old_lines=[]
    for row in pack["rows"]:
        for p in row[8]:
            old_lines.append((geo.LineString(coordinates(p)),row[0],row[1]))
    candidates=list(traced(folder))
    pavement=Pavement(surface)
    selection={**ADDITIONAL,**DRAWINGS}
    for src,source,kind,name,g,extra in drawing_runs(folder,trees,selection,reviewed):
        ident=src+"-"+extra["handle"]
        if ident in seen or g.length<12 or g.length>6000 or not grid.city.covers(g):
            continue
        named=kind in ("comcast","verizon")
        conduit="CONDUIT" in extra["layer"].upper()
        if not named and not conduit and not set(grid.ids(g))-old:
            continue
        if stem_notes:=ANDERSON.get(ident):
            name,annotation=stem_notes
            extra.update(annotations=[annotation],basis="inline drawing text")
        street=roads.corridor(g)
        if not street:
            # The first pass missed turns at intersections and short duct runs.
            # Keep only actual drawn paths that stay inside the street surface.
            if (not named and not stem_notes and g.length<22) or not pavement.supported(g):
                continue
            street=roads.closest(g.interpolate(.5,normalized=True))[0]
            extra["streetCheck"]="pavement"
        info="Historical drawing. Current service and location unverified."
        if extra["basis"]=="separate overhead layer":
            info+=" Burial inferred from separate overhead linework."
        if kind=="telecom":
            info+=" Provider unconfirmed."
        if conduit:
            name+=" conduit"
        candidates.append((src,source,ident,g,kind,street+" · "+name,info,extra))
    candidates.sort(key=lambda v:(v[-1]["basis"]!="reviewed drawing",v[4] not in ("comcast","verizon"),
                                  v[-1]["basis"]=="separate overhead layer",-v[3].length))
    all_lines=old_lines+[(g,k,s) for s,_,_,g,k,*_ in candidates]
    tree=geo.STRtree([g for g,*_ in all_lines])
    kept=set(range(len(old_lines)))
    for j,(src,meta,ident,g,kind,label,info,extra) in enumerate(candidates,len(old_lines)):
        if ident in seen or not grid.city.intersects(g):
            continue
        if extra.get("archive"):
            pack["sources"][src]=meta
            grid.add(src,ident,g,kind,label,info,extra=extra)
            seen.add(ident)
            continue
        overlap=[]
        for i in tree.query(g,predicate="dwithin",distance=1.5):
            other,k,ss=all_lines[i]
            if i not in kept or not (kind==k or (kind=="telecom" and k in ("comcast","verizon"))):
                continue
            if src=="providers-001-0" and kind=="telecom" and k in ("verizon","comcast"):
                # Explicitly different telecom layers can share a corridor.
                continue
            if ss==src and not g.equals(other):
                continue
            overlap.append(other.buffer(1.5))
        if overlap and g.intersection(geo.union_all(overlap)).length>.78*g.length:
            continue
        if src in pack["sources"]:
            assert pack["sources"][src]["url"]==meta["url"], (src,meta["url"])
        pack["sources"][src]=meta
        grid.add(src,ident,g,kind,label,info,extra=extra)
        kept.add(j)
        seen.add(ident)
    for row in pack["rows"]:
        x=row[9]
        if x["basis"]=="separate overhead layer":
            x["inferred"]=True
        if not x.get("archive") and ("CONDUIT" in x["layer"].upper() or re.search(r"\b(?:ducts?|conduits?)\b",row[3]+" "+row[4],re.I)):
            x["conduit"]=True



def gap_audit(grid, pack, wires):
    """One decision per unserved cell in the first published plan-route pack."""
    import csv
    from collections import defaultdict
    from .build import KINDS, csv_file

    index=read(ROOT/"grid/index.json")["cells"]
    leads=defaultdict(list)
    with (ROOT/"grid/drawing-review.csv").open(encoding="utf8") as f:
        for row in csv.DictReader(f):
            for k in row["cells"].split("; "):
                leads[k].append(row)
    prior=set(pack["baseline"]["cells"])
    rows=[]
    for k in grid.keys:
        if k in prior:
            continue
        streets=index[k]["streets"]
        c=pack["coverage"][k]
        a=wires["coverage"][k]["counts"]
        entries=leads[k]
        traces=[pack["rows"][i] for i in pack["cells"].get(k,())]
        main=[r for r in traces if not r[9].get("archive")]
        archive=len(traces)-len(main)
        inferred=sum(r[9].get("inferred",False) for r in main)
        proposed=sum(r[9]["status"]=="proposed" for r in main)
        urls=sorted({pack["sources"][r[1]]["url"] for r in traces})
        if main:
            decision="Plan traces added"
            if proposed==len(main):
                decision="Proposed only"
            elif inferred==len(main):
                decision="Inferred burial only"
        elif archive:
            decision="Archive only"
        elif not streets:
            decision="No named street or accepted trace"
        elif not (c["refs"] or entries or c["attempted"]):
            decision="No matching locator or accepted trace"
        else:
            decision="No verified street alignment in reviewed sources"
        rows.append([k,decision," | ".join(streets),c["refs"],c["attempted"],c["checked"],
                     len(entries),sum(r["zipDirectory"]=="listed" for r in entries),
                     sum(int(r["pdfCount"] or 0) for r in entries),
                     sum(bool(r["visualReview"]) for r in entries),
                     sum(r["reviewStage"]=="catalog only" for r in entries),
                     len(main),*[c["counts"].get(kind,0) for kind in KINDS],
                     inferred,proposed,sum(c["ducts"]["counts"].values()),archive,
                     a.get("pole",0),a.get("surveyPole",0),a.get("wire",0)," | ".join(urls)])
    csv_file(grid.out/"gap-review.csv",["cell","review","streets","utilityIndexRows",
        "cadArchivesAttempted","cadArchivesParsed","otherFileLeads","otherZipDirectoriesRead",
        "pdfsMachineScreened","filesVisuallyChecked","catalogOnly","planTraces",*KINDS,
        "ofWhichBurialInferred","ofWhichProposed","ofWhichConduits","additionalArchive",
        "gisPoles","surveyPoles","wireSpans","planSources"],rows)



def trace_ledger(grid,pack,wires):
    """Join individual records to their source and every intersected cell."""
    from collections import defaultdict
    from .build import csv_file

    report=[]
    for group in (pack,wires):
        membership=defaultdict(list)
        for k in grid.keys:
            for i in group["cells"].get(k,()):
                membership[i].append(k)
        for i,r in enumerate(group["rows"]):
            kind,src,ident,label,info=r[:5]
            x=r[9] or {}
            if kind=="pole":
                continue  # The GIS shapefile already lists these IDs.
            meta=group["sources"][src]
            view="Wires" if group is wires else "Archive" if x.get("archive") else "Plans"
            report.append([ident,kind,view,label,x.get("status"),bool(x.get("inferred")),
                           bool(x.get("conduit")) and view=="Plans","; ".join(membership[i]),
                           info,meta["label"],meta["date"],x.get("layer"),x.get("handle"),
                           " ".join(map(str,x.get("annotations",[]))),meta["url"]])
    csv_file(grid.out/"trace-sources.csv",["record","kind","view","label","status","burialInferred",
        "conduitsView","cells","notes","drawing","date","layer","handle","evidence","url"],report)
