import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { drawGround } from "./ground.js";
import { blockFinish, crossingView } from "./walk-paving.mjs";
import { pointViewLink } from "./links.mjs";
import { rampGrades, rampGradeSteps } from "./ramp-grades.mjs";
import { drawTactile } from "./tactile.mjs";
import { createTerrain, drapeGround } from "./terrain.js";
import { signGeometry, stopTransforms } from "./approach-signs.mjs";
import signs from "../walk/approach-signs.json" with { type: "json" };
import panels from "../walk/tactile.json" with { type: "json" };
import elevation from "../data/terrain.json" with { type: "json" };

const read = file => JSON.parse(gunzipSync(readFileSync(new URL("../" + file, import.meta.url))));
const streets = read("walk/streets.json.gz");
const data = read("walk/sidewalks.json.gz"), paint = read("walk/neighborhood-paint.json.gz");
const material = new T.MeshStandardMaterial({ side: T.DoubleSide });
const mats = Object.fromEntries(["walk","pave","grass","solid"].map(k=>[k,{mat:material,w:5,h:5}]));
function block(x, y, detail) {
  const g = new T.Group();
  const finish = detail ? blockFinish(streets,data,paint,x,y,false) : null;
  drawGround(g,streets,[],x,y,mats,null,false,false,false,undefined,finish);
  if (detail) {
    drawTactile(g,x,y);
    rampGrades(g,x,y);
  }
  return g;
}
const sidewalk = "Sidewalks and footpaths", curb = "Curbs, paint and water";
const close = (x,y,e=.001) => assert.ok(Math.abs(x-y)<e, x+" vs "+y);
function level(mesh,x,y) {
  const ray = new T.Raycaster(new T.Vector3(x,500,-y), new T.Vector3(0,-1,0));
  return ray.intersectObject(mesh)[0]?.point.y;
}

test("Pinned sidewalk pieces, including otherwise unknown types, retain their source rows", () => {
  assert.equal(data.labels.length,streets.walks.length);
  const counts = [0,0,0,0];
  for (const [row,kind,angle] of data.labels) {
    assert.ok(row >= 1 && row <= 17085 && Number.isInteger(row));
    assert.ok(angle === null || Math.abs(angle) <= 157080);
    counts[kind]++;
  }
  assert.deepEqual(counts,[121,3405,1767,503]);
  const mismatch = blockFinish({walks:[]},data,null,0,0,false);
  assert.deepEqual(mismatch.labels,[]);
  assert.deepEqual(mismatch.wells,[]);
  assert.ok(!mismatch.paired);
  const grid = new Map(read("grid/core.json.gz").rows.filter(r=>r[1]==="wet_manholes" &&
    r[0]==="manhole" && r[4].startsWith("In service.")).map(r=>[r[2],r[8][0]]));
  assert.equal(data.lids.length,6585);
  for (const [x,y,id] of data.lids) assert.deepEqual(grid.get(id),[x,y]);
});

test("a dense sidewalk can pause before replacing the mesh and resume with the same ramp", () => {
  const geo = new T.PlaneGeometry(60,60,32,32).rotateX(-Math.PI/2).translate(0,.39,0);
  geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3));
  const panel = [[1,0,0,0], [2,46,0,0]];
  const group = new T.Group();
  const mesh = new T.Mesh(geo,material);
  mesh.name = sidewalk;
  group.add(mesh);
  const original = geo.index;
  const interrupted = rampGradeSteps(group,0,0,panel);
  assert.equal(interrupted.next().done,false);
  interrupted.return();
  assert.equal(geo.index,original);
  const reference = group.clone();
  reference.children[0].geometry = geo.clone();
  rampGrades(reference,0,0,panel);
  const pauses = [...rampGradeSteps(group,0,0,panel)];
  assert.ok(pauses.length > 3);
  assert.notEqual(geo.index,original);
  const expected = reference.children[0].geometry;
  assert.deepEqual(geo.index.array,expected.index.array);
  for (const k of ["position","color","normal","uv"])
    assert.deepEqual(geo.attributes[k].array,expected.attributes[k].array);
  geo.dispose();
  expected.dispose();
});

