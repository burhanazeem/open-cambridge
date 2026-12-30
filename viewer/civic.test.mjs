// All fixtures come from this checkout. Use the real frame selection and
// terrain code, including the sloping north court at the new school.
import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { ornaments } from "./district-ornament.mjs";
import { finishes } from "./district-wall.mjs";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fitCivicCrowns, squareLindens } from "./civic/yard-crowns.mjs";
import surveyed from "./civic/school-crowns.json" with { type: "json" };
import crowns from "./civic/yard-crowns.json" with { type: "json" };
import { addExtraTrees, yardTrees } from "./tree-records.mjs";
import { addTree, treeShapes, toItem } from "./tree-mesh.mjs";
import { readCity } from "./context.js";
import { buildingSite, createTerrain } from "./terrain.js";
import { dimensions, wallPlanes, fallback } from "./building-geometry.mjs";
import { ensureTiles, shellInputs } from "./houses.js";
import {
  districtLayer,
  districtSeats,
  districtSites,
  districtStudy,
  stationWork,
  terraceLift,
} from "./districts.mjs";
import { createWalls, rejoin } from "./roam.mjs";
import { climbers } from "./civic/service-yard.mjs";
import { gates, gateOpenings } from "./neighborhood-gates.mjs";
import { createNavigator } from "./navigation.mjs";
import { insidePolygon } from "./footprint.mjs";
import { districtFrames, insideRing } from "./district-frames.mjs";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { studies, draw } from "./civic/index.mjs";
import { courts } from "./neighborhood-gardens.mjs";
import { schoolRacks } from "./district-racks.mjs";
import { pyramids } from "./civic/school-lights.mjs";
import { standingSeams } from "./civic/anthony-roof.mjs";
import { glassBlock } from "./glass-blocks.mjs";
import { screenedGlass, smokedBlinds } from "./screened-glass.mjs";
import { seamedPlane } from "./civic/standing-seams.mjs";
import { mooreRoof } from "./civic/moore.mjs";
import { solar } from "./civic/king-solar.mjs";
import { corner } from "./civic/tobin-roofs.mjs";
import source from "./civic/snapshot.json" with { type: "json" };

const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const fetch = globalThis.fetch;
const serviceNeighbors = new Map();
const hospitalNeighbors = [];
const courtNeighbor = [];
let plantNeighbor, civicNav, carhouseShed, fieldShed, shopShell, lowellNeighbor;
async function fixture() {
  globalThis.fetch = async (path) => new Response(read(path.split("?")[0]));
  try {
    const { B, P, streets, water } = await readCity();
    civicNav = createNavigator(streets.paths);
    plantNeighbor = B.find((b) => b[4] === 5808);
    carhouseShed = B.find((b) => b[4] === 3177);
    fieldShed = B.find((b) => b[4] === 657);
    for (const b of B) if ([2831, 2849, 7706, 14433].includes(b[4])) serviceNeighbors.set(b[4], b);
    courtNeighbor.push(...B.filter((b) => b[4] === 6393));
    hospitalNeighbors.push(...B.filter((b) => b[4] === 1095 || b[4] === 7916));
    const rows = B.filter((b) => studies[b[4]]);
    const beside = B.find((b) => b[4] === 8025);
    await Promise.all(rows.filter((b) => b[6]).map((b) => ensureTiles(b.box[0], b.box[1])));
    await ensureTiles(beside.box[0], beside.box[1]);
    const { houses } = shellInputs(rows.concat(courtNeighbor, [beside]), 1e5, 1e5);
    shopShell = houses.find((h) => h.row === 6393)?.model;
    const models = new Map(houses.map((h) => [h.row, h.model]));
    const terrain = createTerrain(JSON.parse(read("data/terrain.json")), water);
    const byRow = new Map(rows.map((b) => [b[4], b]));
    const site = (b) => buildingSite(b, terrain, streets);
    const neighbor = models.get(8025);
    const roof = [];
    wallPlanes(neighbor, dimensions(neighbor), beside[7]?.[2], beside[8]?.[2], null, (t) => roof.push(t));
    lowellNeighbor = { roof, rise: (x, y) => terrain.elevationAt(x, y) - site(beside).base };
    const near = new Map(rows.map((b) => [b[4], studies[b[4]]]));
    const seats = districtSeats(near, null, byRow, site);
    return new Map(
      rows.map((b) => {
        const n = b[4],
          study = studies[n],
          model = (drawnOnFootprint(b, study) ? undefined : models.get(n)) ?? fallback(b, study.height);
        const size = dimensions(model);
        const display = study.displayShape?.(model, size) ?? model;
        const roof = [],
          { faces } = wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
        const ground = (seats?.get(b) ?? site(b)).base;
        const frames = districtFrames(b, faces, study, streets).map(({ f }) => ({
          ...f,
          ...(f.front ? { roof, walls: faces } : {}),
          rise: (x, z = 0) => terrain.elevationAt(f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u) - ground,
        }));
        const court = study.courtView
          ? {
              nav: civicNav,
              surface: n === 4703 ? streets.walks : n === 5470 || n === 5866 ? streets.footpaths : streets.parking,
              walls: createWalls(B),
            }
          : null;
        return [n, { b, study, court, lot: P[b[5][0]?.[0]]?.[2] ?? "", frames, display, model }];
      }),
    );
  } finally {
    globalThis.fetch = fetch;
  }
}
const rows = await fixture();

function trace(n, dist = 20, mobile = false, grade = true) {
  const { frames, study } = rows.get(n);
  return frames.map((wall) => {
    const f = { ...wall, dist, mobile, fine: dist < (mobile ? 45 : 117), rise: grade ? wall.rise : undefined };
    const result = { f };
    const pen = {};
    for (const key of ["glass", "clearGlass", "sign", "box", "column", "form", "apron", "gravel"]) {
      result[key] = [];
      pen[key] = (...args) => result[key].push(args);
    }
    draw(f, pen, study);
    return result;
  });
}

test("civic façades require the original parcel, roof and wall", () => {
  const addresses = read("data/addresses.csv").toString().split("\n");
  assert.deepEqual(Object.keys(source), Object.keys(studies));
  assert.equal(rows.size, Object.keys(studies).length);
  for (const [n, { b, study, lot, frames }] of rows) {
    assert.equal(lot, source[n][5]);
    assert.equal(new URL(study.exteriorSource.url).protocol, "https:");
    if (study.address) {
      assert.ok(
        addresses.some(
          (line) => line.includes("," + study.address + ",") && line.includes("," + study.id + ",BUILDING,"),
        ),
      );
    }
    assert.equal(districtStudy(b), study);
    assert.equal(districtStudy(b.with(5, b[5].length ? [] : [[0, 100]])), undefined);
    assert.equal(districtStudy(b.with(1, 999)), undefined);
    assert.equal(districtStudy(b.with(0, "other")), undefined);
    if (b[6] && !drawnOnFootprint(b, study)) {
      for (const asset of [null, b[6].with(0, "later"), b[6].with(4, b[6][4] + 0.1)])
        assert.equal(districtStudy(b.with(6, asset)), undefined);
      assert.equal(districtSites([b], ...b.box.slice(0, 2), false, () => false).size, 0);
    } else {
      assert.equal(districtStudy(b.with(3, [])), undefined);
      assert.equal(districtStudy(b.with(6, ["new model"])), undefined);
    }
    const front = frames.find((f) => f.front);
    assert.ok(Math.abs(front.w - study.frontWidth) < 0.1, n + " wrong span");
    assert.ok(Math.cos(((front.bearing - study.bearing) * Math.PI) / 180) > 0.9999, n + " wrong bearing");
    assert.equal(
      districtSites(
        [b],
        ...b.box.slice(0, 2),
        false,
        () => true,
        () => true,
      ).size,
      0,
    );
  }
});

// The pen adds the wall base when placing every local ornament. Keep
// these checks in building coordinates, including the two ends of a rake.
function upperExtent({ f, box, column, form, glass, clearGlass, sign }) {
  let high = 0;
  for (const [, y, , w, h, , , tilt = 0] of box) {
    high = Math.max(high, y + (h + Math.abs(w * Math.sin(tilt)) + Math.abs(h * Math.cos(tilt))) / 2);
  }
  for (const [, y, , , h] of column) high = Math.max(high, y + h);
  for (const batch of [glass, clearGlass, sign]) for (const [, y, , , h] of batch) high = Math.max(high, y + h);
  for (const [points] of form) for (const [, y] of points) high = Math.max(high, y);
  return f.base + high;
}

test("terrain, mobile detail and distance retain valid shapes and bounded ornament", () => {
  // Features above the surveyed roof or deck in the illustration.
  const tops = {
    3175: 26.3, // light beside the carhouse office
    5866: 23.52, // open curved screen on Charlestown Avenue
    3438: 8.5, // plaza railings
    6069: 37.95, // flagpole at Marsh Post
    6089: 63.11, // tower parapet
    6453: 34.31, // stack over the north end of 516
    6629: 22.83, // mast at the Grade III deck
    8517: 27.57, // chimney
    9581: 30.6, // mechanical equipment
    12741: 119.1, // cross
    14668: 81.9, // cross
    16945: 19.1, // mechanical equipment
  };
  for (const [n, { study, display }] of rows) {
    const roof = tops[n] ?? study.peak ?? study.height ?? dimensions(display).h;
    for (const [dist, mobile, grade] of [
      [0, false, true],
      [36, true, true],
      [107, false, false],
      [182, true, false],
      [369, false, true],
      [600, true, true],
    ]) {
      const log = trace(n, dist, mobile, grade);
      let solids = 0,
        glass = 0,
        triangles = 0;
      for (const wall of log) {
        const { box, column, glass: windows, form } = wall;
        const highest = upperExtent(wall);
        assert.ok(highest <= roof + 1.0, n + " trim at " + highest + " above roof " + roof);
        for (const [, y, , w, h, d] of box) assert.ok(Number.isFinite(y + h) && Math.min(w, h, d) > 0, String(n));
        for (const [, y, , d, h] of column) assert.ok(Number.isFinite(y + h) && h > 0 && d > 0, String(n));
        solids += box.length + column.length;
        triangles += form.reduce((s, [path]) => s + path.length - 2, 0);
        glass += windows.length;
      }
      assert.ok(!!glass || !!solids, n + " empty");
      assert.ok(solids < 4000 && glass < 800 && triangles < 15000, [n, dist, solids, glass, triangles].join(" "));
    }
  }
});

test("Tobin uses the unmeasured ring, separate classroom roof levels and three raised arrays", () => {
  const { b, study } = rows.get(18016);
  assert.equal(b[1], null);
  assert.equal(b[6], null);
  assert.equal(study.height, 42);
  for (const dist of [12, 249, 668]) {
    const log = trace(18016, dist);
    const byCorner = new Map(log.map((r) => [corner(r.f), r]));
    assert.ok(!byCorner.has(-1));
    assert.equal(byCorner.size, log.length);
    const plans = byCorner.get(0).form.filter(([, , , mode]) => mode === "plan");
    assert.deepEqual(
      plans.map(([path]) => path[0][1]),
      [55.5, 56.875],
    );
    for (const [i, height] of [
      [0, 69],
      [30, 54],
      [16, 70.5],
    ]) {
      const tops = byCorner.get(i).box.map(([, y, , , h]) => y + h);
      assert.ok(Math.abs(Math.max(...tops) - height) < 0.03);
    }
    if (dist > 610) continue;
    assert.equal(byCorner.get(52).column.filter(([, , , d]) => d === 0.55).length, 4);
    for (const i of [52, 56, 16, 25]) {
      const { glass, f } = byCorner.get(i);
      const doors = glass.filter((a) => a[5] === 3);
      assert.ok(doors.length);
      for (const [x, y] of doors) assert.ok(Math.abs(y - f.rise(x) - 0.43) < 0.33);
    }
  }
});

test("only the former wall through Tobin disappears, and only with its own drawing", () => {
  const { walls, fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[18016, studies[18016]]]);
  const removed = [...walls, ...fences].filter(([id, kind, , path]) => stationWork(sites, id, kind, path));
  assert.deepEqual(
    removed.map((w) => w[0]),
    [4805],
  );
  const [[id, kind, , path]] = removed;
  for (const inactive of [null, new Map(), new Map([[18016, studies[5885]]])])
    assert.ok(!stationWork(inactive, id, kind, path));
  for (const test of [
    [id, "RETWALL", path],
    [id, "FENCE", path],
    [id + 1, kind, path],
    [id, kind, path.with(-1, 0)],
  ])
    assert.ok(!stationWork(sites, ...test));
});

test("the apparatus doors, library porches and civic inscriptions are attached to the intended walls", () => {
  for (const mobile of [false, true]) {
    const front = (n) => trace(n, 18, mobile)[0];
    assert.equal(front(9581).glass.filter(([, y, , w]) => y < 2 && w > 18).length, 1);
    assert.equal(
      trace(9581, 18, mobile)
        .flatMap((r) => r.sign.map((s) => s[5]))
        .join(""),
      "ENGINE9167",
    );
    const porch = trace(8517, 18, mobile);
    assert.equal(porch.filter(({ f }) => f.omit).length, 2);
    assert.equal(porch[0].f.recess, 3.12);
    assert.equal(porch[0].column.filter(([, , , , h]) => h > 8).length, 2);
    assert.equal(front(5885).glass.filter(([, , , , h]) => h > 10).length, 4);
    const sign = front(5636).sign.map((s) => s[5]);
    assert.ok(sign.includes("CITY HALL ANNEX") && sign.includes("HARVARD SCHOOL 1871"));
    assert.equal(front(15870).sign[0][5], "51");
  }
});

test("the Cushing St landing uses only its ten vertices and the plaza needs the school", () => {
  const { b, model, display, study } = rows.get(8998),
    plaza = rows.get(3438).b;
  const original = model.vertices.slice();
  const copy = study.displayShape(model, dimensions(model));
  assert.deepEqual(copy.vertices, display.vertices);
  assert.deepEqual(original, model.vertices);
  assert.equal(copy.triangles, model.triangles);
  const diff = Array.from(original.keys()).filter((i) => original[i] !== copy.vertices[i]);
  assert.equal(diff.length, 10);
  for (const i of diff) {
    assert.equal(i % 3, 2);
    const h = original[i] - dimensions(model).base;
    assert.ok(Math.min(Math.abs(h - 8.8068), Math.abs(h - 11.7382)) < 0.01);
    assert.ok(original[i] > copy.vertices[i]);
  }
  const changed = { ...model, vertices: original.slice() };
  changed.vertices[diff[0]] += 1;
  assert.equal(study.displayShape(changed, dimensions(model)), changed);
  const sites = (pair, ok = true) => districtSites(pair, b.box[0], b.box[1], false, () => ok);
  assert.deepEqual([...sites([plaza, b]).keys()], [3438, 8998]);
  assert.equal(sites([plaza]).size, 0);
  assert.equal(sites([b, plaza], false).size, 0);
  const missing = b.with(3, []);
  missing.box = b.box;
  assert.equal(sites([missing, plaza]).size, 0);
  for (const terrain of [true, false]) {
    const drawn = trace(8998, 25, false, terrain);
    const flight = drawn.find(({ f }) => Math.abs(f.h - 1.31) < 0.01 && Math.abs(f.w - 43) < 0.01);
    assert.equal(flight.box.filter(([, , , , h]) => h === 0.15).length, 7);
    assert.equal(drawn[0].glass.filter((w) => w[5] === 3).length, 1);
    assert.ok(Math.abs(drawn[0].f.base - 5.28) < 0.01);
    assert.equal(trace(3438, 25, false, terrain).flatMap((r) => r.glass).length, 0);
  }
});

test("Fletcher Maynard keeps two round corners, the painted court, play roof and guarded gate", () => {
  const n = 14585;
  const { walls, fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[n, studies[n]]]);
  const replaced = [...walls, ...fences].filter(([id, kind, , path]) => stationWork(sites, id, kind, path));
  assert.deepEqual(
    replaced.map((r) => r[0]),
    [2394],
  );
  const [[id, kind, , path]] = replaced;
  assert.ok(!stationWork(new Map(), id, kind, path));
  assert.ok(!stationWork(sites, id, "WALL", path));
  assert.ok(!stationWork(sites, id, kind, path.with(-1, 0)));
  assert.ok(studies[n].paintedYard);
  for (const grade of [true, false]) {
    const log = trace(n, 25, false, grade);
    const name = log[0].sign.map((s) => s[5]).join("");
    assert.equal(name, "FLETCHERMAYNARDACADEMY".repeat(2));
    assert.equal(log.filter((w) => w.glass.some(([, , , , h]) => h > 12)).length, 2);
    assert.equal(log.flatMap((e) => e.glass).filter(([, , , , h]) => h > 12).length, 6);
    assert.ok(log[0].apron.some(([, tone, mark]) => tone === 0x7ca4b2 && mark));
    const roof = log[0].form.find(([, , , projection]) => projection === "plan")[0];
    assert.ok(roof.every(([, y]) => y > 38.9 && y < 39.2));
    assert.equal(log[0].box.filter(([, y, , , , , color]) => y === 48.32 && color === 0xf9f4e7).length, 3);
  }
});

test("the Elm Street entrance is under the gym, leaving the upper brick wall intact", () => {
  const [gym, ...walls] = trace(15200);
  const { X, Y, u, v, w } = gym.f;
  assert.equal(typeof gym.f.recess, "function");
  assert.equal(walls.filter(({ f }) => f.recess).length, 1);
  const door = gym.glass.find(([x, , z, , , type]) => x < 18 && z < 0 && type === 3);
  assert.ok(door && door[2] < -12.4);
  assert.ok(gym.sign.some((s) => s[5] === "CAMBRIDGEPORT SCHOOL"));
  const q = (x, y) => [X + x * u, Y + x * v, y];
  const triangles = gym.f.recess([[q(0, 0), q(w, 0), q(0, 39)], null, { nx: v, ny: -u }]);
  const points = triangles
    .flatMap(([p]) => p)
    .map(([a, b, y]) => [(a - X) * u + (b - Y) * v, y, (a - X) * v - (b - Y) * u]);
  assert.ok(points.some(([, , d]) => d < -12.9));
  assert.ok(points.some(([, y, d]) => y > 35 && Math.abs(d) < 0.001));
  for (const [x, y, d] of points) if (d < -0.01) assert.ok(x <= 18.29 && y <= 13.65);
  const north = walls.find(({ f }) => f.w > 74 && f.bearing < 24);
  assert.ok(north.form.length > 45 && north.apron.length > 45);
});

test("three Rindge buildings share a lot while retaining separate addresses, doors and roofs", () => {
  const branch = rows.get(16945);
  assert.equal(branch.b[1], 39.4);
  assert.ok(drawnOnFootprint(branch.b, branch.study));
  assert.equal(branch.study.height, 13.79);
  assert.equal(branch.study.peak, 17.09);
  assert.equal(rows.get(15899).study.address, "70 Rindge Ave");
  assert.equal(rows.get(17074).study.address, "70-R Rindge Ave");
  const ids = [15899, 16945, 17074];
  assert.equal(new Set(ids.map((n) => rows.get(n).lot)).size, 1);
  assert.equal(new Set(ids.map((n) => rows.get(n).b[0])).size, 3);
  assert.deepEqual(
    schoolRacks.filter(([n]) => ids.includes(n)).map(([n, id]) => [n, id]),
    [1217, 1218, 1219, 1220, 1223, 1224, 1225, 1226].map((id) => [id < 1223 ? 15899 : 16945, id]),
  );
  for (const ground of [true, false]) {
    const [library] = trace(16945, 16, false, ground);
    const door = library.glass.find((g) => g[5] === 3);
    assert.ok(door[1] > 2.4 && Math.abs(door.at(-1) + 1.446) < 0.01);
    assert.ok(library.form.some(([pts, , , mode]) => mode === "plan" && pts.every(([, y]) => y === 17.09)));
    const school = trace(15899, 16, false, ground);
    const setBack = school.find((r) => r.sign.some((s) => s[5] === "PEABODY SCHOOL"));
    assert.equal(typeof setBack.f.recess, "function");
    assert.ok(setBack.glass.some((g) => g[5] === 3 && g[2] < -17));
    const wing = school.find(({ f }) => Math.abs(f.w - 29.07) < 0.02 && Math.abs(f.bearing - 271.97) < 0.02);
    assert.ok(wing.box.some(([, y, z, w, h]) => w > 8 && z > 2 && y < (wing.f.rise?.(14.5, z) ?? 0) && h > 1));
    const court = trace(17074, 16, false, ground);
    assert.equal(court.filter((t) => t.f.base > 26.8 && t.box.length >= 12).length, 3);
    assert.equal(court[0].glass.filter((g) => g[5] === 3).length, 1);
    assert.ok(court[0].apron.length >= 4);
  }
});

test("a missing or duplicated face omits that whole skylight and leaves eight complete", () => {
  const original = rows.get(15899).frames[0];
  const before = structuredClone(original.roof);
  const count = (roof) => {
    const panes = [];
    pyramids(
      { ...original, roof, dist: 55 },
      {
        form: (pts, z, color) => {
          if (color === 0x25525d) panes.push(pts);
        },
      },
    );
    return panes.length;
  };
  assert.equal(count(original.roof), 36);
  const { X, Y, u, v } = original;
  const index = original.roof.findIndex((t) =>
    t.some(
      ([x, y, h]) =>
        Math.hypot((x - X) * u + (y - Y) * v - 9.93, (x - X) * v - (y - Y) * u + 88.39, h - 17.29) < 0.1,
    ),
  );
  assert.ok(index >= 0);
  const missing = original.roof.filter((_, i) => i !== index);
  assert.equal(count(missing), 32);
  assert.equal(count([...original.roof, original.roof[index]]), 32);
  assert.equal(count([]), 0);
  assert.deepEqual(original.roof, before);
});

test("the Waterhouse portico has four free columns and three separate door pairs below the surveyed dome", () => {
  const source = rows.get(17004).frames[0];
  const roof = structuredClone(source.roof);
  for (const distance of [25, 598]) {
    const [front, ...returns] = trace(17004, distance);
    const { f, form, column, glass } = front;
    assert.equal(typeof f.recess, "function");
    assert.equal(returns.filter((r) => r.f.recess).length, 2);
    const shafts = column.filter(([, , , d, h]) => d > 3 && h > 28);
    assert.equal(shafts.length, 4);
    const doors = glass.filter((g) => g[5] === 3);
    assert.equal(doors.length, 6);
    for (let i = 0; i < 3; i++) {
      for (const [x, , d] of doors.slice(2 * i, 2 * i + 2)) {
        assert.ok(x > shafts[i][0] && x < shafts[i + 1][0]);
        assert.ok(d < shafts[i][2] - shafts[i][3] / 2);
      }
    }
    const slopes = form.filter(([pts, , , projection]) => projection === "plan" && pts.every((q) => q[1] > 63.5));
    assert.equal(slopes.filter(([, , color]) => color === 0xa6c8b6).length, 153);
    assert.equal(slopes.filter(([, , color]) => color === 0x49686d).length, 16);
    assert.equal(
      slopes.some(([, , color]) => color === 0x628e83),
      distance < 430,
    );
    assert.ok(
      Math.abs(
        Math.max(...slopes.flatMap(([pts]) => pts.map((q) => q[1]))) -
          source.roof.flat().reduce((h, q) => Math.max(h, q[2]), 0),
      ) < 0.2,
    );
  }
  assert.deepEqual(source.roof, roof);
});

test("King and Putnam share a recessed court with two school signs and a separate Magee entrance", () => {
  for (const distance of [22, 515]) {
    const result = trace(5034, distance);
    assert.equal(result.filter((w) => w.f.recess).length, 11);
    const labels = result.flatMap((w) => w.sign.map((a) => a[5]));
    for (const label of ["Dr. Martin Luther King, Jr. School", "Putnam Avenue Upper School"])
      assert.ok(labels.includes(label));
    const aprons = result.flatMap((w) => w.apron);
    assert.equal(
      aprons.some((a) => a[1] === 0x497e7e),
      distance < 308,
    );
    assert.equal(
      aprons.some((a) => a[1] === 0x586f67),
      distance < 308,
    );
  }
});

test("the King solar fields follow the selected planes and disappear if that set changes", () => {
  const original = rows.get(5034).frames[0];
  const before = structuredClone(original.roof);
  const panels = (roof, dist, mobile = false) => {
    const colors = [];
    solar(
      { ...original, roof, dist, mobile },
      {
        form: (pts, z, c) => {
          assert.ok(pts.length >= 3 && pts.every((q) => q.every(Number.isFinite)));
          colors.push(c);
        },
      },
    );
    return colors;
  };
  for (const [dist, mobile, cells] of [
    [25, false, true],
    [300, false, true],
    [300, true, false],
    [601, false, false],
  ]) {
    const colors = panels(original.roof, dist, mobile);
    assert.equal(colors.filter((c) => c === 0x25344a || c === 0x323a50).length, 277);
    assert.equal(colors.includes(0x93a4af), cells);
  }
  const selected = original.roof.find((t) => {
    const [[a, b, h], [x, y, k], [u, v, j]] = t;
    const area = (x - a) * (v - b) - (u - a) * (y - b);
    if (Math.abs(area) < 0.1 || Math.min(h, k, j) < 30) return false;
    const e = ((k - h) * (v - b) - (j - h) * (y - b)) / area,
      n = ((x - a) * (j - h) - (u - a) * (k - h)) / area;
    return (
      Math.abs(e * original.u + n * original.v) < 0.09 &&
      Math.abs(e * original.v - n * original.u) > 0.09 &&
      Math.abs(e * original.v - n * original.u) < 0.32
    );
  });
  assert.ok(selected);
  assert.deepEqual(
    panels(
      original.roof.filter((t) => t !== selected),
      10,
    ),
    [],
  );
  assert.deepEqual(panels([...original.roof, selected], 10), []);
  assert.deepEqual(panels([], 10), []);
  assert.deepEqual(original.roof, before);
});

