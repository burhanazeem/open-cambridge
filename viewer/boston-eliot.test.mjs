import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { bostonSteps } from "./boston.mjs";
import { eliotBank } from "./boston-eliot.mjs";
import { drawStreets, streetIndex } from "./boston-streets.mjs";
import { eliot, tunnels } from "./eliot-bridge.mjs";
import { finishNow } from "./slices.mjs";

const read = name => JSON.parse(gunzipSync(readFileSync(new URL("../walk/"+name+".json.gz",import.meta.url))));
const data = read("boston"), streets = read("boston-streets");
const city = finishNow(bostonSteps({ data,detailed:false }));

test("Eliot refines only the bank, retaining the survey and horizontal extent", () => {
  const points = data.points.slice(), tris = data.tris.slice();
  const graded = eliotBank(data);
  assert.deepEqual(data.tris,tris);
  assert.deepEqual(data.points,points);
  function area({points:p,tris:t}) {
    let total = 0;
    for (let i=0;i<t.length;i+=3) {
      const a=t[i]*3, b=t[i+1]*3, c=t[i+2]*3;
      const twice = (p[b]-p[a])*(p[c+1]-p[a+1]) - (p[c]-p[a])*(p[b+1]-p[a+1]);
      if (a>=points.length) assert.ok(twice>0);
      total += twice;
    }
    return total*.5;
  }
  assert.ok(Math.abs(area(graded)-area(data))<.025);
  assert.ok(graded.tris.length < tris.length+1500);
  const [x,y] = eliot.place((tunnels[0].a+tunnels[0].b)/2,15);
  assert.ok(city.groundAt(x,y)<tunnels[0].foot);
});

test("pavement and walks meet the Boston deck at the rendered height", () => {
  const land = city.group.getObjectByName("Boston ground"), {from} = eliot;
  for (const o of [-19,1.4,16.5,33.4,54]) {
    const target = eliot.deckLevel(from) + (o< -13 || o>49.5 ? .5 : -.05);
    assert.ok(Math.abs(city.groundAt(...eliot.place(from,o))-target)<.001);
    let height = target;
    for (let d=0; d<150; d+=10) {
      const [x,y] = eliot.place(from-d,o);
      const ray = new T.Raycaster(new T.Vector3(x,100,-y),new T.Vector3(0,-1,0));
      const hits = [];
      T.Mesh.prototype.raycast.call(land,ray,hits);
      assert.ok(hits.length>0);
      assert.ok(Math.abs(hits[0].point.y-city.groundAt(x,y))<.001);
      assert.ok(Math.abs(height-city.groundAt(x,y))<.5);
      height=city.groundAt(x,y);
    }
  }
});

test("both directions continue off the deck and the two short ramps have one lane", () => {
  const {roads} = streets;
  for (const [w,x,y] of [[29,-5391,-2127],[32,-5374,-2155],[19,-5323,-2125],[18,-4874,-2334]]) {
    const row = roads.find(r=>r[0]===w && r[2]===(w>20?2:1) &&
      r.some((a,j)=>j>=5 && j%2===1 && a===x && r[j+1]===y));
    assert.ok(row);
  }
});

test("athletic grounds keep the practice lawn open and protect the pole heights", () => {
  const {grounds} = streets;
  const tennis = grounds.filter(([ink])=>ink==="#406b91" || ink==="#5e8091");
  assert.equal(tennis.length,18);
  assert.equal(grounds.filter(([ink,w])=>ink==="#305d42" && !w).length,2);
  for (const [ink,w,...xy] of grounds) {
    assert.match(ink,/^#[0-9a-f]{6}$/);
    assert.ok(w>=0 && xy.length>=(w?4:6) && xy.length%2===0);
    assert.ok(xy.every(Number.isFinite));
  }
  for (const [x,y] of [[-4650,-2250],[-4471,-2280],[-4676,-2623],[-4192,-2879],[-4702,-2957]])
    assert.equal(city.roofAt(x,y),-Infinity);
  for (const [x,y,h] of [[-4092,-2742,81],[-4763,-2500,62],[-4623,-2933,41]])
    assert.equal(city.roofAt(x,y)-city.groundAt(x,y),h);
  const query = streetIndex(grounds,2);
  assert.equal(query(9200,-10300).length,0);
  const fills = [], check = (...args)=>assert.ok(args.every(Number.isFinite));
  drawStreets({
    beginPath(){},save(){},restore(){},stroke(){},transform:check,setLineDash(){},
    moveTo:check,lineTo:check,fill(){fills.push(this.fillStyle);},
  },[],[],[],query(-4192,-2879,128));
  assert.ok(fills.indexOf("#9d383d")>fills.indexOf("#527b5e"));
});
