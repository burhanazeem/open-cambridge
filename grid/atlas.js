"use strict";
const $=id=>document.getElementById(id), canvas=$("map"), ctx=canvas.getContext("2d");
const number=n=>n.toLocaleString("en-US");
const sets={
  mains:[
    ["Water & branches","#58bcff","water"],["Storm drainage","#4fe1bd","storm trench culvert"],
    ["Sanitary sewer","#ff9968","sewer"],["Combined sewer","#e598ff","combined"],
    ["Manholes & access","#e3e9ed","manhole"],["Catch basins","#b2dcd8","inlet"],
    ["Valves & fittings","#d1e983","valve fitting"],["Outfalls & pumps","#66ecf7","pump outfall"],
    ["Structure footprints","#fde087","vault"],["Stormwater practices","#76c589","green"],
    ["Retired records","#ac978d","retired"]
  ],
  street:[
    ["Roads & bridges","#688797","road bridge lot"],["Sidewalks & paths","#9bb0aa","walk path plaza pedestrian"],
    ["Curbs & driveways","#b4b9bb","curb drive"],["Pavement markings","#f9ecbf","paint"],
    ["Bike facilities","#66e2c6","bike"],["Ramps","#fbac66","ramp"],["Signals","#f48677","signal"],
    ["20 mph signs","#ffdc68","sign"],["Overhead signs","#f1b991","overheadSign"],
    ["Street & park lights","#ffefac","lamp extraLight"],["Hydrants","#f96955","hydrant"],
    ["Poles","#ceb2ef","pole"],["Trees with wire notes","#ebadf6","wireTree"],["Other trees","#77b99a","tree"],
    ["Benches & barrels","#7cceb9","bench bin"],["Bus & subway access","#faab63","shelter station"],
    ["Metered & accessible spaces","#87b5ed","meter access"],["Walls, stairs & fences","#b4b8bd","wall stairs fence"],
    ["Water & channels","#5fa8cd","river channel"],["Utility facilities","#d499c8","facility"],
    ["Billboards & markers","#efc588","billboard marker"],["Street intersections","#e3e6e0","junction"],
    ["Planned or other status","#c39c84","pending plannedBike unknownPole"]
  ],
  routes:[
    ["Electric","#ffc247","electric"],["Gas","#fb7070","gas"],
    ["Comcast","#45e8e7","comcast"],["Verizon","#d599ff","verizon"],
    ["Telecom","#97da86","telecom"]
  ],
  wires:[
    ["Wire spans","#ffcf69","wire"],["City poles","#ceb2ef","pole"],["Survey poles","#6ae5d2","surveyPole"]
  ],
  refs:[["Street references","#ffbd75","drawing"]],
  plans:[["Project segments","#ffab73","project"]]
};
const colors={},order={},baseOff=new Set(["retired","pending","plannedBike","unknownPole","fence","wall","stairs","junction","pedestrian","tree","marker","billboard"]);
for(const [key,group] of Object.entries(sets))group.forEach(([,color,list],i)=>{
  order[key]??={};
  for(const t of list.split(" ")){colors[t]=color;order[key][t]=i;}
});
const refNames=["All","Electric","Comcast","Verizon","Data","LAN","HistoricGas","Water","Sewer"];
const neighborhoods=[["Alewife",-8265,6316],["Porter",-1906,3793],["Harvard",-1881,-1674],
  ["Central",2374,-4533],["Kendall",6974,-5568],["Inman",3252,-1431],["East Cambridge",8796,-2498],
  ["Cambridgeport",335,-7750],["North Cambridge",-4352,7280],["West Cambridge",-9450,-405]];
