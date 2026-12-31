import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chimney, eave, hooperHouse, hooperLeeNichols, vestibule, width } from "./neighborhood-hooper-lee-nichols.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === 8798), study = hooperLeeNichols[8798];
const t = (79.7 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [S[1], -S[0]];
const local = (x, y) => [(x + 6015.5) * S[0] + (y + 189.8) * S[1], (x + 6015.5) * E[0] + (y + 189.8) * E[1]];

test("The house keeps its City and exterior records", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak, study.recorded], [b[0], b[1], b[6][0], b[6][4], b[9].name]);
});

test("The vestibule follows the City outline", () => {
  const ring = b[3].flat(Infinity), points = [];
  for (let i = 0; i < ring.length; i += 2) points.push(local(ring[i] / 10, ring[i + 1] / 10));
  for (const s of vestibule.s) assert.ok(points.some((q) => Math.hypot(q[0] - s, q[1] - vestibule.n) < 0.25), String(s));
});

test("The front and eaves sit on the City model", () => {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  let mesh;
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3;
    if (int[i] === 8798) mesh = num.slice(i + 4, s);
    i = s + int[i + 3] * 3;
  }
  const v = [];
  for (let i = 0; i < mesh.length; i += 3) v.push([...local(mesh[i], mesh[i + 1]), mesh[i + 2]]);
  const low = Math.min(...v.map((q) => q[2])), front = v.filter((q) => Math.abs(q[1]) < 0.4);
  assert.ok(Math.abs(Math.min(...front.map((q) => q[0]))) < 0.2);
  assert.ok(Math.abs(Math.max(...front.map((q) => q[0])) - width) < 0.2);
  const ridge = Math.max(...v.map((q) => q[2])), tops = Math.max(...front.map((q) => q[2]));
  assert.ok(ridge - tops > 2.5 && ridge - tops < 3.1 && tops - low > eave - 0.2);
  // The chimney stands clear of the ridge and inside the front gable.
  assert.ok(chimney.top > 36 && chimney.s[0] > 0 && chimney.s[1] < width && chimney.n[1] < 0 && chimney.n[0] > -20.6);
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 8798, front: true, X: -6015.5, Y: -189.8, u: S[0], v: S[1], w: 53.2, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(hooperHouse(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(hooperHouse({ row: 1, front: true }, {}), false);
  assert.equal(hooperHouse({ row: 8798, front: false }, {}), true);
});
