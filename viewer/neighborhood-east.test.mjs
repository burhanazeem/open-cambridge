// Street geometry checks for the eastern studies use only the local Walk
// snapshot, independent of the browser, renderer and current network state.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { auburnTree } from "./neighborhood-east-crowns.mjs";
import { addTree, treeShapes, toItem } from "./tree-mesh.mjs";
import { buildingSite, createTerrain } from "./terrain.js";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { readCity } from "./context.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { districtStudy, districtHeight, stationWork } from "./districts.mjs";
import { ensureTiles, shellInputs } from "./houses.js";
import { draw, studies } from "./neighborhood-east.mjs";

async function snapshot() {
  const saved = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { B, streets } = await readCity();
    const rows = B.filter((b) => studies[b[4]]);
    await Promise.all(rows.filter((b) => b[6]).map((b) => ensureTiles(b.box[0], b.box[1])));
    const { houses } = shellInputs(rows, 1e5, 1e5);
    const models = new Map(houses.map(({ row, model }) => [row, model]));
    const sites = new Map();
    for (const b of rows) {
      const row = b[4],
        study = studies[row],
        roof = [];
      const shape = (drawnOnFootprint(b, study) ? undefined : models.get(row)) ?? fallback(b, study.height ?? b[1]);
      const size = dimensions(shape, study.supported);
      const display = study.displayShape?.(shape, size) ?? shape;
      const { faces } = wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, study, streets).map(({ f }) => f);
      if (study.seams) Object.assign(frames[0], { roof, walls: faces });
      sites.set(row, { b, frames, study, roof, shape, size, display, faces });
    }
    return { B, sites, streets };
  } finally {
    globalThis.fetch = saved;
  }
}
const { B, sites, streets } = await snapshot();

function trace(row, dist = 35, mobile = false) {
  const { frames, study } = sites.get(row);
  const actions = { box: [], column: [], form: [], sign: [], glass: [], clearGlass: [], apron: [] };
  for (const ref of frames) {
    const f = { ...ref, mobile, dist, fine: dist < (mobile ? 105 : 195) };
    const p = Object.fromEntries(
      Object.keys(actions).map((k) => [k, (...args) => actions[k].push({ f, args })]),
    );
    draw(f, p, study);
  }
  return actions;
}

test("Auburn Court addresses select three independent copies of the surveyed shells", () => {
  for (const [n, id, w] of [[4256, "665-18", 19.45], [4290, "665-10", 24.31], [4299, "665-9", 22.92]]) {
    const { b, frames, study, shape, size, display } = sites.get(n);
    assert.equal(b[0], id);
    assert.equal(districtStudy(b), study);
    assert.equal(districtStudy(b, false), undefined);
    assert.equal(districtStudy(b.with(5, [[8959, 99]])), undefined);
    assert.equal(districtStudy(b.with(6, b[6].with(0, "2011-01-01"))), undefined);
    assert.equal(districtStudy(b.with(1, b[1] + 1)), undefined);
    assert.ok(frames[0].front && Math.abs(frames[0].w - w) < 0.01);
    assert.notEqual(shape.vertices, display.vertices);
    const v = shape.vertices.slice(), i = shape.index.slice();
    assert.deepEqual(study.displayShape(shape, size), display);
    assert.deepEqual(shape.vertices, v);
    assert.deepEqual(shape.index, i);
    assert.equal(study.displayShape(shape, { ...size, base: size.base + 0.01 }), shape);
    const changed = { ...shape, vertices: v };
    v[0] += 0.01;
    assert.equal(study.displayShape(changed, size), changed);
    const flipped = { ...shape, index: i };
    [i[0], i[1]] = [i[1], i[0]];
    assert.equal(study.displayShape(flipped, size), flipped);
  }
  assert.deepEqual(sites.get(4299).b[5], [[8959, 89.695], [12688, 10.305]]);
  for (const n of [14014, 14030, 16582, 16583, 16584, 16588]) assert.ok(!sites.has(n));
});

