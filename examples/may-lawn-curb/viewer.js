'use strict';
const el=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
const format=(x,d=2)=>x.toFixed(d), ft=x=>x/.3048;
function node(parent,tag,attrs={},txt){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt)n.textContent=txt;parent.append(n);return n;}
const svgP=p=>[p[0],-p[1]], points=p=>p.map(q=>svgP(q).join(',')).join(' ');
const pathRing=p=>'M'+points(p).replaceAll(' ',' L')+' Z';
let data,base,report,depth=2.5,progress=0,playing=false,lastTime=null,frame=null,dragging=false,maps=[];
function deepFreeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))deepFreeze(v);}return o;}
function drawStatic(svg,proposed){
 const {map,markings,scenario:s,native:r}=data;
 for(const road of map.roads)node(svg,'path',{class:'road',d:road.rings.map(pathRing).join(' ')});
 for(const c of map.curbs)node(svg,'polyline',{class:'curb',points:points(c.points)});
 for(const f of markings.features)for(const p of f.partsUSft)node(svg,'polygon',{class:'paint',points:points(p.map(a=>a.map(x=>x*1200/3937)))});
 for(let i=0;i<r.poses.length;i+=5)node(svg,'polygon',{class:'sample',points:points(r.poses[i].body)});
 node(svg,'polyline',{class:'axle',points:points(r.poses.map(p=>p.front))});
 node(svg,'polyline',{class:'axle',points:points(r.poses.map(p=>p.rear))});
 const a=s.crossing.westernPavedEdge,b=s.crossing.easternPavedEdge;
 node(svg,'polyline',{class:'base-line',points:points([a,b])});
 const patch=node(svg,'polygon',{class:'extension',points:''});
 const crossLine=node(svg,'polyline',{class:'crossline',points:points([a,b])});
 const witness=node(svg,'polygon',{class:'ghost',points:''});
 const truck=node(svg,'polygon',{class:'truck',points:''});
 const wheel1=node(svg,'circle',{class:'wheel',r:'.28'}),wheel2=node(svg,'circle',{class:'wheel',r:'.28'});
 if(proposed){
  const handle=node(svg,'circle',{class:'drag',r:'.7',tabindex:'-1','aria-hidden':'true'});
  const setDrag=e=>{
    try{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());
    const world=[q.x,-q.y],delta=sub(world,s.extension.anchor),n=dot(delta,s.extension.depthAxis);setDepth(Math.max(0,Math.min(3,Math.round(n*20)/20)));}catch(error){/* slider remains usable */}
  };
  handle.addEventListener('pointerdown',e=>{e.preventDefault();dragging=true;handle.setPointerCapture(e.pointerId);setDrag(e);});
  handle.addEventListener('pointermove',e=>{if(dragging)setDrag(e);});
  handle.addEventListener('pointerup',()=>{dragging=false;});handle.addEventListener('pointercancel',()=>{dragging=false;});handle.addEventListener('lostpointercapture',()=>{dragging=false;});
  maps.push({svg,patch,truck,handle,crossLine,witness,wheel1,wheel2});
 }else maps.push({svg,patch,truck,crossLine,witness,wheel1,wheel2});
 node(svg,'text',{x:-29,y:1.9,transform:'rotate(4 -29 1.9)'},'LAWN ST');
 node(svg,'text',{x:3.5,y:-22,transform:'rotate(-83 3.5 -22)'},'MAY ST');
 node(svg,'text',{x:-23,y:-18},'CORCORAN PARK');
 node(svg,'line',{x1:-31,x2:-26,y1:11,y2:11,stroke:'#243c30','stroke-width':'.15'});
 node(svg,'text',{x:-31,y:10.5},'5 m');
 node(svg,'text',{x:11,y:-28},'N ↑');
}
function setDepth(value){
 depth=value;el('depth').value=String(value);report=evaluate(data,depth,base);
 if(report.reason){el('error').hidden=false;el('error').textContent=report.reason;el('application').classList.add('hidden');return;}
 const r=report.result,s=data.scenario,point=add(s.crossing.westernPavedEdge,mul(s.crossing.direction,depth));
 const aft=maps[1];aft.patch.setAttribute('points',points(extension(s,depth)));aft.patch.setAttribute('class',report.state==='extension-contact'?'contact':'extension');
 const [hx,hy]=svgP(point);aft.handle.setAttribute('cx',hx);aft.handle.setAttribute('cy',hy);aft.crossLine.setAttribute('points',points([point,s.crossing.easternPavedEdge]));
 aft.witness.setAttribute('points',r.witnessIndex===null||report.state==='no-contact-on-declared-replay'?'':points(data.native.poses[r.witnessIndex].body));
 el('depth-value').textContent=format(depth)+' m / '+format(ft(depth),1)+' ft';
 el('after-label').textContent=format(depth)+' m extension';
 el('span').textContent=format(report.crossingSpanM)+' m';
 el('span-note').textContent=format(s.crossing.pavedSpanM)+' m existing · '+format(depth)+' m shorter ('+format(depth/s.crossing.pavedSpanM*100,0)+'%).';
 const status=el('status');
 if(report.state==='extension-contact'){status.textContent='Body meets proposed curb';status.className='bad';el('reason').textContent='A real sampled rectangle intersects trial:curb-extension at station '+format(r.stationM)+' m. No alternate maneuver tested.';}
 else if(report.state==='no-contact-on-declared-replay'){status.textContent='No contact on this replay';status.className='ok';el('reason').textContent='Continuous separation is bounded for this declared interpolation and mapped/constructed objects only.';}
 else{status.textContent='Not proven';status.className='unknown';el('reason').textContent='Samples and the displacement bound cannot exclude contact. Do not infer clearance.';}
 el('distance').textContent=depth===0?'—':format(r.sampleMinM*1000,0)+' mm';
 el('certificate').textContent=depth===0?'No proposed obstacle.':r.state==='separated-on-declared-replay'?'Conservative replay lower bound: '+format(r.lowerBoundM*1000,0)+' mm.':r.state==='sample-contact'?'Contact witness at '+format(r.stationM)+' m.':'Between-pose contact unresolved.';
 el('after-caption').textContent=report.state==='extension-contact'?'Red outlines the added curb and first sampled body hit.':'Same pose sequence; only the yellow extension changes.';
 el('witness').disabled=false;
}
function setProgress(p){
 progress=Math.max(0,Math.min(1,p));const poses=data.native.poses,len=poses.at(-1).stationM,target=progress*len;
 let j=1;while(j<poses.length-1&&poses[j].stationM<target)j++;
 const a=poses[j-1],b=poses[j],fraction=Math.max(0,Math.min(1,(target-a.stationM)/(b.stationM-a.stationM)));
 const view=interpolation(a,b,fraction,data.scenario.proxy);
 const front=add(view.rear,mul([Math.cos(view.heading),Math.sin(view.heading)],data.scenario.proxy.wheelbaseFt*.3048));
 for(const m of maps){m.truck.setAttribute('points',points(view.body));for(const [wheel,q] of [[m.wheel1,view.rear],[m.wheel2,front]]){const [x,y]=svgP(q);wheel.setAttribute('cx',x);wheel.setAttribute('cy',y);}}
 el('travel').value=String(Math.round(progress*1000));el('station').textContent=format(target,1)+' m';
}
function stop(){playing=false;lastTime=null;cancelAnimationFrame(frame);el('play').textContent='Play';el('play').setAttribute('aria-pressed','false');}
function tick(ms){if(!playing)return;if(lastTime!==null)setProgress(progress+(ms-lastTime)/14000);lastTime=ms;if(progress===1)stop();else frame=requestAnimationFrame(tick);}
function receipt(){const a={schema:'cambridge-curb-comparison/1',sourcePins:data.map.archivePins,markingSHA256:data.markings.sourceSHA256,mutinyPin:data.native.pin,fixtureHashes:data.fixtureHashes,proxy:data.scenario.proxy,trial:data.scenario.trial,comparison:report,actualEngineering:'not-assessed',scope:'Fixed declared replay only; no inferred actual apparatus/route/traffic approval.'};const url=URL.createObjectURL(new Blob([JSON.stringify(a,null,2)+'\n'],{type:'application/json'}));const aTag=document.createElement('a');aTag.href=url;aTag.download='may-lawn-curb-comparison.json';aTag.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
async function digest(text){if(!globalThis.crypto?.subtle)throw new Error('WebCrypto unavailable; source consistency not checked. Serve locally in a modern browser.');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
async function init(){
 try{
  const payload=JSON.parse(el('payload').textContent);data={fixtureHashes:payload.hashes};
  for(const k of ['map','markings','scenario','native']){
   if(await digest(payload.raw[k])!==payload.hashes[k])throw new Error('Fixture hash mismatch: '+k);
   data[k]=JSON.parse(payload.raw[k]);
  }
  if(data.native.mapSha256!==payload.hashes.map||data.native.scenarioSha256!==payload.hashes.scenario)throw new Error('Native receipt belongs to different input.');
  deepFreeze(data);base=baseline(data);
  drawStatic(el('before'),false);drawStatic(el('after'),true);
  el('base-note').textContent='Current fixed replay against mapped curbs and paved boundaries: nearest sampled body '+format(base.sampleMinM*1000,0)+' mm, conservative replay lower bound '+format(base.lowerBoundM*1000,0)+' mm.';
  el('depth').addEventListener('input',e=>setDepth(Number(e.target.value)));
  document.querySelectorAll('[data-depth]').forEach(b=>b.addEventListener('click',()=>setDepth(Number(b.dataset.depth))));
  el('travel').addEventListener('input',e=>{stop();setProgress(Number(e.target.value)/1000);});
  el('play').addEventListener('click',()=>{if(playing){stop();return;}if(progress===1)setProgress(0);playing=true;el('play').textContent='Pause';el('play').setAttribute('aria-pressed','true');frame=requestAnimationFrame(tick);});
  el('witness').addEventListener('click',()=>{stop();const w=report.result.witnessIndex===null?base.witnessIndex:report.result.witnessIndex;setProgress(data.native.poses[w].stationM/data.native.poses.at(-1).stationM);});
  el('restart').addEventListener('click',()=>{stop();setProgress(0);});
  el('download').addEventListener('click',receipt);
  setDepth(2.5);el('witness').click();el('application').classList.remove('hidden');
 }catch(err){el('error').hidden=false;el('error').textContent='Not proven: '+err.message;}
}
init();
