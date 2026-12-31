import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { insidePolygon } from "./footprint.mjs";
import { frontage } from "./district-frontage.mjs";
import { buildingSite, createTerrain } from "./terrain.js";
import { studies as older } from "./district-harvard.mjs";
import { studies, draw } from "./neighborhood-harvard.mjs";
import { gambrel } from "./neighborhood-harvard-brattle.mjs";
import { roofs } from "./neighborhood-harvard-museum.mjs";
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
  const shape = (drawnOnFootprint(b, s) ? undefined : models.get(row)) ?? s.fittedFallback?.(b) ?? fallback(b, s.height);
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
    // A reviewed exterior record needs a study that names it, as in Walk.
    assert.equal(b[9]?.name, s.recorded, String(row));
    assert.ok(!Object.hasOwn(older, row), String(row));
    assert.equal(Boolean(b[6]), models.has(row), String(row));
    if (row === 8273) {
      assert.ok(!b[6] && s.sourcePeak === null && s.sourceDate === null);
      assert.equal(s.sourceHeight, b[1]);
      assert.equal(s.peak, 94.2);
      assert.equal(s.height, 21.22);
      assert.equal(s.ring, JSON.stringify(b[3]));
      assert.equal(s.sourceParcels, JSON.stringify(b[5]));
    } else if (row === 8418) {
      assert.ok(!b[6] && s.sourceHeight === b[1] && s.sourceHeight === 59.1);
      assert.equal(s.height, 14.2);
      assert.equal(s.peak, 53);
    } else if (row === 16766) {
      assert.ok(!b[6] && s.sourceHeight === 41.5 && b[1] === 41.5);
      assert.equal(s.height, 9.85);
      assert.equal(s.dependsOn, 16767);
    } else if (row === 16771) {
      assert.ok(drawnOnFootprint(b, s) && s.sourceHeight === b[1] && s.sourceHeight === 68.4);
      assert.equal(s.height, 14.2);
      assert.equal(s.peak, 38.2);
    } else if (row === 16929) {
      assert.ok(!b[6] && s.sourceHeight === b[1] && s.sourceHeight === 86.5);
      assert.equal(s.height, 82.9);
    } else if (row === 8498) {
      assert.ok(!b[6] && s.sourceHeight === b[1] && s.sourceHeight === 135.9);
      assert.equal(s.height, 118);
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

test("St. John’s keeps the stair turret separate from the asymmetric spire and its terminal", () => {
  const [front, ...sides] = survey(8355);
  const b = stock.get(8355);
  assert.equal(b[1], 136.1);
  assert.deepEqual(b[5], [[4104, 100]]);
  assert.equal(b[6][4], 121.13);
  // The west return is shortened by the stair turret. It has a single
  // opening, while the full Brattle Street face has two.
  const west = sides.find((f) => f.bearing > 276 && f.bearing < 277 && f.h > 55);
  for (const [dist, mobile] of [[46, false], [85, true], [327, true]]) {
    const ops = record(front, dist, mobile);
    const slats = (items) => items.filter((op) =>
      op[0] === "box" && op[2] > 40 && op[2] < 50 && op[4] > 3 && op[5] > 1.6 && op[5] < 1.7);
    assert.equal(slats(ops).length, 8);
    assert.equal(slats(record(west, dist, mobile)).length, 4);
    const cap = ops.filter(([kind, path, d, c, plane]) =>
      kind === "form" && plane === "plan" &&
      path.every(([x, y, z]) => x < 2 && y > 47 && y < 57 && z < -9));
    assert.equal(cap.length, 15 * 4);
    const shaft = ops.filter(([kind, x, y, z, w, h]) => kind === "column" && y > 120 && h > 8);
    assert.equal(shaft.length, 1);
    const [, x, y, z, , h] = shaft[0];
    assert.ok(Math.abs(x - 10.75) < 0.02 && Math.abs(z + 10.99) < 0.02);
    assert.ok(y + h > 135 && y + h <= b[1]);
    assert.equal(ops.filter(([kind, u, v, d, width]) =>
      kind === "box" && u === x && d === z && v > y && v < y + h && width > 4).length, 1);
  }
});

test("Longfellow Park closes the stepped roof on the current outline and keeps the porch open", () => {
  const b = stock.get(8273), s = studies[8273];
  const { vertices, index } = s.fittedFallback(b);
  const ring = b[3][0][0], edges = new Map();
  const at = i => vertices.slice(i * 3, i * 3 + 3);
  let roofArea = 0, outlineArea = 0;
  for (let i = 0; i < index.length; i += 3) {
    const face = index.slice(i, i + 3), [a, b, c] = face.map(at);
    for (let j = 0; j < 3; j++) {
      const edge = [face[j], face[(j + 1) % 3]].sort((a, b) => a - b).join("/");
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
    if (Math.min(a[2], b[2], c[2]) > 0)
      roofArea += ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  }
  for (let i = 0; i < ring.length; i += 2) {
    const k = (i + 2) % ring.length;
    outlineArea += (ring[i] * ring[k + 1] - ring[i + 1] * ring[k]) / 200;
  }
  assert.ok(Math.abs(roofArea - Math.abs(outlineArea)) < 0.001);
  assert.ok([...edges.values()].every(n => n === 2));
  assert.deepEqual(new Set(vertices.filter((_, i) => i % 3 === 2)), new Set([0, 12.05, 21.22]));
  const [front, ...rest] = survey(8273);
  const pen = Object.fromEntries(["box", "column", "sign", "form", "glass", "apron"].map(kind => [kind, () => {}]));
  const frames = [front, ...rest].map(f => ({ ...f, fine: true, mobile: false, dist: 41 }));
  for (const f of frames) draw(f, pen, s);
  assert.equal(frames[0].recess, 7.12);
  assert.deepEqual(frames.filter(f => f.omit).map(f => Math.round(f.w * 100)).sort(), [702, 721]);
  for (const [dist, mobile] of [[41, false], [85, true], [760, true]]) {
    const ops = record(front, dist, mobile);
    const tips = ops.filter(([kind, path]) => kind === "form" &&
      path.some(([, y]) => y > 90) && projectedArea(path, "plan") > 1);
    assert.equal(tips.length, 8);
    for (const [, path] of tips) assert.deepEqual(path[2], [12.41, b[1], -11.04]);
    assert.equal(ops.filter(([kind, x, y, z, d, h]) =>
      kind === "column" && Math.abs(z + 0.7) < 0.02 && h > 14).length, 4);
    assert.equal(ops.filter(([kind]) => kind === "sign").length, 0);
  }
});

test("Holy Trinity keeps its cross on the conical roof and its hall entrance facing Sparks Street", () => {
  const b = stock.get(9157), study = studies[9157];
  assert.equal(study.sourceParcels, JSON.stringify(b[5]));
  assert.equal(study.sourcePeak, b[6][4]);
  assert.equal(study.sourceDate, b[6][0]);
  assert.equal(study.sourceHeight, 93);
  const frames = survey(9157), [front] = frames;
  const fit = (bearing, width) => {
    const found = frames.filter(f => Math.abs(f.bearing - bearing) < 0.03 && Math.abs(f.w - width) < 0.03);
    assert.equal(found.length, 1);
    return found[0];
  };
  const hall = fit(68.9, 21.8), arcade = fit(69.57, 25.18), southwest = fit(160.17, 87.84);
  const cone = front.roof.filter(tri => tri.some(([x, y, z]) => z > 87));
  assert.equal(cone.length, 16);
  const [X, Y, summit] = cone[0].find(([x, y, z]) => z > 87);
  const x = (X - front.X) * front.u + (Y - front.Y) * front.v;
  const z = (X - front.X) * front.v - (Y - front.Y) * front.u;
  for (const [dist, mobile] of [[37, false], [68, true], [311, true]]) {
    const top = record(front, dist, mobile);
    const panels = top.filter(([op, path, d, c, side]) =>
      op === "form" && side === "plan" && path.some(([, y]) => y > 87));
    assert.equal(panels.length, 3 * cone.length);
    const upright = top.filter(([op, a, h, t, w, rise]) =>
      op === "box" && a === x && t === z && h === summit && rise > 4);
    assert.equal(upright.length, 1);
    assert.ok(upright[0][2] + upright[0][5] <= b[1]);
    const porch = record(hall, dist, mobile);
    assert.equal(porch.filter(([op, a, h, t, w, rise]) => op === "column" && rise > 9).length, 4);
    assert.equal(record(southwest, dist, mobile).filter(([op]) => op === "column").length, 0);
    assert.equal(record(arcade, dist, mobile).filter(([op]) => op === "glass").length, 5);
    assert.ok(porch.every(([op]) => op !== "sign"));
  }
});

test("church approach paving stops clear of public road surfaces", () => {
  for (const row of [8355, 8273, 9157]) {
    let paths = 0;
    for (const f of survey(row)) {
      for (const [kind, path] of record(f)) {
        if (kind !== "apron") continue;
        paths++;
        for (const [i, [x, z]] of path.entries()) {
          const [a, b] = path[(i + 1) % path.length];
          const n = Math.ceil(Math.hypot(a - x, b - z) / 3);
          for (let j = 0; j < n; j++) {
            const along = x + j * (a - x) / n, out = z + j * (b - z) / n;
            const X = f.X + along * f.u + out * f.v, Y = f.Y + along * f.v - out * f.u;
            assert.ok(!streets.roads.some(p => insidePolygon(p, 10 * X, 10 * Y)), row + " paving at " + [X, Y]);
          }
        }
      }
    }
    assert.ok(paths > 0, String(row));
  }
});

test("St. Paul’s keeps the four belfry and eight lantern openings on the E-3 survey", () => {
  const b = stock.get(16653), study = studies[16653], shape = models.get(16653);
  assert.deepEqual(b[6], ["2010-04-14", 87.3, "id+overlap", "E-3", 162.729]);
  assert.ok(study.requiresTerrain, "Circuit has its own church");
  const { faces } = wallPlanes(shape, dimensions(shape), null, null, null, () => {});
  const source = structuredClone(faces.map(([triangle]) => triangle));
  const openings = [], finials = [], sides = districtFrames(b, faces, study, streets);
  for (const { f, tris } of sides) {
    const peak = f.base + f.h;
    if (peak < 128 || f.w < 3) continue;
    const lantern = peak > 150;
    // Use the same triangles as the renderer, including the split Bow Street elevation.
    const surface = (triangles) =>
      triangles.reduce((sum, [tri]) => sum + projectedArea(
        tri.map(([x, y, h]) => [(x - f.X) * f.u + (y - f.Y) * f.v, h]), "wall",
      ), 0);
    const ops = record(f);
    const pillars = ops.filter(([op, , , , , h, c]) => op === "column" && h > 8 && c === 0xd9bd8e);
    for (const [op, , y, , , h] of ops)
      if (op === "column" && f.base + y + h > 170) finials.push(f);
    assert.equal(pillars.length, lantern ? 1 : 2);
    if (!lantern) {
      const hands = ops.filter(([op, path, , c]) => op === "form" && path.length === 4 && c === 0xf5ce6d);
      assert.equal(hands.length, 2);
    }
    for (const dist of [45, 410]) {
      const wall = { ...f, dist, fine: dist < 195 };
      assert.ok(draw(wall, { column() {}, box() {}, form() {} }, study));
      const loss = surface(tris) - surface(tris.flatMap(wall.recess));
      assert.ok(Math.abs(loss - (lantern ? 4.98 * 12.28 : 7.56 * 19.31)) < 0.002);
    }
    openings.push(lantern);
  }
  assert.equal(finials.length, 1);
  assert.equal(openings.length, 12);
  assert.equal(openings.filter(Boolean).length, 8);
  assert.deepEqual(faces.map(([triangle]) => triangle), source);
});

test("The Mount Auburn return fits inside the original parish footprint", () => {
  const row = 16653, b = stock.get(row);
  const f = survey(row).find((g) => Math.abs(g.bearing - 205.39) < .05 && Math.abs(g.w - 33.79) < .05);
  const wall = { ...f, dist: 50, fine: true };
  assert.ok(draw(wall, { column() {}, box() {}, form() {} }, studies[row]));
  const point = (x, h) => [f.X + f.u * x, f.Y + f.v * x, h];
  const reg = { nx: f.v, ny: -f.u };
  const [[corners]] = wall.recess([[point(0, 0), point(f.w, 0), point(0, 52)], null, reg]);
  for (const [x, y] of corners) {
    assert.ok(Math.abs((x - f.X) * f.v - (y - f.Y) * f.u - 19.89) < .001);
    assert.ok(b[3].some((ring) => insidePolygon(ring, 10 * x, 10 * y)));
  }
  assert.ok(!wall.walkLevel && !wall.omit);
});

test("The Lampoon’s tower and four gables sit on the E-3 survey with one drawing for the angled walls", () => {
  const b = stock.get(6363), study = studies[6363];
  assert.deepEqual(b[6].slice(0, 4), ["2010-04-14", 95.7, "id+overlap", "E-3"]);
  assert.equal(b[6][4], study.sourcePeak);
  const frames = survey(6363), front = frames.find((f) => f.front);
  for (const f of frames) if (f !== front) assert.deepEqual(record(f), []);
  const { vertices } = models.get(6363);
  // Tower wall vertices stay within the drawn drum and its eaves.
  const [cx, cy] = [-1433.4, -2321], drum = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const r = Math.hypot(vertices[i] - cx, vertices[i + 1] - cy);
    if (r < 9.7 && r > 8) drum.push(r);
  }
  assert.ok(drum.length > 20);
  assert.ok(drum.every((r) => r < 9.62), "dome covers the surveyed drum");
  for (const [dist, mobile] of [[45, false], [240, false], [410, false], [60, true], [200, true]]) {
    const ops = record(front, dist, mobile);
    const flat = ops.flatMap((op) => op.flat(Infinity)).filter((v) => typeof v === "number");
    assert.ok(ops.length > 200 && flat.every(Number.isFinite));
  }
  const near = record(front, 45).length, away = record(front, 410).length;
  assert.ok(away < near / 4, away + " / " + near);
});

test("The Science Center steps down to the plaza on surveyed levels and gives way to a changed record", () => {
  const b = stock.get(8498), study = studies[8498], shape = study.fittedFallback(b);
  // Highest roof over a point, in feet along and across the building.
  const roofAt = (a, n) => {
    const t = (15.7 * Math.PI) / 180, x = -1269.85 + a * Math.cos(t) - n * Math.sin(t), y = -565.15 + a * Math.sin(t) + n * Math.cos(t);
    let top = 0;
    for (let i = 0; i < shape.index.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => shape.vertices.slice(3 * shape.index[i + k], 3 * shape.index[i + k] + 3));
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      if (Math.abs(area) < 1e-6) continue;
      const u = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / area;
      const v = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / area;
      if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]));
    }
    return top;
  };
  // Median first returns from the 2021 USGS survey over each flat roof.
  for (const [a, n, h] of [[16, -129, 40.7], [16, -100, 53.3], [16, -72, 66.2], [16, -41, 78.9], [16, -13, 91.7], [16, 50, 118],
    [16, 76, 90.1], [-186, 62, 52.9], [-82, 62, 78.9], [120, -110, 27.6], [170, -30, 53.3]])
    assert.ok(Math.abs(roofAt(a, n) - h) < 0.3, a + "," + n + " " + roofAt(a, n));
  // The lecture hall roof crests partway out from the shared center.
  assert.ok(Math.abs(roofAt(-138, -11) - 20.3) < 0.6 && roofAt(-138, 12) < 18 && roofAt(-138, -55) < 16);
  for (const [k, v] of [[1, 140], [3, []], [5, []], [6, ["2030-01-01", 90, "id", "E-3", 118]]]) assert.equal(study.fittedFallback(b.with(k, v)), undefined);
  const frames = survey(8498), front = frames.find((f) => f.front);
  for (const f of frames) if (f !== front) assert.deepEqual(record(f), []);
  assert.ok(record(front, 500).length < record(front, 45).length / 2);
});

