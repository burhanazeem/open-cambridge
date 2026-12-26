import * as T from "three";
import { dispose } from "./dispose.js";
import { transparentStreet } from "./river-cutaway.js";
import { nearWire, overheadGeometry } from "./overhead.js";
import { cityFixtures } from "./city-fixtures.js";
import waterfront from "../walk/memorial-park.json" with { type: "json" };
import existing from "../walk/furniture.json" with { type: "json" };

export const modes = ["fixtures","utilities","beneath"];
const $ = id => document.getElementById(id);
// Display tiers and radii only. The drawings supply horizontal routes.
export const planNetworks = {
  electric:["Electric","#ffc247",3.65,.43], gas:["Gas","#fb7070",4.45,.32],
  comcast:["Comcast","#45e8e7",2.1,.25], verizon:["Verizon","#d599ff",2.85,.32],
  telecom:["Telecom","#97da86",3.25,.23],
};
const networks = {
  ...planNetworks,
  water:["Water","#62ccff",5], storm:["Storm","#55e2bf",6.6],
  sewer:["Sanitary","#ffab72",10], combined:["Combined","#e6a2ff",8.5],
  access:["Access","#d3ddeb",6], fittings:["Fittings","#c8e874",5],
  retired:["Retired","#908783",12], street:["Fixtures","#ffcc61",0],
};
const categories = {
  ...Object.fromEntries(Object.keys(planNetworks).map(k=>[k,k])),
  water:"water", storm:"storm", trench:"storm", culvert:"storm", outfall:"storm",
  combined:"combined", sewer:"sewer", retired:"retired", manhole:"access",
  inlet:"access", pump:"access", vault:"access", valve:"fittings", fitting:"fittings"
};
const fixtures = new Set(["hydrant","inlet","ramp","pole","signal","bench","bin","shelter","extraLight","overheadSign","sign"]);
export const cellAt = (x,y,w) => [Math.round(x/w),Math.round(-y/w)];
export function vicinity(pack,i,j) {
  const ids = new Set();
  for(let x=i-1;x<=i+1;x++) for(let y=j-1;y<=j+1;y++)
    for(const id of pack.cells[x+","+y] || []) ids.add(id);
  return Array.from(ids,id=>pack.rows[id]);
}

// Match point symbols to the local street tangent for display. For surveyed
// footprints use the principal axis, preserving their center and approximate span.
function symbol(row,roads) {
  const kind=row[0], p=row[8][0];
  let x=0,y=0,angle=0,length=0;
  const n=p.length>4 && p[0]===p.at(-2) && p[1]===p.at(-1) ? p.length-2:p.length;
  for(let i=0;i<n;i+=2){x+=p[i];y+=p[i+1];}
  x/=5*n; y/=5*n;
  if(n>2){
    let a=0,b=0;
    for(let i=0;i<n;i+=2){
      const u=p[i]/10-x, v=p[i+1]/10-y;
      a+=u*u-v*v;b+=2*u*v;
    }
    angle=Math.atan2(b,a)/2;
    let lo=Infinity,hi=-Infinity;
    for(let i=0;i<n;i+=2){
      const t=p[i]*Math.cos(angle)+p[i+1]*Math.sin(angle);
      lo=Math.min(lo,t);hi=Math.max(hi,t);
    }
    // A single GIS outline can describe a long run of built-in seating.
    // Keep one compact symbol per record and the full 2D outline in the grid.
    const max={bench:9,shelter:26,overheadSign:45}[kind];
    length=Math.min(max??Infinity,(hi-lo)/10);
  } else if(kind!=="hydrant" && kind!=="pole"){
    let best=100**2;
    for(const path of roads)for(let k=2;k<path.length;k+=2){
      const u=path[k-2]/10-x,v=path[k-1]/10-y;
      const dx=path[k]/10-x-u,dy=path[k+1]/10-y-v;
      const t=T.MathUtils.clamp(-(u*dx+v*dy)/(dx*dx+dy*dy || 1),0,1);
      const d=(u+dx*t)**2+(v+dy*t)**2;
      if(d<best){best=d;angle=Math.atan2(dy,dx)+(kind==="sign" || kind==="signal"?Math.PI/2:0);}
    }
  }
  // The Hampshire pilot already has its own furniture and animated signals.
  if(existing.some(([k,a,b])=>(k==="grate"?"inlet":k)===kind && Math.hypot(a/10-x,b/10-y)<3)) return null;
  return {kind,x,y,angle,length,label:row[3],row};
}

