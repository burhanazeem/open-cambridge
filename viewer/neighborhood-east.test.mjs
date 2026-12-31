// Street geometry checks for the eastern studies use only the local Walk
// snapshot, independent of the browser, renderer and current network state.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Box3, DataUtils, Triangle, Vector3 } from "three";
import { generateTrees } from "./green.js";
import { courts } from "./neighborhood-gardens.mjs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";
import { glassBlock } from "./glass-blocks.mjs";
import { stripVertices } from "./district-gravel.mjs";
import { photoCrowns } from "./photo-crowns.mjs";
import { auburnTree } from "./neighborhood-east-crowns.mjs";
import { brookline } from "./neighborhood-east-brookline.mjs";
import { addTree, treeShapes, toItem, shapeSize } from "./tree-mesh.mjs";
import { addExtraTrees, yardTrees } from "./tree-records.mjs";
import { courtFoot, createWalls, rejoin } from "./roam.mjs";
import { createNavigator } from "./navigation.mjs";
import { insidePolygon } from "./footprint.mjs";
import { buildingSite, createTerrain } from "./terrain.js";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { readCity } from "./context.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { exteriorSource } from "./district-sources.mjs";
import { districtFrames } from "./district-frames.mjs";
import { districtStudy, districtHeight, stationWork } from "./districts.mjs";
import { fittedPeak, needsFittedRoof } from "./summer-fallback.mjs";
import { ensureTiles, shellInputs } from "./houses.js";
import { draw, studies } from "./neighborhood-east.mjs";

async function snapshot() {
  const saved = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { B, P, streets } = await readCity();
    const rows = B.filter((b) => studies[b[4]]);
    await Promise.all(rows.filter((b) => b[6]).map((b) => ensureTiles(b.box[0], b.box[1])));
    const { houses } = shellInputs(rows, 1e5, 1e5);
    const models = new Map(houses.map(({ row, model }) => [row, model]));
    const sites = new Map();
    for (const b of rows) {
      const row = b[4],
        study = studies[row],
        roof = [];
      const shape = (drawnOnFootprint(b, study) ? undefined : models.get(row)) ??
        study.fittedFallback?.(b) ?? fallback(b, study.height ?? b[1]);
      const size = dimensions(shape, study.supported);
      const display = study.displayShape?.(shape, size) ?? shape;
      const { faces } = wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, study, streets).map(({ f }) => f);
      if (study.seams) Object.assign(frames[0], { roof, walls: faces });
      sites.set(row, { b, frames, study, roof, shape, size, display, faces });
    }
    return { B, P, sites, streets };
  } finally {
    globalThis.fetch = saved;
  }
}
const { B, P, sites, streets } = await snapshot();

function trace(row, dist = 35, mobile = false, grade) {
  const { frames, study } = sites.get(row);
  const actions = { box: [], column: [], form: [], sign: [], glass: [], clearGlass: [], apron: [], gravel: [] };
  for (const ref of frames) {
    const f = { ...ref, mobile, dist, fine: dist < (mobile ? 105 : 195) };
    if (grade) f.rise = (a, d) => grade(f.X + f.u * a + f.v * d, f.Y + f.v * a - f.u * d);
    const p = Object.fromEntries(
      Object.keys(actions).map((k) => [k, (...args) => actions[k].push({ f, args })]),
    );
    draw(f, p, study);
  }
  return actions;
}

test("Illustrated court buildings use independent copies of the surveyed shells", () => {
  for (const [n, id, w] of [
    [4256, "665-18", 19.45], [4290, "665-10", 24.31], [4299, "665-9", 22.92],
    [1169, "307-1", 18.157],
    [2979, "52-57", 22],
    [5577, "462-20", 55.26], [5536, "462-23", 43.468], [5600, "462-16", 81.319],
    [5634, "466-4", 28.019],
    [4132, "684-8", 11.851], [4152, "684-14", 20.28], [4172, "684-25", 15.218],
    [4298, "676-15", 21.3], [3860, "711-32", 9.897],
    [6609, "374-25", 12.179],
    [5987, "448-2", 24.908],
    [4186, "684-21", 9.067],
    [1275, "267-30", 12.364],
    [2369, "137-17", 22.4],
    [3778, "719-17", 13.13],
    [3870, "710-16", 19.55], [5764, "471-11", 25.36], [4340, "675-13", 14.939],
    [4078, "697-7", 14.165], [4089, "693-22", 40.54], [4106, "692-18", 20.26],
    [3841, "713-26", 10.43], [6279, "385-54", 22.41],
    [6727, "385-40", 8.91],
    [993, "347-29", 19.38], [3049, "43-32", 17.61],
    [5693, "463-6", 14.41], [4917, "572-4", 9.83], [4316, "675-16", 47.932],
    [4579, "630-11", 23.954],
    [778, "374-49", 22.955],
    [376, "572-32", 19.70],
    [4317, "682-9", 14.43], [4878, "594-2", 28.04],
    [4405, "660-24", 47.92], [5452, "488-1", 9.1], [5753, "456-14", 28.135],
    [2811, "59-49", 15.007],
    [2823, "59-32", 28.085],
    [5654, "473-8", 22.666], [5904, "434-22", 22.891],
  ]) {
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
  for (const n of [14014, 14030, 16582, 16583, 16584, 16588, 4285, 4868, 4384, 4389, 265, 5383, 5412, 5720]) assert.ok(!sites.has(n));
});

test("Direct links look past the other buildings on the same lot to distinct entrances", () => {
  const fair = sites.get(4317), franklin = sites.get(4878);
  assert.deepEqual(fair.b[5], [[445, 100]]);
  assert.deepEqual(franklin.b[5], [[10980, 100]]);
  assert.deepEqual(trace(4317).sign.map(s => s.args[5]), ["25A"]);
  const walls = createWalls(B);
  const drive = unpack(streets.drives[7311][0]);
  const stones = trace(4317).apron.filter(({ f }) => f.front);
  assert.equal(stones.length, 12);
  for (const { f, args: [ring] } of stones) for (const [u, d] of ring) {
    const x = f.X + u * f.u + d * f.v, y = f.Y + u * f.v - d * f.u;
    assert.ok(!walls.inside(x, y) && !inside(x, y, drive), "Fairmont path at " + [x, y]);
  }
  for (const [row, view] of [
    [5764, sites.get(5764).study.streetView],
    [4340, sites.get(4340).study.streetView],
    [5693, sites.get(5693).study.streetView], [4917, sites.get(4917).study.courtView],
    [4316, sites.get(4316).study.courtView],
    [2979, sites.get(2979).study.courtView],
    [3841, sites.get(3841).study.courtView], [6279, sites.get(6279).study.courtView],
    [6727, sites.get(6727).study.streetView],
    [993, sites.get(993).study.courtView], [3049, sites.get(3049).study.courtView],
    [1169, sites.get(1169).study.streetView],
    [5577, sites.get(5577).study.streetView],
    [5536, sites.get(5536).study.streetView],
    [5600, sites.get(5600).study.courtView],
    [4132, sites.get(4132).study.courtView],
    [4152, sites.get(4152).study.courtView], [4172, sites.get(4172).study.courtView],
    [4298, sites.get(4298).study.courtView], [3860, sites.get(3860).study.courtView],
    [6609, sites.get(6609).study.courtView],
    [5987, sites.get(5987).study.courtView],
    [4186, sites.get(4186).study.courtView],
    [1275, sites.get(1275).study.courtView],
    [2369, sites.get(2369).study.courtView],
    [18014, sites.get(18014).study.courtView],
    [18000, sites.get(18000).study.courtView],
    [18001, sites.get(18001).study.courtView],
    [18125, sites.get(18125).study.courtView],
    [18126, sites.get(18126).study.courtView],
    [18018, sites.get(18018).study.courtView],
    [18019, sites.get(18019).study.courtView],
    [18123, sites.get(18123).study.courtView],
    [3778, sites.get(3778).study.courtView],
    [4078, sites.get(4078).study.courtView],
    [4089, sites.get(4089).study.courtView],
    [4106, sites.get(4106).study.courtView],
    [4579, sites.get(4579).study.courtView],
    [778, sites.get(778).study.courtView],
    [376, sites.get(376).study.streetView],
    [4317, fair.study.courtView], [4878, franklin.study.streetView],
    [4405, sites.get(4405).study.courtView], [5452, sites.get(5452).study.streetView],
    [5753, sites.get(5753).study.courtView], [5903, sites.get(5903).study.courtView],
    [2811, sites.get(2811).study.courtView],
    [2823, sites.get(2823).study.courtView],
    [5654, sites.get(5654).study.courtView], [5904, sites.get(5904).study.courtView],
  ]) {
    const [x, y, a, b] = view;
    for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(!walls.inside(x + u, y + v));
    const path = [x, y, a - x, b - y];
    const own = createWalls([sites.get(row).b]).reach(...path);
    assert.ok(own > 0.5 && own < 1);
    assert.equal(walls.reach(...path), own);
  }
});

// A leaf above the low edge of a gable can sit below the ridge and
// still be outside. Interpolate each triangle at the point of interest.
function roofHeight(x, y, [[a, b, h], [c, d, j], [e, f, k]]) {
  const det = (c - a) * (f - b) - (d - b) * (e - a);
  if (Math.abs(det) < 1e-8) return -Infinity;
  const u = ((x - a) * (f - b) - (y - b) * (e - a)) / det;
  const v = ((c - a) * (y - b) - (d - b) * (x - a)) / det;
  return u >= 0 && v >= 0 && u + v <= 1 ? h + u * (j - h) + v * (k - h) : -Infinity;
}

test("Every collector and roof light follows its own pitch", () => {
  for (const [n, count] of [[4317, 19], [4878, 3], [4405, 26], [5634, 3]]) {
    const { roof } = sites.get(n);
    const panes = trace(n).form.filter(({ f }) => f.front);
    assert.equal(panes.length, count);
    for (const { f, args: [outline] } of panes) {
      const gaps = outline.map(([u, h, d]) => {
        const x = f.X + u * f.u + d * f.v, y = f.Y + u * f.v - d * f.u;
        return h - Math.max(...roof.map(face => roofHeight(x, y, face)));
      });
      assert.ok(gaps.every(d => d > (n === 4405 ? 0.21 : 0.25) && d < 0.54), n + " offsets " + gaps);
      assert.ok(Math.max(...gaps) - Math.min(...gaps) < 0.02);
    }
  }
});

test("Close and street-distance branches clear the walls and open decks", () => {
  const data = name => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name + ".json.gz", import.meta.url))));
  const inventory = data("tree-inventory"), shapes = data("tree-shapes"), points = streets.trees.slice();
  const extra = JSON.parse(readFileSync(new URL("../tree-models/extra-trees.json", import.meta.url)));
  const yards = data("yard-trees");
  addExtraTrees(points, inventory, shapes, [...extra.trees, ...yardTrees(yards)]);
  const shapeAt = treeShapes(inventory, shapes);
  const withPhotos = photoCrowns(inventory, yards, shapeAt);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const byRow = new Map(B.map(b => [b[4], b]));
  const mesh = () => ({ pos: [], uv: [], col: [], ix: [], off: [], tone: [], fade: [] });
  // A shopfront opts in with the same district guard as its wall. At
  // Western and Hews two limits meet beside the striped awning.
  for (const [row, ids] of [
    [4727, [7021, 50153]], [4732, [5585, 6981, 15793]], [4744, [7035]], [5263, [8746, 50213]],
  ]) {
    for (const i of ids) {
      const source = shapeAt(i), point = points[i];
      const original = structuredClone(source);
      const { variant, facade, ...other } = auburnTree(i, point, source, byRow, true);
      assert.equal(variant, "shopfront-" + row);
      assert.equal(facade.length, i === 7021 ? 2 : 1);
      assert.deepEqual(other, original);
      assert.deepEqual(source, original);
      assert.equal(auburnTree(i, point, source, byRow, false), source);
      assert.equal(auburnTree(i, point, source, new Map(), true), source);
      assert.equal(auburnTree(i, point.with(1, point[1]+1), source, byRow, true), source);
      for (const changed of [{ variant: "previous" }, { facade: [] }, { seed: -1 }, { near: [] },
        { scientific: "different" }, { row: source.row.with(0, 0) }]) {
        const edited = { ...source, ...changed };
        assert.equal(auburnTree(i, point, edited, byRow, true), edited);
      }
      for (const level of [0, 1, 2]) {
        const { wood, leaves } = generateTrees({ Vector3 }, [
          [0, 0, point[2], level === 2, "", i, { ...source, facade, variant }, level],
        ], 0, true, true);
        for (const [east, north, gap, height] of facade) {
          assert.ok(Math.abs(Math.hypot(east, north) - 1) < 0.0001);
          for (const { pos } of [wood, leaves]) for (let k = 0; k < pos.length; k += 3) {
            const toward = pos[k] * east - pos[k + 2] * north;
            if (pos[k + 1] <= height) assert.ok(toward < gap, "tree " + i + " level " + level);
          }
        }
      }
    }
  }
  for (const [row, trees, count] of [
    [4256, [6020], 0], [4299, [5204, 5205, 5244], 4], [4290, [5215, 5217, 5218, 5231, 5232, 5233], 6],
    [376, [52834], 0],
    [4317, [51570, 51572], 0], [4878, [52816, 52817, 52824], 1],
    [4405, [53670, 53673], 0], [5452, [54811, 54815, 54819], 0],
    [5753, [55894], 2], [5903, [54493], 1],
    [1169, [47394], 0],
    [2979, [41372, 41379], 0],
    [18014, [41337], 0],
    [18123, [46636, 46639], 0],
    [18001, [841], 0],
    [18126, [33640, 34032], 0], [18125, [33640, 33645], 0],
    [18018, [33256], 0], [18019, [33247, 33249, 33251], 0],
    [2369, [48796, 48798, 48803, 48804], 0],
    [2811, [40755, 40756, 40760, 40761, 40763, 40764], 0],
    [2823, [40770, 40771], 0],
    [5654, [54484, 54488, 54489], 0],
    [5577, [9403,55376], 0],
    [5536, [760, 55554], 0],
    [5600, [55369, 55370, 55371, 55378, 55561], 0],
    [4298, [53222, 53223], 0], [3860, [52088, 52089, 52090], 0],
    [3841, [52696, 52698, 53166], 0], [6279, [55905, 55906, 55908], 0],
    [6727, [56181], 0],
    [993, [56207, 56483], 0], [3049, [45175], 0],
    [3778, [52079, 52686], 0],
    [6609, [55401, 55403, 55405], 0],
    [5987, [53830, 53831, 53834], 0],
    [4186, [54029], 0],
    [4172, [54024], 0],
    [4078, [52126, 52727, 52733], 0], [4089, [51534, 51536], 0],
    [3870, [12108, 53168, 53171, 53172], 0], [5764, [1482], 0], [4340, [3340, 54044], 0],
    [5693, [11531], 0], [4917, [52830, 52832], 0], [4316, [28369, 54041, 54045], 6],
    [4579, [51012, 51014, 51015], 0],
  ]) {
    const { b, roof } = sites.get(row);
    const floor = buildingSite(b, terrain, streets).base;
    // At Franklin the kitchen porch is open under its own low roof.
    const decks = !count ? [] : trace(row).box.filter(({ args: [, , , w, h, depth] }) =>
      row === 4316 ? w > 10 && h === .224 && depth > 2.8 :
      row === 5753 ? h === 0.103 && depth === 12.5 :
        w > 7 && h === (row === 4878 ? 0.33 : 0.54) && depth > 4);
    assert.equal(decks.length, count);
    const tops = roof.map(path => [Math.max(...path.map(p => p[2])), path]);
    const front = sites.get(row).frames[0];
    const additions = row === 18126 ? [
      // The western eave and garden platform, then the back wall.
      [32.1, 33.65, -1.94, 20.92, 26.34, 25.63], [32.11, 37.08, 11.54, 21.06, 4.1],
      [-5.65, 20.97, 1.98, 27.84, 33.68],
    ] : row === 18125 ? [
      [-2.96, -2.26, 1.88, 21.48, 29.15, 24.38], [-2.26, 13.85, 20.94, 21.78, 29.17],
      [22.28, 35.82, 23.75, 24.03, 25.13, 14.3],
    ] : row === 18123 ? [
      // West fascia and terrace rail, north casings and well, then
      // the open patio on the two garden photographs.
      [-.31, .16, .02, 12.42, 32.49], [.33, 1.04, 12.4, 22.75, 26.11],
      [23.45, 41.85, 25.82, 26.15, 22.6], [32.86, 40.84, 25.84, 28.56, 3.33],
      [14.01, 32.83, 25.84, 32.46, 8.8],
    ] : row === 18001 ? [
      // Street gutter and fascia, porch hood and the sloping awning.
      [-.79,38.62,-1.31,.01,23.49,22.78], [16.075,21.825,-3.66,0,14.53,13.21],
      [22.94,26.07,-.797,0,21.32,19.37],
    ] : row === 18018 ? [
      // Outside of the stair bay, then the east eave of number 8.
      [-2.39,-1.95,13.57,22.09,24.28], [-.33,.01,21.96,39.38,25.64],
    ] : row === 18019 ? [
      // The leading north frame starts on x=15.31. Include the
      // projecting casings, lower well rails and rear fascia.
      [-14.91, -14.49, 13.1, 35.56, 24.28], [15.29, 15.65, 13.1, 35.56, 24.28],
      [15.31,18.83,21.85,34.21,4.88], [-13.32,10.86,44.66,44.99,7.42],
      [5.98,14.34,-.35,.01,24.22],
    ] : row === 376 ? [
      // Outer deck rail behind the low eave and the high edge behind it.
      [4.34, 13.41, 19.16, 26.77, 14.48], [3, 19.7, 19.16, 20.92, 19.24, 18.02],
    ] : row === 3841 ? [
      // Low projection below the small light and the porch cover.
      [-11.34, -8.67, 18.34, 24.93, 6.76], [1.1, 7.73, -4.423, 0, 11.49],
    ] : row === 2369 ? [
      // Doors at the front and low gutters beyond both long walls.
      [2.04, 20.36, -.4, .04, 9.45],
      [-1.96, -1.65, -1.48, 25.88, 14.8], [24.05, 24.36, -1.48, 25.88, 15],
    ] : row === 6279 ? [
      // Outer posts and the upper edge over the lower porch.
      [0.22, 22.13, -4.32, -4.12, 10.58], [.13, 22.26, -1.45, 0, 20.19],
    ] : row === 6727 ? [
      // Rear corner boards across the passage and the garden side.
      [-14.36, -13.74, 56.6, 57.87, 32.49], [-14.18, -12.48, 57.68, 57.9, 32.49],
    ] : row === 993 ? [
      // The roof triangles do not include the rails over either terrace.
      [.92, 18.49, 25.96, 28.97, 23.84], [.92, 18.49, 28.9, 34.95, 15.33],
    ] : row === 3049 ? [
      // Right eave, gutter, rake and rear casing.
      [17.5,18.02,-.36,21.02,16.45], [5.19,12.99,20.59,21.12,18.53],
    ] : row === 4298 ? [
      // The higher white enclosure and the leading edge of the back cornice.
      [13.31, 21.81, 22.01, 33.53, 43.93], [-24.57, 13.43, 32.953, 33.527, 36.14],
    ] : row === 3860 ? [
      // Upper and lower parts of the shaded screen on the left. The
      // two neighboring yards approach at nearly perpendicular angles.
      [-24.124, -23.49, 17.952, 36.421, 33.34], [-23.56, 9.473, 35.841, 36.452, 33.283],
    ] : row === 6609 ? [
      // Brick chimney, shingled side and the end of the cross gable.
      [-34.55, -31.99, 11.62, 14.64, 27.29], [-34.06, -33.71, -9.11, 21.07, 19.69],
      [-33.74, -16.07, -9.46, -9.07, 24.98],
    ] : row === 5987 ? [
      // Foot of the rear steps, return railing and projecting roof edge.
      [-6.53, -2.62, 42.39, 47.01, 5.97], [-19.42, 10.9, 40.66, 40.98, 17.76],
      [10.61, 25.86, 42.04, 42.36, 17.76],
      [24.84, 26.64, -1.74, 19.84, 23.76, 22.53],
    ] : row === 4186 ? [
      // The back corner of the carport and the edge above the garden window.
      [-11.85, .74, 30.68, 30.85, 27.65], [7.37, 22.55, 27.91, 28.28, 23.53],
    ] : row === 4172 ? [
      // Glass and trim on the two sides of the corner, in the left front frame.
      [41.92, 50.97, -.181, .268, 25.34], [50.519, 50.973, .255, 19.545, 25.23],
    ] : row === 4078 ? [
      // The bay projects into the court beside the paired doors.
      [-14.95, -1.81, -3.62, 1.23, 37.91], [-.94, 8.61, -5.65, 0, 14.5],
      [30.88, 32.86, 21.28, 40.57, 37.81],
    ] : row === 3778 ? [
      // The west cap slopes toward two floors of rear screens.
      [-15.21, -14.29, -.27, 42.87, 25.92], [-14.49, 13.18, 50.44, 51.17, 22.49],
    ] : row === 3870 ? [
      // Front flight, cornice, rear porch and its landing.
      [19.68, 24.12, -3, 0.1, 3.1], [0, 19.55, -.39, 0, 21.1], [16.31, 22.33, 45.86, 54.62, 11.88],
    ] : row === 5764 ? [
      // Open porch and stairs to the gap in the fence.
      [-.3, 25.7, -5.74, 0, 13.85], [17.1, 23.3, -7.824, -5.08, 5.5],
    ] : row === 4340 ? [
      // Upper cornices on both sides of the entrance tower.
      [-12.72, -.37, 4.51, 5.5, 36.11], [16.1, 28.62, 4.43, 5.43, 36.1],
    ] : row === 4089 ? [
      // Fascias and screens at the garden sliders, then the first landing.
      [-9.29, 11.48, 25.5, 32.89, 6.38], [29.11, 50.12, 25.5, 32.55, 6.38],
      [-9.54, -5.05, -4.33, .12, 9.07], [-19.1, 61.4, -.41, 0, 19.13],
    ] : row === 5577 ? [
      [20.49, 35.17, -6.31, 0, 8.73], [20.547, 35.314, -2.22, 0, 20.016],
    ] : row === 5536 ? [
      // Steps, railings, columns and the overhanging porch roof.
      [14.1, 30.9, -7.05, 0, 14.1], [16.3, 29.35, -10.4, -7.05, 6.4],
    ] : row === 5600 ? [
      // The short end walls and the eave over the Tremont triple.
      [81.31, 81.95, -.38, 39.52, 21.02], [-77.51, -76.67, 4.19, 46.68, 22.12],
      [-76.724, -22.292, 45.38, 46.91, 21.967], [0, 81.31, -1.02, .04, 20.32],
    ] : row === 2811 ? [
      // Numbered entrance under the metal canopy and the chimney at the low end.
      [-0.12, 15.25, -4.53, 0, 9.71], [-67.82, -65.48, 16.88, 19.53, 21.68],
    ] : row === 2823 ? [
      // Canopy above the north door and the chimney straddling the ridge.
      [13.48, 20.9, -4.35, 0, 9.6], [11.47, 13.83, 29.16, 30.86, 25.43],
    ] : row === 5654 ? [
      // Front landing and foot of stairs, rear flight and return.
      [1.67, 10.28, -3.4, 0, 11.1], [1.78, 6.46, -9.4, -3.39, 7.9],
      [3.96, 28.2, 27.35, 31.6, 12], [22.5, 28.2, 21, 27.35, 12],
    ] : [];
    const intersects = (x, y, z) => {
      if (additions.length && z >= 0) {
        const a = x - front.X, b = y - front.Y, u = a * front.u + b * front.v, d = b * front.u - a * front.v;
        if (additions.some(([l, r, s, t, h]) => z <= h && u >= l && u <= r && d >= s && d <= t)) return true;
      }
      if (row === 5577 && z < 31.39) {
        // The wall and its casing stop short of the cornice. Below
        // the soffit, test the four walls plus a half foot of trim.
        const a = x-front.X, b = y-front.Y;
        const u = a*front.u + b*front.v, d = b*front.u - a*front.v;
        return u >= -.5 && u <= front.w+.5 && d >= -.5 && d <= 60.65;
      }
      for (const [top, path] of tops) if (z <= top && z <= roofHeight(x, y, path)) return true;
      for (const { f, args: [u, h, , w, , depth] } of decks) {
        const bottom = h + f.base;
        if (z < bottom || z > bottom + (row === 5753 ? 3.18 : 8.5)) continue;
        const a = x - f.X, b = y - f.Y, d = a * f.v - b * f.u;
        if (Math.abs(a * f.u + b * f.v - u) < w / 2 && d >= 0 && d <= depth) return true;
      }
      return false;
    };
    if (row === 2811) {
      // Include the small court planting and the existing tree at 310.
      const plantings = courts.get(row).trees;
      const shared = auburnTree(40770, points[40770], shapeAt(40770), byRow, true);
      const [x, y] = points[40770];
      for (const [a, b, , shape] of [...plantings, [x / 10, y / 10, 0, shared]]) {
        const lift = terrain.elevationAt(a, b) - floor;
        for (const level of [0, 1, 2]) {
          const limbs = mesh(), sprays = mesh();
          addTree(limbs, sprays, toItem(a, -b, shape), level);
          for (const { pos } of [limbs, sprays])
            for (let k = 0; k < pos.length; k += 3)
              assert.ok(!intersects(pos[k], -pos[k + 2], pos[k + 1] + lift), "Rindge planting " + shape.seed);
        }
      }
    }
    for (const i of trees) {
      const point = points[i], source = shapeAt(i), limits = source.near?.slice();
      if ([1169, 2811, 2823, 4317, 4579, 5577, 5536, 5600, 4878, 4405, 5452, 5753, 5903, 5654].includes(row)) assert.equal(limits, undefined);
      const fitted = auburnTree(i, point, source, byRow, true);
      const fitName = { 376: "franklin-corner", 2979: "clifton", 2369: "lancaster", 18014: "jefferson-five", 18001: "griswold-street", 18018: "thingvalla-18018", 18019: "thingvalla-18019", 18123: "hubbard-court", 6609: "amory-court", 5987: "broadway-court", 4186: "decatur", 3841: "allston-court", 6279: "elm-porch", 6727: "elm-bay", 993: "elm-gable", 3049: "rice-gable", 4298: "perry-path", 3860: "pearl-yard", 3778: "putnam-bay", 4316: "rollins-court", 4917: "soden-court", 5693: "webster-corner", 4172: "brookline-corner", 4089: "prince-court", 4078: "erie-bay", 3870: "hamilton-porch", 5764: "otis-porch", 4340: "lopez-bays" }[row];
      const terrace = row === 18125 || row === 18126;
      if (fitName || terrace) {
        const { variant, facade, ...retained } = fitted;
        assert.equal(variant, terrace ? i === 33640 ? "holworthy-18126-18125" : "holworthy-" + row : fitName);
        assert.deepEqual(retained, source);
        for (const [east, north, gap, h] of facade) {
          assert.ok(Math.abs(Math.hypot(east, north) - 1) < 1e-6 && gap > 0 && h > 0);
        }
        for (const stale of [{ near: [] }, { lean: [1, 0, 5] }, { variant: "other" },
          { facade: [] }, { seed: 1 }, { scientific: "Acer" }, { row: source.row.with(1, source.row[1] + 1) }]) {
          const edited = { ...source, ...stale };
          assert.equal(auburnTree(i, point, edited, byRow, true), edited);
        }
        assert.equal(auburnTree(i, point.with(0, 0), source, byRow, true), source);
        assert.equal(auburnTree(i, point, source, new Map(), true), source);
        const X = point[0] / 10, Y = point[1] / 10, lift = terrain.elevationAt(X, Y) - floor;
        // Check the three projecting strips of the Prince eave and the
        // full Erie wall with its 0.434 ft maximum trim projection.
        const side = i === 41337 ? sites.get(row).frames.find(f => Math.abs(f.w - 81.62) < .01) :
          i === 51536 ? sites.get(row).frames[2] :
          i === 52727 ? sites.get(row).frames[7] : i === 11531 ? sites.get(row).frames[1] : undefined;
        const boxes = i === 41337 ? [[0, side.w, -.55, .1, 10.1], [0, side.w+3, -2.81, 0, 12.67, 10.02]] :
          i === 11531 ? [[0, side.w, -.39, .5, 13.61]] :
          i === 52727 ? [[0, side.w, -.434, .5, side.h + .22]] :
          i === 51536 ? trace(row).box
            .filter(({ f, args: [, z, , w] }) => f.X === side.X && f.Y === side.Y && z > 18 && w > 18)
            .map(({ args: [x, z, d, w, h, depth] }) =>
              [x - w / 2, x + w / 2, -d - depth / 2, -d + depth / 2, z + h, z]) : additions;
        if (i === 51536) assert.equal(boxes.length, 3);
        function conflict(shape, level) {
          const { wood, leaves } = generateTrees({ Vector3 }, [
            [X, -Y, point[2], level === 2, "", i, shape, level],
          ], 0, true, true);
          for (const { pos, ix, leafFade } of [wood, leaves]) {
            const fade = leafFade instanceof Uint16Array ? k => DataUtils.fromHalfFloat(leafFade[k]) : k => leafFade[k];
            // A distant leaf can span an entire porch even with every
            // corner clear. Check the triangles as the cards shrink.
            if (leafFade && (side || (level === 2 && [18001, 18018, 18019, 18123, 18125, 18126, 376, 2369, 3841, 6279, 6727, 993, 3049, 3778, 3870, 5764, 4340, 4298, 3860, 6609, 5987, 4186].includes(row)))) {
              const frame = side ?? front;
              const bounds = boxes.map(([l, r, s, t, h, bottom = 0]) =>
                new Box3(new Vector3(l, s, bottom), new Vector3(r, t, h)));
              const leaf = new Triangle();
              for (const fraction of [0, .25, .5, .75, 1]) {
                const vertex = (point, j) => {
                  const shift = level === 0 || fade(4 * j + 3) ? fraction : 0;
                  const x = pos[3 * j] - shift * fade(4 * j) - frame.X;
                  const y = shift * fade(4 * j + 2) - pos[3 * j + 2] - frame.Y;
                  const h = pos[3 * j + 1] - shift * fade(4 * j + 1) + lift;
                  point.set(x * frame.u + y * frame.v, y * frame.u - x * frame.v, h);
                };
                for (let k = 0; k < ix.length; k += 3) {
                  vertex(leaf.a, ix[k]);
                  vertex(leaf.b, ix[k + 1]);
                  vertex(leaf.c, ix[k + 2]);
                  if (bounds.some(box => box.intersectsTriangle(leaf))) return true;
                }
              }
            }
            for (let p = 0, k = 0; p < pos.length; p += 3, k += 4) {
              if (intersects(pos[p], -pos[p+2], pos[p+1] + lift)) return true;
              if (leafFade && (level === 0 || fade(k+3)) &&
                  intersects(pos[p]-fade(k), fade(k+2)-pos[p+2], pos[p+1]-fade(k+1)+lift)) return true;
            }
          }
          return false;
        }
        for (const level of [0, 1, 2]) assert.ok(!conflict(fitted, level), "tree " + i + " at level " + level);
        if (i === 33640) {
          const single = auburnTree(i, point, source, new Map([[row,b]]), true);
          assert.equal(single.variant, "holworthy-" + row);
          assert.deepEqual(single.facade, row === 18125 ? facade.slice(2) : facade.slice(0,2));
          for (const level of [0, 1, 2]) assert.ok(!conflict(single, level));
        }
        if (i === 52727 || i === 55401 || i === 51536) {
          const other = withPhotos(i);
          const original = i === 51536 ? [[.840524, -.541774, 16.46, 47]] :
            i === 52727 ? [[-.613204, -.789925, 23.56, 36.8]] : [[-.88598, .463724, 14.92, 36.8]];
          assert.deepEqual(other.facade, original);
          assert.equal(auburnTree(i, point, other, new Map(), true), other);
          assert.equal(auburnTree(i, point, other, byRow, false), other);
          assert.ok(conflict(other, 0));
          const both = auburnTree(i, point, other, byRow, true);
          assert.deepEqual(both.facade, i === 51536 ? [...facade, ...original] : [...original, ...facade]);
          assert.equal(both.variant, i === 51536 ? "prince-pair" : i === 52727 ? "erie-hamilton" : "amory-inman");
          assert.deepEqual(other.facade, original);
          assert.equal(auburnTree(i, point, both, byRow, true), both);
          for (const level of [0, 1, 2]) assert.ok(!conflict(both, level), "shared tree at level " + level);
          for (const stale of [{ variant: "other" }, { seed: 1 }, { near: [] },
            { facade: [original[0].with(2, 23)] }, { facade: [...original, ...original] }]) {
            const edited = { ...other, ...stale };
            assert.equal(auburnTree(i, point, edited, byRow, true), edited);
          }
        }
        const plain = auburnTree(i, point, source, byRow, false);
        assert.equal(plain, source);
        assert.ok(conflict(plain, [3340, 56483, 53831, 34032].includes(i) ? 2 : 0), "original conflict " + i);
        assert.ok(!conflict(auburnTree(i, point, source, byRow, true), 0), "second visit " + i);
        continue;
      }
      if (i === 52824) {
        // 348 Franklin and the existing garden fit on the other side.
        const other = withPhotos(i);
        const both = auburnTree(i, point, other, byRow, true);
        assert.deepEqual(other.facade, [[-.992527, .122029, 13.57, 50.8]]);
        assert.deepEqual(both.facade, other.facade);
        assert.deepEqual(both.near, fitted.near);
        assert.equal(auburnTree(i, point, other, new Map(), true), other);
        assert.equal(auburnTree(i, point, other, byRow, false), other);
      }
      assert.equal(fitted.variant, limits ? "auburn-court" : "rear-courts");
      if (row === 2811 && (i === 40761 || i === 40763)) {
        assert.deepEqual(fitted.row, source.row.with(2, i === 40761 ? 22 : 21));
      } else if (row === 2823) {
        assert.equal(source.row[2], 8);
        assert.deepEqual(fitted.row, source.row.with(2, i === 40770 ? 22 : 25.5));
      } else assert.equal(fitted.row, source.row);
      assert.equal(fitted.seed, source.seed);
      assert.deepEqual(source.near, limits);
      assert.deepEqual(fitted.near.slice(8), limits ? limits.slice(8) : Array(8).fill(0));
      const spread = source.row.length < 17 ?
        shapeSize(source.row,source.seed).spread.map(r => Math.ceil(2*r)) : source.row.slice(3,11);
      assert.ok(fitted.near.slice(0, 8).every((v,k) => v <= (limits ?? spread)[k]));
      assert.equal(auburnTree(i, point, source, byRow, false), source);
      assert.equal(auburnTree(i, point, source, new Map(), true), source);
      assert.equal(auburnTree(i, point.with(0, 0), source, byRow, true), source);
      const stale = { ...source, near: fitted.near.with(0, 0) };
      assert.equal(auburnTree(i, point, stale, byRow, true), stale);
      const resized = { ...source, row: source.row.with(1, source.row[1] + 1) };
      assert.equal(auburnTree(i, point, resized, byRow, true), resized);
      const X = point[0] / 10, Y = point[1] / 10, lift = terrain.elevationAt(X, Y) - floor;
      function hits(shape, level) {
        const limbs = mesh(), sprays = mesh();
        addTree(limbs, sprays, toItem(X, -Y, shape), level);
        const [east, north, rise] = shape.lean ?? [0, 0, 1];
        for (const { pos } of [limbs, sprays])
          for (let j = 0; j < pos.length; j += 3) {
            const t = Math.min(1, Math.max(0, pos[j + 1] / rise));
            if (intersects(pos[j] + t * east, -pos[j + 2] + t * north, pos[j + 1] + lift)) return true;
          }
        return false;
      }
      assert.ok(hits(source, 0), "confirm original conflict " + i);
      const levels = [1169, 2811, 2823, 4405, 4579, 5577, 5536, 5600, 5452, 5753, 5903, 5654].includes(row) ? [0, 1, 2] : [0, 1];
      for (const level of levels) assert.ok(!hits(fitted, level), "tree " + i + " at level " + level);
      assert.ok(hits(source, 0), "districts off must restore " + i);
      assert.ok(!hits(auburnTree(i, point, source, byRow, true), 0), "second visit " + i);
    }
  }
});

