import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { auburnFences, fences } from "./neighborhood-auburn-fences.mjs";
import { auburnGate, columns, flare, link, lodge, mid, pylon, studies } from "./neighborhood-auburn-gate.mjs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";

const unpack = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));
const study = studies[1052], turn = (2.72 * Math.PI) / 180, u = [Math.cos(turn), Math.sin(turn)];
const local = (x, y) => [(x + 8892) * u[0] + (y + 1050) * u[1], (y + 1050) * u[0] - (x + 8892) * u[1]];
const place = (a, n) => [-8892 + a * u[0] - n * u[1], -1050 + a * u[1] + n * u[0]];

function mesh() {
  const b = unpack("sites.dat").B.find((r) => r[4] === 1052);
  const raw = readFileSync(new URL(`../walk/tiles/${b[6][3]}.bin`, import.meta.url));
  const int = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === 1052) return { b, shape: { floor: v[i + 1], vertices: v.subarray(i + 4, s), index: int.subarray(s, e) } };
    i = e;
  }
}

function record(dist, mobile = false) {
  const [X, Y] = place(mid + pylon.half, pylon.n + pylon.depth), ops = [];
  const f = { row: 1052, front: true, X, Y, u: -u[0], v: -u[1], w: 2 * pylon.half, dist, mobile, fine: dist < 195 };
  const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
  assert.equal(auburnGate(f, p), true);
  return ops;
}

test("The gateway opens its passage inside the City outline and height", () => {
  const { b, shape } = mesh(), before = shape.vertices.slice();
  assert.equal(b[2], study.type);
  let base = Infinity;
  for (let i = 2; i < before.length; i += 3) base = Math.min(base, before[i]);
  const open = study.displayShape(shape, { base });
  assert.deepEqual(shape.vertices, before);
  assert.equal(open.triangles * 3, open.index.length);
  const box = (v) => { const r = [Infinity, -Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < v.length; i += 3) { const [a, n] = local(v[i], v[i + 1]); r[0] = Math.min(r[0], a); r[1] = Math.max(r[1], a); r[2] = Math.min(r[2], n); r[3] = Math.max(r[3], n); r[4] = Math.max(r[4], v[i + 2] - base); } return r; };
  const [old, now] = [box(before), box(open.vertices)];
  now.forEach((x, i) => assert.ok(Math.abs(x - old[i]) < 0.65, `${i} ${x} ${old[i]}`));
  // A ray up the passage meets the lintel, not a block at the ground.
  const [x, y] = place(mid, pylon.n), hits = [];
  for (let i = 0; i < open.index.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => open.vertices.slice(3 * open.index[i + k], 3 * open.index[i + k] + 3));
    const d = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (Math.abs(d) < 1e-6) continue;
    const s = ((x - p[0]) * (r[1] - p[1]) - (y - p[1]) * (r[0] - p[0])) / d, t = ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / d;
    if (s >= 0 && t >= 0 && s + t <= 1) hits.push(p[2] + s * (q[2] - p[2]) + t * (r[2] - p[2]) - base);
  }
  assert.ok(hits.length && Math.min(...hits) > 14, String(hits));
  // A revised survey keeps its own shape.
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base }), other);
});

test("The parts of the gateway keep clear of each other", () => {
  assert.ok(pylon.head < pylon.band && pylon.band < pylon.cove && pylon.cove < pylon.eave && pylon.eave < pylon.top);
  assert.ok(link.inner > pylon.open && link.pier < columns[0] - 1 && columns[1] + 1 < lodge.from && lodge.from < lodge.to);
  let last = -1;
  for (let t = 0; t <= 1; t += 0.05) { assert.ok(flare(t) >= last); last = flare(t); }
  assert.equal(flare(0), 0);
  assert.equal(flare(1), 1);
});

test("The iron fences replace only the two mapped runs beside the lodges", () => {
  const mapped = unpack("ancillaries.json.gz").fences, cut = gateOpenings(new Map([[1052, study]]), gates);
  for (const [id, path] of fences) {
    assert.ok(mapped.some((o) => o[0] === id && JSON.stringify(o[3]) === JSON.stringify(path)));
    assert.deepEqual(cut(id, "FENCE", path), []);
    assert.equal(cut(id, "FENCE", path.slice(2)), undefined);
  }
  assert.equal(auburnFences.length, 15);
  assert.equal(gateOpenings(new Map(), gates), undefined);
});

test("Gateway drawings are finite, bounded and lighter from far away", () => {
  const close = record(50), mid = record(250), away = record(420), phone = record(50, true);
  for (const ops of [close, mid, away, phone]) {
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(2).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
  }
  assert.ok(away.length < mid.length && mid.length < close.length);
  const words = close.filter(([op]) => op === "sign").map((o) => o[6]);
  assert.equal(words.length, 6);
  assert.ok(words.includes("SEPT. 24, 1831."));
  assert.equal(auburnGate({ row: 1, front: true }, {}), false);
});