test("Close and street-distance branches clear the Auburn Court walls and open decks", () => {
  const data = name => JSON.parse(gunzipSync(readFileSync(new URL("../walk/tree-" + name + ".json.gz", import.meta.url))));
  const shapeAt = treeShapes(data("inventory"), data("shapes"));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const byRow = new Map(B.map(b => [b[4], b]));
  const mesh = () => ({ pos: [], uv: [], col: [], ix: [], off: [], tone: [], fade: [] });
  for (const [row, trees] of [[4256, [6020]], [4299, [5204, 5205, 5244]], [4290, [5215, 5217, 5218, 5231, 5232, 5233]]]) {
    const { b, roof } = sites.get(row);
    const floor = buildingSite(b, terrain, streets).base;
    const decks = row === 4256 ? [] : trace(row).box.filter(({ args: [, , , w, h, depth] }) => w > 7 && h === 0.54 && depth > 4);
    assert.equal(decks.length, row === 4256 ? 0 : row === 4299 ? 4 : 6);
    const tops = roof.map(path => [Math.max(...path.map(p => p[2])), path]);
    const intersects = (x, y, z) => {
      for (const [top, path] of tops) if (z <= top && inside(x, y, path)) return true;
      for (const { f, args: [u, h, , w, , depth] } of decks) {
        if (z < h || z > h + 8.5) continue;
        const a = x - f.X, b = y - f.Y, d = a * f.v - b * f.u;
        if (Math.abs(a * f.u + b * f.v - u) < w / 2 && d >= 0 && d <= depth) return true;
      }
      return false;
    };
    for (const i of trees) {
      const point = streets.trees[i], source = shapeAt(i), limits = source.near.slice();
      const fitted = auburnTree(i, point, source, byRow, true);
      assert.equal(fitted.variant, "auburn-court");
      assert.equal(fitted.row, source.row);
      assert.equal(fitted.seed, source.seed);
      assert.deepEqual(source.near, limits);
      assert.deepEqual(fitted.near.slice(8), limits.slice(8));
      assert.ok(fitted.near.every((v, k) => v <= limits[k]));
      assert.equal(auburnTree(i, point, source, byRow, false), source);
      assert.equal(auburnTree(i, point, source, new Map(), true), source);
      assert.equal(auburnTree(i, point.with(0, 0), source, byRow, true), source);
      const stale = { ...source, near: limits.with(0, 0) };
      assert.equal(auburnTree(i, point, stale, byRow, true), stale);
      const X = point[0] / 10, Y = point[1] / 10, lift = terrain.elevationAt(X, Y) - floor;
      function hits(shape, level) {
        const limbs = mesh(), sprays = mesh();
        addTree(limbs, sprays, toItem(X, -Y, shape), level);
        for (const { pos } of [limbs, sprays])
          for (let j = 0; j < pos.length; j += 3)
            if (intersects(pos[j], -pos[j + 2], pos[j + 1] + lift)) return true;
        return false;
      }
      assert.ok(hits(source, 0), "confirm original conflict " + i);
      for (const level of [0, 1]) assert.ok(!hits(fitted, level), "tree " + i + " at level " + level);
      assert.ok(hits(source, 0), "districts off must restore " + i);
    }
  }
});

