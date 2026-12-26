import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { frontage } from "./district-frontage.mjs";
import { buildingSite, createTerrain } from "./terrain.js";
import { studies as older } from "./district-harvard.mjs";
import { studies, draw } from "./neighborhood-harvard.mjs";
import { gates } from "./neighborhood-harvard-gates.mjs";

const read = (path) => readFileSync(new URL("../walk/" + path, import.meta.url));
const unpack = (path) => JSON.parse(gunzipSync(read(path)));
const { B, P } = unpack("sites.dat");
const terrain = createTerrain(JSON.parse(read("../data/terrain.json")));
const streets = unpack("streets.json.gz");
const stock = new Map(B.filter((b) => Object.hasOwn(studies, b[4])).map((b) => [b[4], b]));
const tiles = new Set([...stock.values()].map((b) => b[6]?.[3]).filter(Boolean));
const models = new Map();
for (const tile of tiles) {
  const raw = read("tiles/" + tile + ".bin");
  const u = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let i = 1;
  for (let n = 0; n < u[0]; n++) {
    const row = u[i],
      floor = v[i + 1],
      split = i + 4 + u[i + 2] * 3,
      end = split + u[i + 3] * 3;
    if (stock.has(row))
      models.set(row, { floor, vertices: v.subarray(i + 4, split), index: u.subarray(split, end) });
    i = end;
  }
}

// Work on the same broken eaves and terrain datum as Walk. Recompute
// coordinates rather than injecting a guessed flat rectangle into draw.
const views = new Map();
function survey(row) {
  if (views.has(row)) return views.get(row);
  const b = stock.get(row),
    s = studies[row],
    roof = [];
  b.address = P[b[5][0][0]][0];
  const ring = b[3].flatMap((part) => part[0]),
    xs = ring.filter((_, i) => i % 2 === 0),
    ys = ring.filter((_, i) => i % 2);
  b.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((t) => 0.1 * t);
  const shape = models.get(row) ?? fallback(b, s.height);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
  const frames = districtFrames(b, faces, s, streets).map(({ f }) => f);
  assert.equal(frames.filter((f) => f.front).length, 1, String(row));
  if (s.seams) Object.assign(frames[0], { walls: faces, roof });
  const { base } = buildingSite(b, terrain, streets);
  for (const f of frames)
    f.rise = (x, z = 0) => terrain.elevationAt(f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u) - base;
  views.set(row, frames);
  return frames;
}
function record(frame, dist = 44, mobile = false, hill = true) {
  const f = { ...frame, dist, mobile, fine: dist < (mobile ? 105 : 195) };
  if (!hill) delete f.rise;
  const ops = [],
    p = {};
  for (const op of ["box", "column", "sign", "form", "glass", "apron"])
    p[op] = (...args) => ops.push([op, ...args]);
  const s = studies[f.row];
  if (!draw(f, p, s)) frontage(f, p, s);
  return ops;
}

test("Old Cambridge studies keep their City IDs and leave Square and Yard studies intact", () => {
  assert.equal(stock.size, Object.keys(studies).length);
  for (const [row, b] of stock) {
    const s = studies[row];
    assert.equal(b[0], s.id, String(row));
    assert.equal(b[2], s.type ?? "BLDG");
    assert.ok(!b[9] && !Object.hasOwn(older, row), String(row));
    assert.equal(Boolean(b[6]), models.has(row), String(row));
    if (row === 8418) {
      assert.ok(!b[6] && s.sourceHeight === b[1] && s.sourceHeight === 59.1);
      assert.equal(s.height, 14.2);
      assert.equal(s.peak, 53);
    } else if (row === 16766) {
      assert.ok(!b[6] && s.sourceHeight === 41.5 && b[1] === 41.5);
      assert.equal(s.height, 9.85);
      assert.equal(s.dependsOn, 16767);
    } else if (row === 16771) {
      assert.ok(!b[6] && s.sourceHeight === b[1] && s.sourceHeight === 68.4);
      assert.equal(s.height, 14.2);
      assert.equal(s.peak, 38.2);
    } else assert.ok(!s.height && !s.peak && !s.soffit);
  }
});