function checkBacking(n, near, faces) {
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
}

test("The Amory court has two independent window bands across a stepped gable", () => {
  const row = 6609;
  const { study, display, roof, faces, frames } = sites.get(row);
  closedShell(display);
  assert.equal(study.address, undefined);
  assert.equal(study.keepAutomatic, true);
  assert.match(exteriorSource(row, study).url, /item\/5618$/);
  assert.equal(study.courtHeight, 13.54);
  const close = trace(row), front = frames[0];
  assert.equal(close.sign.length, 0);
  assert.equal(close.glass.length, 33);
  checkBacking(row, close, faces);
  const measured = close.glass.filter(({ f }) => f.front || f.base > 0);
  // Sills in feet above the common seat. The two raised walls begin
  // at different heights and are neither transoms nor roof lights.
  assert.deepEqual(measured.map(({ f, args: [, y] }) => +(f.base + y).toFixed(3)),
    [15.368, 15.368, 8.825, 23.615, 23.615, 22.819, 22.819]);
  for (const [dist, mobile] of [[55, true], [290, false], [355, true]]) {
    const street = trace(row, dist, mobile);
    assert.deepEqual(street.glass.map(p => p.args), close.glass.map(p => p.args));
  }
  // On both returns the upper plane overhangs the lower one.
  // Sample above and below the step without hitting the vertical edge.
  for (const [x, y, expected] of [
    [-14, 5, 21.11], [-14, 18, 21.33], [-3, 15, 25.35], [-3, 16, 22.05],
    [20, 23, 24.99], [21, 23, 21.22], [17, 4, 22.67],
  ]) {
    const u = -8.4365 - x, d = 21.07035 - y;
    const a = front.X + front.u * u - front.v * d;
    const b = front.Y + front.v * u + front.u * d;
    const z = Math.max(...roof.map(t => roofHeight(a, b, t)));
    assert.ok(Math.abs(z - expected) < .05, "Amory roof at " + [x, y] + " got " + z);
  }
  // No projections down the tight end toward 6693. It keeps its own
  // roof detail. The picture of the front building belongs to 6588.
  for (const parts of [close.box, close.glass, close.column]) {
    assert.ok(!parts.some(({ f }) => f.bearing > 25 && f.bearing < 27 && f.w > 20));
  }
  for (const other of [6588, 6537, 6601, 6693]) assert.ok(!sites.has(other));
});

test("The rear Broadway house wraps one door and six sidelights around the court", () => {
  const row = 5987;
  const { b, study, display, faces } = sites.get(row);
  closedShell(display);
  assert.equal(study.keepAutomatic, true);
  assert.equal(study.roof, 0x564d4c);
  assert.equal(study.address, undefined);
  assert.match(exteriorSource(row, study).url, /item\/10612$/);
  assert.deepEqual(b[5], [[54, 100]]);
  assert.ok(!sites.has(6036));
  const near = trace(row);
  assert.equal(near.glass.length, 58);
  const frames = near.glass.map(({ f, args: [x, y, d, w, h, , , a = 0] }) => {
    // Take the normal of each turned pane back to its own support
    // plane, then intersect all four corners with actual wall triangles.
    const u = f.u * Math.cos(a) - f.v * Math.sin(a);
    const v = f.u * Math.sin(a) + f.v * Math.cos(a);
    const X = f.X + f.u * x + f.v * d - 0.169 * v;
    const Y = f.Y + f.v * x - f.u * d + 0.169 * u;
    return { f: { X, Y, u, v, base: 0 }, args: [0, y, 0, w, h] };
  });
  checkBacking(row, { glass: frames }, faces);
  const fan = near.glass.filter(({ args }) => args[1] === 7.739);
  assert.equal(fan.length, 7);
  for (const [i, { args: [x, , d, , , , , turn] }] of fan.entries()) {
    if (i) assert.ok(turn > fan[i - 1].args[7]);
    const group = near.glass.filter(g => g.args[0] === x && g.args[2] === d && g.args[7] === turn);
    assert.equal(group.length, i === 3 ? 2 : 3);
    assert.equal(group.some(g => g.args[5] === 3), i === 3);
  }
  for (const dist of [92, 235, 324])
    assert.deepEqual(trace(row, dist, true).glass.map(g => g.args), near.glass.map(g => g.args));
});

test("The Broadway canopy stands clear and the terrace steps out beyond the garden wall", () => {
  const { display, size, frames: [front] } = sites.get(5987);
  const triangles = [];
  for (let i = 0; i < display.index.length; i += 3) {
    triangles.push([0, 1, 2].map(k => {
      const j = 3 * display.index[i + k];
      return [display.vertices[j], display.vertices[j + 1], display.vertices[j + 2] - size.base];
    }));
  }
  function range(x, d) {
    const X = front.X + front.u * x - front.v * d, Y = front.Y + front.v * x + front.u * d;
    const hits = triangles.map(t => roofHeight(X, Y, t)).filter(Number.isFinite);
    return hits.length ? [Math.min(...hits), Math.max(...hits)].map(h => +h.toFixed(3)) : [];
  }
  // Coordinates from the straight front, in feet. A ray under the
  // projecting upper corner should pass through air before the soffit.
  assert.deepEqual(range(-5, 0.21), [10.061, 23.65]);
  assert.deepEqual(range(-5, 4), [0, 23.65]);
  assert.deepEqual(range(-14, 10), [0, 10.99]);
  assert.deepEqual(range(-21, 26.8), [0, 14.66]);
  assert.deepEqual(range(-7, 32), [0, 26.38]);
  assert.deepEqual(range(5, 41.7), [13.742, 14.66]);
  assert.deepEqual(range(5, 43.4), []);
  assert.deepEqual(range(13, 43.4), [13.742, 14.66]);
});

test("The Broadway garden landing and six rises meet the surveyed stair", () => {
  const row = 5987;
  const { b, frames: [front] } = sites.get(row);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const { box, apron } = trace(row, 52, true, grade);
  const steps = box.filter(({ args: [, , , w, h] }) => w === 3.846 && h === 0.119);
  const y = box.find(({ args }) => args[3] === 30.512).args;
  assert.equal(steps.length, 5);
  const [ax, ay, bx, by, cx, cy, dx, dy] = b.entryFeatures.steps[0];
  const at = (x, z) => [front.X + x * front.u + z * front.v, front.Y + x * front.v - z * front.u];
  const closeTo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.045;
  let h = y[1] + y[4];
  for (const [i, { args: [x, bottom, z, , thickness] }] of steps.entries()) {
    const rise = h - bottom - thickness;
    assert.ok(rise > 0.54 && rise < 0.65);
    h = bottom + thickness;
    if (!i) assert.ok(closeTo(at(x, z + 0.452), [(cx + dx) / 20, (cy + dy) / 20]));
    if (i === 4) {
      const toe = at(x, z - 0.452);
      assert.ok(closeTo(toe, [(ax + bx) / 20, (ay + by) / 20]));
      assert.ok(Math.abs(h - grade(...toe) - 0.182 - rise) < 0.001);
    }
  }
  assert.deepEqual(apron.map(a => a.args[3]), ["brick", "stripe"]);
});

