import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { cabot, drawCabot, halls } from "./neighborhood-harvard-cabot.mjs";
import { buildingSite, createTerrain } from "./terrain.js";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
const { B } = JSON.parse(gunzipSync(read("sites.dat")));

function survey(row) {
  const b = B.find((r) => r[4] === row), raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { b, shape: { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) } };
    i = e;
  }
}
const frame = (hall) => {
  const t = ((hall.bearing - 90) * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];
  return { S, E: [S[1], -S[0]], local: (x, y) => { const X = x - hall.center[0], Y = y - hall.center[1]; return [X * S[0] + Y * S[1], X * S[1] - Y * S[0]]; } };
};

for (const [key, hall] of Object.entries(halls)) {
  const row = +key, study = cabot[row], { b, shape } = survey(row), { base } = buildingSite(b, terrain, null);
  const { S, local } = frame(hall), points = (v) => Array.from({ length: v.length / 3 }, (_, i) => [...local(v[3 * i], v[3 * i + 1]), v[3 * i + 2]]);

  test(`${study.name} keeps its City record and roof`, () => {
    assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
    const before = structuredClone(shape), next = study.displayShape(shape, { base: shape.floor });
    assert.deepEqual(shape, before);
    const high = ({ vertices, index }) => Array.from({ length: index.length / 3 }, (_, i) => [0, 1, 2].map((k) => index[3 * i + k])).filter((q) => q.some((k) => vertices[3 * k + 2] - shape.floor >= hall.clear)).flat();
    assert.deepEqual(Array.from(next.index), high(shape));
    assert.ok(next.index.length < shape.index.length);
    const other = { ...shape, index: shape.index.slice(3) };
    assert.equal(study.displayShape(other, { base }), other);
  });

  test(`${study.name}'s dormers, chimneys and deck stand where the model has them`, () => {
    const all = points(shape.vertices).map(([s, n, h]) => [s, n, h - shape.floor]);
    const close = (s, n, h, tolerance) => all.some((q) => Math.hypot(q[0] - s, q[1] - n) < tolerance && Math.abs(q[2] - h) < 0.35);
    for (const [s, n, , peak] of hall.dormers.front) assert.ok(close(s, n, peak, 0.35), `front ${s}`);
    for (const [s, n, , peak] of hall.dormers.back) assert.ok(close(s, -n, peak, 0.35), `back ${s}`);
    for (const [n, s, , peak] of hall.dormers.left) assert.ok(close(-s, n, peak, 0.5), `left ${n}`);
    for (const [n, s, , peak] of hall.dormers.right) assert.ok(close(s, n, peak, 0.5), `right ${n}`);
    for (const [s, n, w, d, top] of hall.chimneys) assert.ok(close(s + w / 2, n + d / 2, top, 0.8), `chimney ${s}`);
    for (const [s, n] of [[hall.ends[0], hall.front], [hall.ends[1], hall.front], [hall.inner[0], hall.recess], [hall.inner[1], hall.recess], [hall.ends[0], hall.back], [hall.ends[1], hall.back]])
      assert.ok(close(s, n, hall.eave, 0.3), [s, n].join());
  });

  test(`${study.name}'s drawing is finite, bounded and lighter from far away`, () => {
    const count = [];
    for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
      const ops = [], f = { row, front: true, X: hall.center[0], Y: hall.center[1], u: S[0], v: S[1], w: 28, dist, mobile, fine: dist < 195, rise: () => 0 };
      const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
      assert.equal(drawCabot(f, p), true);
      for (const [op, ...a] of ops) {
        assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
        if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
      }
      assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
      count.push(ops.length);
    }
    assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
    assert.equal(drawCabot({ row, front: false }, {}), true);
  });
}

test("Other buildings are left to their own drawings", () => assert.equal(drawCabot({ row: 1, front: true }, {}), false));