// Use the same objects the active Mass Ave block actually drew. Match grates
// by coordinates because DPW catch-basin IDs differ from the furniture IDs.
// Keep the underground shafts even when the avenue supplies the surface grate.
const parkLamps=new Set(waterfront.lamps.map(([x,y])=>x+","+y));
function parkSymbol({kind,x,y}){
  if(kind==="extraLight")return parkLamps.has(Math.round(x*10)+","+Math.round(y*10));
  // The two outlines use different rounding when calculating the seat center.
  return kind==="bench" && waterfront.benches.some(([u,v])=>Math.hypot(u-x*10,v-y*10)<1.2);
}
export function syncStreetSymbols(root,street,park=false){
  if(root.userData.symbols && root.userData.street===street && root.userData.park===park)return;
  const covered=new Set();
  for(const [kind,x,y,,id] of street?.avenueFixtures||[])
    covered.add(kind==="grate" ? "inlet:"+x+","+y : kind+":"+id);
  for(const [id] of street?.avenueRoofs||[])covered.add("shelter:"+id);
  const show=root.userData.props.filter(item=>{
    if(park && parkSymbol(item))return false;
    const {kind,row}=item;
    return !covered.has(kind+":"+(kind==="inlet"?row[8][0].join(","):row[2]));
  });
  for(const mesh of root.userData.symbols||[])dispose(mesh);
  root.userData.symbols=cityFixtures(show);
  root.userData.street=street;
  root.userData.park=park;
  for(const mesh of root.userData.symbols){
    mesh.userData.category="street";root.add(mesh);
  }
}
export function pipeGeometry(rows,baseLights=new Set(),street,park=false){
  const seen=new Set();
  const root=new T.Group(), bins=new Map(), up=new T.Vector3(0,1,0);
  const roads=rows.filter(r=>r[0]==="street").flatMap(r=>r[8]), props=[];
  function tube(row,category,a,b,radius,shade=1){
    const d=b.clone().sub(a), len=d.length();
    if(!len)return;
    const inferred=!!row[9]?.inferred;
    const archive=!!row[9]?.archive, conduit=!!row[9]?.conduit;
    const key=[category,shade,inferred,archive,conduit].join("-");
    if(!bins.has(key))bins.set(key,{category,shade,inferred,archive,conduit,items:[],matrices:[]});
    const batch=bins.get(key);
    batch.items.push({row});
    batch.matrices.push(new T.Matrix4().compose(a.clone().lerp(b,.5),
      new T.Quaternion().setFromUnitVectors(up,d.normalize()),new T.Vector3(radius,len,radius)));
  }
  for(const row of rows){
    const [kind,,,,,diam,start,end,paths]=row;
    if(fixtures.has(kind)){
      const key=paths[0].join(",");
      if(!seen.has(kind+key) && !(kind==="extraLight" && baseLights.has(key))){
        const item=symbol(row,roads);
        if(item)props.push(item);
        seen.add(kind+key);
      }
    }
    const category=categories[kind];
    if(!category || (!planNetworks[kind] && row[4]?.startsWith("Proposed.")))continue;
    const depth=networks[category][2];
    for(const p of paths){
      const x=p[0]/10,z=-p[1]/10;
      if(p.length===2){
        const fitting=kind==="valve"||kind==="fitting";
        const r=fitting?(kind==="valve"?.54:.35):kind==="pump"?1.8:kind==="inlet"?.86:1.05;
        const top=fitting || kind==="outfall"?depth-r:.15;
        const base=fitting || kind==="outfall"?depth+r:depth;
        tube(row,category,new T.Vector3(x,-top,z),new T.Vector3(x,-base,z),r,.74);
        if(kind==="manhole"){
          tube(row,"street",new T.Vector3(x,.055,z),new T.Vector3(x,-.18,z),1.1,.21);
          tube(row,category,new T.Vector3(x,-.20,z),new T.Vector3(x,-.52,z),1.23);
        }
        continue;
      }
      // Known endpoints are estimates relative to local ground. With one
      // endpoint, continue level. Do not infer a surveyed gradient.
      const from=start??end??depth,to=end??start??depth;
      const radius=planNetworks[kind]?planNetworks[kind][3]:kind==="vault"?.16:diam?Math.max(.12,diam/24):kind==="trench"?.35:.64;
      const step=i=>Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])/10;
      let len=0,t=0;
      for(let i=2;i<p.length;i+=2)len+=step(i);
      let a=new T.Vector3(x,-from,z);
      for(let i=2;i<p.length;i+=2){
        t+=step(i);
        const b=new T.Vector3(p[i]/10,-T.MathUtils.lerp(from,to,t/(len||1)), -p[i+1]/10);
        if(planNetworks[kind] && row[9]?.status==="proposed"){
          // Six feet on, three off. Keep dash phase across vertices.
          const span=step(i), begin=t-span;
          for(let d=begin-begin%9;d<t;d+=9){
            const start=Math.max(d,begin), end=Math.min(d+6,t);
            if(end>start)tube(row,category,a.clone().lerp(b,(start-begin)/span),
              a.clone().lerp(b,(end-begin)/span),radius);
          }
        }else tube(row,category,a,b,radius);
        if(!planNetworks[kind] && kind!=="vault" && i===2 && a.distanceTo(b)>1)
          tube(row,category,a,a.clone().lerp(b,.32/a.distanceTo(b)),radius*1.16,.73);
        a=b;
      }
    }
  }
  for(const {category,shade,inferred,archive,conduit,items,matrices} of bins.values()){
    const color=new T.Color(networks[category][1]).multiplyScalar(shade);
    const mat=new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.36,side:T.FrontSide});
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,12),mat,items.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.userData={category,items,inferred,archive,conduit};
    root.add(mesh);
  }
  root.userData.props=props;
  syncStreetSymbols(root,street,park);
  return root;
}