test("At 9 Decatur the upper floor clears the parking bay and the entry sits under three sloped lights", () => {
  const row = 4186;
  const { study, display, size, roof, faces, frames: [door] } = sites.get(row);
  closedShell(display);
  assert.equal(study.name, "9 Decatur Street");
  assert.equal(study.keepAutomatic, true);
  assert.match(exteriorSource(row, study).url, /9-Decatur-St-/);
  assert.equal(study.courtHeight, 9.4);
  for (const other of [4166, 227]) assert.ok(!sites.has(other));
  const near = trace(row);
  const lights = near.glass.filter(({ args }) => args[8]);
  const upright = near.glass.filter(({ args }) => !args[8]);
  assert.equal(lights.length, 3);
  assert.equal(upright.length, 23);
  checkBacking(row, { glass: upright }, faces);
  for (const [dist, mobile] of [[74, true], [275, false], [308, true]]) {
    assert.deepEqual(trace(row, dist, mobile).glass.map(g => g.args), near.glass.map(g => g.args));
  }
  for (const { f, args: [x, y, d, w, h, , , , lean] } of lights) {
    assert.ok(lean < 0);
    for (const t of [0, 0.5, 1]) for (const end of [-0.5, 0.5]) {
      const X = f.X + (x + end * w) * f.u + (d + t * lean) * f.v;
      const Y = f.Y + (x + end * w) * f.v - (d + t * lean) * f.u;
      const top = Math.max(...roof.map(tri => roofHeight(X, Y, tri)));
      assert.ok(Math.abs(f.base + y + t * h - top - 0.239) < 0.01);
    }
  }
  // Probe both sides of the shell. The left strip and the inset
  // landing have raised underside faces. The entrance wall meets grade.
  const triangles = [];
  for (let i = 0; i < display.index.length; i += 3) {
    triangles.push([0, 1, 2].map(k => {
      const j = 3 * display.index[i + k];
      return [display.vertices[j], display.vertices[j + 1], display.vertices[j + 2] - size.base];
    }));
  }
  for (const [x, depth, floor, top] of [
    [-7, -5, 13.19, 25.28], [-4, -22, 13.19, 25.28], [5, 2, 13.95, 15.504],
    [6, -1, 0, 16.353], [4, -19, 0, 34.31], [15, -19, 0, 25.63],
  ]) {
    const X = door.X + door.u * x + door.v * depth, Y = door.Y + door.v * x - door.u * depth;
    const hits = triangles.map(tri => roofHeight(X, Y, tri)).filter(Number.isFinite);
    assert.ok(Math.abs(Math.min(...hits) - floor) < 0.01, "underside " + [x, depth, hits]);
    assert.ok(Math.abs(Math.max(...hits) - top) < 0.01, "roof " + [x, depth, hits]);
  }
});

test("The five Decatur risers follow the paving to the landing beside the planting bed", () => {
  const row = 4186;
  const { b, frames: [front] } = sites.get(row);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const { box, apron } = trace(row, 44, true, grade);
  const treads = box.filter(({ f, args }) => f.front && args[4] === 0.092);
  assert.equal(treads.length, 5);
  const at = (u, d) => [front.X + front.u * u + front.v * d, front.Y + front.v * u - front.u * d];
  let h = grade(...at(0.19, 2.224)) + 0.357, prev = -1;
  for (const { args: [x, y, , , thickness] } of treads) {
    const top = y + thickness;
    assert.ok(x > prev && top - h > 0.55 && top - h < 0.65);
    h = top;
    prev = x;
  }
  assert.equal(h, 3.49);
  const bed = apron.find(({ args }) => args[3] === "bed").args[0];
  const shrubs = courts.get(row).shrubs;
  assert.equal(shrubs.length, 6);
  for (const [X, Y, width] of shrubs) {
    const u = (X - front.X) * front.u + (Y - front.Y) * front.v;
    const d = (X - front.X) * front.v - (Y - front.Y) * front.u;
    for (const [du, dd] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      assert.ok(inside(u + du * width / 2, d + dd * width / 2, bed));
    }
  }
  assert.ok(!apron.some(({ args }) => args[0].some(([, d]) => d > 9.4)));
});

test("382 Franklin keeps the Soden gable, the angled high light and the open balcony", () => {
  const { b, study, frames, display, roof } = sites.get(376);
  const front = frames[0], close = trace(376), { glass } = close;
  assert.equal(exteriorSource(376, study).url, "https://cdash.cambridgema.gov/s/cdash/item/96235");
  assert.match(study.exteriorNote, /Too few first returns/);
  assert.equal(districtStudy(b.with(3, [b[3][0].slice(1)])), undefined);
  assert.ok(!sites.has(4924) && !sites.has(4938));
  assert.deepEqual(glass.filter(g => g.f.front).map(g => g.args.slice(0, 2)),
    [[5.98, 6.49], [5.98, 13.82], [12.83, 6.49], [12.83, 13.82]]);
  const lights = glass.filter(({ args }) => args[3] < 1);
  assert.equal(lights.length, 2);
  const [a, b2] = lights.map(g => g.f.bearing).sort((v, w) => v - w);
  assert.ok(Math.abs(a - 314.32) < .02 && Math.abs(b2 - 352.65) < .02);
  assert.ok(lights.every(({ f, args }) => Math.abs(f.base + args[1] - 16.42) < .12));
  const [balcony] = close.box.filter(({ args: [, , , , h, d] }) => h === .48 && d > 5);
  assert.ok(Math.abs(balcony.args[1] + .48 - 10.824) < .005);
  // Survey feet west and south. Check each pitch, including the
  // opening below the porch roof and both ends of the upper light.
  for (const [x, y, expected] of [
    [-9, 8, 19.683], [-8, -3, 17.942], [-1, -3, 20.313], [-4, -9, 19.293],
    [1.3, 1, 22.013], [4.3, 1, 24.068], [7.37, -3, 20.086], [7, -12.1, 12.781],
  ]) {
    const u = 13.68 - y, d = x + 10.36;
    const X = front.X + front.u * u - front.v * d;
    const Y = front.Y + front.v * u + front.u * d;
    const h = Math.max(...roof.map(t => roofHeight(X, Y, t)));
    assert.ok(Math.abs(h - expected) < .02, "Franklin roof at " + [x, y] + " got " + h);
  }
  // The actual south lot line runs obliquely past the extended gable.
  // A vertex or plant on the next parcel would have nonpositive margin.
  const margin = (X, Y) => Y + 4250.5 - (X - 994.9) * 65 / 585;
  for (let i = 0; i < display.vertices.length; i += 3)
    assert.ok(margin(display.vertices[i], display.vertices[i + 1]) > .84);
  for (const [X, Y, w] of courts.get(376).shrubs) {
    const u = (X - front.X) * front.u + (Y - front.Y) * front.v;
    const d = (X - front.X) * front.v - (Y - front.Y) * front.u;
    assert.ok(d > w / 2 && u + w / 2 < front.w && margin(X, Y) > w / 2);
  }
});

test("The two building notes lead to separate records on the shared parcels", () => {
  const front = sites.get(5452), rear = sites.get(4405);
  assert.equal(front.study.address, "334 Broadway");
  assert.equal(exteriorSource(5452, front.study).url, "https://cdash.cambridgema.gov/s/cdash/item/10532");
  assert.equal(rear.study.address, undefined);
  assert.match(exteriorSource(4405, rear.study).url, /11perrystbza223906documents1\.pdf#page=15$/);
  for (const { b } of [front, rear]) assert.equal(exteriorSource(b[4], districtStudy(b, false)), undefined);
});

function closedShell(display) {
  const edges = new Set();
  for (let i = 0; i < display.index.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = display.index[i+j], c = display.index[i+(j+1)%3];
    assert.ok(!edges.has(a+"/"+c));
    edges.add(a+"/"+c);
  }
  for (const e of edges) assert.ok(edges.has(e.split("/").reverse().join("/")));
}

test("Three Holworthy entrances keep their two footprints, raised corners and distinct permit references", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  for (const [row, id, lots, record, panes, sections, stairs] of [
    [18126, "279-35", [[8793,96.6252],[10897,3.3748]], 290017, 51,
      [[1,11,23.05], [22,.68,-Infinity], [22,2.22,23.05], [35,26,33.68], [41,2,23.05]],
      [[-12.295,6.47,4.02,6], [29.285,4.91,4.28,4], [-21.15,-6.24,3.68,7]]],
    [18125, "279-41", [[10897,100]], 1145216, 37,
      [[1,2,25.13], [14,8,36.58], [14,31,25.13], [26,8,15.14], [26,27,-Infinity]],
      [[13.24,3.79,4.31,7]]],
  ]) {
    const { b, study, display, roof, faces, frames } = sites.get(row);
    assert.equal(b[0], id);
    assert.deepEqual(b[5], lots);
    assert.equal(districtStudy(b, false), undefined);
    assert.ok(exteriorSource(row, study).url.endsWith("id=" + record));
    assert.match(study.exteriorNote, /predates/);
    if (row === 18125) assert.match(study.exteriorNote, /active permit/);
    closedShell(display);
    for (const changed of [b.with(0, "279-32"), b.with(1, 26), b.with(2, "OUTBLDG"),
      b.with(3, [[b[3][0][0].with(0, -105798)]]), b.with(4, row === 18125 ? 18126 : 18125),
      b.with(5, [[10897, 99]]), b.with(6, ["survey"])]) {
      assert.equal(districtStudy(changed), undefined);
      assert.equal(study.fittedFallback(changed), undefined);
    }
    const [X,Y,x,y] = b[3][0][0].map(t => t / 10);
    const w = Math.hypot(x-X, y-Y), u = (x-X)/w, v = (y-Y)/w;
    for (const [s, d, target] of sections) {
      const top = Math.max(...roof.map(t => roofHeight(X+u*s+v*d, Y+v*s-u*d, t)));
      assert.ok(top === target || Math.abs(top-target) < .001, [row,s,d,top]);
    }
    const base = buildingSite(b, terrain, streets).base;
    const rise = (x, y) => terrain.elevationAt(x, y) - base;
    assert.equal(frames.filter(f => f.front).length, 1);
    for (const view of [trace(row, 30, false, rise), trace(row, 212, true, rise)]) {
      assert.equal(view.glass.length, panes);
      assert.deepEqual(view.sign.map(({args}) => args[5]), [row === 18125 ? "8" : "4"]);
      // Undo each quarter turn and standoff, then check the four
      // corners and center against the triangulated wall behind it.
      const glass = view.glass.map(({ f, args: [x, y, d, w, h, , , turn] }) => {
        const c = Math.cos(turn), s = Math.sin(turn);
        const a = x - .29*s, t = d - .29*c;
        return { f: { X: f.X+f.u*a+f.v*t, Y: f.Y+f.v*a-f.u*t, base: 0,
          u: f.u*c-f.v*s, v: f.v*c+f.u*s }, args: [0,y,.29,w,h] };
      });
      checkBacking(row, { glass }, faces);
      for (const [x, d, top, n] of stairs) {
        const treads = view.box.filter(({args: [a,,z,,h]}) =>
          h === .096 && Math.abs(row === 18126 ? a-x : z-d) < .001);
        assert.equal(treads.length, n-1);
        const floor = treads[0].f.rise(x,d) + .39, step = (top-floor)/n;
        assert.ok(step > .4 && step < .63);
        for (const [j, {args}] of treads.entries())
          assert.ok(Math.abs(args[1]+.096-floor-step*(j+1)) < .001);
      }
    }
  }
});

test("The terrace paving meets sidewalk 752 and the return at the steps of 8", () => {
  const { apron, gravel } = trace(18126);
  const [{ f, args: [way] }] = apron.filter(g => g.args[3] === "asphalt");
  const [a,b] = unpack(streets.walks[752][0]).slice(9,11);
  const at = (r,[x,d]) => [r.X+r.u*x+r.v*d, r.Y+r.v*x-r.u*d];
  for (const p of way.slice(1,3)) {
    const [x,y] = at(f,p);
    const t = (y-a[1])/(b[1]-a[1]);
    assert.ok(t > 0 && t < 1 && Math.abs(x-a[0]-t*(b[0]-a[0])) < .02);
  }
  const join = apron.find(g => g.args[0].some(p => p[0] === way[3][0] && p[1] === way[3][1]) &&
    g.args[3] !== "asphalt");
  const [x,y] = at(f,join.args[0][1]);
  const [end] = trace(18125).apron;
  const [u,v] = at(end.f,end.args[0][2]);
  assert.ok(Math.hypot(x-u,y-v) < .02);
  assert.equal(gravel.length,2);
});

test("The two houses at 85 Griswold share one address but have different roof cuts", () => {
  const lot = P[10177];
  assert.deepEqual(lot.slice(0, 3), ["85 Griswold St", "267B-204", "F_749067_2968528"]);
  for (const [row, id, peak, pid, sections] of [
    [18001, "55-14", 33.21, 207574, [
      [6, 10.86, 33.21], [14, 21.72, 30.46], [32, 18, 24.04],
      [32, 24, 24.04], [39, 6, 13.22], [8, 23, -Infinity],
    ]],
    [18000, "55-15", 33.29, 207575, [
      [18, 1, 30.755], [13, 10.96, 33.29], [16, 13, 24.04],
      [17, 24, 14.26], [40, 13, 23.21], [26, 23, -Infinity],
    ]],
  ]) {
    const { b, study, display, roof } = sites.get(row);
    assert.equal(b[0], id);
    assert.deepEqual(b[5], [[10177, 100]]);
    assert.equal(b.address, lot[0]);
    assert.equal(study.address, undefined);
    assert.equal(districtStudy(b), study);
    assert.equal(districtStudy(b, false), undefined);
    assert.equal(districtHeight(b), peak);
    assert.equal(exteriorSource(row, study).url, "https://www.cambridgema.gov/propertydatabase/" + pid);
    assert.match(study.exteriorNote, /photograph/);
    assert.match(study.exteriorNote, /predates/);
    closedShell(display);
    for (const changed of [b.with(0, "55-12"), b.with(1, 25.9), b.with(2, "OUTBLDG"),
      b.with(3, [[b[3][0][0].with(0, -118930)]]), b.with(4, row === 18001 ? 18000 : 18001),
      b.with(5, [[10177, 99]]), b.with(6, ["survey"])]) {
      assert.equal(districtStudy(changed), undefined);
      assert.equal(study.fittedFallback(changed), undefined);
    }
    const [X,Y,x,y] = b[3][0][0].map(t => t / 10);
    const w = Math.hypot(x-X, y-Y), u = (x-X)/w, v = (y-Y)/w;
    for (const [s, d, target] of sections) {
      const top = Math.max(...roof.map(t => roofHeight(X+u*s+v*d, Y+v*s-u*d, t)));
      assert.ok(top === target || Math.abs(top-target) < .001, [row, s, d, top]);
    }
  }
});

test("Griswold keeps the awnings, entrance lettering, terrace and unequal stair flights on their own walls", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  for (const [row, count, name, stairs] of [
    [18001, 40, "Unit 1", [[18.95,9.48,4.17,7], [7.21,8.81,3.86,7]]],
    [18000, 36, "Unit 2", [[5.18,6.24,2.47,4], [2.34,9.08,4.19,7]]],
  ]) {
    const { b, faces } = sites.get(row);
    const base = buildingSite(b, terrain, streets).base;
    const rise = (x, y) => terrain.elevationAt(x, y) - base;
    for (const view of [trace(row, 30, false, rise), trace(row, 212, true, rise)]) {
      checkBacking(row, view, faces);
      assert.equal(view.glass.length, count);
      for (const [i, { f, args: [x, y, , w, h] }] of view.glass.entries()) {
        for (const other of view.glass.slice(0, i)) {
          if (other.f !== f) continue;
          const [u,v,,a,c] = other.args;
          assert.ok(Math.abs(u-x) >= (w+a)/2 || v+c <= y || y+h <= v);
        }
      }
      assert.equal(view.glass.filter(({ args }) => args[8] === -.49).length, row === 18001 ? 2 : 0);
      if (row === 18000) {
        const high = view.glass.filter(({ f, args }) => Math.abs(f.w - 13.19) < .001 && args[1] > 24);
        assert.equal(high.length, 3);
        const bay = view.glass.filter(({ f }) => Math.abs(f.base - 2.99) < .001);
        assert.equal(bay.length, 2);
      }
      for (const [x,d,top,n] of stairs) {
        const treads = view.box.filter(({ args }) => args[0] === x && args[4] === .104);
        assert.equal(treads.length, n - 1);
        const floor = treads[0].f.rise(x,d) + .39, step = (top - floor) / n;
        assert.ok(step > .39 && step < .64);
        for (const [j, { args }] of treads.entries())
          assert.ok(Math.abs(args[1] + .104 - floor - step * (j + 1)) < .001);
      }
      assert.deepEqual(view.sign.map(({ args }) => args[5]), view.glass[0].f.fine ? ["85", name] : []);
      const beds = view.apron.filter(({ args }) => args[3] === "bed");
      const { shrubs } = courts.get(row);
      assert.equal(shrubs.length, row === 18001 ? 4 : 9);
      for (const [X,Y,width] of shrubs) {
        assert.ok(beds.some(({ f, args: [ring] }) => {
          const a = X - f.X, b = Y - f.Y;
          const x = a * f.u + b * f.v, d = a * f.v - b * f.u;
          return [[1,0],[0,1],[-1,0],[0,-1]].every(([u,v]) =>
            inside(x + u*width/2, d + v*width/2, ring));
        }), "Griswold planting " + [X,Y]);
      }
    }
  }
});

test("11 Hubbard retains the original gable outside the dated court drawing", () => {
  const { b, study, display, frames: [f], roof } = sites.get(18123);
  assert.equal(b[0], "107-34");
  assert.equal(P[9609][1], "202-30");
  assert.deepEqual(b[5], [[9609, 100]]);
  assert.equal(study.address, "11 Hubbard Avenue");
  const front = B.find(h => h[4] === 18122);
  assert.equal(front[0], "107-35");
  assert.deepEqual(front[5], b[5]);
  assert.equal(districtStudy(front), undefined);
  assert.equal(districtStudy(b), study);
  assert.equal(districtStudy(b, false), undefined);
  assert.equal(fittedPeak(b), 32.45);
  assert.equal(needsFittedRoof(b), false);
  assert.equal(needsFittedRoof(b, true), true);
  assert.equal(fittedPeak(b, true), 35.4);
  assert.match(exteriorSource(18123, study).url, /1159835$/);
  assert.match(study.exteriorNote, /11 behind 13/);
  assert.match(study.exteriorNote, /predates/);
  for (const changed of [b.with(0, front[0]), b.with(1, 20), b.with(2, "OUTBLDG"),
    b.with(3, [[b[3][0][0].with(0, -37515)]]), b.with(4, 18122),
    b.with(5, [[9609, 99]]), b.with(6, ["survey"])]) {
    assert.equal(districtStudy(changed), undefined);
    assert.equal(study.fittedFallback(changed), undefined);
  }
  closedShell(display);
  assert.ok(f.front && Math.abs(f.w - 37.05) < .001);
  const peak = (s, d) => Math.max(...roof.map(t => roofHeight(
    f.X + f.u * (41.85 - s) - f.v * d, f.Y + f.v * (41.85 - s) + f.u * d, t)));
  // The upper terrace is open at the northwest corner. The projecting
  // dining windows have their own lower lid on the garden side.
  for (const [s, d, top] of [[2, 1, 32.45], [35, 11, 32.45], [35, 13, 22.42],
    [31, 19, 32.45], [10, 25.1, 22.56]]) assert.ok(Math.abs(peak(s,d) - top) < .001);
  assert.equal(peak(21, 25.1), -Infinity);
});

test("11 Hubbard has a side door, three rises and a separate low entrance on the patio", () => {
  const row = 18123, { b, faces } = sites.get(row);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const rise = (x, y) => terrain.elevationAt(x,y) - base;
  for (const view of [trace(row, 28, false, rise), trace(row, 212, true, rise)]) {
    checkBacking(row, view, faces);
    assert.equal(view.glass.length, 61);
    for (const [i, { f, args: [x, y, , w, h] }] of view.glass.entries()) {
      for (const other of view.glass.slice(0, i)) {
        if (other.f !== f) continue;
        const [u,v,,a,c] = other.args;
        assert.ok(Math.abs(u-x) >= (w+a)/2 || v+c <= y || y+h <= v);
      }
    }
    const side = view.glass.filter(({ f }) => !f.base && Math.abs(f.w - 9.5) < .01);
    const patio = view.glass.filter(({ f, args: [,y] }) => Math.abs(f.w - 15.14) < .01 && y < 3);
    const sliders = view.glass.filter(({ f }) => Math.abs(f.base - 22.42) < .01);
    assert.equal(side.length, 3);
    assert.equal(patio.length, 2);
    assert.equal(sliders.length, 4);
    const steps = view.box.filter(({ args: [,,,w,h] }) => h === .11 && w > 4.8);
    assert.equal(steps.length, 2);
    const [{ f, args: [x,y] }, { args: [,z] }] = steps;
    const first = y + .11 - (f.rise(x, 11.44) + .39);
    assert.ok(first > .48 && first < .63);
    assert.ok(Math.abs(first - (z-y)) < 1e-5 && Math.abs(first - (2.37-z-.11)) < 1e-5);
    if (f.fine) assert.deepEqual(view.sign.map(({ args }) => args[5]), ["11"]);
    const beds = view.apron.filter(({args}) => args[3] === "bed");
    assert.equal(beds.length, 2);
    const { shrubs } = courts.get(row);
    assert.equal(shrubs.length, 8);
    for (const [X, Y, width] of shrubs) {
      assert.ok(beds.some(({ f: wall, args: [path] }) => {
        const u = (X - wall.X) * wall.u + (Y - wall.Y) * wall.v;
        const d = (X - wall.X) * wall.v - (Y - wall.Y) * wall.u;
        return [[1,0],[0,1],[-1,0],[0,-1]].every(([du,dd]) =>
          inside(u + du * width/2, d + dd * width/2, path));
      }));
    }
  }
});

