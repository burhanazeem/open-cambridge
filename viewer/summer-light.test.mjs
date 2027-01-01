import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { tileAt, unpack } from "./summer-light.mjs";
import { streetContact } from "./street-contact.mjs";
import { graphicsMode } from "./summer-preview.mjs";
import { performanceBudget } from "./summer-performance.mjs";
const file = name => readFileSync(new URL("../walk/summer/" + name, import.meta.url));

test("Walk defaults to High and respects a saved choice or an explicit link", () => {
  const path = {pathname: "/open-cambridge/walk.html"};
  assert.equal(graphicsMode(path, () => null), "full");
  assert.equal(graphicsMode(path, () => "standard"), "standard");
  assert.equal(graphicsMode({...path, search:"?summer=1"}, () => "standard"), "full");
  assert.equal(graphicsMode({...path, search:"?summer=0"}), "standard");
  assert.equal(graphicsMode({pathname:"/circuit.html"}), "standard");
});

test("Auto ignores idle time and recovers only after three fast windows", () => {
  const auto = performanceBudget();
  let t = 0;
  function sample(dt) {
    for (let i=0;i<=60;i++) auto.sample(t+=dt,true);
  }
  sample(300);
  assert.equal(auto.tier,1);
  auto.sample(t,false);
  sample(40);
  assert.equal(auto.tier,0);
  sample(16); sample(16);
  assert.equal(auto.tier,0);
  sample(16);
  assert.equal(auto.tier,1);
});

test("A light tile works with and without HTTP decompression", async () => {
  const a = file("4-2.bin");
  const data = await unpack(new Response(a));
  assert.deepEqual(await unpack(new Response(data)), data);
  await assert.rejects(unpack(new Response(a.subarray(0,4))));
  assert.equal(tileAt(-14337,0),null);
});

test("Every lighting tile overlaps its neighbors with identical probe values", () => {
  const coverage = JSON.parse(file("coverage.json"));
  assert.equal(Object.values(coverage.cells).reduce((a,b)=>a+b), coverage.primary);
  const row = 320*4;
  const above = [];
  for (let y=0; y<7; y++) {
    let left;
    for (let x=0; x<9; x++) {
      const key = tileAt(x*3072-14336, y*3072-9600).key;
      assert.equal(key,x+"-"+y);
      const d = gunzipSync(file(key+".bin"));
      assert.equal(d.length,320*320*72);
      for (let z=0; z<18; z++) {
        const p = z*320*row;
        if (y) assert.ok(above[x].subarray(p+256*row,p+320*row).equals(d.subarray(p,p+64*row)),key);
        if (x) for (let r=p;r<p+320*row;r+=row)
          assert.ok(left.subarray(r+256*4,r+row).equals(d.subarray(r,r+64*4)),key);
      }
      above[x] = left = d;
    }
  }
});

test("High backs off supersampling on a busy GPU without dropping reflections", () => {
  const high = performanceBudget("full");
  const ratio = () => high.ratio(1280,720,2);
  const first = ratio();
  assert.ok(first > 1.5 && first < 2);
  for(let i=0;i<=60;i++)high.sample(40*i,true);
  assert.ok(ratio() < first && ratio() >= 1.4);
  assert.equal(high.tier,2);
  for(let i=0;i<183;i++)high.sample(2420+16*i,true);
  assert.equal(ratio(),first);
  assert.equal(graphicsMode({pathname:"/walk.html",search:"?quality=standard"}), "standard");
});

import { lightPhase, summerLight } from "./summer-light.mjs";
import { PerspectiveCamera } from "three";

test("Dawn, low sun, dusk and midnight follow the running clock", () => {
  assert.equal(lightPhase("day"),null);
  const phase = (x,y,nightFactor=0) => lightPhase("time",{offset:[x,y,-.1],nightFactor});
  assert.ok(phase(1,.1).x>.9 && phase(-1,.1).x<.1);
  assert.ok(phase(1,.08).z > phase(1,.52).z);
  assert.ok(Math.abs(phase(.0001,1).x-phase(-.0001,1).x)<.001);
  assert.equal(phase(0,-1,1).w,0);
  assert.equal(phase(0,-1,1).y,1);
  assert.ok(lightPhase("blueHourEmber").y>.5);
  assert.deepEqual(lightPhase("lateNight").toArray(), [0,1,0,0], "lamp bounce alone");
});

test("Changing family on the same block never applies a stale light volume", async t => {
  const seen=[];
  t.mock.method(globalThis,"fetch",async url=>{
    const path=url.split("?")[0];
    seen.push(path);
    return new Response(readFileSync(new URL("../"+path,import.meta.url)));
  });
  let notify;
  const field=summerLight(()=>notify());
  const camera=new PerspectiveCamera();
  for(const key of ["day","morning","day"]) {
    const ready=new Promise(r=>notify=r);
    field.update(camera,true,key);
    await ready;
    assert.ok(field.update(camera,true,key));
    assert.equal(field.uniforms.twilight.value,Number(key==="morning"));
    if (key==="morning") {
      assert.ok(field.update(camera,true,"golden"));
      assert.ok(field.update(camera,true,"lateNight"), "reuse the existing light volume");
    }
  }
  assert.deepEqual(seen,["walk/summer/4-3.bin","walk/twilight/4-3.bin"]);
});

