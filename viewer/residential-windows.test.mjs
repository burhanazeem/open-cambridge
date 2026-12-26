import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { detailBay } from "./details.js";
import { depthLimits } from "./depth.js";
import { homeWindow, joinHomeWalls, windowProfile } from "./residential-windows.mjs";
import { relief } from "./frontage.js";
import { seatBuildings } from "./terrain.js";

const wood = { kind:"wood", year:1873, style:"OLD STYLE TWO FAM", wall:"#678879",
  trim:"#f6ebdd", accent:"#543025", quality:1, front:true, levels:3, story:0,
  seed:3371, width:8.1, height:10 };

function sample(p, limit, close=true) {
  const trim = [], glass = [];
  homeWindow(p, wood.seed, (...v) => trim.push(v), (...v) => glass.push(v), limit, close);
  return { trim, glass };
}

test("residential profiles reuse the stock trim count and fit each opening", () => {
  const shapes = new Set();
  for (const kind of ["wood","brick","stone","stucco","glass","metal"]) {
    for (const [year,style] of [[1820,""],[1840,""],[1873,""],[1890,"VICTORIAN"],
      [1903,"DECKER"],[1910,"APARTMENTS"],[1930,"TUDOR"],[1935,"COLONIAL"],[2014,""]]) {
      for (let i=0; i<24; i++) {
        const p = { ...wood, year, style, kind, seed:i*39971, story:i%3,
          width:3.28+7.62*(i%11)/10, height:6+8*(i%13)/12 };
        const stock = detailBay(p,()=>{},()=>{});
        const limit = i%2 ? null : depthLimits(i%4===0);
        const {trim,glass} = sample(p,limit);
        assert.equal(trim.length,stock.boxes);
        assert.equal(glass.length,2);
        for (const [x,y,z,w,h,d,c,name] of [...trim,...glass.map(v=>[...v.slice(0,5),.01,v[5]])]) {
          if (name) shapes.add(name);
          assert.ok([x,y,z,w,h,d].every(Number.isFinite));
          assert.ok(c && w>0 && h>0 && d>0);
          assert.ok(Math.abs(x)+w/2<=p.width/2+1e-5 && y-h/2>=0 && y+h/2<=p.height+1e-5);
          assert.ok(z-d/2>=.00599 && z+d/2<=(limit?.capFt ?? .75)+1e-5);
        }
      }
    }
  }
  assert.ok(shapes.has("pediment") && shapes.has("arch") && shapes.has("shutter"));
  for (const name of shapes) {
    const g = windowProfile(name), {position,normal} = g.attributes;
    assert.ok(position.array.every(n=>Math.abs(n)<=.5));
    assert.ok(g.index.array.every(i=>i<position.count));
    assert.ok(g.index.count/3<=100);
    for (let i=0; i<normal.count; i++)
      assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5);
    assert.notEqual(g,windowProfile(name));
  }
});

test("trim finish and head line are stable across nearby rooms on one floor", () => {
  const a = sample(wood,depthLimits(false));
  const b = sample({...wood,seed:7731},depthLimits(false));
  const top = q => q.glass[0][1]+q.glass[0][4]/2;
  assert.equal(a.trim[0][6],b.trim[0][6]);
  assert.ok(Math.abs(top(a)-top(b))<1e-5);
  assert.ok(a.trim.some(v=>v[7]==="pediment"));
  assert.ok(sample({...wood,kind:"brick"},null).trim.some(v=>v[7]==="arch"));
  assert.ok(sample(wood,null,false).trim.every(v=>!v[7]));
});

function wall(offset=0) {
  const reg = {nx:0,ny:1,min:0,max:16,lo:0,hi:21,cut:21,band:10};
  const lower = [[0,0,21],[0,offset,0],[16,0,0]];
  const upper = [[0,0,21],[16,0,0],[16,0,21]];
  const triangle = pts => [pts,pts.map(p=>p[0]),{...reg}];
  return [triangle(upper),triangle(lower)];
}

test("join only complementary triangles and keep the entry's own coordinates", () => {
  const group = faces => new Map(faces.map(([p,s,r])=>[r,[[p,s]]]));
  for (const which of [0,1]) {
    const faces = wall(.001), entry = faces[which][2], planes = group(faces);
    joinHomeWalls(planes,entry);
    assert.equal(planes.size,1);
    assert.equal(planes.get(entry).length,2);
    assert.equal(faces[0][0].length,3);
  }
  for (const faces of [wall(.02),[wall()[0],wall()[0]]]) {
    const planes = group(faces);
    joinHomeWalls(planes);
    assert.equal(planes.size,2);
  }
  const faces = wall(), planes = group(faces);
  joinHomeWalls(planes,null,faces[1][2]);
  assert.equal(planes.size,2);
});

test("trim remains pickable and follows the pane base across terrain and mobile distances", () => {
  const mats = Object.fromEntries(["solid","glass","brick"].map(k=>[k,{mat:new T.MeshLambertMaterial()}]));
  const b = [0,21,"BLDG",[[[0,0,160,0,160,-150,0,-150]]],37];
  b.box = [0,-15,16,0];
  b.residential = true;
  function draw(active, mobile) {
    b.homeDetail = active;
    const group = new T.Group(), d = relief(group,mats,{mobile,eye:[8,75]});
    const count = d.building(b,wall(),2,null,wood,75);
    d.flush();
    return {count,group};
  }
  const desk = draw(true,false), phone = draw(true,true);
  assert.equal(desk.count,4);
  assert.equal(desk.count,phone.count);
  assert.ok(draw(false,false).count<desk.count);
  assert.ok(!phone.group.children.some(m=>m.userData.windowProfile));
  const pieces = desk.group.children.filter(m=>m.userData.windowProfile);
  assert.ok(pieces.length);
  const panes = desk.group.getObjectByName("Glazing");
  assert.equal(panes.count,2*desk.count);
  const origins = pieces.map(m=>m.instanceMatrix.array[13]);
  const terrain = {enabled:true,elevationAt:()=>11};
  const sites = seatBuildings(desk.group,terrain,{find:key=>key===37?b:null, mats, plain:false});
  for (const [i,m] of pieces.entries()) {
    assert.equal(m.name,"Architectural trim");
    assert.ok(m.userData.instances.every(key=>key===37));
    assert.ok(Math.abs(m.instanceMatrix.array[13]-origins[i]-sites.get(b).base)<1e-4);
  }
});
