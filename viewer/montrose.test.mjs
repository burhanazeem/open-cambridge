import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { isAvenueStudy } from "./avenue.mjs";
import { districtStudy } from "./districts.mjs";
import { drawMontrose, eave, montrose, path, rear, seam } from "./neighborhood-montrose.mjs";

const read = (name) => readFileSync(new URL("../walk/" + name, import.meta.url));
const row = 10007, study = montrose[row], b = JSON.parse(gunzipSync(read("sites.dat"))).B.find((r) => r[4] === row);
const center = [-2203, 1229], t = (3.7 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];

function survey() {
  const raw = read(`tiles/${b[6][3]}.bin`), at = [raw.buffer, raw.byteOffset, raw.length / 4];
  const int = new Uint32Array(...at), num = new Float32Array(...at);
  for (let n = 0, i = 1; n < int[0]; n++) {
    const s = i + 4 + int[i + 2] * 3, e = s + int[i + 3] * 3;
    if (int[i] === row) return { floor: num[i + 1], vertices: num.slice(i + 4, s), index: int.slice(s, e) };
    i = e;
  }
}
const points = (v, floor) => Array.from({ length: v.length / 3 }, (_, i) => {
  const X = v[3 * i] - center[0], Y = v[3 * i + 1] - center[1];
  return [X * S[0] + Y * S[1], X * S[1] - Y * S[0], v[3 * i + 2] - floor];
});

test("the Montrose keeps its City record and its own drawing on the avenue", () => {
  assert.deepEqual([study.id, study.sourceHeight, study.sourceDate, study.sourcePeak], [b[0], b[1], b[6][0], b[6][4]]);
  const site = Object.assign([...b], { address: "1654 Massachusetts Ave", use: "Commercial" });
  assert.equal(isAvenueStudy(site), false);
  assert.equal(districtStudy(site), study);
});

test("the Montrose's new walls stand just inside the City outline and leave its roof alone", () => {
  const shape = survey(), before = structuredClone(shape), next = study.displayShape(shape, { base: shape.floor });
  assert.deepEqual(shape, before);
  const outline = points(shape.vertices, shape.floor).filter((q) => Math.abs(q[2] - eave) < 0.2);
  const reach = [0, 1].flatMap((k) => [Math.min(...outline.map((q) => q[k])), Math.max(...outline.map((q) => q[k]))]);
  for (const [s, n] of path) assert.ok(s > reach[0] && s < reach[1] && n > seam && n < reach[3], [s, n].join());
  for (const [s, n] of rear) assert.ok(outline.some((q) => Math.hypot(q[0] - s, q[1] - n) < 0.35) || Math.abs(n - seam) < 1, [s, n].join());
  const roof = ({ vertices, index }) => {
    const q = points(vertices, shape.floor);
    return Array.from({ length: index.length / 3 }, (_, i) => [0, 1, 2].map((k) => q[index[3 * i + k]])).filter((f) => f.every((v) => v[2] > eave - 0.2));
  };
  assert.deepEqual(roof(next), roof(shape));
  const other = { ...shape, index: shape.index.slice(3) };
  assert.equal(study.displayShape(other, { base: shape.floor }), other);
});

test("the Montrose's drawing is finite, bounded and lighter from far away", () => {
  const count = [];
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row, front: true, X: center[0], Y: center[1], u: S[0], v: S[1], w: 28, dist, mobile, fine: dist < 195 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawMontrose(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0 && a[4] > 0 && a[5] > 0);
    }
    count.push(ops.length);
  }
  assert.ok(count[0] < 12000 && count[0] > count[1] && count[1] > count[2], count.join());
  const back = { row, front: false, X: -2240, Y: 1229 };
  assert.equal(drawMontrose(back), true);
  assert.ok(back.tone);
  assert.equal(drawMontrose({ row: 1 }), false);
});