test("The five planes of the six-foot field agree across all seams", () => {
  const row=640*4, above=[];
  for(let y=0;y<7;y++){
    let left;
    for(let x=0;x<9;x++){
      const d=gunzipSync(file("../twilight/"+x+"-"+y+".bin"));
      assert.equal(d.length,640*640*20);
      for(let z=0;z<5;z++){
        const p=z*640*row;
        if(y)assert.ok(above[x].subarray(p+512*row,p+640*row).equals(d.subarray(p,p+128*row)));
        if(x)for(let r=p;r<p+640*row;r+=row)
          assert.ok(left.subarray(r+512*4,r+row).equals(d.subarray(r,r+128*4)));
      }
      above[x]=left=d;
    }
  }
});

// These tests use steady clocks and deliberately late responses. Only the
// requested light field may change, including after a rapid return.
test("Building work can prepare a light tile without changing the current view", async t => {
  const requests=[];
  t.mock.method(globalThis,"fetch",async (url,{signal})=>{
    requests.push({url,signal});
    return new Response(new Uint8Array(320*320*72));
  });
  let refresh;
  const field=summerLight(()=>refresh());
  const camera=new PerspectiveCamera();
  const ready=new Promise(resolve=>refresh=resolve);
  field.prepare(0,0);
  field.prepare(0,0);
  await ready;
  const {lightReady,neighborhood}=field.uniforms;
  assert.equal(neighborhood.value,null);
  assert.equal(requests.length,1);
  assert.ok(field.update(camera,true));
  assert.equal(lightReady.value,1);
  const first=neighborhood.value;
  let disposed=0;
  first.addEventListener("dispose",()=>disposed++);
  // A stale preparation may finish, but never reaches a different camera.
  const waiting=new Promise(resolve=>refresh=resolve);
  field.prepare(4000,0);
  await waiting;
  assert.equal(neighborhood.value,first);
  assert.ok(field.update(camera,true));
  assert.ok(requests[1].signal.aborted);
  assert.equal(neighborhood.value,first);
  assert.equal(disposed,0);
  field.prepare(4000,0);
  field.update(camera,false);
  assert.ok(requests[2].signal.aborted);
  assert.equal(lightReady.value,0);
  assert.equal(field.settling,false);
  first.dispose();
});

test("A late light blends in, but walking across overlapping tiles keeps the light steady", async t => {
  let now=100;
  t.mock.method(performance,"now",()=>now);
  t.mock.method(globalThis,"fetch",async ()=>new Response(new Uint8Array(320*320*72)));
  let refresh;
  const field=summerLight(()=>refresh());
  const camera=new PerspectiveCamera();
  const ready=new Promise(resolve=>refresh=resolve);
  const weight=field.uniforms.lightReady;
  field.update(camera,true);
  assert.equal(field.settling,false);
  assert.equal(weight.value,0);
  await ready;
  now+=500;
  for(let i=0;i<16;i++) {
    const previous=weight.value;
    field.update(camera,true);
    assert.ok(weight.value>=previous && weight.value<=previous+.15);
    assert.equal(field.settling,weight.value<1);
    now+=16;
  }
  assert.equal(weight.value,1);
  // Start of tile 5 is 1024. The light from tile 4 still covers the seam.
  camera.position.x=1100;
  const next=new Promise(resolve=>refresh=resolve);
  assert.ok(!field.update(camera,true));
  assert.equal(weight.value,1);
  await next;
  assert.ok(field.update(camera,true));
  assert.equal(weight.value,1);
  assert.equal(field.settling,false);
  field.uniforms.neighborhood.value.dispose();
});

test("A cancelled daylight response cannot overwrite a newer twilight request", async t => {
  const tasks=[];
  t.mock.method(globalThis,"fetch",(url,{signal})=>new Promise(resolve=>{
    tasks.push({signal, deliver:bytes=>resolve(new Response(new Uint8Array(bytes)))});
  }));
  let done, paints=0;
  const nextPaint=new Promise(resolve=>done=resolve);
  const field=summerLight(()=>{ paints++; done(); });
  const camera=new PerspectiveCamera();
  field.prepare(0,0);
  field.prepare(0,0,"morning");
  assert.ok(tasks[0].signal.aborted);
  tasks[1].deliver(640*640*20);
  await nextPaint;
  assert.ok(field.update(camera,true,"morning"));
  const current=field.uniforms.neighborhood.value;
  tasks[0].deliver(320*320*72);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(field.update(camera,true,"golden"));
  assert.equal(field.uniforms.neighborhood.value,current);
  assert.equal(field.uniforms.twilight.value,1);
  assert.equal(field.uniforms.lightReady.value,1);
  assert.equal(paints,1);
  current.dispose();
});

test("Only a view with a light field installs the field shader and its uniforms", () => {
  const scene={}, camera=new PerspectiveCamera();
  let material;
  const renderer={
    getDrawingBufferSize: v=>v.set(780,1688),
    getPixelRatio: ()=>2,
    getRenderTarget: ()=>null,
    setRenderTarget() {},
    render(obj) { if (obj!==scene) material=obj.material; },
  };
  for (const summer of [null, summerLight(()=>{})]) {
    const pass=streetContact(renderer,{summer});
    pass.draw(scene,camera);
    if (summer) {
      assert.match(material.fragmentShader,/col=afternoonLight\(col,P\);/);
      assert.match(material.fragmentShader,/vec3 afternoonLight\(/);
      assert.equal(material.uniforms.lightReady,summer.uniforms.lightReady);
    } else {
      assert.doesNotMatch(material.fragmentShader,/afternoonLight/);
      assert.equal(material.uniforms.lightReady,undefined);
    }
    pass.dispose();
  }
});