test("Each opened Pilgrim balcony joins a closed wall and its glass has backing", () => {
  for (const [n, counts, labels] of [[4299, [48, 40], ["41"]], [4290, [61, 82], ["46", "48"]]]) {
    const { display: { vertices, index }, faces, roof } = sites.get(n);
    const edges = new Set();
    for (let i = 0; i < index.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const u = index[i + j], v = index[i + (j + 1) % 3];
        assert.ok(u !== v && u * 3 < vertices.length);
        assert.ok(!edges.has(u + "/" + v));
        edges.add(u + "/" + v);
      }
    }
    for (const key of edges) assert.ok(edges.has(key.split("/").reverse().join("/")), n + " edge " + key);
    const near = trace(n), far = trace(n, 288, true);
    assert.deepEqual([near.glass.length, near.form.length], counts);
    assert.deepEqual(near.sign.map(s => s.args[5]).sort(), labels);
    assert.deepEqual(near.glass.map(s => s.args), far.glass.map(s => s.args));
    assert.deepEqual(near.form.map(s => s.args), far.form.map(s => s.args));
    assert.ok(far.box.length < near.box.length);
    for (const { f, args: [x, y, , w, h] } of near.glass) {
      // Intersect each corner and the center with the actual triangles
      // at the chosen depth, including the inset walls below the decks.
      const support = [];
      for (const [t] of faces) {
        if (!t.every(([X, Y]) => Math.abs((X - f.X) * f.v - (Y - f.Y) * f.u) < 0.02)) continue;
        support.push(t.map(([X, Y, z]) => [(X - f.X) * f.u + (Y - f.Y) * f.v, z - f.base]));
      }
      for (const [a, t] of [[0, 0.5], [-0.5, 0], [-0.5, 1], [0.5, 0], [0.5, 1]])
        assert.ok(support.some(path => inside(x + a * w, y + t * h, path)), n + " unsupported window at " + [x, y]);
    }
    // A run of solar panels must sit wholly above the high roof. Check
    // the actual points of the rotated front's ornament in world space.
    const high = n === 4299 ? 31.69 : 30.83;
    const caps = roof.filter(t => t.every(q => Math.abs(q[2] - high) < 0.01));
    for (const { f, args: [outline] } of near.form) {
      for (const [x, y, z] of outline) {
        assert.ok(y > high && y < high + 1);
        assert.ok(caps.some(t => inside(f.X + f.u * x + f.v * z, f.Y + f.v * x - f.u * z, t)), n + " solar row");
      }
    }
  }
});

test("3 Brookline Place keeps the collector slopes, the stair glazing and the passage", () => {
  const { shape, display, frames, faces, b, study } = sites.get(4256);
  for (let i = 0; i < shape.vertices.length; i++)
    if (i % 3 !== 2 || i >= 48 || [1, 2, 4, 6].includes(Math.floor(i / 3) % 8))
      assert.equal(display.vertices[i], shape.vertices[i]);
  const near = trace(4256), far = trace(4256, 290, true);
  assert.equal(near.clearGlass.length, 4);
  assert.equal(far.clearGlass.length, 0);
  assert.equal(far.glass.length, near.glass.length + 4);
  assert.deepEqual(near.sign.map(s => s.args[5]), ["3 BROOKLINE PLACE"]);
  const [left, right] = frames.filter(f => Math.abs(f.w - 16.34) < 0.09 && Math.abs(f.bearing - 128.33) < 0.1)
    .sort((a, b) => a.w - b.w);
  const panes = f => near.glass.filter(g => g.f.X === f.X && g.f.Y === f.Y);
  assert.equal(panes(left).length, 4);
  assert.equal(panes(right).length, 2);
  assert.ok(panes(right).every(({ args }) => args[1] > 19.22));
  const passage = districtFrames(b, faces, study, streets).find(({ f }) => f.X === right.X && f.Y === right.Y);
  const recess = panes(right)[0].f.recess;
  const remaining = passage.tris.flatMap(t => recess(t)).flatMap(([points]) => points);
  assert.ok(remaining.length && remaining.every(v => v[2] >= 19.219));
});