test("Spring Street has four deep window stacks per classroom wall, two passages and four roof levels with panels", () => {
  for (const distance of [31, 511]) {
    const result = trace(5478, distance);
    const sides = result.filter((r) => !r.f.base && r.f.w > 137);
    assert.equal(sides.length, 3);
    for (const { f, glass } of sides) {
      const upper = glass.filter((g) => g[1] > 12);
      assert.equal(upper.length, 8);
      assert.ok(upper.every((g) => g[2] < -1.71));
      const stacks = [...new Set(upper.map((g) => g[0]))];
      assert.equal(stacks.length, 4);
      if (f.front)
        for (const [i, sample] of [28.69, 58.71, 88.64, 118.73].entries())
          assert.ok(Math.abs(stacks[i] + 3.15 - sample) < 0.13);
    }
    const passage = result.find((r) => Math.abs(r.f.w - 117.25) < 0.1);
    assert.equal(passage.glass.filter((g) => g[2] < -12 && g[5] === 3).length, 4);
    assert.equal(typeof passage.f.recess, "function");
    const faces = result[0].form.filter((q) => q[2] === 0x2c384d);
    assert.equal(faces.length, 30);
    assert.equal(new Set(faces.map(([path]) => path[0][1])).size, 4);
  }
  const racks = schoolRacks.filter(([site]) => site === 5478);
  assert.equal(new Set(racks.map((r) => r.slice(2, 4).join())).size, 3);
  assert.equal(racks.length, 3);
});

test("Reservoir's two bell chambers are open on all eight sides and the entrances sit behind the stone", () => {
  const n = 12741;
  for (const d of [35, 590]) {
    const [front, ...others] = trace(n, d);
    const petals = front.form.filter(([path, z]) => z === 0.76 && path.length === 13);
    assert.equal(petals.length, 16);
    assert.equal(front.glass.filter((g) => g[2] < -5 && g[5] === 3).length, 3);
    const opened = others.filter((r) => r.f.recess);
    assert.equal(opened.length, 8);
    // Check the area removed from each mesh plane before the arched
    // spandrels go in. The upper return walls start well above grade.
    for (const { f } of opened) {
      const { X, Y, u, v, base, w, h } = f;
      const reg = { nx: v, ny: -u };
      const pt = (x, y) => [X + u * x, Y + v * x, base + y];
      const [a, b, c, e] = [pt(0, 0), pt(w, 0), pt(w, h), pt(0, h)];
      const faces = [
        [[a, b, c], [], reg],
        [[a, c, e], [], reg],
      ];
      const copy = structuredClone(faces);
      let sum = 0;
      for (const [tri, coord, r] of faces.flatMap(f.recess)) {
        assert.equal(r, reg);
        assert.ok(coord.every(Number.isFinite));
        const [[p, q], [s, t], [j, k]] = tri.map(([x, y, z]) => [(x - X) * u + (y - Y) * v, z]);
        const area = ((s - p) * (k - q) - (t - q) * (j - p)) * 0.5;
        assert.ok(area > 0);
        sum += area;
      }
      const cut = h + base > 96 ? 3 * 3.28 * (22.46 - 8.87 + 1.64) : 2 * 3.08 * (15.18 - 6.74 + 1.54);
      assert.ok(Math.abs(w * h - sum - cut) < 0.0001);
      assert.deepEqual(faces, copy);
    }
  }
});

test("Saint Anthony uses the sloping mesh, three recessed corners and a slatted canopy above the passage", () => {
  const original = rows.get(6492).frames[0],
    copy = structuredClone(original.roof);
  const [front, ...walls] = trace(6492);
  assert.deepEqual(
    front.sign.map((s) => s[5]),
    ["SAINT ANTHONY CHURCH", "IGREJA DE SANTO ANTÓNIO"],
  );
  const corners = walls.filter((r) => r.f.recess);
  assert.equal(corners.length, 3);
  for (const corner of corners) assert.equal(corner.glass.filter((g) => g[5] === 3 && g[2] < -3).length, 2);
  const slats = front.box.filter((b) => b[3] === 15.51);
  assert.equal(slats.length, 14);
  assert.ok(slats.every(([x, y, z, w, h]) => Math.abs(y + h - front.f.rise(100, -23) - 0.36 - 10.7) < 0.05));
  assert.equal(original.roof.length, 122);
  const seams = front.form.filter((a) => a[2] === 0x6a6663);
  assert.ok(seams.length > 400);
  // Check every seam fragment against the actual supporting triangle,
  // including its pitch. A changed mesh must leave the roof untouched.
  const { X, Y, u, v } = front.f;
  const roof = original.roof.map((t) =>
    t.map(([x, y, h]) => [(x - X) * u + (y - Y) * v, (x - X) * v - (y - Y) * u, h]),
  );
  for (const [path] of seams) {
    assert.ok(
      roof.some(([[x, z, h], [a, b, c], [d, e, g]]) => {
        const D = (a - x) * (e - z) - (d - x) * (b - z);
        if (Math.abs(D) < 0.06) return false;
        return path.every(([s, t, q]) => {
          const A = ((s - x) * (e - z) - (q - z) * (d - x)) / D;
          const B = ((a - x) * (q - z) - (b - z) * (s - x)) / D;
          return (
            A >= -1e-6 &&
            B >= -1e-6 &&
            A + B <= 1.000001 &&
            Math.abs(t - (h + (c - h) * A + (g - h) * B + 0.228)) < 1e-5
          );
        });
      }),
    );
  }
  standingSeams({ ...front.f, roof: copy.slice(1) }, { form: assert.fail });
  assert.deepEqual(original.roof, copy);
});

test("35 Magazine keeps the cap, the two rose windows and the taller nave when the lost belfry is omitted", () => {
  const { b, model, display, study } = rows.get(4557),
    size = dimensions(model);
  assert.equal(display.vertices, model.vertices);
  assert.equal(display.index.length, model.index.length - 30);
  const peak = (s) => Math.max(...Array.from(s.index, (j) => s.vertices[j * 3 + 2] - size.base));
  assert.ok(Math.abs(peak(display) - 74.78) < 0.02);
  assert.ok(Math.abs(peak(model) - 80.917) < 0.002);
  const changed = { ...model, vertices: model.vertices.slice() };
  changed.vertices[11] -= 1;
  assert.equal(study.displayShape(changed, size), changed);
  const same = { ...model, vertices: model.vertices.slice(), index: model.index.slice() };
  const copy = study.displayShape(same, size);
  assert.deepEqual(same.index, model.index);
  assert.deepEqual(same.vertices, model.vertices);
  assert.deepEqual(display.index, copy.index);
  // The belfry should not pop back into the skyline as we move away.
  for (const d of [35, 890]) {
    assert.equal(districtSites([b], b.box[0] - d, b.box[1], true, () => true).get(4557), study);
    const exterior = trace(4557, d),
      [front] = exterior;
    assert.equal(typeof front.f.recess, "function");
    assert.equal(front.sign[0][5], "예배안내");
    assert.equal(front.box.filter((q) => q[6] === 0x351d25 && q[2] === -1.18).length, 2);
    const paired = exterior.filter((t) =>
      t.form.some(([points, z, c]) => points.length >= 18 && z === 0.62 && c === 0xece8df),
    );
    assert.equal(paired.length, 2);
    for (const t of paired)
      assert.equal(t.form.filter(([path, z, c]) => path.length === 4 && z === 0.68 && c === 0x70553a).length, 8);
  }
});

test("77 Columbia keeps the spire, four sets of louvers and two groups of three stained lights", () => {
  const { model, display, study } = rows.get(14321);
  assert.equal(display, model);
  const { base } = dimensions(model);
  let facets = 0;
  for (let j = 0; j < model.index.length; j += 3) {
    const t = [0, 1, 2].map((k) => model.vertices[3 * model.index[j + k] + 2] - base);
    if (Math.max(...t) < 74.8) continue;
    assert.ok(Math.min(...t) > study.crown[0]);
    facets++;
  }
  assert.equal(facets, 17);
  for (const d of [24, 423]) {
    const [front, ...others] = trace(14321, d);
    const top = others.filter((t) => t.f.base > 42.5);
    assert.equal(top.length, 4);
    assert.ok(top.every((t) => t.box.filter((b) => b[6] === 0x4a4a4a).length === 12));
    assert.equal(typeof front.f.recess, "function");
    assert.equal(front.box.filter((b) => b[2] === -2.91).length, 2);
    const stack = front.glass.filter((g) => g[0] > 12);
    assert.equal(stack.length, 6);
    assert.equal(new Set(stack.map((g) => g[1])).size, 2);
    assert.ok(others.some((r) => r.sign.some((s) => s[5] === "1903")));
  }
});

test("Hampshire separates the angled door, nave glass and bell tower from its recessed roof deck", () => {
  const { model, display, study } = rows.get(6089),
    size = dimensions(model);
  assert.equal(display.index, model.index);
  assert.equal(display.vertices.length, model.vertices.length);
  const changed = [];
  for (const [j, v] of model.vertices.entries())
    if (display.vertices[j] !== v) {
      assert.equal(j % 3, 2);
      assert.ok(Math.abs(v - size.base - 61.257) < 0.01);
      assert.ok(Math.abs(display.vertices[j] - size.base - 58.33) < 0.01);
      changed.push(j);
    }
  assert.equal(changed.length, 4);
  const other = { ...model, vertices: model.vertices.slice() };
  other.vertices[changed[0] - 1] -= 4;
  assert.equal(study.displayShape(other, size), other);
  for (const d of [19, 338]) {
    const [door, ...others] = trace(6089, d);
    const towers = others.filter((r) => Math.abs(r.f.base + r.f.h - 58.33) < 0.01);
    assert.equal(towers.length, 4);
    for (const t of towers) {
      assert.equal(typeof t.f.recess, "function");
      assert.equal(t.box.filter((b) => b[2] === -0.76).length, 14);
      assert.equal(t.box.filter((b) => Math.abs(b[1] + t.f.base - 61.26) < 0.01).length, 3);
    }
    const window = others.find((r) => r.f.base > 24 && r.f.w > 23);
    assert.equal(typeof window.f.recess, "function");
    assert.equal(typeof door.f.recess, "function");
    assert.ok(Math.abs(door.f.bearing - window.f.bearing - 21.52) < 0.1);
    assert.equal(door.glass.length, 3);
  }
});

test("St Paul AME follows both street faces, the short raised Columbia landing and flat tower", () => {
  const { model, display } = rows.get(14241);
  assert.equal(model, display);
  const cap = rows.get(14241).frames[0].roof.filter((t) => t.every(([, , z]) => Math.abs(z - 62.26) < 0.01));
  assert.equal(cap.length, 2);
  for (const d of [22, 395]) {
    const [tower, ...others] = trace(14241, d);
    const columbia = others.find((r) => Math.abs(r.f.w - 47.48) < 0.04);
    const porch = others.find((r) => Math.abs(r.f.w - 19.26) < 0.04 && !r.f.base);
    assert.ok(Math.abs(tower.f.bearing - columbia.f.bearing - 90) < 0.1);
    assert.equal(others.filter((r) => r.f.recess).length, 3);
    assert.equal(columbia.box.filter((b) => Math.abs(b[2] + 1.22) < 0.001 && b[6] === 0x79523d).length, 3);
    assert.equal(porch.box.filter((b) => Math.abs(b[2] + 2.54) < 0.001 && b[6] === 0x79523d).length, 2);
    const slab = columbia.box.find((b) => Math.abs(b[3] - 42.23) < 0.01);
    assert.ok(Math.abs(slab[1] + slab[4] - columbia.f.rise(25.89, 4.5) - 0.35 - 1.31) < 0.01);
  }
});

test("239 Harvard keeps the three central lights, round entrance and vent gap in the east array", () => {
  const { model, display } = rows.get(14838);
  assert.equal(display, model);
  for (const dist of [30, 480]) {
    const [front, ...other] = trace(14838, dist);
    assert.equal(front.glass.length, 3);
    assert.equal(typeof front.f.recess, "function");
    const sides = other.filter(({ f }) => Math.abs(f.bearing - front.f.bearing) < 0.03 && f.w > 20);
    assert.equal(sides.length, 2);
    for (const side of sides) assert.equal(side.glass.length, 1);
    const pv = front.form.filter(([, , tint]) => tint === 0x2b394c);
    let area = 0;
    for (const [path] of pv) {
      const points = path.map(([x, y, z]) => [x, z]);
      assert.ok(points.every(([x]) => x >= 11.96 && x <= 37.84));
      for (let i = 0; i < points.length; i++) {
        const [x, z] = points[i],
          [a, b] = points[(i + 1) % points.length];
        area += (x * b - a * z) * 0.5;
      }
      assert.ok(
        points.every(([x]) => x <= 24.91) ||
          points.every(([, z]) => z <= -54.14) ||
          points.every(([, z]) => z >= -32.73),
      );
    }
    assert.ok(Math.abs(Math.abs(area) - (25.86 * 78.59 - 12.93 * 21.43)) < 0.1);
  }
});

test("the schools sharing 90-95 keep their separate entrances, fenestration and roof heights", () => {
  const high = rows.get(14710),
    middle = rows.get(14654);
  assert.equal(high.lot, middle.lot);
  assert.equal(high.study.address, "54 Essex St");
  assert.equal(middle.study.address, "50 Essex St");
  assert.equal(middle.model, middle.display);
  assert.notEqual(high.model, high.display);
  assert.equal(high.model.index, high.display.index);
  assert.ok(Math.abs(dimensions(high.display).h - 61.06) < 0.01);
  assert.ok(Math.abs(dimensions(high.model).h - 64.535) < 0.01);
  for (const d of [26, 338]) {
    const [harvard, ...ends] = trace(14710, d);
    assert.equal(harvard.glass.filter(([, y]) => y > 47).length, 7);
    assert.equal(harvard.glass.filter(([, y]) => Math.abs(y - 5.14) < 0.02).length, 14);
    assert.equal(ends.filter((r) => r.f.w < 70 && r.glass.some((g) => g[5] === 3)).length, 2);
    const top = Math.max(...harvard.box.map(([, y, , , h]) => y + h));
    assert.ok(Math.abs(top - high.study.peak) < 0.06);
    const [essex, ...wings] = trace(14654, d);
    const entrance = wings.find((r) => r.glass.some((g) => g[5] === 3));
    assert.ok(entrance && entrance.f.w < 15 && entrance.f.recess);
    const [x, y, z, w, h] = entrance.glass.find((g) => g[5] === 3);
    assert.equal(
      entrance.box.some(
        ([a, b, c, width, height, depth]) =>
          b > y + 0.5 && b < y + h - 0.5 && c > z && c - depth / 2 < 1 && Math.abs(a - x) < (width + w) / 2,
      ),
      false,
    );
    assert.equal(essex.glass.filter(([, , , w]) => w > 20).length, 9);
  }
});

test("Norfolk gable keeps the piers between eight staggered lights and the two levels of landings", () => {
  const { model, display, study } = rows.get(14668);
  assert.equal(display, model);
  assert.equal(study.address, "135 Norfolk St");
  for (const withGrade of [false, true]) {
    const [front, ...others] = trace(14668, 26, false, withGrade);
    const { X, Y, u, v, w, recess } = front.f,
      reg = { nx: v, ny: -u };
    // A rectangle containing all openings, extended to the height of
    // the gable. The source will already clip the two rake corners.
    const pt = (x, h) => [X + u * x, Y + v * x, h];
    const a = pt(0, 0),
      b = pt(w, 0),
      c = pt(w, 76),
      d = pt(0, 76);
    const faces = [
      [[a, b, c], [], reg],
      [[a, c, d], [], reg],
    ];
    const saved = structuredClone(faces);
    let area = 0;
    for (const [tri] of faces.flatMap(recess)) {
      const [[i, j], [l, m], [n, o]] = tri.map(([x, y, h]) => [(x - X) * u + (y - Y) * v, h]);
      area += Math.abs((l - i) * (o - j) - (m - j) * (n - i)) * 0.5;
    }
    assert.deepEqual(faces, saved);
    const cut =
      4 * 1.15 * (17.01 - 10.46) +
      4 * 1.954 * (47.91 - 30.81) +
      2 * 3.654 * (51.78 - 30.81) +
      4 * 1.164 * (63.16 - 55.58) +
      2 * 1.721 * (66.36 - 55.58);
    assert.ok(Math.abs(76 * w - area - cut) < 0.01);
    const porch = front.box.find((b) => Math.abs(b[3] - 64.68) < 0.01);
    const steps = others.filter((r) => r.f.bearing > 116 && r.f.bearing < 117 && Math.abs(r.f.w - 13.65) < 0.37);
    assert.equal(steps.length, 2);
    for (const side of steps) {
      const landing = side.box.find((b) => b[1] === -0.7 && b[3] === side.f.w);
      assert.ok(Math.abs(landing[4] - porch[4] - 4.82) < 0.15);
    }
  }
});

test("Huron glazing stays over the folded stair, and the three panel banks follow eight tilted faces", () => {
  const { model, display, study } = rows.get(9703);
  const size = dimensions(model);
  const original = model.vertices;
  const upper = [];
  let signed = 0;
  for (let i = 0; i < original.length; i++) {
    const h = original[i] - size.base;
    if (i % 3 !== 2 || h < 0.15) {
      assert.equal(display.vertices[i], original[i]);
      continue;
    }
    upper.push(i);
    if (Math.abs(h - 43.332) < 0.01) {
      assert.ok(Math.abs(display.vertices[i] - size.base - 27.46) < 0.001);
      signed++;
    } else assert.ok(Math.abs(original[i] - display.vertices[i] - 14.93) < 0.001);
  }
  assert.equal(upper.length, 96);
  assert.equal(signed, 17);
  const altered = { ...model, vertices: original.slice() };
  altered.vertices[upper[0]] = size.base + 29.3;
  assert.equal(study.displayShape(altered, size), altered);
  for (const [distance, mobile, clear] of [
    [27, false, true],
    [267, true, true],
    [412, true, false],
    [600, false, false],
  ]) {
    const log = trace(9703, distance, mobile);
    assert.deepEqual(
      log.filter((r) => r.clearGlass.length).map((r) => r.clearGlass.length),
      clear ? [4, 4, 4] : [],
    );
    for (const [, , , w, h] of log.flatMap((r) => r.clearGlass)) assert.ok(w > 4 && w < 5 && h > 30);
    const front = log.find(({ f }) => f.front);
    assert.equal(front.box.filter((a) => a[6] === 0x7f6f56).length, clear ? 24 : 0);
    const panels = front.form.filter((a) => a[2] === 0x27384a);
    assert.equal(panels.length, 8);
    const area = panels.reduce(
      (s, [path]) =>
        s +
        Math.abs(
          path.reduce((sum, [x, , z], i) => {
            const [a, , b] = path[(i + 1) % path.length];
            return sum + x * b - z * a;
          }, 0),
        ) /
          2,
      0,
    );
    assert.ok(Math.abs(area - 830.05) < 0.03);
  }
});

test("the clubhouse uses the walk, the roof ridge and cupola from its own solid on the large park parcel", () => {
  const { study, b, model, display } = rows.get(9904);
  const size = dimensions(model);
  assert.equal(b[0], "236-1");
  assert.equal(study.address, "691 Huron Ave");
  const affected = Array.from(model.vertices.keys()).filter((i) => display.vertices[i] !== model.vertices[i]);
  assert.equal(affected.length, 75);
  assert.ok(affected.every((i) => i % 3 === 2));
  const altered = { ...model, vertices: model.vertices.slice() };
  altered.vertices[affected[0]] = size.base + 7;
  assert.equal(study.displayShape(altered, size), altered);
  assert.equal(schoolRacks.filter((r) => r[0] === 9904).length, 6);
  for (const mobile of [true, false]) {
    const log = trace(9904, 46, mobile);
    const entry = log.find((w) => w.f.front);
    assert.ok(Math.abs(entry.f.h - 10.77) < 0.01);
    assert.equal(entry.glass.filter((a) => a[5] === 3).length, 1);
    assert.equal(entry.glass.filter((a) => a[5] === 1).length, 4);
    assert.equal(entry.column.filter((a) => a[5] === 0x4c7267).length, 4);
    assert.equal(entry.box.filter((a) => a[6] === 0x949e98).length, 44);
    assert.equal(entry.box.filter((a) => a[6] === 0xdcd6c9).length, 2);
    const wings = log.filter(({ f }) => f.bearing > 196 && f.bearing < 198 && f.w > 21 && f.w < 23);
    assert.deepEqual(wings.map((w) => w.glass.length).sort(), [2, 4]);
    assert.ok(wings.every((w) => w.form.some((a) => a[0].length === 17 && a[2] === 0x334746)));
  }
});

test("Hoyt Field keeps the glazed corner, three roof lights and all five surveyed stands", () => {
  const log = trace(4638);
  const front = log.find((q) => q.f.front);
  assert.deepEqual(
    front.sign.map((a) => a[5]),
    ["MOORE", "Youth Center"],
  );
  assert.ok(front.glass.some((a) => a[2] < 0 && a[5] === 3));
  assert.equal(front.glass.filter((a) => a[2] < -24 && a[5] === 5).length, 3);
  const folds = log.filter(({ f }) => f.w > 27 && f.w < 28);
  assert.deepEqual(
    folds.map((a) => a.glass.length),
    [3, 3],
  );
  assert.equal(schoolRacks.filter((a) => a[0] === 4638).length, 5);
  assert.ok(front.form.filter((a) => a[2] === 0x4a5258).length > 200);
  assert.ok(!trace(4638, 290, true).some((q) => q.form.some((a) => a[2] === 0x4a5258)));
  const { roof } = front.f;
  assert.equal(roof.length, 59);
  mooreRoof({ ...front.f, roof: roof.slice(0, -1) }, {});
});

test("Moses keeps the western wall returns and the Harvard fence jog specific to their survey lines", () => {
  const { walls, fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[14885, studies[14885]]]);
  const changed = [...walls, ...fences].filter(([id, kind, , path]) => stationWork(sites, id, kind, path));
  assert.deepEqual(
    changed.map((c) => c[0]),
    [6052, 18041],
  );
  for (const [id, kind, , path] of changed) {
    assert.ok(!stationWork(new Map(), id, kind, path));
    assert.ok(!stationWork(new Map([[14885, studies[14838]]]), id, kind, path));
    assert.ok(!stationWork(sites, id, kind === "WALL" ? "FENCE" : "WALL", path));
    assert.ok(!stationWork(sites, id, kind, path.with(2, 0)));
  }
  const log = trace(14885);
  assert.deepEqual(
    log.flatMap((d) => d.sign.map((s) => s[5])),
    ["MOSES"],
  );
  assert.equal(log.filter((d) => d.f.walkLevel).length, 1);
  assert.equal(log[0].f.roof.length, 83);
  const east = log.filter((d) => d.f.recess && d.f.bearing < 170);
  assert.equal(east.length, 2);
  assert.ok(Math.abs(east.reduce((sum, d) => sum + d.f.w, 0) - 39.24) < 0.1);
});

function checkApproaches(row, paths, outside, landings, select = (f) => f.walkLevel) {
  const walls = createWalls(
    [...rows.values()]
      .map(({ b }) => b)
      .concat(row === 8160 ? hospitalNeighbors : row === 6300 ? courtNeighbor : []),
  );
  for (const grade of [false, true])
    for (const mobile of [true, false]) {
      const { f } = trace(row, 35, mobile, grade).find((d) => select(d.f));
      const { X, Y, u, v, walkLevel: level } = f;
      const base = grade ? 17.4 : 0,
        terraces = [{ X, Y, u, v, level, base }];
      const coord = (x, z) => [X + u * x + v * z, Y + v * x - u * z];
      const ground = (x, z) => base + (f.rise?.(x, z) ?? 0);
      const floor = (x, z) => ground(x, z) + terraceLift(terraces, ...coord(x, z), ground(x, z));
      for (const [x, z] of outside) assert.equal(floor(x, z), ground(x, z));
      assert.equal(terraceLift([], ...coord(...paths[0][0]), base), 0);
      for (const [x, z, y] of landings) {
        assert.ok(Math.abs(floor(x, z) + 0.36 - base - y) < 0.015);
      }
      for (const path of paths) {
        let prev = floor(...path[0]),
          pos = coord(...path[0]);
        for (let i = 1; i < path.length; i++) {
          const [x, z] = path[i - 1],
            [a, b] = path[i],
            n = Math.ceil(Math.hypot(a - x, b - z) * 4);
          for (let j = 1; j <= n; j++) {
            const l = x + ((a - x) * j) / n,
              r = z + ((b - z) * j) / n,
              h = floor(l, r);
            assert.ok(Math.abs(h - prev) < 0.19, "step at " + [l, r, h - prev]);
            const [e, north] = coord(l, r);
            pos = walls.move(...pos, e - pos[0], north - pos[1]);
            assert.ok(Math.hypot(e - pos[0], north - pos[1]) < 0.005, "blocked at " + [l, r]);
            prev = h;
          }
        }
      }
    }
}

test("both approaches to Moses share a smooth raised landing without changing the collision footprints", () => {
  const stairs = [
    [66, 11],
    [66, 1.5],
    [52, 1.5],
    [52, -12],
    [58, -21],
    [58, -39],
    [56.44, -47],
    [53, -51],
  ];
  const ramp = [
    [66, 11],
    [66, 2],
    [71.45, 1],
    [71.45, -39.45],
    [66.01, -39.45],
    [66.01, -6.61],
    [60, -6.61],
    [60, -13],
    [58, -41],
    [56.44, -47],
    [53, -51],
  ];
  checkApproaches(
    14885,
    [stairs, ramp],
    [
      [66, 11],
      [61.6, 2],
      [42, 1],
      [78, -30],
      [123, -20],
      [65, -74],
      [19, -15],
    ],
    [
      [52, 1.5, 2.69],
      [59, -8, 5.43],
      [66, -39, 3.22],
      [53, -51, 5.72],
    ],
  );
});

