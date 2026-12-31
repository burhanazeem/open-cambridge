import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { cooperFrostAustin, gate, house, jetty, lower, shed, studies, upper, vestibule } from "./neighborhood-cooper-frost-austin.mjs";
import { cooperFrostFences } from "./neighborhood-cooper-frost-fences.mjs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";

const unpack = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const study = studies[11080], turn = (15.9 * Math.PI) / 180, u = [Math.cos(turn), Math.sin(turn)];
const local = (x, y) => [(x + 2680) * u[0] + (y - 2347.9) * u[1], (y - 2347.9) * u[0] - (x + 2680) * u[1]];

function mesh() {
  const b = unpack("sites.dat").B.find((r) => r[4] === 11080);
  const raw = readFileSync(new URL(`../walk/tiles/${b[6][3]}.bin`, import.meta.url));
  const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === 11080) return { b, shape: { floor: v[i + 1], vertices: v.subarray(i + 4, s), index: int.subarray(s, e) } };
    i = e;
  }
}

function record(dist, mobile = false) {
  const ops = [], f = { row: 11080, front: true, X: -2680, Y: 2347.9, u: u[0], v: u[1], w: house.w, dist, mobile, fine: dist < 195, rise: () => -1 };
  const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
  assert.equal(cooperFrostAustin(f, p), true);
  return ops;
}

test("The City mesh keeps every point and gains the vestibule and the east overhang", () => {
  const { b, shape } = mesh(), before = shape.vertices.slice();
  assert.equal(b[0], study.id);
  let base = Infinity;
  for (let i = 2; i < before.length; i += 3) base = Math.min(base, before[i]);
  const full = study.displayShape(shape, { base });
  assert.deepEqual(shape.vertices, before);
  assert.deepEqual(full.vertices.slice(0, before.length), before);
  assert.deepEqual(full.index.slice(0, shape.index.length), Uint32Array.from(shape.index));
  assert.equal(full.triangles * 3, full.index.length);
  assert.ok(full.index.every((i) => i < full.vertices.length / 3));
  for (let i = before.length; i < full.vertices.length; i += 3) {
    const [a, n] = local(full.vertices[i], full.vertices[i + 1]), h = full.vertices[i + 2] - base;
    const entry = a > 17.7 && a < 28.3 && n > -5 && n < 0.05 && h < 10, gable = a > house.w - 0.05 && a < house.w + jetty + 0.05 && n > 0 && n < 22 && h > 15.9 && h < 27.2;
    assert.ok(entry || gable, [a, n, h].join());
  }
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("Windows, arches and the fence gap keep clear of each other", () => {
  for (const list of [upper, lower]) list.forEach((x, i) => assert.ok(x > 1.7 && x < house.w - 1.7 && (!i || x - list[i - 1] > 3)));
  for (const x of lower) assert.ok(x + 1.4 < vestibule.from || x - 1.4 > vestibule.to);
  const length = Math.hypot(shed.to[0] - shed.from[0], shed.to[1] - shed.from[1]);
  shed.arches.forEach((x, i) => assert.ok(x + shed.half < length && (!i || x - shed.arches[i - 1] > 2 * shed.half)));
  assert.ok(gate[0] > vestibule.from && gate[1] < vestibule.to);
});

test("White pickets replace the first five lengths of one mapped fence", () => {
  const mapped = unpack("ancillaries.json.gz").fences, { path } = cooperFrostFences[0];
  assert.ok(mapped.some((o) => o[0] === 16237 && JSON.stringify(o[3]) === JSON.stringify(path)));
  const cut = gateOpenings(new Map([[11080, study]]), gates);
  assert.deepEqual(cut(16237, "FENCE", path).map((r) => [...r]), [path.slice(10)]);
});

test("House drawings are finite, bounded and lighter from far away", () => {
  const close = record(50), mid = record(250), away = record(420), phone = record(50, true);
  for (const ops of [close, mid, away, phone]) {
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(2).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
  }
  assert.ok(away.length < mid.length && mid.length < close.length);
  assert.equal(cooperFrostAustin({ row: 1, front: true }, {}), false);
});
