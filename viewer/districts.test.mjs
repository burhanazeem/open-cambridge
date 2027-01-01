// Exercise the same tile reader and wall fit as Walk, with the repository
// snapshot as the sole data source. No network, renderer or browser required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import earcut from "earcut";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { readCity } from "./context.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { ensureTiles, hasModel, shellInputs, raiseLink } from "./houses.js";
import { landmarkFor } from "./campus/landmarks.mjs";
import { atlasColor, squareBuilding } from "./harvard-square-data.mjs";
import { isAvenueStudy, isNamedAvenueStudy } from "./avenue.mjs";
import { cityShapes, selectPilot } from "./pilot.js";
import { westHeight } from "./circuit-west.mjs";
import { createWalls } from "./roam.mjs";
import { districtStop, districtStops, districtFocus } from "./district-stops.mjs";
import { returnBands, stationWork, districtSites, districts, neighborhoods, districtStudy, districtHeight } from "./districts.mjs";
import { districtFrames, openWallRuns } from "./district-frames.mjs";
import { illustrateBank } from "./memorial-layer.mjs";
import { finishes } from "./district-wall.mjs";
import { smokedBlinds, screenedGlass } from "./screened-glass.mjs";
import { glassBlock } from "./glass-blocks.mjs";
import { frontage } from "./district-frontage.mjs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const plans = districts.flatMap((d) =>
  Object.entries(d.studies).map(([row, study]) => [+row, study, d.draw]),
);
const wanted = new Set(plans.map(([row]) => row));

async function fixture() {
  const original = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(read(path));
  try {
    const { B, streets } = await readCity();
    const rows = B.filter((b) => wanted.has(b[4]));
    const byRow = new Map(rows.map((b) => [b[4], b]));
    // The tile loader already caches requests common to adjacent streets.
    const tiles = await Promise.all(rows.filter((b) => b[6]).map((b) => ensureTiles(b.box[0], b.box[1])));
    assert.ok(tiles.every((n) => n === 0));
    const { houses } = shellInputs(rows, 1e5, 1e5);
    const shapes = new Map(houses.map((h) => [h.row, h.model]));
    // Illustrated keeps a drawing made for the footprint over a shared-peak model.
    for (const [row, study] of plans) if (drawnOnFootprint(byRow.get(row), study)) shapes.delete(row);
    return { B, byRow, streets, shapes };
  } finally {
    globalThis.fetch = original;
  }
}

const { B, byRow, streets, shapes } = await fixture();

test("skyline and block selection respect the same terrain requirement as fitted walls", () => {
  for (const [row, study] of plans) {
    const b = byRow.get(row);
    assert.equal(districtStudy(b, true), study, String(row));
    assert.equal(districtStudy(b, false), study.requiresTerrain ? undefined : study, String(row));
  }
});