test("The two Thingvalla permits keep separate gables and preserve both earlier roof estimates", () => {
  for (const [row, id, number, peak, ordinary, width] of [
    [18018, "311-12", 8, 33.1875, 30.6, 10.16],
    [18019, "311-16", 10, 32.6425, 27.2, 5.99],
  ]) {
    const { b, display, study, frames } = sites.get(row);
    assert.equal(b[0], id);
    assert.deepEqual(b[5], [[7743, 100]]);
    assert.equal(P[7743][1], "255-13");
    assert.equal(b.address, "8 Thingvalla Ave");
    assert.equal(study.address, number + " Thingvalla Avenue");
    assert.equal(districtStudy(b), study);
    assert.equal(districtStudy(b, false), undefined);
    assert.equal(districtHeight(b), peak);
    assert.equal(needsFittedRoof(b), false);
    assert.equal(needsFittedRoof(b, true), true);
    assert.equal(fittedPeak(b, true), ordinary);
    assert.match(exteriorSource(row, study).url, /sp404_applnvol2_20240827\.pdf#page=10$/);
    assert.match(study.exteriorNote, /predates/);
    assert.ok(frames[0].front && Math.abs(frames[0].w - width) < .001);
    closedShell(display);
    assert.ok(Math.abs(dimensions(display).h - peak) < .0001);
    for (const changed of [b.with(0, "311-29"), b.with(1, 33), b.with(3, [[b[3][0][0].with(0, -109530)]]),
      b.with(4, row === 18018 ? 18019 : 18018), b.with(5, [[7743, 99]]), b.with(6, ["survey"])]) {
      assert.equal(districtStudy(changed), undefined);
      assert.equal(study.fittedFallback(changed), undefined);
    }
  }
  // The transverse roof at 10 spans the eastern recess in the plan
  // outline. Its two valleys meet the asymmetric entry gable.
  const { frames: [f], roof } = sites.get(18019);
  const top = (x, d) => {
    const u = 15.31 - x;
    const east = f.X + f.u*u - f.v*d, north = f.Y + f.v*u + f.u*d;
    return Math.max(...roof.map(t => roofHeight(east, north, t)));
  };
  for (const [x,d,h] of [[3.13,1.1,24.97], [14.31,11.1,24.97], [14.31,15.1,25.72],
    [28.88,14.1,24.97], [28.88,24.33,32.6425], [1.05,34.56,24.97]]) {
    assert.ok(Math.abs(top(x, d) - h) < .001, [x,d,top(x,d)]);
  }
  assert.equal(top(28.88, 10), -Infinity);
});

test("Thingvalla retains the four driveway sashes, terrace sliders and number in the recess", () => {
  for (const [row, count] of [[18018,44], [18019,33]]) {
    const { b, faces } = sites.get(row);
    const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
    const base = buildingSite(b, terrain, streets).base;
    for (const view of [trace(row, 35, false, (a,d) => terrain.elevationAt(a,d) - base), trace(row, 206, true)]) {
      checkBacking(row, view, faces);
      assert.equal(view.glass.length, count);
      for (const [i, { f, args: [x, y, , w, h] }] of view.glass.entries()) {
        for (const other of view.glass.slice(0, i)) {
          if (other.f !== f) continue;
          const [a, b, , s, t] = other.args;
          assert.ok(Math.abs(a-x) >= (w+s)/2 || b+t <= y || y+h <= b);
        }
      }
      const lights = view.glass.filter(({ f, args: [,y] }) => row === 18018
        ? Math.abs(f.w - 22.34) < .001 && y > 7 && y < 8
        : Math.abs(f.w - 28.5333) < .001 && y > 4 && y < 5);
      assert.equal(lights.length, 4);
      assert.equal(view.box.filter(({ args }) => args[4] === .099).length, row === 18018 ? 10 : 11);
      if (!view.glass[0].f.fine) continue;
      assert.deepEqual(view.sign.map(({ args }) => args[5]), row === 18018 ? [] : ["10"]);
      for (const { f, args: [x,y,d,w,h,,color] } of view.box) {
        if (h !== .099 || color !== 0xb1a698) continue;
        assert.ok(w > .84 && y + h > f.rise(x,d) + .39);
      }
    }
  }
});

test("Jefferson Park keeps the ten-corner footprint, low roofs and raised stair bay separate", () => {
  const { b, study, frames, display, roof } = sites.get(18014);
  assert.equal(b[0], "59-53");
  assert.deepEqual(b[5], [[60, 100]]);
  assert.equal(P[60][1], "268A-53");
  assert.equal(b.address, "268 Rindge Ave");
  assert.equal(study.address, undefined);
  assert.equal(b[1], null);
  assert.equal(b[6], null);
  assert.equal(districtStudy(b), study);
  assert.equal(districtStudy(b, false), undefined);
  assert.equal(districtHeight(b), 46);
  assert.equal(needsFittedRoof(b), false);
  assert.equal(needsFittedRoof(b, true), true);
  assert.equal(fittedPeak(b, true), 86.6);
  assert.match(exteriorSource(18014, study).url, /revisedpart4updated\.pdf#page=19$/);
  assert.match(study.exteriorNote, /predates/);
  for (const changed of [b.with(0, "59-49"), b.with(1, 46), b.with(3, [[b[3][0][0].with(2, -64227)]]),
    b.with(4, 17943), b.with(5, [[60, 99]]), b.with(6, ["2026-12-23"])]) {
    assert.equal(districtStudy(changed), undefined);
    assert.equal(study.fittedFallback(changed), undefined);
  }
  closedShell(display);
  const ring = unpack(b[3][0][0]);
  assert.equal(ring.length, 10);
  for (const [x,y] of ring) assert.ok(frames.some(f => !f.base && Math.hypot(f.X-x, f.Y-y) < .001));
  const front = frames[0];
  assert.ok(front.front && Math.abs(front.w - 140.574) < .001);
  const top = (east, south) => {
    const a = front.w - east;
    const x = front.X + front.u*a - front.v*south, y = front.Y + front.v*a + front.u*south;
    return Math.max(...roof.map(t => roofHeight(x, y, t)));
  };
  for (const [x, y, height] of [[80,24,42.115], [8,104,42.115], [25,138,42.115], [0,135,12.83],
    [120,60,12.26], [87,60,41.62], [63,119,41.25]]) assert.ok(Math.abs(top(x,y) - height) < .001);
  assert.equal(top(63,108), -Infinity);
  const bay = frames.find(f => Math.abs(f.w - 15.76) < .001 && f.base);
  assert.equal(bay.base, 12.42);
});

test("Building 5 retains the divided lights, door leaves and corner transoms at both ranges", () => {
  const { faces } = sites.get(18014);
  for (const view of [trace(18014), trace(18014, 206, true)]) {
    checkBacking(18014, view, faces);
    const panes = view.glass;
    assert.equal(panes.length, 442);
    assert.deepEqual([0,2,3,5].map(k => panes.filter(({ args }) => args[5] === k).length), [345,41,8,48]);
    const hall = panes.filter(({ f }) => Math.abs(f.w - 81.62) < .01);
    assert.equal(hall.length, 40);
    assert.equal(hall.filter(({ args }) => args[5] === 5).length, 21);
    for (let i = 0; i < panes.length; i++) {
      const { f, args: [x,y,,w,h] } = panes[i];
      for (let j = 0; j < i; j++) {
        if (panes[j].f !== f) continue;
        const [a,b,,s,t] = panes[j].args;
        assert.ok(Math.abs(a-x) >= (w+s)/2 || b+t <= y || y+h <= b, "overlap at " + [f.bearing,x,y]);
      }
    }
  }
});

test("Building 5 thresholds sit on local grades and all four long pads reach the road edges", () => {
  const { b } = sites.get(18014);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(18014, 35, false, (x,y) => terrain.elevationAt(x,y) - base);
  const sills = near.box.filter(({ args }) => args[5] === 1.05);
  assert.equal(sills.length, 9);
  for (const { f, args: [x,y,,w,h] } of sills) for (const edge of [x-w/2,x+w/2]) {
    const step = y + h - f.rise(edge, 1.005) - .36;
    assert.ok(step > .06 && step < .16, step);
  }
  const curbs = near.apron.filter(({ f, args: [ring] }) => ring[2][1] > 15 && Math.abs(f.w-81.62) > .01);
  assert.equal(curbs.length, 4);
  for (const { f, args: [ring] } of curbs) for (const [x,d] of ring.slice(2)) {
    const road = z => [924,962].some(i => insidePolygon(streets.roads[i],
      10*(f.X + f.u*x + f.v*z), 10*(f.Y + f.v*x - f.u*z)));
    assert.ok(!road(d) && road(d+.01), [f.bearing, x, d]);
  }
  const racks = near.column.filter(({ args }) => args[3] === .168);
  assert.equal(racks.length, 4);
  assert.ok(racks.every(({ args: [x] }) => x < 20));
  const beds = near.apron.filter(({ args }) => args[3] === "bed");
  assert.equal(beds.length, 2);
  for (const [X,Y,w] of courts.get(18014).shrubs) {
    assert.ok(beds.some(({ f, args: [ring] }) => {
      const x = (X-f.X)*f.u + (Y-f.Y)*f.v, d = (X-f.X)*f.v - (Y-f.Y)*f.u;
      return inside(x,d,ring) && d-w/2 > .55 && (x+w/2 < 43.53 || x-w/2 > 51.51);
    }));
  }
});

test("Clifton turns three equal boxes around one center and lights the eight exposed corners", () => {
  const { study, frames, shape, display, faces, roof } = sites.get(2979);
  assert.equal(study.address, "19 Clifton Street");
  assert.equal(study.keepAutomatic, true);
  assert.ok(!sites.has(13025) && !sites.has(13002));
  assert.equal(display.index, shape.index);
  assert.equal(frames.length, 12);
  const xy = (f, x, d) => [f.X + x * f.u + d * f.v, f.Y + x * f.v - d * f.u];
  const tops = [10.73, 19.81, 29.86];
  for (const [i, top] of tops.entries()) {
    const side = frames.filter(f => Math.abs(f.base + f.h - top) < .001);
    assert.deepEqual(side.map(f => Math.round(f.w)).sort(), [16,16,22,22]);
    for (const f of side) {
      const [x,y] = xy(f, f.w / 2, f.w > 20 ? -8 : -11);
      assert.ok(Math.hypot(x + 6494.602, y - 5915.352) < .001);
      const a = (f.bearing - 254.25 - 15 * i) / 90;
      assert.ok(Math.abs(a - Math.round(a)) < .001);
    }
  }
  for (const near of [trace(2979), trace(2979, 196, true)]) {
    assert.equal(near.glass.length, 4);
    assert.equal(near.clearGlass.length, 2);
    checkBacking(2979, { glass: [...near.glass, ...near.clearGlass] }, faces);
    const panes = near.form.filter(({ args }) => args[2] === 0x6b858e);
    assert.equal(panes.length, 8);
    assert.equal(new Set(panes.map(e => e.f)).size, 8);
    const lids = near.form.filter(({ args }) => args[2] === 0x859aa2);
    assert.equal(lids.length, 1);
    for (const { f, args: [path, offset, , plane] } of [...panes, ...lids]) {
      assert.equal(plane, "plan");
      for (const [u, h, d] of path) {
        const [x, y] = xy(f, u, d + offset);
        // A third-floor corner can overhang the first-floor light a
        // storey above it. Only the next box could seal the light shut.
        const adjacent = roof.map(t => roofHeight(x, y, t)).filter(z => z <= f.base + f.h + 11);
        const below = Math.max(...adjacent);
        assert.ok(Math.abs(below - f.base - f.h) < .001);
        assert.ok(h + f.base > below && h + f.base < below + 1);
      }
    }
  }
});

test("Clifton entrance and high sash meet the eight marked corners in the 2021 view", () => {
  // Pinhole projection of the 1024 x 768 image. The independent controls
  // are the corners and vertical edges of the three boxes, not the frames.
  function pixel(f, x, h, d) {
    const a = f.X + 6494.822 + x * f.u + d * f.v, b = f.Y - 5915.052 + x * f.v - d * f.u;
    const z = f.base + h;
    const depth = .6822982 * a + .68785463 * b + .2476392 * z + 39.8940674;
    return [(1015.87615 * a - 295.185313 * b + 88.492105 * z + 19794.6664) / depth,
      (395.971669 * a + 455.328934 * b - 805.086064 * z + 30255.8796) / depth];
  }
  const { box } = trace(2979);
  for (const [bearing, points] of [
    [254.25, [[492,510], [569,502], [582,712], [499,711]]],
    [284.25, [[363,68], [392,28], [393,145], [364,178]]],
  ]) {
    const { f, args: [x, y, z, w, h, d] } = box.find(({ f, args }) =>
      Math.abs(f.bearing - bearing) < .01 && args[4] > 4 && args[3] > 3);
    for (const [i, [u, v]] of points.entries()) {
      const [p, q] = pixel(f, x + (i === 0 || i === 3 ? -w : w) / 2, y + (i < 2 ? h : 0), z + d / 2);
      assert.ok(Math.hypot(u - p, v - q) < 2.5, [bearing, i, p, q].join());
    }
  }
});

test("The Clifton view and both approaches stay on the lot and the walker can return to Clifton Street", () => {
  const { b, study } = sites.get(2979);
  const lot = P[b[5][0][0]];
  assert.equal(lot[1], "193-220");
  const withinLot = (x, y) => lot[8].some(ring => insidePolygon(ring, 10 * x, 10 * y));
  const [x, y, a, c] = study.courtView;
  assert.ok(withinLot(x, y));
  const walls = createWalls(B), nav = createNavigator(streets.paths);
  const street = nav.sample(nav.nearest(x, y, { dx: a - x, dy: c - y }));
  assert.equal(street.name, "Clifton St");
  const distance = Math.hypot(street.x - x, street.y - y);
  assert.equal(rejoin(walls, courtFoot(study.courtView), street, distance).foot, null);
  for (const { f, args: [path] } of trace(2979).apron) {
    for (const [u, d] of path) {
      assert.ok(withinLot(f.X + f.u * u + f.v * d, f.Y + f.v * u - f.u * d));
    }
  }
});

test("Clifton boardwalk reaches the steps and both flights meet their finished surfaces", () => {
  const { b } = sites.get(2979);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const { box, apron, clearGlass } = trace(2979, 32, false, grade);
  for (const { f, args: [x] } of clearGlass) {
    const d = f.front ? 6.04 : 5.32;
    const pad = apron.find(p => p.f === f && inside(x, d, p.args[0]));
    assert.ok(pad);
    assert.equal(pad.args[3], f.front ? "inlay" : undefined);
    const foot = grade(f.X + x * f.u + d * f.v, f.Y + x * f.v - d * f.u) + (f.front ? .403 : .357);
    const treads = box.filter(t => t.f === f && t.args[4] === .091).reverse();
    assert.equal(treads.length, 3);
    const rise = ((f.front ? 2.49 : 2.57) - foot) / 4;
    assert.ok(rise > .3 && rise < .7);
    for (const [i, { args }] of treads.entries())
      assert.ok(Math.abs(args[1] + args[4] + f.base - foot - rise * (i + 1)) < .001);
  }
});

test("The rear houses at Allston and Elm keep their separate bays, entrances and end walls", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const coords = (f, x, d) => [f.X + f.u * x + f.v * d, f.Y + f.v * x - f.u * d];
  for (const [row, name, count, stations] of [
    [3841, "145 Allston Street", 17, [
      // Opposed slopes, shallow wing, back shed, three-sided bay.
      [14.69, 21.74, 28.28], [7.87, 4.74, 28.05], [-6.15, 24.02, 12.27],
      [7.19, 31.24, 20.92], [15.19, -1.62, 12.2],
    ]],
    [6279, "185½ Elm Street", 14, [
      [9.46, 6.66, 23.72], [30.35, 12.82, 23.56], [16.12, -2.6, 11.89],
    ]],
  ]) {
    const { b, display, faces, frames: [front], roof, study } = sites.get(row);
    closedShell(display);
    assert.equal(study.address, name);
    assert.equal(study.keepAutomatic, true);
    const base = buildingSite(b, terrain, streets).base;
    const grade = (x, y) => terrain.elevationAt(x, y) - base;
    const near = trace(row, 32, false, grade);
    assert.equal(near.glass.length, count);
    checkBacking(row, near, faces);
    for (const [dist, mobile] of [[47, true], [310, true], [325, false]]) {
      const away = trace(row, dist, mobile, grade);
      assert.deepEqual(away.glass.map(g => g.args), near.glass.map(g => g.args));
    }
    for (const [x, d, expected] of stations) {
      const [X, Y] = coords(front, x, -d);
      const top = Math.max(...roof.map(t => roofHeight(X, Y, t)));
      assert.ok(Math.abs(top - expected) < 0.06, row + " roof at " + [x, d] + " got " + top);
    }
    const treads = near.box.filter(({ args }) => args[4] === .091);
    assert.equal(treads.length, 3);
    const along = row === 6279;
    const { f, args: [x, y, z, , h, depth] } = treads.at(-1);
    const step = (depth - .07) / 2 - .034;
    const foot = grade(...coords(f, x + (along ? step : 0), z + (along ? 0 : step))) + .39;
    const rise = y + h - foot;
    assert.ok(rise > .34 && rise < .67, row + " last riser " + rise);
    for (const k of [1, 2]) {
      const a = treads[k - 1].args, b = treads[k].args;
      assert.ok(Math.abs(a[1] - b[1] - rise) < 1e-5);
      assert.ok(along ? b[0] > a[0] && b[2] === a[2] : b[2] > a[2] && b[0] === a[0]);
    }
    if (along) {
      // The shaded return inherits the old estimated centers only.
      // Neither side of the paired sash shares glass with the other.
      const panes = near.glass.filter(({ f }) => f.bearing > 23 && f.bearing < 26);
      assert.deepEqual(panes.map(p => p.args[0]), [7.249, 18.307, 27.895, 30.835, 7.249, 18.307, 27.895, 30.835]);
      assert.equal(near.glass.filter(({ f }) => f.bearing > 105 && f.bearing < 124).length, 0);
      assert.equal(near.glass.filter(({ f }) => f.bearing > 286 && f.bearing < 304).length, 0);
    }
    // Check the full projected widths of the pitched boards as well as
    // their centers. The back of the shed at Allston and both gable ends
    // at Elm have very little room for a projecting sill or fascia.
    const [X, Y] = along ? coords(front, 35.26, 0) : coords(front, 0, -33.74);
    const [u, v] = along ? [-front.u, -front.v] : [front.v, -front.u];
    for (const { f, args: [x, , z, w, h, depth, , tilt = 0, turn = 0] } of near.box) {
      const [a, b] = coords(f, x, z);
      const d = (a - X) * u + (b - Y) * v;
      const across = f.u * u + f.v * v, outward = f.v * u - f.u * v;
      const c = Math.cos(turn), s = Math.sin(turn);
      const width = w * Math.abs(Math.cos(tilt)) + h * Math.abs(Math.sin(tilt));
      const reach = (Math.abs(c * across - s * outward) * width + Math.abs(c * outward + s * across) * depth) / 2;
      assert.ok(d - reach >= -.001 && (!along || d + reach <= 36.611), row + " trim at " + [x, z]);
    }
  }
  assert.match(exteriorSource(3841, sites.get(3841).study).url, /73740$/);
  assert.match(exteriorSource(6279, sites.get(6279).study).url, /92237$/);
  for (const row of [3822, 3832, 3845, 6250, 6264]) assert.ok(!sites.has(row));
});

test("229 Elm has one continuous roof, a three-faced bay and two upper lights at the back", () => {
  const row = 6727;
  const { study, display, roof, faces, frames } = sites.get(row);
  assert.equal(study.keepAutomatic, true);
  assert.equal(study.roof, 0x4b5056);
  const [x, y, a, b] = study.streetView;
  const nav = createNavigator(streets.paths);
  const street = nav.sample(nav.nearest(x, y, { dx: a - x, dy: b - y, maxDist: 4 }));
  assert.equal(street.name, "Elm St");
  assert.ok(Math.hypot(x - street.x, y - street.y) < .02);
  assert.match(exteriorSource(row, study).url, /73053867/);
  closedShell(display);
  const near = trace(row);
  checkBacking(row, near, faces);
  const panes = frames.map(frame => near.glass.filter(({ f }) => f.X === frame.X && f.Y === frame.Y && f.u === frame.u));
  assert.deepEqual(panes.map(group => group.length), [3, 3, 0, 3, 3, 13, 13, 2]);
  const garden = panes.at(-1);
  assert.equal(garden[0].args[0], garden[1].args[0]);
  assert.ok(garden[0].args[1] > 15 && garden[1].args[1] > 24);
  const lights = near.box.filter(({ args }) => args[6] === 0x83b1b8);
  assert.equal(lights.length, 2);
  for (const { f, args: [x, z, d, w, , depth] } of lights) {
    assert.ok(w > depth * 2);
    for (const a of [x - w/2, x + w/2]) for (const t of [d - depth/2, d + depth/2]) {
      const X = f.X + a*f.u + t*f.v, Y = f.Y + a*f.v - t*f.u;
      const top = Math.max(...roof.map(triangle => roofHeight(X, Y, triangle)));
      assert.ok(top > 32.7 && z - top > .32 && z - top < .50);
    }
  }
  // The old low porch area is within the present roof.
  const f = frames[0], X = f.X - 11 * f.u - 53 * f.v, Y = f.Y - 11 * f.v + 53 * f.u;
  assert.ok(Math.max(...roof.map(triangle => roofHeight(X, Y, triangle))) > 33);
  for (const [d, mobile] of [[48, true], [280, true], [530, false]])
    assert.deepEqual(trace(row, d, mobile).glass.map(g => g.args), near.glass.map(g => g.args));
});

test("The separate flights at 229 Elm meet the front walk and the end of drive 1995", () => {
  const { b } = sites.get(6727);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const [, a, b2] = unpack(streets.drives[1995][0]);
  for (const detail of [trace(6727, 35, false, grade), trace(6727, 172, true, grade)]) {
    const [toe, ...strips] = detail.apron;
    assert.ok(toe.f.front && inside(6.28, 7, toe.args[0]));
    assert.equal(strips.length, 3);
    for (const { f, args: [slab] } of strips) {
      for (const [s, t] of [slab[0], slab[3]]) {
        const x = f.X + f.u*s + f.v*t, y = f.Y + f.v*s - f.u*t;
        assert.ok(Math.abs(x - a[0] - (y-a[1]) * (b2[0]-a[0]) / (b2[1]-a[1])) < .01);
      }
    }
    const steps = detail.box.filter(({ args }) => args[4] === .151 && args[3] > 3);
    const risers = detail.box.filter(({ args }) => args[5] === .144 && args[3] > 3);
    assert.equal(steps.length, 2);
    assert.equal(risers.length, 3);
    const { f, args: [x, z, d] } = risers.at(-1);
    const foot = f.rise(x, d) + .403;
    assert.ok(z <= foot && inside(x, d, strips[0].args[0]));
    const levels = [2.507, ...steps.map(({ args: top }) => top[1] + top[4]), foot];
    for (const [i, { args: [, y, , , h] }] of risers.entries()) {
      assert.ok(y <= levels[i + 1] && y + h >= levels[i] - .095);
      assert.ok(levels[i] - levels[i + 1] > .5 && levels[i] - levels[i + 1] < .66);
    }
    const front = detail.box.filter(({ f, args }) => f.front && args[4] === .139);
    assert.equal(front.length, 3);
    const last = front[2].args;
    const rise = last[1] + last[4] - .39 - toe.f.rise(last[0], last[2] + last[5]/2);
    assert.ok(rise > .56 && rise < .72);
  }
});

test("The garden sashes at 321 Elm stay clear across the terrace seam", () => {
  // The two deck heights split a single flat wall. Include trim drawn
  // from either side of the split, in the pane's coordinate system.
  const garden = ({ f }) => Math.abs(f.bearing - 24.46) < .1 && f.w < 7;
  for (const [dist, mobile] of [[35, false], [35, true], [320, false], [320, true]]) {
    const { box, glass } = trace(993, dist, mobile);
    const panes = glass.filter(garden);
    assert.equal(panes.length, 2);
    const trim = box.filter(garden);
    const band = trim.find(({ f, args: [, y, , w] }) => f.w < 3 && w >= f.w && Math.abs(y - 10.361) < .01);
    const top = band.args[1] + band.args[4];
    assert.ok(trim.some(({ f, args: [x, y, , w, h] }) =>
      f.w < 3 && f.w - x < .5 && w > .5 && Math.abs(y - top) < .01 && y + h > 21
    ), "the exposed corner should meet the horizontal band");
    for (const { f, args: [x, y, z, w, h] } of panes) {
      assert.deepEqual([y, w, h], [2.734, 2.267, 4.789]);
      const blockers = trim.filter(({ f: g, args: [a, b, d, width, height, depth] }) => {
        const dx = g.X - f.X, dy = g.Y - f.Y;
        const along = dx * f.u + dy * f.v + a;
        const face = dx * f.v - dy * f.u + d;
        // Inside the casing, above the meeting rail.
        const level = f.base + y + .75 * h - g.base;
        return b < level && level < b + height && face + depth / 2 > z &&
          face - depth / 2 < z + .5 && Math.abs(along - x) < (width + w) / 2 - .15;
      });
      assert.equal(blockers.length, 0, "trim across the upper sash");
    }
  }
});

test("The courtyard gables on Elm and Rice keep their measured pitches and distinct entrances", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const coords = (f, x, d) => [f.X + f.u * x + f.v * d, f.Y + f.v * x - f.u * d];
  for (const [n, label, count, heights, plants] of [
    [993, "321 Elm Street", 18, [34.62, 34.60, 21.24, 12.25], 2],
    [3049, "41 Rice Street", 7, [24.45, 24.57, 12.22], 1],
  ]) {
    const { b, study, display, roof, faces, frames: [front] } = sites.get(n);
    closedShell(display);
    assert.ok(study.keepAutomatic);
    assert.equal(study.address, label);
    const base = buildingSite(b, terrain, streets).base;
    const grade = (x, y) => terrain.elevationAt(x, y) - base;
    const near = trace(n, 35, false, grade);
    assert.equal(near.glass.length, count);
    checkBacking(n, near, faces);
    for (const [distance, mobile] of [[67, true], [300, true], [320, false]]) {
      const away = trace(n, distance, mobile, grade);
      assert.deepEqual(away.glass.map(g => g.args), near.glass.map(g => g.args));
    }
    const stations = n === 993
      ? [[10.31, .18], [10.08, 25.58], [8, 27.85], [9, 32.89]]
      : [[8.75, .17], [9.12, 20.3], [-3.55, 18.57]];
    for (const [j, [x, d]] of stations.entries()) {
      const [a, b] = coords(front, x, -d);
      const h = Math.max(...roof.map(t => roofHeight(a, b, t)));
      assert.ok(Math.abs(h - heights[j]) < .15, "roof at " + n + "/" + j + " " + h);
    }
    const treads = near.box.filter(({ args }) => args[4] === .091);
    const groups = n === 993 ? [1, 2, 3] : [4, 3];
    // First the court entrance, then the garden. At Rice the whole
    // front flight turns through 90 degrees on the landing.
    let cursor = 0;
    for (const [i, steps] of groups.entries()) {
      const run = treads.slice(cursor, cursor + steps);
      cursor += steps;
      const sideways = n === 3049 && !i;
      const { f, args: [x, z, d, , h, depth] } = run.at(-1);
      const edge = (depth - .07) / 2 - .034;
      const foot = grade(...coords(f, x - (sideways ? edge : 0), d + (sideways ? 0 : edge))) + .39;
      const rise = z + h - foot;
      assert.ok(rise > .37 && rise < .69, n + " riser " + i + " " + rise);
      for (let j = 1; j < steps; j++) {
        const a = run[j-1].args, b = run[j].args;
        assert.ok(Math.abs(a[1] - b[1] - rise) < .0001);
        assert.ok(sideways ? b[0] < a[0] && Math.abs(b[2] - a[2]) < .001 : b[2] > a[2]);
      }
    }
    assert.equal(cursor, treads.length);
    const shrubs = courts.get(n).shrubs;
    assert.equal(shrubs.filter(a => a[4] === "upright").length, plants);
    for (const {f, args: [x, , d, w, , depth, , , turn]} of treads) {
      const [a, b] = coords(f, x, d);
      for (const [X, Y, width] of shrubs) {
        const along = Math.abs((X-a)*f.u + (Y-b)*f.v) - (turn ? depth : w)/2;
        const out = Math.abs((X-a)*f.v - (Y-b)*f.u) - (turn ? w : depth)/2;
        assert.ok(Math.hypot(Math.max(0, along), Math.max(0, out)) > width / 2);
      }
    }
  }
  assert.equal(sites.get(993).study.roof, 0x8a776c);
  assert.match(exteriorSource(993, sites.get(993).study).url, /17464/);
  assert.match(exteriorSource(3049, sites.get(3049).study).url, /68734/);
  for (const row of [7487, 7552, 7572, 7585, 13107, 13113, 13123]) assert.ok(!sites.has(row));
});