test("Boardman has two entrances at different levels, joined to separate paths", () => {
  const log = trace(14212);
  const [front] = log.filter(({ f }) => f.front);
  assert.equal(front.f.roof.length, 25);
  assert.equal(log.filter(({ f }) => f.recess).length, 2);
  assert.equal(log.filter(({ f }) => f.walkLevel).length, 1);
  assert.deepEqual(
    log.flatMap((d) => d.sign.map((s) => s[5])),
    ["105"],
  );
  const steps = [
    [41, 12],
    [41, 2.45],
  ];
  const left = [
    [21, 2.36],
    [41, 2.36],
  ];
  const right = [
    [61, 2.36],
    [41, 2.36],
  ];
  const rear = [
    [39, -68],
    [48.11, -67.11],
    [73.8, -67.11],
    [73.8, -62.19],
    [41.5, -62.19],
    [41.5, -60.51],
  ];
  checkApproaches(
    14212,
    [steps, left, right, rear],
    [
      [41, 7.65],
      [23, 2],
      [60, 2],
      [39, -68],
      [35, -63],
      [72, -58.6],
      [78, -63],
      [52, -70.1],
    ],
    [
      [41, 3.26, 1.562],
      [73, -66, 3.079],
      [73, -62, 3.079],
      [41.5, -59.6, 5.777],
      [41.5, -62.19, 5.777],
    ],
  );
});

test("Simoni fits the arch without splitting the end walls away from it", () => {
  const { study, model, display, frames } = rows.get(7296);
  const size = dimensions(model);
  assert.ok(Math.abs(size.h - 44.656) < 0.004);
  assert.ok(Math.abs(dimensions(display).h - study.peak) < 0.01);
  assert.equal(display.vertices.length, 82 * 3);
  assert.equal(display.index.length, 160 * 3);
  assert.equal(frames.find((f) => f.front).roof.length, 68);
  const { vertices: v, index: faces } = display;
  const edges = new Set();
  for (let j = 0; j < faces.length; j += 3) {
    for (let k = 0; k < 3; k++) {
      const a = faces[j + k],
        b = faces[j + ((k + 1) % 3)];
      assert.ok(a !== b && Number.isFinite(v[3 * a + 2]));
      edges.add(a + "/" + b);
    }
  }
  // Two oppositely oriented faces at each edge, no open seams or duplicates.
  assert.equal(edges.size, faces.length);
  for (const key of edges) assert.ok(edges.has(key.split("/").reverse().join("/")));
  let changed = 0;
  for (let i = 0; i < model.vertices.length; i++)
    if (v[i] !== model.vertices[i]) {
      assert.equal(i % 3, 2);
      assert.ok(model.vertices[i] - size.base > 33 && v[i] < model.vertices[i]);
      changed++;
    }
  assert.equal(changed, 14);
  const other = { ...model, vertices: model.vertices.slice() };
  other.vertices[23 * 3 + 2] += 0.18;
  assert.equal(study.displayShape(other, size), other);
  assert.deepEqual(study.displayShape(model, size), display);
  for (const mobile of [true, false]) {
    const log = trace(7296, 30, mobile);
    const face = log.find(({ f }) => f.front);
    assert.deepEqual(
      face.glass.filter((g) => g[5] === 3).map((g) => Math.round(g[0])),
      [79, 82, 106, 109],
    );
    assert.equal(face.glass.filter((g) => g[5] !== 3).length, 4);
    assert.equal(face.sign.filter((s) => s[5] === "SIMONI SKATING RINK").length, 2);
    assert.ok(log.some((r) => r.f.bearing < 30 && r.sign.some((s) => s[5] === "MEMORIAL RINK")));
    assert.ok(log.every((r) => r === face || !r.glass.length));
  }
});

test("Russell Field fits the doors, banded walls, glass blocks and the east stand pad to its own site", () => {
  const n = 13288,
    { study } = rows.get(n);
  assert.equal(study.kind, "banded block");
  const stands = schoolRacks.filter(([row]) => row === n);
  assert.deepEqual(
    stands.map((row) => row[1]),
    [1242, 1243, 1244, 1245, 1246],
  );
  for (const mobile of [false, true]) {
    const log = trace(n, 22, mobile),
      { f, glass, apron, sign, form } = log[0];
    assert.equal(f.roof.length, 32);
    assert.ok(f.recess);
    assert.equal(sign[0][5], study.name);
    assert.equal(glass.filter((g) => g[5] === 3 && g[2] < -3).length, 4);
    assert.equal(log.flatMap((r) => r.glass).filter((g) => g[5] === glassBlock).length, 8);
    assert.ok(form.filter((t) => t[2] === 0x414746).length > 24, "missing entrance hip");
    const xs = apron[1][0].map((t) => t[0]),
      zs = apron[1][0].map((t) => t[1]);
    for (const [, , x, y] of stands) {
      const a = (x - f.X) * f.u + (y - f.Y) * f.v,
        b = (x - f.X) * f.v - (y - f.Y) * f.u;
      assert.ok(a > Math.min(...xs) && a < Math.max(...xs) && b > Math.min(...zs) && b < Math.max(...zs));
    }
  }
});

test("shingle courses and strips of roof glass keep their elevations on all four slopes", () => {
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const tri = [
      [0, 0, 6],
      [8 * dx, 8 * dz, 14],
      [8 * dz, -8 * dx, 6],
    ];
    const log = [];
    const pen = { form: (p, z, tint) => log.push({ p, tint }) };
    seamedPlane({ dist: 11 }, pen, tri, () => ({
      tone: 1,
      courses: true,
      spacing: Math.SQRT2,
      seam: 2,
      lights: { bottom: 8, top: 11, tint: 3 },
    }));
    const skylight = log.find((t) => t.tint === 3);
    assert.ok(skylight);
    for (const [x, y, z] of skylight.p)
      assert.ok(Math.abs(6 + x * dx + z * dz + 0.174 - y) < 1e-5 && y > 8.17 && y < 11.18);
    const courses = log.filter((t) => t.tint === 2);
    assert.equal(courses.length, 8);
    for (const [i, { p }] of courses.entries()) assert.ok(p.every(([, y]) => Math.abs(y - 0.124 - (i + 6)) < 0.05));
  }
});

test("the park parcel distinguishes the McCrehan bathhouse from the fieldhouse", () => {
  const pool = rows.get(13067),
    field = rows.get(13288);
  assert.equal(pool.lot, field.lot);
  assert.equal(pool.study.address, "359 Rindge Ave");
  assert.equal(field.study.address, "72 Clifton St");
  assert.notEqual(pool.b[0], field.b[0]);
  assert.equal(field.study.poolSurface, undefined);
  const { walls, fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[13067, pool.study]]);
  const changed = [...walls, ...fences].filter(([id, kind, , path]) => stationWork(sites, id, kind, path));
  assert.equal(changed.length, 1);
  const [[id, kind, , path]] = changed;
  assert.equal(id, 15994);
  assert.equal(kind, "FENCE");
  assert.ok(!stationWork(sites, id, kind, path.with(1, 0)));
  assert.ok(!stationWork(sites, id, "WALL", path));
  assert.ok(!stationWork(new Map([[13288, field.study]]), id, kind, path));
  const front = trace(13067).find((q) => q.f.front);
  assert.ok(front.f.recess);
  assert.equal(front.f.roof.length, 6);
  assert.equal(front.sign.length, 1);
  assert.equal(front.apron.filter(([, , paint]) => paint).length, 1);
});

test("McCrehan keeps a single level survey basin above the deck, with upward normals", () => {
  const { study } = rows.get(13067);
  for (const terrain of [true, false]) {
    const { f } = trace(13067, 12, false, terrain).find((q) => q.f.front);
    const floor = terrain ? 13.93 : 0;
    const posts = [],
      bars = [];
    const p = { column: (...a) => posts.push(a), box: (...a) => bars.push(a) };
    const basin = study.poolSurface(f, floor, {}, p);
    const {
      attributes: { position: pos, normal, uv },
      index,
    } = basin.geometry;
    assert.equal(pos.count, 186);
    assert.equal(index.count, 3 * 184);
    assert.equal(basin.children.length, 1);
    assert.equal(basin.children[0].name, "McCrehan spray deck fence");
    assert.ok(posts.length > 30 && bars.length > 20);
    const level = pos.getY(0) - floor;
    for (let j = 0; j < pos.count; j++) {
      assert.equal(pos.getY(j), pos.getY(0));
      assert.equal(normal.getY(j), 1);
      const x = uv.getX(j),
        z = uv.getY(j);
      assert.ok(x > -26.2 && x < 76.4 && z > -181.4 && z < -65.5);
      assert.ok(level > (f.rise?.(x, z) ?? 0) + 0.357);
      assert.ok(Math.abs(f.X + f.u * x + f.v * z - pos.getX(j)) < 0.002);
      assert.ok(Math.abs(f.Y + f.v * x - f.u * z + pos.getZ(j)) < 0.002);
    }
    let area = 0;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = index.array.slice(i, i + 3);
      const triangle =
        ((pos.getZ(b) - pos.getZ(a)) * (pos.getX(c) - pos.getX(a)) -
          (pos.getX(b) - pos.getX(a)) * (pos.getZ(c) - pos.getZ(a))) /
        2;
      assert.ok(triangle > 0);
      area += triangle;
    }
    assert.ok(Math.abs(area - 8925.169) < 1);
    const clock = basin.userData.clock,
      center = basin.geometry.boundingSphere.center;
    const after = (distance, isPerspectiveCamera = true) =>
      basin.onAfterRender(null, null, { isPerspectiveCamera, position: center.clone().setX(center.x + distance) });
    after(500);
    assert.equal(clock.active, false);
    after(5, false);
    assert.equal(clock.active, false);
    after(26);
    assert.equal(clock.active, true);
    basin.traverse((mesh) => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
  }
});

test("Windsor seats the connected roof on the grade without changing pitches or the original model", () => {
  const { study, model, display } = rows.get(17483);
  assert.notEqual(model.vertices, display.vertices);
  assert.equal(model.index, display.index);
  const { base, h } = dimensions(model);
  assert.ok(Math.abs(h - 43.432) < 0.005);
  assert.ok(Math.abs(dimensions(display).h - study.peak) < 0.01);
  let count = 0;
  for (const [i, z] of model.vertices.entries()) {
    if (i % 3 !== 2 || z < base + 0.01) assert.equal(display.vertices[i], z);
    else {
      count++;
      assert.ok(Math.abs(z - display.vertices[i] - 2.93) < 0.001);
    }
  }
  assert.equal(count, 195);
  const changed = { ...model, vertices: model.vertices.slice() };
  changed.vertices[2] = base + 2.15;
  assert.equal(study.displayShape(changed, dimensions(model)), changed);
  assert.equal(study.displayShape({ ...model, index: [] }, dimensions(model)).vertices, model.vertices);
});

test("Windsor has a covered passage plus two surveyed screens facing Washington Street", () => {
  const { walls } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[17483, studies[17483]]]);
  const screen = walls.filter(([id, kind, , path]) => stationWork(sites, id, kind, path));
  assert.deepEqual(
    screen.map(([id]) => id),
    [5729, 5753],
  );
  for (const [id, kind, , path] of screen) {
    assert.ok(!stationWork(new Map(), id, kind, path));
    assert.ok(!stationWork(sites, id, kind, path.with(0, 0)));
    assert.ok(!stationWork(sites, id, "FENCE", path));
  }
  assert.deepEqual(
    schoolRacks.filter(([n]) => n === 17483).map((a) => a[1]),
    [356],
  );
  for (const [distance, phone, terrain] of [
    [30, false, true],
    [45, true, false],
    [193, true, true],
    [412, false, false],
  ]) {
    const log = trace(17483, distance, phone, terrain);
    const open = log.filter(({ f }) => f.omit);
    assert.equal(open.length, 3);
    assert.ok(open.every(({ f }) => Math.abs(f.h - 11.751) < 0.005));
    const end = open.find(({ f }) => f.w < 12);
    assert.deepEqual(
      end.sign.map((a) => a[5]),
      ["119", "119", "CHA Windsor Street Care Center"],
    );
    assert.equal(end.box.filter((a) => a[3] === 1.741).length, 14);
    assert.equal(end.glass.filter((a) => a[5] === 3).length, 1);
    const front = log.find(({ f }) => f.front);
    assert.equal(front.f.roof.length, 93);
    assert.equal(front.form.filter((a) => a[2] === 0x8b9486).length, 2);
    assert.equal(front.glass.filter((a) => a[4] === 10.091).length, 7);
    assert.equal(log.flatMap((d) => d.box).filter((a) => a[4] === 14.07 + 0.154).length, 4);
  }
});

test("Only Cambridge Montessori's Sherman Street wall gets a school sign and the 18.67 ft parapet", () => {
  const main = rows.get(12193),
    rear = rows.get(12179);
  assert.equal(main.lot, rear.lot);
  assert.equal(main.study.address, "129 Sherman St");
  assert.equal(rear.study.address, undefined);
  assert.equal(main.study.sourceDate, "2018-04-12");
  assert.equal(rear.study.sourceDate, "2010-04-14");
  for (const [dist, phone, terrain] of [
    [17, false, true],
    [38, true, false],
    [211, false, false],
    [552, true, true],
  ]) {
    const log = trace(12193, dist, phone, terrain);
    const [front] = log.filter(({ f }) => f.front);
    const shed = trace(12179, dist, phone, terrain);
    assert.equal(front.f.roof.length, 56);
    assert.ok(front.f.recess);
    assert.equal(front.glass.length, 1);
    assert.equal(front.glass[0][5], 3);
    assert.deepEqual(
      front.sign.map((a) => a[5]),
      ["129", "CAMBRIDGE", "Montessori School", "Toddler – Middle School"],
    );
    assert.equal(log.flatMap((a) => a.sign).length, 4);
    const top = front.box.filter((a) => a[4] === 0.332).map((a) => +(a[1] + a[4]).toFixed(2));
    assert.deepEqual(top, [17.75, 18.67, 17.68, 17.27]);
    const capDepth = Math.max(...front.box.filter((a) => a[1] > 16).map((a) => a[2] + a[5] / 2));
    const paintDepth = Math.min(...front.form.filter((a) => a[0].some((q) => q[1] > 17)).map((a) => a[1]));
    assert.ok(Number.isFinite(paintDepth) && capDepth < paintDepth);
    assert.equal(shed.flatMap((q) => q.sign).length, 0);
    assert.equal(shed.flatMap((q) => q.glass).length, 0);
    const hood = shed.find((q) => q.f.front);
    assert.ok(Math.abs(hood.f.h - 15.872) < 0.01);
    assert.equal(hood.f.roof.length, 4);
    assert.equal(hood.box.filter((a) => a[4] === 0.848).length, 1);
    assert.ok(shed.filter((q) => q.f.base > 14).every((q) => q.box.every((a) => a[1] > 0)));
  }
});

test("Columbia separates the aisle from the nave and keeps the entry in the smaller return", () => {
  const { model, display, study, frames } = rows.get(15001);
  const { vertices: v, index: t } = display,
    size = dimensions(model);
  assert.equal(model.vertices.length, 177);
  assert.equal(model.index.length, 324);
  assert.equal(v.length, 65 * 3);
  assert.equal(t.length, 118 * 3);
  assert.ok(Math.abs(size.h - 38.822) < 0.001);
  assert.equal(dimensions(display).h, study.peak);
  const y = (i) => v[i * 3 + 2] - size.base;
  assert.ok(Math.abs(y(18) - 20.138) < 0.001);
  assert.ok(Math.abs(y(59) - y(60)) < 0.02);
  for (let i = 0; i < model.vertices.length; i += 3) {
    if (model.vertices[i + 2] - size.base < 1)
      assert.deepEqual(v.slice(i, i + 3), Array.from(model.vertices.slice(i, i + 3)));
  }
  const edges = new Set();
  for (let j = 0; j < t.length; j += 3) {
    for (let k = 0; k < 3; k++) {
      const a = t[j + k],
        b = t[j + ((k + 1) % 3)];
      assert.ok(a !== b && Number.isFinite(y(a)));
      edges.add(a + "/" + b);
    }
  }
  // Both sides of the pitch break and its junction with the front gable.
  for (const [i, j] of [
    [59, 60],
    [59, 25],
    [59, 24],
    [51, 60],
    [60, 57],
    [59, 20],
  ]) {
    assert.ok(edges.has(i + "/" + j) && edges.has(j + "/" + i));
  }
  assert.equal(frames.find((f) => f.front).roof.length, 45);
  const changed = { ...model, vertices: model.vertices.slice() };
  changed.vertices[3 * 18 + 2] += 0.18;
  assert.equal(study.displayShape(changed, size), changed);
  for (const mobile of [false, true]) {
    const log = trace(15001, 28, mobile);
    const [gate] = log.filter(({ f }) => f.recess);
    assert.ok(Math.abs(gate.f.w - 18.27) < 0.01);
    const doors = gate.glass.filter((q) => q[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(doors.every(([x, , z]) => x > 1.2 && x < 6.7 && z < -8));
    assert.equal(gate.sign.map((q) => q[5]).join(""), "211");
  }
});

test("At Russell and Elm the stair reaches the measured landing between four round shafts", () => {
  const { study, display, model } = rows.get(12861);
  assert.ok(Math.abs(dimensions(display).h - 43.276) < 0.001);
  assert.ok(Math.abs(dimensions(model).h - 42.819) < 0.001);
  assert.deepEqual(display.index, Array.from(model.index));
  const later = { ...model, vertices: model.vertices.slice() };
  later.vertices[3 * 12] += 0.17;
  assert.equal(study.displayShape(later, dimensions(later)), later);
  for (const mobile of [true, false]) {
    const walls = trace(12861, 26, mobile),
      { f, column, box } = walls.find((t) => t.f.front);
    assert.equal(walls.filter((t) => t.f.recess).length, 3);
    const shafts = column.filter(([, , , , height]) => height > 14);
    assert.deepEqual(
      shafts.map(([x]) => Math.round(x * 1000)),
      [1153, 9949, 18745, 27541],
    );
    assert.ok(shafts.every(([, , z, d]) => z === -1.542 && d === 1.396));
    assert.equal(box.filter(([, , , w, h]) => w > 21 && h === 0.148).length, 12);
    assert.equal(walls.filter((t) => t.glass.filter(([, , , , h]) => h > 10).length === 3).length, 2);
    assert.equal(f.walkLevel(2, 4), undefined);
    assert.equal(f.walkLevel(14.35, 8.09), undefined);
    assert.equal(f.walkLevel(14.35, -4.5), 7.05);
    assert.ok(Math.abs(f.walkLevel(14.35, 0) - 5.205) < 0.091);
    let previous = 0;
    for (let i = 0; i < 64; i++) {
      const z = 8.087 - i * 0.19,
        now = f.walkLevel(14.35, z);
      assert.ok(now >= previous && (!i || now - previous < 0.13));
      previous = now;
    }
  }
});

test("Broadway keeps the clipped entrance, curved glass notch and two measured deck heights", () => {
  const { display, model, study } = rows.get(6865);
  const size = dimensions(model);
  assert.ok(Math.abs(size.h - 28.206) < 0.001);
  assert.ok(Math.abs(dimensions(display).h - 26.74) < 0.001);
  assert.equal(display.index, model.index);
  const changed = [];
  for (const [i, n] of display.vertices.entries()) {
    if (model.vertices[i] === n) continue;
    assert.equal(i % 3, 2);
    changed.push(i);
  }
  assert.equal(changed.length, 63);
  const vertices = Array.from(model.vertices);
  vertices[changed[0]] += 0.12;
  const edited = { ...model, vertices };
  assert.equal(study.displayShape(edited, size), edited);
  for (const mobile of [false, true]) {
    const log = trace(6865, 23, mobile);
    const walls = log.filter(({ f }) => f.base > 0);
    assert.equal(walls.length, 28);
    assert.equal(walls.flatMap((t) => t.glass).length, 67);
    for (const { f, glass } of walls) {
      assert.ok(glass.length && glass.every((g) => g[5] === screenedGlass));
      assert.ok(Math.abs(glass.reduce((s, g) => s + g[3] - 0.011, 0) - f.w) < 0.001);
    }
    assert.equal(log.flatMap((t) => t.glass).filter((g) => g[5] === smokedBlinds).length, 6);
    const door = log.find((t) => t.glass.some((g) => g[5] === 3));
    assert.ok(Math.abs(door.f.w - 9.17) < 0.01 && door.f.recess);
    assert.equal(door.sign.map((s) => s[5]).join(""), "420");
    const { f, form } = log.find((t) => t.f.front);
    const level = f.walkLevel;
    assert.equal(level(73, 1), 0.813);
    assert.ok(Math.abs(level(73, 6.756) - f.rise(73, 6.756) - 0.395) < 1e-6);
    assert.equal(level(73, 7), undefined);
    assert.ok(level(36, 2.4) < level(54, 2.4) && level(54, 2.4) < level(62, 2.4));
    // Check all corners of the tilted panels against the upper triangles.
    const panels = form.filter(([, , tint]) => tint === 0x283043);
    assert.equal(panels.length, 32);
    const { X, Y, u, v } = f;
    const roof = f.roof
      .filter((t) => t.every((q) => q[2] > 26))
      .map((t) => t.map(([a, b]) => [(a - X) * u + (b - Y) * v, (a - X) * v - (b - Y) * u]));
    for (const [path] of panels)
      for (const [x, h, z] of path) {
        assert.ok(h > 26.74);
        assert.ok(
          roof.some(([[a, b], [c, d], [e, g]]) => {
            const D = (c - a) * (g - b) - (e - a) * (d - b);
            if (Math.abs(D) < 0.001) return false;
            const s = ((x - a) * (g - b) - (z - b) * (e - a)) / D,
              t = ((c - a) * (z - b) - (d - b) * (x - a)) / D;
            return s >= -1e-5 && t >= -1e-5 && s + t <= 1.00001;
          }),
          [x, z].join(", "),
        );
      }
  }
});

test("Nicholas Athletic Center seats the two solar fields and keeps the 247 ft eave open", () => {
  const n = 7047;
  const { study } = rows.get(n);
  const model = read("walk/tiles/models.csv")
    .toString()
    .split("\n")
    .find((line) => line.startsWith("7047,387-11,"));
  assert.equal(study.surveyBase, Number(model.split(",")[8]));
  for (const [dist, mobile] of [
    [11, false],
    [54, true],
    [322, false],
    [580, true],
  ]) {
    const log = trace(n, dist, mobile),
      [field] = log;
    assert.equal(typeof field.f.recess, "function");
    assert.equal(log.filter((r) => r.f.recess).length, 5);
    assert.equal(field.glass.filter(([x, , z, w, h]) => x < 211 && z < -7 && w > 21 && h > 4.6).length, 6);
    assert.equal(field.glass.filter(([, , z, , , kind]) => kind === 3 && z < -11).length, 1);
    assert.ok(field.column.some(([x, , z]) => x > 240 && z < 0));
    assert.ok(field.apron[0][0].some(([, z]) => z < -11));
    const plans = field.form.filter(([, , t, mode]) => mode === "plan" && (t === 0x344253 || t === 0x334760));
    const area = [0, 0];
    for (const [path] of plans) {
      const high = path[0][1] > 40;
      let twice = 0;
      for (const [j, [x, y, z]] of path.entries()) {
        const [a, , b] = path[(j + 1) % path.length];
        twice += x * b - a * z;
        if (high) assert.ok(Math.abs(y - 47.835) < 0.01);
        else assert.ok(y > 24 && y < 35 && z >= -86.01 && z <= -3.98);
      }
      area[+high] += Math.abs(twice) / 2;
    }
    assert.ok(Math.abs(area[0] - 11191) < 2 && Math.abs(area[1] - 9597) < 1);
  }
});

test("the athletic center stair meets path 230 and turns left around the handrail", () => {
  const path = [
    [22, 27],
    [22, 3.72],
    [6, 3.73],
    [6, 9.52],
  ];
  checkApproaches(
    7047,
    [path, [...path].reverse()],
    [
      [17.5, 15],
      [26.7, 8],
      [22, 22.3],
    ],
    [
      [22, 3.7, 11.13],
      [6, 9, 11.13],
    ],
  );
});

test("Wood Studio separates the south platform from the six east lights and offset service room", () => {
  const stairs = [
      [8, 35],
      [8, 18],
      [17, 4.67],
    ],
    ramp = [
      [28.51, 38],
      [28.51, 3.77],
      [17, 3.77],
    ];
  const side = [
    [-11, 14],
    [3, 14],
    [12, 9],
    [17, 5],
  ];
  checkApproaches(
    6231,
    [stairs, ramp, side, ...[stairs, ramp, side].map((p) => [...p].reverse())],
    [
      [28, 34],
      [-7.54, 7],
      [11, 32],
      [34, 9],
    ],
    [
      [28, 3.76, 2.21],
      [17, 4.67, 2.21],
      [9, 24.21, 2.21],
    ],
  );
  for (const mode of [false, true]) {
    const all = trace(6231, 16, mode);
    const [front] = all;
    assert.equal(front.sign.map((s) => s[5]).join(""), "WOODSTUDIO");
    assert.equal(front.glass.filter(([x]) => x < 10 || x > 22).length, 2);
    const walls = all.filter((r) => r.f.w > 50).sort((a, b) => a.f.bearing - b.f.bearing);
    assert.deepEqual(
      walls.map((r) => r.glass.length),
      [6, 5],
    );
    const room = all.filter((r) => r.f.w > 19 && r.f.w < 20).sort((a, b) => a.f.bearing - b.f.bearing);
    assert.deepEqual(
      room.map((r) => r.glass.length),
      [2, 1],
    );
    assert.ok(front.f.walkLevel(8, 25) > front.f.walkLevel(8, 29));
    assert.ok(front.f.walkLevel(28.34, 12) > front.f.walkLevel(28.34, 21));
  }
});

test("BB&N separates the two entrances and follows the two arcs around the green", () => {
  const approach = [
    [43.57, 18],
    [43.57, 3.3],
  ];
  checkApproaches(
    6283,
    [approach, [...approach].reverse()],
    [
      [43, 9.2],
      [52, 4],
      [35, 4],
    ],
    [],
  );
  for (const mobile of [false, true])
    for (const grade of [false, true]) {
      const all = trace(6283, 24, mobile, grade),
        [front] = all;
      assert.equal(front.f.walkLevel(43.57, 3.3), grade ? 6.43 : 2.39);
      const doors = front.glass.filter((g) => g[5] === 3);
      assert.equal(doors.length, 3);
      assert.equal(doors.filter((g) => g[0] < -95 && g[2] < -24).length, 2);
      assert.ok(doors.some(([x, y]) => x === 43.57 && Math.abs(y - front.f.walkLevel(x, 3.5)) < 0.05));
      assert.equal(front.sign[0][5], "BUCKINGHAM BROWNE & NICHOLS");
      const sheets = front.form.filter(([, , tone]) => tone === 0xdddcd1);
      let area = 0;
      for (const [path, , , plane] of sheets) {
        assert.equal(plane, "plan");
        assert.ok(path.every(([, y]) => Math.min(Math.abs(y - 24.476), Math.abs(y - 22.676)) < 0.01));
        const twice = path.reduce((sum, [x, , z], i) => {
          const [u, , v] = path[(i + 1) % path.length];
          return sum + x * v - z * u;
        }, 0);
        assert.ok(Math.abs(twice) > 0.01);
        area += Math.abs(twice) / 2;
      }
      assert.ok(Math.abs(area - 11344.35) < 0.2);
      const field = all.filter(({ f }) => f.h > 36.2 && f.h < 36.5 && f.bearing > 300);
      assert.equal(field.length, 13);
      assert.equal(field.flatMap((d) => d.glass).filter((g) => g[1] === 3.22).length, 7);
      const corner = all.filter(({ f }) => f.h > 36.2 && f.h < 36.5 && f.w < 7 && f.recess);
      assert.equal(corner.length, 6);
      const room = all.filter(({ f }) => Math.abs(f.h - 26.78) < 0.01);
      assert.equal(room.length, 3);
      assert.ok(room.every(({ f }) => typeof f.recess === "function"));
      assert.equal(room.flatMap((d) => d.glass).filter((g) => g[2] < -18).length, 1);
      const court = all.find(({ f }) => Math.abs(f.w - 35.4963) < 0.01);
      assert.equal(court.apron.length, 4);
      assert.equal(court.column.filter((b) => b[3] === 2.68).length, 5);
    }
});

test("the small north building keeps its plan, shallow ridge and open garage-side return", () => {
  const { display, study, model } = rows.get(7221);
  const size = dimensions(model);
  assert.equal(model.vertices.length, 48);
  assert.equal(display.vertices.length, 54);
  assert.equal(display.index.length, 96);
  assert.ok(Math.abs(dimensions(display).h - 27.751) < 0.001);
  for (const [i, a] of model.vertices.entries()) if (i % 3 !== 2) assert.equal(display.vertices[i], a);
  const vertices = Array.from(model.vertices);
  vertices[2] += 0.12;
  const other = { ...model, vertices };
  assert.equal(study.displayShape(other, size), other);
  const steps = [
    [39.85, 17],
    [39.85, 0],
    [40, -3],
    [40, -14],
  ];
  checkApproaches(
    7221,
    [steps, [...steps].reverse()],
    [
      [43, 6],
      [39, 10],
      [36, -4],
      [37.3, -7],
    ],
    [],
  );
  for (const mobile of [false, true])
    for (const grade of [true, false]) {
      const all = trace(7221, 20, mobile, grade);
      assert.equal(all.length, 9);
      const [front] = all;
      assert.equal(front.sign[0][5], "BB&N");
      assert.equal(front.f.walkLevel(39.85, 0), grade ? 4.34 : 3.97);
      assert.equal(front.glass.filter((g) => g[5] === 3 && g[2] < -6).length, 1);
      const open = all.filter(({ f }) => typeof f.recess === "function");
      assert.equal(open.length, 2);
      assert.ok(open.some(({ f }) => f.w < 7 && f.bearing < 90));
      const garage = all.find(({ f }) => Math.abs(f.w - 24.54) < 0.01);
      assert.equal(garage.glass.length, 11);
      assert.equal(garage.box.filter((b) => b[3] === 8.49).length, 5);
    }
});

test("Macht keeps its gable and plan, with separate decks below the wing parapets", () => {
  const { study, model, display } = rows.get(8160);
  const size = dimensions(model);
  assert.equal(model.vertices.length, 420);
  assert.deepEqual(display.index, Array.from(model.index));
  assert.equal(dimensions(display).h, size.h);
  const changes = [];
  for (let i = 0; i < model.vertices.length; i += 3) {
    const y = model.vertices[i + 2] - size.base;
    const q = display.vertices[i + 2] - size.base;
    const move = Math.hypot(
      display.vertices[i] - model.vertices[i],
      display.vertices[i + 1] - model.vertices[i + 1],
    );
    if (Math.abs(y - 53.736) < 0.001) {
      assert.ok(Math.abs(q - 49.599) < 0.001);
      changes.push(i / 3);
    }
    if (i / 3 >= 12 && i / 3 < 64) assert.ok(move > 1 && move < 1.6);
    else assert.equal(move, 0);
    if (y < 49 || y > 61) assert.equal(q, y);
  }
  assert.equal(changes.length, 36);
  for (const i of [12, 22, 38, 54, 107, 115]) {
    const vertices = Array.from(model.vertices);
    vertices[i * 3 + 2] += 0.1;
    const edited = { ...model, vertices };
    assert.equal(study.displayShape(edited, size), edited);
  }
  const all = trace(8160),
    [entry] = all;
  assert.equal(entry.f.front, true);
  const fronts = all.filter(({ f }) => f.w > 70 && f.bearing < 180);
  assert.equal(fronts.length, 2);
  for (const wing of fronts) {
    assert.ok(Math.abs(wing.f.h - 49.599) < 0.001);
    assert.equal(wing.glass.filter((g) => g[5] === screenedGlass).length, 36);
    assert.equal(wing.glass.filter((g) => g[5] === 4).length, 4);
    assert.ok(Math.abs(upperExtent(wing) - 53.56) < 0.01);
  }
  assert.equal(entry.glass.filter((g) => g[5] === 3).length, 2);
  assert.equal(entry.glass.filter((g) => g[3] < 1 && g[5] === screenedGlass).length, 6);
  assert.equal(entry.column.filter((q) => q[3] === 0.793).length, 6);
  assert.equal(entry.apron.length, 2);
  const panels = entry.form.filter(([, , color]) => color === 0x44555a);
  assert.equal(panels.length, 2);
  assert.ok(
    panels.every(([points, , , plane]) => plane === "plan" && points.filter(([, h]) => h > 65.4).length === 2),
  );
  const [[path]] = entry.apron;
  // The old straight segment across the canopy clipped the corner of
  // the outbuilding. Sample both edges against the actual local rings.
  const { X, Y, u, v } = entry.f;
  for (const b of hospitalNeighbors)
    for (const [ring] of b[3])
      for (const [i, [x, z]] of path.entries()) {
        const [a, d] = path[(i + 1) % path.length],
          n = Math.ceil(4 * Math.hypot(a - x, d - z));
        for (let j = 0; j < n; j++) {
          const s = x + ((a - x) * j) / n,
            t = z + ((d - z) * j) / n;
          assert.ok(!insideRing(ring, 10 * (X + u * s + v * t), 10 * (Y + v * s - u * t)), b[0] + " at " + [s, t]);
        }
      }
});

test("Macht's bending ramp and front stair meet beneath the portico", () => {
  assert.equal(hospitalNeighbors.length, 2);
  const path = [
    [-30.49, 128.6],
    [-27.63, 120.06],
    [-25.21, 114.46],
    [-13.22, 97.64],
    [-0.89, 74.56],
    [11.68, 40.93],
    [2.76, 33],
    [2.76, 29],
  ];
  const ramp = [
    [2.76, 29],
    [2.76, 4.09],
    [23.96, 4.09],
  ];
  const stairs = [
    [23.96, 28],
    [23.96, 4.09],
  ];
  checkApproaches(
    8160,
    [path, [...path].reverse(), ramp, [...ramp].reverse(), stairs, [...stairs].reverse()],
    [
      [-0.7, 4],
      [8, 9],
      [21, 13],
      [32, 3],
      [2.7, 21],
    ],
    [],
  );
  for (const grade of [false, true])
    for (const mobile of [false, true]) {
      const [entry] = trace(8160, 22, mobile, grade);
      const floor = entry.f.walkLevel(23.96, 4.09);
      // Walk preserves the full surveyed footprint. Check clearance
      // through the columns as well as against that wall.
      for (const [x, , z, width] of entry.column.filter((q) => q[3] === 0.793)) {
        assert.ok(Math.abs(x - 23.96) - width / 2 > 2.9);
        assert.ok(Math.abs(z - 4.09) - width / 2 > 1.4);
      }
      assert.equal(floor, grade ? 7.111 : 2.16);
      assert.equal(entry.f.walkLevel(23.96, 7.5), floor);
      assert.equal(entry.f.walkLevel(15.3, 4.09), floor);
      assert.equal(entry.f.walkLevel(2.76, 4), grade ? 6.39 : 1.447);
      assert.ok(entry.glass.filter((g) => g[5] === 3).every((g) => Math.abs(g[1] - floor - 0.39) < 0.001));
    }
});

test("Shady Hill VI fits the three monitors while leaving the original hip available", () => {
  const { study, display, model } = rows.get(6445);
  assert.equal(model.vertices.length, 96);
  assert.equal(model.index.length, 186);
  assert.equal(display.vertices.length, 144);
  assert.equal(display.index.length, 246);
  assert.ok(Math.abs(dimensions(display).h - 27.869) < 0.001);
  const vertices = Array.from(model.vertices);
  vertices[2] += 0.1;
  const other = { ...model, vertices };
  assert.equal(study.displayShape(other, dimensions(model)), other);
  assert.equal(study.displayShape(model, dimensions(model)).vertices[2], display.vertices[2]);
  const { walls } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6445, study]]);
  const changed = walls.filter(([id, kind, , line]) => stationWork(sites, id, kind, line));
  assert.deepEqual(
    changed.map((a) => a[0]),
    [5965],
  );
  const [[id, kind, , line]] = changed;
  assert.ok(!stationWork(new Map(), id, kind, line));
  assert.ok(!stationWork(new Map([[6445, studies[6283]]]), id, kind, line));
  assert.ok(!stationWork(sites, id, "FENCE", line));
  assert.ok(!stationWork(sites, id, kind, line.with(0, line[0] + 1)));
  assert.ok(!stationWork(sites, id, kind, line.slice(0, -2)));
});