test("every study has a unique current wall and only named studies supersede a reviewed waterfront study", () => {
  assert.equal(wanted.size, plans.length);
  assert.equal(byRow.size, plans.length);
  // Walk omits unillustrated background outlines with a unique City mesh.
  // Featured sites, drawn faces and repeated IDs still reserve their walls.
  const byId = new Map();
  for (const b of B) byId.set(b[0], byId.has(b[0]) ? null : b);
  const meshed = cityShapes(byId);
  assert.ok(meshed.has(byRow.get(8306)[0]), "Memorial Hall keeps the surveyed shell");
  // Declare every pilot overlap, even if the current City mesh already
  // takes precedence. The source overlap also matters when the mesh changes.
  const pilots = new Set(selectPilot(0, 0, Infinity).map((site) => site.id));
  const active = selectPilot(0, 0, Infinity, meshed);
  assert.ok(!active.some(site => site.id === "266-20"));
  const reviewed = new Set(
    ["memorial-review", "memorial-buildings-studies"].flatMap((name) =>
      read("walk/" + name + ".csv")
        .toString()
        .trim()
        .split("\n")
        .slice(1)
        .map((line) => +line.split(",")[0]),
    ),
  );
  for (const [row, study] of plans) {
    const b = byRow.get(row);
    assert.equal(districtStudy(b), study, String(row));
    assert.ok(study.name && finishes.includes(study.kind) && Number.isFinite(study.tone), String(row));
    assert.ok(
      // Only a study that says so may take over an original site.
      pilots.has(b[0]) === !!study.replacesPilot &&
        !landmarkFor(b) &&
        !squareBuilding(b) &&
        !atlasColor(b) &&
        !isNamedAvenueStudy(b) &&
        (!isAvenueStudy(b) || (row === 18176 && b[0] === "74-4" && b[1] === 83 && drawnOnFootprint(b, study))) &&
        !westHeight(b) &&
        // A study may sit beside an exterior record only by naming it.
        (!b[9] || (study.recorded && study.recorded === b[9].name)) &&
        (!reviewed.has(row) || (row === 8273 && b[0] === "305-6" && b[1] === 94.2 &&
          !b[6] && study.sourcePeak === null && study.peak === b[1] && study.fittedFallback?.(b)) ||
          // The waterfront review could not see Farkas Hall from the road or the path.
          (row === 7055 && b[0] === "389-9" && b[1] === 79.3 && b[6]?.[4] === study.sourcePeak) ||
          // The waterfront review only had the south front of Westmorly Court.
          (row === 6530 && b[0] === "401-10" && b[1] === 110.5 && b[6]?.[4] === study.sourcePeak) ||
          // The waterfront review took the Conductor's Building for the parking deck beside it.
          (row === 16935 && b[0] === "380-7" && b[1] === 65.9 && b[6]?.[4] === study.sourcePeak)),
      "already claimed " + row,
    );
    assert.equal(hasModel(row), !!b[6], String(row));
    const wrongId = b.slice(),
      wrongType = b.slice();
    wrongId[0] += "-moved";
    wrongType[2] = "CANOPY";
    assert.equal(districtStudy(wrongId), undefined);
    assert.equal(districtStudy(wrongType), undefined);
    const [x, y] = b.box;
    const block = study.dependsOn ? [b, byRow.get(study.dependsOn)] : [b];
    const active = districtSites(block, x, y, false, hasModel);
    assert.equal(active.get(row), study);
    if (study.ring) assert.equal(districtStudy(b.with(3, [])), undefined);
    if (study.dependsOn) {
      const neighbor = block[1];
      assert.ok(active.has(study.dependsOn) && neighbor[6]);
      for (const changed of [[b], [b, neighbor.with(3, [])], [b, neighbor.with(6, null)]]) {
        const disabled = districtSites(changed, x, y, false, hasModel);
        assert.ok(!disabled.has(row));
        assert.equal(districtHeight(b, disabled), b[1]);
      }
      assert.ok(!districtSites(block, x, y, false, () => false).has(row));
      assert.ok(!districtSites(block, x, y, false, hasModel, (item) => item === neighbor).has(row));
    }
    assert.equal(districtSites([b], x, y, false, hasModel, () => true).size, 0);
    if (b[6]) assert.equal(districtSites([b], x, y, false, () => false).size, +drawnOnFootprint(b, study));
    if (study.height || study.soffit) {
      assert.equal(study.sourceHeight, b[1]);
      assert.ok((!b[6] || drawnOnFootprint(b, study)) && (study.height ?? b[1]) > 0);
      assert.equal(districtHeight(b, active), study.peak ?? study.height ?? b[1]);
      assert.equal(districtSites(block, x - 760, y, true, hasModel).get(row), study.dependsOn ? undefined : study);
      const corrected = b.slice(),
        matched = b.slice();
      corrected[1] = study.height;
      matched[6] = ["new geometry"];
      assert.equal(districtStudy(corrected), undefined);
      assert.equal(districtStudy(matched), undefined);
      // A model that agrees with the mapped peak also retires the drawing.
      matched[6] = ["2018-04-12", 90, "id+overlap", "E-1", b[1]];
      assert.equal(districtStudy(matched), undefined);
    }
  }
});