test("376 and 378 Windsor share one surveyed front, with a separate flight behind", () => {
  const { b, frames, study } = sites.get(5754);
  assert.equal(districtStudy(b), study);
  assert.equal(districtStudy(b, false), undefined);
  assert.equal(districtStudy(b.with(5, [[4332, 100]])), undefined);
  assert.equal(districtStudy(b.with(6, b[6].with(4, 36.1))), undefined);
  assert.equal(study.floors, 2);
  const front = frames[0];
  assert.ok(front.front && Math.abs(front.w - 15.65) < 0.01);
  const bays = frames.filter(f => f.w > 3.9 && f.w < 4.8);
  assert.equal(bays.length, 6);
  const near = trace(5754);
  assert.deepEqual(trace(5754, 318, true).glass.map(g => g.args), near.glass.map(g => g.args));
  for (const f of bays) {
    const openings = near.glass.filter(g => g.f.X === f.X && g.f.Y === f.Y);
    assert.equal(openings.length, 3);
    for (const { args: [x, y, , w, h] } of openings) {
      assert.ok(x - w / 2 > 0.4 && x + w / 2 < f.w - 0.4 && y > 0 && y + h < f.h);
    }
  }
  const doors = near.glass.filter(g => g.f.front && g.args[1] < 12);
  assert.equal(doors.length, 4); // Two lights on the leaves, two narrower sidelights.
  assert.ok(doors[0].args[0] < doors[1].args[0] && doors[3].args[0] < doors[2].args[0]);
  for (const [face, width, count, foot] of [[true, 6.76, 8, 9.61], [false, 4.5, 9, 13.16]]) {
    const treads = near.box.filter(({ f, args: [, , , w, h] }) =>
      !!f.front === face && Math.abs(w - width) < 0.001 && h === 0.12);
    assert.equal(treads.length, count);
    const [, , d, , , depth] = treads[0].args;
    assert.ok(Math.abs(d + depth / 2 - foot) < 0.08);
    for (let i = 1; i < count; i++) {
      const [, y, z] = treads[i].args, [, prev, last] = treads[i - 1].args;
      assert.ok(z < last && y > prev && y - prev < 0.7);
    }
  }
});

test("Skyline substitutions stay on separate, unmatched October footprints", () => {
  for (const [row, height] of [
    [17209, 207],
    [17973, 250],
    [17975, 430],
    [17977, 292.5],
  ]) {
    const { b, study } = sites.get(row);
    const [x, y, X, Y] = b.box;
    assert.equal(b[1], null);
    assert.equal(b[6], null);
    assert.equal(districtStudy(b), study);
    assert.equal(districtHeight(b), height);
    assert.equal(districtStudy(b.with(1, height)), undefined);
    assert.equal(districtStudy(b.with(6, ["updated"])), undefined);
    for (const other of B) {
      if (other === b) continue;
      const [a, c, A, C] = other.box;
      assert.ok(
        A < x ||
          a > X ||
          C < y ||
          c > Y ||
          !other[3].some(
            (poly) => poly[0].length === b[3][0][0].length && poly[0].every((v, i) => v === b[3][0][0][i]),
          ),
        row + " duplicate " + other[4],
      );
    }
  }
});

function inside(x, y, path) {
  let odd = false;
  for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
    const [a, b] = path[j],
      [c, d] = path[i];
    if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) odd = !odd;
  }
  return odd;
}
function unpack(ring) {
  return Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i] / 10, ring[2 * i + 1] / 10]);
}

test("The tapered terraces and upper screen have the same nested plans at every distance", () => {
  for (const [row, count] of [
    [17975, 2],
    [17977, 3],
  ]) {
    const first = trace(row);
    const plans = (a) => a.form.filter(({ args }) => args[3] === "plan").map(({ args }) => args[0]);
    const caps = plans(first);
    assert.equal(caps.length, count);
    for (const lod of [trace(row, 52, true), trace(row, 272), trace(row, 700, true)]) {
      assert.deepEqual(plans(lod), caps);
      assert.ok(lod.box.length < first.box.length);
    }
    const {
      b,
      frames: [f],
    } = sites.get(row);
    let below = unpack(b[3][0][0]);
    for (const cap of caps) {
      const next = cap.map(([x, , z]) => [f.X + f.u * x + f.v * z, f.Y + f.v * x - f.u * z]);
      for (const [x, y] of next)
        assert.ok(inside(x, y, below), row + " terrace projects past the floor below at " + [x, y]);
      below = next;
    }
    const far = trace(row, 700, true);
    assert.ok(!far.glass.length && far.box.length < 16);
    const peak = Math.max(...far.form.flatMap(({ args }) => args[0].map((p) => p[1])));
    assert.equal(peak, districtHeight(b));
  }
});