let info,cells,keys,core,drawings,surface,loading,roads,side,w,h,fit,zoom=1,cx,cy,focus,tab="mains",ref="All",picks=[],chosen,street,frame;
const packs={
  routes:{file:"routes.json.gz",label:"Traced routes",off:new Set()},
  wires:{file:"overhead.json.gz",label:"Overhead wires",off:new Set()}
};
let mapped=[],routeMode="",directOnly=false;
const subset=()=>routeMode||(directOnly?"direct":"");
function coverageFor(k){
  const c=packs[tab]?.data?.coverage[k];
  if(tab!=="routes"||!c||!subset())return c;
  // A missing direct entry means the burial filter changes nothing.
  const selected=c[subset()]||(subset()==="direct"?c:{counts:{},anchor:null,field:null,street:null});
  return {...c,...selected};
}
function traceVisible(r){
  if(tab!=="routes")return true;
  const extra=r[9];
  if(extra?.archive)return routeMode==="archive";
  if(routeMode)return routeMode==="ducts"&&!!extra?.conduit;
  return !directOnly||!extra?.inferred;
}
const recordCount=k=>Object.values(coverageFor(k)?.counts||{}).reduce((n,v)=>n+v,0);
function updateMapped(){
  mapped=packs[tab]?.data?keys.filter(k=>tab==="wires"?coverageFor(k).counts.wire:recordCount(k)):[];
}
function coverageSummary(){
  const count=number(mapped.length)+" of "+keys.length+" cells";
  if(tab==="wires"){
    const poles=keys.filter(k=>!coverageFor(k).counts.wire&&recordCount(k)).length;
    return count+" have documented spans. "+number(poles)+" have poles only.";
  }
  const what=routeMode==="archive"?"archive traces":routeMode==="ducts"?"conduit traces":"plan traces";
  return count+" have "+what+(subset()==="direct"?" with this filter":"")+". "+number(keys.length-mapped.length)+" have none.";
}
const X=x=>w/2+(x-cx)*zoom,Y=y=>h/2-(y-cy)*zoom;
const world=(x,y)=>[cx+(x-w/2)/zoom,cy-(y-h/2)/zoom];
const coord=(x,y)=>[Math.round(x/side),Math.round(-y/side)].join(",");
const total=(obj,list)=>list.split(" ").reduce((n,key)=>n+(obj[key]||0),0);
const drawingMatch=r=>ref==="All" || (ref==="Sewer"?Object.keys(r[9]).some(k=>k.startsWith(ref)):!!r[9][ref]);
const regular=(p,tag,str,cls)=>{
  const node=document.createElement(tag);if(cls)node.className=cls;
  if(str)node.textContent=str;p.append(node);return node;
};
function button(p,str,fn,cls){
  const b=regular(p,"button",str,cls);b.type="button";b.onclick=fn;return b;
}
// Keyboard movement through search suggestions, matching Walk and the atlas maps.
// ArrowDown from the field focuses the first suggestion. ArrowDown and ArrowUp
// move through the list, and ArrowUp from the first suggestion returns to the
// field. Escape closes the list and puts focus back in the field.
function bindSearchKeys(input,list,{close,open}={}){
  const shown=()=>open?open():true;
  const buttons=()=>[...list.querySelectorAll("button")];
  input.addEventListener("keydown",e=>{
    if(e.isComposing)return;
    if(e.key==="ArrowDown"&&shown()){
      const first=buttons()[0];
      if(first){e.preventDefault();first.focus();}
    }
    if(e.key==="Escape"){close?.();input.focus();}
  });
  list.addEventListener("keydown",e=>{
    const all=buttons();
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){
      e.preventDefault();
      const from=all.indexOf(e.target.closest?.("button")||e.target);
      const to=from+(e.key==="ArrowDown"?1:-1);
      if(to<0)input.focus();
      else all[Math.min(to,all.length-1)]?.focus();
    }else if(e.key==="Escape"){
      e.preventDefault();
      input.focus();
      close?.();
    }
  });
}
function link(p,str,url){
  const a=regular(p,"a",str);
  if(/^https?:\/\//i.test(url)){a.target="_blank";a.rel="noopener";}
  else if(!/^(\.\.\/|[\w.-]+\.csv)/.test(url))return a;
  a.href=url;return a;
}
function details(p,text,count){
  const d=regular(p,"details"),s=regular(d,"summary",text);
  if(count!==undefined)regular(s,"small",String(count));return d;
}
async function get(name){
  const r=await fetch(name);
  if(!r.ok)throw Error(name+" · HTTP "+r.status);
  if(!name.endsWith(".gz"))return r.json();
  const b=new Uint8Array(await r.arrayBuffer()),stream=new Response(b).body;
  return new Response(b[0]===31?stream.pipeThrough(new DecompressionStream("gzip")):stream).json();
}
function onScreen(p){
  const ids=new Set(),[x0,y0]=world(-10,-10),[x1,y1]=world(w+10,h+10);
  for(let i=Math.round(x0/side);i<=Math.round(x1/side);i++)
    for(let j=Math.round(-y0/side);j<=Math.round(-y1/side);j++)
      for(const id of p.cells[i+","+j]||[])ids.add(id);
  return Array.from(ids,i=>p.rows[i]);
}
function trace(paths,close=false){
  ctx.beginPath();
  for(const p of paths){
    ctx.moveTo(X(p[0]/10),Y(p[1]/10));
    for(let i=2;i<p.length;i+=2)ctx.lineTo(X(p[i]/10),Y(p[i+1]/10));
    if(close)ctx.closePath();
  }
}
function paint(row,color,size,alpha,save=true){
  const paths=row[8];
  ctx.globalAlpha=alpha;
  if(paths[0].length===2){
    const x=X(paths[0][0]/10),y=Y(paths[0][1]/10);
    if(x< -5||x>w+5||y< -5||y>h+5)return;
    ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    if(size>=2.5){ctx.strokeStyle="#081f2c";ctx.lineWidth=.85;ctx.stroke();}
  }else{
    const proposed=tab==="routes"&&row[9]?.status==="proposed";
    if(proposed)ctx.setLineDash([8,7]);
    trace(paths);ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke();
    if(proposed)ctx.setLineDash([]);
  }
  if(save)picks.push(row);
}
function label(text,x,y,sm=false,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.font=(sm?"12":"14")+"px Instrument, system-ui";ctx.textAlign="center";
  ctx.lineWidth=4;ctx.strokeStyle="#0b2331";ctx.strokeText(text,0,0);
  ctx.fillStyle=sm?"#dce8df":"#fffbe9";ctx.fillText(text,0,0);ctx.restore();
}
function repaint(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=null;draw();});
}
function draw(){
  if(!info)return;
  ctx.clearRect(0,0,w,h);
  ctx.lineCap=ctx.lineJoin="round";ctx.globalAlpha=1;
  const px=side*zoom,detail=px>116,overview=px<60;
  const pack=packs[tab],off=pack?.off||baseOff;
  const groups=sets[tab], shown=new Set(groups.flatMap(g=>g[2].split(" ")).filter(k=>!off.has(k)));
  const isRoute=tab==="routes";
  const count=k=>{
    if(tab==="refs" && ref!=="All")return cells[k].records[ref]||0;
    const counts=pack?coverageFor(k)?.counts:cells[k].counts;
    return Array.from(shown).reduce((n,t)=>n+(counts?.[t]||0),0);
  };
  const legend=$("legend");legend.replaceChildren();
  for(const [name,color,list] of groups.filter(g=>!off.has(g[2].split(" ")[0])).slice(0,isRoute?5:4)){
    const item=regular(legend,"span");regular(item,"i",null,list==="wire"?"spanMark":"").style.setProperty("--color",color);
    item.append(tab==="refs"?(ref==="All"?"Drawing index":ref+" references"):name.split(" &")[0]);
  }
  legend.hidden=!legend.childElementCount;
  const size=[1,2,5,10,20,50,100,200,500,1000].filter(n=>n*zoom*3.280833<=78).pop()||1;
  $("scale").style.width=size*zoom*3.280833+"px";$("scale").textContent=size+" m";
  const title=routeMode==="archive"?"Archive only":routeMode==="ducts"?"Conduits":"Plan traces";
  $("guide").textContent=pack?(!pack.data?(pack.error?pack.label+" unavailable":"Loading "+pack.label.toLowerCase()+"…"):
    !shown.size?"All layers hidden · Choose a layer":(isRoute?title:"Overhead wires")+
      (detail?" · Select a feature for its source":" · Select a square")):
    tab==="street" && !surface && loading?"Loading street detail…":overview?
    "256 m grid  ·  Select a square to explore":tab==="refs"?"Street index only  ·  Select a line for drawings":"Select a feature for its source  ·  Drag to pan";
  ctx.save();
  trace(info.outline,true);ctx.fillStyle="#203f4c";ctx.fill("evenodd");
  ctx.strokeStyle="#74a6ae";ctx.lineWidth=1.2;ctx.stroke();ctx.clip("evenodd");
  const max=Math.max(...keys.map(count),1);
  for(const k of keys){
    const c=cells[k],x=X((c.i-.5)*side),y=Y((-c.j+.5)*side),n=count(k);
    if(x+px<0||x>w||y+px<0||y>h)continue;
    ctx.fillStyle=n?"#4db4a3":"#071d2c";ctx.globalAlpha=n?Math.sqrt(n/max)*(detail?.10:.4):.47;
    ctx.fillRect(x,y,px,px);
    ctx.strokeStyle="#bbd6d8";ctx.lineWidth=.75;ctx.globalAlpha=overview?.34:.25;ctx.strokeRect(x,y,px,px);
  }
  const nearRoads=detail?onScreen(core).filter(r=>r[0]==="street"):roads;
  picks=[];
  for(const r of nearRoads)paint(r,"#a0b5bf",detail?Math.max(2,zoom*15):1,detail?.21:.44,false);
  if(detail&&tab!=="street")for(const r of nearRoads)paint(r,"#c0c8cb",.8,.28,false);
  let rows;
  if(pack)rows=pack.data?onScreen(pack.data).filter(traceVisible):[];
  else if(tab==="refs"||tab==="plans")rows=onScreen(drawings);
  else if(tab==="street" && !detail)rows=core.rows.filter(r=>["sign","signal","shelter","overheadSign"].includes(r[0]));
  else if(tab==="mains"&&!detail)rows=core.rows.filter(r=>["water","storm","sewer","combined","retired","culvert","trench"].includes(r[0]));
  else rows=[...onScreen(core),...(tab==="street"&&surface?onScreen(surface):[])];
  rows=rows.filter(r=>shown.has(r[0]) && (r[0]!=="drawing" || drawingMatch(r)));
  rows.sort((a,b)=>order[tab][a[0]]-order[tab][b[0]]);
  for(const row of rows){
    const k=row[0],point=row[8][0].length===2;
    const refLine=k==="project"||k==="drawing";
    const width=point?(detail?Math.min(4,1.7+zoom):1.55):refLine?(detail?4:1.5):
      tab==="street"?(k==="paint"?1.1:.9):detail?Math.min(5,1.4+zoom*1.9):overview?.7:1.15;
    if(tab==="wires"&&point)paint(row,colors[k],detail?Math.max(3.2,width):1.05,detail?.98:.48,detail);
    else paint(row,colors[k],pack?Math.max(width,detail?2.4:1.75):width,pack?.97:detail?.91:refLine?.89:.69,detail);
  }
  if(tab==="plans"){
    for(const r of nearRoads)if(r[9]?.length)paint(r,"#74ecd3",detail?2.5:1.5,.94,detail);
    const mark=regular(legend,"span");regular(mark,"i").style.setProperty("--color","#74ecd3");mark.append("Traffic plans");
  }
  if(chosen)paint(chosen,"#fff7ae",chosen[8][0].length===2?6:4.7,1,false);
  ctx.restore();
  const c=cells[focus],x=X((c.i-.5)*side),y=Y((-c.j+.5)*side);
  ctx.strokeStyle="#ffc06c";ctx.lineWidth=2;ctx.strokeRect(x,y,px,px);
  ctx.fillStyle="#ffc06c";ctx.fillRect(x-1,y-1,6,6);ctx.fillRect(x+px-5,y+px-5,6,6);
  if(!detail){
    for(const [name,xx,yy] of neighborhoods.slice(0,w<600?5:10))label(name,X(xx),Y(yy),w<740);
  }else{
    const drawn=[],names=new Set();
    for(const r of nearRoads){
      if(names.has(r[3]))continue;
      const p=r[8][0];let best=0,placement;
      for(let i=2;i<p.length;i+=2){
        const a=X(p[i-2]/10),b=Y(p[i-1]/10),u=X(p[i]/10),v=Y(p[i+1]/10);
        const len=Math.hypot(u-a,v-b),tx=(a+u)/2,ty=(b+v)/2;
        if(tx<35||ty<70||tx>w-35||ty>h-38||len<r[3].length*5||len<=best)continue;
        if(drawn.some(([xx,yy])=>Math.abs(xx-tx)<90&&Math.abs(yy-ty)<35))continue;
        best=len;placement=[tx,ty,true,Math.atan((v-b)/(u-a))];
      }
      if(placement){label(r[3],...placement);names.add(r[3]);drawn.push(placement);}
    }
    ctx.fillStyle="#ffc06c";ctx.font="12px Instrument,system-ui";ctx.fillText(focus,x+7,y+18);
  }
}
function resize(){
  const dpr=Math.min(2,devicePixelRatio||1),wasHome=zoom===fit;
  w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  fit=Math.min((w-35)/(33*side),Math.max(100,h-(w<600?86:148))/(23.5*side));
  if(!zoom||wasHome)reset();else repaint();
}
function reset(){zoom=fit;cx=-.5*side;cy=14/zoom;repaint();}
function magnify(f,x=w/2,y=h/2){
  const [a,b]=world(x,y);zoom=Math.max(fit,Math.min(6,zoom*f));
  if(zoom===fit)return reset();
  cx=a-(x-w/2)/zoom;cy=b+(y-h/2)/zoom;repaint();
}
function nearest(x,y){
  let dist=9/zoom,result;
  for(const r of picks)for(const p of r[8]){
    for(let i=0;i<p.length;i+=2){
      const dx=p[i]/10-x,dy=p[i+1]/10-y;
      const u=i?p[i-2]/10-x-dx:0,v=i?p[i-1]/10-y-dy:0;
      const t=Math.min(1,Math.max(0,-(u*dx+v*dy)/(u*u+v*v||1)));
      const d=Math.hypot(dx+t*u,dy+t*v);
      if(d<=dist){result=r;dist=d;}
    }
  }
  return result;
}

