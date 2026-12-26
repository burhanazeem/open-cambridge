"""Build the Cambridge grid from local snapshots. Run as python3 -m layers.street_grid.

The grid follows layers.scene. Per-cell membership uses geometry, never just bounds.
Frame: Massachusetts Mainland US survey feet, east/north from the Walk origin.
"""
from collections import Counter, defaultdict
import argparse
import csv
import gzip
import hashlib
import json
from math import floor
from pathlib import Path

import shapefile
import shapely as geo
from shapely.geometry import shape
from shapely.affinity import translate
from shapely.ops import transform

ROOT = Path(__file__).resolve().parents[1]
WIDTH = 256 * 3937 / 1200
E, N = 761000, 2963000
BASE = "https://gisserver.cambridgema.gov/arcgis/rest/services/"
GUIDE = ROOT / "examples/river-pleasant/sources.json"
STAMP = "2026-12-25"
TYPES = {
    "BASEMAP_Bridges":("bridge","TYPE"), "BASEMAP_Curbs":("curb","TYPE"),
    "BASEMAP_Driveways":("drive","TYPE"), "BASEMAP_Fences":("fence","TYPE"),
    "BASEMAP_ParkingLots":("lot","TYPE"), "BASEMAP_Plazas":("plaza","TYPE"),
    "BASEMAP_PublicFootpaths":("path","TYPE"), "BASEMAP_Roads":("road","TYPE"),
    "BASEMAP_Sidewalks":("walk","TYPE"), "BASEMAP_Stairs":("stairs","STAIR_TYPE"),
    "BASEMAP_Walls":("wall","TYPE"), "DPW_LitterBarrels":("bin","TYPE"),
    "DPW_PedestrianRamps":("ramp","MATERIAL_T"), "ENVIRONMENTAL_StreetTrees":("tree","SpeciesSho"),
    "HYDRO_WaterBodies":("river","NAME"), "INFRA_Billboards":("billboard",""),
    "INFRA_Drainage":("channel","TYPE"), "INFRA_Hydrants":("hydrant","HYDRANT_ID"),
    "INFRA_OverheadSigns":("overheadSign",""), "INFRA_ParkBenches":("bench",""),
    "INFRA_ParkLights":("extraLight","FixtureTyp"), "INFRA_StreetLights":("lamp","FixtureTyp"),
    "INFRA_StreetLightsNotCityOwned":("extraLight",""), "INFRA_UtilityFacilities":("facility","TYPE"),
    "INFRA_UtilityPoles":("pole","TYPE"), "LANDMARK_MemorialPoles":("marker","Type"),
    "RECREATION_BikeFacilities":("bike","FacilityTy"), "TRAFFIC_MeteredParkingSpaces":("meter","SPACE_ID"),
    "TRAFFIC_PavementMarkings":("paint","TYPE"), "TRAFFIC_PublicHandicapParkingSpaces":("access","Type"),
    "TRAFFIC_Signals":("signal","Location"), "TRANS_BusShelters":("shelter","STOP_NAME"),
    "TRANS_Centerlines":("street","Street"), "TRANS_Intersections":("junction","Intersecti"),
    "TRANS_SidewalkCenterlines":("pedestrian","TYPE"), "TRANS_SubwayHeadhouses":("station",""),
}
# Include the complete inventory in the audit, but never use the terrain to
# invent inverts. The DPW service supplies the same catch basins with status.
COUNT_ONLY = {"INFRA_Catchbasin","ELEVATION_DTM_Breaklines","ELEVATION_DTM_Points","ELEVATION_SpotElevations"}
MAP_ONLY = {"bridge","curb","drive","fence","lot","plaza","path","road","walk","stairs","wall","river",
            "billboard","lamp","marker","bike","paint","access","junction","pedestrian","station","tree",
            "meter","pending","unknownPole","plannedBike","channel","facility","wireTree"}
LINE_TYPES = {"water","storm","combined","sewer","trench","culvert"}
ACCESS_TYPES = {"manhole","outfall","inlet","valve","fitting","pump","vault"}
POLYGON_TYPES = {"vault","green"}
CABLE_KEYS = ("Electric","Comcast","Verizon","Data","LAN","HistoricGas","Water")


