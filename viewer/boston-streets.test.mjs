import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bostonSteps } from "./boston.mjs";
import { boylston, finish, finishPaint, lanterns, memorials } from "./boston-marathon.mjs";
import { drawStreets, offset, streetDetail, streetIndex } from "./boston-streets.mjs";
import { atFlightEdge } from "./drone.mjs";
import { createNavigator } from "./navigation.mjs";
import { finishNow } from "./slices.mjs";

const read = name => JSON.parse(gunzipSync(readFileSync(new URL("../walk/"+name+".json.gz",import.meta.url))));
const data = read("boston"), streets = read("boston-streets");
const cities = [false,true].map(detailed => finishNow(bostonSteps({data,detailed,map:new T.Texture()})));
const [city] = cities;

test("street vectors cover both bankside campuses, Back Bay and the Esplanade", () => {
  const {roads,paths,crossings} = streets;
  assert.ok(roads.length > 4000 && paths.length > 18000 && crossings.length > 2000);
  for (const [rows,start] of [[roads,5],[paths,2],[crossings,1]]) {
    for (const row of rows) {
      assert.ok(row.length >= start+4 && (row.length-start)%2 === 0);
      assert.ok(row[0] > 0 && row[0] <= 80 && row.every(Number.isFinite));
    }
  }
  assert.ok(roads.some(([w,,,,,x,y])=>x===8835 && y===-10330 && Math.abs(50-w)<=1));
  assert.ok(crossings.some(([,x,y])=>Math.hypot(x-8835,y+10330)<60));
  for (const [x,y] of [[-2595,-4060],[2100,-10270],[7800,-9950],[8060,-8470]]) {
    assert.ok(paths.some(([, ,a,b])=>Math.hypot(a-x,b-y)<250),x+","+y);
  }
});

test("adjacent texture windows agree on stroke order and offsets leave the crossings clear", () => {
  const a = [36,-1040,300,10,80], b = [30,42,80,1040,300];
  const query = streetIndex([b,a,[10,6100,6100,6150,6150]],1);
  assert.deepEqual(query(-256,200),[b,a]);
  assert.deepEqual(query(256,200),[b,a]);
  assert.deepEqual(offset([0,0,100,0],20,30,5),[20,5,70,5]);
  assert.deepEqual(offset([0,0,100,0],65,50,1),[]);
  assert.deepEqual(offset([0,0,0,0,0,10],1,2,2),[-2,1,-2,8]);
});

test("the Boylston street, lane and crossing paint is finite and drawn in the intended order", () => {
  const seen = [];
  const check = (...n) => assert.ok(n.every(Number.isFinite));
  const c = {
    save(){}, restore(){}, transform:check, beginPath(){}, moveTo:check, lineTo:check,
    setLineDash:arr=>check(...arr),
    stroke(){ seen.push(this.strokeStyle); assert.ok(this.lineWidth>0); },
  };
  const [roads,paths,crossings] = ["roads","paths","crossings"].map((k,i) =>
    streetIndex(streets[k],[5,2,1][i])(9100,-10200));
  drawStreets(c,roads,paths,crossings);
  assert.ok(seen.indexOf("#65686a")>seen.indexOf("#c6c0b5"));
  assert.ok(seen.indexOf("#648662")>seen.indexOf("#65686a"));
  assert.equal(seen.at(-1),"#efefe6");
  assert.ok(seen.length<500);
});