test("Shady Hill VI reaches the door from the return stair and leaves the court at grade", () => {
  const stairs = [
    [45, -51.94],
    [41.1, -51.94],
    [30.9, -51.94],
    [20.67, -51.94],
    [20.67, -56.48],
    [8.35, -56.48],
  ];
  checkApproaches(
    6445,
    [stairs, [...stairs].reverse()],
    [
      [40, -57],
      [17, -60],
      [44, -51],
      [8.35, 2.86],
    ],
    [],
  );
  for (const mobile of [false, true])
    for (const grade of [true, false]) {
      const all = trace(6445, 20, mobile, grade);
      const [front] = all;
      assert.equal(all.length, 18);
      assert.equal(front.f.walkLevel(8.35, -56.48), grade ? 10.016 : 6.83);
      assert.deepEqual(
        front.apron.flatMap(([, , mark, finish]) => (mark && finish ? [finish] : [])),
        ["bed", "brick"],
      );
      assert.equal(front.glass.filter((g) => g[5] === 3).length, 1);
      assert.equal(all.filter((d) => d.f.base).length, 6);
      assert.deepEqual(
        all
          .filter((d) => d.f.base)
          .map((d) => d.glass.length)
          .sort(),
        [0, 0, 2, 2, 3, 4],
      );
    }
});

test("Shady Hill VIII keeps the roof outline and separate porch and upper wall planes", () => {
  const { study, model, display } = rows.get(6361);
  assert.equal(model.vertices.length, 267);
  assert.equal(display.vertices.length, 267);
  assert.deepEqual(Array.from(display.index), Array.from(model.index));
  for (const [i, value] of model.vertices.entries()) if (i % 3 !== 2) assert.equal(display.vertices[i], value);
  const vertices = Array.from(model.vertices);
  vertices[39 * 3 + 1] += 0.08;
  const next = { ...model, vertices };
  assert.equal(study.displayShape(next, dimensions(model)), next);
  assert.ok(Math.abs(dimensions(display).h - 35.813) < 0.002);
  assert.equal(study.surveyBase, 4.8531);
  for (const grade of [true, false])
    for (const mobile of [true, false]) {
      const all = trace(6361, 20, mobile, grade),
        [front] = all;
      assert.equal(front.f.recess, 1.879);
      assert.ok(front.f.base > 0 && front.f.base < 0.5);
      assert.equal(front.glass.filter((a) => a[5] === 3).length, 4);
      assert.equal(front.form.filter((a) => a[2] === 0x33484e).length, 4);
      const deep = all.find(({ f }) => f.base > 15 && Math.abs(f.w - 13.76) < 0.03);
      assert.ok(deep);
      assert.equal(deep.glass.length, 10);
      assert.ok(front.glass.every((a) => a[2] < -1));
      assert.deepEqual(
        front.apron.map((a) => a[3]),
        ["brick", "bed"],
      );
    }
});

test("Shady Hill VIII slopes toward the court and joins the other half of the brickwork", () => {
  const paths = [];
  for (const x of [1.75, 8.36, 16.37]) {
    const path = [
      [x, 28.1],
      [x, 15.93],
      [x, 7.08],
      [x, 6.39],
    ];
    paths.push(path, [...path].reverse());
  }
  const steps = [
    [-21.76, 9.412],
    [-21.76, 5.49],
    [-21.76, 1.814],
    [-21.76, 1.524],
  ];
  paths.push(steps, [...steps].reverse());
  checkApproaches(
    6361,
    paths,
    [
      [-1.55, 5.1],
      [19.08, 6.41],
      [9.33, 17.3],
    ],
    [],
  );
  const [a] = trace(6445),
    [b] = trace(6361);
  assert.deepEqual(
    trace(6361).flatMap((d) => d.sign.map((s) => s[5])),
    Array(2).fill("Grade Eight  508"),
  );
  assert.equal(b.f.walkLevel(-21.76, 1.524), b.f.walkLevel(8.35, 6.39));
  assert.deepEqual(rows.get(6445).study.brickAxis, rows.get(6361).study.brickAxis);
  function edge({ f, apron }) {
    return apron
      .find((p) => p[3] === "brick")[0]
      .map(([x, z]) => [f.X + f.u * x + f.v * z, f.Y + f.v * x - f.u * z]);
  }
  const common = edge(a).filter(([x, y]) => edge(b).some(([u, v]) => Math.hypot(u - x, v - y) < 0.01));
  assert.equal(common.length, 3);
  assert.ok(Math.abs(b.f.walkLevel(9.29, 6.39) + 4.8531 - 9.611) < 0.01);
  assert.ok(b.f.walkLevel(9.29, 15) < b.f.walkLevel(9.29, 9));
});

test("Grade VII separates the two west stairs, north recess and south monitor", () => {
  const { study, model, display } = rows.get(6216);
  assert.equal(study.surveyBase, 4.6653);
  assert.equal(model.vertices.length, 228);
  assert.equal(display.index.length, 402);
  assert.deepEqual(Array.from(display.index), Array.from(model.index));
  for (const [i, value] of model.vertices.entries())
    if (i % 3 !== 2 || (i >= 51 && i < 87)) assert.equal(display.vertices[i], value);
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[68 * 3] += 0.35;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const west = [
      [-47, -29.381],
      [-42.319, -29.381],
      [-37.588, -29.381],
      [-37.254, -29.381],
    ],
    field = [
      [-40, -0.725],
      [-34.08, -0.725],
      [-29.147, -0.725],
      [-27.53, -0.725],
      [-27.53, -6.194],
    ];
  checkApproaches(
    6216,
    [field, [...field].reverse(), west, [...west].reverse()],
    [
      [-36.5, 1.42],
      [-41, -26.11],
      [-27.3, 3.65],
      [-38.6, -14],
      [20, 8],
    ],
    [],
  );
  for (const mobile of [true, false])
    for (const grade of [true, false]) {
      const all = trace(6216, 25, mobile, grade),
        [{ f, glass }] = all;
      assert.equal(all.filter((a) => a.f.recess).length, 2);
      assert.equal(glass.filter((g) => g[2] < -2).length, 3);
      assert.ok(all[0].form.some((a) => a[2] === 0xd7d7d0));
      assert.equal(all.flatMap((a) => a.column).length, 2);
      assert.equal(all.flatMap((a) => a.glass).filter((g) => g[5] === 3).length, 4);
      assert.equal(f.walkLevel(-37.254, -29.381), grade ? 4.37 : 2.976);
      assert.equal(f.walkLevel(-27.53, -6.194), grade ? 3.885 : 2.893);
      assert.equal(f.walkLevel(24.86, 8.32), undefined);
    }
});

test("506 opens the court porch and keeps both stair approaches clear of the four-square path", () => {
  const { study, model, display } = rows.get(6380);
  assert.equal(model.vertices.length, 309);
  assert.equal(study.surveyBase, 6.8102);
  assert.equal(display.index.length, 600);
  assert.deepEqual(Array.from(display.index), Array.from(model.index));
  for (const [i, value] of model.vertices.entries()) if (i % 3 !== 2) assert.equal(display.vertices[i], value);
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[28 * 3 + 1] += 0.387;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const steps = [
      [14.416, 21.481],
      [14.416, 5.893],
      [11.963, 5.893],
      [7.356, 5.893],
      [3.919, 5.893],
      [3.919, 3.023],
    ],
    field = [
      [44.626, 20.7],
      // The eastern eave is inside the footprint clearance.
      [44.626, 15.934],
    ];
  checkApproaches(
    6380,
    [steps, [...steps].reverse(), field, [...field].reverse()],
    [
      [8.31, 1.77],
      [8.81, 9.04],
      [14.351, 5.43],
      [35.92, 14],
      [53.67, 14.6],
      [-45.96, 31.91],
    ],
    [],
  );
  for (const grade of [true, false])
    for (const mobile of [true, false]) {
      const parts = trace(6380, 28, mobile, grade),
        [{ f, apron, glass }] = parts;
      assert.equal(parts.filter((r) => r.f.recess).length, 5);
      assert.equal(parts.flatMap((a) => a.glass).filter((g) => g[5] === 3).length, 6);
      assert.equal(parts.flatMap((a) => a.sign).filter((s) => s[5] === "Grade Seven  506").length, 2);
      assert.equal(glass.filter((g) => g[2] < -17).length, 7);
      assert.equal(apron.filter(([, color, mark]) => color === 0xf2eddf && mark).length, 9);
      assert.equal(f.walkLevel(3.91, 3.32), grade ? 2.806 : 2.719);
      assert.equal(f.walkLevel(44.626, 15.934), undefined);
      assert.equal(apron.filter((a) => a[3] === "stripe").length, 15);
      assert.equal(apron.filter((a) => a[3] === "asphalt").length, 1);
      assert.equal(f.walkLevel(-45.96, 31.91), undefined);
    }
});

test("505 shares the landing between the long ramp and the shorter flight under three roof monitors", () => {
  const { study, model, display } = rows.get(6443);
  assert.equal(study.surveyBase, 9.9081);
  assert.equal(model.vertices.length, 171);
  assert.equal(display.index.length, 291);
  assert.ok(Math.abs(dimensions(display).h - study.peak) < 0.001);
  assert.deepEqual(Array.from(display.index), Array.from(model.index));
  for (const [i, value] of model.vertices.entries()) if (i % 3 !== 2) assert.equal(display.vertices[i], value);
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[24 * 3] += 0.456;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const west = [
      [-4.173, 3.833],
      [1.33, 3.833],
      [8.95, 3.833],
      [38.46, 3.833],
      [45.025, 3.833],
      [45.025, 2.341],
    ],
    steps = [
      [45.025, 11.779],
      [45.025, 9.331],
      [45.025, 4.854],
      [45.025, 2.341],
    ];
  checkApproaches(
    6443,
    [west, [...west].reverse(), steps, [...steps].reverse()],
    [
      [0.478, 3.9],
      [14, 5.2],
      [41, 6],
      [49.2, 8],
      [58, 3.41],
      [46.7, 10.01],
    ],
    [
      [45.025, 2.341, 2.298],
      [38.622, 3.69, 2.298],
    ],
  );
  for (const grade of [true, false])
    for (const mobile of [true, false]) {
      const parts = trace(6443, 29, mobile, grade),
        [{ f, glass }] = parts;
      assert.equal(parts.flatMap((a) => a.glass).filter((g) => g[5] === 3).length, 2);
      const lights = glass.filter((g) => g[2] < -9.84);
      assert.equal(lights.length, 12);
      assert.equal(lights.filter((g) => g[1] < 14).length, 6);
      assert.equal(f.walkLevel(28, 5.65), undefined);
      assert.equal(f.walkLevel(45.025, 3.833), 2.298);
      assert.ok(f.walkLevel(9, 3.833) < f.walkLevel(18, 3.833));
      assert.ok(f.walkLevel(45.025, 6) > f.walkLevel(45.025, 7.73));
    }
});

test("the 501 porch stays open and both rails meet the measured side landing", () => {
  const { study, model, display } = rows.get(6551);
  assert.equal(study.surveyBase, 11.1876);
  assert.equal(model.vertices.length, 159);
  assert.equal(display.vertices.length, 189);
  assert.equal(display.index.length, model.index.length + 14 * 3);
  assert.deepEqual(Array.from(display.index.slice(0, model.index.length)), Array.from(model.index));
  // Two ridge ends, two pairs of eaves. The ten added vertices sit
  // on or above the flat attachment and below the original high hip.
  for (const [i, y] of [
    [57, 12.034],
    [58, 11.815],
    [59, 11.814],
    [60, 12.033],
    [61, 14.038],
    [62, 14.258],
  ])
    assert.ok(Math.abs(display.vertices[i * 3 + 2] - dimensions(model).base - y) < 0.001);
  assert.ok(Math.abs(dimensions(display).h - study.peak) < 0.001);
  for (const [i, v] of model.vertices.entries()) if (i % 3 !== 2) assert.equal(display.vertices[i], v);
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[42 * 3 + 1] += 0.09;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6551, study]]);
  const changed = fences.filter(([id, kind, , line]) => stationWork(sites, id, kind, line));
  assert.deepEqual(
    changed.map((a) => a[0]),
    [11500, 12370, 12371],
  );
  for (const [id, kind, , line] of changed) {
    assert.ok(!stationWork(new Map(), id, kind, line));
    assert.ok(!stationWork(new Map([[6551, studies[6443]]]), id, kind, line));
    assert.ok(!stationWork(sites, id, "WALL", line));
    assert.ok(!stationWork(sites, id, kind, line.with(0, line[0] + 1)));
    assert.ok(!stationWork(sites, id, kind, line.slice(0, -2)));
  }
  const east = [
      [15.882, 17.1],
      [15.882, 14.105],
      [15.882, 11.401],
      [15.882, 8.933],
      [15.882, 2.478],
    ],
    north = [
      [35.621, 8.933],
      [30.084, 8.933],
      [19.05, 8.933],
      [15.882, 8.933],
      [15.882, 2.478],
    ];
  checkApproaches(
    6551,
    [east, east.toReversed(), north, north.toReversed()],
    [
      [12, 6.72],
      [15.88, 14.36],
      [19.6, 5.1],
      [20.84, 12.71],
      [31.2, 9.11],
    ],
    [
      [15.882, 2.478, 1.932],
      [16.43, 7.83, 1.932],
    ],
  );
  for (const grade of [true, false])
    for (const mobile of [true, false]) {
      const parts = trace(6551, 23, mobile, grade),
        [{ f, glass }] = parts;
      assert.equal(typeof f.recess, "function");
      assert.equal(parts.filter((a) => a.f.omit).length, 2);
      assert.equal(glass.filter((g) => g[2] < -12 && g[1] > 14).length, 2);
      assert.equal(glass.filter((g) => g[2] < -5 && g[1] < 3).length, 2);
      const entry = parts.find((t) => t.f.walkLevel);
      assert.equal(entry.glass.filter((g) => g[5] === 3).length, 1);
      assert.ok(
        entry.form
          .flatMap((a) => a[0])
          .flat()
          .every(Number.isFinite),
      );
      assert.ok(entry.box.every((a) => a.every(Number.isFinite)));
    }
});