function projectedArea(path, plane) {
  const coords = path.map(([x, y, z = 0]) =>
    plane === "plan" ? [x, z] : plane === "side" ? [z, y] : [x, y],
  );
  const area = coords.reduce((sum, [x, y], i) => {
    const [a, b] = coords[(i + 1) % coords.length];
    return sum + x * b - y * a;
  }, 0);
  return Math.abs(area) * 0.5;
}

test("Surveyed walls emit finite nonempty details and valid profiles at each distance and grade", () => {
  const limits = [
    [44, false, true],
    [65, true, true],
    [135, false, false],
    [395, true, true],
    [440, false, true],
  ];
  for (const row of stock.keys())
    for (const [dist, mobile, hill] of limits) {
      let count = 0;
      for (const frame of survey(row)) {
        const ops = record(frame, dist, mobile, hill);
        count += ops.length;
        for (const [op, ...a] of ops) {
          const dims = op === "box" ? 3 : op === "form" || op === "apron" ? 0 : 2;
          const finite = a.flat(2).every((n) => n === null || typeof n === "string" || Number.isFinite(n));
          const valid = dims
            ? a.slice(3, 3 + dims).every((d) => d > 0.001)
            : projectedArea(a[0], a[3]) > 0.00002;
          if (!finite || !valid) assert.fail(row + " " + op + " " + JSON.stringify(a));
        }
      }
      assert.ok(count > 0 && count < 12000, row + " painting operations " + count);
    }
});

test("Russell’s lantern has eight raised panels and one gilt cap, Claverly follows both bows", () => {
  const [f, ...rest] = survey(16687);
  assert.ok(Math.abs(f.w - 78.43) < 0.06);
  assert.equal(rest.filter((g) => g.base > 82 && g.h > 11 && g.w > 4.7).length, 8);
  assert.equal(
    record(f).filter(([op, path, z, color, axis]) => op === "form" && axis === "plan").length,
    100,
  );
  const [cl, ...parts] = survey(6724);
  assert.ok(Math.abs(cl.w - 55.49) < 0.02);
  assert.ok(parts.filter((g) => g.w < 5 && g.h > 60 && record(g).some(([op]) => op === "glass")).length >= 8);
});

test("Apertures follow individual survey breaks with no duplicate shop names", () => {
  for (const [row, count] of [
    [16677, 4],
    [6497, 3],
  ]) {
    const n = survey(row).filter(
      (g) => g.base > 22 && g.w < 5 && record(g).some(([op]) => op === "glass"),
    ).length;
    assert.equal(n, count, String(row));
  }
  const tags = survey(7227)
    .flatMap((f) => record(f))
    .filter(([op]) => op === "sign")
    .map((op) => op[6])
    .sort();
  assert.deepEqual(tags, ["MIKE’S PASTRY", "THE HOURLY OYSTER HOUSE"]);
  const [arcade] = survey(7227);
  const bridge = record(arcade).filter(([op, x, y, z]) => op === "glass" && z < -15);
  assert.equal(bridge.length, 12);
});

test("Gaps align with the width of the approach in the supporting facade frame", () => {
  for (const [row, center, width] of [
    [8141, 18.3, 6.7],
    [6424, 9.39, 5.96],
    [6554, 22.61, 7],
    [6352, 75.88, 38],
    [6784, 41.91, 7.103],
    [6667, 17.38, 7.6],
    [6783, 9.79, 10.5],
  ]) {
    const [f] = survey(row);
    const xs = gates
      .filter((g) => g.row === row)
      .flatMap(({ segment, path, from, to }) => {
        const k = segment * 2;
        return [from, to].map((u) => {
          const x = (path[k] + (path[k + 2] - path[k]) * u) / 10 - f.X;
          const y = (path[k + 1] + (path[k + 3] - path[k + 1]) * u) / 10 - f.Y;
          return f.u * x + f.v * y;
        });
      });
    assert.ok(Math.abs(Math.min(...xs) - (center - width / 2)) < 0.024, String(row));
    assert.ok(Math.abs(Math.max(...xs) - (center + width / 2)) < 0.024, String(row));
  }
});

