// Street geometry checks for the eastern studies use only the local Walk
// snapshot, independent of the browser, renderer and current network state.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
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
      const shape = models.get(row) ?? fallback(b, study.height ?? b[1]);
      const size = dimensions(shape, study.supported);
      const { faces } = wallPlanes(shape, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, study, streets).map(({ f }) => f);
      if (study.seams) Object.assign(frames[0], { roof, walls: faces });
      sites.set(row, { b, frames, study, roof });
    }
    return { B, sites, streets };
  } finally {
    globalThis.fetch = saved;
  }
}
const { B, sites, streets } = await snapshot();

function trace(row, dist = 35, mobile = false) {
  const { frames, study } = sites.get(row);
  const actions = { box: [], column: [], form: [], sign: [], glass: [], apron: [] };
  for (const ref of frames) {
    const f = { ...ref, mobile, dist, fine: dist < (mobile ? 105 : 195) };
    const p = Object.fromEntries(
      Object.keys(actions).map((k) => [k, (...args) => actions[k].push({ f, args })]),
    );
    draw(f, p, study);
  }
  return actions;
}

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
    assert.equal(b[6], null);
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