test("Assembly Hall keeps its three thresholds, curved bay, open portico and fitted roof", () => {
  const { study, model, display } = rows.get(6592);
  assert.equal(display.vertices.length, 450);
  assert.equal(display.index.length, model.index.length + 6);
  const { base } = dimensions(model);
  for (let i = 0; i < model.vertices.length; i += 3) {
    if (model.vertices[i + 2] - base < 1)
      assert.deepEqual(display.vertices.slice(i, i + 3), Array.from(model.vertices.slice(i, i + 3)));
  }
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[106 * 3] += 0.07;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const steps = [
    [
      [7.27, 11.372],
      [7.27, 5.409],
      [7.27, 3.67],
    ],
    [
      [35.426, 17.42],
      [35.426, 6.622],
      [35.426, 3.574],
    ],
    [
      [67.496, 17.42],
      [67.496, 5.806],
      [67.496, 3.64],
    ],
  ];
  checkApproaches(
    6592,
    steps.flatMap((path) => [path, path.toReversed()]),
    [
      [4.374, 4.5],
      [9.963, 2.032],
      [35.426, 6.674],
      [70.606, 3.241],
    ],
    [
      [7.27, 2.11, 0.803],
      [35.426, 3.574, 1.071],
      [67.496, 2.375, 1.363],
    ],
  );
  const side = [
    [3.152, 11.47],
    [3.152, 3.647],
    [3.152, 3.27],
    [3.152, 7.862],
    [33.133, 7.862],
    [33.133, -2.23],
    [32.527, -2.23],
    [21.324, -2.23],
  ];
  checkApproaches(
    6592,
    [side, side.toReversed()],
    [
      [28.241, 0.012],
      [33.104, -2.13],
      [25.79, -4.465],
      [3.152, 3.854],
    ],
    [],
    (f) => f.walkLevel && !f.front,
  );
  for (const mobile of [false, true]) {
    const parts = trace(6592, 32, mobile);
    const main = parts.find((a) => a.f.front);
    assert.equal(main.glass.filter((g) => g[5] === 3).length, 6);
    assert.deepEqual(
      main.sign.map((s) => s[5]),
      ["Assembly Hall"],
    );
    assert.ok(main.form.filter((a) => a[2] === 0x585654).length > 650);
    const bay = parts.filter(({ f }) => !f.base && f.w < 2);
    assert.equal(bay.length, 6);
    for (const part of bay) assert.equal(part.glass.length, 2);
    const ends = parts.filter(({ f }) => Math.abs(f.w - 6.61) < 0.08);
    assert.equal(ends.length, 2);
    assert.ok(ends.every((t) => t.f.omit && !t.glass.length));
    const porch = parts.find((a) => a.f.walkLevel && !a.f.front);
    assert.equal(porch.glass.filter((g) => g[5] === 3).length, 2);
    assert.equal(typeof porch.f.recess, "function");
    for (const t of parts)
      assert.ok(
        t.form
          .flatMap((a) => a[0])
          .flat()
          .every(Number.isFinite),
      );
  }
});

test("Beehive openings and landings follow the two paths between the stepped wings", () => {
  const { study, model, display } = rows.get(6195);
  assert.equal(display.vertices.length, 213);
  assert.equal(display.index.length, model.index.length + 30);
  const { base } = dimensions(model);
  for (let i = 0; i < model.vertices.length; i += 3) {
    if (model.vertices[i + 2] - base < 1)
      assert.deepEqual(display.vertices.slice(i, i + 3), Array.from(model.vertices.slice(i, i + 3)));
  }
  const other = { ...model, vertices: Array.from(model.vertices) };
  other.vertices[27 * 3 + 2] += 0.062;
  assert.equal(study.displayShape(other, dimensions(model)), other);
  const east = [
      [5.932, 42.611],
      [5.932, 31.214],
      [5.932, 17.242],
      [5.932, 4.475],
      [5.932, 2.407],
    ],
    west = [
      [5.943, 31.614],
      [5.943, 21.051],
      [5.943, 12.436],
      [5.943, 3.231],
      [5.943, 2.419],
    ];
  // The two entrances have almost the same width and face the same way.
  checkApproaches(
    6195,
    [east, east.toReversed()],
    [
      [1.44, 5.135],
      [5.932, 31.287],
      [10.285, 4.1],
    ],
    [[5.932, 2.407, 1.366]],
    (f) => f.walkLevel && f.X > -6810,
  );
  checkApproaches(
    6195,
    [west, west.toReversed()],
    [
      [1.535, 5.135],
      [5.943, 21.233],
      [10.224, 2.419],
    ],
    [[5.943, 2.419, 0.828]],
    (f) => f.walkLevel && f.X < -6810,
  );
  for (const mobile of [true, false])
    for (const grade of [true, false]) {
      const parts = trace(6195, 22, mobile, grade);
      const entries = parts.filter((t) => t.f.walkLevel);
      assert.equal(entries.length, 2);
      for (const part of entries) {
        assert.equal(typeof part.f.recess, "function");
        assert.equal(part.glass.filter((g) => g[5] === 3).length, 2);
        assert.equal(part.glass.filter((g) => g[2] < -0.6).length, 4);
        assert.equal(part.apron.filter((a) => a[3] === "bed").length, 2);
      }
      const signed = entries.find((t) => t.sign.length);
      assert.ok(signed.f.X > -6810);
      assert.deepEqual(
        signed.sign.map((s) => s[5]),
        ["Beehive", "511"],
      );
      assert.equal(parts[0].form.filter((p) => p[2] === 0x627381).length, 10);
      for (const part of parts) {
        assert.ok(part.box.every((a) => a.every(Number.isFinite)));
        assert.ok(
          part.form
            .flatMap((a) => a[0])
            .flat()
            .every(Number.isFinite),
        );
      }
    }
});

test("Only the Beehive service screen replaces a mapped fence and the court keeps its perimeter", () => {
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const study = rows.get(6195).study,
    sites = new Map([[6195, study]]);
  const matches = fences.filter(([id, kind, , edge]) => stationWork(sites, id, kind, edge));
  assert.equal(study.kind, "vertical siding");
  assert.deepEqual(
    matches.map((a) => a[0]),
    [16655],
  );
  const [[id, kind, , edge]] = matches;
  assert.ok(!stationWork(sites, id, "WALL", edge));
  assert.ok(!stationWork(sites, id, kind, edge.with(0, edge[0] + 1)));
  assert.ok(!stationWork(sites, id, kind, edge.slice(0, -2)));
  assert.ok(!stationWork(new Map(), id, kind, edge));
  assert.ok(!stationWork(new Map([[6195, studies[6443]]]), id, kind, edge));
  const front = trace(6195)[0];
  assert.equal(front.apron.filter((p) => p[3] === "asphalt").length, 2);
  assert.ok(front.box.some(([x, y, z, w, h]) => Math.abs(x - 106.38) < 0.012 && Math.abs(y + h - 7.12) < 0.024));
  assert.ok(front.box.some(([x, y, z, w, h]) => Math.abs(x - 119.34) < 0.012 && Math.abs(y + h - 8.53) < 0.075));
});

test("Beginners and the Commons retain a transparent lantern, stepped wing and two separate paths", () => {
  const { model, display, study } = rows.get(6269);
  assert.equal(display.vertices.length, 107 * 3);
  assert.equal(display.index.length, model.index.length + 6);
  assert.ok(display.vertices.every(Number.isFinite));
  const size = dimensions(model);
  assert.ok(Math.abs(display.vertices[24 * 3 + 2] - size.base - 41.238) < 0.005);
  // A vertex can move in plan while retaining its original elevation.
  for (let i = 0; i < model.vertices.length; i += 3)
    if (model.vertices[i + 2] - size.base > 6) assert.ok(display.vertices[i + 2] - size.base > 6);
  const stale = { ...model, vertices: Array.from(model.vertices) };
  stale.vertices[55 * 3] += 0.142;
  assert.equal(study.displayShape(stale, size), stale);
  for (const mobile of [false, true]) {
    const walls = trace(6269, 19, mobile);
    const cupola = walls.filter((d) => d.f.omit);
    assert.equal(cupola.length, 4);
    assert.ok(cupola.every((d) => d.f.base > 31 && d.clearGlass.length === 1 && d.clearGlass[0][3] > 5));
    const halls = walls.filter((d) => d.f.walkLevel);
    assert.equal(halls.length, 2);
    assert.ok(halls.every((d) => d.f.recess && d.glass.filter((g) => g[5] === 3 && g[2] < -2).length === 2));
    const main = walls.find((d) => d.f.front);
    assert.equal(main.apron.find((a) => a[3] === "asphalt")[0].length, 8);
    const cap = main.form
      .flatMap((r) => r[0])
      .filter(([x, , z]) => Math.abs(x + 38.77) < 0.001 && Math.abs(z + 85.71) < 0.001);
    const deck = main.f.rise(-38.77, -85.71) + 0.565;
    assert.ok(Math.abs(Math.max(...cap.map((q) => q[1])) - deck - 20.514 - 0.342) < 0.002);
  }
  for (const [x, y, north] of [
    [6.619, 0.86, true],
    [18.019, 1.309, false],
  ]) {
    const path = [
      [x, 16],
      [x, 9],
      [x, 5.71],
      [x, 4.384],
      [x, 3.13],
      [x, 2.211],
    ];
    checkApproaches(
      6269,
      [path, path.toReversed()],
      [
        [x, 11],
        [x + 4.5, 3],
        [x - 4.5, 3],
      ],
      [[x, 2.211, y]],
      (f) => f.walkLevel && f.bearing > 340 === north,
    );
  }
});
test("The playground retains the gate between the two mapped fence runs", () => {
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6269, studies[6269]]]);
  const found = fences.filter(([id, k, , points]) => stationWork(sites, id, k, points));
  assert.deepEqual(
    found.map((r) => r[0]),
    [12372, 16690],
  );
  for (const [id, k, , path] of found) {
    for (const alt of [new Map(), new Map([[6269, studies[6195]]])]) assert.ok(!stationWork(alt, id, k, path));
    assert.ok(!stationWork(sites, id, "WALL", path));
    assert.ok(!stationWork(sites, id, k, path.with(-1, path.at(-1) + 1)));
    assert.ok(!stationWork(sites, id, k, path.slice(2)));
  }
});

test("The 509 entry keeps an open corner, two steps and a diagonal ramp with a split handrail", () => {
  const { study, model, display } = rows.get(6458),
    size = dimensions(model);
  assert.equal(display.vertices.length, 390);
  assert.deepEqual(display.index, Array.from(model.index));
  assert.ok(display.vertices.every(Number.isFinite));
  const peak = (i) => display.vertices[i * 3 + 2] - size.base;
  assert.ok(Math.abs(peak(28) - 20.408) < 0.004 && Math.abs(peak(31) - peak(28)) < 0.002);
  assert.ok(Math.abs(peak(114) - 8.732) < 0.004);
  const changed = { ...model, vertices: Array.from(model.vertices) };
  changed.vertices[67 * 3 + 1] += 0.087;
  assert.equal(study.displayShape(changed, size), changed);
  const ramp = [
    [28.416, 21.75],
    [23.817, 16.749],
    [17.927, 10.334],
    [12.036, 3.919],
    [10.106, 2.427],
    [9.964, 2.173],
  ];
  const stair = [
    [3.554, 16.019],
    [3.554, 12.226],
    [3.554, 9.603],
    [3.554, 4.638],
    [8.101, 4.638],
    [9.964, 2.173],
  ];
  checkApproaches(
    6458,
    [ramp, stair, ramp.toReversed(), stair.toReversed()],
    [
      [3.571, 12.731],
      [9.805, 10.722],
      [23.633, 10.478],
      [24.585, 18.484],
    ],
    [
      [3.554, 8.605, 1.906],
      [12.036, 3.919, 1.906],
      [9.964, 2.173, 1.906],
    ],
    (f) => f.walkLevel && f.bearing > 340,
  );
  for (const mobile of [true, false]) {
    const parts = trace(6458, 14, mobile);
    const hall = parts.find((d) => d.f.walkLevel && d.f.bearing > 340);
    assert.ok(hall.f.recess);
    assert.equal(hall.glass.filter((g) => g[2] < -4.8).length, 2);
    const metal = hall.box.filter(([x, y, z, w, h, d, t]) => t === 0xc7c8c5 && w > 17);
    assert.equal(metal.length, 4);
    assert.ok(metal.every((r) => r[7] < 0 && Math.abs(r[8] + 0.828) < 0.008));
    const signs = parts.flatMap((d) => d.sign);
    assert.deepEqual(
      signs.map((a) => a[5]),
      ["Lower School Commons  →", "Grade Two  →"],
    );
    assert.ok(signs.every((r) => r[8] === -Math.PI / 2));
  }
  for (const [a, y, east] of [
    [3.467, 0.924, true],
    [3.542, 0.831, false],
  ]) {
    const path = [
      [a, 7.12],
      [a, 4.212],
      [a, 2.712],
      [a, 2.258],
    ];
    checkApproaches(
      6458,
      [path, path.toReversed()],
      [
        [a, 4.5],
        [0, 2],
        [7.075, 2],
      ],
      [[a, 2.258, y]],
      (f) => f.walkLevel && f.bearing < 180 && f.w < 7 === east,
    );
  }
});

test("Grade II keeps the north stairs and west ramp continuous inside their rails", () => {
  const side = (f) => f.bearing > 340 && f.walkLevel;
  const log = trace(6185);
  const north = log.find((d) => side(d.f));
  assert.equal(north.glass.filter((a) => a[5] === 3).length, 2);
  const front = log.find((d) => d.f.front);
  assert.ok(front.column.some(([x, y, z, d, h]) => x === -31.289 && Math.abs(y + h - 22.24) < 0.002));
  const west = log.find(({ f }) => f.bearing > 250 && f.bearing < 260 && f.w > 7.3 && f.w < 7.5);
  assert.equal(west.f.kind, "painted block");
  assert.equal(west.glass.length, 2);
  assert.equal(log.find(({ f }) => f.bearing > 250 && f.bearing < 260 && f.w > 11).f.kind, undefined);
  checkApproaches(
    6185,
    [
      [
        [6.95, 8],
        [6.95, 1.92],
      ],
      [
        [50, -3.18],
        [30.315, -3.18],
        [30.315, 2.041],
        [16.12, 2.041],
        [16.12, -1.427],
      ],
    ],
    [
      [6, 4.55],
      [1, 1],
      [12, 0.954],
      [35, 2.25],
      [20, -4.7],
      [22, -1],
    ],
    [
      [6.62, -1.6, 2.934],
      [13.348, -2.11, 2.934],
      [16, 1.3, 2.934],
    ],
    side,
  );
  for (const [lo, hi, mid, top] of [
    [17, 18, 11.98, 1.587],
    [16, 17, 5.094, 1.772],
    [5, 6, 2.684, 1.196],
  ]) {
    checkApproaches(
      6185,
      [
        [
          [mid, 10],
          [mid, 2.491],
        ],
      ],
      [
        [mid, 4.501],
        [0.036, 2],
      ],
      [[mid, 0.282, top]],
      (f) => f.bearing > 160 && f.bearing < 175 && f.w > lo && f.w < hi,
    );
  }
});

test("The Grade II loop encloses the climbing frame, keeps the crossing and stops at the shed", () => {
  const { study } = rows.get(6185);
  assert.equal(study.crown[2], "wood");
  for (const mobile of [false, true]) {
    const { f, apron, box } = trace(6185, 35, mobile).find(({ f }) => f.front);
    const loop = apron.filter(([, tint, raised, finish]) => tint === 0x1d6861 && raised && finish === "play");
    const contains = (a, b) => loop.filter(([ring]) => insideRing(ring.flat(), a - 1.002, b - 0.787)).length;
    for (const pt of [
      [-71, 3],
      [-89, 18],
      [-89, 37],
      [-57, 49],
      [-16, 33],
      [4, 7],
    ])
      assert.equal(contains(...pt), 1, pt.join("/"));
    for (const pt of [
      [-69, 22],
      [-33, 22],
      [-50, 34],
      [-59, 56],
      [0, -1],
    ])
      assert.equal(contains(...pt), 0, pt.join("/"));
    const pit = apron.find(([, tone, , finish]) => tone === 0xb28759 && finish === "inlay")[0];
    assert.ok(insideRing(pit.flat(), -9.492, 10.063));
    for (const [path] of apron) {
      assert.ok(path.length >= 3);
      assert.ok(path.flat().every(Number.isFinite));
      assert.equal(new Set(path.map((v) => v.join("/"))).size, path.length);
    }
    assert.ok(box.filter((a) => a[6] === 0x9abd59).length >= 32);
    for (const [outline] of apron)
      for (const [x, z] of outline) {
        assert.ok(!insideRing(fieldShed[3][0][0], 10 * (f.X + f.u * x + f.v * z), 10 * (f.Y + f.v * x - f.u * z)));
      }
  }
});

test("503 frames the paired display and separates the three southern roof lights from the north porch", () => {
  const { study, model, display } = rows.get(6489),
    size = dimensions(model);
  assert.notEqual(model, display);
  const changed = { ...model, vertices: Array.from(model.vertices) };
  changed.vertices[3 * 50 + 2] += 0.13;
  assert.equal(study.displayShape(changed, size), changed);
  assert.equal(study.displayShape(model, { ...size, base: size.base + 0.04 }), model);
  assert.deepEqual(display.vertices.slice(0, 3), study.displayShape(model, size).vertices.slice(0, 3));
  for (const mobile of [false, true]) {
    const log = trace(6489, 22, mobile),
      monitor = log.find(({ f }) => f.front);
    const high = monitor.glass.filter(([, y, z]) => y > 12 && z < -16);
    assert.equal(high.length, 15);
    assert.deepEqual(
      [-45, -14, 10].map((x) => high.filter(([u]) => Math.abs(x - u) < 15).length),
      [4, 7, 4],
    );
    assert.ok(high.every(([, y, z, w, h, kind, seed, turn]) => turn === Math.PI && y + h < 17.4));
    const blade = log.find(({ sign }) => sign.some((q) => q[5] === "Grade Four   503"));
    assert.equal(blade.sign.length, 2);
    assert.equal(blade.glass.length, 2);
    assert.ok(blade.f.bearing > 77 && blade.f.bearing < 79);
    assert.equal(blade.form.filter(([pts]) => pts.length === 22).length, 2);
    assert.ok(
      !trace(6489, 180, mobile).some(({ form }) =>
        form.some(([pts, , tone]) => pts.length === 22 && tone === 0xa3aada),
      ),
    );
    assert.equal(log.filter(({ f }) => f.walkLevel).length, 2);
    for (const door of log.filter(({ f }) => f.walkLevel))
      assert.equal(door.glass.filter((q) => q[5] === 3).length, 1);
  }
  checkApproaches(
    6489,
    [
      [
        [-14.156, 3.752],
        [-14.156, -2.541],
        [-2.688, -2.541],
      ],
    ],
    [
      [-13, 1],
      [-19, -2],
      [-7, 0],
      [-6, -5.3],
      [4, 1],
    ],
    [
      [-2.744, -2.671, 1.871],
      [3.9, -3.01, 1.871],
    ],
    (f) => f.walkLevel && f.bearing > 340,
  );
  checkApproaches(
    6489,
    [
      [
        [14.457, 10.11],
        [14.457, 2.555],
        [5.875, 2.555],
      ],
    ],
    [
      [15, 8],
      [12, 5],
      [3.09, 2.457],
      [5.764, 4.556],
    ],
    [
      [14.457, 2.555, 1.066],
      [5.875, 3.851, 1.066],
    ],
    (f) => f.walkLevel && f.bearing < 170,
  );
});

test("Only the two matching fence segments at 503 give way to the fitted rails", () => {
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6489, studies[6489]]]);
  const replaced = fences.filter(([id, k, , path]) => stationWork(sites, id, k, path));
  assert.deepEqual(
    replaced.map((q) => q[0]),
    [12373, 12374],
  );
  for (const [id, k, , path] of replaced) {
    for (const map of [new Map(), new Map([[6489, studies[6551]]])]) assert.ok(!stationWork(map, id, k, path));
    assert.ok(!stationWork(sites, id, "WALL", path));
    assert.ok(!stationWork(sites, id, k, path.slice(2)));
    assert.ok(!stationWork(sites, id, k, path.with(0, path[0] - 1)));
  }
});

test("504 replaces two slope triangles with an attached hipped light above the play side", () => {
  const { study, model, display } = rows.get(6421),
    size = dimensions(model);
  assert.notEqual(model, display);
  assert.equal(display.vertices.length, 102 * 3);
  assert.equal(display.index.length, 179 * 3);
  const moved = { ...model, vertices: Array.from(model.vertices) };
  moved.vertices[86 * 3 + 1] += 0.25;
  assert.equal(study.displayShape(moved, size), moved);
  // Only edges shared with the old slope may remain on the boundary.
  // Internal seams must have two opposite half-edges.
  const boundary = (indices) => {
    const map = new Map();
    for (let i = 0; i < indices.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = indices[i + j],
          b = indices[i + ((j + 1) % 3)];
        assert.notEqual(a, b);
        const key = Math.min(a, b) + "/" + Math.max(a, b);
        const list = map.get(key) || [];
        list.push(a < b ? 1 : -1);
        assert.ok(list.length <= 2);
        map.set(key, list);
      }
    for (const [key, dirs] of map)
      if (dirs.length === 2) {
        assert.equal(dirs[0], -dirs[1]);
        map.delete(key);
      }
    return map;
  };
  assert.deepEqual(boundary(display.index.slice(-42)), boundary(model.index.slice(93 * 3, 95 * 3)));
  assert.ok(Math.abs(display.vertices[3 * 100 + 2] - size.base - 20.134) < 0.005);
  const log = trace(6421);
  const light = log.find(({ f }) => f.base > 12 && f.bearing > 160 && f.bearing < 170 && f.w > 18);
  assert.equal(light.glass.length, 6);
  assert.equal(log.find(({ f }) => f.front).glass.length, 30);
  const pairs = log.find(({ f }) => f.w > 16 && f.w < 17 && f.bearing > 250);
  assert.equal(pairs.glass.length, 6);
  assert.equal(log.filter(({ f }) => f.walkLevel).length, 3);
  for (const entry of log.filter(({ f }) => f.walkLevel)) {
    assert.equal(entry.glass.filter((q) => q[5] === 3).length, 1);
    assert.ok(entry.f.recess);
    if (entry.f.bearing < 180) {
      assert.equal(entry.apron.length, 1);
      // No grass gap between the last tread and the two short mapped spurs.
      const ring = entry.apron[0][0];
      const { X, Y, u, v, walkLevel } = entry.f;
      const [path] = JSON.parse(gunzipSync(read("walk/streets.json.gz"))).footpaths[224];
      for (const t of [0.12, 0.5, 0.88]) {
        const x = ring[0][0] * (1 - t) + ring[1][0] * t;
        assert.ok(Number.isFinite(walkLevel(x, ring[0][1])));
        const s = ring[3][0] * (1 - t) + ring[2][0] * t,
          d = ring[2][1];
        assert.ok(insideRing(path, 10 * (X + u * s + v * d), 10 * (Y + v * s - u * d)));
      }
    }
  }
});
test("504 follows the north rail and both independent southern stair spurs", () => {
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6421, studies[6421]]]);
  const found = fences.filter(([id, k, , path]) => stationWork(sites, id, k, path));
  assert.deepEqual(
    found.map((q) => q[0]),
    [11501],
  );
  const [id, kind, , path] = found[0];
  for (const alt of [new Map(), new Map([[6421, studies[6489]]])]) assert.ok(!stationWork(alt, id, kind, path));
  assert.ok(!stationWork(sites, id, "WALL", path));
  assert.ok(!stationWork(sites, id, kind, path.with(0, path[0] + 1)));
  assert.ok(!stationWork(sites, id, kind, path.slice(2)));
  checkApproaches(
    6421,
    [
      [
        [-27.219, -2.92],
        [-18.44, -2.92],
        [-2.631, -2.92],
      ],
    ],
    [
      [-22.741, -3.144],
      [-17, -0.588],
      [-7.955, -5.318],
      [4, 1.16],
    ],
    [
      [-3.211, -3.132, 2.262],
      [3.957, -3.462, 2.262],
    ],
    (f) => f.walkLevel && f.bearing > 340,
  );
  for (const [east, x, h] of [
    [false, 3.067, 1.503],
    [true, 6.161, 1.675],
  ]) {
    checkApproaches(
      6421,
      [
        [
          [x, 9.221],
          [x, 2.562],
        ],
      ],
      [
        [x, 5.616],
        [x + 2.732, 2.911],
        [x - 2.521, 0.152],
      ],
      [[x, 0.417, h]],
      (f) => f.walkLevel && f.bearing < 180 && f.w < 10.2 === east,
    );
  }
});

test("502 keeps the old box only in Geometry and follows one rim round the Grade III deck", () => {
  const { study, model, display } = rows.get(6629);
  const box = (i) => i >= 6 && i < 14;
  assert.notEqual(model, display);
  assert.equal(display.index.length, 146 * 3);
  assert.ok(!display.index.some(box));
  assert.equal(model.index.filter(box).length, 30);
  const changed = { ...model, vertices: Array.from(model.vertices) };
  changed.vertices[34] += 0.161;
  assert.equal(study.displayShape(changed, dimensions(model)), changed);
  for (const [dist, mobile] of [
    [12, false],
    [24, true],
    [154, true],
    [300, false],
  ]) {
    const {
      column,
      form,
      box: solids,
      f: { walkLevel },
    } = trace(6629, dist, mobile).find(({ f }) => f.front);
    const mast = column.find(([, , , width, h]) => Math.abs(width - 0.36) < 0.001 && h > 19);
    assert.ok(mast && Math.abs(mast[1] + mast[4] - 22.57) < 0.01);
    assert.equal(walkLevel(mast[0], mast[2]), 2.17);
    assert.equal(solids.filter((a) => a[6] === 0x275786).length, 1);
    const rim = form.flatMap(([path]) => path).filter(([x, , z]) => x > 25.94 && Math.abs(z - 17.822) < 0.01);
    assert.ok(rim.some(([, y]) => Math.abs(y - 7.08) < 0.002));
    assert.ok(!rim.some(([, y]) => y <= 2.17));
    assert.equal(walkLevel(24.14, 17.816), 2.17);
    assert.equal(walkLevel(25.141, 17.816), undefined);
  }
});