test("Mason’s two porch clearances follow the same fence in survey order", () => {
  const [f] = survey(8245),
    both = gates.filter((g) => g.row === 8245);
  assert.equal(both.length, 2);
  const [a, b] = both;
  assert.equal(a.segment, b.segment);
  assert.equal(a.id, b.id);
  assert.deepEqual(a.path, b.path);
  assert.ok(a.from < a.to && a.to < b.from && b.from < b.to);
  for (const [index, { segment, path, from, to }] of both.entries()) {
    const k = 2 * segment;
    const dx = (path[k + 2] - path[k]) / 10,
      dy = (path[k + 3] - path[k + 1]) / 10;
    const t = (from + to) / 2;
    const x = (path[k] / 10 + t * dx - f.X) * f.u + (path[k + 1] / 10 + t * dy - f.Y) * f.v;
    assert.ok(Math.abs(x - [12.03, -23.1][index]) < 0.02);
    assert.ok(Math.abs((to - from) * Math.abs(dx * f.u + dy * f.v) - 8.6) < 0.02);
  }
});

test("The chapel’s bands follow the nine existing spire facets in both close and distant views", () => {
  const [tower] = survey(8355);
  assert.ok(Math.abs(tower.w - 20.58) < 0.02);
  assert.equal(tower.walls.filter(([tri]) => tri.some((pt) => pt[2] > 120)).length, 9);
  for (const d of [54, 342]) {
    const bands = record(tower, d).filter(([op, path]) => op === "form" && path.every(([, y]) => y > 67));
    assert.equal(bands.length, 9 * 5);
    assert.ok(
      bands.every(([, path]) =>
        path.every(([x, y, z]) => x > 1.9 && x < 19.5 && y < 121 && z < -0.9 && z > -18),
      ),
    );
  }
});

test("Burnham keeps separate north and south ridges after lowering the fallback eaves", () => {
  const [front] = survey(16771);
  assert.ok(Math.abs(front.w - 30.897) < 0.003);
  assert.ok(Math.abs(front.h - 14.2) < 0.003);
  assert.equal(stock.get(16771)[1], 68.4);
  for (const d of [38, 450, 678]) {
    const ops = record(front, d);
    const pts = ops
      .filter(([op, path, z, color, axis]) => op === "form" && axis === "plan")
      .flatMap((op) => op[1]);
    const peak = Math.max(...pts.map((pt) => pt[1]));
    assert.ok(Math.abs(peak - 38.178) < 0.02 && peak <= studies[16771].peak);
    assert.ok(pts.some(([x, y, z]) => Math.abs(x - 15.44) < 0.02 && y > 33 && y < 34 && Math.abs(z) < 0.051));
    assert.ok(pts.some(([x, y, z]) => Math.abs(x - 10.65) < 0.02 && y > 38 && z < -99));
    const [reed] = survey(17000);
    assert.equal(
      record(reed, d).filter(
        ([op, path]) =>
          op === "form" &&
          path.length === 4 &&
          path.every(([, y, z]) => y > 10 && y < 12.3 && Math.abs(z - 1.124) < 0.001),
      ).length,
      11,
    );
  }
});

test("Friends link fits the retained neighboring eaves and ridge at current terrain heights", () => {
  const [f] = survey(16767);
  survey(16766);
  for (const r of [16766, 16767]) {
    assert.equal(studies[r].ring, JSON.stringify(stock.get(r)[3]));
  }
  const project = (X, Y) => [(X - f.X) * f.u + (Y - f.Y) * f.v, (X - f.X) * f.v - (Y - f.Y) * f.u];
  const rel = (r) => buildingSite(stock.get(r), terrain, streets).base;
  const ceiling = studies[16766].height + rel(16766) - rel(16767);
  assert.ok(ceiling > 9.5 && ceiling < 9.7);
  const ring = stock.get(16766)[3][0][0];
  for (let i = 0; i < ring.length; i += 2) {
    const [x, z] = project(ring[i] / 10, ring[i + 1] / 10);
    assert.ok(x > -26 && x < 0.5 && z > -24.9 && z < -11.8);
  }
  const shape = models.get(16767),
    b = stock.get(16767),
    slope = [];
  wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, (t) => {
    const tri = t.map(([X, Y, h]) => [...project(X, Y), h]);
    if (tri.some(([x]) => x < -26) && tri.every(([x, z]) => x < 0.5 && z > -25.2 && z < -11))
      slope.push(...tri);
  });
  assert.equal(slope.length, 18);
  assert.ok(slope.every(([, , h]) => h > ceiling + 0.95));
  assert.equal(slope.filter(([x, z, h]) => x < -26 && z > -19 && z < -18 && h > 15.4).length >= 1, true);
});
