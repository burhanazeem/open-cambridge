import assert from "node:assert/strict";
import test from "node:test";
import { ShaderLib } from "three";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bostonSteps, material } from "./boston.mjs";
import { clear, haze } from "./river-haze.mjs";
import { computingCenter, underComputingCenter } from "./boston-cds.mjs";
import { front } from "./boston-fronts.mjs";
import { kit, REPLACED } from "./boston-landmarks.mjs";
import { finishNow } from "./slices.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/boston.json.gz", import.meta.url))));
const boston = finishNow(bostonSteps({ data }));
const top = (x, y) => boston.topAt(x, y);

test("the data covers the riverfront and the skyline", () => {
  assert.ok(data.buildings.length > 9000 && data.buildings.length < 11000);
  assert.ok(data.trees.length / 3 > 3000);
  assert.ok(Math.max(...data.tris) < data.points.length / 3);
  for (const [, steps] of data.buildings) for (const [height, rings] of steps) {
    assert.ok(height > 0 && height < 820);
    for (const ring of rings) assert.ok(ring.length >= 6 && ring.length % 2 === 0);
  }
});

test("landmarks stand where they should, at about their real heights", () => {
  for (const [name, x, y, low, high] of [
    ["200 Clarendon", 10020, -10430, 770, 820],
    ["Prudential Tower", 8023, -11187, 740, 780],
    ["One Dalton", 7615, -11686, 700, 790],
    ["Custom House", 15828, -6815, 420, 520],
    ["State House dome", 13094, -7156, 241, 243],
    ["Baker Library cupola", -2887, -4189, 134, 135],
    ["WHOOP", 4160, -10440, 100, 145],
    ["Citgo sign", 4390, -10402, 200, 220],
    ["BU's stacked tower", 2446, -10172, 318, 320],
    ["BU classroom wing", 2630, -10230, 93, 99],
    ["Student Village II north", -1529, -9003, 359, 361],
    ["Student Village II south", -1512, -9098, 260, 262],
    ["Claflin", -2079, -9274, 187, 189],
    ["Sleeper", -2258, -9149, 187, 189],
    ["Rich", -2291, -8936, 188, 190],
    ["Babcock Tower", -2525, -9207, 269, 271],
    ["DoubleTree", -1676, -6459, 208, 210],
    ["500 Soldiers Field", -1730, -5587, 128, 130],
    ["500 Soldiers Field ridge", -1728, -5606, 125, 127],
    ["500 Soldiers Field east gable", -1686, -5532, 104, 106],
    ["500 Soldiers Field west gable", -1802, -5439, 103, 105],
    ["One Western tower", -1792, -4742, 197, 199],
    ["One Western return", -1846, -4890, 104, 105],
    ["Winthrop Center", 15188, -8290, 690, 715],
  ]) {
    const h = top(x, y);
    assert.ok(h > low && h < high, `${name}: ${Math.round(h)} ft`);
  }
});

test("BU keeps its stepped, screened glass envelope in both graphics levels", () => {
  const { cdsSilver: vertical, cdsDiagonal: diagonal, cdsCopper: copper } = front;
  const model = detailed => {
    const faces = [], blocks = [];
    const k = kit({ add(...point) { faces.push(point); } });
    function block(ring, lo, hi, color, options) {
      blocks.push({ring,lo,hi,options});
      k.prism(ring, lo, hi, color, options);
    }
    computingCenter({ k, block, tops: [], detailed });
    assert.ok(faces.every(([x,y,z]) => [x,y,z].every(Number.isFinite)));
    return blocks;
  };
  const full = model(true);
  assert.deepEqual(model(false), full);
  const tower = full.filter(x => x.lo >= 77 && x.hi > 100 && x.lo < 309);
  assert.deepEqual(tower.map(t => t.lo), [77,113,156,187,233,264]);
  for (const [i, tier] of tower.entries()) {
    assert.equal(tier.hi, tower[i+1]?.lo ?? 309);
    assert.equal(tier.options.glass, true);
  }
  // Prism sides start at the south wall and go counterclockwise.
  assert.deepEqual(tower.map(t => t.options.sides[3]),
    [diagonal,vertical,vertical,diagonal,diagonal,vertical]);
  assert.deepEqual(tower.map(t => t.options.sides[2]),
    [copper,copper,vertical,vertical,copper,copper]);
  assert.equal(tower.reduce((n,t) => n+(t.hi-t.lo)/t.options.floor,0), 15);
  assert.equal(underComputingCenter(2393,-10119),true);
  assert.equal(underComputingCenter(2397,-10234),true);
  assert.equal(underComputingCenter(2530,-10136),true);
  assert.equal(underComputingCenter(2580,-10156),false);
  assert.equal(underComputingCenter(2414,-10306),false);
});

test("hand-drawn landmarks replace the measured shells under them", () => {
  const inside = (ring, x, y) => {
    let hit = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
      if (ring[i + 1] > y !== ring[j + 1] > y && x < ring[i] + (y - ring[i + 1]) * (ring[j] - ring[i]) / (ring[j + 1] - ring[i + 1])) hit = !hit;
    return hit;
  };
  const found = REPLACED.filter(([x, y]) => data.buildings.some(([, steps]) => inside(steps[0][1][0], 2 * x, 2 * y)));
  assert.ok(found.length >= REPLACED.length - 5, `${found.length} of ${REPLACED.length}`);
});