async function load(path,compressed=false){
  const r=await fetch("grid/"+path);
  if(!r.ok)throw Error("HTTP "+r.status);
  if(!compressed)return r.json();
  const bytes=new Uint8Array(await r.arrayBuffer());
  const stream=new Response(bytes).body;
  return new Response(bytes[0]===31?stream.pipeThrough(new DecompressionStream("gzip")):stream).json();
}
export function planVisible(flags,subset,includeInferred){
  if(flags.archive)return subset==="archive";
  if(subset)return subset==="ducts" && !!flags.conduit;
  return includeInferred || !flags.inferred;
}
export function networkViewer(scene,redraw,switchMode,lights){
  let baseLights;
  let mode="",scope="wet",pack,index,block,stamp,loading,routes;
  const inScope=key=>key==="street" || scope==="all" || (scope==="dry")===Object.hasOwn(planNetworks,key);
  const filters=new Map();
  const inferred=$("networkInferred");
  inferred.onchange=()=>switchMode(mode);
  let subset="",aerial,wires,wireKey,wireTerrain;
  const wireBox=$("networkWire"), display=$("showWires");
  const choices=Array.from(document.querySelectorAll("[data-plan]"));
  for(const btn of choices)btn.onclick=()=>{subset=btn.dataset.plan;switchMode(mode);};
  for(const input of [display,wireBox])input.onchange=()=>{
    wireBox.checked=display.checked=input.checked;
    if(mode)switchMode(mode);
    else redraw();
  };
  function wireStatus(){
    if(!wireKey)return;
    const count=aerial.coverage[wireKey]?.counts||{};
    const n=(count.pole||0)+(count.surveyPole||0), w=count.wire||0;
    $("wireStatus").textContent=n+" pole"+(n===1?"":"s")+" · "+w+" span"+(w===1?"":"s")+" in grid ↗";
    $("wireStatus").href="grid/#"+wireKey+"~wires";
  }
  load("overhead.json.gz",true).then(data=>{
    aerial=data;
    if(block){dispose(block);block=null;stamp=null;clear();}
    redraw();
  }).catch(()=>{$("wireStatus").textContent="Wire surveys unavailable";});
  // Keep the outgoing pole and wire shader programs alive until this
  // frame has drawn the replacement grid. Geometry still retires now.
  function syncOverhead(s,enabled,street,terrain,previousMaterials){
    const show=enabled && wireBox.checked && (!mode || mode==="fixtures" || !off.has("street"));
    if(wires)wires.visible=!!show;
    if(!aerial)return;
    const [i,j]=cellAt(s.x,s.y,aerial.width), key=i+","+j;
    if(wireKey!==key){
      wireKey=key;
      wireStatus();
      dispose(wires,previousMaterials);wires=null;
    }
    // Utility sections use level ground. The terrain object itself survives toggles.
    const surface=!mode && terrain?.enabled ? terrain : null;
    if(!show || (wires && wires.userData.street===street && wireTerrain===surface))return;
    dispose(wires,previousMaterials);
    wires=overheadGeometry(vicinity(aerial,i,j),street,surface);
    wireTerrain=surface;
    scene.add(wires);
  }
  const scopes=Array.from(document.querySelectorAll("[data-scope]"));
  for(const btn of scopes)btn.onclick=()=>switchMode(mode,true,btn.dataset.scope);
  function status(){
    const dest=$("networkStatus"), plans=scope!=="wet" && mode!=="fixtures";
    if(!stamp)return;
    const count=(routes?.cells[stamp]||[]).filter(i=>{
      const flags=routes.rows[i][9];
      return planVisible(flags,subset,inferred.checked);
    }).length;
    dest.textContent=!index.cells[stamp]?"Beyond city grid":"Grid "+stamp+" · "+
      (plans?(!routes?"Routes unavailable":count?count+(count===1?" plan trace":" plan traces"):"No traces here"):"sources")+" ↗";
    dest.href="grid/#"+stamp+(plans?"~routes"+(subset?"~"+subset:inferred.checked?"":"~direct"):"");
  }
  const off=new Set(["retired"]);
  const backdrop=new T.Group();
  const floor=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.MeshBasicMaterial({color:0x102333,fog:false}));
  floor.rotation.x=-Math.PI/2;
  const grid=new T.GridHelper(3000,300,0x395369,0x254052);
  grid.position.y=.05;
  backdrop.add(floor,grid);
  const selection=$("networkRecord");
  const clear=()=>{selection.hidden=true;};
  const visible=()=>{
    if(!block)return;
    for(const m of block.children){
      const key=m.userData.category;
      m.visible=inScope(key) && !off.has(key) && (mode!=="fixtures" || key==="street") &&
        (!Object.hasOwn(planNetworks,key) || planVisible(m.userData,subset,inferred.checked));
    }
    redraw();
  };
  for(const [key,[name,color]] of Object.entries(networks)){
    const btn=document.createElement("button");
    btn.textContent=name;
    btn.style.setProperty("--hue",color);
    btn.setAttribute("aria-pressed",String(!off.has(key)));
    btn.onclick=()=>{
      if(off.has(key))off.delete(key);else off.add(key);
      btn.setAttribute("aria-pressed",String(!off.has(key)));
      clear();visible();
    };
    filters.set(key,btn);
    $("networkFilters").append(btn);
  }
  const tabs=Array.from(document.querySelectorAll("[data-network]"));
  for(const btn of tabs)btn.onclick=()=>switchMode(btn.dataset.network);
  $("networkClose").onclick=()=>switchMode("");
  $("networkDismiss").onclick=clear;
  $("networkFold").onclick=()=>{
    $("networkFields").hidden=!$("networkFields").hidden;
    $("networkFold").setAttribute("aria-expanded",String(!$("networkFields").hidden));
  };
  for(const id of ["cityOpacity","cityDepth"]) $(id).oninput=()=>{
    $(id+"Value").textContent=$(id).value+(id==="cityOpacity"?"%":" ft");
    redraw();
  };
  function setView(next,nextScope=scope){
    mode=next; scope=nextScope; clear();
    for(const [key,button] of filters)button.hidden=!inScope(key);
    for(const btn of scopes)btn.setAttribute("aria-pressed",String(btn.dataset.scope===scope));
    $("networkLegend").hidden=scope==="wet";
    for(const btn of choices)btn.setAttribute("aria-pressed",String(btn.dataset.plan===subset));
    inferred.parentElement.hidden=!!subset;
    $("networkNote").textContent=subset==="archive"?
      "Circa 1920 plans and 2013 bridge crossings. Elevations and present locations unknown.":
      subset==="ducts"?"Labeled ducts and conduits. Proposals dashed. Occupancy unknown.":
      "Historical plans · proposals dashed. Depths and widths are illustrative.";
    status();
    $("networkPanel").hidden=!mode;
    $("networkWet").hidden=mode==="fixtures";
    $("networkHeight").hidden=mode!=="beneath";
    for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab.dataset.network===mode));
    if(!mode){
      backdrop.removeFromParent();dispose(block);block=null;stamp=null;return;
    }
    if(!loading){
      $("networkStatus").textContent="Opening City GIS…";
      loading=Promise.all([load("index.json"),load("core.json.gz",true),
        load("routes.json.gz",true).catch(()=>null)]).then(data=>{
        [index,pack,routes]=data;
        if(routes)Object.assign(index.sources,routes.sources);
        redraw();
      }).catch(()=>{loading=null;$("networkStatus").textContent="GIS load failed. Reopen to retry.";});
    }
    if(mode!=="fixtures")scene.add(backdrop);else backdrop.removeFromParent();
    visible();
  }
  function render(renderer,cam,s,state,ground,skybox,street,park=false){
    transparentStreet(ground,mode==="fixtures"?null:+$("cityOpacity").value/100);
    if(pack){
      const [i,j]=cellAt(s.x,s.y,index.width), key=i+","+j;
      if(key!==stamp){
        dispose(block);clear();
        baseLights??=new Set(lights().map(([x,y])=>x+","+y));
        const here=vicinity(pack,i,j);
        if(routes)here.push(...vicinity(routes,i,j));
        block=pipeGeometry(aerial?here.filter(r=>r[0]!=="pole"):here,baseLights,street,park);
        scene.add(block);
        stamp=key;visible();
        status();
        backdrop.position.set(i*index.width,-55,j*index.width);
      }else if(block.userData.street!==street || block.userData.park!==park){
        syncStreetSymbols(block,street,park);
        visible();
      }
    }
    if(mode!=="fixtures" && !state.roof){
      const eye=mode==="beneath"?-Number($("cityDepth").value):cam.position.y;
      const tilt=T.MathUtils.clamp(state.tilt+(mode==="beneath" ? .14 : -.46),-1.48,1.48);
      cam.position.set(s.x,eye,-s.y);
      cam.lookAt(s.x+Math.sin(state.yaw),eye+Math.tan(tilt),-s.y-Math.cos(state.yaw));
      skybox.position.copy(cam.position);
    }
    renderer.render(scene,cam);
  }
  function pick(ray){
    if(!mode || !block)return false;
    const meshes=block.children.filter(m=>m.visible);
    if(wires?.visible)meshes.push(...wires.children);
    let hit=ray.intersectObjects(meshes,false)[0];
    if(wires?.visible && (!hit || hit.distance>420))
      hit=nearWire(wires,ray,innerWidth<740?10:6,innerHeight);
    if(!hit || hit.distance>420){clear();return mode!=="fixtures";}
    const row=hit.object.userData.items[hit.instanceId].row;
    const [kind,src,id,title,info]=row;
    const meta=hit.object.parent===wires?aerial.sources[src]:index.sources[src];
    selection.hidden=false;
    selection.style.setProperty("--hue",networks[hit.object.userData.category][1]);
    $("networkTitle").textContent=title||meta.label;
    $("networkInfo").textContent=info || (fixtures.has(kind)?"Generic symbol at a mapped location.":"Depth and size may be schematic.");
    if(planNetworks[kind] || kind==="wire" || kind==="surveyPole"){
      $("networkInfo").textContent+=" "+[meta.date,row[9].layer].filter(Boolean).join(" · ");
    }
    $("networkSource").textContent=meta.label+" · "+id+" ↗";
    $("networkSource").href=meta.url;
    return true;
  }
  return {syncOverhead,get subset(){return subset;},set subset(value){subset=value;},get mode(){return mode;},get scope(){return scope;},get selected(){return !selection.hidden;},setView,render,pick,clear};
}
