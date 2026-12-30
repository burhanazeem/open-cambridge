import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { summerGround, summerPonds, summerWater, mirrorTravel } from "./summer-ground.mjs";
import { sidewalkStone } from "./paving-stone.mjs";
import { grassFinish } from "./memorial-lawn.mjs";
import { aerialFinish } from "./drone-ground.mjs";
import { riverWater } from "./memorial-water.mjs";
import { neighborhoodMaterials } from "./walk-paving.mjs";

test("summer detail preserves surveyed sidewalk tags and turf fields across block swaps", () => {
  const turf = new T.MeshLambertMaterial();
  turf.onBeforeCompile = grassFinish;
  const path = new T.MeshStandardMaterial();
  path.onBeforeCompile = sidewalkStone;
  const curb = new T.MeshStandardMaterial();
  const group = { userData: {paved: true}, children: [
    { name:"Ground and verges", material:turf },
    { name:"Paths below bridges", material:path },
    { name:"Curbs, paint and water", material:curb },
  ]};
  summerGround(group,true);
  const version = path.version;
  summerGround(group,true);
  assert.equal(path.version, version);
  assert.equal(curb.version, 0);
  const lamp = {...T.ShaderLib.lambert,uniforms:{}};
  turf.onBeforeCompile(lamp);
  assert.ok(lamp.uniforms.turfTile);
  assert.match(lamp.fragmentShader,/float lush/);
  const standard = {...T.ShaderLib.standard,uniforms:{}};
  path.onBeforeCompile(standard);
  assert.match(standard.vertexShader,/pvKind=pavingType;/);
  assert.match(standard.fragmentShader,/float slabWeight/);
  assert.equal(standard.fragmentShader.match(/vec2 summerFt/g).length,1);
  assert.match(standard.fragmentShader,/summerNear = 1. - smoothstep/);
});