test("the exact Longfellow Park outline reserves the earlier waterfront study before either renderer starts", () => {
  const b = byRow.get(8273), study = districtStudy(b);
  const bank = JSON.parse(read("walk/memorial-buildings.json")).find(([row]) => row === b[4]);
  assert.equal(bank[7], "305-6");
  const historicalPeak = Math.max(...bank[5].filter((v, i) => i % 3 === 2)) / 10;
  assert.ok(Math.abs(historicalPeak - 40.26) < 0.001);
  const records = new Map([[8273, bank]]);
  for (const terrain of [false, true]) for (const offset of [0, 760]) {
    const active = districtSites([b], b.box[0] - offset, b.box[1], true, hasModel, null, null, terrain);
    assert.equal(active.get(8273), study);
    const reserved = new Set(active.keys());
    // Neither Walk nor Circuit may submit a second set of walls here.
    assert.equal(illustrateBank(null, [b], byRow, records, new Set(), reserved).size, 0);
  }
  for (const other of [b.with(3, []), b.with(5, []), b.with(1, 40.26), b.with(6, ["2030", 100, "", "", 94.2])]) {
    assert.equal(districtStudy(other), undefined);
    assert.equal(study.fittedFallback(other), undefined);
  }
});

test("the Farkas Hall study keeps the waterfront layer from drawing the same walls", () => {
  const b = byRow.get(7055), study = districtStudy(b);
  const bank = JSON.parse(read("walk/memorial-buildings.json")).find(([row]) => row === 7055);
  assert.equal(bank?.[7] ?? "389-9", "389-9");
  const records = new Map(bank ? [[7055, bank]] : []);
  for (const terrain of [false, true]) {
    const active = districtSites([b], b.box[0], b.box[1], true, hasModel, null, null, terrain);
    assert.equal(active.get(7055), study);
    assert.equal(illustrateBank(null, [b], byRow, records, new Set(), new Set(active.keys())).size, 0);
  }
});

test("the Westmorly Court study keeps the waterfront layer from drawing the same walls", () => {
  const b = byRow.get(6530), study = districtStudy(b);
  const bank = JSON.parse(read("walk/memorial-buildings.json")).find(([row]) => row === 6530);
  const records = new Map(bank ? [[6530, bank]] : []);
  for (const terrain of [false, true]) {
    const active = districtSites([b], b.box[0], b.box[1], true, hasModel, null, null, terrain);
    assert.equal(active.get(6530), study);
    assert.equal(illustrateBank(null, [b], byRow, records, new Set(), new Set(active.keys())).size, 0);
  }
});

test("the Conductor's Building study keeps the waterfront layer from drawing the same walls", () => {
  const b = byRow.get(16935), study = districtStudy(b);
  const bank = JSON.parse(read("walk/memorial-buildings.json")).find(([row]) => row === 16935);
  const records = new Map(bank ? [[16935, bank]] : []);
  for (const terrain of [false, true]) {
    const active = districtSites([b], b.box[0], b.box[1], true, hasModel, null, null, terrain);
    assert.equal(active.get(16935), study);
    assert.equal(illustrateBank(null, [b], byRow, records, new Set(), new Set(active.keys())).size, 0);
  }
});

test("only the matching temporary fence at the illustrated Kendall station is hidden", () => {
  const study = districtStudy(byRow.get(17920));
  const sites = new Map([[17920, study]]);
  const fence = [70258, -56773, 70186, -57470, 69755, -57421, 69829, -56696, 69687, -56565, 69565, -56533];
  assert.ok(study.seams && study.canopy);
  assert.ok(stationWork(sites, 1529, "FENCE", fence));
  assert.ok(!stationWork(sites, 1529, "RETWALL", fence));
  assert.ok(!stationWork(sites, 1529, "FENCE", fence.slice(0, -2)));
  assert.ok(!stationWork(sites, 1529, "FENCE", fence.with(-1, 0)));
  assert.ok(!stationWork(null, 1529, "FENCE", fence));
});