test("The ramps and courtyard at 502 stay open, and the west path stops before the porch", () => {
  checkApproaches(
    6629,
    [
      [
        [-27.237, 41],
        [-27.237, 26.71],
        [3, 26.71],
        [10.491, 25],
        [15.81, 18.33],
        [8.399, 8.578],
        [6.59, 3.12],
        [25.64, 3.12],
      ],
    ],
    [
      [-35.34, 26.2],
      [-11.49, 31.8],
      [21.18, 9.415],
      [12.52, 31.592],
      [9.24, 33.1],
    ],
    [
      [-26.11, 26.72, 1.435],
      [-11.69, 26.72, 1.888],
      [5, 17, 2.17],
      [13.121, 13.05, 2.17],
    ],
    (f) => f.front,
  );
  const court = trace(6629).find(({ f }) => f.walkLevel && f.w < 10);
  assert.ok(Math.abs(court.f.walkLevel(18.13, 6.14) - 0.323) < 0.01);
  const { f: porch, box } = trace(6629).find(({ f }) => f.w > 26 && f.w < 28 && f.bearing > 255 && f.bearing < 262);
  assert.equal(porch.walkLevel, undefined);
  assert.equal(box.filter(([, , , , , , color]) => color === 0xb7b3ad).length, 3);
  const walls = createWalls([rows.get(6629).b]);
  const at = (d) => [porch.X + 13.58 * porch.u + d * porch.v, porch.Y + 13.58 * porch.v - d * porch.u];
  const [x, z] = walls.move(...at(10), -8 * porch.v, 8 * porch.u);
  const stop = (x - porch.X) * porch.v - (z - porch.Y) * porch.u;
  assert.ok(stop > 6.05 && stop < 6.41);
  checkApproaches(
    6629,
    [
      [
        [-15.1, 6.12],
        [4.65, 6.12],
        [4.65, 2.781],
      ],
      [
        [4.546, 6.324],
        [21.342, 6.324],
      ],
    ],
    [
      [2.91, 9.142],
      [-4.616, 3.116],
      [20.67, 10.123],
    ],
    [[4.53, 0.521, 0.642]],
    (f) => f.walkLevel && f.w < 10,
  );
});

test("Arts Court joins all three paths from Grade VIII, the lot and the narrow side of the Shop", () => {
  assert.equal(courtNeighbor.length, 1);
  // Use the same north wall axes as the deck and the old survey.
  const route = (path) => path.map(([x, z, ...rest]) => [x + 1.034, z + 0.766, ...rest]);
  const paths = [
    [
      [-78, 26.49],
      [-67.61, 26.49],
      [-54.56, 26.392],
      [-34, 24.907],
      [-16, 24.74],
      [13, 24.74],
      [23.39, 16.88],
      [38.7, 18.76],
      [49.34, 13.8],
      [49.34, 2.26],
    ],
    [
      [28.3, 86],
      [28.3, 67],
      [28.3, 54.4],
      [25.689, 54.4],
      [28.3, 54.4],
      [28.3, 38.52],
      [28.3, 19],
      [27.3, 5.5],
      [21.37, 3.78],
    ],
    [
      [77, 3],
      [64.67, 3.51],
      [64.67, 26],
      [58.32, 30],
      [37.56, 22.54],
      [19, 6.4],
      [10.88, 12.23],
    ],
    [
      [113, 3.37],
      [102, 3.34],
      [86, 3.72],
      [73, 3.76],
      [52, 3.602],
      [48.96, 2.1],
    ],
  ];
  checkApproaches(
    6300,
    paths.map(route),
    route([
      [-78, 26.49],
      [-61.54, 23.54],
      [-56, 21.52],
      [-42, 30],
      [-8, 28.27],
      [0.019, 13],
      [12, 42],
      [81.36, 19],
      [40, 44],
      [26, 82],
      [113, 3.37],
    ]),
    route([
      [21.37, 3.78, 1.61],
      [49.34, 2.26, 1.61],
    ]),
  );
});

test("514 and 516 keep their measured walls, roof lights, display windows and the two-storey glass corner", () => {
  for (const n of [6300, 6453]) {
    const { study, model, display } = rows.get(n);
    assert.notEqual(model, display);
    assert.equal(model.index.length, 48);
    const changed = { ...model, vertices: Array.from(model.vertices) };
    changed.vertices[0] += 0.167;
    assert.equal(study.displayShape(changed, dimensions(model)), changed);
  }
  for (const [dist, mobile] of [
    [24, false],
    [18, true],
    [154, true],
    [360, false],
  ]) {
    const { form, glass } = trace(6300, dist, mobile).find(({ f }) => f.front);
    const lights = form.filter(([, , c]) => c === 0x526770);
    assert.equal(lights.length, 6);
    for (const [pts] of lights)
      for (const [x, y, z] of pts) {
        assert.ok(x >= 10.976 && x <= 90.433 && (x <= 31.448 || x >= 69.44));
        assert.ok(Math.abs(y - (11.877 + 0.00081 * x - 0.409 * z)) < 0.55 && y > 15);
      }
    const ends = glass.filter((a) => a[5] === 8 && Math.abs(a[7]) > 1.56).sort(([x], [y]) => x - y);
    assert.deepEqual(
      ends.map((a) => Math.sign(a[7])),
      [-1, 1, -1, 1],
    );
    assert.ok(ends[0][0] < 8.62 && ends[1][0] > 22.295 && ends[2][0] < 71.579 && ends[3][0] > 85.256);
    const music = trace(6453, dist, mobile),
      west = music.find(({ f }) => f.front);
    assert.ok(west.box.some(([x, y, z, w, h]) => Math.abs(x - 16.757) < 0.01 && Math.abs(y + h - 34.297) < 0.002));
    const south = music.find(({ f }) => f.bearing > 166 && f.bearing < 167);
    const turn = (wall, depth) =>
      wall.glass.filter((a) => a[5] === 5 && Math.abs(a[2] - depth) < 0.01).map(([, y]) => Math.round(y * 10) / 10);
    assert.deepEqual(turn(west, 1.343), [4, 4, 4, 4, 12.4, 12.4, 12.4, 12.4]);
    assert.deepEqual(turn(south, 1.354), [4, 4, 4, 12.4, 12.4]);
  }
});

test("the bridge replaces just the two surveyed Arts Court paths, only with its Studio", () => {
  const { fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const sites = new Map([[6300, studies[6300]]]);
  const found = fences.filter(([id, k, , path]) => stationWork(sites, id, k, path));
  assert.deepEqual(
    found.map((q) => q[0]),
    [16786, 16787],
  );
  for (const [id, k, , path] of found) {
    for (const alt of [new Map(), new Map([[6453, studies[6453]]]), new Map([[6300, studies[6453]]])])
      assert.ok(!stationWork(alt, id, k, path));
    assert.ok(!stationWork(sites, id, "WALL", path));
    assert.ok(!stationWork(sites, id, k, path.slice(2)));
    assert.ok(!stationWork(sites, id, k, path.with(-1, path.at(-1) + 1)));
  }
});

test("the planks return to the three inside corners of the loaded Illustrated Shop", () => {
  const { vertices: v } = shopShell;
  for (const mobile of [true, false]) {
    const { f, form } = trace(6300, 120, mobile).find(({ f }) => f.front);
    const { X, Y, u, v: w } = f;
    const local = (x, y) => [(x - X) * u + (y - Y) * w, (x - X) * w - (y - Y) * u];
    // Coordinates of the Shop in the measured Studio frame.
    const foot = [];
    for (let i = 0; i < v.length; i += 3) foot.push(local(v[i], v[i + 1]));
    const planks = form.flatMap(([path, , , plane]) =>
      plane === "plan"
        ? path.filter(
            ([a, y, b]) =>
              Math.abs(y - Math.max(1.61 + 0.016 * Math.max(0, a - 1.034 - 76), f.rise(a, b) + 0.399)) < 0.17,
          )
        : [],
    );
    for (const [x, z] of [
      [36.33, 43.85],
      [84.71, 43.8],
      [84.68, 9.1],
    ]) {
      const corner = foot.find(([a, b]) => Math.hypot(x - a, z - b) < 0.11);
      assert.ok(corner, "Shop wall moved " + [x, z]);
      assert.ok(
        planks.some(([a, , b]) => Math.hypot(corner[0] - a, corner[1] - b) < 0.15),
        "open board end " + corner,
      );
    }
  }
});

// An edge of a leaf can cross an eave while all three corners miss
// the building. Clip each wood or leaf triangle to a roof triangle in
// plan. Its height above the sloping roof is linear on that polygon,
// so the lowest corner gives the clearance of the whole face.
function clipFace(poly, side) {
  if (!poly.length) return poly;
  let a = poly.at(-1);
  const out = [];
  for (const b of poly) {
    if (a[side] < 0 !== b[side] < 0) {
      const t = a[side] / (a[side] - b[side]);
      out.push(a.map((n, i) => n + (b[i] - n) * t));
    }
    if (b[side] >= 0) out.push(b);
    a = b;
  }
  return out;
}

function roofPlanes(roof) {
  return roof.flatMap(([[x, y, h], [x1, y1, h1], [x2, y2, h2]]) => {
    const a = x1 - x,
      b = y1 - y,
      c = x2 - x,
      d = y2 - y,
      det = a * d - b * c;
    if (Math.abs(det) < 1e-6) return [];
    // A tree mesh uses south and up. Roofs use north and elevation
    // above the building base. Return three weights and the clearance.
    const point = (p, i, ground) => {
      const dx = p[i] - x,
        dy = -p[i + 2] - y;
      const u = (dx * d - dy * c) / det,
        v = (dy * a - dx * b) / det;
      return [u, v, 1 - u - v, p[i + 1] + ground - h - u * (h1 - h) - v * (h2 - h)];
    };
    return [
      {
        left: Math.min(x, x1, x2),
        right: Math.max(x, x1, x2),
        bottom: Math.min(y, y1, y2),
        top: Math.max(y, y1, y2),
        high: Math.max(h, h1, h2),
        point,
      },
    ];
  });
}

function checkFaces(roof, ground, { pos: p, ix }, key, row) {
  const planes = roofPlanes(roof);
  const peak = Math.max(...planes.map((t) => t.high));
  const x0 = Math.min(...planes.map((t) => t.left)),
    x1 = Math.max(...planes.map((t) => t.right));
  const y0 = Math.min(...planes.map((t) => t.bottom)),
    y1 = Math.max(...planes.map((t) => t.top));
  assert.ok(planes.length && ix.length);
  for (let f = 0; f < ix.length; f += 3) {
    const i = 3 * ix[f],
      j = 3 * ix[f + 1],
      k = 3 * ix[f + 2];
    const h = Math.min(p[i + 1], p[j + 1], p[k + 1]) + ground;
    if (h > peak) continue;
    const left = Math.min(p[i], p[j], p[k]),
      right = Math.max(p[i], p[j], p[k]);
    const bottom = -Math.max(p[i + 2], p[j + 2], p[k + 2]),
      top = -Math.min(p[i + 2], p[j + 2], p[k + 2]);
    if (left > x1 || right < x0 || bottom > y1 || top < y0) continue;
    for (const t of planes) {
      if (h > t.high || left > t.right || right < t.left || bottom > t.top || top < t.bottom) continue;
      let poly = [i, j, k].map((a) => t.point(p, a, ground));
      for (let side = 0; side < 3; side++) poly = clipFace(poly, side);
      for (const v of poly)
        if (v[3] < -1e-5) assert.fail("Tree " + key + " crosses " + row + " by " + -v[3] + " ft");
    }
  }
}

test("school and hospital crowns clear the Illustrated roofs without altering the stored estimates", () => {
  const packed = (key) => JSON.parse(gunzipSync(read("walk/" + key + ".json.gz")));
  const inventory = packed("tree-inventory"),
    shapes = packed("tree-shapes"),
    yards = packed("yard-trees");
  const points = inventory.records.map((p) => p.slice(0, 3));
  const other = JSON.parse(read("tree-models/extra-trees.json")).trees;
  const extra = yardTrees(yards);
  const first = points.length + other.length;
  addExtraTrees(points, inventory, shapes, [...other, ...extra]);
  const records = inventory.records.slice(),
    locations = points.slice(),
    originals = shapes.rows.slice(),
    near = { ...shapes.near };
  // A shifted row, a new seed, an earlier drawing or different source
  // data invalidates both the rendering override and the trunk move.
  const slot = first + 9535;
  const record = records[slot],
    old = originals[slot];
  const moved = extra[9535].row.with(3, old[3] + 1);
  for (const [index, row, point, cap] of [
    [record.with(5, record[5] - 1), old],
    [record.with(6, { ...record[6], yard: false }), old],
    [record.with(6, { ...record[6], row: moved }), moved],
    [record, old.slice()],
    [record, old, locations[slot].with(0, record[0] + 1)],
    [record, old, locations[slot].with(2, record[2] + 1)],
    [record, old, locations[slot], [4, 4, 4, 4, 4, 4, 4, 4]],
  ]) {
    const place = point ?? locations[slot];
    const data = { ...inventory, records: records.with(slot, index) };
    const trial = { ...shapes, rows: originals.with(slot, row), near: { ...near, [slot]: cap } };
    const where = locations.with(slot, place);
    fitCivicCrowns(data, trial, yards, where);
    assert.equal(where[slot], place);
    assert.equal(data.records[slot], index);
    assert.equal(trial.rows[slot], row);
    assert.equal(trial.near[slot], cap);
  }
  // The birch by the front steps has an estimated width. Later
  // measurements and new crowding data take precedence.
  const birch = 14466;
  for (const [row, cap] of [
    [originals[birch].with(1, 31), near[birch]],
    [originals[birch], near[birch].with(1, 13)],
  ]) {
    const trial = { ...shapes, rows: originals.with(birch, row), near: { ...near, [birch]: cap } };
    fitCivicCrowns({ ...inventory, records: records.slice() }, trial, yards, locations.slice());
    assert.equal(trial.near[birch], cap);
  }
  fitCivicCrowns(inventory, shapes, yards, points);
  const shape = treeShapes(inventory, shapes);
  const meshes = [];
  for (const [key, [buildings, record, species, expected, prior, limit]] of Object.entries(surveyed)) {
    const i = Number(key),
      [x, y] = points[i];
    assert.deepEqual(inventory.records[i], record);
    assert.equal(inventory.names[record[3]][2], species);
    assert.deepEqual(shapes.rows[i], expected);
    assert.deepEqual(near[i] ?? null, prior);
    const original = toItem(x / 10, -y / 10, { ...shape(i), near: prior });
    assert.deepEqual(shape(i).near.slice(0, 8), limit);
    assert.deepEqual(shape(i).near.slice(8), prior?.slice(8) ?? Array(8).fill(0));
    const item = toItem(x / 10, -y / 10, shape(i));
    assert.ok(item.size.spread.every((r, k) => r <= original.size.spread[k]));
    assert.equal(item.size.height, original.size.height);
    assert.equal(item.size.base, original.size.base);
    assert.deepEqual(item.size.profile, original.size.profile);
    meshes.push([record[4], item, buildings]);
  }
  for (const [key, [buildings, x, y, expected, fit]] of Object.entries(crowns)) {
    const i = first + Number(key),
      tree = extra[key],
      [e, n] = points[i];
    assert.equal(records[i][6], tree);
    assert.equal(inventory.records[i][6], tree);
    assert.deepEqual(tree.row, expected);
    assert.deepEqual(locations[i], [x, y, tree.dbh]);
    assert.deepEqual([e, n], fit.at ?? [x, y]);
    assert.deepEqual(inventory.records[i].slice(0, 3), points[i]);
    const applied = shape(i);
    assert.deepEqual(applied.row.slice(0, 2), expected.slice(0, 2));
    assert.deepEqual(applied.row.slice(3, 11), expected.slice(3, 11));
    assert.equal(applied.row[2], fit.base ?? expected[2]);
    if (fit.reach) {
      assert.deepEqual(applied.near.slice(0, 8), fit.reach);
      assert.ok(fit.reach.every((r, j) => r >= 2 && r <= expected[3 + j]));
    }
    meshes.push([key, toItem(e / 10, -n / 10, applied), buildings]);
  }
  for (let i = 0; i < points.length; i++) {
    if (crowns[i - first]) continue;
    assert.equal(points[i], locations[i]);
    assert.equal(inventory.records[i], records[i]);
    assert.equal(shapes.rows[i], originals[i]);
    if (!surveyed[i]) assert.equal(shapes.near[i], near[i]);
  }
  // The three Marsh Post crowns are private-lot drawings with no
  // City identity. Exercise the same near and distant silhouettes.
  for (const [x, y, , fit] of courts.get(6069).trees) meshes.push([fit.seed, toItem(x, -y, fit), [6069]]);
  for (const [key, item, buildings] of meshes) {
    const batch = () => ({ pos: [], uv: [], col: [], ix: [], off: [], tone: [], fade: [] });
    const wood = batch(),
      leaf = batch();
    for (const level of [0, 1, 2]) addTree(wood, leaf, item, level);
    // Distant groups use a different set of cards without the
    // overlapping canopy pass. Check that path as well.
    const cards = { ...batch(), fade: undefined };
    addTree(wood, cards, item, 2);
    if (key === "10774") {
      const { roof, rise } = lowellNeighbor;
      const ground = Math.min(0, rise(item.x, -item.z));
      for (const mesh of [wood, leaf, cards]) checkFaces(roof, ground, mesh, key, 8025);
    }
    for (const row of buildings) {
      const f = rows.get(row).frames.find((f) => f.front);
      const { X, Y, u, v } = f;
      // Walk seats each tree at local grade. Turning terrain off can
      // bring the lowest wood closer to the roof on the uphill side.
      const ground = Math.min(
        0,
        f.rise((item.x - X) * u + (-item.z - Y) * v, (item.x - X) * v - (-item.z - Y) * u),
      );
      for (const mesh of [wood, leaf, cards]) checkFaces(f.roof, ground, mesh, key, row);
    }
  }
});

test("Lowell School separates the clapboard walls from the four overhanging roof edges", () => {
  const { model, display, frames, study } = rows.get(7932);
  const { base } = dimensions(model);
  const height = (i) => display.vertices[3 * i + 2] - base;
  assert.notEqual(model.vertices, display.vertices);
  assert.deepEqual(frames.map((f) => Math.round(f.w)).sort(), [44, 44, 66, 66]);
  for (const i of [1, 2, 3, 5]) assert.ok(Math.abs(height(i) - 31.772) < 0.003);
  for (const i of [18, 19, 20, 21]) assert.ok(Math.abs(height(i) - 31.512) < 0.003);
  assert.equal(study.displayShape(model, { base: base + 1 }), model);
  const trace0 = trace(7932);
  const faces = trace0.filter((r) => r.f.w > 55);
  assert.equal(faces.length, 2);
  for (const side of faces) {
    const sashes = side.glass.filter((g) => g[4] === 7.01);
    assert.equal(sashes.length, 16);
    assert.equal(sashes.filter((g) => g[1] > 20).length, 8);
  }
  const east = trace0.find((r) => r.f.front);
  assert.deepEqual(
    east.sign.map((r) => r[5]),
    ["25", "NEW SCHOOL", "OF MUSIC"],
  );
  assert.equal(east.form.filter((r) => r[2] === 0x514c45).length, 8);
  assert.equal(trace0.flatMap((r) => r.apron).filter((r) => r[3] === "bed").length, 5);
  assert.equal(east.box.filter((r) => r[6] === 0x6c2e2b).length, 3);
  assert.equal(trace0.flatMap((r) => r.box).filter((r) => r[6] === 0xd4cdbb).length, 4);
  const brick = east.apron.filter((r) => r[3] === "brick");
  assert.equal(brick.length, 3);
  for (const [x, z] of [
    [38.77, 17.5],
    [51.04, -102],
    [19.03, -71.46],
    [1.5, -80.14],
    [16.58, -88.33],
    [22.5, -77.55],
  ])
    assert.equal(brick.filter(([ring]) => insideRing(ring.flat(), x, z)).length, 1, [x, z].join("/"));
  for (const [x, z] of [
    [18.3, -69.9],
    [25.42, -77.35],
  ])
    assert.ok(!brick.some(([ring]) => insideRing(ring.flat(), x, z)));
});
test("Lowell School reaches both gables by the front steps, rear steps and ramp", () => {
  checkApproaches(
    7932,
    [
      [
        [38.77, 18],
        [38.77, 4.75],
      ],
      [
        [17, -71.46],
        [32.46, -71.46],
      ],
      [
        [51.04, -102],
        [51.04, -77.4],
        [31.154, -77.4],
        [31.154, -71.42],
        [32.76, -71.42],
      ],
    ],
    [
      [30, 9],
      [35, -86],
      [13, -71],
      [55, -91],
      [43, -89],
    ],
    [
      [38.77, 4.75, 5.95],
      [31.154, -77.4, 5.95],
      [32.46, -71.46, 5.95],
    ],
  );
});

test("Marsh Post keeps the two measured eaves, the lower porch, the inward door and the three flues", () => {
  const { model, display, study, frames } = rows.get(6069);
  const { base } = dimensions(model);
  assert.notEqual(model.vertices, display.vertices);
  assert.equal(study.displayShape(model, { base: base + 0.31 }), model);
  for (const [k, h] of [
    [20, 20.554],
    [30, 20.269],
    [16, 10.032],
    [41, 10.757],
    [43, 9.106],
  ])
    assert.ok(Math.abs(display.vertices[k * 3 + 2] - base - h) < 0.003);
  const log = trace(6069);
  assert.equal(log.length, 14);
  const front = log.find((q) => q.f.front);
  const gap = (display.vertices[48] - front.f.X) * front.f.v - (display.vertices[49] - front.f.Y) * front.f.u;
  assert.ok(Math.abs(gap - 1.259) < 0.004);
  // At the riverbank the narrowest return is the 6.75 ft back of
  // the small shed. Its base must reach the same ground as the gable.
  const river = log.filter(({ f }) => f.bearing < 120);
  assert.equal(river.length, 5);
  for (const { f, box } of river) {
    const curb = box.find((b) => b[6] === 0x685447);
    assert.ok(curb && curb[3] >= f.w && curb[1] < f.rise(0, 0) && curb[1] < f.rise(f.w, 0));
  }
  const porch = log.find((q) => q.sign.length);
  assert.equal(typeof porch.f.recess, "function");
  assert.deepEqual(
    porch.sign.map((s) => s[5]),
    ["AMERICAN LEGION", "MARSH POST 442"],
  );
  assert.ok(porch.glass.some((g) => g[2] < -5 && g[5] === 3));
  const parking = log.filter((q) => q.f.bearing > 230 && q.f.bearing < 250 && q.f.w > 15);
  assert.deepEqual(
    parking.map((q) => q.glass.length),
    [6, 2],
  );
  assert.equal(front.box.filter((b) => b[6] === 0x342f2b).length, 3);
  assert.equal(front.column.filter(([x, y, z, d, h]) => y + h > 37).length, 3);
  const far = trace(6069, 300).find((q) => q.f.front);
  assert.ok(front.form.length > far.form.length + 1900);
  assert.equal(frames.filter((f) => f.front).length, 1);
});

test("Marsh Post follows both arms of footpath 554 from the lot to the green doors", () => {
  checkApproaches(
    6069,
    [
      [
        [-2.734, 24],
        [-2.734, 21.8],
        [-3.466, 9.1],
        [-3.466, 8.7],
      ],
      [
        [-23.421, 20],
        [-23.421, 17.01],
        [-26.401, 4.168],
        [-26.401, 3.73],
      ],
    ],
    [
      [-13, 15],
      [1, 13],
      [-3.1, 24],
      [-24, 20],
      [-17, 6],
    ],
    [
      [-3.466, 8.7, 0.893],
      [-26.401, 3.73, 0.862],
    ],
  );
});

test("Parsons has two approaches and a shared landing under the open porch", () => {
  checkApproaches(
    7717,
    [
      [
        [25.492, 48],
        [25.492, 5.32],
      ],
      [
        [-32, 6.59],
        [25.492, 6.59],
        [25.492, 5.32],
      ],
    ],
    [
      [0, 16],
      [19, 19],
      [29, 26],
      [30, 35],
      [-18, 11],
    ],
    [
      [25.492, 5.32, 7.074],
      [25.492, 18.1, 6.748],
      [25.492, 24.681, 5.699],
      [-5.1, 6.59, 6.849],
      [-17, 6.59, 4.623],
    ],
  );
  for (const mobile of [false, true]) {
    const front = trace(7717, 24, mobile).find(({ f }) => f.front);
    assert.deepEqual(
      front.sign.map((s) => s[5]),
      ["PARSONS BUILDING", "MOUNT AUBURN HOSPITAL", "Parsons", "Building"],
    );
    assert.equal(front.column.filter((c) => c[3] === 0.827 && c[4] > 6).length, 2);
    assert.equal(front.glass.filter((g) => g[5] === 3).length, 1);
    assert.ok(front.glass.some((g) => g[5] === 3 && g[2] < 1));
  }
});

test("Parsons retains the separate four chimneys and fits walls inside both side eaves", () => {
  const { model, display, study } = rows.get(7717),
    size = dimensions(model);
  assert.notEqual(display.vertices, model.vertices);
  assert.notEqual(display.index, model.index);
  assert.equal(display.vertices.length, 250 * 3);
  assert.equal(model.vertices.length, 246 * 3);
  assert.equal(model.index.length, 435 * 3);
  assert.equal(study.displayShape(model, { ...size, base: size.base - 0.48 }), model);
  const altered = { ...model, index: model.index.slice(0, -3) };
  assert.equal(study.displayShape(altered, size), altered);
  const log = trace(7717);
  const { f } = log.find((g) => g.f.front);
  const align = (i) => {
    const x = display.vertices[i * 3] - f.X,
      y = display.vertices[i * 3 + 1] - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u, display.vertices[i * 3 + 2] - size.base];
  };
  for (const [i, x, z, h] of [
    [156, -2.32, 2.81, 43.318],
    [48, 53.13, 2.81, 41.839],
    [246, 0, 0, 43.318],
    [248, 49.28, 0, 41.839],
    [53, 16.28, 13.84, 18.967],
  ]) {
    assert.ok(align(i).every((value, j) => Math.abs(value - [x, z, h][j]) < 0.025));
  }
  const glazed = (w, h) => log.find((g) => Math.abs(g.f.w - w) < 0.04 && Math.abs(g.f.h - h) < 0.04);
  assert.equal(glazed(19.68, 24.49).glass.filter((g) => g[4] > 12).length, 3);
  assert.equal(glazed(61.59, 18.92).glass.length, 8);
  assert.equal(glazed(46.66, 19.07).glass.length, 5);
  assert.equal(log.filter(({ f }) => f.base > 43 && f.base < 46 && f.bearing < 10 && f.w < 4.6).length, 4);
  assert.equal(log.filter((q) => q.f.base && q.f.h > 19 && q.f.w > 45).length, 1);
  for (const key of [10122, 10124, 10125, 10130, 10131]) {
    const [buildings, , , , fit] = crowns[key];
    assert.deepEqual(buildings, [7717]);
    assert.deepEqual(Object.keys(fit), ["reach"]);
  }
});