test("Brattle Hall opens its marquee without changing any other City wall or an edited mesh", () => {
  const study = studies[7349], model = models.get(7349), size = dimensions(model);
  assert.deepEqual(stock.get(7349)[6].slice(0, 5), ["2010-04-14", 94.3, "id+overlap", "E-3", study.sourcePeak]);
  const local = (i) => {
    const x = model.vertices[3 * i] + 2566, y = model.vertices[3 * i + 1] + 1628;
    return [0.83867 * y - 0.54464 * x, -0.54464 * y - 0.83867 * x, model.vertices[3 * i + 2] - size.base];
  };
  const display = study.displayShape(model, size);
  assert.equal(display.vertices, model.vertices);
  assert.equal(display.index.length, model.index.length - 24);
  const triangles = (shape) => Array.from({ length: shape.index.length / 3 }, (_, i) => [...shape.index.slice(3 * i, 3 * i + 3)]);
  const before = new Set(triangles(model).map(String)), after = new Set(triangles(display).map(String));
  const gone = [...before].filter((t) => !after.has(t)), added = [...after].filter((t) => !before.has(t));
  assert.equal(added.length, 2);
  // Only the block in front of the door goes, and the wall closes behind it.
  for (const t of gone) assert.ok(t.split(",").some((i) => local(+i)[1] < -58) && t.split(",").every((i) => local(+i)[2] < 16.6));
  for (const t of added) assert.ok(t.split(",").every((i) => Math.abs(local(+i)[1] + 55.4) < 0.1));
  const moved = { ...model, vertices: model.vertices.map((v, i) => (i % 3 === 0 ? v + 20 : v)) };
  assert.equal(study.displayShape(moved, size), moved);
  // The trim and green roof follow all five surveyed points of the gable.
  for (const [a, h] of gambrel)
    assert.ok(Array.from({ length: model.vertices.length / 3 }, (_, i) => local(i)).some(([A, n, H]) => n < -55 && Math.hypot(a - A, h - H) < 0.15), a + "," + h);
  const frames = survey(7349), front = frames.find((f) => f.front);
  for (const f of frames) if (f !== front) assert.deepEqual(record(f), []);
  assert.ok(record(front, 410).length < record(front, 45).length / 4);
});