test("Boston ends at the river", () => {
  assert.ok(boston.on(8000, -10500)); // Back Bay
  assert.ok(boston.on(-3950, -4600)); // Allston
  assert.ok(!boston.on(4200, -8600)); // MIT's riverfront
  assert.ok(!boston.on(5700, -8900)); // the middle of the basin
  assert.ok(!boston.on(0, 0));
});

test("every surface has finite points, and nothing can be clicked", () => {
  const hits = [];
  boston.group.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position.array;
    assert.ok(p.every(Number.isFinite), m.name);
    m.raycast(null, hits);
  });
  assert.equal(hits.length, 0);
});

test("clear days open the view and rain closes it", () => {
  boston.update(0.000105, true);
  assert.equal(clear.value, 1);
  const far = haze.value;
  boston.update(0.001, false);
  assert.equal(clear.value, 0);
  assert.ok(haze.value > 3 * far);
});

test("a building keeps its paint between visits", () => {
  assert.deepEqual(material(12, 9000, -9000, 60, 2000), material(12, 9000, -9000, 60, 2000));
});

test("High filters distant windows without adding a draw pass or changing the surveyed roofs", () => {
  const high = finishNow(bostonSteps({ data, detailed: true }));
  for (const [x, y] of [[10020,-10430], [7615,-11686], [8023,-11187], [15828,-6815]]) {
    assert.equal(high.topAt(x,y), boston.topAt(x,y));
  }
  const count = city => {
    let n = 0;
    city.group.traverse(m => { if (m.isMesh) n++; });
    return n;
  };
  assert.equal(count(high), count(boston));
  const run = city => {
    const material = city.group.getObjectByName("Landmark buildings").material;
    const shader = { ...ShaderLib.lambert, uniforms:{} };
    material.onBeforeCompile(shader);
    return shader;
  };
  const before = run(boston), after = run(high);
  assert.doesNotMatch(before.fragmentShader,/facadeBands/);
  assert.match(after.vertexShader,/skylineHeight = position.y/);
  assert.match(after.fragmentShader,/facadeBands/);
  assert.match(after.fragmentShader,/suiteShade/);
  assert.match(after.fragmentShader,/float slat=facadeBands/);
  assert.doesNotMatch(before.fragmentShader,/float slat/);
  for (const [x,y] of [[2450,-10170],[2630,-10230],[13094,-7156],[-2887,-4189],
    [-1529,-9003],[-2525,-9207],[-1676,-6459],[-1730,-5587],[-1846,-4890]]) {
    assert.equal(high.roofAt(x,y), boston.roofAt(x,y));
  }
  assert.ok(after.uniforms.skySun && after.uniforms.skyLow && after.uniforms.lamps);
  boston.update(.001,true);
  const standard = haze.value;
  high.update(.001,true);
  assert.equal(haze.value,standard);
  high.update(.001,false);
  assert.equal(haze.value,.001);
});

test("river finishes stay on windowed triangles and use the existing wall batches", () => {
  const high = finishNow(bostonSteps({ data, detailed:true }));
  const styles = new Set();
  let bytes = 0, triangles = 0;
  high.group.traverse(m => {
    const a = m.geometry?.attributes;
    if (!a?.frontage) return;
    const f = a.frontage;
    assert.equal(f.count, a.position.count);
    bytes += f.array.byteLength;
    triangles += f.count / 3;
    for (let i = 0; i < f.count; i += 3) {
      const style = f.getX(i);
      assert.equal(style, f.getX(i+1));
      assert.equal(style, f.getX(i+2));
      const window = a.uv.getX(i) + a.uv.getX(i+1) + a.uv.getX(i+2) > 0;
      assert.equal(style > 0, window);
      if (!window) continue;
      assert.ok(f.getZ(i) > 0 && f.getW(i) > 0);
      styles.add(style);
    }
  });
  assert.deepEqual([...styles].sort((a,b) => a-b), [1,2,3,4,5,6,7,8,9,10,11,12]);
  assert.ok(bytes < 4*1024*1024 && triangles < 320000);
  boston.group.traverse(m => assert.equal(m.geometry?.attributes.frontage, undefined));
  for (const [x,y] of [[8293,-11443],[7615,-11686],[14189,-8055],[10020,-10430]]) {
    assert.equal(high.roofAt(x,y), boston.roofAt(x,y));
  }
});

test("roof screens fit inside the survey and avoid narrow setbacks", async () => {
  const { roofScreen } = await import("./boston-fronts.mjs");
  const square = [0,0,100,0,100,100,0,100];
  assert.equal(roofScreen(square,.9,195,190),null);
  assert.equal(roofScreen([0,0,200,0,200,16,0,16],.9,195,130),null);
  assert.equal(roofScreen([0,0,300,0,300,300,240,300,240,60,60,60,60,300,0,300],.9,195,130),null);
  const { width, depth, rise } = roofScreen(square,.9,195,130);
  assert.ok(Math.hypot(width+1,depth+1)<50 && rise>0 && rise<65);
});