test("the mobility hub removes just the matching temporary fence, never a retaining wall", () => {
  const study = districtStudy(byRow.get(17900));
  const sites = new Map([[17900, study]]);
  const fence = [
    85839, -47396, 85882, -47092, 85940, -46921, 86012, -46495, 86093, -46129,
    86132, -46026, 86181, -45936, 86468, -45947, 86710, -45948, 86731, -46040,
  ];
  assert.ok(study.mobilityHub);
  assert.ok(stationWork(sites, 462, "FENCE", fence));
  assert.ok(!stationWork(sites, 462, "RETWALL", fence));
  assert.ok(!stationWork(sites, 462, "FENCE", fence.with(5, 0)));
  assert.ok(!stationWork(sites, 462, "FENCE", fence.slice(2)));
  assert.ok(!stationWork(sites, 463, "FENCE", fence));
  assert.ok(!stationWork(new Map(), 462, "FENCE", fence));
});

test("only matched walkway meshes keep their surveyed underside above grade", () => {
  for (const [row, study] of plans) {
    if (!study.supported) continue;
    const shape = shapes.get(row), b = byRow.get(row);
    const measured = dimensions(shape, true), ordinary = dimensions(shape);
    assert.ok(ordinary.drop > 30);
    assert.equal(measured.base, shape.floor);
    assert.equal(measured.drop, 0);
    assert.equal(study.type, "OVHD-WALKWAY");
    assert.ok(Math.abs(measured.h - study.sourcePeak) < 0.005);
    assert.equal(districtHeight(b), study.sourcePeak);
    const [x, y] = b.box;
    assert.equal(districtSites([b], x - 800, y, true, hasModel).get(row), study);
    for (const metadata of [null, b[6].with(0, "new"), b[6].with(4, 75)])
      assert.equal(districtStudy(b.with(6, metadata)), undefined);
    const { faces } = wallPlanes(shape, measured, null, null, null, () => {});
    const frames = districtFrames(b, faces, study, streets);
    assert.ok(frames.length && frames.every(({ f }) => f.base >= ordinary.drop - 0.1));
    assert.deepEqual(dimensions(shape), ordinary);
  }
});

test("tour stops are outside footprints and return to their heading from the roof", () => {
  const walls = createWalls(B);
  assert.equal(new Set(districtStops.map((s) => s.id)).size, districtStops.length);
  for (const s of districtStops) {
    assert.equal(districtStop(s.id), s);
    assert.ok(!walls.inside(s.x, s.y), s.id);
    const b = byRow.get(s.row);
    assert.ok(b && districtSites([b], s.x, s.y, true, hasModel).has(s.row), s.id);
    const [a, c] = districtFocus(s, b);
    assert.ok(Math.cos(Math.atan2(a - s.x, c - s.y) - s.yaw) > 0.99999);
  }
  assert.equal(districtStop("missing"), undefined);
});