test("13-B Lancaster has one glazed gable, a hipped cupola and five separate roof lights", () => {
  const { b, study, display, frames, faces, roof } = sites.get(2369);
  assert.equal(b.address, "13 Lancaster St");
  assert.equal(study.address, "13-B Lancaster Street");
  assert.match(exteriorSource(2369, study).url, /item\/186191$/);
  assert.match(study.exteriorNote, /vegetation/);
  assert.ok(!sites.has(11488) && !sites.has(11495));
  closedShell(display);
  const front = frames[0];
  assert.deepEqual(frames.map(f => +f.w.toFixed(1)).sort(), [22.4, 22.4, 24.4, 24.4]);
  const at = (u, d) => [front.X + u * front.u + d * front.v, front.Y + u * front.v - d * front.u];
  const top = (u, d) => Math.max(...roof.map(t => roofHeight(...at(u, d), t)));
  // Coordinates along and out from the door wall. The cap falls on
  // all four sides and the brick stack is on the west slope only.
  for (const [u, d, h] of [[11.2, -12.2, 33.722], [11.2, -9.8, 31.5284],
    [8.8, -12.2, 31.5284], [13.6, -12.2, 31.5284], [11.2, -14.6, 31.5284],
    [1.19, -10.075, 25.692], [21.21, -10.075, 17.65]]) {
    assert.ok(Math.abs(top(u, d) - h) < .035, [u, d, top(u, d)]);
  }
  // On both projecting rakes the underside follows the full pitch.
  const knots = new Map();
  for (let i = 0; i < display.vertices.length; i += 3) {
    const [x, y, z] = display.vertices.slice(i, i + 3);
    const depth = (x - front.X) * front.v - (y - front.Y) * front.u;
    if (Math.abs(depth - 1.48) > .001 && Math.abs(depth + 25.88) > .001) continue;
    const key = x + "/" + y;
    if (!knots.has(key)) knots.set(key, []);
    knots.get(key).push(z);
  }
  assert.equal(knots.size, 6);
  for (const pair of knots.values()) {
    assert.equal(pair.length, 2);
    assert.ok(Math.abs(Math.abs(pair[1] - pair[0]) - .424) < .001);
  }
  for (const near of [trace(2369), trace(2369, 150, true)]) {
    assert.equal(near.glass.length, 5);
    assert.ok(near.glass.every(g => g.f.front));
    checkBacking(2369, near, faces);
    assert.deepEqual(near.glass.map(({ args: [u, z] }) => [+u.toFixed(3), z]),
      [[4.551, 4.556], [8.389, 4.556], [14.011, 4.556], [17.849, 4.556], [11.2, 14.336]]);
    const stops = near.box.filter(({args}) => args[2] === .266 || args[2] === .273);
    assert.equal(stops.length, 5 * (4 + 3));
    const lights = near.form.filter(({ args }) => args[2] === 0x607887);
    assert.equal(lights.length, 5);
    assert.equal(lights.filter(({ args }) => args[0][0][0] < front.w / 2).length, 2);
    for (const { args: [path, offset, , plane] } of near.form) {
      assert.equal(plane, "plan");
      for (const [u, z, d] of path) {
        const lift = z - top(u, d + offset);
        assert.ok(lift > .09 && lift < .221);
      }
    }
  }
});

test("The Lancaster thresholds follow the slope and the apron meets drive 4969 clear of the street house", () => {
  const { b, study } = sites.get(2369);
  const lot = P[b[5][0][0]];
  assert.equal(lot[1], "176-18");
  const within = (x, y) => lot[8].some(ring => insidePolygon(ring, 10 * x, 10 * y));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(2369, 35, false, (x, y) => terrain.elevationAt(x, y) - base);
  const steps = near.box.filter(({ args }) => args[5] === 1.156);
  assert.equal(steps.length, 2);
  for (const { f, args: [u, z, , w, h] } of steps) {
    for (const edge of [u - w / 2, u + w / 2]) {
      const rise = z + h - f.rise(edge, .93) - .36;
      assert.ok(rise > .14 && rise < .52, rise);
    }
  }
  const [{ f, args: [stations, , closed] }] = near.gravel;
  const at = (u, d) => [f.X + u * f.u + d * f.v, f.Y + u * f.v - d * f.u];
  const drive = unpack(streets.drives[4969][0]);
  for (const [u, , d] of stations.slice(0, 5)) {
    assert.ok(inside(...at(u, d), drive));
    assert.ok(!inside(...at(u, d - .03), drive));
  }
  const { decks, steps: stairs } = B.find(b => b[4] === 11488).entryFeatures;
  const other = [...decks, ...stairs].map(unpack);
  for (const [u, d] of stripVertices(stations, closed).points) {
    assert.ok(within(...at(u, d)));
    assert.ok(!other.some(path => inside(...at(u, d), path)));
  }
  const [x, y, a, c] = study.courtView;
  assert.ok(within(x, y));
  const nav = createNavigator(streets.paths);
  const rail = nav.sample(nav.nearest(x, y, { dx: a - x, dy: c - y }));
  assert.equal(rail.name, "Lancaster St");
  const distance = Math.hypot(rail.x - x, rail.y - y);
  assert.equal(rejoin(createWalls(B), courtFoot(study.courtView), rail, distance).foot, null);
});

test("Corcoran Park has a skew ridge and a continuous cross-gable over the center bay", () => {
  const { b, study, display, roof, frames } = sites.get(1275);
  assert.deepEqual(b[5], [[10350, 100]]);
  assert.equal(b.address, "18 Cushing Court");
  assert.equal(study.address, "13 Corcoran Lane");
  assert.match(exteriorSource(1275, study).url, /corcoran-park-modernization/);
  for (const n of [1279, 8403, 8579, 8665]) assert.ok(!sites.has(n));
  closedShell(display);
  const { X, Y, u, v } = frames.find(f => Math.abs(f.w - 13.327) < .01);
  const height = (s, t) => Math.max(...roof.map(p => roofHeight(X + u*s - v*t, Y + v*s + u*t, p)));
  // The rear wall is diagonal. Its right end runs down much farther.
  for (const [s, t, target] of [
    [6, 1, 12.4], [19.42, .1, 19.27], [33, 1, 12.24],
    [19.18, 11.94, 19.42], [3, 19, 14.79], [38, 29.8, 7.89],
  ]) assert.ok(Math.abs(height(s, t) - target) < .08, [s, t, height(s, t)]);
  // No vertical step between the slopes at the short ridge.
  for (const t of [.25, 3, 7.5, 11]) {
    const s = 19.18 + (11.942 - t) * .02318;
    assert.ok(Math.abs(height(s + .02, t) - height(s - .02, t)) < .005);
  }
});

test("Three overhead doors sit on one apron adjoining walk 1402, without house glazing", () => {
  const { b } = sites.get(1275);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const [a, d] = unpack(streets.walks[1402][0]);
  for (const near of [trace(1275, 35, false, grade), trace(1275, 120, true, grade)]) {
    assert.equal(near.glass.length + near.clearGlass.length, 0);
    const doors = near.box.filter(g => g.args[6] === 0xe4e6e7);
    assert.deepEqual(doors.map(g => g.args[3]).sort((a,b) => a-b), [9.723, 9.776, 10.048]);
    assert.deepEqual(near.sign.map(g => g.args[5]), ["CORCORAN", "PARK"]);
    assert.ok(near.sign.every(g => g.f.front && g.f === doors[0].f));
    assert.equal(near.box.filter(g => g.args[6] === 0x7a95aa).length, 1);
    const [{ f, args: [slab] }] = near.apron;
    for (const [s, t] of slab.slice(2)) {
      const x = f.X + f.u*s + f.v*t, y = f.Y + f.v*s - f.u*t;
      assert.ok(Math.abs(x - a[0] - (y-a[1]) * (d[0]-a[0]) / (d[1]-a[1])) < .03);
    }
    for (const { f: bay, args: [x, h, , w, tall] } of doors) {
      assert.ok(Math.abs(h - bay.rise(x, .63) - .489) < .001);
      assert.ok(h + tall > 7.9 && h + tall < 8.1);
      for (const edge of [x - w/2, x + w/2]) {
        const s = (bay.X - f.X)*f.u + (bay.Y - f.Y)*f.v + edge;
        assert.ok(inside(s, .6, slab) && inside(s, 8.4, slab));
      }
    }
  }
});

test("The three Rollins Court gables share a building, with two recesses and six open garden decks", () => {
  const { b, study, faces, display } = sites.get(4316);
  assert.deepEqual(b[5], [[10453, 100]]);
  assert.equal(study.roof, 0x676c6d);
  assert.ok(study.keepAutomatic);
  assert.match(exteriorSource(4316, study).url, /9-Rollins-Ct/);
  closedShell(display);
  const near = trace(4316);
  checkBacking(4316, near, faces);
  assert.equal(near.glass.length, 83);
  assert.deepEqual(trace(4316, 300, true).glass.map(g => g.args), near.glass.map(g => g.args));
  assert.deepEqual(near.sign.map(g => g.args[5]).sort(), ["7", "8", "9"]);
  const rear = near.glass.filter(g => g.f.front);
  assert.equal(rear.length, 24);
  const end = near.glass.filter(g => g.f.base > 19);
  assert.equal(end.length, 12);
  const decks = near.box.filter(g => g.args[6] === 0x988f81);
  assert.deepEqual(decks.map(({ args: a }) => +(a[1] + a[4]).toFixed(3)), [9.586, 18.6, 9.586, 18.6, 9.586, 18.7]);
  const bays = near.box.filter(g => g.args[6] === 0xc6c2ba);
  assert.equal(bays.length, 3 * 16);
  for (const { f } of near.sign) {
    const recess = (bays[0].f.X - f.X) * f.v - (bays[0].f.Y - f.Y) * f.u;
    assert.ok(Math.abs(recess - 3.202) < .002);
  }
  for (const n of [4291, 4293]) assert.ok(!sites.has(n));
});

test("Rollins garden paving meets the three sliders and stays inside the mapped fences", () => {
  const near = trace(4316);
  const patios = near.apron.filter(({ f }) => f.front).map(({ args }) => args[0]);
  const front = sites.get(4316).frames[0];
  for (const { f, args: [x, h] } of near.glass) {
    if (f.front && h < 1) assert.ok(patios.some(ring => inside(x, .08, ring)));
  }
  const fences = streets.perimeters.fences.filter(([id]) => [3515, 5329, 12757, 14782].includes(id));
  assert.equal(fences.length, 4);
  for (const [id, , , path] of fences) {
    const points = unpack(path).map(([x, y]) => [
      (x - front.X) * front.u + (y - front.Y) * front.v,
      (x - front.X) * front.v - (y - front.Y) * front.u,
    ]);
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i];
      for (const [[x, y], , [right, end]] of patios)
        assert.ok(Math.max(a, c) < x - .2 || Math.min(a, c) > right + .2 ||
          Math.max(b, d) < y - .2 || Math.min(b, d) > end + .2, "fence " + id);
    }
  }
});

test("28 and 30 Soden share the arch and flight, with separate leaves and an angled three-sided bay", () => {
  const { b, study, faces, display } = sites.get(4917);
  assert.deepEqual(b[5], [[12414, 100]]);
  assert.equal(study.roof, 0x3f4349);
  assert.ok(study.keepAutomatic);
  assert.match(exteriorSource(4917, study).url, /30-Soden-St/);
  closedShell(display);
  const near = trace(4917);
  checkBacking(4917, near, faces);
  assert.equal(near.glass.length, 43);
  assert.deepEqual(near.glass.filter(g => g.f.front).map(g => g.args[0]), [3.014, 7.026, 5.24, 5.266]);
  assert.deepEqual(near.sign.map(g => g.args[5]), ["2", "8", "3", "0"]);
  const bays = new Set(near.glass.filter(g => g.args[1] === 5.957).map(g => Math.round(g.f.bearing)));
  assert.deepEqual(bays, new Set([37, 84, 127]));
  assert.equal(near.glass.filter(g => g.args[4] === .955).length, 3);
  assert.deepEqual(trace(4917, 300, true).glass.map(g => g.args), near.glass.map(g => g.args));
  for (const level of [-.16, 0, .1]) {
    const edges = trace(4917, 30, false, () => level).box.filter(g => g.args[6] === 0x4a4140);
    assert.equal(edges.length, 3);
    const steps = [level + .39, ...edges.reverse().map(g => g.args[1] + g.args[4]), 2.976];
    for (let i = 1; i < steps.length; i++)
      assert.ok(Math.abs(steps[i] - steps[i - 1] - (steps[4] - steps[0]) / 4) < 1e-6);
  }
  for (const n of [4904, 4913, 4924]) assert.ok(!sites.has(n));
});

test("The corner gate at 147 Webster swings inside, clear of the step and the rest of the mapped fence", () => {
  const { frames: [f] } = sites.get(5693);
  const { path, id } = gates.find(g => g.row === 5693);
  const cut = gateOpenings(new Set([5693]), gates);
  assert.equal(id, 14284);
  assert.equal(cut(id, "WALL", path), undefined);
  assert.equal(cut(id, "FENCE", path.with(0, path[0] + 1)), undefined);
  assert.equal(gateOpenings(new Set([5746]), gates)?.(id, "FENCE", path), undefined);
  const [a, b] = cut(id, "FENCE", path);
  assert.deepEqual(a.slice(0, 2), path.slice(0, 2));
  assert.deepEqual(b.slice(2), path.slice(2));
  const toLocal = (X, Y) => {
    const u = X / 10 - f.X, v = Y / 10 - f.Y;
    return [u * f.u + v * f.v, u * f.v - v * f.u];
  };
  const [hinge, depth] = toLocal(...b);
  const [latch, back] = toLocal(...a.slice(-2));
  const width = Math.hypot(hinge - latch, depth - back);
  const near = trace(5693);
  const rails = near.box.filter(g => g.args[3] === 4.517);
  assert.equal(rails.length, 2);
  const last = Math.max(...near.box.filter(g => g.args[6] === 0xc7bfb2).map(g => g.args[2] + g.args[5] / 2));
  for (const { args: [x, , d, w, , , , , turn] } of rails) {
    const dx = w * Math.cos(turn) / 2, dz = -w * Math.sin(turn) / 2;
    assert.ok(Math.hypot(x - dx - hinge, d - dz - depth) < .02);
    assert.ok(width - w > .3 && width - w < .37);
    assert.ok(d + dz > last + .4 && x + dx > 6.6);
  }
});

