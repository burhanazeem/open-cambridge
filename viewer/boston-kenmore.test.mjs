import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { landmarks } from "./boston-landmarks.mjs";
import { finishNow } from "./slices.mjs";

const draw = detailed => {
  const walls = new T.MeshLambertMaterial();
  const group = finishNow(landmarks({ walls, groundAt: () => 10, detailed }));
  group.updateMatrixWorld();
  return group;
};
const light = draw(false), high = draw(true);

test("both graphics levels retain the measured Kenmore setbacks and the old 660 Beacon frontage", () => {
  for (const [x,y,height] of [
    [4086,-10466,96.3], [4155,-10494,108.6], [4160,-10440,123.4],
    [4134,-10442,133.7], [4142,-10444,130.8],
    [4283,-10449,93.7], [4310,-10443,93.7], // former sign site
    [4418,-10443,94.5], [4420,-10418,108.5], [4432,-10370,122.5],
  ]) {
    for (const g of [light,high]) assert.equal(g.userData.topAt(x,y),height,`${x}, ${y}`);
  }
});

test("the two 60-foot CITGO faces straddle the same frame in opposite directions", () => {
  for (const g of [light,high]) {
    const boards = g.children.filter(m => m.name === "Citgo sign");
    assert.equal(boards.length,2);
    const [a,b] = boards;
    assert.equal(a.material,b.material);
    const center = a.position.clone().lerp(b.position,.5);
    assert.ok(Math.abs(Math.hypot(center.x-4283.45,center.z-10448.95)-120)<.01);
    assert.equal(center.y+30,216.6);
    assert.ok(g.userData.topAt(center.x,-center.z)>=center.y+30);
    for (const board of boards) {
      const direction = board.getWorldDirection(new T.Vector3());
      // A rotated clone used to cross the frame and hide half the lettering.
      const offset = board.position.clone().sub(center);
      assert.ok(Math.abs(offset.length()-5.55)<.01);
      assert.ok(direction.dot(offset.normalize())>.99999);
      assert.equal(board.geometry.parameters.width,60);
      assert.equal(board.geometry.parameters.height,60);
      const up = new T.Vector3(0,1,0).applyQuaternion(board.quaternion);
      assert.ok(up.y>.99999);
    }
  }
});

test("the paired rims leave daylight between the steel ties", () => {
  for (const g of [high,light]) {
    const [a,b] = g.children.filter(m => m.name === "Citgo sign");
    const center = a.position.clone().lerp(b.position,.5);
    const side = a.getWorldDirection(new T.Vector3()).cross(new T.Vector3(0,1,0));
    const hits = rise => {
      const eye = center.clone().addScaledVector(side,-40);
      eye.y += rise;
      return new T.Raycaster(eye,side,0,80).intersectObject(g.getObjectByName("Landmark buildings"));
    };
    assert.ok(hits(0).length >= 2, "both horizontal ties");
    assert.equal(hits(1).length, 0, "gap between a tie and the diagonal brace");
    assert.ok(hits(2).length >= 2, "both diagonals");
  }
});

test("one curved WHOOP sign wraps the corner above the seventh floor", () => {
  const names = high.children.filter(m => m.name === "WHOOP");
  assert.equal(names.length,1);
  const label = names[0];
  const { position, normal } = label.geometry.attributes;
  assert.ok(position.array.every(Number.isFinite));
  const last = label.geometry.parameters.widthSegments;
  assert.ok(normal.getX(0)<-.9 && normal.getZ(last)>.9);
  // Check each end and the middle against the actual foreground walls.
  const eye = new T.Vector3(3977,161,10702);
  for (const i of [0,last/2,last]) {
    const point = label.localToWorld(new T.Vector3().fromBufferAttribute(position,i));
    assert.ok(Math.abs(point.y-122.6)<.01);
    const ray = new T.Raycaster(eye,point.clone().sub(eye).normalize(),0,point.distanceTo(eye));
    assert.equal(ray.intersectObject(high.getObjectByName("Landmark buildings")).length,0);
  }
});