function docs(parent,id){
  const project=info.plans[id];
  if(!project)return;
  link(parent,project.title+" ↗",project.url);
  for(const doc of project.documents)link(parent,doc.title+" · PDF",doc.sourceUrl);
}
function planLinks(parent,i){
  const plan=info.traffic[i], box=regular(parent,"div");
  link(box,plan.title+" ↗",plan.sourceUrl);
  regular(box,"small",[plan.street,plan.fromStreet,plan.toStreet].filter(Boolean).join(" · "));
  for(const [name,title] of [["signPlanPages","Sign plan"],["signSchedulePages","Sign schedule"],["markingPlanPages","Markings"]]){
    const pages=plan[name];if(!pages)continue;
    link(box,title+" · p. "+[...new Set(pages)].join("–"),plan.sourceUrl+"#page="+pages[0]);
  }
}
const refTitle=k=>k.replace(/([a-z])([A-Z0-9])/g,"$1 $2");
function references(parent,r){
  const fileDir="https://www.cambridgema.gov/TheWorks/documents/";
  for(const [k,v] of Object.entries(r[9])){
    const text=refTitle(k)+" · "+v;
    if(/\.(pdf|jpg|tiff?|zip|png|dwg)$/i.test(v) && !/[\\/]/.test(v))link(parent,text+" ↗",fileDir+encodeURIComponent(v));
    else regular(parent,"p",text);
  }
  link(parent,"GeoIndex record "+r[2]+" ↗",info.sources.index.url+"/query?objectIds="+r[2]+"&outFields=*&returnGeometry=false&f=pjson");
}
function routeSource(parent,source){
  const {label,url,date,note}=source;
  const format=/\.(zip|pdf|jpe?g|png|tiff?)(?:[?#]|$)/i.exec(url)?.[1].toUpperCase();
  link(parent,[label,format].filter(Boolean).join(" · ")+" ↗",url);
  if(source.zip)link(parent,"City shapefile · ZIP ↗",source.zip);
  if(date)regular(parent,"small",String(date));
  if(note)regular(parent,"p",note,"small");
}
function routeInventory(parent){
  const files=new Map(),data=packs[tab].data;
  for(const i of data.cells[focus]||[]){
    if(!traceVisible(data.rows[i]))continue;
    const [kind,src]=data.rows[i];
    if(!files.has(src))files.set(src,new Set());
    files.get(src).add(kind);
  }
  if(!files.size)return;
  regular(parent,"h3","Sources in this cell · "+files.size);
  for(const [src,networks] of files){
    const item=regular(parent,"div",null,"routeSource");
    const names=sets[tab].filter(g=>networks.has(g[2])).map(g=>g[0]);
    regular(item,"small",names.join(" · "));
    routeSource(item,data.sources[src]);
  }
}
function packCatalog(name){
  const box=$(name+"Credits"),pack=packs[name];
  box.replaceChildren();
  if(!pack.data){
    if(pack.error)button(box,"Retry "+pack.label.toLowerCase(),()=>loadPack(name),"item");
    else regular(box,"small","Loading "+pack.label.toLowerCase()+"…");
    return;
  }
  const sources=Object.values(pack.data.sources);
  const d=details(box,pack.label+" · sources",number(sources.length));
  regular(d,"p",name==="routes"?
    "The Archive view separates early utility maps and bridge crossings of unknown elevation. Telecom includes other and unidentified carriers. Depth is schematic.":
    "Pole inventories and wire drawings have different dates. Only documented spans are drawn.");
  for(const m of sources)routeSource(regular(d,"div",null,"routeSource"),m);
}
function loadPack(name){
  const pack=packs[name];
  if(pack.data||pack.loading)return;
  pack.error=false;
  pack.loading=get(pack.file).then(data=>{
    if(!data.rows||!data.cells||!data.sources||!keys.every(k=>data.coverage?.[k]))
      throw Error("Incomplete coverage for "+name);
    pack.data=data;
  }).catch(e=>{pack.error=true;console.warn(pack.label+" unavailable",e);}).finally(()=>{
    pack.loading=null;packCatalog(name);
    if(tab===name){updateMapped();panel();repaint();}
  });
  packCatalog(name);
}
function inspect(row){
  const p=$("record");p.replaceChildren();p.hidden=!row;chosen=row;
  if(row){
    const [kind,src,id,name,note,diam,a,b,paths,extra]=row;
    const source=(packs[tab]?.data||info).sources[src];
    button(p,"×",()=>inspect(null)).setAttribute("aria-label","Close feature");
    regular(p,"strong",name||source.label);
    if(note)regular(p,"p",note);
    if(a||b)regular(p,"p","Center depth · "+[a,b].map(n=>n?n.toFixed(1)+" ft":"unknown").join(" → "));
    if(diam)regular(p,"p","Nominal diameter · "+diam+" in");
    if(packs[tab]){
      if(extra?.archive)regular(p,"p","Archive only. Present location and use are unknown.","small");
      regular(p,"small",[extra?.status,extra?.layer,extra?.basis,id].filter(Boolean).join(" · "));
      routeSource(p,source);
    }else link(p,source.label+" · "+id+" ↗",source.url);
    if(kind==="drawing")references(p,row);
    if(kind==="project")docs(p,row[9]);
    if(kind==="street")for(const i of row[9]||[])planLinks(p,i);
    $("sheet").scrollTop=0;
  }
  repaint();
}
function navigate(direction){
  const start=keys.indexOf(focus);
  for(let i=1;i<=keys.length;i++){
    const k=keys[(start+i*direction+keys.length)%keys.length];
    if(!mapped.length||mapped.includes(k)){select(k);return;}
  }
}
function pager(){
  const wires=tab==="wires",offset=mapped.indexOf(focus);
  $("locate").textContent=mapped.length?
    (offset<0?"Browse "+mapped.length+(wires?" wire cells":" mapped cells"):(wires?"Wires ":"Mapped ")+(offset+1)+" of "+mapped.length)+" · Zoom in":
    "Cell "+(keys.indexOf(focus)+1)+" of "+keys.length+"  ·  Zoom in";
  for(const [key,text] of [["prev","Previous"],["next","Next"]]){
    const label=text+(mapped.length?(wires?" cell with wire spans":" mapped cell"):" cell");
    $(key).setAttribute("aria-label",label);$(key).title=label;
  }
}
function jumpPoint(c,name){
  if(!name)return c.anchor;
  const x=c.i*side,y=-c.j*side;
  let candidate,dist=Infinity;
  for(const id of core.cells[focus]){
    const r=core.rows[id];if(r[0]!=="street"||r[3]!==name)continue;
    for(const p of r[8])for(let i=2;i<p.length;i+=2){
      // Liang–Barsky clip to the local cell so searches land on this street.
      const a=p[i-2]/10,b=p[i-1]/10,u=p[i]/10-a,v=p[i+1]/10-b;
      let lo=0,hi=1;
      for(const [t,s] of [[a-x,u],[b-y,v]]){
        if(!s){if(Math.abs(t)>side/2)hi=-1;continue;}
        const l=(-side/2-t)/s,h=(side/2-t)/s;
        lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));
      }
      if(hi<lo)continue;
      const q=(hi+lo)/2,m=a+u*q,n=b+v*q,d=Math.hypot(m-x,n-y);
      if(d<dist){candidate=[m,n];dist=d;}
    }
  }
  return candidate||c.anchor;
}
function routePicker(parent){
  const picker=regular(parent,"div",null,"routePicker");
  picker.setAttribute("role","group");
  picker.setAttribute("aria-label","Route records");
  for(const [mode,label] of [["","Plans"],["ducts","Conduits"],["archive","Archive"]]){
    const option=button(picker,label,()=>{
      if(routeMode===mode)return;
      routeMode=mode;updateMapped();select(focus,false,street);
    });
    option.setAttribute("aria-pressed",String(routeMode===mode));
  }
}
const routeDownloads=[["Trace sources","trace-sources.csv"],["Route coverage","route-coverage.csv"],["Gap review","gap-review.csv"],["Drawing review","drawing-review.csv"],["Hearing leads","hearing-leads.csv"]];
const wireDownloads=[["Wire coverage","wire-coverage.csv"]];
function downloads(parent,files){
  const menu=regular(parent,"div",null,"downloads");
  for(const [title,url] of files)link(menu,title+" · CSV",url).download=url;
}
function panel(){
  const c=cells[focus],place=$("place"),walk=$("walk"),box=$("layers"),plans=$("plans");
  for(const el of [place,walk,box,plans])el.replaceChildren();
  pager();
  const isRoute=tab==="routes",isWire=tab==="wires",pack=packs[tab],coverage=coverageFor(focus);
  const off=pack?.off||baseOff;
  walk.classList.toggle("routeWalk",isRoute);
  walk.classList.toggle("wireWalk",isWire);
  walk.hidden=false;
  regular(place,"div","Grid "+focus+"   /   "+number(Math.round(c.area))+" m²","tag");
  regular(place,"h2",coverage?.street||street||c.streets[0]||"No named street");
  if(isRoute)routePicker(place);
  if(pack){
    if(!coverage){
      regular(box,"p",pack.error?pack.label+" could not load.":"Loading "+pack.label.toLowerCase()+"…");
      if(pack.error)button(box,"Retry",()=>{loadPack(tab);panel();repaint();},"item");
      return;
    }
    regular(place,"p",coverageSummary(),"small");
    if(isRoute&&routeMode==="archive")
      regular(place,"p","Circa 1920 maps and 2013 bridge crossings. Elevation is unknown. These records stay separate from Plans and Conduits.","archiveNote");
    if(!mapped.includes(focus)){
      const missing=isWire?(recordCount(focus)?"Poles only. No documented spans.":"No wire or pole records here."):
        routeMode==="archive"?"No archive traces here.":routeMode==="ducts"?"No conduit traces here.":"No traced routes here.";
      const gap=regular(place,"div",missing,"routeGap");
      if(mapped.length)button(gap,isWire?"Next cell with wires →":"Next mapped cell →",()=>navigate(1));
    }
    if(coverage.field)regular(place,"p","Off-street entry near the mapped features.","small");
    else if(recordCount(focus)&&!coverage.anchor)regular(place,"p","Plan view only. No nearby road entry.","routeGap");
  }else if(c.streets.length>1){
    const d=details(place,c.streets.length+" streets in this cell");
    for(const st of c.streets)button(d,st,()=>select(focus,true,st));
  }
  const anchor=pack?(coverage.anchor||coverage.field):jumpPoint(c,street);
  if(anchor){
    const url="../walk.html#point="+anchor.map(Math.round).join(",")+(coverage?.field?"~field~":"~");
    if(isRoute){
      const target=url+"routes"+(subset()?"~"+subset():"");
      link(walk,routeMode==="archive"?"3D archive":routeMode==="ducts"?"3D conduits":"3D routes",target);
      link(walk,"Below routes",target+"~beneath");
    }
    if(isWire)link(walk,"Walk 3D · Overhead wires",url+"fixtures~wires");
    else for(const [mode,label] of [["fixtures","Walk 3D"],["utilities","X-ray"],["beneath","Below"]])
      link(walk,label,url+(isRoute&&subset()==="direct"?"direct~":"")+mode);
  }else if(!pack&&c.field){
    regular(place,"p","Off-street GIS viewpoint. Walk shows the nearest street name. Use WASD to explore.","small");
    const url="../walk.html#point="+c.field.join(",")+"~field~";
    link(walk,"Off-street X-ray",url+"utilities");link(walk,"Below",url+"beneath");
  }else if(!pack)regular(walk,"small","No named street entry here. Inspect any mapped features in plan view.");
  walk.hidden=!!pack&&!anchor;
  if(focus==="1,6")link(place,"River & Pleasant · detailed pilot ↗","../walk.html#place=river~underground");
  const records=(drawings.cells[focus]||[]).map(i=>drawings.rows[i]);
  const refs=records.filter(r=>r[0]==="drawing"&&drawingMatch(r)), projects=records.filter(r=>r[0]==="project");
  if(tab==="refs"){
    regular(box,"h3","Drawing index");
    const selectType=regular(box,"select");selectType.setAttribute("aria-label","Reference type");
    for(const tag of refNames){
      const count=tag==="All"?c.counts.drawing:c.records[tag];
      const o=regular(selectType,"option",refTitle(tag)+" · "+(count||0));o.value=tag;o.selected=tag===ref;
    }
    selectType.onchange=()=>{ref=selectType.value;inspect(null);panel();};
    regular(box,"p","Lines locate street records. They do not establish cable, conduit or gas routes. Files are leads and may be historical or unavailable.","small");
    if(!refs.length)regular(box,"p","No matching references here.");
    for(const r of refs.sort((a,b)=>a[3].localeCompare(b[3]))){
      const d=details(box,r[3]||"Unnamed street","#"+r[2]);
      d.ontoggle=()=>{if(d.open){chosen=r;repaint();}};
      references(d,r);
    }
  }else if(tab==="plans"){
    regular(box,"h3","Street project segments · "+projects.length);
    regular(box,"p","Project years and proposed work do not establish current conditions.","small");
    for(const r of projects){
      const d=details(box,r[3],"#"+r[2]);
      regular(d,"p",r[4]);docs(d,r[9]);
      link(d,"DPW project record ↗",info.sources.work.url+"/query?objectIds="+r[2]+"&outFields=Street_Name,StreetFrom,StreetTo,YearProposed,YearCompleted,Webpage&returnGeometry=false&f=pjson");
      d.ontoggle=()=>{if(d.open){chosen=r;repaint();}};
    }
  }else{
    regular(box,"h3",pack?(isWire?"Overhead records":"Traces")+" in this cell · "+number(recordCount(focus)):
      tab==="mains"?"Utility records in this cell":"Street records in this cell");
    for(const [label,color,list] of sets[tab]){
      const types=list.split(" ");
      const item=button(box,"",()=>{
        for(const t of types)if(off.has(t))off.delete(t);else off.add(t);
        if(chosen&&types.includes(chosen[0]))inspect(null);
        item.setAttribute("aria-pressed",String(!off.has(types[0])));repaint();
      },"item");
      item.setAttribute("aria-pressed",String(!off.has(types[0])));
      regular(item,"i",null,list==="wire"?"spanMark":"").style.setProperty("--color",color);item.append(label);
      regular(item,"b",number(total(pack?coverage.counts:c.counts,list)));
    }
    if(isWire){
      regular(box,"p","Each span follows a survey line with a pole match at both ends. Arrows jump to cells with spans. A missing line can mean a gap in the records.","small");
      regular(box,"p","City pole records and older survey poles may describe different dates. Heights and sag in Walk are illustrative. Check each source before comparing locations.","small");
      downloads(box,wireDownloads);
      routeInventory(box);
    }else if(isRoute){
      if(!routeMode){
        const include=button(box,"Include inferred burial",()=>{
          directOnly=!directOnly;updateMapped();select(focus,false,street);
        },"item");
        include.setAttribute("aria-pressed",String(!directOnly));
        regular(include,"b",directOnly?"Off":"On");
        regular(box,"p","Turn this off to hide lines classified from a separate overhead layer or a gas line without a burial label.","small");
      }else if(routeMode==="ducts"){
        regular(box,"p","Only routes identified as conduits in the source review. A duct can hold several cables. Contents and occupancy may be unknown.","small");
      }
      regular(box,"p",(routeMode==="archive"?"":"Solid lines show historical records. Dashed lines show proposals. ")+"Depths are illustrative. Current locations are unverified. Telecom includes other and unidentified carriers.","small");
      regular(box,"p",number(coverage.checked)+" of "+number(coverage.attempted)+" linked archives parsed · "+number(coverage.refs)+
        " street references for electric, historical gas, Comcast or Verizon. Drawing codes alone do not locate a route.","small");
      downloads(box,routeDownloads);
      button(box,"Browse drawing references →",()=>{ref="All";setTab("refs");},"item");
      routeInventory(box);
    }else{
      regular(box,"p",tab==="mains"?
        c.estimates+" estimated pipe ends on intersecting records. Other depths are schematic. Zero records means no match in these sources.":
        "Zoom in for individual objects. Locations and symbols are approximate. Greenery, outlines and planned work can be toggled above.","small");
      const d=button(box,"Drawing references","item");regular(d,"b",String(c.counts.drawing||0));d.onclick=()=>setTab("refs");
      const p=button(box,"DPW project segments","item");regular(p,"b",String(projects.length));p.onclick=()=>setTab("plans");
    }
  }
  const streets=new Set(c.streets), leads=[];
  if(streets.has("Fayerweather St") && (streets.has("Ivy St")||streets.has("Walden St")))leads.push(3);
  if(streets.has("Vassal Ln"))leads.push(4);
  if(streets.has("Hampshire St")&&streets.has("Cambridge St"))leads.push(5);
  if(streets.has("Third St")||streets.has("Kendall St"))leads.push(1,2);
  if(leads.length && info.leads){
    regular(plans,"h3","Utility plans to check");
    for(const i of leads)link(regular(plans,"div"),info.leads[i][0]+" ↗",info.leads[i][1]);
  }
  if(c.traffic.length){
    regular(plans,"h3","Nearby plan references");
    regular(plans,"p","Some plans cover only a crossing or frontage. Check drawing limits and dates.","small");
    for(const i of c.traffic)planLinks(plans,i);
  }
  regular(plans,"p","Counts refer to records touching this cell. A line crossing a boundary appears in both cells. No excavation use.","small");
}
function catalog(){
  const box=$("credits");box.replaceChildren();
  regular(box,"p","City of Cambridge, Massachusetts · "+info.date);
  regular(box,"p",keys.length+" cells of 256 × 256 m clipped to the City boundary, including water. "+keys.filter(k=>cells[k].anchor).length+" have a named street entry. Each row retains its source and record number.");
  const menus=regular(box,"div",null,"links");
  for(const [title,url] of [["Coverage CSV","coverage.csv"],["CAD archive review","route-cad.csv"],["By source CSV","audit.csv"],["Source links CSV","sources.csv"]])link(menus,title,url).download=url;
  downloads(box,[...routeDownloads,...wireDownloads]);
  regular(box,"h3","Reading the records");
  regular(box,"p","City GIS records and design plans vary in date, status and accuracy. The street model uses a flat local ground plane. Only matched gravity pipe ends have depth estimates. Other depths, symbol dimensions and some orientations are illustrative. Never use these layers for excavation.");
  regular(box,"p","The drawing index is a street locator. Electric, cable, communications, data and historical gas codes are references. Private service lines are excluded. The River & Pleasant study is separate.");
  link(box,"Explore River & Pleasant ↗","../walk.html#place=river~underground");
  for(const name of Object.keys(packs))regular(box,"div").id=name+"Credits";
  regular(box,"h3",Object.keys(info.sources).length+" source layers");
  regular(box,"p","Dates are source dates where provided or retrieval dates for live services. Counts below show input records before filtering. Terms vary by source. Public access alone does not establish redistribution rights.","small");
  for(const [key,m] of Object.entries(info.sources).sort((a,b)=>a[1].label.localeCompare(b[1].label))){
    const d=details(box,m.label,number(m.count));link(d,key+" · "+(m.date||"source date unavailable")+" ↗",m.url);
    if(m.zip)link(d,"City shapefile ↗",m.zip);
    regular(d,"p",m.note);
  }
  regular(box,"h3","Construction and traffic plan library");
  for(const [id,project] of Object.entries(info.plans)){
    const d=details(box,project.title,project.documents.length+" PDFs");docs(d,id);
  }
  regular(box,"h3","Electric, steam and utility drawings");
  for(const [label,url] of info.leads||[])link(regular(box,"p"),label+" ↗",url);
}