test("The corner at 147 Webster keeps the front lights and angled return distinct from 155", () => {
  const { b, faces, frames, study, display } = sites.get(5693);
  assert.equal(study.address, "147 Webster Avenue");
  assert.match(exteriorSource(5693, study).url, /bza815131\.pdf#page=21$/);
  assert.ok(!sites.has(5746));
  assert.equal(districtStudy(B.find(b => b[4] === 5746)), undefined);
  assert.deepEqual(b[5], [[11003, 89.3532]]);
  closedShell(display);
  const near = trace(5693);
  checkBacking(5693, near, faces);
  assert.equal(near.glass.length, 8);
  const lights = near.glass.filter(g => g.f.front).map(g => g.args[0]);
  assert.deepEqual(lights, [2.68, 11.51, 2.725, 11.563, 7.08]);
  assert.ok(Math.abs(frames[1].bearing - 112.6) < .1);
  assert.deepEqual(near.sign.map(g => g.args[5]), ["147"]);
  assert.deepEqual(trace(5693, 310, true).glass.map(g => g.args), near.glass.map(g => g.args));
  for (const level of [-.1, .1]) {
    const steps = trace(5693, 20, false, () => level).box.filter(g => g.args[6] === 0xc7bfb2);
    assert.equal(steps.length, 3);
    let floor = level + .39;
    for (const { args: [, y, , , h] } of steps.reverse()) {
      assert.ok(y + h - floor > .44 && y + h - floor < .59);
      floor = y + h;
    }
    assert.equal(floor, 1.96);
  }
});

test("Three separate Brookline buildings support the glazing, stairs and terraces", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  assert.deepEqual(Object.keys(brookline), ["4132", "4152", "4172"]);
  for (const [n, panes, skylights, rises] of [
    [4132, 19, 3, [6, 6]], [4152, 19, 3, [7, 7]], [4172, 33, 6, [8, 7, 8, 7]],
  ]) {
    const { b, study, frames, display, roof, faces } = sites.get(n);
    assert.equal(study.address, undefined);
    assert.deepEqual(b[5], [[5993, 100]]);
    assert.equal(b.entryFeatures.steps.length, rises.length - (n === 4172 ? 1 : 0));
    closedShell(display);
    const base = buildingSite(b, terrain, streets).base;
    const grade = (x, y) => terrain.elevationAt(x, y) - base;
    const near = trace(n, 25, false, grade);
    assert.equal(near.glass.length, panes);
    assert.equal(near.sign.length, 0);
    checkBacking(n, near, faces);
    const coords = (f, x, d) => [f.X + x*f.u + d*f.v, f.Y + x*f.v - d*f.u];
    const height = (f, x, d) => Math.max(...roof.map(t => roofHeight(...coords(f, x, d), t)));
    assert.equal(near.form.length, skylights);
    for (const { f, args: [corners] } of near.form) {
      for (const [x, z, d] of corners) assert.ok(Math.abs(height(f, x, d) + .399 - z) < .01);
    }
    const landings = near.box.filter(({args: [,,,w,h,d]}) => h === .156 && d > 2 && w > 3);
    assert.equal(landings.length, rises.length);
    const onStep = new Set();
    for (const [i, { f, args: [c, h,, width] }] of landings.entries()) {
      const treads = near.box.filter(g => g.f === f && g.args[4] === .11 && g.args[5] > .58);
      assert.equal(treads.length, rises[i] - 1);
      const top = h + .156, rise = top - treads[0].args[1] - .11;
      assert.ok(rise > .46 && rise < .7);
      for (const [j, {args: [x,y,d,w,,depth]}] of treads.entries()) {
        assert.ok(Math.abs(top - (j+1)*rise - .11 - y) < .0001);
        const [a, b1] = coords(f, x, d);
        // Check the full planted width against the tread, even in the
        // small spaces between the garage and its two different stairs.
        for (const [east, north, diameter] of courts.get(n).shrubs) {
          const dx = east - a, dy = north - b1;
          const side = Math.abs(dx * f.u + dy * f.v) - w / 2;
          const end = Math.abs(dx * f.v - dy * f.u) - depth / 2;
          assert.ok(Math.hypot(Math.max(0, side), Math.max(0, end)) > diameter / 2);
        }
        for (const [k, path] of b.entryFeatures.steps.entries()) {
          if (inside(a, b1, unpack(path))) onStep.add(k);
        }
      }
      const feet = treads.at(-1).args;
      const low = grade(...coords(f, feet[0], feet[2] + (feet[5]-.113)/2 - .051)) + .39;
      assert.ok(Math.abs(low + rise - feet[1] - .11) < .0001);
      // An offset flight is narrower than the glass. The landing spans
      // both the opening panel and the fixed sidelight above it.
      const door = near.glass.filter(g => g.f === f && Math.abs(g.args[1]-top) < .55);
      assert.ok(door.length);
      for (const { args: [x,,,w] } of door) assert.ok(Math.abs(x-c)+w/2 < width/2);
    }
    assert.equal(onStep.size, b.entryFeatures.steps.length);
    for (const distant of [trace(n, 81, true, grade), trace(n, 293, false, grade)]) {
      assert.deepEqual(distant.glass.map(g => g.args), near.glass.map(g => g.args));
      assert.deepEqual(distant.form.map(g => g.args), near.form.map(g => g.args));
    }
    if (n === 4172) {
      // In the left front frame the narrow link has a terrace, a lower
      // rear strip and open space at both ends.
      const z = t => height(frames[0], 25.54, -t-.261);
      assert.equal(z(6), -Infinity);
      assert.ok(z(16) > 11.32 && z(16) < 11.49 && Math.abs(z(29.5) - 10.798) < .01);
      assert.equal(z(32), -Infinity);
    }
  }
});

test("Perry and Pearl keep their front houses separate and the rear glazing on the fitted walls", () => {
  const walls = createWalls(B);
  for (const [row, address, item, glass, screens, parcel, neighbors] of [
    [4298, "8½ Perry Street", 118305, 27, 0, 4468, [4281, 4323, 4304]],
    [3860, "249 Pearl Street", 118114, 36, 3, 7784, [138, 142, 145, 3843, 3857, 3877]],
  ]) {
    const { b, study, display, faces } = sites.get(row);
    assert.equal(study.address, address);
    assert.equal(study.keepAutomatic, true);
    assert.equal(exteriorSource(row, study).url, "https://cdash.cambridgema.gov/s/cdash/item/" + item);
    assert.deepEqual(b[5], [[parcel, 100]]);
    for (const n of neighbors) assert.ok(!sites.has(n));
    closedShell(display);
    const close = trace(row);
    assert.equal(close.glass.length, glass);
    assert.equal(close.clearGlass.length, screens);
    checkBacking(row, { glass: [...close.glass, ...close.clearGlass] }, faces);
    assert.equal(close.sign.length, 0);
    for (const range of [76, 298]) {
      const view = trace(row, range, true);
      assert.deepEqual(view.glass.map(g => g.args), close.glass.map(g => g.args));
      assert.equal(view.clearGlass.length, range < 248 ? screens : 0);
    }
    // The walks turn past another building on the same parcel. Sample
    // each edge all the way to the street, including the narrow bend.
    assert.equal(close.apron.length, 1);
    const [{ f, args: [path] }] = close.apron;
    for (const [i, [x, d]] of path.entries()) {
      const [a, b] = path.at(i - 1), steps = Math.ceil(Math.hypot(x - a, d - b) * 4);
      for (let j = 0; j < steps; j++) {
        const u = a + (x - a) * j / steps, v = b + (d - b) * j / steps;
        assert.ok(!walls.inside(f.X + u * f.u + v * f.v, f.Y + u * f.v - v * f.u),
          "walk under a building at " + [row, u, v]);
      }
    }
  }
  assert.match(sites.get(4298).study.exteriorNote, /8A/);
});

test("Perry’s drip edge spans the short return above the right porch post", () => {
  for (const range of [35, 298]) {
    const cap = trace(4298, range, true).box.filter(
      ({ f, args }) => f.base > 13 && f.base < 15 && args[4] === .105 && args[5] === .543);
    assert.equal(cap.length, 2);
    const spans = cap.map(({ args: [x, , , w, , , , a] }) => {
      const reach = Math.cos(a) * w / 2;
      return [x - reach, x + reach];
    });
    assert.ok(spans[0][0] <= 0 && spans[0][1] >= spans[1][0] && spans[1][1] >= 8.421);
  }
});

test("Both rear flights have four exposed treads followed by the open landing", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  for (const [row, floor, width, board, run, face] of [
    [4298, 3.38, 4.508, .112, 4.124, 4.995],
    [3860, 3.527, 6.219, .113, 2.976, 7.841],
  ]) {
    const site = buildingSite(sites.get(row).b, terrain, streets);
    const grade = (x, y) => terrain.elevationAt(x, y) - site.base;
    const { box } = trace(row, 35, false, grade);
    const treads = box.filter(({ args }) => args[3] === width && args[4] === board);
    assert.equal(treads.length, 4);
    const { f, args: [x] } = treads[0];
    const foot = f.rise(x, face + run) + .39;
    for (const [i, { args: [, y, z, , h] }] of treads.entries()) {
      assert.ok(Math.abs(y + h - (foot + (floor - foot) * (4 - i) / 5)) < 1e-5);
      assert.ok(z > face + i * run / 4 && z < face + (i + 1) * run / 4);
    }
  }
});

test("The two Pearl stacks rise above the membrane, with a separate ledge over the bay", () => {
  const { roof } = sites.get(3860);
  const { box, form } = trace(3860);
  const stacks = box.filter(({ args }) => args[6] === 0x954937);
  assert.equal(stacks.length, 2);
  for (const { f, args: [x, y, d, , h] } of stacks) {
    const top = Math.max(...roof.map(r => roofHeight(f.X + x*f.u + d*f.v, f.Y + x*f.v - d*f.u, r)));
    assert.ok(y - top > .32 && y - top < .39 && y + h - top > 4.9);
  }
  // Only count the top, bottom, ends and two long faces. The thin
  // painted lip is a separate surface in front of the finished edge.
  const rim = form.filter(({ args: [poly, , tone] }) => poly[0][1] > 31 && tone !== 0xb7b3a3);
  assert.equal(rim.length, 26);
  const edges = new Set();
  for (const { args: [path] } of rim) for (const [i, a] of path.entries()) {
    const key = path.at(i-1) + "/" + a;
    assert.ok(!edges.has(key));
    edges.add(key);
  }
  for (const e of edges) assert.ok(edges.has(e.split("/").reverse().join("/")));
});

test("The two Putnam addresses share a porch and one flight behind 510", () => {
  const row = 3778, { b, frames, study, display, faces } = sites.get(row);
  assert.equal(study.address, "512 and 514 Putnam Avenue");
  assert.match(exteriorSource(row, study).url, /item\/117338$/);
  assert.ok(!sites.has(3767) && !sites.has(3770));
  assert.equal(study.keepAutomatic, true);
  closedShell(display);
  const near = trace(row);
  assert.equal(near.glass.length, 38);
  assert.equal(near.clearGlass.length, 10);
  checkBacking(row, { glass: [...near.glass, ...near.clearGlass] }, faces);
  assert.deepEqual(near.glass.filter(g => g.f.front).map(g => g.args[0]), [5.62, 8.874]);
  // Keep a single address range on the lintel. No door-to-unit assignment.
  assert.deepEqual(near.sign.map(g => g.args[5]), ["512–514"]);
  assert.equal(near.apron.length, 1);
  for (const dist of [70, 319]) {
    const view = trace(row, dist, true);
    assert.deepEqual(view.glass.map(g => g.args), near.glass.map(g => g.args));
    assert.equal(view.clearGlass.length, dist < 248 ? 10 : 0);
  }

  assert.equal(b.entryFeatures.steps.length, 1);
  const { X, Y, u, v } = frames[0], path = b.entryFeatures.steps[0];
  const outline = Array.from({ length: path.length / 2 }, (_, i) => {
    const a = path[2*i] / 10 - X, b = path[2*i+1] / 10 - Y;
    return [u*a + v*b, v*a - u*b];
  });
  for (const terrain of [-.16, .375]) {
    const treads = trace(row, 35, false, () => terrain).box.filter(({ args }) => args[3] > 4 && args[4] === .101);
    assert.equal(treads.length, 4);
    const foot = terrain + .39;
    for (const [i, { args: [x, y, d, width, h] }] of treads.entries()) {
      assert.ok(Math.abs(y + h - (foot + (2.705 - foot) * (4 - i) / 5)) < 1e-5);
      // The setback and taper follow the City stair, with a projecting nosing.
      for (const sign of [-1, 1]) assert.ok(inside(x + sign * (width / 2 - .39), d, outline));
    }
  }
  assert.equal(courts.get(row).shrubs.length, 7);
});

test("Hamilton, Otis and Lopez keep every opening on its own wall at both ranges", () => {
  for (const [row, count, address, source] of [
    [3870, 17, "115 and 117 Hamilton Street", /item\/97118$/],
    [5764, 23, "64 Otis Street", /item\/449$/],
    [4340, 43, "35 Lopez Street", /experience\.arcgis\.com/],
  ]) {
    const { b, display, faces, study } = sites.get(row);
    assert.equal(study.address, address);
    assert.match(exteriorSource(row, study).url, source);
    assert.equal(exteriorSource(row, districtStudy(b, false)), undefined);
    closedShell(display);
    const near = trace(row);
    assert.equal(near.glass.length, count);
    checkBacking(row, near, faces);
    const openings = view => view.glass.map(({ f, args }) => [f.X, f.Y, f.base, f.bearing, args]);
    for (const other of [trace(row, 80, true), trace(row, 318, true)]) {
      assert.deepEqual(openings(other), openings(near));
    }
  }
});

test("The Hamilton and Otis flights start at grade and rise to their own porches", () => {
  for (const [row, width, h, level] of [[3870, 4.229, .059, 2.666], [5764, 5.915, .087, 2.52]]) {
    for (const terrain of [-.18, .47]) {
      const foot = terrain + .39; // Illustrated paving above terrain.
      const treads = trace(row, 20, false, () => terrain).box.filter(({ args }) =>
        Math.abs(args[3] - width) < 1e-5 && args[4] === h);
      assert.equal(treads.length, 3);
      treads.sort((a, b) => b.args[2] - a.args[2]);
      for (const [i, { args: [, y] }] of treads.entries()) {
        const expected = foot + (level - foot) * (i + 1) / 4;
        assert.ok(Math.abs(y + h - expected) < .002);
      }
    }
  }
  assert.equal(courts.get(3870).shrubs.length, 7);
});

test("Both ends of the Otis fence clear the full width of the bottom tread", () => {
  const { frames: [f] } = sites.get(5764);
  const { path, id } = gates.find(g => g.row === 5764);
  const [left, right] = gateOpenings(new Set([5764]), gates)(id, "FENCE", path);
  const treads = trace(5764).box.filter(({ args }) => args[4] === .087 && args[3] > 5);
  assert.equal(treads.length, 3);
  const [x, , d, width, , depth] = treads.sort((a, b) => b.args[2] - a.args[2])[0].args;
  for (const [s, a, b] of [[-1, ...left.slice(-2)], [1, ...right.slice(0, 2)]]) {
    const east = a / 10 - f.X, north = b / 10 - f.Y;
    assert.ok((east * f.u + north * f.v - x) * s > width / 2 + .35);
    assert.ok(Math.abs(east * f.v - north * f.u - d) < depth / 2);
  }
});

test("At Lopez only the eight porch heights change and the narrow wall toward 47 stays blank", () => {
  const { shape, display, roof } = sites.get(4340);
  const moved = [];
  assert.equal(display.vertices.length, shape.vertices.length);
  for (let i = 0; i < shape.vertices.length; i++) {
    if (display.vertices[i] === shape.vertices[i]) continue;
    assert.equal(i % 3, 2);
    moved.push((i - 2) / 3);
  }
  assert.deepEqual(moved, [19, 21, 23, 24, 25, 28, 30, 32]);
  assert.equal(display.index.length, shape.index.length + 9);
  const detail = Object.values(trace(4340)).flat();
  assert.ok(detail.every(({ f }) => Math.abs(f.bearing - 308.59) > .1));
  const curbs = trace(4340).box.filter(({ f, args }) => f.front && args[4] === .746);
  assert.equal(curbs.length, 2);
  for (const { f, args: [a, z, d, w, , depth, , tilt] } of curbs) {
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      // Both skylights turn across the pitch. Test the four bottom
      // corners against the original roof, including the uphill end.
      const along = a + i * depth / 2, out = d + j * w * Math.cos(tilt) / 2;
      const x = f.X + along * f.u + out * f.v, y = f.Y + along * f.v - out * f.u;
      const seat = Math.max(...roof.map(t => roofHeight(x, y, t)));
      const gap = z + j * w * Math.sin(tilt) / 2 - seat;
      assert.ok(gap > -.16 && gap < -.12);
    }
  }
});

test("One roof spans the three Prospect gables, passage and lower 19 Tremont court", () => {
  const { b, frames, shape, display, study, roof, faces, size } = sites.get(5600);
  assert.equal(study.address, "188 Prospect Street and 19 Tremont Street");
  assert.deepEqual(b[5], [[7439, 100]]);
  closedShell(display);
  assert.equal(roof.length, 75);
  const { X, Y, u, v } = frames[0];
  const height = (x, y) => Math.max(...roof.map(t => roofHeight(X + x*u - y*v, Y + x*v + y*u, t)));
  for (const [s, h] of [[7.6, 29.71], [39.6, 31.849], [71.7, 29.51]]) {
    assert.ok(Math.abs(height(s, 5) - h) < 0.01);
  }
  for (const x of [7, 45, 69]) assert.ok(height(x, 37) > 29.8);
  for (const x of [2.5, 32, 63, 80]) assert.ok(height(x, 37) < 23.2);
  assert.ok(height(-49, 35) > 30 && height(-49, 36) < 24);
  const near = trace(5600);
  assert.equal(near.glass.length, 99);
  checkBacking(5600, near, faces);
  const isDoor = ({ args }) => args[5] === 3;
  const prospect = near.glass.filter(({ f }) => f.front);
  assert.equal(prospect.filter(isDoor).length, 4);
  assert.equal(prospect.filter(g => g.args[1] > 11).length, 15);
  const side = near.glass.filter(({ f }) => Math.abs(f.w-53.784) < .01);
  assert.deepEqual(side.filter(isDoor).map(g => g.args[0]), [14.036, 19.319, 35.79]);
  assert.equal(side.filter(g => g.args[3] > 8).length, 2);
  const treads = near.box.filter(({ f, args }) => Math.abs(f.w-53.784) < .01 && args[4] === .113);
  assert.equal(treads.length, 4);
  for (const { args: [x] } of side.filter(isDoor)) {
    assert.equal(treads.filter(({ args: [mid, , , w] }) => Math.abs(mid-x) < w/2).length, 2);
  }
  for (const d of [trace(5600, 20, true), trace(5600, 302)])
    assert.deepEqual(d.glass.map(g => g.args), near.glass.map(g => g.args));
  // If the roof signature fails, leave every old wall in place.
  const old = wallPlanes(shape, size, b[7]?.[2], b[8]?.[2], null, () => {});
  for (const {f} of districtFrames(b, old.faces, study, streets)) {
    draw(f, {}, study);
    assert.equal(f.recess, undefined);
  }
});

function checkRecesses(n, near, faces) {
  const sections = new Map();
  for (const { f, args: [x,y,z,w,h] } of near.glass) {
    if (!f.recess) continue;
    if (!sections.has(f)) {
      const cuts = faces.filter(([t]) => t.every(([a,b]) =>
        Math.abs((a-f.X)*f.v-(b-f.Y)*f.u) < .012)).flatMap(face => f.recess(face));
      sections.set(f, cuts.map(([t]) => ({
        d: (t[0][0]-f.X)*f.v - (t[0][1]-f.Y)*f.u,
        path: t.map(([a,b,c]) => [(a-f.X)*f.u + (b-f.Y)*f.v, c-f.base]),
      })));
    }
    for (const s of [x-w/2, x, x+w/2]) for (const a of [y, y+h/2, y+h]) {
      const surfaces = sections.get(f).filter(t => inside(s, a, t.path));
      assert.ok(surfaces.length && surfaces.every(t => z-t.d > .09 && z-t.d < .28),
        n + " unsupported glazing at " + [s, a, z]);
    }
  }
  return sections;
}

test("322 Harvard has two open porches, a side stair and a screened five-sided deck", () => {
  const { b, display, faces, study, frames } = sites.get(5634);
  assert.deepEqual(b[5], [[2769, 100]]);
  assert.equal(study.address, "322 Harvard Street");
  assert.ok(!sites.has(5663));
  closedShell(display);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(5634, 25, false, (x, y) => terrain.elevationAt(x, y) - base);
  assert.equal(near.glass.length, 42);
  checkBacking(5634, near, faces);
  for (const copy of [trace(5634, 81, true), trace(5634, 293)]) {
    assert.deepEqual(copy.glass.map(g => g.args), near.glass.map(g => g.args));
  }
  assert.deepEqual(near.column.filter(g => g.args[3] === .884).map(g => g.args[0]), [.584,14.054,27.46]);
  assert.deepEqual(near.sign.map(g => g.args[5]), ["322"]);
  const [entry] = near.sign;
  assert.equal(entry.f.front, false);
  assert.ok(entry.f.h > 10 && entry.f.h < 11 && frames[0].h < 11);
  const local = (path, f) => Array.from({length:path.length / 2}, (_, i) => {
    const a = path[i*2] / 10 - f.X, d = path[i*2+1] / 10 - f.Y;
    return [a*f.u+d*f.v, a*f.v-d*f.u];
  });
  const steps = local(b.entryFeatures.steps[0], entry.f);
  const treads = near.box.filter(g => g.f === entry.f && g.args[3] === 5.389);
  assert.equal(treads.length, 4);
  const rise = treads[0].args[1] - treads[1].args[1];
  // The centered flight drops about 3.17 feet from the platform.
  // Measure the fifth rise at the edge of the draped path.
  const bottom = treads.at(-1).args;
  const path = entry.f.rise(entry.args[0], 6.328) + .357;
  assert.ok(Math.abs(rise - .633) < .01);
  assert.ok(Math.abs(bottom[1] + bottom[4] - path - rise) < .05);
  for (const [i, {args:[s, z, d]}] of treads.entries()) {
    assert.ok(inside(s, d, steps));
    assert.ok(Math.abs(s - entry.args[0]) < .01);
    assert.ok(Math.abs(z + .142 + rise*(i+1) - 2.135) < .001);
  }
  const deck = near.form.find(g => g.args[0].length === 5);
  const mapped = local(b.entryFeatures.decks[0], deck.f);
  for (const [x, h, d] of deck.args[0]) {
    assert.equal(h, 2.135);
    assert.ok(mapped.some(([a,t]) => Math.hypot(x-a,d-t)<.19));
  }
  assert.equal(near.glass.filter(g => g.f === deck.f && g.args[2] > 1).length, 5);
  assert.equal(near.apron.filter(g => g.f.front).length, 16);
  assert.equal(courts.get(5634).shrubs.length, 8);
});

