import fs from 'node:fs';
import crypto from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,baseline,evaluate,body,interpolation,extension,polygonDistance,segmentDistance,inPoly} from './checker.mjs';
const txt=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8');
const data={map:JSON.parse(txt('./map.json')),markings:JSON.parse(txt('./markings.json')),scenario:JSON.parse(txt('./scenario.json')),native:JSON.parse(txt('./native-receipt.json'))};
const freeze=o=>{if(o&&typeof o==="object"){Object.freeze(o);for(const x of Object.values(o))freeze(x);}return o;};freeze(data);
const base=baseline(data);
const clone=()=>structuredClone(data);
test('native fixture source bindings and 277 exact poses',()=>{
 assert(validate(data));
 assert.equal(data.native.poses.length,277);
 for(const [name,key] of [['map.json','mapSha256'],['scenario.json','scenarioSha256']])assert.equal(crypto.createHash('sha256').update(txt('./'+name)).digest('hex'),data.native[key]);
});
test('fixed geometry, 7 native trials, independent bounds and red controls',()=>{
 assert.equal(base.state,'separated-on-declared-replay');
 assert(base.lowerBoundM>.77&&base.lowerBoundM<.78);
 assert.equal(base.nearestMapEdge.id,'curb:8527:0:2');
 for(const x of [0,.5,1,1.5,2,2.5,3]){
  const q=evaluate(data,x,base);
  assert.equal(q.state,x<2.5?'no-contact-on-declared-replay':'extension-contact');
  assert.equal(q.actualEngineering,'not-assessed');assert.equal(q.crossingSpanM,data.scenario.crossing.pavedSpanM-x);
  assert.equal(data.native.results[x*2].rawPass,x<2.5);
 }
 assert(evaluate(data,2,base).result.lowerBoundM>.19);
 assert.equal(evaluate(data,2.5,base).result.stationM,31.65);
});
test('all 61 slider values have monotone contact status and explicit near-contact unknown',()=>{
 const rank={'no-contact-on-declared-replay':0,'not-proven':1,'extension-contact':2};let old=0,seen=new Set;
 for(let i=0;i<=60;i++){const q=evaluate(data,i/20,base);assert(rank[q.state]>=old);old=rank[q.state];seen.add(q.state);}
 assert.deepEqual([...seen],['no-contact-on-declared-replay','not-proven','extension-contact']);
});
test('extension is inside source paved corridor at max depth (boundary excepted), exact crossing reduction',()=>{
 const R=data.map.roads[0].rings,s=data.scenario;
 const ext=extension(s,3);
 for(const v of ext.slice(2))assert.equal(R.filter(r=>inPoly(v,r)).length%2,1);
 const a=s.crossing.westernPavedEdge,e=s.crossing.easternPavedEdge,n=s.crossing.direction;
 assert(Math.abs(Math.hypot(e[0]-a[0]-3*n[0],e[1]-a[1]-3*n[1])-(s.crossing.pavedSpanM-3))<1e-10);
});
test('segment overlap, endpoint touch, crossing, tiny separation, rectangle containment',()=>{
 assert.equal(segmentDistance([0,0],[2,0],[1,0],[3,0]),0);
 assert.equal(segmentDistance([0,0],[2,0],[2,0],[3,1]),0);
 assert.equal(segmentDistance([0,0],[2,2],[0,2],[2,0]),0);
 assert.equal(segmentDistance([0,0],[2,0],[1,.0001],[2,.0001]),.0001);
 assert.equal(polygonDistance([[0,0],[2,0],[2,2],[0,2]],[[.5,.5],[1,.5],[1,1],[.5,1]]),0);
 assert.equal(polygonDistance([[0,0],[2,0],[2,2],[0,2]],[[2,1],[3,1],[3,2],[2,2]]),0);
});
test('dense 1/10 interval controls corroborate independent lower bound',()=>{
 const s=data.scenario,p=data.native.poses;
 for(const depth of [0.5,2,2.5]){
  let distance=Infinity;const e=extension(s,depth);
  for(let i=1;i<p.length;i++)for(let k=0;k<=10;k++){
   const mid=interpolation(p[i-1],p[i],k/10,s.proxy);
   distance=Math.min(distance,polygonDistance(mid.body,e));
  }
  const report=evaluate(data,depth,base).result;
  assert(distance+1e-8>=report.lowerBoundM);
  if(depth===2.5)assert.equal(distance,0);else assert(distance>0);
 }
});
test('unknown and malformed input fail closed, never clear',()=>{
 const mutations=[
  d=>delete d.map.curbs,
  d=>d.map.curbs=[],
  d=>d.map.curbs.push(d.map.curbs[0]),
  d=>d.native.poses[10].front[0]+=1,
  d=>d.native.poses[10].rear[0]=NaN,
  d=>d.native.poses.splice(10,1),
  d=>d.native.poses[23].body[1][0]-=.5,
  d=>d.native.results[0].steerSaturated=true,
  d=>d.scenario.proxy.actualCambridgeVehicle=true,
  d=>d.scenario.crossing.pavedSpanM=1,
  d=>d.map.frame='EPSG:4326',
  d=>d.native.pin='unknown',
  d=>d.scenario.extension.halfPlateauM=Infinity
 ];
 for(const mutate of mutations){const d=clone();mutate(d);assert.equal(evaluate(d,1).state,'not-proven');}
 const other=clone();delete other.map.curbs;assert.equal(evaluate(other,1,base).state,'not-proven');
 for(const depth of [NaN,-1,4,Infinity,null,"1"])assert.equal(evaluate(data,depth,base).state,'not-proven');
});
