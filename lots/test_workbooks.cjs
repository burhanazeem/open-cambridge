'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {gunzipSync}=require('node:zlib');
const {join}=require('node:path');
const transport=require('./transport.js');
const yard=require('./yards.js');
const blob=readFileSync(join(__dirname,'snapshot.js'),'utf8').split('"')[1];
const bundle=JSON.parse(gunzipSync(Buffer.from(blob,'base64')));
const t=bundle.transport;
const suite=(s,values,z='C-1')=>transport.evaluate(t,z,s,values);
const check=f=>yard.evaluate(bundle.base['C-1'],f);

test('Every use and district has an explicit schedule or evidence request',()=>{
  const zones=[...Object.keys(bundle.useCases), ...Object.keys(bundle.special)];
  assert.equal(new Set(zones).size,57);
  const keys=Object.keys(bundle.names);
  assert.equal(keys.length,140);
  for(const z of Object.keys(bundle.special)) for(const key of keys) {
    const [label,detail,cite,page]=bundle.special[z][key];
    for (const i of [label,detail,cite]) assert.ok(bundle.strings[i],z+' '+key);
    assert.ok(page>=53&&page<445);
  }
  assert.equal(keys.filter(k=>!t.rows[k]&&!t.options[k]).length,14);
  for(const opts of Object.values(t.options)) for(const k of Object.keys(opts)) assert.ok(t.rows[k]);
  for(const s of Object.keys(t.rows)) {
    const r=suite(s,{area:10000,units:20,beds:20,rooms:20,cars:20,classes:3,seats:61});
    if(r.long!=='?') assert.ok(Number.isInteger(r.longTerm),s);
    if(r.short!=='?') assert.ok(Number.isInteger(r.shortTerm),s);
    assert.ok(Number.isInteger(r.loading),s);
  }
});

test('Residential parking, open-air use and separate rounding',()=>{
  assert.equal(suite('4.31.b',{units:2}).longTerm,0);
  assert.equal(suite('4.31.g',{units:21}).longTerm,22);
  assert.equal(suite('4.31.g',{units:21}).shortTerm,3);
  assert.equal(suite('4.31.g',{}).longTerm,null);
  assert.equal(suite('4.31.i',{beds:8}).shortTerm,null);
  assert.equal(suite('4.36.a',{outdoor:3000}).shortTerm,1);
  assert.equal(suite('4.36.a',{outdoor:3000}).loading,null);
  assert.equal(suite('4.36.a',{area:0,outdoor:3000}).loading,0);
  assert.equal(suite('4.36.a',{area:0,outdoor:3000}).maximum,0);
  assert.equal(suite('4.36.a',{outdoor:3000,area:1000}).shortTerm,2);
  assert.equal(suite('4.33.b.2',{classes:3,seats:61}).longTerm,1);
  assert.equal(suite('4.33.b.2',{classes:3,seats:61}).shortTerm,6);
  assert.equal(suite('4.32.b',{cars:21}).longTerm,3);
  assert.equal(suite('4.32.b',{cars:21}).shortTerm,0);
});

test('Vehicle caps, BA-3 waiver and F loading thresholds',()=>{
  assert.equal(suite('4.34.d',{area:600}).maximum,2);
  assert.equal(suite('4.34.d',{area:599}).maximum,1);
  assert.equal(suite('4.34.d',{area:600},'CAM-10').maximum,2);
  assert.equal(suite('4.34.d',{area:600},'MAS-12').maximum,2);
  assert.equal(suite('4.34.d',{area:600},'SD-3').maximum,null);
  assert.equal(suite('4.31.1.b',{area:30000},'BA-3').loading,0);
  for (const [area,n] of [[99999,1],[100000,2],[299999,2],[300000,3],[450895,3]])
    assert.equal(suite('4.34.d',{area}).loading,n);
});

test('Exactly 10 ft qualifies, a gap of 9.99 ft does not',()=>{
  const p={near:2.5,far:7.5,front:6,neighbor1:4,neighbor2:8,gap:10};
  assert.match(check(p).Sides,/may shrink/);
  assert.match(check(p).Front,/Meets 6/);
  assert.match(check({...p,gap:9.99}).Sides,/too close/);
  assert.match(check({...p,near:2}).Sides,/another 0.5/);
  assert.match(check({...p,scope:'inside'}).Rear,/prior setback/);
  assert.match(check({...p,scope:'side'}).Sides,/directly adjoining/);
  assert.match(check({front:7}).Front,/could lower/);
});

test('Yard projections, insulation and resilience limits',()=>{
  assert.match(check({feature:'bay',height:35,proj:3.5}).Projection,/Within/);
  assert.match(check({feature:'bay',height:36,proj:3.5}).Projection,/confirm/);
  assert.match(check({feature:'bay',height:36,above:'yes',proj:3.51}).Projection,/Exceeds/);
  assert.match(check({feature:'insulation',pre:'yes',loss:8,intrusion:8,finish:3}).Insulation,/Meets/);
  assert.match(check({feature:'insulation',pre:'yes',loss:8,intrusion:8.1,finish:3}).Insulation,/Outside/);
  assert.match(check({feature:'flood',open:'yes',proj:12,rise:6,ltfe:6}).Resilience,/Meets/);
  assert.match(check({feature:'flood',open:'yes',proj:12.1,rise:6,ltfe:6}).Resilience,/Check/);
});
const {panels,occupancy}=require('./procedures.js');

test('Public notice panels, inclusive dimensions and ambiguous increments',()=>{
  const x={frontage:200,count:1,width:24,height:18,type:12,offset:20,days:14};
  assert.match(panels(x)[0],/meet these/);
  assert.match(panels({...x,frontage:201})[0],/remaining fraction/);
  assert.match(panels({...x,frontage:700})[0],/at least 2/);
  assert.match(panels({...x,frontage:1200,count:3})[0],/meet these/);
  assert.equal(panels({...x,width:15,type:11,offset:25,days:13}).length,4);
  assert.match(panels({...x,count:1.5})[0],/whole/);
});

test('Occupancy change and nonconforming substitutions',()=>{
  const input={change:'nonconforming',permit:'yes',enlarge:'no',other:'no',substitute:'same'};
  assert.match(occupancy(input).join(' '),/discretionary/);
  assert.match(occupancy({...input,enlarge:'yes'}).join(' '),/outside/);
  assert.match(occupancy({...input,other:''}).join(' '),/Verify/);
  assert.match(occupancy({...input,permit:'no'}).join(' '),/Apply before/);
  assert.match(occupancy({change:'uncertain'})[0],/unresolved/);
});