def read(path):
    with (gzip.open(path,"rt") if str(path).endswith(".gz") else path.open()) as f:
        return json.load(f)


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()


def write(path, obj):
    b = json.dumps(obj, ensure_ascii=False, separators=(",",":"),allow_nan=False).encode()
    if path.suffix == ".gz":
        b = gzip.compress(b,compresslevel=6,mtime=0)
    path.write_bytes(b)


def parts(g):
    if g.is_empty:
        return
    if g.geom_type == "Polygon":
        yield list(g.exterior.coords)
        for hole in g.interiors:
            yield list(hole.coords)
    elif hasattr(g, "geoms"):
        for part in g.geoms:
            yield from parts(part)
    else:
        yield list(g.coords)


def pack(g):
    paths=[]
    for pts in parts(g):
        a=[]
        for x,y,*_ in pts:
            p=[round((x-E)*10),round((y-N)*10)]
            if p!=a[-2:]:
                a.extend(p)
        if a:
            paths.append(a)
    return paths


def cell(x,y):
    return floor((x-E)/WIDTH+.5),floor((N-y)/WIDTH+.5)


def frame(i,j):
    x,y=E+i*WIDTH,N-j*WIDTH
    return geo.box(x-WIDTH/2,y-WIDTH/2,x+WIDTH/2,y+WIDTH/2)


def key(ij):
    return f"{ij[0]},{ij[1]}"


def clean(s):
    return str(s or "").strip()


