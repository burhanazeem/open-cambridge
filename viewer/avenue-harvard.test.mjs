import assert from "node:assert/strict";
import test from "node:test";
import { splitHarvard } from "./avenue-harvard.mjs";
import { wallSupports } from "./entry.js";
import { design } from "./avenue-design.mjs";
import { catalog } from "./avenue-catalog.mjs";

function split(rectangles) {
  const r = { min: 0, max: Math.max(...rectangles.map((s) => s[1])), lo: 0 };
  const faces = [];
  for (const [l, x, b, h] of rectangles) {
    const a = [l, 0, b],
      c = [x, 0, b],
      d = [x, 0, h],
      e = [l, 0, h];
    faces.push([[a, c, d], [l, x, x], r], [[a, d, e], [l, x, l], r]);
  }
  const planes = new Map([[r, faces]]);
  splitHarvard(planes);
  return [...planes].map(([s, triangles]) => {
    assert.ok(triangles.every((t) => t[2] === r));
    assert.ok(wallSupports(triangles, (s.max + s.min) / 2, s.max - s.min - 0.16, s.hi - 0.2));
    return [s.min, s.max, s.hi];
  });
}

test("Fairfax Hall counts coplanar overlap once and preserves the lower bay", () => {
  assert.deepEqual(
    split([
      [0, 88, 0, 67],
      [88, 105, 0, 40],
      [0, 37, 0, 52],
    ]),
    [
      [0, 88, 67],
      [88, 105, 40],
    ],
  );
});

test("Beech Street supports both wings up to their caps without covering the entry core", () => {
  assert.deepEqual(
    split([
      [0, 50, 0, 49],
      [76, 126, 0, 49],
      [76, 126, 49, 50],
      [0, 50, 49, 50],
    ]),
    [
      [0, 50, 50],
      [76, 126, 50],
    ],
  );
});

test("Harvard shop lettering follows its local plane and the clock floats above open rails", () => {
  function draw(row, w, h, shops) {
    const signs = [];
    const check = (...v) => assert.ok(v.every(Number.isFinite));
    const pen = { column: check, box: check, glass: check, sign: (...v) => signs.push(v) };
    design({ row, w, h, front: true, fine: true }, pen, catalog[row], shops);
    return signs;
  }
  assert.deepEqual(
    draw(6931, 17.25, 40, false).map((v) => v[5]),
    ["SEE"],
  );
  assert.deepEqual(
    draw(6931, 87.85, 67, true).map((v) => v[5]),
    ["Tatte"],
  );
  assert.deepEqual(draw(6931, 53.6, 52.7, false), []);
  assert.deepEqual(draw(12181, 49.7, 50.5, true), []);
  assert.deepEqual(
    draw(16721, 51.2, 50.2, true).map((v) => v[5]),
    ["TD", "TD", "TD"],
  );
  const bank = draw(16981, 61.7, 59.2, true);
  assert.deepEqual(
    bank.map((v) => v[5]),
    ["CAMBRIDGE SAVINGS BANK", "10:20"],
  );
  assert.ok(bank.every((v) => v[1] > 59.2 && v[6] === null));
});