test("both graphics levels drape the finish and inlays on the actual terrain and protect all markers", () => {
  for (const town of cities) {
    const ground = town.group.getObjectByName("Boston ground");
    const names = ["Boston Marathon finish line","671 Boylston paving","755 Boylston paving"];
    for (const name of names) {
      const mesh = town.group.getObjectByName(name);
      assert.ok(mesh.material.polygonOffset && mesh.material.map===null);
      const p = mesh.geometry.attributes.position;
      for (let i=0; i<p.count; i+=3) {
        const ray = new T.Raycaster(new T.Vector3(p.getX(i),100,p.getZ(i)), new T.Vector3(0,-1,0));
        const hits = [];
        T.Mesh.prototype.raycast.call(ground,ray,hits);
        assert.ok(hits.length);
        assert.ok(Math.abs(p.getY(i)-hits[0].point.y-.034)<.001);
      }
    }
    assert.equal(town.roofAt(...boylston(finish,0)),-Infinity);
    for (const site of memorials) {
      const stone = boylston(site,23.6);
      const h = town.roofAt(...stone) - town.groundAt(...stone);
      assert.ok(h>4 && h<6);
      assert.equal(lanterns.length,4);
      for (const [ds,dt] of lanterns) {
        const lamp = boylston(site+ds,23.6+dt);
        assert.ok(town.roofAt(...lamp) > town.groundAt(...lamp)+12);
      }
      assert.equal(town.roofAt(...boylston(site,10)),-Infinity);
    }
    const shader = { ...T.ShaderLib.lambert, uniforms:{} };
    ground.material.onBeforeCompile(shader);
    assert.ok(shader.uniforms.streetPatch && shader.uniforms.bostonHaze);
    assert.match(shader.fragmentShader,/texture2D\(streetPatch/);
  }
});

test("a flight from the Harvard Bridge can reach the line without opening adjacent towns", () => {
  const nav = createNavigator(read("streets").paths);
  const [x,y] = boylston(finish,0);
  const start = {x:6007.3,y:-9528.2};
  let from = start, last = 0;
  for (let i=1; i<=80; i++) {
    const to = {x:start.x+(x-start.x)*i/80,y:start.y+(y-start.y)*i/80};
    const {dist} = nav.nearest(to.x,to.y);
    assert.ok(!atFlightEdge(from,to,dist,last,city));
    last = dist;
    from = to;
  }
  assert.ok(last>3000);
  assert.ok(atFlightEdge(start,from,last,0));
  assert.ok(atFlightEdge(from,{x:9000,y:-13400},last-10,last,city));
  assert.ok(atFlightEdge({x:0,y:0},{x:10,y:10},1501,1500,city));
  assert.ok(!atFlightEdge(from,start,1500,last,city));
  assert.ok(!atFlightEdge(from,start,last-10,last));
});

test("an unloaded street layer stays idle and the ground releases its own texture", () => {
  const detail = streetDetail(null,false);
  detail.update(9073,-10242);
  const shader = { ...T.ShaderLib.lambert, uniforms:{} };
  detail.finish(shader,false);
  assert.equal(shader.uniforms.streetPatch.value.image,null);
  let disposed = 0;
  for (const key of ["streetPatch","curbPatch"]) {
    shader.uniforms[key].value.addEventListener("dispose",()=>{disposed++;});
  }
  detail.dispose();
  assert.equal(disposed,2);
});

test("a low flight sharpens the curb without refreshing the whole map on each frame", t => {
  const c = {};
  for (const key of ["save","restore","transform","beginPath","moveTo","lineTo",
                    "setLineDash","stroke","resetTransform","clearRect","setTransform"]) c[key] = ()=>{};
  const previous = Object.getOwnPropertyDescriptor(globalThis,"document");
  t.after(()=>{
    if (previous) Object.defineProperty(globalThis,"document",previous);
    else delete globalThis.document;
  });
  globalThis.document = { createElement: () => ({ getContext: () => c }) };
  for (const compact of [true,false]) {
    const detail = streetDetail(null,compact);
    const shader = { ...T.ShaderLib.lambert, uniforms:{} };
    detail.finish(shader,false);
    const road = shader.uniforms.streetPatch.value, curb = shader.uniforms.curbPatch.value;
    detail.load(streets);
    detail.update(9073,-10242,350);
    assert.equal(road.image.width,compact ? 1024 : 2048);
    assert.equal(curb.image,null);
    detail.update(9073,-10242,50);
    assert.equal(curb.image.width,compact ? 512 : 1024);
    const frames = [road.version,curb.version];
    detail.update(9083,-10242,50);
    assert.deepEqual([road.version,curb.version],frames);
    detail.update(9150,-10242,50);
    assert.deepEqual([road.version,curb.version],[frames[0],frames[1]+1]);
    detail.dispose();
  }
});

test("the permanent stripe reads FINISH in blue on the yellow panel", () => {
  const words = [], layers = [], colors = [];
  finishPaint({
    beginPath(){}, arc(){}, stroke(){}, translate(){}, scale(){},
    moveTo(){}, lineTo(){}, closePath(){}, fill(){},
    save(){colors.push(this.fillStyle);},
    restore(){this.fillStyle=colors.pop();},
    fillRect(x,y,w,h){ layers.push([this.fillStyle,w,h]); },
    measureText(text){ return {width:text.length}; },
    fillText(text){ words.push([text,this.fillStyle]); },
  });
  assert.deepEqual(layers,[["#087caf",49,7],["#ffbe39",34,7]]);
  assert.deepEqual(words,[["BOSTON MARATHON","#087caf"],["FINISH","#087caf"]]);
});