class Grid:
    def __init__(self,directory,out):
        self.folder=directory
        self.out=out
        out.mkdir(parents=True,exist_ok=True)
        boundary=directory/"city.nosync/BOUNDARY_CityBoundary.zip"
        with shapefile.Reader(str(boundary)) as reader:
            self.city=geo.make_valid(geo.force_2d(shape(reader.shape(0).__geo_interface__)))
        geo.prepare(self.city)
        west,south,east,north=self.city.bounds
        x0,y0=cell(west,north)
        x1,y1=cell(east,south)
        self.cells={}
        self.geom={}
        self.street=defaultdict(dict)
        self.refs=defaultdict(Counter)
        self.counts=defaultdict(Counter)
        self.anchor=defaultdict(dict)
        self.totals=Counter()
        self.sources={"boundary":{"label":"City boundary","date":"2020-06-10","count":1,
            "url":"https://www.cambridgema.gov/gis/gisdatadictionary/boundary/boundary_cityboundary",
            "sha256":digest(boundary),"note":"PDDL 1.0 · includes water and all partial edge cells"}}
        for j in range(y0,y1+1):
            for i in range(x0,x1+1):
                k=key((i,j))
                piece=self.city.intersection(frame(i,j))
                if piece.area>0:
                    self.geom[k]=piece
                    self.cells[k]=dict(i=i,j=j,area=round(piece.area*(1200/3937)**2,1),
                                       counts=Counter(),records=Counter())
        self.keys=list(self.cells)
        self.tree=geo.STRtree(list(self.geom.values()))
        self.packs={name:dict(rows=[],cells=defaultdict(list)) for name in ("core","surface","records")}
        self.by_source=Counter()
        self.skipped=Counter()

    def ids(self,g):
        if g.geom_type=="Point":
            k=key(cell(g.x,g.y))
            if k in self.geom and self.city.covers(g):
                yield k
            return
        for idx in sorted(self.tree.query(g,predicate="intersects")):
            yield self.keys[idx]

    def add(self,src,ident,g,kind="",label="",info="",diam=None,depth=None,extra=None,group="core",simplify=0):
        if g is None or g.is_empty:
            return
        cells=list(self.ids(g))
        if not cells:
            return
        self.by_source[src]+=1
        for k in cells:
            self.counts[k][src]+=1
        if not kind:
            return
        if not self.city.covers(g):
            # Never reverse or recompute endpoint samples at a clipped edge.
            if not g.is_valid:
                g=geo.make_valid(g)
            g=g.intersection(self.city)
            if depth and any(depth):
                depth=[None,None]
                info+=" Edge clipped. Depths schematic here."
        paths=pack(g.simplify(simplify) if simplify else g)
        if not paths:
            return
        bucket=self.packs[group]
        idx=len(bucket["rows"])
        bucket["rows"].append([kind,src,ident,clean(label),clean(info),diam,*(depth or (None,None)),paths,extra])
        self.totals[kind]+=1
        for k in cells:
            bucket["cells"][k].append(idx)
            c=self.cells[k]
            c["counts"][kind]+=1
            if kind=="drawing":
                for tag in CABLE_KEYS:
                    if extra.get(tag):
                        c["records"][tag]+=1
                if any(a.startswith("Sewer") for a in extra):
                    c["records"]["Sewer"]+=1
            if kind=="street" and label:
                piece=g.intersection(self.geom[k])
                length=piece.length
                if length<.1:
                    continue
                self.street[k][label]=self.street[k].get(label,0)+length
                if label not in self.anchor[k] or self.anchor[k][label][0]<length:
                    lines=[q for q in geo.get_parts(piece) if q.geom_type=="LineString"]
                    if lines:
                        s=max(lines,key=lambda l:l.length).interpolate(.5,normalized=True)
                        self.anchor[k][label]=(length,[round(s.x-E,1),round(s.y-N,1)])

    def gis(self):
        for meta in sorted(read(GUIDE)["layers"],key=lambda r:r["layer"]):
            src=meta["layer"]
            f=self.folder/"data"/(src+".zip")
            if digest(f)!=meta["zip_sha256"]:
                raise ValueError(f"{src} changed, review source date and hash")
            self.sources[src]=dict(label=meta["label"],date=meta["city_last_modified"],
                                   url=meta["metadata_url"],count=meta["records"],sha256=meta["zip_sha256"],
                                   note=meta["note"],zip=meta["shapefile_zip_url"])
            print(src,flush=True)
            with shapefile.Reader(str(f)) as reader:
                for i in range(len(reader)):
                    try:
                        s=reader.shape(i)
                    except shapefile.ShapefileException as exc:
                        if "non-empty" in str(exc):
                            continue
                        raise
                    if not s or not s.points:
                        continue
                    if s.shapeType in (1,11,21):
                        g=geo.Point(*s.points[0][:2])
                    elif s.shapeType in (3,13,23):
                        ends=[*s.parts,len(s.points)]
                        paths=[s.points[a:b] for a,b in zip(ends,ends[1:]) if b-a>=2]
                        if not paths:
                            continue
                        g=geo.LineString(paths[0]) if len(paths)==1 else geo.MultiLineString(paths)
                    else:
                        g=geo.force_2d(shape(s.__geo_interface__))
                        if not g.is_valid:
                            g=geo.make_valid(g)
                    if src in COUNT_ONLY:
                        self.add(src,i+1,g)
                        continue
                    kind,field=TYPES[src]
                    r=reader.record(i).as_dict()
                    label=clean(r.get(field))
                    info=""
                    if kind=="tree":
                        if r["SiteType"]!="Tree":
                            self.add(src,i+1,g)
                            continue
                        if r["OverheadWi"]==1:
                            kind="wireTree"
                            info="Tree inventory notes overhead wires here. No conductor alignment."
                    if kind=="hydrant" and r["LIFECYCLES"]!="ACT":
                        kind="pending"
                        info="Hydrant status · "+clean(r["LIFECYCLES"])
                    if kind=="pole" and label!="UTILITY-POLE":
                        kind="unknownPole"
                    if kind=="meter" and r["Status"]!="In Service":
                        kind="pending"
                        info=clean(r["Status"])
                    if kind=="bike" and not r["ExistingFa"]:
                        kind="plannedBike"
                        info="No existing facility code. Planned code "+str(r["PlannedFac"])
                    if kind=="junction":
                        label=" × ".join(filter(None,[r["Street1"],r["Street2"]]))
                    if kind=="ramp":
                        info="Material code "+(label or "unreported")+". Position only. Orientation and tactile panel are illustrative."
                        label=clean(r["LOCATION"])
                    if kind=="signal":
                        info="Signal location point. Heads, orientation and timing unconfirmed."
                    if kind=="channel" and label=="CULVERT":
                        kind="culvert"
                        info="Culvert alignment. Cross section and burial depth unknown."
                    group="surface" if kind in MAP_ONLY else "core"
                    self.add(src,i+1,g,kind,label,info,group=group,simplify=.28 if group=="surface" else 0)

    def wet(self):
        from layers.grid_water import build
        sources, features = build(self.folder/"city-wet")
        self.sources.update(sources)
        for r in features:
            paths=r["paths"]
            if not paths:
                continue
            if len(paths[0])==1:
                g=geo.Point(*paths[0][0][:2])
            elif r["kind"] in POLYGON_TYPES:
                g=geo.build_area(geo.MultiLineString(paths))
            else:
                g=geo.MultiLineString([p for p in paths if len(p)>1])
            self.add(r["source"],r["id"],g,r["kind"],r["label"],r["info"],r.get("diameter"),r.get("depth"))


    def records(self):
        from pyproj import Transformer
        project=Transformer.from_crs(4326,2249,always_xy=True).transform
        folder=self.folder/"city-projects"
        catalog=ROOT/"layers/grid-references"
        self.plans=read(catalog/"index.json")
        self.leads=read(catalog/"leads.json")
        self.traffic=read(catalog/"traffic-extents.json")
        lookup=read(catalog/"extent-links.json")
        for r in self.packs["core"]["rows"]:
            if r[0]=="street" and str(r[2]) in lookup:
                r[9]=lookup[str(r[2])]
        path=self.folder/"city.nosync/geoindex.json.gz"
        records=read(path)
        self.sources["index"]=dict(label="DPW GeoIndex · drawing references",date=STAMP,count=len(records),
            url=BASE+"AxisGIS/DPW/MapServer/31",
            sha256=hashlib.sha256(json.dumps(records,sort_keys=True,separators=(",",":")).encode()).hexdigest(),
            note="Hash of sorted, compact JSON. Street locator only. Record dates and installation status vary. File leads use the City’s document directory and may be unavailable.")
        for r in records:
            a=r["attributes"]
            refs={}
            for k,v in a.items():
                if not clean(v) or k in ("Street","OBJECTID") or k.endswith("Ext"):
                    continue
                ext=clean(a.get(k.replace("Volume","Vol")+"Ext"))
                refs[k]=clean(v)+("."+ext if ext else "")
            lines=geo.MultiLineString(r["geometry"]["paths"])
            self.add("index",a["OBJECTID"],lines,"drawing",a["Street"],
                     "Drawing reference by street segment. No utility alignment.",extra=refs,group="records")
        path=catalog/"segments.geojson"
        projects=read(path)["features"]
        self.sources["work"]=dict(label="DPW Five Year Plan · street projects",date=STAMP,count=len(projects),
            url=BASE+"DPWAGOLLayers/MapServer/0",sha256=digest(path),
            note="Filtered street project records. May overlap or include multiple plans for one segment. Project years do not verify construction.")
        for r in projects:
            a=r["properties"]
            if not r["geometry"]:
                continue
            label=" · ".join(clean(a[k]) for k in ("street","fromStreet","toStreet") if a[k])
            notes=[clean(a["contract"]),clean(a["plan"])]
            for field,title in [("yearCompleted","Completed"),("yearProposed","Proposed")]:
                if a[field]:
                    notes.append(title+" "+str(a[field]))
            self.add("work",r["id"],transform(project,shape(r["geometry"])),"project",label,
                     " · ".join(filter(None,notes)),extra=a["projectId"],group="records")
        path=folder/"20_mph_Safety_Zones_WFL1-3.geojson"
        signs=read(path)["features"]
        meta=read(catalog/"safety.json")
        self.sources["safety"]=dict(label="Traffic · 20 mph safety zone signs",date=meta["lastEdit"],count=len(signs),
            url=meta["service"],sha256=digest(path),note=meta["notes"])
        for r in signs:
            a=r["properties"]
            installed=a["Status"]=="Installed"
            label="20 mph · "+" at ".join(clean(a[k]) for k in ("Street","Cross_St") if a[k])
            self.add("safety",a["OBJECTID"],transform(project,shape(r["geometry"])),
                     "sign" if installed else "pending",label,clean(a["Status"])+". Approximate sign location.",
                     group="core" if installed else "surface")

    def field_point(self,k,rows):
        """Look at a real utility feature even where no street crosses a cell."""
        for kinds in (LINE_TYPES,ACCESS_TYPES):
            best=-1
            target=None
            for r in rows:
                if r[0] not in kinds:
                    continue
                for p in r[8]:
                    pts=[(E+x/10,N+y/10) for x,y in zip(p[0::2],p[1::2])]
                    geometry=geo.Point(*pts[0]) if len(pts)==1 else geo.LineString(pts)
                    piece=geometry.intersection(self.geom[k])
                    for part in geo.get_parts(piece):
                        if part.is_empty or part.length<=best:
                            continue
                        mid=part if part.geom_type=="Point" else part.interpolate(.5,normalized=True)
                        point=[round(mid.x-E),round(mid.y-N)]
                        if key(cell(E+point[0],N+point[1]))==k:
                            best=part.length
                            target=point
            if target:
                return target
        return None

    def save(self):
        coverage=self.out/"coverage.csv"
        kinds=sorted(self.totals)
        refs=[*CABLE_KEYS,"Sewer"]
        streetrows=self.packs["core"]
        with coverage.open("w",newline="") as f, (self.out/"audit.csv").open("w",newline="") as a:
            report=csv.writer(f,lineterminator="\n")
            audit=csv.writer(a,lineterminator="\n")
            report.writerow(["cell","east","south","area_m2","walk","streets",*kinds,*["ref_"+k for k in refs],"traffic_plans","estimated_ends","off_street_3d"])
            audit.writerow(["cell",*sorted(self.sources)])
            for k,c in self.cells.items():
                c["streets"]=sorted(self.street[k],key=lambda s:(-self.street[k][s],s))
                rows=[streetrows["rows"][i] for i in streetrows["cells"][k]]
                # The longest individual segment may be on a different street
                # from the one with the most total length in the cell.
                c["anchor"]=self.anchor[k][c["streets"][0]][1] if c["streets"] else None
                c["field"]=None if c["anchor"] else self.field_point(k,rows)
                c["traffic"]=sorted({v for r in rows if r[0]=="street" for v in r[9] or []})
                c["estimates"]=sum(d is not None for r in rows for d in r[6:8])
                self.counts[k]["boundary"]=1
                audit.writerow([k,*[self.counts[k][src] for src in sorted(self.sources)]])
                report.writerow([k,c["i"],c["j"],c["area"],int(bool(c["anchor"]))," | ".join(c["streets"]),
                                 *[c["counts"][t] for t in kinds],*[c["records"][t] for t in refs],len(c["traffic"]),c["estimates"],int(bool(c["field"]))])
        for name,bucket in self.packs.items():
            write(self.out/(name+".json.gz"),bucket)
        self.by_source["boundary"]=1
        for src,m in self.sources.items():
            m["retained"]=self.by_source[src]
        with (self.out/"sources.csv").open("w",newline="") as f:
            cols=["label","date","url","count","retained","note","zip","sha256"]
            table=csv.writer(f,lineterminator="\n")
            table.writerow(["layer",*cols])
            for src,m in sorted(self.sources.items()):
                table.writerow([src,*[m.get(c,"") for c in cols]])
        write(self.out/"index.json",dict(date=STAMP,width=WIDTH,cells=self.cells,outline=pack(self.city.simplify(.8)),
              totals=self.totals,sources=self.sources,plans=self.plans,traffic=self.traffic,leads=self.leads))
        print("cells",len(self.cells),"street anchors",len(self.anchor),"layers",len(self.sources))
        print("grid records",sum(self.totals.values()),self.totals)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work",required=True,type=Path)
    parser.add_argument("--out",type=Path,default=ROOT/"grid")
    opts=parser.parse_args()
    atlas=Grid(opts.work,opts.out)
    atlas.gis()
    atlas.wet()
    atlas.records()
    atlas.save()