test("The University Museum’s ten roofs meet the 2021 survey and stay near the City outline", () => {
  const b = stock.get(16929), study = studies[16929], shape = study.fittedFallback(b);
  const t = (-74 * Math.PI) / 180, world = (a, n) => [-868 + a * Math.cos(t) - n * Math.sin(t), 197 + a * Math.sin(t) + n * Math.cos(t)];
  const roofAt = (a, n) => {
    const [x, y] = world(a, n);
    let top = 0;
    for (let i = 0; i < shape.index.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => shape.vertices.slice(3 * shape.index[i + k], 3 * shape.index[i + k] + 3));
      const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
      if (Math.abs(area) < 1e-6) continue;
      const u = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / area;
      const v = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / area;
      if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2]));
    }
    return top;
  };
  // Median first returns along ridges and halfway down the slopes.
  for (const [a, n, h] of [[-150.5, -102, 81.7], [-175.5, -102, 72.6], [137.5, -102, 80.7], [162.5, -102, 73.3], [-65, -98, 72.3], [-65, -118, 66.4],
    [55, -118, 66.7], [-5.5, -124, 82.8], [-17.5, -124, 74.2], [6.5, -61, 73.6], [-152, 35, 72.4], [-168, 105, 66.3], [-149, 134, 65.2], [-100, 38, 71.8],
    [142, 70, 72.5], [122, 10, 67.4], [92, 25.5, 66.6], [140, 98, 72.7], [109.5, 119.5, 68.1]])
    assert.ok(Math.abs(roofAt(a, n) - h) < 1.01, a + "," + n + " " + roofAt(a, n) + " / " + h);
  assert.equal(roofs.length, 10);
  // Every outside corner lies on the City footprint to within three feet.
  const ring = b[3][0][0], edge = ([x, y]) => {
    let best = Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length, [ax, ay, bx, by] = [ring[i], ring[i + 1], ring[j], ring[j + 1]].map((v) => v / 10);
      const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
      best = Math.min(best, Math.hypot(ax + k * (bx - ax) - x, ay + k * (by - ay) - y));
    }
    return best;
  };
  for (const { corners } of roofs) for (const [a, n] of corners) {
    const p = world(a, n);
    assert.ok(insidePolygon(b[3][0], 10 * p[0], 10 * p[1]) || edge(p) < 3, a + "," + n);
  }
  for (const [k, v] of [[1, 90], [3, []], [5, []], [6, ["2030-01-01", 90, "id", "E-3", 80]]]) assert.equal(study.fittedFallback(b.with(k, v)), undefined);
  const frames = survey(16929), front = frames.find((f) => f.front);
  for (const f of frames) if (f !== front) assert.deepEqual(record(f), []);
  assert.ok(record(front, 500).length < record(front, 45).length / 4);
});