test("Clark keeps the hipped eaves, opens both porches and follows the river with a fourth level", () => {
  const { model, display, study } = rows.get(7683),
    size = dimensions(model);
  assert.equal(display.vertices.length, 203 * 3);
  assert.equal(model.vertices.length, 185 * 3);
  assert.equal(model.index.length, 321 * 3);
  assert.notEqual(display.index, model.index);
  const altered = { ...model, index: model.index.slice(0, -3) };
  assert.equal(study.displayShape(altered, size), altered);
  assert.equal(study.displayShape(model, { ...size, base: size.base + 0.306 }), model);
  const log = trace(7683);
  const { f, glass, column } = log.find(({ f }) => f.front);
  for (const [i, x, z, h] of [
    [185, 0, 0, 43.078],
    [8, -2.324, 3.175, 43.078],
    [187, 75.938, 0, 43.078],
    [198, -49.029, 1.614, 38.08],
    [195, -9.995, 1.614, 36.876],
    [34, -21.973, 8.602, 24.005],
    [132, 34.818, 4.833, 25.268],
  ]) {
    const a = display.vertices[i * 3] - f.X,
      b = display.vertices[i * 3 + 1] - f.Y;
    assert.ok(Math.abs(a * f.u + b * f.v - x) < 0.02, String(i));
    assert.ok(Math.abs(a * f.v - b * f.u - z) < 0.02, String(i));
    assert.ok(Math.abs(display.vertices[i * 3 + 2] - size.base - h) < 0.02, String(i));
  }
  const doors = glass.filter((g) => g[5] === 3);
  assert.equal(doors.length, 6);
  for (const x of [-28.811, 39.758, 96.29]) {
    const pair = doors.filter((g) => Math.abs(g[0] - x) < 2);
    assert.equal(pair.length, 2);
    assert.ok(Math.abs((pair[0][0] + pair[1][0]) / 2 - x) < 0.02);
  }
  assert.equal(column.filter((a) => a[4] > 6).length, 4);
  const river = log.find(({ f }) => f.w > 145);
  for (const y of [14.056, 24.173, 34.857]) assert.equal(river.glass.filter((g) => g[1] === y).length, 16);
  assert.equal(river.glass.filter((g) => g[1] < 9).length, 19);
  assert.equal(river.form.filter((a) => a[0].length === 3 && a[1] === 0.897).length, 2);
});

test("Clark walks all three north approaches and the link between the two hipped entrances", () => {
  // Translate offsets on the 2010 roof plan to the fitted wall.
  const wall = ([x, z, ...y]) => [x + 44.703, z + 3.175, ...y];
  checkApproaches(
    7683,
    [
      [
        [-58.747, 52],
        [-58.747, 38.49],
        [-59.168, 33.116],
        [-65.414, 24.089],
        [-72.488, 14.534],
        [-73.514, 11.14],
        [-73.514, 8.591],
        [-73.514, 7.86],
      ],
      [
        [-5.541, 37],
        [-5.541, 17.911],
        [-5.541, 8.591],
        [-5.01, 4.45],
      ],
      [
        [51.587, 31],
        [51.587, 11.824],
        [51.587, 3.055],
      ],
      [
        [-73.514, 8.591],
        [-23, 8.591],
        [-5.541, 8.591],
        [-5.541, 4.45],
      ],
    ].map((path) => path.map(wall)),
    [
      [-58.747, 54],
      [-69, 25],
      [-45, 15],
      [-5.541, 37],
      [51.587, 32],
      [40, 12],
    ].map(wall),
    [
      [-5.541, 8.591, 13.469],
      [51.587, 3.055, 12.915],
      [-73.514, 8.591, 12.12],
      [-18, 8.591, 13.036],
    ].map(wall),
  );
});

test("the lower door at Clark has a separate cover in the river-side angle", () => {
  for (const grade of [true, false])
    for (const phone of [true, false]) {
      const bay = trace(7683, 27, phone, grade).find(
        ({ f }) => !f.base && f.w < 9 && f.bearing > 203 && f.bearing < 204,
      );
      const deck = bay.box.find(
        ([x, y, z, w, h, d, tint, tilt, turn]) => Math.abs(w - 8.436) < 0.01 && turn === -Math.PI / 2,
      );
      assert.ok(deck);
      assert.equal(bay.apron.length, 5);
      const edge = bay.apron.find((g) => g[3] === "asphalt")[0];
      assert.ok(edge.some(([x, z]) => Math.abs(x - 24.82) < 0.01 && Math.abs(z + 15.98) < 0.01));
      assert.ok(edge.some(([x, z]) => Math.abs(x - 25.877) < 0.01 && Math.abs(z - 29.68) < 0.01));
      assert.ok(Math.abs(deck[1] + deck[4] - 9.274) < 0.01);
      assert.ok(Math.abs(deck[7] + 0.032) < 1e-6);
      for (const z of [0.7, 4.231, 8.071]) {
        const y = (bay.f.rise?.(4.801, z) ?? 0) + 0.36;
        assert.ok(8.687 - y > 6.703);
      }
      assert.ok(bay.glass.some(([x, y, z, w, h, kind]) => x === 4.801 && y + h < 8.7 && kind === 3));
      assert.ok(bay.box.some(([x, y, z, w, h]) => x === 8.193 && y < 0.082 && h > 8));
    }
});

test("the West Garage yard shelter keeps the mapped ring and pitches away from the open side", () => {
  const { model, display, study, b } = rows.get(15609);
  assert.equal(b[6], null);
  assert.equal(study.canopy, true);
  assert.equal(study.height, undefined);
  assert.equal(study.keepSilhouette, true);
  assert.equal(districtStudy(b.with(1, 13.9)), undefined);
  assert.equal(districtStudy(b.with(6, ["2018-04-12", 90, "id+overlap", "E-1", 13.7])), undefined);
  const [x, y] = b.box;
  assert.equal(districtSites([b], x - 760, y, true, () => false).get(15609), study);
  assert.notEqual(display.vertices, model.vertices);
  assert.deepEqual(display.index, model.index);
  assert.equal(display.vertices.length, 45 * 3);
  for (let i = 0; i < model.vertices.length; i += 3) {
    const [a, d, h] = model.vertices.slice(i, i + 3);
    const [x, z, y] = display.vertices.slice(i, i + 3);
    assert.equal(a, x);
    assert.equal(d, z);
    if (h === 0) assert.equal(y, 0);
    else {
      assert.equal(h, 13.7);
      assert.ok(y > 10.99 && y < 13.73);
    }
  }
  const size = dimensions(model);
  assert.equal(study.displayShape(model, { ...size, base: 0.4 }), model);
  const altered = { ...model, index: model.index.slice(3) };
  assert.equal(study.displayShape(altered, size), altered);
  assert.equal(districtStudy(b.with(3, [b[3][0].map((r) => r.with(3, r[3] + 1))])), undefined);
  for (const [dist, phone] of [
    [21, false],
    [32, true],
    [335, true],
  ]) {
    const log = trace(15609, dist, phone),
      { f, box, form, apron } = log.find((d) => d.f.front);
    assert.equal(log.flatMap((s) => s.glass).length, 0);
    assert.equal(apron.length, 1);
    assert.equal(f.roof.length, 7);
    const z = f.roof.flat().map((p) => p[2]);
    assert.ok(Math.max(...z) - Math.min(...z) > 2.59);
    assert.equal(form.filter((a) => a[3] === "plan").length, 9);
    const posts = box.filter(([x, y, d, w, h]) => w === 0.578 && h > 12);
    assert.equal(posts.length, 2);
    assert.ok(posts[0][0] < 0 && posts[1][0] > 18);
    assert.ok(box.some(([x, y, d, w, h]) => Math.abs(y - 7.958) < 0.002 && d < -12 && w > 20 && h < 0.52));
  }
});

test("Mount Auburn keeps its single City identity across the four main wings and both garages", () => {
  const { model, display, study, b } = rows.get(7688);
  const size = dimensions(model);
  assert.equal(b[0], "330-3");
  assert.equal(model.vertices.length, 1121 * 3);
  assert.equal(model.index.length, 1745 * 3);
  assert.equal(display.vertices.length, 1220 * 3);
  assert.equal(display.index.length, 1802 * 3);
  assert.notEqual(model.vertices, display.vertices);
  assert.notEqual(model.index, display.index);
  assert.equal(study.displayShape(model, { ...size, base: size.base + 0.1 }), model);
  const other = { ...model, vertices: model.vertices.with(527 * 3 + 1, model.vertices[527 * 3 + 1] - 0.25) };
  assert.equal(study.displayShape(other, size), other);
  const levels = display.vertices.filter((_, i) => i % 3 === 2).map((h) => h - size.base);
  for (const [y, n] of [
    [14.923, 9],
    [14.956, 9],
    [15.087, 9],
  ])
    assert.equal(levels.filter((h) => Math.abs(h - y) < 0.0007).length, n);
  for (const [d, phone] of [
    [0, false],
    [86, true],
    [211, false],
    [390, true],
  ]) {
    const all = trace(7688, d, phone);
    const entry = all.find((q) => q.f.front);
    const signs = all.flatMap(({ sign }) => sign.map((s) => s[5]));
    for (const label of [
      "MAIN ENTRANCE",
      "MEDICAL OFFICE",
      "NEEDHAM ENTRANCE",
      "WEST GARAGE",
      "MOUNT AUBURN HOSPITAL",
    ])
      assert.ok(signs.includes(label), label);
    assert.equal(entry.f.recess, 24.51);
    assert.equal(entry.clearGlass.filter((a) => a[4] === 7.755).length, d < 266 ? 12 : 0);
    assert.equal(entry.clearGlass.filter((a) => a[4] === 7.366).length, d < 183 ? 3 : 0);
    assert.equal(all.filter((q) => q.f.walkLevel).length, 2);
    const deck = entry.form.filter(([, , c]) => c === 0x9d9c94);
    assert.ok(deck.length >= 60);
    const office = all.find((w) => w.sign.some((a) => a[5] === "MEDICAL OFFICE"));
    assert.equal(office.glass.filter(([x, y]) => y >= 38).length, 12);
    assert.equal(office.column.filter(([, y, z, d, h]) => h > 40 && d === 0.376).length, 2);
    assert.equal(typeof office.f.recess, "function");
    assert.ok(
      office.apron.some(
        ([path, tint]) => tint === 0x747471 && path[0][0] < -80 && path[1][1] <= -23.43 && path[2][1] > 52,
      ),
    );
    const arcade = all.find(({ f }) => Math.abs(f.w - 148.64) < 0.1 && Math.abs(f.base - 7.66) < 0.1);
    assert.ok(
      arcade.box.some(
        ([x, y, z, w, h, d]) =>
          x - w / 2 <= 0 && x + w / 2 >= arcade.f.w && y < 0 && y + h >= 0 && z + d / 2 >= 0 && z - d / 2 <= -23.43,
      ),
    );
    for (const { form, glass, clearGlass } of all) {
      for (const [poly, z] of form)
        assert.ok(Number.isFinite(z) && poly.length >= 3 && poly.flat().every(Number.isFinite));
      for (const [x, y, z, w, h] of [...glass, ...clearGlass])
        assert.ok(Number.isFinite(x + y + z + w + h) && Math.min(w, h) > 0);
    }
  }
});

test("the two Stanton walks, office walk, crosswalk and drive meet the public grade", () => {
  checkApproaches(
    7688,
    [
      [
        [17.54, 97.41],
        [17.55, 72.1],
        [20.91, 37.14],
        [33.08, 26.27],
        [54.159, 14],
        [54.159, 2.54],
      ],
      [
        [97.42, 89.74],
        [102.1, 66.5],
        [101.62, 47.34],
        [91, 28],
        [64.5, 17.1],
        [44.92, 6.32],
        [44.92, 2.42],
      ],
    ],
    [
      [-0.2, 55],
      [125, 8],
      [62, 87.1],
    ],
    [],
    (f) => f.front,
  );
  checkApproaches(
    7688,
    [
      [
        [110.33, 103.781],
        [111.75, 85],
        [109.72, 55],
        [109.1, 30],
        [110.91, 4],
        [111.14, -12],
        [111.08, -39.44],
      ],
      [
        [142, -23],
        [134.62, -26.59],
        [120.56, -27.662],
        [110.433, -31.88],
        [111.36, -38.8],
      ],
      [
        [11.9, 96.4],
        [12.22, 62.55],
        [12.038, 27.67],
        [11.65, 3.09],
      ],
    ],
    [
      [109, 97.32],
      [52, -24],
      [99, -54],
      [128, -18],
    ],
    [],
    (f) => !f.front && f.walkLevel,
  );
});

test("Norfolk Street keeps a separate DPW trailer with six sashes, two condensers and a walkable timber stair", () => {
  for (const mobile of [false, true]) {
    const log = trace(755, 28, mobile);
    const a = log.find((d) => d.f.front),
      b = log.find((d) => d.f.w < 25 && d.f.bearing > 180);
    assert.equal(a.glass.length, 5);
    assert.equal(b.glass.length, 2);
    assert.equal(log.flatMap((d) => d.glass).length, 7);
    assert.deepEqual(
      a.box.filter((v) => v[6] === 0x3a4144).map((v) => v[0]),
      [5.011, 41.935],
    );
    assert.equal(log.flatMap((d) => d.column).filter((v) => v[5] === 0xe5b117).length, 3);
    assert.equal(a.box.filter((v) => v[6] === 0x635c53 && v[4] === 0.117).length, 4);
    assert.equal(log.filter((d) => d.f.walkLevel).length, 1);
  }
  checkApproaches(
    755,
    [
      [
        [5, 3.13],
        [10.952, 3.16],
        [15.18, 3.16],
        [17.94, 3.16],
        [17.94, 2.81],
      ],
    ],
    [
      [8, 2],
      [21.5, 3],
      [18, 6],
    ],
    [[17.94, 3.16, 2.586]],
  );
});
test("Jefferson Street keeps its window on the drive side, round screen posts and the split parcel outline", () => {
  const { b, study } = rows.get(875);
  const [x, y, e, north, height] = study.streetView;
  assert.equal(height, 3.7);
  const stop = civicNav.nearest(x, y, { dx: e - x, dy: north - y, maxDist: 4 });
  assert.equal(civicNav.sample(stop).name, "Marion St");
  assert.ok(createWalls([b]).inside(e, north));
  assert.equal(b[5].length, 2);
  assert.equal(districtStudy(b.with(3, [])), undefined);
  const log = trace(875),
    front = log.find((d) => d.f.front),
    drive = log.find((d) => d.f.bearing < 15);
  assert.equal(log.flatMap((d) => d.glass).length, 1);
  assert.equal(drive.glass.length, 1);
  assert.equal(drive.column.length, 4);
  assert.equal(front.column.length, 8);
  assert.ok(front.box.length > trace(875, 230).find((d) => d.f.front).box.length + 55);
  assert.equal(log.flatMap((d) => d.sign).length, 0);
});
test("Edmunds Street shows the two paint losses on the door end and one turning walk inside the fence", () => {
  const log = trace(3232),
    front = log.find((d) => d.f.front);
  assert.equal(log.flatMap((d) => d.form).length, 50);
  assert.equal(front.form.length, 50);
  assert.equal(front.column.length, 10);
  assert.equal(trace(3232, 275).flatMap((d) => d.form).length, 0);
  assert.equal(log.flatMap((d) => d.apron).length, 1);
  assert.deepEqual(front.apron[0][0].slice(3, 5), [
    [13.089, 15.399],
    [10.303, 17.074],
  ]);
  assert.equal(log.flatMap((d) => d.glass).length, 0);
  assert.equal(front.box.filter((v) => v[6] === 0xb55737).length, 1);
});

test("civic court views open on mapped parking or a public path with a clear return to the street", () => {
  for (const [n, { court, study }] of rows) {
    if (!court) continue;
    const { nav, surface, walls } = court,
      [x, y, east, north] = study.courtView;
    for (const a of [-3, 0, 3])
      for (const b of [-3, 0, 3])
        assert.ok(
          surface.some((r) => insidePolygon(r, 10 * (x + a), 10 * (y + b))),
          String(n),
        );
    const road = nav.sample(nav.nearest(x, y, { dx: east - x, dy: north - y }));
    assert.ok(!walls.inside(x, y));
    if (n === 5470 || n === 5866) assert.equal(road.name, "Education St");
    if (n === 5186) assert.equal(road.name, "Coolidge Ave");
    if (n === 4703) assert.equal(road.name, "River St");
    let foot = [x, y];
    for (let i = 0; foot && i < (n === 5470 ? 821 : 300); i++) {
      const step = rejoin(walls, foot, road, 1);
      assert.ok(!step.blocked, String(n));
      foot = step.foot;
    }
    assert.equal(foot, null, String(n));
  }
  const {
    court,
    study: {
      courtView: [x, y, e, n],
    },
  } = rows.get(755);
  assert.equal(court.nav.sample(court.nav.nearest(x, y, { dx: e - x, dy: n - y })).name, "Norfolk St");
  const yard = trace(755).find((a) => a.f.front);
  assert.equal(yard.apron.filter((a) => a[3] === "asphalt").length, 2);
  assert.equal(yard.apron.filter((a) => a[3] === "stripe").length, 7);
});

test("the fitted service buildings are closed and reject a different source solid", () => {
  for (const [n, count, triangles, top, corner] of [
    [755, 10, 16, 13.089, 2],
    [875, 8, 12, 7.21, 0],
    [2448, 16, 28, 15.483, 5],
    [2568, 24, 44, 18.91, 7],
    [2844, 16, 28, 14.38, 5],
    [3175, 24, 44, 16.636, 8],
    [5186, 29, 54, 15.278, 1],
    [5470, 56, 108, 30.083, 9],
    [5866, 54, 104, 13.953, 2],
  ]) {
    const { model, study, display } = rows.get(n);
    const size = dimensions(model),
      edges = new Set();
    const { vertices: v, index: f } = display;
    assert.notEqual(display, model);
    assert.equal(v.length, 3 * count, String(n));
    assert.equal(f.length, 3 * triangles, String(n));
    assert.ok(Math.abs(dimensions(display).h - top) < 0.01, String(n));
    for (let j = 0; j < f.length; j += 3)
      for (let k = 0; k < 3; k++) {
        const a = f[j + k],
          b = f[j + ((k + 1) % 3)];
        assert.ok(a !== b && Number.isFinite(v[3 * a + 2]), String(n));
        edges.add(a + "/" + b);
      }
    assert.equal(edges.size, f.length, String(n));
    for (const pair of edges) assert.ok(edges.has(pair.split("/").reverse().join("/")), n + " open edge " + pair);
    const changed = { ...model, vertices: model.vertices.slice() };
    changed.vertices[corner * 3 + 2] += 0.31;
    assert.equal(study.displayShape(changed, size), changed);
    if (n === 875 || n === 3175 || n === 5866) continue;
    for (let k = 0; k < model.vertices.length; k++) {
      if (k % 3 !== 2 || model.vertices[k] < size.base + 1) assert.equal(v[k], model.vertices[k]);
    }
  }
});
test("Concord and Walden distinguish the two caps, the square lid, the split gate and the measured climbing plants", () => {
  const c = trace(2448),
    w = trace(2568);
  assert.equal(c.flatMap((v) => v.glass).length + w.flatMap((v) => v.glass).length, 0);
  assert.equal(c.flatMap((v) => v.column).length, 10);
  assert.equal(w.flatMap((v) => v.column).length, 0);
  const { f, column } = c.find((d) => d.f.front);
  const { path } = gates.find((gate) => gate.id === 6795);
  const split = gateOpenings(new Map([[2448, rows.get(2448).study]]), gates);
  assert.equal(split(6795, "FENCE", path.with(0, path[0] + 1)), undefined);
  assert.equal(split(21122, "HEDGE", path), undefined);
  const [west, east] = split(6795, "FENCE", path);
  for (const [[x, , z], [a, b]] of [
    [column[0], east],
    [column[4], west.slice(-2)],
  ]) {
    assert.ok(Math.hypot(f.X + f.u * x + f.v * z - a / 10, f.Y + f.v * x - f.u * z - b / 10) < 0.02);
  }
  assert.equal(c.filter((v) => v.form.length).length, 2);
  assert.equal(w.filter((v) => v.form.length).length, 1);
  const low = [];
  climbers(
    w.find((d) => d.f.front).f,
    {
      object(path) {
        if (path.every(([, y]) => y < 0.6)) low.push(path);
      },
      form() {
        assert.fail("The terrain pass would put a footing under the leaves");
      },
      box() {},
    },
    [[9.85, 2.096, 11.119]],
  );
  assert.ok(low.length > 5);
  const finish = (faces, color) => faces.flatMap((v) => v.box).filter((v) => v[6] === color);
  assert.equal(finish(c, 0xd7d4c5).length, 8);
  assert.equal(finish(c, 0xdddcd1).length, 0);
  assert.equal(finish(w, 0xdddcd1).length, 1);
  assert.equal(finish(w, 0x629381).length, 4);
  for (const n of [2448, 2568]) {
    assert.equal(trace(n, 390).flatMap((d) => d.form).length, 0);
    assert.ok(trace(n, 96, true).flatMap((d) => d.form).length < trace(n, 30, true).flatMap((d) => d.form).length);
  }
});

test("the carhouse waiting area is open to the street with a screened side, corner seat and separate rear shed", () => {
  const { model, display } = rows.get(3175),
    front = trace(3175).find((t) => t.f.front);
  const { f, box, glass, form } = front;
  const { study, b } = rows.get(3175);
  const [x, y, e, north, height] = study.streetView;
  const nav = civicNav.nearest(x, y, { dx: e - x, dy: north - y, maxDist: 4 });
  assert.equal(civicNav.sample(nav).name, "Massachusetts Ave");
  assert.ok(createWalls([b]).inside(e, north));
  assert.ok(height > 4 && height < 7);
  assert.equal(glass.length, 4);
  assert.equal(box.filter(([, y, , , , , c]) => y === 1.435 && c === 0xb3a37f).length, 18);
  assert.equal(box.filter(([, y, , , h]) => Math.abs(y - 1.696) < 0.01 && h === 0.433).length, 2);
  assert.ok(box.some(([x, , , , , d]) => x === 18.852 && d === 0.846));
  assert.equal(form.filter(([path]) => path.length === 18).length, 2);
  // No low vertical face crosses the front opening. The recovered edge
  // stays over ten feet above the office base, even at the yard end.
  const { vertices: v } = display,
    base = dimensions(model).base;
  const end = (a, k) => (a[k] + 4644.877) * -0.7737 - (a[k + 1] - 6766.0537) * 0.6336;
  const inShed = (a, k) => insideRing(carhouseShed[3][0][0], a[k] * 10, a[k + 1] * 10);
  let touched = false;
  for (let i = 0; i < model.vertices.length; i += 3) if (inShed(model.vertices, i)) touched = true;
  assert.ok(touched);
  for (let i = 0; i < v.length; i += 3) {
    assert.ok(!inShed(v, i) && end(v, i) > -57.3);
    if (end(v, i) > -1) assert.ok(v[i + 2] - base >= 10);
  }
  assert.equal(
    box.filter(([x, y, z, , h]) => x > f.w + 9.4 && z < -4.6 && z > -17.96 && y < 8 && y + h > 2.8).length,
    0,
  );
  assert.ok(box.length > trace(3175, 195).find((t) => t.f.front).box.length + 180);
});

// Probe a small triangle at the stated station, with the same transform
// and local heights that the survey wall uses for its split faces.
function wallDepthAt({ f }, s, h) {
  const point = (x, y) => [f.X + f.u * x, f.Y + f.v * x, y];
  const clipped = f.recess([[point(s, h), point(s + 0.013, h), point(s, h + 0.015)], null, { nx: f.v, ny: -f.u }]);
  assert.equal(clipped.length, 1);
  const [x, y] = clipped[0][0][0];
  return Math.abs(+((x - f.X) * -f.v + (y - f.Y) * f.u).toFixed(3));
}
test("the four Oak Avenue overhead doors sit beyond the lower service door and behind the slatted fence", () => {
  const log = trace(5186),
    front = log.find((a) => a.f.front),
    { f, box, column } = front;
  assert.equal(log.flatMap((a) => a.glass).length, 0);
  assert.equal(wallDepthAt(front, 5, 6), 3.314);
  assert.equal(wallDepthAt(front, 5, 9), 0);
  for (const [x, d] of [
    [27.5, 5.272],
    [37.8, 4.849],
    [50, 0.716],
    [60, 0.716],
  ]) {
    assert.equal(wallDepthAt(front, x, 8), d);
    assert.equal(wallDepthAt(front, x, 13), 0);
  }
  for (const x of [21.55, 33.2, 44.59, 55.84, 67.4]) assert.equal(wallDepthAt(front, x, 9), 0);
  const bottoms = box.filter((a) => a[6] === 0x2d302a).map(([x, y]) => y - f.rise(x));
  assert.equal(bottoms.length, 4);
  assert.ok(bottoms.slice(0, 2).every((y) => y > 5) && bottoms.slice(2).every((y) => y < 0.5));
  const { path } = gates.find((g) => g.id === 13714),
    clip = gateOpenings(new Map([[5186, rows.get(5186).study]]), gates);
  assert.deepEqual(clip(13714, "FENCE", path), [path.slice(6)]);
  assert.equal(clip(13714, "FENCE", path.with(1, path[1] + 1)), undefined);
  assert.equal(clip(13714, "WALL", path), undefined);
  for (let j = 0; j < 8; j += 2) {
    assert.ok(
      column.some(
        ([x, , z]) =>
          Math.hypot(f.X + f.u * x + f.v * z - path[j] / 10, f.Y + f.v * x - f.u * z - path[j + 1] / 10) < 0.019,
      ),
    );
  }
  assert.ok(trace(5186, 180).find((a) => a.f.front).box.length < box.length / 3);
});
test("Signal Tower A keeps all five triplets aligned across the stepped west parapet and separate five-sided bays", () => {
  const log = trace(5470),
    track = log.filter((a) => a.f.recess).sort((a, b) => a.f.X - b.f.X),
    bay = log.filter(({ f }) => !f.base && f.w < 8);
  assert.equal(track.length, 3);
  assert.equal(bay.length, 10);
  assert.ok(bay.every((a) => a.glass.length));
  const mid = track[1];
  assert.ok(mid.f.front);
  assert.deepEqual(
    mid.sign.map((a) => a[5]),
    ["BOSTON AND MAINE RAILROAD", "SIGNAL TOWER A"],
  );
  assert.equal(mid.glass.length, 16);
  assert.equal(mid.gravel.length, 4);
  const along = (f) => (f.X - track[0].f.X) * f.u + (f.Y - track[0].f.Y) * f.v;
  for (const c of [5.27, 19.06, 34.28, 45.36, 59.46]) {
    const wall = track.find((a) => along(a.f) <= c && c <= along(a.f) + a.f.w);
    assert.equal(wallDepthAt(wall, c - along(wall.f), 17.4), 0.518);
    assert.equal(wallDepthAt(wall, c - along(wall.f), 14.7), 0);
  }
  for (const c of [14.6, 27.5, 40.5, 53.44]) assert.equal(wallDepthAt(mid, c - along(mid.f), 18.231), 0);
  assert.equal(mid.box.filter((a) => a[6] === 0x80786b && a[3] > 24 && Math.abs(a[8]) > 1.55).length, 2);
  assert.equal(log.filter((a) => a.form.some((t) => t[2] === 0x608b79) && !a.f.front).length, 3);
});

