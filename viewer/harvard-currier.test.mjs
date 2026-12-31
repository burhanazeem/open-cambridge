import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { insidePolygon } from "./footprint.mjs";
import { blocks, currier, drawCurrier, length, low, top } from "./neighborhood-harvard-currier.mjs";

const b = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url)))).B.find((r) => r[4] === 17012);
const study = currier[17012], t = (147.8 * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)], E = [-S[1], S[0]];
const world = (s, n) => [-3649.3 + s * S[0] + n * E[0], 1411.1 + s * S[1] + n * E[1]];
const roofAt = (s, n) => Math.max(0, ...blocks.filter((k) => s >= k.s[0] && s <= k.s[1] && n >= k.n[0] && n <= k.n[1]).map((k) => k.h[1]));

test("Currier's roofs follow the 2021 survey", () => {
  // Median first returns above the seated base.
  for (const [s, n, h] of [[20, -6, 27.7], [30, -45, 27.7], [54, -25, 27.7], [-8, -25, 27.7], [20, -80, 14.4], [20, -108, 14.4], [-8, -6, 0], [54, -6, 0], [54, -80, 0]])
    assert.ok(Math.abs(roofAt(s, n) - h) < 0.3, [s, n].join());
  assert.equal(study.height, top);
  assert.ok(low < top);
});

test("Blocks cover the City outline and stay on it", () => {
  const inside = (s, n) => { const [x, y] = world(s, n); return insidePolygon(b[3][0], 10 * x, 10 * y); };
  for (const { s, n, name } of blocks) for (const a of s) for (const c of n) {
    const [S0, N0] = [a + 0.6 * Math.sign((s[0] + s[1]) / 2 - a), c + 0.6 * Math.sign((n[0] + n[1]) / 2 - c)];
    assert.ok(inside(S0, N0), [name, a, c].join());
  }
  let cells = 0, missed = 0;
  for (let s = -14; s < 60; s += 0.5) for (let n = -114; n < 1; n += 0.5) if (inside(s, n)) { cells++; if (!roofAt(s, n)) missed++; }
  assert.ok(cells > 20000 && missed / cells < 0.01, `${missed} of ${cells}`);
});

test("Faces point outward, and changed records are refused", () => {
  const { vertices, index } = study.fittedFallback(b);
  assert.ok(vertices.every(Number.isFinite));
  let volume = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => { const at = 3 * index[i + k]; return [vertices[at] + 3649.3, vertices[at + 1] - 1411.1, vertices[at + 2]]; });
    volume += (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6;
  }
  // The blocks that stand on the ground have no underside there.
  const expected = blocks.reduce((sum, { s, n, h }) => sum + (s[1] - s[0]) * (n[1] - n[0]) * (h[1] - h[0]), 0);
  assert.ok(Math.abs(volume / expected - 1) < 1e-6, `${volume} ${expected}`);
  for (const [k, v] of [[1, 80], [3, []], [5, []], [6, ["2030-01-01", 90, "id", "E-2", 80]]]) assert.equal(study.fittedFallback(b.with(k, v)), undefined);
});

test("The drawing is finite, bounded and lighter from far away", () => {
  const count = [], [X, Y] = world(length / 2, 0);
  for (const [dist, mobile] of [[40, false], [250, false], [420, false], [40, true]]) {
    const ops = [], f = { row: 17012, front: true, X, Y, u: -S[0], v: -S[1], w: length, dist, mobile, fine: dist < 195, rise: () => 0 };
    const p = Object.fromEntries(["box", "glass", "form", "sign", "column", "apron"].map((k) => [k, (...a) => ops.push([k, ...a])]));
    assert.equal(drawCurrier(f, p), true);
    for (const [op, ...a] of ops) {
      assert.ok(a.flat(3).every((v) => typeof v !== "number" || Number.isFinite(v)), op);
      if (op === "box") assert.ok(a[3] > 0.001 && a[4] > 0.001 && a[5] > 0.001);
    }
    assert.ok(ops.length > 100 && ops.length < 12000, String(ops.length));
    count.push(ops.length);
  }
  assert.ok(count[2] < count[1] && count[1] < count[0], count.join());
  assert.equal(drawCurrier({ row: 1, front: true }, {}), false);
  assert.equal(drawCurrier({ row: 17012, front: false }, {}), true);
});
