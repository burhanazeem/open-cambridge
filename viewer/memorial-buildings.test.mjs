import test from "node:test";
import assert from "node:assert/strict";
import { buildingSectors } from "./memorial-buildings.mjs";
import { layers } from "./memorial-buildings-finish.mjs";
import route from "../walk/memorial-route.json" with { type: "json" };
import records from "../walk/memorial-buildings.json" with { type: "json" };

test("Memorial Drive preserves the source-row links and avoids the landmark study", () => {
  const remaining = new Set(records.map((r) => r[0]));
  assert.equal(remaining.size, records.length);
  for (const row of [17066, 17068, 17067, 17172, 17173]) assert.ok(!remaining.has(row));
  assert.equal(records.find((r) => r[0] === 15706)[2], "baker");
  assert.equal(records.find((r) => r[0] === 4346)[2], "glass");
  assert.ok(records.filter((r) => r[4] === 1).length > 450);
  const blocks = buildingSectors(route, records);
  assert.ok(blocks.size < 180);
  let triangles = 0;
  for (const batch of blocks.values()) {
    for (const [start, row] of batch.rows) {
      assert.ok(Number.isInteger(start));
      assert.ok(remaining.delete(row));
    }
    const g = batch.finish(null).geometry,
      count = g.attributes.position.count;
    assert.ok(g.index.array.every((i) => i < count));
    assert.equal(g.index.count % 3, 0);
    for (const attr of Object.values(g.attributes)) {
      assert.equal(attr.count, count);
      assert.ok(attr.array.every(Number.isFinite));
    }
    triangles += g.index.count / 3;
    g.dispose();
  }
  assert.equal(remaining.size, 0);
  assert.ok(triangles < 500000);
});

test("A narrow wall keeps the fallback material without projecting a door", () => {
  const record = [102, 39, "brick", 2, 0, [0, 0, 0, 20, 0, 0, 20, 0, 220, 0, 0, 220], [0, 1, 2, 2, 3, 0]];
  const [block] = buildingSectors(
    [
      [0, -39],
      [20, -39],
    ],
    [record],
  ).values();
  assert.equal(block.index.length, 6);
  assert.ok(block.layer.every((i) => i === layers.plain));
});

test("Gables preserve both pitches and leave the peak free of clipped windows", () => {
  const record = [
    100,
    42,
    "collegiate",
    2,
    0,
    [0, 0, 0, 360, 0, 0, 360, 0, 240, 180, 0, 350, 0, 0, 240],
    [0, 1, 2, 0, 2, 3, 0, 3, 4],
  ];
  const create = () =>
    [
      ...buildingSectors(
        [
          [0, -42],
          [36, -42],
        ],
        [record],
      ).values(),
    ][0];
  const block = create();
  assert.deepEqual(block, create());
  assert.ok(block.layer.includes(layers.collegiate));
  assert.ok(block.layer.includes(layers.paint));
  assert.ok(block.layer.some((k, i) => k === layers.plain && block.xyz[3 * i + 1] === 35));
  assert.ok(block.layer.every((k, i) => k !== layers.collegiate || block.xyz[3 * i + 1] <= 24));
});

test("All corridor records match Walk rows and building IDs, including the missing-height footprints", async () => {
  const { readFileSync } = await import("node:fs");
  const { gunzipSync } = await import("node:zlib");
  const sites = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  const byRow = new Map(sites.B.map((b) => [b[4], b]));
  for (const record of records) assert.equal(record[7], byRow.get(record[0])[0]);
  assert.equal(records.filter((r) => r[4]).length, 1567);
  const peaks = new Map(records.map((r) => [r[0], Math.max(...r[5].filter((_, i) => i % 3 === 2)) / 10]));
  assert.equal(peaks.get(5275), 135.25);
  assert.equal(peaks.get(18211), 43.6);
  assert.equal(peaks.get(18213), 315);
  for (const row of [17184, 17791, 17930, 17977, 17979, 17981, 18211, 18213]) {
    assert.equal(byRow.get(row)[1], null);
    assert.ok(peaks.get(row) > 0);
  }
});

test("Tall collegiate chimney walls stay solid", () => {
  const record = [
    6831,
    39,
    "collegiate",
    3,
    1,
    [0, 0, 380, 78, 0, 380, 78, 0, 570, 0, 0, 570],
    [0, 1, 2, 2, 3, 0],
  ];
  const [block] = buildingSectors(
    [
      [0, -39],
      [20, -39],
    ],
    [record],
  ).values();
  assert.ok(block.layer.every((i) => i === layers.plain));
});

test("Reviewed finishes apply only to the matching pinned building IDs", async () => {
  const { readFileSync } = await import("node:fs");
  const finishes = JSON.parse(readFileSync(new URL("../walk/memorial-finishes.json", import.meta.url)));
  const byRow = new Map(records.map((r) => [r[0], r]));
  for (const [key, [id, kind]] of Object.entries(finishes)) {
    const r = byRow.get(Number(key));
    assert.equal(r[7], id);
    assert.equal(r[2], kind);
    assert.ok(Object.hasOwn(layers, kind));
  }
  assert.ok(Object.keys(layers).length <= 256);
  const used = (...rows) => {
    const batches = buildingSectors(
      route,
      rows.map((r) => byRow.get(r)),
    );
    return new Set([...batches.values()].flatMap((s) => s.layer));
  };
  const rivermark = used(4295);
  assert.ok(rivermark.has(layers.garage) && !rivermark.has(layers.collegiate));
  assert.ok(used(16558).has(layers.screen));
  assert.ok(used(16941).has(layers.terrace));
  assert.ok(used(4993).has(layers.terraceEnd));
  assert.ok(used(16939).has(layers.terraceLow));
  assert.ok(used(4091).has(layers.green));
  assert.ok(used(14071).has(layers.garage));
  assert.ok(used(14071).has(layers.glass));
  assert.ok(used(15698).has(layers.arch));
  assert.ok(used(15774).has(layers.millTop));
});

test("Drawing the separate Hyatt pavilion removes overlapping hotel faces only in the illustration", () => {
  const hotel = records.find((r) => r[0] === 3476),
    pavilion = records.find((r) => r[0] === 16559);
  const n = (...rows) => [...buildingSectors(route, rows).values()].reduce((a, b) => a + b.index.length, 0);
  const old = JSON.stringify(hotel);
  assert.ok(n(hotel, pavilion) < n(hotel) + n(pavilion));
  assert.equal(JSON.stringify(hotel), old);
});