test("The rear Erie bay keeps its angled cheeks, paired doors and open end porches", () => {
  const { b, display, roof, faces, frames } = sites.get(4078);
  assert.deepEqual(b[5], [[9050, 100]]);
  const study = districtStudy(b);
  assert.deepEqual(study.courtView, [937, -6391, 925, -6402]);
  assert.ok(study.courtHeight > 6 && study.courtHeight < 9);
  assert.equal(districtStudy(b, false), undefined);
  assert.equal(districtStudy(sites.get(4106).b).courtHeight, undefined);
  assert.ok(!sites.has(4098));
  closedShell(display);
  const end = frames.find(f => Math.abs(f.h-34.26)<.01);
  assert.ok(Math.abs(end.w-17.659)<.01);
  // The roof covers the porches. The vertical part underneath is
  // inset, leaving room for all three rails and the open end faces.
  const above = roof.map(t => roofHeight(end.X+end.u*7+end.v*3,end.Y+end.v*7-end.u*3,t)).filter(Number.isFinite);
  assert.ok(above.some(y => Math.abs(y-34.26)<.01));
  assert.ok(Math.max(...above)>36.7);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(4078, 25, false, (a,c) => terrain.elevationAt(a,c) - base);
  const decks = near.box.filter(({args}) => args[5] === 6.377);
  assert.deepEqual(decks.map(({args}) => Math.round((args[1]+args[4])*1000)), [4128,14153,23928]);
  const rails = near.box.filter(({args}) => args[5] === .236 && args[3] > 17);
  assert.deepEqual(rails.map(({args}) => Math.round((args[1]+.142)*1000)), [7458,17434,27385]);
  assert.deepEqual(near.sign.map(({args}) => args[5]), ["212","214"]);
  assert.equal(near.glass.length, 56);
  assert.ok(near.glass.every(({args}) => args[5] === 0));
  for (const bearing of [37.13,86.42,349.7]) {
    const leg = near.glass.filter(({ f }) => Math.abs(f.bearing - bearing)<.015);
    assert.equal(leg.length, 3);
    assert.equal(leg.every(({args})=>args[3]>3),bearing===37.13);
  }
  checkBacking(4078, near, faces);
  for(const d of [trace(4078, 75, true),trace(4078, 250)]) {
    assert.deepEqual(d.glass.map(g => g.args), near.glass.map(g => g.args));
  }
});

test("The Erie duplex keeps two returns, four roof lights and the split terrace", () => {
  const { b, display, roof, faces, frames } = sites.get(4106);
  assert.deepEqual(b[5], [[4351, 100]]);
  assert.ok(!sites.has(4096));
  closedShell(display);

  const terrace = frames.find(f => Math.abs(f.base - 12.935) < .01);
  assert.ok(Math.abs(terrace.w - 23.398) < .01);
  const height = (f, x, z) => Math.max(...roof.map(t =>
    roofHeight(f.X + x*f.u + z*f.v, f.Y + x*f.v - z*f.u, t)));
  // One side checks the break at the half landing. The other checks
  // the return flight and the sitting area facing the shared drive.
  for (const [x, z, h] of [[1, 2, 12.935], [-2, 2, 17.06], [25, -5, 17.06],
    [25, -7, 22.53], [12, -16, 22.53]]) {
    assert.ok(Math.abs(height(terrace, x, z) - h) < .02);
  }

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(4106, 25, false, (a, c) => terrain.elevationAt(a, c) - base);
  const lights = near.box.filter(({ args }) => args[6] === 0x486474);
  assert.equal(lights.length, 4);
  for (const { f, args: [s, y, d, w, h, , , angle, turn] } of lights) {
    assert.equal(turn, Math.PI/2);
    for (const k of [-.5, .5]) {
      const gap = y + h/2 + k*w*Math.sin(angle) - height(f, s, d-k*w*Math.cos(angle));
      assert.ok(Math.abs(gap - .329) < .015);
    }
  }
  const signs = near.sign.map(({ f, args }) => [Math.round(f.bearing), args[5]]);
  assert.deepEqual(signs, [[39, "203"], [219, "205"]]);
  assert.equal(near.glass.length, 48);
  assert.ok(near.glass.every(({args}) => args[5] === 0));
  checkBacking(4106, near, faces);
  const cuts = checkRecesses(4106, near, faces);
  assert.equal(cuts.size, 3);
  assert.equal(near.glass.filter(({args}) => args[2] < -0.9).length, 8);
  const garage = [...cuts.keys()].find(f => f.front);
  assert.ok(cuts.get(garage).some(({ d }) => Math.abs(d + 4.03) < .01));
  const drive = near.apron.find(({ f }) => f === garage).args[0];
  for (const x of [1, 5, 10, 15, 19]) {
    for (const z of [-3.82, -1.9, 0]) assert.ok(inside(x, z, drive));
  }
  const gates = near.box.filter(({ args }) => args[6] === 0x803c31 && args[3] > 8);
  assert.equal(gates.length, 2);
  for (const { f, args: [x, y, z, w, h, d] } of gates) {
    assert.equal(f, garage);
    assert.ok(z - d/2 > -4.03 && y + h < 8);
    assert.ok(inside(x - w/2, z, drive) && inside(x + w/2, z, drive));
  }
});

test("Four Prince Street doors line up with four stair outlines below two roof levels", () => {
  const { b, display, roof, faces, frames } = sites.get(4089);
  assert.deepEqual(b[5], [[5337, 100]]);
  assert.ok(!sites.has(4099));
  closedShell(display);
  const { X, Y, u, v } = frames[0];
  const height = (x, y) => Math.max(...roof.map(t => roofHeight(X + x*u - y*v, Y + x*v + y*u, t)));
  for (const x of [-7, 54]) assert.ok(Math.abs(height(x, 13.29) - 27.06) < .02);
  for (const x of [1, 29, 38]) assert.ok(Math.abs(height(x, 17.715) - 31.358) < .02);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const near = trace(4089, 25, false, (a,c) => terrain.elevationAt(a,c) - base);
  const marks = near.sign.map(({ f, args: [s, , , , , label] }) =>
    [(f.X-X)*u+(f.Y-Y)*v+s, label]).sort(([a], [b]) => a-b);
  assert.deepEqual(marks.map(([,label]) => label), ["24", "26", "28", "30"]);
  for (const [k, x] of [-7.27, 7.92, 32.59, 47.25].entries()) assert.ok(Math.abs(marks[k][0] - x) < .04);
  const straight = near.box.filter(({ f }) => Math.abs(f.bearing - 38.68) < .02);
  for (const { f, args: [a,,,,,,color] } of straight) {
    if (color === 0xffebc4) assert.ok(a > 0 && a < f.w, "lamp outside its wall");
  }
  const lights = straight.filter(({ args }) => args[6] === 0x435763);
  assert.equal(lights.length, 4);
  for (const { args: [s,y,d,w,h,,,angle,turn] } of lights) {
    assert.equal(turn, Math.PI / 2);
    for (const k of [-.5, .5]) {
      const gap = y + h/2 + k*w*Math.sin(angle) - height(s, -d + k*w*Math.cos(angle));
      assert.ok(Math.abs(gap - .317) < .015);
    }
  }
  assert.equal(near.glass.length, 44);
  const cuts = checkRecesses(4089, near, faces);
  assert.equal(cuts.size, 4);
  assert.equal(near.glass.filter(g => g.args[2] < 0).length, 2);
  checkBacking(4089, near, faces);
  // The four storm doors and four sliders face private rooms.
  assert.ok(near.glass.every(g => g.args[5] === 0));
  assert.equal(near.glass.filter(g => g.args[4] > 4).length, 8);
});

test("The openings have backing after recessing both courts and cutting the covered passage", () => {
  const sections = checkRecesses(5600, trace(5600), sites.get(5600).faces);
  // Sighting down the same line from opposite sides. The opening
  // continues below the second floor and a post closes either end.
  const fronts = [...sections.keys()].filter(f => Math.abs(f.w-25.393)<.01 || Math.abs(f.w-24.201)<.01);
  assert.equal(fronts.length, 2);
  for (const f of fronts) {
    const s = f.w > 25 ? 4.014 : 26.664-4.014;
    const hit = (x,z) => sections.get(f).some(t => inside(x,z,t.path));
    assert.ok(!hit(s,5) && hit(s,12));
    assert.ok(hit(s-1.438,5) && hit(s+1.438,5));
  }
});

test("17 Tremont has a columned entry on the street and two open bays on the court", () => {
  const { b, frames, faces, display, study, roof } = sites.get(5536);
  const near = trace(5536);
  closedShell(display);
  assert.equal(study.address, "17 Tremont Street");
  assert.deepEqual(b[5], [[7439, 100]]);
  assert.equal(near.glass.length, 57);
  checkBacking(5536, near, faces);
  const doors = near.glass.filter(g => g.args[5] === 3);
  assert.deepEqual(doors.map(g => g.args[0]), [20.619, 25.749]);
  assert.deepEqual(near.column.filter(({args: a}) => a[4] === 9.924).map(g => g.args[0]), [17.033, 28.605]);
  assert.equal(near.apron.filter(g => g.args[3] === "brick").length, 3);
  const { X, Y, u, v } = frames[0];
  const steps = b.entryFeatures.steps.map(run => Array.from({length: run.length / 2}, (_, k) => {
    const dx = run[2*k] / 10 - X, dy = run[2*k+1] / 10 - Y;
    return [dx*u + dy*v, dx*v - dy*u];
  }));
  const treads = near.box.filter(g => g.f.front && g.args[4] === 0.104);
  assert.equal(treads.length, 4);
  for (const {args: [s, , d]} of treads)
    for (const door of doors) assert.ok(steps.some(loop => inside(door.args[0], d, loop) && inside(s, d, loop)));
  const flashings = near.box.filter(g => g.f.front && g.args[5] === 2.614);
  assert.equal(flashings.length, 4);
  for (const {args: [s, z, d, w, h, , , turn]} of flashings) {
    for (const k of [-0.45, 0.45]) {
      const t = d - k*w*Math.cos(turn);
      const actual = Math.max(...roof.map(p => roofHeight(X + u*s + v*t, Y + v*s - u*t, p)));
      assert.ok(Math.abs(z + h/2 + k*w*Math.sin(turn) - actual) < 0.11);
    }
  }
  const back = near.glass.filter(g => g.f.recess);
  assert.equal(back.length, 8);
  assert.ok(back.every(g => g.args[1] > 11));
  const f = back[0].f;
  const sections = faces.filter(([t]) => t.every(([x, y]) =>
    Math.abs((x - f.X) * f.v - (y - f.Y) * f.u) < 0.02)).flatMap(t => f.recess(t));
  const through = (s, h) => sections.filter(([t]) =>
    inside(s, h, t.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z]))
  ).map(([[[x, y]]]) => (x - f.X) * f.v - (y - f.Y) * f.u);
  for (const s of [9, 27]) {
    assert.ok(through(s, 3).some(d => Math.abs(d + 17.68) < 0.01));
    assert.ok(through(s, 14).some(d => Math.abs(d) < 0.01));
  }
  assert.ok(through(18.25, 3).some(d => Math.abs(d) < 0.01));
  for (const lod of [trace(5536, 24, true), trace(5536, 291)])
    assert.deepEqual(lod.glass.map(g => g.args), near.glass.map(g => g.args));
});

test("The 190 Prospect cornice overhangs a split stair and a separate lower entrance", () => {
  const { b, faces, display, roof, study, frames } = sites.get(5577);
  assert.equal(study.address, "190 Prospect Street");
  assert.equal(b.entryFeatures.steps.length, 2);
  assert.ok(!sites.has(5489));
  assert.deepEqual(b[5], [[7439,100]]);
  closedShell(display);
  assert.equal(roof.length,10); // Two on top and eight on the underside of the cornice.
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const level = buildingSite(b, terrain, streets).base;
  const grade = (x,y) => terrain.elevationAt(x,y) - level;
  const near = trace(5577, 26, false, grade);
  checkBacking(5577,near,faces);
  assert.deepEqual(near.sign.map(({args}) => args[5]), ["190","190"]);
  assert.equal(near.glass.length,77);
  assert.equal(near.glass.filter(g => g.f.front).length,19);
  const garage = near.glass.filter(g => g.args[5]===5);
  assert.equal(garage.length,8);
  assert.ok(garage.every(g => Math.abs(g.f.bearing-207.54)<.01));
  assert.equal(near.box.filter(({args:a}) => a[1] > 32 && a[4]===1.583).length,8);
  const porch = b.entryFeatures.porches[0], {X,Y,u,v} = frames[0];
  const plan = pairs => Array.from({length:pairs.length/2},(_,k) => {
    const dx = pairs[2*k]/10-X, dy = pairs[2*k+1]/10-Y;
    return [dx*u+dy*v,dx*v-dy*u];
  });
  const deck = plan(porch);
  assert.ok(Math.abs(Math.max(...deck.map(p => p[1]))-6.1)<.08);
  const treads = near.box.filter(({f,args:a}) => f.front && a[4]===.122);
  assert.equal(treads.length,8);
  for (const path of b.entryFeatures.steps) {
    const run=plan(path);
    const flight=treads.filter(({args:a}) => inside(a[0],a[2],run));
    assert.equal(flight.length,4);
    for (let i=1; i<4; i++) {
      const change=flight[i-1].args[1]-flight[i].args[1];
      assert.ok(change>.34 && change<.56);
    }
  }
  for (const lod of [trace(5577,21,true,grade),trace(5577,307,false,grade)])
    assert.deepEqual(lod.glass.map(g => g.args), near.glass.map(g => g.args));
});

test("One stepped building serves the nine even numbers on Mildred Hamilton Place", () => {
  const { b, study, roof, shape, size, display, faces } = sites.get(4579);
  assert.equal(study.address, "2–18 Mildred Hamilton Place");
  assert.deepEqual(b[5], [[8314, 100]]);
  assert.ok(!sites.has(4554) && !sites.has(4591));
  const locations = readFileSync(new URL("../data/addresses.csv", import.meta.url), "utf8").split(/\r?\n/);
  const doors = locations.flatMap(line => {
    const m = /^\d+,(\d+) Mildred Hamilton Pl,126-173,630-11,BUILDING,/.exec(line);
    return m ? [+m[1]] : [];
  });
  assert.deepEqual(doors.sort((a, b) => a - b), [2, 4, 6, 8, 10, 12, 14, 16, 18]);

  // Every edge above the open ground ring has one opposite edge,
  // including the T joints where the measured roof changes height.
  assert.equal(roof.length, 61);
  const edges = new Set();
  const { vertices: v, index } = display;
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = index[i + k], c = index[i + ((k + 1) % 3)];
    const edge = a + "/" + c;
    assert.ok(!edges.has(edge));
    edges.add(edge);
  }
  let open = 0;
  for (const edge of edges) {
    const [i, j] = edge.split("/").map(Number);
    if (edges.has(j + "/" + i)) continue;
    open++;
    for (const a of [i, j]) {
      assert.ok(v[3*a+2] < size.base);
      for (let k = 0; k < 3; k++) assert.equal(v[3*a+k], shape.vertices[3*a+k]);
    }
  }
  assert.equal(open, 45);

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const level = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - level;
  const near = trace(4579, 23, false, grade);
  checkBacking(4579, near, faces);
  assert.equal(near.glass.length, 71);
  assert.deepEqual(near.glass.filter(g => g.f.front).map(g => g.args[3]), [7.39, 4.72, 4.78, 4.6, 7.213, 4.695]);
  const sills = near.box.filter(({ args: a }) => a[4] === 0.527);
  const front = sills.filter(({ f }) => Math.abs(f.bearing - 245) < 2);
  assert.equal(front.length, 8);
  assert.equal(front.filter(({ args }) => args[2] < 0).length, 5);
  assert.equal(front.filter(({ args }) => args[2] > 6).length, 1);
  for (const { f, args: [x, y, d, , h] } of sills) {
    const gradeAtFoot = f.rise(x, d + 0.206) + 0.357;
    assert.ok(Math.abs(y + h - gradeAtFoot - 0.107) < 0.001);
  }
  const lamps = near.box.filter(({ args }) => args[6] === 0xffe3ae);
  assert.equal(lamps.length, sills.length);
  for (const { f, args: [u, v, , width, height] } of lamps) {
    for (const { f: wall, args: [x, y, , w, h] } of near.glass) {
      if (wall !== f || y > v + height + 0.22 || y + h < v - 0.22) continue;
      assert.ok(Math.abs(u - x) > (width + w) / 2 + 0.22);
    }
  }
  // Check the bottom of each equipment sleeve above a garden shed
  // against the high edge of its lean-to, where the turn meets the wall.
  const sleeves = near.box.filter(({ f, args: a }) => f.w > 54 && a[3] === 1.934);
  assert.equal(sleeves.filter(({ args: [x, y] }) => y > 10.66 && y < 11).length, 5);
  const stacks = near.column.filter(({ args: a }) => a[4] > 1);
  assert.equal(stacks.length, 9);
  for (const { f, args: [u, y, d, diameter, height] } of stacks) {
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const i = u + a * diameter / 2, j = d + c * diameter / 2;
      const x = f.X + i * f.u + j * f.v, z = f.Y + i * f.v - j * f.u;
      const seat = Math.max(...roof.map(t => roofHeight(x, z, t)));
      assert.ok(seat > y && seat < y + height);
    }
  }
  const recesses = [...new Set(front.map(g => g.f))].filter(f => f.recess);
  assert.equal(recesses.length, 6);
  for (const f of recesses) {
    const [sill] = front.filter(g => g.f === f);
    const z = sill.args[2] - 0.354;
    const sections = faces.filter(([t]) => t.every(([x, y]) =>
      Math.abs((x - f.X) * f.v - (y - f.Y) * f.u) < 0.02)).flatMap(t => f.recess(t));
    const moved = sections.flatMap(([tri]) => tri.map(([x, y]) => (x - f.X) * f.v - (y - f.Y) * f.u));
    assert.ok(moved.some(r => Math.abs(z - r) < 0.02));
    assert.ok(moved.some(r => Math.abs(r) < 0.02));
  }
  for (const lod of [trace(4579, 19, true, grade), trace(4579, 308, false, grade)]) {
    assert.deepEqual(lod.glass.map(g => g.args), near.glass.map(g => g.args));
    assert.equal(lod.apron.length, near.apron.length);
    assert.ok(lod.box.length < near.box.length);
  }
});

test("4 Mason has one shuttered sash per floor and a recessed dormer facing the drive", () => {
  const { b, study, frames, roof } = sites.get(1169);
  assert.deepEqual(b[5], [[6004, 98.7184], [4033, 0.8173]]);
  assert.equal(study.address, "4 Mason Street");
  assert.equal(exteriorSource(1169, study).url, "https://cdash.cambridgema.gov/s/cdash/item/192065");
  assert.equal(exteriorSource(1169, districtStudy(b, false)), undefined);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const grade = (x, y) => terrain.elevationAt(x, y) - buildingSite(b, terrain, streets).base;
  const front = frames[0], near = trace(1169, 28, false, grade);
  assert.deepEqual(near.glass.filter(g => g.f.front).map(g => g.args.slice(0, 2)), [[12.059, 4.806], [9.01, 13.294]]);
  assert.equal(near.glass.filter(g => g.f.base > 16).length, 6);
  assert.ok(![...near.box, ...near.glass].some(({ f }) => Math.abs(f.bearing - 91.445) < 1));
  // Both the overhang and the strip of lower shingles appear in the
  // scan. At the same plan point there are two upward-facing surfaces.
  const west = frames.find(f => f.w > 32 && f.bearing > 270);
  const heights = roof.map(t => roofHeight(west.X + 14 * west.u - 1.53 * west.v,
    west.Y + 14 * west.v + 1.53 * west.u, t)).filter(Number.isFinite);
  assert.ok(heights.some(h => h > 15 && h < 15.3));
  assert.ok(heights.some(h => h > 19.96 && h < 20.15));
  const treads = near.box.filter(({ f, args: a }) => f.front && a[4] === 0.108);
  assert.equal(treads.length, 5);
  const [x] = treads[0].args;
  const floor = grade(front.X + x * front.u + 4.27 * front.v, front.Y + x * front.v - 4.27 * front.u) + 0.357;
  for (const [i, { args: a }] of treads.entries())
    assert.ok(Math.abs(a[1] + a[4] - floor - (2.496 - floor) * (i + 1) / 5) < 0.001);
  assert.ok(treads[0].args[1] - floor > 0.27);
  assert.equal(near.apron.length, 1);
});

test("102-R Inman has three roof lights and stops at the shared walls of 102-2", () => {
  const { b, study, display, shape, size, frames, roof } = sites.get(778);
  assert.deepEqual(b[5], [[10974, 100]]);
  assert.equal(study.address, "102-R Inman Street");
  assert.equal(exteriorSource(778, study).url, "https://experience.arcgis.com/experience/a787915721824e38bacf603ba05df035");
  assert.ok(!sites.has(16555) && !sites.has(6605));
  const front = frames[0], near = trace(778);
  assert.deepEqual(display.index, shape.index);
  const v = display.vertices;
  for (let i = 0; i < v.length; i += 3) {
    assert.equal(v[i], shape.vertices[i]);
    assert.equal(v[i + 1], shape.vertices[i + 1]);
    if (shape.vertices[i + 2] < size.base + 1) assert.equal(v[i + 2], shape.vertices[i + 2]);
    else {
      const d = (v[i + 1] - front.Y) * front.u - (v[i] - front.X) * front.v;
      assert.ok(Math.abs(v[i + 2] - size.base - (13.335 - 0.0803 * d)) < 0.001);
    }
  }
  const crowns = near.form.filter(({ args }) => args[2] === 0x7c9298);
  assert.equal(crowns.length, 3);
  for (const { f, args: [outline] } of near.form) {
    assert.ok(f.front);
    for (const [u, h, d] of outline) {
      const x = f.X + u * f.u + d * f.v, y = f.Y + u * f.v - d * f.u;
      const rise = h - Math.max(...roof.map(t => roofHeight(x, y, t)));
      assert.ok(Math.abs(rise - 0.485) < 0.001 || Math.abs(rise - 0.72) < 0.001);
    }
  }
  // Contact on the high end spans the last 11.17 feet and wraps
  // around the first 6.22 feet of the long side facing the court.
  for (const { f, args: [x, , , w] } of [...near.box, ...near.glass]) {
    assert.ok(f.front || Math.abs(f.bearing - 298.81) > 1);
    if (f.w > 30) assert.ok(x - w / 2 > 7);
  }
  const side = frames.find(f => f.w > 30);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const rise = (u, d) => terrain.elevationAt(side.X + u*side.u + d*side.v,
    side.Y + u*side.v - d*side.u) - base;
  const boxes = [];
  draw({ ...side, rise, fine: true, dist: 30 }, {
    box: (...args) => boxes.push(args), glass() {},
  }, study);
  const step = boxes.find(([, , , w]) => w === 5.303);
  const threshold = step[1] + step[4];
  for (const u of [9.4, 11.76, 14.12]) {
    const lift = threshold - (rise(u, 0.81) + 0.357);
    assert.ok(lift > 0.12 && lift < 0.21);
  }
});

