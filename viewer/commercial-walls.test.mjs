import * as T from "three";
import { test } from "node:test";
import assert from "node:assert/strict";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { commercialWalls } from "./commercial-walls.mjs";
import { frontageStyle } from "./frontage.js";
import { OFFICE, SHOP } from "./rooms.js";

const mats = { solid:{mat:new T.MeshLambertMaterial()}, glass:{mat:new T.MeshLambertMaterial()} };
const streets = { paths:[["Main St",[-1000,-200,4000,-200]]] };
const wing = (x, X) => [[x,0,X,0,X,650,x,650]];
function tower(kind, wall="glass", row=125, polys=[wing(0,1200)]) {
  const b = ["test",108,"BLDG",polys,row,[[1,100]],null,[wall,"",9,1999]];
  b.business={kind};
  b.address="215 Main St";
  return b;
}
function build(batch,b,{distance=12,roads=streets,shape=fallback(b)}={}) {
  const {faces,levels} = wallPlanes(shape,dimensions(shape),b[7][2],null,null,()=>{});
  return batch.building(b,faces,levels,frontageStyle(b,b[7][0]),distance,roads);
}
function draw(b,options) {
  const group=new T.Group(), batch=commercialWalls(group,mats,{eye:options?.eye || [60,-12]});
  const counts=build(batch,b,options);
  batch.flush();
  return {counts,meshes:group.children};
}

test("Commercial curtain walls batch relief and room glazing by row without changing source geometry", () => {
  const group=new T.Group(), batch=commercialWalls(group,mats);
  const b=tower("office"), shape=fallback(b), raw=structuredClone(shape);
  const office=build(batch,b,{shape});
  assert.deepEqual(shape,raw);
  assert.ok(office.piers>8 && office.bands>16 && office.panes>8);
  assert.equal(office.doors,1);
  assert.equal(office.canopies,1);
  const shop=build(batch,tower("retail","brick",126));
  batch.flush();
  assert.equal(group.children.length,2);
  for (const mesh of group.children) {
    assert.ok(mesh.isInstancedMesh && mesh.userData.commercialWalls);
    assert.equal(mesh.userData.instances.length,mesh.count);
    assert.deepEqual([...new Set(mesh.userData.instances)],[125,126]);
    assert.ok(mesh.boundingSphere.radius>0);
    for (let i=0; i<mesh.count; i++) {
      const m=new T.Matrix4();
      mesh.getMatrixAt(i,m);
      assert.ok(m.determinant()>0);
      assert.ok(m.elements[13]-m.elements[5]/2>=0);
      assert.ok(m.elements[13]+m.elements[5]/2<=b[1]);
    }
  }
  const glass=group.getObjectByName("Glazing");
  assert.equal(glass.count,office.panes+shop.panes);
  const {room,pane}=glass.geometry.attributes;
  assert.equal(room.count,glass.count);
  assert.equal(pane.count,glass.count);
  for(let i=0;i<glass.count;i++) {
    assert.equal(room.getW(i),i<office.panes ? OFFICE : SHOP);
    assert.ok(room.getX(i)>pane.getZ(i) && room.getY(i)>pane.getW(i));
  }
});

test("A portal needs dominant parcel support, an address-facing wall and a clear landing", () => {
  const b=tower("hotel");
  const path={paths:streets.paths,roads:[[[0,-20,1200,-20,1200,-5,0,-5]]]};
  assert.equal(draw(b,{roads:path}).counts.doors,0);
  b.address="218 Side St";
  assert.equal(draw(b).counts.doors,0);
  b.address="218 Main St";
  b[5]=[[1,60],[2,40]];
  assert.equal(draw(b).counts.doors,0);
  b[5]=[[1,100]];
  const tight={paths:streets.paths,roads:[[[0,-35,1200,-35,1200,-16,0,-16]]]};
  const {counts}=draw(b,{roads:tight});
  assert.equal(counts.doors,1);
  assert.equal(counts.canopies,0);
});

test("Co-planar wings keep a passage through every level and outward-facing panes", () => {
  const b=tower("lab","metal",102,[wing(0,400),wing(800,1200)]);
  const {counts,meshes}=draw(b);
  assert.equal(counts.doors,1);
  let fronts=0;
  for(const mesh of meshes) for(let i=0;i<mesh.count;i++) {
    const m=new T.Matrix4();
    mesh.getMatrixAt(i,m);
    const e=m.elements;
    if (e[10]<=0 || e[14]<=0) continue;
    assert.ok(e[12]+e[0]/2<=40 || e[12]-e[0]/2>=80);
    if(mesh.name==="Glazing") fronts++;
  }
  assert.ok(fronts>=8);
});

test("Keep large shells separate from dedicated frontage and retain tower relief at a distance", () => {
  const b=tower("lab","metal");
  assert.equal(draw(b,{distance:190}).counts,null);
  const near=draw(b).counts, far=draw(b,{eye:[60,-180],distance:180}).counts;
  assert.ok(far.piers>0 && near.panes>far.panes && far.bands>0);
  const garage=draw(tower("garage","concrete")).counts;
  assert.ok(garage.screens>0 && !garage.doors && !garage.panes);
  const factory=draw(tower("industrial","brick")).counts;
  assert.ok(factory.screens>0 && factory.panes>0);
  b.detailed=true;
  assert.equal(draw(b).meshes.length,0);
  b.detailed=false;
  delete b.business;
  assert.equal(draw(b).counts,null);
});
