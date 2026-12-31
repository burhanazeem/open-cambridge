import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { canopy, garage, islands, kiosk, shellStation, studies } from "./neighborhood-shell-station.mjs";
import { localStreets, illustrateBank } from "./memorial-layer.mjs";
import { yardTrees } from "./tree-records.mjs";
import { shellSign } from "./magazine-beach.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const unpack = (name) => JSON.parse(gunzipSync(read(name)));
const B = unpack("sites.dat").B, site = (row) => B.find((b) => b[4] === row);

function mesh(row) {
  const raw = read(`tiles/${site(row)[6][3]}.bin`);
  const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { floor: v[i + 1], vertices: v.subarray(i + 4, s), index: int.subarray(s, e) };
    i = e;
  }
}
const heights = (shape) => shape.vertices.filter((_, i) => i % 3 === 2);

function record(row, dist, mobile = false) {
  const { at, angle, w } = row === 3570 ? canopy : garage, ops = [];
  const f = { row, front: true, X: at[0], Y: at[1], u: Math.cos(angle), v: Math.sin(angle), w, dist, mobile, fine: dist < 195, rise: () => 0 };
  const p = Object.fromEntries(["box", "glass", "form", "sign", "column", "apron"].map((k) => [k, (...a) => ops.push([k, ...a])]));
  assert.equal(shellStation(f, p), true);
  return ops;
}

test("The canopy keeps its mapped roof and loses only the thick piers", () => {
  const study = studies[3570], shape = mesh(3570), before = shape.vertices.slice(), base = Math.min(...heights(shape));
  assert.equal(site(3570)[0], study.id);
  assert.equal(site(3591)[0], studies[3591].id);
  const next = study.displayShape(shape, { base });
  assert.deepEqual(shape.vertices, before);
  assert.ok(Math.abs(Math.min(...heights(next)) - base) < 0.001);
  assert.ok(Math.abs(Math.max(...heights(next)) - Math.max(...heights(shape))) < 0.1);
  for (const axis of [0, 1]) for (const pick of [Math.min, Math.max]) {
    const span = (s) => pick(...s.vertices.filter((_, i) => i % 3 === axis));
    assert.ok(Math.abs(span(next) - span(shape)) < 0.3);
  }
  assert.ok(next.index.every((i) => i < next.vertices.length / 3));
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("The islands, posts and kiosk stand under the canopy", () => {
  for (const { a, posts, pumps } of islands) for (const n of [...posts, ...pumps]) assert.ok(a > 3.6 && a < canopy.w - 3.6 && n > 0 && n < canopy.d);
  assert.ok(kiosk.a > islands[0].a + 4 && kiosk.A < canopy.w && kiosk.N < canopy.d && kiosk.h < 10.4);
});

test("One canopy map crown is the sign itself and leaves the waterfront scene", () => {
  const trees = yardTrees(unpack("yard-trees.json.gz")).map((t) => [Math.round((t.e - 761000) * 10), Math.round((t.n - 2963000) * 10), t.dbh]);
  const left = new Set(localStreets({ trees }).trees);
  const gone = trees.filter((t) => !left.has(t) && Math.hypot(t[0] / 10 - shellSign.x, t[1] / 10 - shellSign.y) < 40);
  assert.deepEqual(gone.map((t) => t.slice(0, 2)), [[-6183, -77123]]);
});

test("The waterfront layer leaves both buildings to this drawing", () => {
  const bank = JSON.parse(read("memorial-buildings.json"));
  for (const row of [3570, 3591]) {
    const b = site(row), records = new Map([[row, bank.find(([r]) => r === row)]]);
    assert.equal(illustrateBank(null, [b], new Map([[row, b]]), records, new Set(), new Set([row])).size, 0);
  }
});

test("Station drawings are finite, bounded and lighter from far away", () => {
  for (const row of [3570, 3591]) {
    const sets = [[50], [250], [420], [50, true]].map((a) => record(row, ...a));
    for (const ops of sets) {
      assert.ok(ops.length > 10 && ops.length < 12000, String(ops.length));
      for (const [op, ...a] of ops) {
        assert.ok(a.flat(2).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
        if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
      }
    }
    assert.ok(sets[2].length < sets[0].length);
  }
  assert.equal(shellStation({ row: 1, front: true }, {}), false);
});