test("the Tower A yard fence stops at both North Bank path rails only for this drawing", () => {
  const { path } = gates.find((g) => g.id === 19525);
  const cut = gateOpenings(new Map([[5470, rows.get(5470).study]]), gates);
  assert.equal(cut(19525, "FENCE", path.with(40, path[40] + 1)), undefined);
  assert.equal(cut(19525, "RETAINING", path), undefined);
  const [start, end] = cut(19525, "FENCE", path);
  assert.deepEqual(start.slice(0, -2), path.slice(0, 42));
  assert.deepEqual(end.slice(2), path.slice(42));
  const records = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz"))).fences;
  for (const [id, [x, y]] of [
    [19707, start.slice(-2)],
    [19708, end],
  ]) {
    const rail = records.find(([n]) => n === id)[3];
    assert.equal(cut(id, "FENCE", rail), undefined);
    let distance = Infinity;
    for (let k = 2; k < rail.length; k += 2) {
      const a = rail[k - 2],
        b = rail[k - 1],
        u = rail[k] - a,
        v = rail[k + 1] - b;
      const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
      distance = Math.min(distance, Math.hypot(x - a - u * t, y - b - v * t));
    }
    assert.ok(distance < 0.01);
  }
});

test("the Prison Point channel preserves every turn of the footprint, the ground and the door recess", () => {
  const { b, model, display, frames, study } = rows.get(5866);
  assert.deepEqual(model, fallback(b));
  assert.equal(dimensions(model).h, 14.7);
  assert.equal(b[6], null);
  const floor = [];
  const f = frames.find((frame) => frame.front);
  const w = display.vertices;
  for (let i = 0; i < w.length; i += 6) {
    const [x, y, ground, e, n, top] = w.slice(i, i + 6);
    assert.deepEqual([x, y, ground], [e, n, 0]);
    const z = (x - f.X) * f.v - (y - f.Y) * f.u;
    const level = 11.7115 + 0.3028 * Math.max(-3.75 - z, 0) + 0.2461 * Math.max(z + 2, 0);
    assert.ok(Math.abs(top - level) < 0.001);
    if (Math.min(Math.abs(z + 2), Math.abs(z + 3.75)) > 0.0001) floor.push(Math.round(10 * x), Math.round(10 * y));
  }
  assert.deepEqual(floor, b[3][0][0]);
  const changed = { ...model, vertices: model.vertices.with(3 * 5 * 4, 0.2) };
  assert.equal(study.displayShape(changed, dimensions(model)), changed);
  assert.equal(districtStudy(b.with(3, [[floor.with(11, floor[11] + 1)]])), undefined);
  const front = trace(5866).find((d) => d.f.front);
  assert.deepEqual(front.glass, []);
  assert.ok(front.box.some(([x, y, d, w]) => w === 3.17 && Math.abs(x - 12.41) < 0.01 && d < -8.3 && y > 1.7));
  assert.equal(front.box.filter((v) => v[6] === 0x5e3832).length, 1);
  for (const [path] of front.form)
    for (const [x, , z] of path)
      assert.ok(
        !plantNeighbor[3].some((poly) =>
          insidePolygon(poly, 10 * (f.X + x * f.u + z * f.v), 10 * (f.Y + x * f.v - z * f.u)),
        ),
      );
});

test("only the matching Prison Point screens use the sloping crowns and their own wall finish", () => {
  const { b, study, display, model, frames } = rows.get(5866);
  const sites = new Map([[5866, study]]);
  const { walls, fences } = JSON.parse(gunzipSync(read("walk/ancillaries.json.gz")));
  const replaced = [...walls, ...fences].filter(([i, kind, , path]) => stationWork(sites, i, kind, path));
  assert.deepEqual(
    replaced.map((v) => v[0]),
    [1879, 6958, 7139],
  );
  for (const [i, kind, , path] of replaced) {
    assert.ok(!stationWork(new Map(), i, kind, path));
    assert.ok(!stationWork(new Map([[5866, studies[5470]]]), i, kind, path));
    assert.ok(!stationWork(sites, i, kind === "WALL" ? "RETWALL" : "WALL", path));
    assert.ok(!stationWork(sites, i, kind, path.with(1, path[1] + 1)));
    assert.ok(!stationWork(sites, i, kind, path.slice(0, -2)));
  }
  const f = { ...frames.find((d) => d.front), dist: 30, screenWalls: [] };
  const form = [];
  draw(f, { form: (path) => form.push(...path), box() {} }, study);
  assert.ok(form.every(([x, y]) => x > -3.2 && x < 23.2 && y < 15));
  assert.equal(f.walkLevel, undefined);
  const group = new Group(),
    roof = [];
  const { faces } = wallPlanes(display, dimensions(model), null, null, null, (t) => roof.push(t));
  const layer = districtLayer({
    sites,
    group,
    field: {},
    mobile: true,
    x: f.X,
    y: f.Y,
    near: [b],
    streets: { perimeters: { walls } },
  });
  assert.ok(layer.draw(b, faces, roof));
  layer.finish();
  const mesh = group.getObjectByName("District screens");
  assert.ok(mesh.geometry.index, "no second terrain skirt");
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  const paving = group.getObjectByName("District court paving");
  assert.ok(paving.geometry.index && paving.receiveShadow && !paving.castShadow);
  assert.equal(paving.material, mesh.material);
  const pavement = paving.geometry.attributes;
  assert.equal(pavement.uv.count, pavement.position.count);
  assert.equal(paving.userData.rows.length, pavement.position.count / 3);
  assert.ok(paving.userData.rows.every((n) => n === 5866));
  for (let j = 0; j < pavement.position.count; j++) {
    assert.equal(Math.abs(pavement.normal.getY(j)), 1);
    assert.equal(pavement.uv.getX(j), finishes.indexOf("exposed aggregate"));
  }
  const { position, uv } = mesh.geometry.attributes;
  assert.equal(uv.count, position.count);
  assert.equal(mesh.userData.rows.length, position.count / 3);
  assert.ok(mesh.userData.rows.every((n) => n === 5866));
  let high = -Infinity,
    low = Infinity,
    end = -Infinity;
  for (let j = 0; j < position.count; j++) {
    assert.equal(uv.getX(j), finishes.indexOf("exposed aggregate"));
    const x = (position.getX(j) - f.X) * f.u + (-position.getZ(j) - f.Y) * f.v;
    const h = position.getY(j);
    if (x < -5 && h > 18) {
      high = Math.max(high, h);
      low = Math.min(low, h);
    }
    if (x > 25) end = Math.max(end, h);
  }
  assert.ok(high > 23.4 && high < 23.55 && low > 21 && low < 21.3);
  assert.ok(end > 14.44 && end < 14.7);
  layer.dispose();
});

test("the four steps reach the measured court clear of the planter and opposite building", () => {
  const { f, form } = trace(5866).find((d) => d.f.front);
  const ground = f.rise(50.547, -64.345) + 0.39;
  assert.ok(Math.abs(ground + 0.33) < 0.13);
  const edges = form.filter(([, , tint]) => tint === 0x837668).map(([p]) => p);
  assert.equal(edges.length, 4);
  let prior = f.walkLevel(12.4, -9.5);
  assert.equal(prior, 1.706);
  for (const [[x, , z], , [, y]] of edges) {
    assert.ok(Math.abs(y - prior) < 1e-6);
    assert.equal(f.walkLevel(x - 0.1, z - 0.5), prior);
    const next = f.walkLevel(x + 0.1, z - 0.5) ?? ground;
    assert.ok(prior - next > 0.44 && prior - next < 0.55);
    prior = next;
  }
  assert.equal(prior, ground);
  assert.equal(f.walkLevel(14, -74), null);
  assert.equal(f.walkLevel(-2, -34), null);
  const plants = courts.get(5866);
  assert.equal(plants.shrubs.length, 14);
  assert.deepEqual(plants.trees, []);
  for (const [x, y] of plants.shrubs) {
    assert.equal(f.walkLevel((x - f.X) * f.u + (y - f.Y) * f.v, (x - f.X) * f.v - (y - f.Y) * f.u), 3.21);
  }
});

test("the 78 Prison Point panels and their light joints partition one flat court", () => {
  const paved = (dist) =>
    trace(5866, dist)
      .find((d) => d.f.front)
      .form.filter(([vertices, , , plane]) => plane === "plan" && vertices.every(([, y]) => y === 1.706))
      .map(([vertices]) => vertices);
  const close = paved(30),
    far = paved(400);
  assert.equal(far.length, 1);
  assert.equal(close.filter((v) => v.length === 4).length, 78);
  const area = (vertices) =>
    Math.abs(
      vertices.reduce((sum, [x, , z], i) => {
        const [a, , b] = vertices[(i + 1) % vertices.length];
        return sum + x * b - z * a;
      }, 0),
    ) / 2;
  const ring = [far[0].flatMap(([a, , b]) => [a, b])];
  assert.ok(close.every((v) => area(v) > 1e-6 && v.every(([x, , z]) => insideRingOrCorner(x, z))));
  function insideRingOrCorner(x, z) {
    const outline = far[0];
    return outline.some(([a, , b]) => a === x && b === z) || insidePolygon(ring, x, z);
  }
  assert.ok(Math.abs(close.reduce((sum, p) => sum + area(p), 0) - area(far[0])) < 1e-7);
});

test("Steel Place looks into the recessed bay and only the track side has windows, steps and posts", () => {
  const { study, model, display, b } = rows.get(2844);
  const front = trace(2844).find((d) => d.f.front);
  const { f, box, column, glass } = front;
  const [x, y, e, n] = study.streetView;
  const road = civicNav.sample(civicNav.nearest(x, y, { dx: e - x, dy: n - y, maxDist: 4 }));
  assert.equal(road.name, "Steel Pl");
  assert.ok(Math.hypot(x - road.x, y - road.y) < 0.1);
  const walls = createWalls([b]);
  assert.ok(!walls.inside(x, y));
  assert.ok(walls.inside(f.X + 60 * f.u - 6 * f.v, f.Y + 60 * f.v + 6 * f.u));
  const { vertices: v } = display,
    base = dimensions(model).base;
  for (const i of [0, 2, 5, 7]) assert.ok(Math.abs(v[i * 3 + 2] - base - (i < 5 ? 14.38 : 14.246)) < 0.001);
  for (const i of [9, 10, 13, 14]) assert.ok(Math.abs(v[i * 3 + 2] - base - 13.02) < 0.001);
  assert.equal(glass.length, 5);
  assert.ok(glass.every(([x, , z]) => x > 64 && z < -12));
  const posts = column.filter(([, , , d]) => d === 0.689);
  assert.equal(posts.length, 19);
  assert.ok(posts.every(([x, y, z, , h]) => Math.abs(y + h - 5.304) < 0.001 && y < f.rise(x, z) && z < -17));
  assert.equal(box.filter(([, , , , h, d]) => h === 0.267 && d === 3.74).length, 3);
  assert.equal(box.filter(([, , , , h, d]) => h === 0.15 && d === 3.74).length, 9);
  const changes = gates.filter((g) => g.row === 2844);
  assert.deepEqual(
    changes.map((g) => g.segment),
    [59, 60, 61, 62],
  );
  const { id, path } = changes[0],
    cut = gateOpenings(new Map([[2844, study]]), gates);
  const parts = cut(id, "FENCE", path);
  assert.equal(parts.length, 2);
  assert.equal(cut(id, "WALL", path), undefined);
  assert.equal(cut(id, "FENCE", path.with(-1, path.at(-1) + 1)), undefined);
  for (const [X, Y] of [parts[0].slice(-2), parts[1].slice(0, 2)])
    assert.ok(
      column.some(
        ([a, , z]) => Math.hypot(f.X + a * f.u + z * f.v - X / 10, f.Y + a * f.v - z * f.u - Y / 10) < 0.01,
      ),
    );
  assert.ok(box.length > trace(2844, 144, true).find((t) => t.f.front).box.length + 600);
});

test("two Central Square lindens clear the metal eave and switch back to their surveyed drawings", () => {
  const packed = (key) => JSON.parse(gunzipSync(read("walk/" + key + ".json.gz")));
  const inventory = packed("tree-inventory");
  const source = treeShapes(inventory, packed("tree-shapes"));
  const fitted = squareLindens(inventory, source);
  assert.equal(squareLindens({ ...inventory, sha256: "changed" }, source), source);
  for (const i of [7077, 7080, 10688, 10689]) assert.deepEqual(fitted(i), source(i));
  const { X, Y, u, v, rise, roof } = rows.get(18011).frames.find((f) => f.front);
  // Expand beyond the wall line to include the projecting eave and cap.
  const outer = roof.map((t) =>
    t.map(([x, y, h]) => [2104 + (x - 2104) * 1.067, -4532 + (y + 4532) * 1.067, h + 0.13]),
  );
  const batch = () => ({ pos: [], uv: [], col: [], ix: [], off: [], tone: [], fade: [] });
  for (const [i, id] of [
    [7078, "10688"],
    [7079, "10689"],
  ]) {
    const record = inventory.records[i].slice();
    const [e, n, , , key, seed] = record;
    assert.equal(key, id);
    const original = structuredClone(source(i)),
      fit = fitted(i);
    assert.equal(fit.variant, "central-square");
    assert.equal(fit.seed, seed);
    assert.deepEqual(fit.row.slice(0, 2), original.row.slice(0, 2));
    if (i === 7078) {
      assert.deepEqual(fit.row, original.row);
      assert.deepEqual(fit.near, original.near.with(1, 14).with(2, 16));
    } else {
      assert.deepEqual(fit.row, original.row.with(2, 13));
      assert.equal(fit.near, original.near);
    }
    for (const change of [
      { seed: seed + 1 },
      { row: original.row.with(1, 50) },
      { near: [0] },
      { scientific: "" },
    ]) {
      const edited = { ...original, ...change };
      const skip = squareLindens(inventory, (k) => (k === i ? edited : source(k)));
      assert.equal(skip(i), edited);
    }
    const next = { ...inventory, records: inventory.records.with(i, record.with(0, e + 1)) };
    assert.deepEqual(squareLindens(next, source)(i), original);
    const x = e / 10,
      y = n / 10;
    const ground = Math.min(0, rise((x - X) * u + (y - Y) * v, (x - X) * v - (y - Y) * u));
    for (const level of [0, 1, 2, 3]) {
      // The raw version and the adjusted version share seed, diameter
      // and height. A stale cached skeleton would move branches into
      // the vents even though the shape record itself changed correctly.
      const positions = new Map();
      for (const shape of [source, fitted, source, fitted, source]) {
        const tree = toItem(x, -y, shape(i));
        const wood = batch(),
          leaf = batch();
        if (level === 3) leaf.fade = undefined;
        addTree(wood, leaf, tree, Math.min(level, 2));
        checkFaces(outer, ground, wood, id, 18011);
        if (shape === fitted) checkFaces(outer, ground, leaf, id, 18011);
        else assert.throws(() => checkFaces(outer, ground, leaf, id, 18011), /crosses 18011/);
        const old = positions.get(shape);
        if (old) {
          assert.deepEqual(wood.pos, old[0]);
          assert.deepEqual(leaf.pos, old[1]);
        } else positions.set(shape, [wood.pos, leaf.pos]);
      }
    }
    assert.deepEqual(source(i), original);
    assert.deepEqual(inventory.records[i], record);
  }
});

test("Harvard and Central Square public restrooms follow distinct road points with no parcel", () => {
  const addresses = read("data/addresses.csv").toString().split("\n");
  for (const [row, id, address, point, height, shoulder, rim, plaque] of [
    [1037, "284-1", "1499 Massachusetts Ave", [-1864, -1119], 8.825, 6.134, "THEPORTLANDLOO", "RESTROOM"],
    [
      18011,
      "592-13",
      "668 Massachusetts Ave",
      [2104, -4532],
      8.76,
      6.062,
      "PUBLICRESTROOM",
      "ALL USER RESTROOM",
    ],
  ]) {
    const { b, study, model, display } = rows.get(row);
    assert.ok(addresses.some((a) => a.includes(`,${address},ROAD,${id},BUILDING,`)));
    assert.equal(study.address, address);
    assert.deepEqual(b[5], []);
    assert.equal(b[0], id);
    assert.equal(b[1], row === 1037 ? 8.6 : null);
    assert.ok(!b[6]);
    assert.ok(createWalls([b]).inside(...point));
    assert.match(study.shapeNote, /no linked parcel/);
    const ring = b[3][0][0],
      n = ring.length / 2;
    assert.equal(districtStudy(b.with(3, [[ring.with(3, ring[3] + 1)]])), undefined);
    assert.equal(districtSites([b], ...point, true, () => false).get(row), study);

    // The wall stops below the vents. All original roof triangles still
    // lie on the footprint, and the underlying solid is left alone.
    assert.notEqual(display.vertices, model.vertices);
    assert.equal(display.index, model.index);
    assert.equal(model.vertices.length, 15 * n);
    assert.deepEqual(display.vertices.slice(12 * n), model.vertices.slice(12 * n));
    for (let i = 0; i < n; i++) {
      for (const j of [8, 11]) {
        assert.equal(model.vertices[12 * i + j], height);
        assert.equal(display.vertices[12 * i + j], shoulder);
      }
    }
    const moved = { ...model, vertices: Array.from(model.vertices) };
    moved.vertices[0] += 0.025;
    assert.equal(study.displayShape(moved, dimensions(model)), moved);

    const { f, sign, box, apron, form } = trace(row).find((t) => t.f.front);
    assert.equal(f.roof.length, n - 2);
    assert.ok(f.roof.flat().every(([, , h]) => h === height));
    const letters = sign.map((s) => s[5]);
    assert.equal(letters.filter((s) => s.length === 1).join(""), rim);
    assert.equal(letters.filter((s) => s === plaque).length, row === 1037 ? 2 : 1);
    assert.ok(letters.includes("HAND WASH") && letters.join("").endsWith("ThePortlandLoo"));
    assert.equal(box.filter(([, , , , h]) => h === 0.264).length, 3);
    const grate = box.find(([, , , , h, d]) => h === 0.059 && d === 1.349);
    assert.ok(Math.abs(grate[1] - f.rise(grate[0], grate[2]) - 0.332) < 0.002);
    assert.equal(box.filter(([, , , , h, d]) => h === 0.033 && d === 1.264).length, 9);
    assert.equal(apron.length, 1);
    assert.deepEqual(apron[0].slice(2), [true, "inlay"]);
    const panels = box.filter(([, , , , h]) => h === 0.079);
    assert.deepEqual(
      panels.map(([, , , w, , d]) => w > d),
      [false, false, true],
    );
    for (const [x, y, z, w, , d] of panels) {
      assert.ok(Math.abs(y - height + 0.021) < 0.001);
      for (const a of [x - w / 2, x + w / 2])
        for (const t of [z - d / 2, z + d / 2])
          assert.ok(insidePolygon(b[3][0], 10 * (f.X + a * f.u + t * f.v), 10 * (f.Y + a * f.v - t * f.u)));
    }

    // Inspect the actual folded panel and its triangulated owner rows.
    const plaquePanels = form.filter(([path, , color]) => path[0][1] === 2.126 && color === 0x20252a);
    assert.equal(plaquePanels.length, 3);
    for (let i = 1; i < plaquePanels.length; i++) {
      const prev = plaquePanels[i - 1][0],
        next = plaquePanels[i][0];
      for (const [l, r] of [
        [prev[1], next[0]],
        [prev[2], next[3]],
      ])
        assert.ok(l.every((v, j) => Math.abs(v - r[j]) < 1e-7));
    }
    const group = new Group(),
      details = ornaments(group),
      write = details.writer(f);
    for (const args of form) write(...args);
    details.finish();
    const mesh = group.children[0];
    assert.equal(
      mesh.userData.rows.length,
      form.reduce((a, [path]) => a + path.length - 2, 0),
    );
    assert.ok(mesh.userData.rows.every((owner) => owner === row));
    const { normal } = mesh.geometry.attributes;
    for (let i = 0; i < normal.count; i++)
      assert.ok(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > 0.99);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("the rail yard and square details stay off the adjacent structures", () => {
  for (const [n, neighbors] of [
    [2844, [2831, 2849]],
    [18011, [14433]],
    [1037, [7706]],
  ]) {
    const { f, box, column, form, apron } = trace(n).find((t) => t.f.front);
    for (const row of neighbors) {
      const b = serviceNeighbors.get(row);
      assert.ok(b && !studies[row]);
      function clear(x, z) {
        const a = f.X + x * f.u + z * f.v,
          d = f.Y + x * f.v - z * f.u;
        assert.ok(!b[3].some((poly) => insidePolygon(poly, 10 * a, 10 * d)), `${n} meets ${row} at ${a}, ${d}`);
      }
      for (const [x, , z, w, h, d, , tilt = 0, turn = 0] of box) {
        const half = (w * Math.abs(Math.cos(tilt)) + h * Math.abs(Math.sin(tilt))) / 2;
        for (const l of [-half, half])
          for (const s of [-d / 2, d / 2])
            clear(x + l * Math.cos(turn) + s * Math.sin(turn), z - l * Math.sin(turn) + s * Math.cos(turn));
      }
      for (const [x, , z, d] of column)
        for (const dx of [-d / 2, d / 2]) for (const dz of [-d / 2, d / 2]) clear(x + dx, z + dz);
      for (const [poly] of apron) for (const point of poly) clear(...point);
      for (const [path, depth] of form) for (const [x, , z = 0] of path) clear(x, depth + z);
    }
  }
});

test("the River Street hood retains every roof corner and the closed walking boundary", () => {
  const { b, study, model, display, court } = rows.get(4703);
  assert.deepEqual(b[5], [[849, 67.3897]]);
  assert.equal(b[6], null);
  assert.equal(display.index, model.index);
  assert.notEqual(display.vertices, model.vertices);
  assert.deepEqual(model.vertices, fallback(b).vertices);
  const f = trace(4703)[0].f;
  const profile = new Map();
  for (let i = 0; i < model.vertices.length; i += 3) {
    const [x, y, old] = model.vertices.slice(i, i + 3);
    const [u, v, h] = display.vertices.slice(i, i + 3);
    assert.equal(x, u);
    assert.equal(y, v);
    if (!old) {
      assert.equal(h, 0);
      continue;
    }
    const out = (x - f.X) * f.v - (y - f.Y) * f.u;
    assert.ok(Math.abs(h - (9.52 - 0.315 * out)) < 0.001);
    profile.set([x, y].join(), h);
  }
  assert.equal(profile.size, 6);
  assert.equal(f.roof.length, 4);
  assert.equal(+Math.max(...profile.values()).toFixed(1), b[1]);
  for (const [distance, phone] of [
    [11, true],
    [38, false],
    [512, true],
  ]) {
    const { box, glass, apron } = trace(4703, distance, phone)[0];
    assert.equal(glass.length, 1);
    assert.ok(glass[0][1] > 7.8 && glass[0][1] + glass[0][4] < 9.15, "transom above door");
    const struts = box.filter((a) => a[7] > 0.9 && a[4] > 0.3);
    assert.equal(struts.length, 2);
    assert.ok(struts[0][0] < 1 && struts[1][0] > 4.5);
    assert.ok(struts.every((a) => a[8] === -Math.PI / 2));
    assert.ok(apron[0][0].every(([x, z]) => x > 0 && x < f.w && z <= 0));
  }
  assert.ok(court.walls.inside(f.X + 2 * f.u - f.v, f.Y + 2 * f.v + f.u));
  const group = new Group(),
    roof = [];
  const { faces } = wallPlanes(display, dimensions(model), 1, null, null, (t) => roof.push(t));
  const layer = districtLayer({
    sites: new Map([[4703, study]]),
    group,
    near: [b],
    field: {},
    streets: {},
    x: f.X,
    y: f.Y,
  });
  assert.ok(layer.draw(b, faces, roof));
  assert.equal(faces.length, 0, "remove the full-height box below the canopy");
  assert.deepEqual(roof, f.roof);
  layer.dispose();
});