// Check the input to both the triangle writer and the instanced batches.
// Re-run at full, mobile and distant detail to catch a missing branch.
function trace(row) {
  let count = 0;
  const stamp = (...values) => {
    count++;
    if (!values.every(Number.isFinite)) throw Error("Row " + row + " has invalid coordinates: " + values);
  };
  return {
    get count() {
      return count;
    },
    box(x, y, z, w, h, d, color, tilt = 0, turn = 0) {
      stamp(x, y, z, w, h, d, color, tilt, turn);
      if (!(w > 0 && h > 0 && d > 0)) throw Error("Invalid box " + [row, x, y, z, w, h, d]);
    },
    column(x, y, z, d, h, color) {
      stamp(x, y, z, d, h, color);
      assert.ok(d > 0 && h > 0);
    },
    glass(x, y, z, w, h, kind = 1, seed, turn = 0) {
      stamp(x, y, z, w, h, kind, seed ?? 0, turn);
      if (w <= 0 || h <= 0 || !Number.isInteger(kind) || kind < 0 || (kind > 9 && kind !== glassBlock && kind !== screenedGlass && kind !== smokedBlinds)) throw Error("Invalid pane " + [row, x, y, z, w, h, kind]);
    },
    sign(x, y, z, w, h, label, bg, ink, turn = 0) {
      stamp(x, y, z, w, h, bg ?? 0, ink, turn);
      assert.ok(label && w > 0 && h > 0);
    },
    form(path, z, color) {
      stamp(z, color);
      assert.ok(path.length >= 3);
      for (const p of path) stamp(...p);
    },
    apron(path) {
      assert.ok(path.length >= 3);
      for (const p of path) stamp(...p);
    },
  };
}

test("all elevations fit their source triangles and draw at every detail level", () => {
  const failed = [];
  for (const [row, study, draw] of plans) {
    try {
      const b = byRow.get(row);
      const shape = shapes.get(row) ?? study.fittedFallback?.(b) ?? fallback(b, study.height);
      const size = dimensions(shape, study.supported);
      if (study.soffit) {
        assert.equal(study.type, "OVHD-WALKWAY");
        assert.ok(!b[6] && study.soffit > 10 && study.soffit < size.h);
        raiseLink(shape, study);
        for (let i = 2; i < shape.vertices.length; i += 3) assert.ok(shape.vertices[i] >= study.soffit);
      }
      // The pen sees the illustrated planes. Keep the roof and the frame
      // on the same copy, as housesSteps does for pitched covers.
      const display = study.displayShape?.(shape, size) ?? shape;
      const roof = [],
        { faces } = wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, study, streets);
      assert.equal(frames.filter(({ f }) => f.front).length, 1, "no front");
      const source = new Set(faces);
      for (const [fine, mobile, dist] of [
        [true, false, 32],
        [true, true, 40],
        [false, true, 154],
        [false, false, 380],
      ]) {
        const p = trace(row);
        for (const { f: ref, tris } of frames) {
          const f = { ...ref, mobile, fine, dist };
          assert.ok(f.h > 0 && f.w > 0 && Math.abs(Math.hypot(f.u, f.v) - 1) < 1e-6);
          assert.ok(tris.length && tris.every((t) => source.has(t)));
          if (f.front && study.seams) Object.assign(f, { roof, walls: faces });
          assert.ok(draw(f, p, study) || frontage(f, p, study));
          if (f.kind) assert.ok(finishes.includes(f.kind), f.kind);
        }
        assert.ok(p.count, "no drawing at " + dist);
      }
    } catch (e) {
      failed.push(row + " " + study.name + " " + e.message + " " + e.stack.split("\n")[1]?.trim());
    }
  }
  assert.deepEqual(failed, []);
});

