import assert from "node:assert/strict";
import test from "node:test";
import { readCity } from "./context.js";
import { readFileSync } from "node:fs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";
import { studies as harvard } from "./neighborhood-harvard.mjs";
import { studies as mid } from "./neighborhood-mid.mjs";
import { studies as tech } from "./neighborhood-tech.mjs";
import { studies as west } from "./neighborhood-west.mjs";
const studies = { ...mid, ...harvard, ...tech, ...west };

test("break only identified fence spans and keep the original vertices and winding", () => {
  const path = Object.freeze([0, 0, 100, 0, 100, 80, 180, 80]);
  const cuts = [
    { row: 2, id: 3, path, segment: 0, from: 0.72, to: 1 },
    { row: 2, id: 3, path, segment: 1, from: 0, to: 0.5 },
    { row: 2, id: 3, path, segment: 2, from: 0.5, to: 0.75 },
  ];
  const apply = gateOpenings(new Map([[2, {}]]), cuts);
  assert.deepEqual(apply(3, "FENCE", path), [
    [0, 0, 72, 0],
    [100, 40, 100, 80, 140, 80],
    [160, 80, 180, 80],
  ]);
  assert.equal(apply(3, "RETWALL", path), undefined);
  assert.equal(apply(3, "HEDGE", path), undefined);
  assert.equal(apply(3, "FENCE", path.with(-1, 90)), undefined);
  assert.equal(apply(3, "FENCE", path.slice(0, -2)), undefined);
  assert.equal(apply(2, "FENCE", path), undefined);
  assert.equal(gateOpenings(new Map([[3, {}]]), cuts), undefined);
  assert.equal(gateOpenings(null, cuts), undefined);
});

test("each illustrated approach matches an existing fence in this snapshot", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { streets } = await readCity(),
      lines = streets.perimeters.fences;
    const sites = new Map(Object.entries(studies).map(([row, study]) => [+row, study]));
    const split = gateOpenings(sites, gates);
    const segmentIds = new Map();
    for (const { row, id, path, segment, from, to } of gates) {
      assert.ok(sites.has(row), "No study for row " + row);
      const where = [id, segment].join("/");
      const existing = segmentIds.get(where) ?? [];
      assert.ok(
        existing.every((g) => g.to <= from || g.from >= to),
        "Overlapping fence cuts " + where,
      );
      existing.push({ from, to });
      segmentIds.set(where, existing);
      assert.ok(Number.isInteger(segment) && segment >= 0 && 2 * segment + 3 < path.length);
      assert.ok(0 <= from && from < to && to <= 1);
      const hit = lines.filter(
        ([key, kind, , run]) =>
          key === id && kind === "FENCE" && run.length === path.length && run.every((v, i) => v === path[i]),
      );
      assert.equal(hit.length, 1, "Changed survey line " + id);
      const original = hit[0][3].slice(),
        parts = split(id, "FENCE", hit[0][3]);
      assert.deepEqual(hit[0][3], original);
      const length = (run) =>
        run.reduce(
          (total, x, i) =>
            i % 2 || i < 2 ? total : total + Math.hypot(x - run[i - 2], run[i + 1] - run[i - 1]),
          0,
        );
      const diff = length(original) - parts.reduce((total, p) => total + length(p), 0);
      const removed = gates
        .filter((gate) => gate.id === id)
        .reduce(
          (total, g) => total + length(g.path.slice(g.segment * 2, g.segment * 2 + 4)) * (g.to - g.from),
          0,
        );
      assert.ok(diff > 0 && Math.abs(diff - removed) < 1e-5);
    }
  } finally {
    globalThis.fetch = original;
  }
});

test("separate shared approaches retain the fence between the porches", () => {
  const path = Object.freeze([0, 0, 100, 0, 100, 80]);
  const cut = (row, from, to) => ({ row, id: 17, path, segment: 0, from, to });
  const cuts = [cut(5, 0.6, 0.8), cut(6, 0.1, 0.2)],
    sites = new Map([
      [5, {}],
      [6, {}],
    ]);
  const view = (g) => gateOpenings(sites, g)(17, "FENCE", path);
  assert.deepEqual(view(cuts), [
    [0, 0, 10, 0],
    [20, 0, 60, 0],
    [80, 0, 100, 0, 100, 80],
  ]);
  assert.equal(view([...cuts, cut(6, 0.1, 0.9)]), undefined);
  assert.deepEqual(view([cut(5, 0.1, 0.3), cut(5, 0.3, 0.7)]), [
    [0, 0, 10, 0],
    [70, 0, 100, 0, 100, 80],
  ]);
  sites.delete(5);
  assert.deepEqual(view(cuts), [
    [0, 0, 10, 0],
    [20, 0, 100, 0, 100, 80],
  ]);
});