test("both aerial sheets and local grass use one world-aligned mip field", () => {
  const aerial = {...T.ShaderLib.lambert, uniforms:{}};
  aerialFinish(aerial);
  assert.match(aerial.fragmentShader, /overheadPaving\(survey/);
  assert.match(aerial.fragmentShader, /cover.g-max\(cover.r,cover.b\)/);
  assert.match(aerial.fragmentShader, /vViewPosition \* mat3\(viewMatrix\)/);
  for (const paved of [false,true]) {
    const grass = new T.MeshLambertMaterial();
    if (paved) grass.onBeforeCompile = grassFinish;
    summerGround({userData:{paved},children:[{name:"Ground and verges",material:grass}]},false);
    const local = {...T.ShaderLib.lambert, uniforms:{}};
    grass.onBeforeCompile(local);
    assert.equal(local.uniforms.turfTile.value,aerial.uniforms.turfTile.value);
    const shader = local.fragmentShader;
    assert.equal(shader.match(/vec3 turfLean;/g).length,1);
    assert.ok(shader.indexOf("vec3 turfLean;") < shader.indexOf("turfLean ="));
    const relief = shader.indexOf("mat3(viewMatrix)*turfLean");
    assert.ok(relief > shader.indexOf("#include <normal_fragment_maps>"));
    assert.ok(relief < shader.indexOf("#include <lights_fragment_begin>"));
    for (const {fragmentShader: source} of [local,aerial]) {
      assert.equal(source.match(/uniform sampler2D turfTile;/g).length,1);
      assert.ok(source.indexOf("uniform sampler2D turfTile;") < source.indexOf("vec3 aerialTurf"));
      assert.match(source,/fwidth\(lane\)/);
      assert.match(source,/#include <lights_fragment_begin>/);
    }
  }
});

test("lawn fibres retain close contrast without a brightness jump at distant mips", () => {
  const shader = {...T.ShaderLib.lambert,uniforms:{}};
  grassFinish(shader);
  assert.doesNotMatch(shader.fragmentShader,/turfLean/);
  const {data,width,height} = shader.uniforms.turfTile.value.image;
  assert.equal(width*height,512*512);
  // The pre-existing field averaged 124 on the blade channel. Compare
  // the full tile with a box-filtered mip after one step of minification.
  for (const step of [1,2]) {
    let sum = 0, squares = 0;
    for (let y=0; y<height; y+=step) for (let x=0; x<width; x+=step) {
      const a = 4*(y*width+x), b = a+4*width;
      const value = step===1 ? data[a] : (data[a]+data[a+4]+data[b]+data[b+4])/4;
      sum += value;
      squares += value*value;
    }
    const count = width*height/(step*step);
    const mean = sum/count, contrast = Math.sqrt(squares/count-mean*mean);
    assert.ok(Math.abs(mean-124)<2);
    assert.ok(contrast > (step===1 ? 50 : 30));
  }
});

test("the asphalt scan adds local contrast without replacing AO or terrain normals", async t => {
  const requests = [];
  t.mock.method(T.TextureLoader.prototype,"load",(file,done)=>{
    requests.push(file);
    queueMicrotask(done);
    return new T.Texture();
  });
  const basic = { mat:new T.MeshStandardMaterial() };
  const {pave} = neighborhoodMaterials({walk:basic,pave:basic,curb:basic});
  const mesh = {name:"Roads, parking and driveways",material:pave.mat};
  const group = {userData:{},children:[mesh]};
  let frames=0;
  summerGround(group,false,()=>frames++);
  assert.equal(requests.length,0);
  group.userData.paved=true;
  summerGround(group,false,()=>frames++);
  summerGround(group,false,()=>frames++);
  const shader={...T.ShaderLib.standard,uniforms:{}};
  pave.mat.onBeforeCompile(shader);
  assert.equal(requests.length,2);
  assert.ok(shader.uniforms.pvBed);
  assert.equal(shader.uniforms.asphaltStrength.value,0);
  assert.match(shader.fragmentShader,/texture2D\(aoMap,vAoMapUv\)/);
  assert.match(shader.fragmentShader,/#include <normal_fragment_maps>/);
  assert.match(shader.fragmentShader,/texture2D\(asphaltSlope/);
  assert.equal(shader.fragmentShader.match(/vec3 overheadPaving/g).length,1);
  assert.match(shader.fragmentShader,/if \(overhead>0.\).*overheadPaving\(summerFt/);
  const aerial = {...T.ShaderLib.lambert,uniforms:{}};
  aerialFinish(aerial);
  assert.equal(shader.uniforms.pvBed.value,aerial.uniforms.pvBed.value);
  await Promise.resolve();
  assert.equal(shader.uniforms.asphaltStrength.value,1);
  assert.equal(frames,1);
});

test("summer ponds retain survey holes and datum without duplicating the Charles", () => {
  const lake=[[0,0, 0,600, 600,600, 600,0], [200,200, 400,200, 400,400, 200,400]];
  const charles=[[-60000,-100000, 100000,-100000, 100000,-12000, -60000,-12000]];
  const survey=[lake,charles,[[8000,0,8000,500,8100,500,8100,0]]];
  for (const bank of [true,false]) {
    const group=new T.Group();
    assert.deepEqual(summerPonds(group,survey,0,0,bank,true),bank ? [charles] : []);
    assert.equal(group.children.length,1);
    assert.equal(group.userData.pondMotion,true);
    const mesh=group.children[0];
    assert.equal(mesh.material,riverWater());
    assert.equal(mesh.geometry.index.count,24);
    assert.equal(mesh.geometry.attributes.position.count,8);
    assert.equal(mesh.geometry.attributes.position.getY(0), Math.fround(bank ? -4.5 : -.13));
  }
  const distant=new T.Group();
  summerPonds(distant,survey,2000,2000,true,true);
  assert.equal(distant.children.length,0);
  assert.equal(distant.userData.pondMotion,undefined);
});

test("the mirror uses the terrain water surface, hides both river meshes and restores renderer state", () => {
  const world=new T.Scene(), ground=new T.Group(), camera=new T.PerspectiveCamera(55,2,.1,3200);
  const dome=new T.Object3D();
  camera.position.set(1000,13,3000);
  dome.position.copy(camera.position);
  const material=riverWater();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute([
    940,2,2940, 1060,2,2940, 1060,2,3060, 940,2,3060,
  ],3));
  geometry.setIndex([0,1,2,0,2,3]);
  const river=new T.Mesh(geometry,material);
  river.name="Charles River";
  ground.add(river);
  let budget=812, frames=0;
  const initial = {}, renderer={
    shadowMap:{needsUpdate:true},
    current:initial,
    getDrawingBufferSize(v){v.set(4096,2048)},
    getRenderTarget(){return this.current},
    setRenderTarget(rt){this.current=rt},
    render(scene,eye){
      assert.equal(scene,world);
      assert.equal(eye.position.y,-9);
      assert.ok(this.current.scissorTest);
      assert.deepEqual(this.current.scissor,this.current.viewport);
      const fraction = material.uniforms.mirrorScale.value;
      assert.ok(fraction.y<.59 && fraction.y>.57);
      for (const i of [0,5]) {
        const scale = .84*camera.projectionMatrix.elements[i]/eye.projectionMatrix.elements[i];
        assert.ok(Math.abs(scale-(i===0 ? fraction.x : fraction.y))<.005);
      }
      const product = eye.projectionMatrix.clone().multiply(eye.projectionMatrixInverse);
      assert.ok(product.elements.every((v,i)=>Math.abs(v-(i%5===0 ? 1 : 0))<1e-8));
      assert.equal(material.visible,false);
      assert.equal(this.shadowMap.needsUpdate,false);
      assert.equal(this.current.width,budget);
      frames++;
      assert.deepEqual(dome.position,eye.position);
    }
  };
  const draw=enabled=>summerWater(renderer,world,camera,enabled,ground,dome);
  draw(true);
  const check=()=>{
    assert.equal(renderer.current,initial);
    assert.equal(renderer.shadowMap.needsUpdate,true);
    assert.deepEqual(dome.position,camera.position);
    assert.equal(material.visible,true);
  };
  check();
  assert.ok(material.uniforms.reflection.value>0);
  assert.ok(material.uniforms.mirrored.value.isTexture);
  assert.ok(material.uniforms.mirrorVP.value.elements.every(Number.isFinite));
  assert.deepEqual(material.uniforms.mirrorPlane.value.toArray(),[2,1]);
  summerWater(renderer,world,camera,true,ground,dome,0,34);
  assert.equal(frames,1);
  assert.equal(material.uniforms.time.value,34);
  assert.equal(material.uniforms.mirrored.value,null);
  budget=1536;
  summerWater(renderer,world,camera,true,ground,dome,2,35);
  assert.equal(frames,2);
  camera.position.x+=1;
  dome.position.copy(camera.position);
  summerWater(renderer,world,camera,true,ground,dome,2,35);
  assert.equal(frames,3);
  draw(false);
  assert.equal(material.uniforms.mirrorPlane.value.y,0);
  assert.equal(material.uniforms.reflection.value,0);
  assert.equal(material.uniforms.mirrored.value,null);
  renderer.render=()=>{throw new Error("interrupted")};
  assert.throws(()=>draw(true),/interrupted/);
  check();
});

test("Mirror reuse respects altitude and zoom and stays tight at the dock", () => {
  assert.equal(mirrorTravel(7,1),.4);
  assert.equal(mirrorTravel(175,2),1.45);
  assert.equal(mirrorTravel(175,1),2.5);
  assert.equal(mirrorTravel(400,20),.4);
});