test("secondary elevations fit clear walls at both phone and desktop distances", () => {
  // Each count is a run of windows on one unobstructed wall segment.
  const expected = [[12860, 4], [12942, 3], [12987, 5], [13060, 7], [13150, 5], [5528, 1], [5635, 2], [5706, 1], [16942, 2], [12326, 2], [16833, 3]];
  for (const [row, runs] of expected) {
    const [, study, draw] = plans.find(([r]) => r === row);
    const b = byRow.get(row), shape = shapes.get(row) ?? study.fittedFallback?.(b) ?? fallback(b, study.height);
    const { faces } = wallPlanes(shape, dimensions(shape, study.supported), b[7]?.[2], b[8]?.[2], null, () => {});
    const frames = districtFrames(b, faces, study, streets);
    for (const [mobile, fine, dist] of [[false, true, 32], [true, true, 42], [true, false, 183], [false, false, 385]]) {
      let lit = 0, pairs = 0;
      for (const { f: ref } of frames) {
        const f = { ...ref, mobile, fine, dist };
        if (draw(f, trace(row), study)) continue;
        for (const side of openWallRuns(b, f, B)) {
          const p = trace(row), pane = p.glass;
          let glass = 0;
          p.glass = (x, y, z, w, h, ...rest) => {
            pane(x, y, z, w, h, ...rest);
            assert.ok(x - w / 2 >= 0 && x + w / 2 <= side.w, String(row));
            assert.ok(y > 0 && y + h <= side.h && z > 0 && z < 1, String(row));
            glass++;
          };
          p.sign = () => assert.fail("No duplicate street sign");
          study.returns(side, p);
          if (!glass) continue;
          assert.ok(!side.front, String(row));
          if (row === 12987 && Math.abs(side.bearing - 320) < 2 && side.w > 36) pairs = glass / 4;
          lit++;
        }
      }
      assert.equal(lit, runs, "secondary windows at " + row);
      if (row === 12987) assert.equal(pairs, 3);
    }
  }
});

test("Russell Apartments keeps the street sign and the blank Walden end distinct from the garden", () => {
  const [, study, draw] = plans.find(([r]) => r === 12326);
  const b = byRow.get(12326), shape = shapes.get(12326);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const signs = [];
  let end = false, garden = false;
  for (const { f: ref, tris } of districtFrames(b, faces, study, streets)) {
    const f = { ...ref, mobile: true, fine: true, dist: 45 };
    const p = trace(12326);
    let windows = 0;
    p.glass = () => windows++;
    p.sign = (x, y, z, w, h, text) => {
      assert.ok(f.front && x + w / 2 <= f.w);
      signs.push(text);
    };
    const drawn = draw(f, p, study);
    if (f.base || f.h < 50) continue;
    if (Math.abs(f.bearing - 301) < 2) {
      assert.ok(drawn && !windows);
      end = true;
    }
    if (Math.abs(f.bearing - 211) < 2) {
      assert.ok(!drawn);
      const runs = openWallRuns(b, f, B);
      assert.equal(runs.length, 2);
      const bands = runs.flatMap((run) => {
        const offset = (run.X - f.X) * f.u + (run.Y - f.Y) * f.v;
        return study.returns(run, p).map(([a, b, top, tone]) => [a + offset, b + offset, top, tone]);
      });
      const split = tris.flatMap(returnBands(f, bands));
      const area = (faces) => faces.reduce((sum, [tri]) => {
        const [[a, b], [c, d], [x, y]] = tri.map(([u, v, z]) => [(u - f.X) * f.u + (v - f.Y) * f.v, z]);
        return sum + Math.abs((c - a) * (y - b) - (x - a) * (d - b)) / 2;
      }, 0);
      assert.ok(Math.abs(area(split) - area(tris)) < 0.001);
      const red = split.filter(([, , reg]) => reg.district === 0xa8624b);
      assert.ok(area(red) > 0 && area(red) < area(tris));
      for (const [tri] of red) assert.ok(tri.every(([, , z]) => z < 38.921));
      assert.ok(windows > 40);
      garden = true;
    }
  }
  assert.ok(end && garden);
  assert.deepEqual(signs, ["2050", "MASS AVE"]);
});

test("only CambridgeSide receives the paired skylight peaks, never the adjoining First Street garage", () => {
  for (const row of [15187, 16921]) {
    const [, s, draw] = plans.find(([r]) => r === row);
    const b = byRow.get(row),
      shape = shapes.get(row) ?? s.fittedFallback?.(b) ?? fallback(b, s.height);
    const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
    const peaks = new Set();
    const p = trace(row);
    p.form = (path) => {
      for (const [x, y, z] of path) if (y > 107) peaks.add([x, z].join(","));
    };
    for (const { f } of districtFrames(b, faces, s, streets)) draw({ ...f, dist: 30, fine: true }, p, s);
    assert.equal(peaks.size, row === 15187 ? 2 : 0);
  }
});

