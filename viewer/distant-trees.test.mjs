import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { aerialCoverage } from "./summer-canopy.mjs";
import { farCitySteps } from "./far-city.mjs";
import { finishNow } from "./slices.mjs";

test("one distant crown batch per tile, measured spreads and stems seated at grade", () => {
  for (const compact of [false,true]) {
    const trees = [[501,802,14],[721,992,20]];
    const group = new T.Group();
    const row = [125,48,12,25,28,26,22,29,22,28,31,14,16,20,18,13,8];
    const city = finishNow(farCitySteps({
      buildings:[], trees, terrain:{elevationAt:()=>7}, group, compact, from:[0,0], summer:true,
      describeTree: p => p===trees[0] ? [0,0,0,0,"rounded",0,{seed:13,row}] : [],
    }));
    assert.equal(group.children.length,1);
    const mesh = group.children[0];
    assert.equal(mesh.count,2);
    assert.ok(mesh.geometry.index.count/3 <= (compact ? 20 : 30));
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    const pose = new T.Matrix4();
    for (let i=0; i<trees.length; i++) {
      mesh.getMatrixAt(i,pose);
      const [x,h,z] = pose.elements.slice(12,15);
      const r = mesh.geometry.attributes.crownRoot.getX(i);
      assert.ok(Math.abs(h + r*pose.elements[5] - 7) < .001);
      assert.ok(Math.abs(x-trees[i][0]/10)<.001 && Math.abs(z+trees[i][1]/10)<.001);
      if (!i) assert.ok(Math.abs(h+pose.elements[5]-55)<.001);
    }
    const shader = {...T.ShaderLib.lambert, uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/attribute float crownRoot/);
    assert.match(shader.fragmentShader,/normal \*= faceDirection/);
    assert.ok(mesh.material.map.generateMipmaps);
    const data = mesh.material.map.image.data;
    assert.equal(data[3],0);
    assert.equal(data[(64*128+64)*4+3],255);
    city.tint(0xffb060);
    assert.equal(mesh.material.color.getHex(),0xffb060);
  }
});

test("all six branching forms have eight side, oblique, high and aerial views", async () => {
  const { readFileSync } = await import("node:fs");
  const { inflateSync } = await import("node:zlib");
  const bytes = readFileSync(new URL("../walk/summer-crowns.png",import.meta.url));
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  assert.deepEqual([width,height],[640,1920]);
  const compressed = [];
  for (let i=8; i<bytes.length;) {
    const length = bytes.readUInt32BE(i);
    if (bytes.toString("ascii",i+4,i+8)==="IDAT")
      compressed.push(bytes.subarray(i+8,i+8+length));
    i += length+12;
  }
  const raw = inflateSync(Buffer.concat(compressed));
  const cell = 80;
  for (let species=0; species<6; species++) {
    const views = new Set();
    for (let r=0; r<4; r++) for (let c=0; c<8; c++) {
      let count=0, hash=1;
      for (let y=0; y<cell; y++) {
        const start = ((species*4+r)*cell+y)*(width+1)+c*cell+1;
        for (let x=0; x<cell; x++) {
          const value = raw[start+x];
          const alpha = value >> 5;
          if (alpha>=2) count++;
          if (x<2 || y<2 || x>=cell-2 || y>=cell-2) assert.equal(alpha,0);
          hash = Math.imul(31,hash)+value;
        }
      }
      views.add(hash);
      assert.ok(count>850 && count<5000);
    }
    assert.equal(views.size,32);
  }
});

test("far crowns match inventory families and fade on the street canopy's bands", () => {
  const labels = ["rounded","vase","spreading","cone","airy","compact"];
  for (const compact of [false,true]) {
    const group = new T.Group();
    finishNow(farCitySteps({
      trees:labels.map((_,i)=>[100*i,100,10]), buildings:[], from:[0,0],
      describeTree: tree => [0,0,0,0,labels[tree[0]/100]], summer:true,
      terrain:{elevationAt:()=>0}, group,compact,
    }));
    const [mesh] = group.children;
    assert.deepEqual([...mesh.geometry.attributes.crownType.array],[0,1,2,3,4,5]);
    assert.equal(mesh.geometry.index.count,18);
    const shader = {...T.ShaderLib.lambert, uniforms:{}};
    mesh.material.onBeforeCompile(shader);
    assert.deepEqual(shader.uniforms.reach.value.toArray(),compact ? [555,730] : [720,1050]);
    assert.match(shader.vertexShader,/atan\(v.x,v.z\)/);
    assert.match(shader.fragmentShader,/mix\(mix\(a,b,f.x\),mix\(c,d,f.x\),f.y\)/);
    assert.match(shader.fragmentShader,/grain >= vCrownView.w/);
    assert.ok(shader.vertexShader.includes(aerialCoverage));
    assert.equal(shader.uniforms.crownAtlas.value,mesh.material.map);
  }
});

test("the first summer tile requests its crown views before shader compilation", t => {
  const original = globalThis.document;
  globalThis.document = {};
  t.after(() => {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  });
  const calls = [], atlas = new T.Texture();
  t.mock.method(T.TextureLoader.prototype, "load", url => {
    calls.push(url);
    return atlas;
  });
  for (const summer of [false, true, true]) {
    const group = new T.Group();
    finishNow(farCitySteps({
      buildings: [], trees: [[501,802,14]], group, summer,
      terrain: { elevationAt: () => 0 }, from: [0,0],
    }));
    assert.equal(calls.length, Number(summer));
    if (!summer) continue;
    assert.match(calls[0], /summer-crowns\.png$/);
    const material = group.children[0].material;
    assert.ok(material.map.image.data.length, "the local leaf texture is ready throughout loading");
    const shader = { ...T.ShaderLib.lambert, uniforms: {} };
    material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.crownAtlas.value, atlas);
    assert.equal(atlas.colorSpace, T.NoColorSpace);
    assert.equal(calls.length, 1);
  }
});