test("The square entrance tower and the recessed gable belong to 334 Broadway", () => {
  const { b, shape, display, faces, frames } = sites.get(5452);
  assert.deepEqual(b[5], [[12755, 99.6374], [5569, 0.3626]]);
  const near = trace(5452), far = trace(5452, 288, true);
  assert.deepEqual(near.sign.map(s => s.args[5]), ["334"]);
  assert.equal(near.glass.length, 64);
  assert.deepEqual(near.glass.map(s => s.args), far.glass.map(s => s.args));
  checkBacking(5452, near, faces);
  const front = frames[0];
  const depth = f => (f.X - front.X) * front.v - (f.Y - front.Y) * front.u;
  const plane = frames.find(f => Math.abs(f.w - 19.81) < 0.01 && !f.base);
  const dormer = frames.find(f => Math.abs(f.w - 10.16) < 0.01 && f.base > 27);
  assert.ok(Math.abs(depth(plane) + 4.4) < 0.01);
  assert.ok(Math.abs(depth(dormer) - depth(plane) + 0.13) < 0.01);
  const panes = f => near.glass.filter(g => g.f.X === f.X && g.f.Y === f.Y).map(g => +g.args[0].toFixed(3));
  assert.deepEqual(panes(front), [2.3, 6.86, 4.58, 4.58]);
  assert.deepEqual(panes(dormer), [3.4, 5.79]);
  // Check the seams added to the survey at each bay, the gable and
  // the low porch. Each new edge must meet one face in each direction.
  const edges = new Set();
  for (let i = 0; i < display.index.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const u = display.index[i + j], v = display.index[i + (j + 1) % 3];
      if (3 * Math.max(u, v) < shape.vertices.length) continue;
      assert.ok(u !== v && Math.max(u, v) * 3 < display.vertices.length);
      assert.ok(!edges.has(u + "/" + v));
      edges.add(u + "/" + v);
    }
  }
  assert.ok(edges.size > 70);
  for (const e of edges) assert.ok(edges.has(e.split("/").reverse().join("/")), "Broadway seam " + e);
  const [approach] = near.apron;
  const end = approach.args[0].slice(2, 5);
  for (const [x] of end) assert.ok(x > 0.84 && x < 7.51);
});

test("Perry keeps two separate sheds, the lower revised opening and the surveyed approach", () => {
  const { b, display, frames } = sites.get(4405);
  assert.deepEqual(b[5], [[1379, 98.7094], [2885, 1.2906]]);
  assert.equal(display.vertices.length, 82 * 3);
  assert.equal(display.index.length, 160 * 3);
  const near = trace(4405);
  const panes = frame => near.glass.filter(g => g.f.X === frame.X && g.f.Y === frame.Y);
  const rear = frames.find(f => !f.front && f.w > 40);
  const sheds = frames.filter(f => f.base > 18);
  assert.deepEqual(sheds.map(f => panes(f).length), [3, 3]);
  assert.deepEqual(panes(rear).map(({ args }) => args.slice(0, 2)),
    [[19.24,11.68], [42.71,4.06], [18.61,5.69], [24.57,5.69]]);
  assert.equal(panes(frames[0]).length, 22);
  const gaps = [];
  for (const { args: [points, , color, plane] } of near.form) {
    assert.equal(plane, "plan");
    const x = (points[0][0] + points[2][0]) / 2;
    const d = (points[0][2] + points[2][2]) / 2;
    if (color === 0x52687b) gaps.push(Math.floor((x - 1.42) / 3.443));
    // A frame that covers the sheet gives a solid metal roof instead
    // of individual modules. Test the high end of each tilted base.
    const frame = near.box.find(({ args: [a, , b, , h] }) => Math.hypot(a - x, b - d) < 1e-5 && h === 0.164);
    assert.ok(frame);
    const [, y, , , h, , , tilt] = frame.args;
    const edge = y + h / 2 + h / (2 * Math.cos(tilt));
    for (const [, height, z] of points) assert.ok(height + (z - d) * 0.6 > edge + 0.02);
  }
  assert.deepEqual(gaps, [2, 7, 11]);
  const { f, args: [path] } = near.apron.at(-1);
  const drive = unpack(streets.drives[444][0]);
  for (const [i, [u, d]] of path.slice(-3, -1).entries()) {
    const [x, y] = drive.at(-1 - i);
    assert.ok(Math.hypot(f.X + u * f.u + d * f.v - x, f.Y + u * f.v - d * f.u - y) < 0.002);
  }
});

test("299 Columbia keeps the two flights on their own grades and the new low roof on open posts", () => {
  const { b, display, frames, study, roof } = sites.get(5904);
  assert.equal(b[0], "434-22");
  assert.equal(study.address, "299 Columbia Street");
  assert.equal(districtStudy(B.find(b => b[4] === 15881)), undefined);
  assert.equal(display.vertices.length, 30);
  assert.equal(frames.length, 4);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const plan = (f, a, d) => [f.X + a * f.u + d * f.v, f.Y + a * f.v - d * f.u];
  const near = trace(5904, 35, false, grade);
  const court = frames[0], drive = frames.find(f => Math.abs(f.bearing - 202.11) < 0.01);
  assert.ok(Math.abs(drive.w - 30.476) < 0.002);
  const apron = near.apron[0].args[0].map(([u, d]) => plan(court, u, d));
  const [start, corner, end] = unpack(streets.drives[1671][0]).slice(4, 7);
  // Test the full seam. The long side is skewed and the drive sits
  // lower. A narrow overlap keeps the grass hidden at both edges.
  for (const [a, b, tip] of [[start, corner, 0.99], [corner, end, 0.39]]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    for (let t = 0.01; t < tip; t += 0.024) {
      const x = a[0] + dx * t, y = a[1] + dy * t;
      for (const d of [-0.06, 0.06]) assert.ok(inside(x - dy * d / length, y + dx * d / length, apron));
    }
  }
  for (const [wall, head, foot, axis, direction] of [
    [court, 2.39, [2.674, 2.009], 0, -1],
    [drive, 2.31, [17.806, 8.283], 2, 1],
  ]) {
    const steps = near.box.filter(({ f, args: a }) =>
      f.bearing === wall.bearing && a[2] > 1 && a[4] === 0.176).map(o => o.args);
    assert.equal(steps.length, 3);
    const rise = (head - grade(...plan(wall, ...foot)) - 0.357) / 4;
    assert.ok(rise > 0.4 && rise < 0.54);
    for (const [i, s] of steps.entries()) {
      assert.ok(!i || (s[axis] - steps[i - 1][axis]) * direction > 0.91);
      assert.ok(Math.abs(head - s[1] - s[4] - (i + 1) * rise) < 0.001);
    }
  }
  const posts = near.box.filter(({ args: [x, y, d, w, h] }) => d === 6.2 && y === 2.31 && h > 7);
  assert.equal(posts.length, 3);
  const [shade] = near.form.find(({ f }) => f.bearing === drive.bearing).args;
  assert.ok(shade[0][1] > 11.85 && shade[1][1] > 12 && shade[3][1] < 11.02);
  assert.ok(Math.abs(shade[2][2] - 6.7) < 0.02);
  for (const { args: [points] } of near.form.filter(({ f }) => f.front)) {
    for (const [x, h, d] of points) {
      const [u, v] = plan(court, x, d);
      const top = Math.max(...roof.map(t => roofHeight(u, v, t)));
      assert.ok(Math.abs(h - top - 0.046) < 0.003);
    }
  }
});

test("The glass-block gable and garden doors at 312 keep the southeast joint with 314 intact", () => {
  const { b, study, frames, shape, display } = sites.get(2811);
  assert.equal(study.address, "312 Rindge Avenue");
  assert.deepEqual(b[5], [[10100, 100]]);
  assert.ok(exteriorSource(2811, study).label.includes("312 Rindge"));
  assert.equal(display.index.length, shape.index.length - 3);
  assert.deepEqual(display.index.slice(0, 27), Array.from(shape.index.slice(0, 27)));
  assert.deepEqual(display.index.slice(39), Array.from(shape.index.slice(42)));
  // Include all the vertices of triangles incident on either side of
  // the 1.71 ft diagonal, and retain every low corner on the solid.
  const fixed = new Set([0, 1, 2, 3]);
  for (let i = 0; i < shape.index.length; i += 3) {
    const face = Array.from(shape.index.slice(i, i + 3));
    if (face.some(v => v <= 3)) for (const v of face) fixed.add(v);
  }
  for (let i = 0; i < shape.vertices.length; i += 3) {
    if (fixed.has(i / 3) || shape.vertices[i + 2] < 14.65) {
      assert.deepEqual(display.vertices.slice(i, i + 3), Array.from(shape.vertices.slice(i, i + 3)));
    }
  }
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const { box, glass, apron } = trace(2811, 28, false, grade);
  assert.equal(frames.length, 14);
  const blocks = glass.filter(({ args }) => args[5] === glassBlock);
  assert.equal(blocks.length, 2);
  for (const { f, args: [, , , w, h] } of blocks) {
    assert.ok(f.front);
    assert.deepEqual([Math.round(w * 1.5), Math.round(h * 1.5)], [4, 9]);
  }
  const posts = box.filter(({ args }) => args[3] === 0.245 && args[5] === 0.247);
  assert.equal(posts.length, 4);
  const paved = (f, u, d) => grade(f.X + u * f.u + d * f.v, f.Y + u * f.v - d * f.u) + 0.357;
  for (const { f, args: [u, h, d, , height] } of posts) {
    const surface = paved(f, u, d);
    assert.ok(h < surface && surface - h < 0.19 && h + height > 8.3 && h + height < 8.5);
  }
  const sills = box.filter(({ args }) => args[4] === 0.357 && args[5] === 0.811);
  assert.equal(sills.length, 3);
  assert.equal(new Set(sills.map(({ f }) => f.w)).size, 3);
  for (const { f, args: [u, h, , , height] } of sills) {
    const step = h + height - paved(f, u, 0.767);
    assert.ok(step > 0 && step < 0.25);
    const path = apron.find(a => a.f === f && a.args[3] === "asphalt");
    const end = path.args[0].slice(2).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const walk = unpack(streets.walks[1357][0]);
    for (const [x, d] of end) {
      assert.ok(inside(f.X + x * f.u + (d + 0.12) * f.v, f.Y + x * f.v - (d + 0.12) * f.u, walk));
      assert.ok(!inside(f.X + x * f.u + (d - 0.12) * f.v, f.Y + x * f.v - (d - 0.12) * f.u, walk));
    }
  }
  assert.equal(glass.filter(({ args }) => args[3] === 8.605).length, 4);
  // The upper stack projects beyond the wall. Follow the brickwork down
  // the outside face to grade so its lower edge cannot end in midair.
  const breast = box.find(({ args: [, , , w, h] }) => w === 2.364 && h > 9);
  const stack = box.find(({ args: [, , , w, h] }) => w === 2.397 && h > 6);
  assert.ok(breast && stack && breast.f === stack.f);
  const [u, foot, depth, , rise, thick] = breast.args;
  assert.equal(u, stack.args[0]);
  assert.ok(foot < paved(breast.f, u, depth) - 0.357);
  assert.ok(foot + rise >= stack.args[1] && depth + thick / 2 > 0.5);
  for (const id of [12484, 12540, 12575, 16557, 12688]) assert.ok(!sites.has(id));
});

test("310 Rindge has three banks of four tall lights, an offset stack and a low covered threshold", () => {
  const { b, study, frames, roof, shape, display } = sites.get(2823);
  assert.equal(study.address, "310 Rindge Avenue");
  assert.deepEqual(b[5], [[10100, 99.801], [761, 0.199]]);
  assert.ok(exteriorSource(2823, study).label.includes("Rindge"));
  assert.equal(frames.length, 4);
  assert.equal(shape.index, display.index);
  for (const i of [0, 1, 5, 7]) assert.deepEqual(Array.from(shape.vertices.slice(i * 3, i * 3 + 3)),
    display.vertices.slice(i * 3, i * 3 + 3));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const floor = buildingSite(b, terrain, streets).base;
  const grade = (x, y) => terrain.elevationAt(x, y) - floor;
  const { glass, box } = trace(2823, 35, false, grade);
  const drive = ({ f }) => Math.abs(f.bearing - 268.33) < 0.1;
  assert.deepEqual(glass.filter(drive).map(({ args }) => args[0]), [7.69, 23.34, 40.185]);
  assert.equal(box.filter(item => drive(item) && item.args[3] === 0.188).length, 9);
  const f = frames[0];
  const at = (u, d) => [f.X + u * f.u + d * f.v, f.Y + u * f.v - d * f.u];
  const height = (u, d) => Math.max(...roof.map(t => roofHeight(...at(u, d), t)));
  for (const [u, expected] of [[0.01, 13.506], [12.65, 20.84], [28.07, 11.729]])
    assert.ok(Math.abs(height(u, -24) - expected) < 0.008);
  const stack = box.find(({ args: [, , , w] }) => w === 2.083).args;
  const top = height(stack[0], stack[2]);
  assert.ok(top > stack[1] && top < stack[1] + stack[4]);
  const feet = box.filter(({ args: [, , , w] }) => w === 0.349);
  assert.equal(feet.length, 2);
  for (const { args: [u, h, d, , rise] } of feet) {
    const pave = grade(...at(u, d)) + 0.356;
    assert.ok(h < pave && pave - h < 0.3);
    assert.ok(h + rise > 8.3 && h + rise < 8.6);
  }
  const sill = box.find(({ args: [, , , w] }) => w === 4.507).args;
  const step = sill[1] + sill[4] - grade(...at(sill[0], 0.82)) - 0.356;
  assert.ok(step > 0 && step < 0.35);
  for (const id of [12484, 12540, 12575, 16557, 12688]) assert.ok(!sites.has(id));
});

test("Inman Place keeps two distinct stairs on the mapped runs and the cap on the west slope", () => {
  const { b, frames, roof } = sites.get(5654);
  assert.deepEqual(b[5], [[11620, 100]]);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const plan = (f, a, d) => [f.X + a * f.u + d * f.v, f.Y + a * f.v - d * f.u];
  const grade = (x, y) => terrain.elevationAt(x, y) - base;
  const near = trace(5654, 35, false, grade);
  const floors = near.box.filter(({ args }) => args[4] === 0.186);
  assert.equal(floors.length, 3);
  for (const { args } of floors) assert.equal(args[1] + args[4], 4.5);
  for (const [i, count, u, d] of [[0, 6, 4.07, 9.36], [1, 9, 18.678, 2.1]]) {
    const steps = near.box.filter(({ f, args }) => args[4] === 0.146 && !!f.front === (i === 0));
    assert.equal(steps.length, count);
    const f = steps[0].f, p = plan(f, u, d);
    const ground = grade(...p) + 0.357;
    const rise = (4.5 - ground) / (count + 1);
    const corners = unpack(b.entryFeatures.steps[i]);
    for (const [j, { args: [x, y, z, , h] }] of steps.entries()) {
      assert.ok(Math.abs(y + h - (4.5 - (j + 1) * rise)) < 1e-6);
      assert.ok(inside(...plan(f, x, z), corners));
    }
    const foot = corners.filter(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 2.6);
    assert.equal(foot.length, 2);
    assert.ok(Math.hypot(...p.map((a, k) => a - (foot[0][k] + foot[1][k]) / 2)) < 0.19);
  }
  const front = frames[0], [points] = near.form[0].args;
  for (const [u, h, d] of points) {
    const [x, y] = plan(front, u, d);
    const z = Math.max(...roof.map(t => roofHeight(x, y, t)));
    assert.ok(u < 11.58 && Math.abs(h - z - 0.063) < 0.002);
  }
  assert.deepEqual(near.column.map(({ args: [x, , z] }) => [x, z]),
    Array(4).fill([8.98, -11.075]));
});

test("Elm opens the covered parking and door recess below separate soffits", () => {
  const { b, display, frames, study, roof } = sites.get(5753);
  assert.deepEqual(b[5], [[11290, 100]]);
  assert.equal(exteriorSource(5753, study).url, "https://cdash.cambridgema.gov/s/cdash/item/92162");
  assert.equal(display.vertices.length, 68 * 3);
  assert.equal(display.index.length, 132 * 3);
  const front = frames[0], near = trace(5753);
  const plan = (u, d) => [front.X + u * front.u + d * front.v, front.Y + u * front.v - d * front.u];
  const panel = (base, bearing) => frames.filter(f =>
    Math.abs(f.base - base) < 0.01 && Math.abs(f.bearing - bearing) < 0.02);
  assert.equal(panel(0, 53.3).length, 1);
  const [wing] = panel(9.43, 112.93), [bay] = panel(10.13, 112.93);
  assert.ok(Math.hypot(wing.X - plan(32.596, 0)[0], wing.Y - plan(32.596, 0)[1]) < 0.002);
  const [X, Y] = plan(28.135, 3.105);
  assert.ok(Math.hypot(bay.X - X, bay.Y - Y) < 0.002);
  const lights = f => near.glass.filter(g => g.f.X === f.X && g.f.Y === f.Y);
  assert.deepEqual(lights(wing).map(g => g.args.slice(3, 5)), [[2.79, 4.94], [1.27, 4.95], [2.86, 1.4]]);
  assert.deepEqual(lights(bay).map(g => g.args.slice(3, 5)), [[2.78, 4.92], [2.79, 4.81]]);
  assert.equal(panel(21.23, 292.93).length, 2);
  for (const [u, d, top] of [[4, -16, 21.23], [41, -11, 21.23], [21, -11, 30.24], [30, 2, 30.24]]) {
    const [x, y] = plan(u, d);
    assert.ok(roof.some(t => Math.abs(roofHeight(x, y, t) - top) < 0.002));
  }
  const parking = [445, 446].flatMap(i => unpack(streets.parking[i][0]));
  const [drive, walk] = near.apron;
  assert.deepEqual(near.apron.map(a => a.args[3]), ["asphalt", "brick", "bed"]);
  for (const [u, d] of [...drive.args[0].slice(3), ...walk.args[0].slice(6, 10)]) {
    const [x, y] = plan(u, d);
    assert.ok(parking.some(([a, b]) => Math.hypot(a - x, b - y) < 0.002));
  }
});

test("Antrim keeps the two roof pitches over inset walls and steps down toward the drive", () => {
  const { b, study, frames, shape, size, roof } = sites.get(5903);
  const front = frames[0], near = trace(5903);
  assert.equal(b[0], "368-7");
  assert.equal(b[6], null);
  assert.equal(districtStudy(b), study);
  assert.equal(districtStudy(b, false), undefined);
  assert.equal(districtHeight(b, undefined, true), 30.7);
  assert.ok(Math.abs(size.h - 29.51) < 0.01);
  assert.ok(front.front && Math.abs(front.w - 38.74) < 0.01);
  assert.equal(exteriorSource(5903, study).url, "https://experience.arcgis.com/experience/a787915721824e38bacf603ba05df035");
  assert.ok(!sites.has(5827) && !sites.has(5927));
  const ring = b[3][0][0].slice();
  ring[2] += 1;
  for (const changed of [b.with(1, 31), b.with(3, [[ring]]), b.with(5, [[2578, 98]]), b.with(6, ["survey"])]) {
    assert.equal(districtStudy(changed), undefined);
    assert.equal(study.fittedFallback(changed), undefined);
  }
  assert.deepEqual(study.fittedFallback(b), shape);
  const z = (u, d) => Math.max(...roof.map(t =>
    roofHeight(front.X + front.u*u + front.v*d, front.Y + front.v*u - front.u*d, t)));
  assert.ok(Math.abs(z(17, 1.24) - 22.73) < 0.05);
  assert.ok(Math.abs(z(17, -8.514) - 29.41) < 0.02);
  assert.ok(Math.abs(z(17, -18.46) - 22.74) < 0.06);
  for (const { args: [outline] } of near.form)
    for (const [u, y, d] of outline)
      assert.ok(Math.abs(y - z(u,d) - 0.053) < 0.001, "flashing on its pitch");
  assert.equal(near.glass.filter(({f, args}) => f.front && args[1] > 15).length, 5);
  const party = frames.find(f => f.w > 38 && !f.front);
  assert.ok(party && !near.glass.some(({f}) => f.bearing === party.bearing));

  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  const base = buildingSite(b, terrain, streets).base;
  const rise = (x, d) => terrain.elevationAt(front.X + front.u*x + front.v*d,
    front.Y + front.v*x - front.u*d) - base;
  const boxes = [];
  const p = { box: (...args) => boxes.push(args), column() {}, form() {}, glass() {}, sign() {}, apron() {} };
  draw({ ...front, fine: true, mobile: false, dist: 25, rise }, p, study);
  const treads = boxes.filter(([, , , , h, d]) => h === 0.108 && d > 3.9);
  assert.equal(treads.length, 6);
  const landing = boxes.find(([, , , w, h]) => w > 25 && h === 0.54);
  const heights = [landing[1] + landing[4], ...treads.map(t => t[1] + t[4])];
  const last = treads.at(-1);
  heights.push(rise(last[0] + last[3]/2 - 0.084, last[2]) + 0.357);
  const step = heights[0] - heights[1];
  assert.ok(step > 0.5 && step < 0.57);
  for (let i = 1; i < heights.length; i++)
    assert.ok(Math.abs(heights[i-1] - heights[i] - step) < 0.001);
  assert.ok(treads.every((t, i) => !i || t[0] > treads[i-1][0]));
});

test("The open porches and dormers have closed shells and walls behind each pane", () => {
  for (const [n, counts, labels] of [
    [4299, [48, 40], ["41"]], [4290, [61, 82], ["46", "48"]],
    [1169, [14, 6], ["4"]],
    [778, [10, 15], []],
    [376, [11, 2], []],
    [4317, [43, 19], ["25A"]], [4878, [47, 8], []], [4405, [37, 26], []],
    [5753, [45, 0], ["141"]], [5903, [18, 4], ["14"]],
    [2811, [25, 0], ["2", "3", "312"]],
    [2823, [7, 0], ["310"]],
    [5654, [20, 1], ["7"]], [5904, [14, 8], ["299"]],
  ]) {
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
    checkBacking(n, near, faces);
    if (![4299, 4290].includes(n)) continue;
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