test("the Science Park front draws one entrance and one dome under both terrain settings", () => {
  const [, s, draw] = plans.find(([r]) => r === 15505);
  const b = byRow.get(15505),
    shape = shapes.get(15505);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  for (const grade of [0, 5.2]) {
    const p = trace(15505);
    let signs = 0,
      domes = 0,
      door;
    const glass = p.glass;
    for (const { f } of districtFrames(b, faces, s, streets)) {
      let crown = false;
      p.form = (path) => {
        if (path.some(([, y]) => y > f.h + 15)) crown = true;
      };
      p.sign = (x, y, z, w, h, label) => {
        if (label === "MUSEUM OF SCIENCE") signs++;
      };
      p.glass = (...args) => {
        glass(...args);
        if (args[5] === 3) door = f.base + args[1];
      };
      draw({ ...f, dist: 30, fine: true, rise: () => grade }, p, s);
      if (crown) domes++;
    }
    assert.equal(signs, 1);
    assert.equal(domes, 1);
    assert.ok(Math.abs(door - grade - 0.41) < 0.001);
  }
});

// A positive width and height alone do not guarantee visible artwork.
// Check the same projection used by district-ornament and catch panes
// drawn inside the backing panel on their own wall.
test("neighborhood fabric, trim and glazing survive projection onto the wall", () => {
  const failed = [];
  for (const { studies, draw } of neighborhoods) {
    for (const [id, study] of Object.entries(studies)) {
      const row = +id, b = byRow.get(row);
      const shape = shapes.get(row) ?? study.fittedFallback?.(b) ?? fallback(b, study.height);
      const size = dimensions(shape, study.supported), roof = [];
      if (study.soffit) raiseLink(shape, study);
      const { faces } = wallPlanes(shape, size, b[7]?.[2], b[8]?.[2], null, (triangle) => roof.push(triangle));
      for (const { f: wall } of districtFrames(b, faces, study, streets)) {
        let finish;
        for (const [fine, mobile, dist] of [[true, false, 36], [false, true, 173], [false, true, 660]]) {
          const f = { ...wall, fine, mobile, dist };
          if (f.front) Object.assign(f, { roof, walls: faces });
          const boxes = [], windows = [];
          const pen = {
            box(x, y, z, w, h, depth, tint, tilt, turn) {
              if (!tilt && !turn) boxes.push([x, y, z, w, h, depth]);
            },
            glass(x, y, z, w, h, kind, seed, turn) {
              if (!turn) windows.push([x, y, z, w, h]);
            },
            form(path, z, tint, projection = "wall") {
              const outline = path.flatMap(([x, y, d = 0]) => [
                projection === "side" ? d : x, projection === "plan" ? d : y,
              ]);
              if (!earcut(outline).length) failed.push([row, "empty", projection, path[0], dist]);
            },
            column() {}, apron() {}, sign() {},
          };
          if (!draw(f, pen, study)) frontage(f, pen, study);
          // A detail cutoff can retire trim, but not recolor the wall.
          const paint = [f.tone ?? study.tone, f.kind ?? study.kind];
          finish ??= paint;
          if (finish[0] !== paint[0] || finish[1] !== paint[1])
            failed.push([row, "changed finish", finish, paint, dist]);
          // Restrict this test to axis-aligned panes and solid trim in
          // the same local frame. Allow slim gaps around the edges.
          for (const [x, y, z, w, h] of windows) {
            const blocked = boxes.some(([a, b, c, width, height, depth]) =>
              c + depth / 2 >= z - 0.0005 && c - depth / 2 <= z + 0.12 &&
              Math.abs(x - a) + w * 0.49 < width / 2 &&
              b < y + h * 0.01 && b + height > y + h * 0.99);
            if (blocked) failed.push([row, "buried glass", x, y, z, dist]);
          }
        }
      }
    }
  }
  assert.deepEqual(failed.slice(0, 12), []);
});