test("A ramp cuts across long triangles without daylight, overlaps or moving the road", () => {
  const group = new T.Group();
  for (const [name,h] of [[sidewalk,.39],["Ground and verges",.31],["Roads, parking and driveways",0]]) {
    const g = new T.PlaneGeometry(80,80).rotateX(-Math.PI/2).translate(0,h,0);
    g.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(12).fill(1),3));
    const mesh = new T.Mesh(g,material);
    mesh.name = name;
    group.add(mesh);
  }
  rampGrades(group,0,0,[[1,0,0,0],[2,46,0,0]]);
  const [top,lawn,road] = group.children;
  for (let x=-8; x<13; x+=.37) for (let y=-5; y<5; y+=.41) {
    const cut = a => .37*Math.max(0,Math.min(1,(5.35-Math.abs(x-a))/3.25,(3.55-y)/4.7,(y+3.3)/.55));
    const lower = Math.max(cut(0),cut(4.6));
    close(level(top,x,y),.39-lower);
    close(level(lawn,x,y),.31-lower);
    close(level(road,x,y),0);
  }
});

test("Hampshire plate, slope and curb stay together with or without terrain", () => {
  const g = block(3532,-2085,true);
  const [,e,n,theta] = panels.find(p=>p[0]===680);
  const u=Math.cos(theta/1000), v=Math.sin(theta/1000);
  const terrain=createTerrain(elevation);
  const top = g.getObjectByName(sidewalk), edge = g.getObjectByName(curb);
  const plate = g.getObjectByName("Illustrative cast iron warning panels");
  for (const hilly of [false,true]) {
    if (hilly) drapeGround(g,terrain,3532,-2085);
    const walk = top.geometry.attributes;
    assert.ok(walk.pavingType.array.includes(1) && walk.pavingType.array.includes(4));
    assert.equal(walk.pavingType.count,walk.position.count);
    for (const mesh of [top,edge,plate]) {
      const geo = mesh.geometry;
      assert.ok(geo.index.array.every(i=>i < geo.attributes.position.count));
      for (const attr of Object.values(geo.attributes)) assert.ok(attr.array.every(Number.isFinite));
    }
    const ax = e/10 + v*1.5, ay = n/10 - u*1.5;
    close(level(edge,ax,ay) - (hilly ? terrain.elevationAt(ax,ay) : 0), .429-.37);
    for (const t of [-.85,0,.86,3.65]) {
      const x=e/10-v*t,y=n/10+u*t;
      const base=hilly ? terrain.elevationAt(x,y) : 0;
      const surface=level(top,x,y);
      close(surface-base,.39-.37*Math.max(0,(3.55-t)/4.7));
      if (t<1) close(level(plate,x,y)-surface,.017);
    }
  }
});

test("City detail is stable on return and stays out of the base view", () => {
  const first = block(-3372,-829,true);
  const saved = first.getObjectByName(sidewalk).geometry.attributes;
  assert.ok(saved.pavingType.array.includes(2));
  const base = block(-3372,-829,false);
  assert.equal(base.getObjectByName(sidewalk).geometry.attributes.pavingType, undefined);
  assert.equal(base.getObjectByName("Illustrative cast iron warning panels"), undefined);
  assert.equal(base.getObjectByName(curb).geometry.attributes.uv.array.includes(2),false);
  const again = block(-3372,-829,true).getObjectByName(sidewalk).geometry.attributes;
  for (const key in saved) assert.deepEqual(again[key].array,saved[key].array);
});

test("Sign faces point up the recorded approach and sit seven feet above the sidewalk", () => {
  const g=signGeometry(), pos=g.attributes.position;
  close(pos.getY(0)-pos.getY(4),2.5);
  close(pos.getY(4),7.39);
  assert.ok(g.attributes.normal.getZ(0)>.999);
  assert.ok(g.attributes.normal.getZ(8)<-.999);
  for (const [kind,x,y,angle] of signs.signs) {
    assert.equal(kind,"stop");
    const m = stopTransforms(x/10,y/10).find(m=>m.elements[12]===x/10 && m.elements[14]===-y/10);
    const front = new T.Vector3(0,0,1).transformDirection(m);
    close(front.x,Math.cos(angle));
    close(front.z,-Math.sin(angle));
  }
  assert.equal(stopTransforms(95000,90000).length,0);
});

test("Crossing cameras retain geometry and rooftop settings", () => {
  for (const key of ["ash","prospect","antrim","berkshire","central","cambridge","norfolk"]) {
    const {x,y,yaw,tilt,focus}=crossingView(key);
    assert.ok([x,y,yaw,tilt,...focus].every(Number.isFinite));
    assert.equal(pointViewLink("#crossing="+key,{roof:true,plain:true}),"#crossing="+key+"~roof~geometry");
  }
  assert.equal(crossingView("constructor"),undefined);
});
