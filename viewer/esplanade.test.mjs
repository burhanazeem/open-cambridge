import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bostonSteps } from "./boston.mjs";
import { finishNow } from "./slices.mjs";
import { docks, esplanadeGap, esplanadeOpen, fiedler, lagoonBridges } from "./esplanade.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/boston.json.gz", import.meta.url))));
const river = JSON.parse(readFileSync(new URL("../walk/memorial-waterfront.json", import.meta.url)));
const models = [false, true].map((detailed) => finishNow(bostonSteps({ data, detailed })));

test("the Esplanade is one light mesh without window data", () => {
  for (const [i, model] of models.entries()) {
    const mesh = model.group.getObjectByName("Charles River Esplanade"), { position, frontage } = mesh.geometry.attributes;
    assert.equal(frontage, undefined);
    assert.ok(position.count / 3 > 1000 && position.count / 3 < 12000, String(position.count / 3));
    assert.ok(position.array.every(Number.isFinite), String(i));
  }
});

test("bridges reach both banks and docks follow the mapped shoreline", () => {
  const shore = data.shore.flatMap((line) => Array.from({ length: line.length / 3 }, (_, i) => [line[3 * i], line[3 * i + 1], line[3 * i + 2] / 10])).concat(river.east);
  const near = (x, y) => shore.reduce((best, p) => Math.min(best, Math.hypot(p[0] - x, p[1] - y)), Infinity);
  for (const { name, from, to, bank } of lagoonBridges) {
    for (const [x, y] of [from, to]) {
      assert.ok(near(x, y) < 26, `${name}: ${near(x, y)}`);
      assert.ok(Math.abs(models[1].groundAt(x, y) - bank) < 1.2, name);
    }
  }
  for (const { name, ring } of docks) {
    let on = 0;
    for (let i = 0; i < ring.length; i += 2) if (near(ring[i], ring[i + 1]) < 1.6) on++;
    assert.ok(on >= ring.length / 2 - 1, `${name}: ${on}`);
  }
});

test("the Fiedler footbridge clears the road and folds down to the ground", () => {
  assert.ok(fiedler[0][2] <= 1 && fiedler.at(-1)[2] <= 1);
  // The sign in the photograph gives 14 feet below a beam about two feet deep.
  for (const [x, , rise] of fiedler) if (x >= 10400 && x <= 10550) assert.ok(rise - 2.2 >= 14, `${x}: ${rise}`);
  assert.ok(models[1].roofAt(10480, -7922) > 25);
});

test("trees stay off the bridges, docks and Hatch lawn, and the rest of the bank is unchanged", () => {
  for (const [x, y] of [[7417, -8916], [8375, -8564], [10018, -7839], [10185, -7533], [10355, -7690], [10480, -7922]]) assert.ok(esplanadeGap(x, y), `${x}, ${y}`);
  for (const [x, y] of [[-2391, -3586], [300, -9400], [5960, -9394], [11200, -4100]]) assert.ok(!esplanadeGap(x, y, 40) && !esplanadeOpen(x, y, 40));
  let kept = 0;
  for (let i = 0; i < 1000; i++) if (!esplanadeOpen(8900 + i % 40, -8000 - Math.floor(i / 40))) kept++;
  assert.ok(kept > 200 && kept < 500, String(kept));
  models[1].group.traverse((mesh) => {
    if (mesh.isInstancedMesh) for (let i = 0; i < mesh.count; i++) {
      const [x, z] = [mesh.instanceMatrix.array[16 * i + 12], mesh.instanceMatrix.array[16 * i + 14]];
      assert.ok(!esplanadeGap(x, -z), `${x}, ${-z}`);
    }
  });
});