function select(key,move=true,name=""){
  if(!cells[key])return;
  focus=key;street=name;
  if(move){
    cx=cells[key].i*side;cy=-cells[key].j*side;
    zoom=Math.max(.17,Math.min((w-52)/side,(h-104)/side)*.89);
  }
  history.replaceState(null,"","#"+focus+"~"+tab+(tab==="routes"&&subset()?"~"+subset():""));
  $("sheet").scrollTop=0;inspect(null);panel();repaint();
}
function setTab(name,move=false){
  tab=name;
  for(const b of document.querySelectorAll("[data-tab]"))b.setAttribute("aria-pressed",String(b.dataset.tab===tab));
  if(packs[tab])loadPack(tab);
  updateMapped();
  if(tab==="street"&&!surface&&!loading){
    loading=get("surface.json.gz").then(data=>{surface=data;repaint();}).catch(e=>{
      loading=null;$("guide").textContent="Detail unavailable. Try Streets again. "+e.message;
    });
  }
  select(focus,move||zoom===fit&&tab==="street",street);
}
function events(){
  $("plus").onclick=()=>magnify(1.7);
  $("minus").onclick=()=>magnify(1/1.7);
  $("home").onclick=reset;
  $("prev").onclick=()=>navigate(-1);
  $("next").onclick=()=>navigate(1);
  $("locate").onclick=()=>select(focus,true,street);
  $("catalog").onclick=()=>{for(const name of Object.keys(packs))loadPack(name);$("sources").showModal();};
  $("closeSources").onclick=()=>$("sources").close();
  for(const b of document.querySelectorAll("[data-tab]"))b.onclick=()=>setTab(b.dataset.tab);
  const term=$("term"),results=$("results");
  const norm=t=>t.toLowerCase().replace(/[.,]/g,"").replace(/\bstreet\b/,"st").replace(/\bavenue\b/,"ave")
    .replace(/\broad\b/,"rd").replace(/\bdrive\b/,"dr").replace(/\bplace\b/,"pl").replace(/\blane\b/,"ln").trim();
  const names=keys.flatMap(k=>[...new Set([...cells[k].streets,...(drawings.cells[k]||[]).map(i=>drawings.rows[i])
    .filter(r=>r[0]==="drawing"&&r[3]).map(r=>r[3])])].map(n=>[n,k,norm(n)]));
  term.oninput=()=>{
    const q=norm(term.value),code=term.value.replace(/\s/g,"");results.replaceChildren();results.hidden=!q;
    if(!q)return;
    function add(n,k){
      const c=cells[k],cross=c.streets.find(t=>t!==n);
      button(results,(n||"Grid "+k)+(cross?" · "+cross:"")+(n?"  ("+k+")":""),()=>{
        results.hidden=true;term.value="";
        const mapped=c.streets.includes(n);
        select(k,true,mapped?n:"");
        if(n&&!mapped&&!packs[tab])setTab("refs");
      });
    }
    if(cells[code])add("",code);
    const score=t=>t===q?0:t.startsWith(q)?1:2;
    for(const [s,k] of names.filter(a=>a[2].includes(q)).sort((a,b)=>score(a[2])-score(b[2])||a[0].localeCompare(b[0])))add(s,k);
    if(!results.childElementCount)regular(results,"p","No street or grid match.");
  };
  $("search").onsubmit=e=>{e.preventDefault();results.querySelector("button")?.click();};
  document.addEventListener("pointerdown",e=>{if(!e.target.closest("#search"))results.hidden=true;});
  bindSearchKeys(term,results,{close:()=>{results.hidden=true;},open:()=>!results.hidden});
  canvas.addEventListener("wheel",e=>{e.preventDefault();magnify(Math.exp(-Math.max(-150,Math.min(e.deltaY,150))*.006),e.offsetX,e.offsetY);},{passive:false});
  const points=new Map();
  let drag=0;
  function separation(){
    if(points.size!==2)return 0;
    const [a,b]=points.values();return Math.hypot(a[0]-b[0],a[1]-b[1]);
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.offsetX,e.offsetY]);drag=points.size>1?50:0;
  };
  canvas.onpointermove=e=>{
    if(!points.has(e.pointerId))return;
    const last=points.get(e.pointerId),d=separation();
    points.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(d){magnify(separation()/d);return;}
    const a=e.offsetX-last[0],b=e.offsetY-last[1];drag+=Math.abs(a)+Math.abs(b);
    if(drag>4){cx-=a/zoom;cy+=b/zoom;repaint();}
  };
  canvas.onpointercancel=e=>points.delete(e.pointerId);
  canvas.onpointerup=e=>{
    points.delete(e.pointerId);
    if(drag>4)return;
    const [x,y]=world(e.offsetX,e.offsetY),k=coord(x,y);
    if(!cells[k])return;
    if(zoom*side<=116){select(k);return;}
    const hit=nearest(x,y);
    if(k!==focus)select(k,!hit);
    inspect(hit||null);
  };
  canvas.onkeydown=e=>{
    const delta={ArrowRight:[48,0],ArrowLeft:[-48,0],ArrowUp:[0,48],ArrowDown:[0,-48]}[e.key];
    if(delta){e.preventDefault();cx+=delta[0]/zoom;cy+=delta[1]/zoom;repaint();}
    if(["+","="].includes(e.key))magnify(1.5);if(e.key==="-")magnify(1/1.5);
    if(e.key==="Escape")reset();
  };
  window.addEventListener("resize",resize);
  window.addEventListener("hashchange",openLocation);
}
function openLocation(){
  const [key,mode,...flags]=location.hash.slice(1).split("~");
  if(mode==="routes"){
    routeMode=flags.includes("archive")?"archive":flags.includes("ducts")?"ducts":"";
    directOnly=flags.includes("direct");
  }
  focus=cells[key]?key:"1,6";
  street="";
  if(!cells[key])reset();
  setTab(Object.hasOwn(sets,mode)?mode:"mains",!!cells[key]);
}
async function init(){
  [info,core,drawings]=await Promise.all([get("index.json"),get("core.json.gz"),get("records.json.gz")]);
  cells=info.cells;side=info.width;keys=Object.keys(cells);
  roads=core.rows.filter(r=>r[0]==="street");
  resize();catalog();events();openLocation();
}
init().catch(e=>{$("guide").textContent="Could not load this grid. "+e.message;console.error(e);});