test("Only the old Platform fences are hidden with the completed arts building in view", () => {
  const art = new Map([[17977, studies[17977]]]);
  const hits = [];
  for (const [id, kind, , path] of streets.perimeters.fences) {
    if (!stationWork(art, id, kind, path)) continue;
    hits.push(id);
    assert.equal(kind, "FENCE");
    assert.ok(!stationWork(art, id, "RETWALL", path));
    assert.ok(!stationWork(art, id, kind, path.with(-2, 0)));
    assert.ok(!stationWork(art, id, kind, path.slice(2)));
    assert.ok(!stationWork(new Map(), id, kind, path));
    assert.ok(!stationWork(new Map([[17977, {}]]), id, kind, path));
  }
  assert.deepEqual(
    hits.sort((a, b) => a - b),
    [447, 1544],
  );
});

test("Street numbers, cinema letters and performing arts access follow the correct faces", () => {
  for (const [row, text, angle] of [
    [17977, "THE PLATFORM", 184.4],
    [17977, "585 KENDALL", 99.72],
    [17977, "330 THIRD", 293.57],
    [14293, "DRAPER", 285.2],
    [14380, "198", 27.75],
    [14208, "400", 185.6],
    [14296, "50", 9.9],
    [14296, "60", 9.9],
    [14164, "CATALYST", 275.5],
  ]) {
    for (const distance of [40, 260]) {
      const signs = trace(row, distance).sign.filter(({ args }) => args[5] === text);
      assert.equal(signs.length, 1, text);
      assert.ok(Math.abs(signs[0].f.bearing - angle) < 0.95, text);
    }
  }
  const front = trace(17039).sign.filter(({ args }) => args[7] === 0x60c877);
  assert.equal(front.map(({ args }) => args[5]).join(""), "CINEMA");
});

test("Only the old perimeter at 441 Morgan is hidden for its completed entrance", () => {
  const active = new Map([[17874, studies[17874]]]);
  const found = streets.perimeters.fences.filter(([id, kind, , path]) => stationWork(active, id, kind, path));
  assert.deepEqual(
    found.map(([id]) => id),
    [3903],
  );
  const [[id, k, , p]] = found;
  assert.ok(!stationWork(new Map(), id, k, p));
  assert.ok(!stationWork(new Map([[17874, {}]]), id, k, p));
  assert.ok(!stationWork(active, id, k, p.with(2, 0)));
  assert.ok(!stationWork(active, id, k, p.slice(2)));
  assert.ok(!stationWork(active, id, "RETWALL", p));
});

test("Illustrated roof corrections require both the old common height and an unmeshed footprint", () => {
  for (const [row, source, base, peak = base] of [
    [3464, 42.6, 37.2, 159.2],
    [6529, 95.1, 21.6, 100.5],
    [16684, 95.1, 13.64],
    [16685, 95.1, 46.6, 48.4],
    [16686, 95.1, 45.58],
    [16961, 95.1, 19.7, 25.68],
    [16962, 95.1, 30.98, 35.15],
    [7163, 44.2, 15.72, 19.1],
    [16740, 43.5, 10.68, 31.14],
    [7029, 62, 28.68, 32.6],
  ]) {
    const { b, study } = sites.get(row);
    assert.ok(!b[6] || drawnOnFootprint(b, study));
    assert.equal(b[1], source);
    assert.equal(districtStudy(b), study);
    assert.equal(study.height, base);
    assert.equal(districtHeight(b), peak);
    assert.equal(districtStudy(b.with(1, base)), undefined);
    assert.equal(districtStudy(b.with(6, ["updated"])), undefined);
    if (base === peak) continue;
    for (const lod of [trace(row), trace(row, 720, true)]) {
      const max = Math.max(
        ...lod.form.flatMap(({ args }) => args[0].map((q) => q[1])),
        ...lod.box.map(({ args: [, y, , , h] }) => y + h),
      );
      assert.ok(Math.abs(peak - max) < 0.02, row + " height " + max + " / " + peak);
    }
  }
});

test("The Shed stays at the measured underside and invalidates if its survey changes", () => {
  const { b, study, frames } = sites.get(17104);
  assert.equal(districtStudy(b), study);
  assert.equal(study.supported, true);
  assert.ok(frames[0].base > 32 && frames[0].base < 35);
  assert.equal(districtStudy(b.with(6, b[6].with(0, "updated"))), undefined);
  assert.equal(districtStudy(b.with(6, b[6].with(4, 41))), undefined);
});
