import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import index from "../walk/house-details/index.json" with { type: "json" };
import stairs from "./photo-stairs.json" with { type: "json" };
import { insidePolygon } from "./footprint.mjs";
import { localCity } from "./homes/select.mjs";
import { detailFor, drawDetail, houseCourt, houseSeats, houseStreetView, measuredApproach, readDetail } from "./house-details.mjs";
import { houseAddress, modelNote } from "./house-models.mjs";
import { pathHeight } from "./homes/grade.mjs";
import { paths } from "./homes/paths.mjs";
import { photoPaths } from "./photo-paths.mjs";
import { createNavigator } from "./navigation.mjs";
import { createWalls } from "./roam.mjs";
import { ensureTiles, hasCloseDetail, hasOpenings } from "./houses.js";
import { photoGates } from "./photo-gates.mjs";
import { gateOpenings, gates as districtGates } from "./neighborhood-gates.mjs";
import { prospectTiles } from "./prospect-tiles.mjs";
import { buildingSite, createTerrain } from "./terrain.js";
import { generateTrees } from "./green.js";
import { Box3, Color, Group, Matrix4, MeshBasicMaterial, Ray, Triangle, Vector3 } from "three";
import { drawPerimeters } from "./perimeters.js";
import { wallTone } from "./building-geometry.mjs";
import { walkDetail } from "./walk-visibility.mjs";

const root = new URL("../", import.meta.url);
const { B, P, streets } = await localCity();
const byRow = new Map(stairs.map(([row]) => [row, B.find(b => b[4] === row)]));

test("the photo links face the intended building from the mapped street", () => {
  const nav = createNavigator(streets.paths);
  for (const [row, name, layer] of [
    [4226, "Fairmont St", "walks"], [5352, "Hamlin St", "walks"],
    [5735, "Fulkerson St", "walks"], [5931, "Harvard St", "walks"],
    [4076, "Allston St", "walks"], [4566, "River St", "walks"], [4971, "Green St", "parking"],
    [4956, "Franklin St", "walks"], [6003, "Willow St", "walks"],
    [6040, "Columbia St", "walks"], [6124, "Columbia St", "walks"], [6899, "Warren St", "walks"],
    [5351, "Spring St", "walks"], [6097, "Willow St", "walks"], [6209, "Marcella St", "walks"],
    [6239, "Lincoln St", "walks"], [6328, "Marcella St", "walks"], [6367, "Crawford St", "drives"],
    [6735, "Carlisle St", "walks"], [6898, "Harding St", "walks"], [6945, "Norfolk St", "walks"],
    [4520, "Pleasant Pl", "drives"], [5839, "Webster Ave", "walks"],
    [6756, "Gore St", "walks"], [6804, "Fifth St", "walks"],
    [4039, "Magazine St", "walks"], [4060, "Erie St", "walks"], [4354, "Pleasant St", "walks"],
    [4642, "River St", "trees"], [4682, "Magazine St", "walks"], [4958, "Green St", "walks"],
    [5312, "Spring St", "walks"], [5420, "Webster Ave", "walks"],
    [5555, "Windsor St", "walks"], [5777, "Otis St", "walks"], [8192, "Irving Ter", "walks"],
    [4082, "Prince St", "walks"], [4362, "Magazine St", "walks"], [4388, "Chalk St", "walks"],
    [4618, "William St", "walks"], [4653, "Pleasant St", "drives"], [4897, "Franklin St", "walks"],
    [5195, "Lee St", "walks"], [5545, "Webster Ave", "walks"],
    [8012, "Cambridge St", "walks"], [8189, "Leonard Ave", "walks"],
    [4087, "Kenwood St", "roads"], [4435, "Kelly Rd", "walks"], [4544, "Pleasant St", "trees"],
    [4560, "Pleasant Pl", "walks"], [4594, "Jay St", "walks"], [4617, "River St", "walks"],
    [4636, "William St", "walks"], [4657, "Auburn St", "walks"], [4661, "William St", "trees"],
    [4578, "Pleasant St", "walks"], [4593, "Pleasant St", "walks"], [4659, "Gilmore St", "walks"],
    [4730, "Pleasant St", "walks"], [4737, "Pleasant St", "trees"],
    [4679, "Jay St", "drives"], [4806, "Callender St", "walks"], [4820, "Jay St", "walks"],
    [4846, "Soden St", "walks"], [4848, "Pleasant St", "walks"], [4863, "Pleasant St", "walks"],
    [4874, "Soden St", "drives"], [4964, "Howard St", "drives"], [4981, "Franklin St", "drives"],
    [5458, "Centre St", "walks"], [5740, "Thorndike St", "walks"], [5743, "Thorndike St", "walks"],
    [1295, "Meadow Way", "drives"], [6654, "Dana St", "walks"],
    [3940, "Pearl St", "walks"], [5406, "Seckel St", "walks"],
    [5699, "Windsor St", "walks"], [5705, "Thorndike St", "walks"],
    [5331, "Tremont St", "walks"], [6137, "Otis St", "walks"], [6499, "Windsor St", "walks"],
    [6826, "Windsor St", "walks"], [6924, "Tremont St", "walks"],
    [4179, "Fairmont St", "walks"], [4580, "Auburn St", "walks"], [4651, "Kinnaird St", "walks"],
    [4672, "Gilmore St", "walks"], [4699, "Western Ave", "walks"], [4705, "Western Ave", "walks"],
    [4851, "Soden St", "walks"], [4857, "Callender St", "walks"], [4860, "Jay St", "walks"],
    [4911, "Howard St", "walks"], [4934, "Howard St", "walks"], [4944, "Franklin St", "walks"],
    [5242, "Clinton St", "walks"],
    [3658, "Putnam Ave", "trees"], [3767, "Putnam Ave", "walks"],
    [4041, "Hamilton St", "walks"], [4043, "Erie St", "walks"], [4059, "Valentine St", "walks"],
    [4107, "Magazine St", "walks"], [4130, "Prince St", "trees"], [4149, "Prince St", "drives"],
    [4161, "Prince St", "walks"], [4162, "Prince St", "walks"],
    [4166, "Decatur St", "walks"], [4188, "Corporal McTernan St", "trees"], [4212, "Pearl St", "walks"],
    [4259, "Magazine St", "walks"], [4322, "Fairmont St", "walks"], [4349, "Chalk St", "walks"],
    [4499, "Laurel St", "walks"],
    [4413, "Kelly Rd", "trees"], [6860, "Winter St", "walks"],
    [3839, "Brookline St", "trees"], [3858, "Hamilton St", "walks"],
    [5260, "Lee St", "walks"], [5346, "Tremont St", "walks"],
    [5371, "Windsor St", "walks"], [5939, "Inman St", "walks"],
    [6107, "Columbia St", "trees"], [6234, "Murdock St", "roads"],
    [6491, "Hampshire St", "walks"], [6799, "Norfolk St", "walks"],
    [8108, "Brattle St", "walks"],
    [5191, "Lee St", "walks"], [5565, "Seventh St", "drives"],
    [5642, "Elm St", "perimeters"], [5907, "Harvard St", "walks"],
    [6086, "Trowbridge St", "walks"], [6271, "Murdock St", "drives"],
    [6395, "Windsor St", "walks"], [6578, "Willow St", "walks"],
    [5215, "Green St", "trees"], [5619, "Thorndike St", "trees"],
    [5665, "Thorndike St", "trees"], [5694, "Sciarappa St", "walks"],
    [5746, "Webster Ave", "walks"], [5788, "Inman St", "walks"],
    [6183, "Tremont St", "trees"], [6247, "Otis St", "walks"],
    [6273, "Amory St", "drives"], [6442, "Windsor St", "walks"],
    [6764, "Amory St", "walks"], [6854, "Tremont St", "walks"], [6873, "Fifth St", "trees"],
    [6973, "Winter St", "walks"],
    [5558, "Union St", "walks"], [6423, "Norfolk St", "roads"],
    [6716, "Elm St", "walks"], [6779, "Prospect St", "perimeters"],
    [6880, "Columbia St", "walks"], [6974, "Tremont St", "walks"],
  ]) {
    const b = B.find(h => h[4] === row);
    const [x, y, tx, ty] = houseStreetView(b, streets);
    const road = nav.nearest(x, y, { dx: tx - x, dy: ty - y, maxDist: 4 });
    assert.equal(nav.sample(road).name, name);
    // At Willow the old center ray hit the passing pedestrian before the porch.
    if (row === 6003) {
      assert.ok(tx > 5161 && ty > -2598);
      assert.ok(houseStreetView(b, streets)[4] >= 15);
    }
    // Face the River Street porch from beyond the long curbside truck.
    if (row === 4642) {
      assert.ok(x < 985 && tx > x && ty > y);
      assert.deepEqual(houseStreetView(b, streets).slice(4), [17, 10]);
    }
    assert.ok(road.dist < .1);
    assert.ok(b[3].some(ring => insidePolygon(ring, 10 * tx, 10 * ty)));
    assert.equal(createWalls(B.filter(h => h !== b)).reach(x, y, tx - x, ty - y), 1);
    assert.equal(houseStreetView(b.with(0, "another building"), streets), undefined);
    assert.equal(houseStreetView(b, {}), undefined);
    assert.equal(houseStreetView(b, { ...streets, [layer]: undefined }), undefined);
  }
  assert.equal(houseStreetView(byRow.get(5565), { ...streets, perimeters: {} }), undefined);
});

test("the direct views on Meadow, Putnam, Lincoln and River keep the facades in frame in both camera modes", () => {
  const views = B.map(b => [b[4], houseStreetView(b, streets)]).filter(([, view]) => view?.length > 5);
  assert.deepEqual(views.map(([row, view]) => [row, ...view.slice(4)]), [[1295, 16.8, 9.1], [1653, 14.35, 7.65], [3767, 17.2, 10], [4642, 17, 10]]);
  const house = B.find(b => b[4] === 3767);
  const walks = streets.walks.slice();
  walks[51] = [walks[51][0].with(22, 0)];
  assert.equal(houseStreetView(house, { ...streets, walks }), undefined);
});

test("the 179 Prospect link looks past the street tree toward the porch", () => {
  const house = byRow.get(5538);
  assert.deepEqual(B.filter(b => houseStreetView(b, streets)).map(b => b[4]).sort((a, b) => a - b),
    [1295, 1653, 3658, 3767, 3839, 3858, 3940, 4039, 4041, 4043, 4059, 4060, 4076,
      4082, 4087, 4105, 4107, 4130, 4149, 4150, 4161, 4162, 4166, 4179, 4188,
      4212, 4226, 4259, 4322, 4349, 4354, 4362, 4388, 4413, 4435, 4499, 4520, 4544,
      4560, 4566, 4578, 4580, 4593, 4594, 4617, 4618, 4636, 4642, 4651, 4653,
      4657, 4659, 4661, 4672, 4679, 4682, 4699, 4705, 4730, 4737, 4806, 4820,
      4846, 4848, 4851, 4857, 4860, 4863, 4874, 4897, 4911, 4934, 4944, 4956, 4958,
      4964, 4971, 4981, 5191, 5195, 5215, 5242, 5260, 5303, 5312, 5331, 5346,
      5351, 5352, 5371, 5406, 5420, 5458, 5538, 5545, 5555, 5558, 5565, 5619,
      5642, 5665, 5694, 5699, 5705, 5735, 5740, 5743, 5746, 5777, 5788, 5839,
      5907, 5931, 5939, 6003, 6040, 6086, 6097, 6107, 6124, 6137, 6183, 6209,
      6234, 6239, 6247, 6271, 6273, 6328, 6367, 6395, 6423, 6442, 6491, 6499,
      6578, 6654, 6716, 6735, 6756, 6764, 6779, 6799, 6804, 6826, 6854, 6860,
      6873, 6880, 6898, 6899, 6924, 6945, 6973,
      6974, 8012, 8108, 8189, 8192, 18071]);
  assert.equal(houseStreetView(["other", ...house.slice(1)], streets), undefined);
  assert.equal(houseStreetView(house, { trees: [] }), undefined);
  const [x, y, tx, ty] = houseStreetView(house, streets);
  const nav = createNavigator(streets.paths), road = nav.nearest(x, y);
  assert.equal(nav.sample(road).name, "Prospect St");
  assert.ok(road.dist < .1);
  assert.ok(house[3].some(ring => insidePolygon(ring, 10 * tx, 10 * ty)));
  assert.equal(createWalls(B.filter(b => b !== house)).reach(x, y, tx - x, ty - y), 1);
  const [east, north] = streets.trees[20699];
  const clearance = Math.abs((east / 10 - x) * (ty - y) - (north / 10 - y) * (tx - x)) / Math.hypot(tx - x, ty - y);
  assert.ok(clearance > 4, "keep the trunk clear of the sight line");
});

test("the packed bottom treads meet the mapped surface, including both corners", async t => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = b => buildingSite(b, terrain, streets);
  const seats = houseSeats(byRow, () => true, terrain, site);
  assert.equal(seats.size, stairs.length);
  assert.equal(houseSeats(byRow, () => false, terrain, site), undefined);
  // Rendered openings decide this even after a retry filled the cache.
  const shown = new Set();
  const block = { userData: { measuredHouses: shown } };
  const seatsForBlock = () => houseSeats(byRow, (b, closeOnly) =>
    !closeOnly || hasOpenings(b, block), terrain, site);
  // The highest overlapping map surface supports the tread. Check
  // both ends, even where an approach runs close to a lawn edge.
  const surfaces = [["walks", .39], ["parking", .34], ["drives", .33], ["lawns", .31]];
  const lift = (x, y) => surfaces.find(([layer]) =>
    streets[layer].some(poly => insidePolygon(poly, x * 10, y * 10)))?.[1];
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  globalThis.fetch = async file => new Response(readFileSync(new URL(file, root)));
  // The street flights fix the height. Check the yard landings on
  // their own slopes. Each record gives a tread height, the expected
  // rise, then the two ends of that tread in the displayed model.
  const yardFlights = new Map([
    [6040, [[.25, .588, 4350.938, -2549.736, 4348.466, -2555.422]]],
    [6124, [[.94, .56, 4370.357, -2479.54, 4366.901, -2478.023]]],
    [4580, [[.8, .45, 1797.988, -5262.087, 1795.038, -5265.745],
      [1.175, .475, 1768.34, -5238.955, 1764.762, -5243.392]]],
    [4971, [[-0.015, 0.619, 1162.343, -4145.968, 1160.269, -4148.911],
      [0.06, 0.607, 1105.486, -4104.784, 1103.7, -4107.318],
      [0.13, 0.664, 1141.464, -4127.945, 1143.671, -4129.501],
      [0.165, 0.657, 1126.589, -4117.459, 1128.795, -4119.014]]],
    [4934, [[.885, .529, 353.008, -4238.704, 352.634, -4235.324]]],
    [6209, [[1.085, .594, 6161.18, -2415.593, 6157.624, -2414.092]]],
    [6367, [[-1.255, 0.514, 1354.576, -2360.515, 1351.831, -2365.624],
      [1.83, 0.618, 1287.821, -2487.72, 1285.076, -2492.829]]],
    [6945, [[0.46, 0.67, 4157.113, -1920.468, 4155.391, -1924.43]]],
    [5312, [[-1.865, .691, 7809.841, -3185.569, 7809.197, -3189.08]]],
    [5420, [[1.48, .518, 5012.036, -3078.523, 5012.881, -3082.064],
      [1.23, .58, 5003.936, -3044.597, 5004.781, -3048.137],
      [1.365, .487, 5006.624, -3057.855, 5009.309, -3069.099]]],
    [5555, [[.41, .628, 4697.007, -2906.913, 4695.784, -2911.223],
      [.455, .619, 4692.917, -2921.771, 4691.879, -2925.426],
      [.51, .628, 4689.56, -2933.604, 4688.277, -2938.125]]],
    [5735, [[.95, .583, 6652.427, -2831.037, 6648.687, -2830.363],
      [.795, .635, 6658.349, -2798.166, 6654.609, -2797.492],
      [.715, .661, 6661.274, -2781.927, 6657.535, -2781.253]]],
    [5777, [[.655, .593, 8422.675, -2799.799, 8426.472, -2800.373],
      [.395, .526, 8421.952, -2806.19, 8426.995, -2806.952],
      [-.66, .612, 8460.805, -2811.968, 8465.076, -2812.614]]],
    [8192, [[.28, .613, 112.465, -733.608, 112.818, -731.548],
      [.43, .583, 81.734, -728.338, 82.097, -726.219]]],
  ]);
  for (const [row, version, ends, surface] of stairs) {
    const b = byRow.get(row);
    const entry = index.rows[row];
    assert.equal(entry.id, b[0]);
    assert.equal(entry.file, row + ".bin?v=" + version);
    const stale = new Map([[row, b.with(0, "another building")]]);
    assert.equal(houseSeats(stale, () => true, terrain, site), undefined);
    const [x, y] = entry.origin;
    assert.equal(await ensureTiles(x, y), 0);
    const range = walkDetail.entry;
    assert.ok(hasCloseDetail(b, x, y, range));
    assert.equal(seatsForBlock(), undefined);
    shown.add(row);
    assert.deepEqual([...seatsForBlock().keys()], [b]);
    shown.delete(row);
    assert.ok(!hasCloseDetail(b, b.box[2] + range + 1, y, range));
    const previous = { userData: { fallbackHouses: new Set([row]) } };
    assert.ok(!hasCloseDetail(b, x, y, range, previous));
    const { base } = seats.get(b);
    // The wall beside each diagonal flight at 199 Hamilton shares the
    // lower step's corner. Use the horizontal tread there.
    const faces = detailFor(b).groups.flatMap(g => g.faces);
    const vertices = (row === 4041 ? faces.filter(f => f.every(p => p[2] === f[0][2])) : faces).flat();
    assert.ok(ends.length >= 2 && ends.length % 2 === 0);
    const lifts = [];
    for (const [i, [X, Y, z]] of ends.entries()) {
      const path = photoPaths.find(([n]) => n === row)?.[1];
      const pads = path?.patio ? [path.patio, ...(path.stones ?? [])] : path?.pavers;
      const paved = path?.onCourt(streets) && pads.some(pad => insidePolygon([pad.flat()], X, Y));
      const height = paved ? Math.max(pathHeight, lift(X, Y)) : lift(X, Y);
      lifts.push(height);
      // The railing at the right-hand post on Dana is directly above
      // the corner of the lower tread. Check that concrete flight apart
      // from the rail, and both wooden porch stairs in their own right.
      const flight = row === 6654 && i < 2
        ? detailFor(b).groups.find(g => g.paint === "#b3a78f").faces.flat() : vertices;
      // At Warren the door heads sit directly over the thresholds.
      // The ends of Spring's concrete sills also sit under the
      // corners of the upper floors. Check the two level slabs.
      const sill = row === 5351 ? 2.1 : row === 6899 ? .6 : undefined;
      const tread = sill === undefined ? flight : faces.filter(f => f.every(p => p[2] === sill)).flat();
      const edge = tread.filter(([u, v]) => Math.hypot(X - u, Y - v) < .01);
      const top = Math.max(...edge.map(p => p[2]));
      const rise = base + top - terrain.elevationAt(X, Y) - height;
      // The recessed floors at River and Cambridge and the aluminum
      // sill on Franklin are thresholds. There is no stair in Walk here.
      if (row === 4653 || row === 4897 || row === 8012) {
        assert.ok(rise > .018 && rise < .14 && Math.abs(rise - (top - z)) < .05, row + " sill " + rise);
      } else assert.ok(rise > .25 && rise < .8 && Math.abs(rise - (top - z)) < .22, row + " rise " + rise);
    }
    for (const [z, rise, u, v, east, north] of yardFlights.get(row) ?? []) {
      // The opposite Otis flights share a post with the deck above.
      const tread = faces.filter(f => f.every(p => Math.abs(p[2] - z) < .002)).flat();
      for (const [i, j] of [[u, v], [east, north]]) {
        const corner = tread.find(([X, Y]) => Math.hypot(X - i, Y - j) < .01);
        assert.ok(corner, row + " garden tread at " + [i, j]);
        let surface = lift(i, j);
        if (row === 6945 || row === 6367 || row === 5735 || row === 6124) {
          const { patio } = photoPaths.find(([n]) => n === row)[1];
          if (insidePolygon([patio.flat()], i, j)) surface = pathHeight;
        }
        if (row === 5777) {
          const { stones } = photoPaths.find(([n]) => n === row)[1];
          assert.ok(stones.some(p => insidePolygon([p.flat()], i, j)));
          surface = pathHeight;
        }
        const actual = base + corner[2] - terrain.elevationAt(i, j) - surface;
        assert.ok(Math.abs(actual - rise) < .13 && actual > .35 && actual < .8,
          row + " garden rise " + actual);
      }
    }
    if (row === 6003) {
      // Both ends of the low cellar pair clear the lawn on Willow.
      const [{ X, Y, u, v, width, low }] = detailFor(b).panes;
      assert.ok(low < .1);
      for (const f of [-.5, .5]) {
        const i = X - v * f * width, j = Y + u * f * width;
        assert.ok(base + low > terrain.elevationAt(i, j) + lift(i, j));
      }
    }
    if (row === 4226) {
      // The lowest wooden tread must clear the separate granite step.
      for (const [u, v] of [[447.44, -6042.511], [449.842, -6044.472]]) {
        const edge = vertices.filter(([x, y]) => Math.hypot(x-u, y-v) < .01);
        const rise = Math.max(...edge.map(p => p[2])) - .95;
        assert.ok(Math.abs(rise - .675) < .003);
      }
    }
    if (row === 4672) {
      // The low glass block is above the sidewalk at both ends.
      const block = detailFor(b).panes.filter(p => p.low < 0);
      assert.equal(block.length, 1);
      const [{ X, Y, u, v, width, low }] = block;
      for (const f of [-.5, .5]) {
        const i = X - v * f * width, j = Y + u * f * width;
        assert.ok(base + low > terrain.elevationAt(i, j) + lift(i, j));
      }
    }
    if (row === 5555) {
      // Windsor's two basement sashes must clear the slope to the sidewalk.
      const sashes = detailFor(b).panes.filter(p => p.low < 0);
      assert.equal(sashes.length, 2);
      for (const { X, Y, u, v, width, low } of sashes) {
        for (const f of [-.5, .5]) {
          const i = X - v * f * width, j = Y + u * f * width;
          assert.ok(base + low - terrain.elevationAt(i, j) - lift(i, j) > .1);
        }
      }
    }
    if (row === 4060 || row === 4354 || row === 4642) {
      // The two arms of the wraparound steps on Erie and the separate
      // yard flights at Pleasant and River meet the lawn or the driveway.
      const [expected, ...points] = {
        4060: [.49, [1036.774, -6489.925], [1042.766, -6494.675], [1049.842, -6487.681], [1044.591, -6494.305]],
        4354: [.6865, [462.929, -5864.588], [466.488, -5867.502]],
        4642: [.6703, [999.405, -5003.824], [995.278, -5005.616]],
      }[row];
      for (const [u, v] of points) {
        const edge = vertices.filter(([X, Y]) => Math.hypot(X - u, Y - v) < .01);
        const top = Math.max(...edge.map(p => p[2]));
        const support = row === 4642 ? .33 : .31;
        assert.equal(lift(u, v), support);
        assert.ok(Math.abs(base + top - terrain.elevationAt(u, v) - support - expected) < .027, row + " garden rise");
      }
    }
    if (row === 8012) {
      // The survey steps down behind the shade of a street tree.
      // The outer pad follows Walk's flatter ground. Both lower
      // corners of the door glazing should stay above the stone.
      const { X, Y, u, v, low, width, height } = detailFor(b).panes[72];
      assert.ok(Math.abs(height - 5.59) < .006);
      assert.ok(Math.abs(low - .8) < .006);
      for (const f of [-.5, .5]) {
        const x = X - v * f * width, y = Y + u * f * width;
        assert.ok(base + low - terrain.elevationAt(x, y) - pathHeight > .4);
      }
    }
    if (row === 3658) {
      // The street side fixes the shell. The back stair has five
      // equal rises from the garden to the 3.66 ft landing.
      for (const [u, v] of [[983.588, -7503.939], [986.695, -7506.426]]) {
        const edge = vertices.filter(([X, Y]) => Math.hypot(X - u, Y - v) < .01);
        const top = Math.max(...edge.map(p => p[2]));
        assert.equal(lift(u, v), .31);
        assert.ok(Math.abs(base + top - terrain.elevationAt(u, v) - .31 - .672) < .025);
      }
    }
    if (row === 6804) {
      // The pavement slopes past two low windows at different heights.
      // The casing can meet the sidewalk. Keep both panes above it.
      assert.equal(seats.get(b).skirtLimit, -.32);
      const lights = detailFor(b).panes.filter(p => p.low < .6);
      assert.equal(lights.length, 2);
      for (const { X, Y, low, u, v, width } of lights) {
        for (const side of [-.5, 0, .5]) {
          const x = X - v * side * width, y = Y + u * side * width;
          assert.ok(base + low - terrain.elevationAt(x, y) - lift(x, y) > .05);
        }
      }
    }
    if (row === 6423) {
      // 300 Norfolk. Walk's sidewalk is flatter than the survey.
      // The steel flight must reach it without burying the low door.
      const { panes, groups } = detailFor(b);
      const { X, Y, u, v, width, low } = panes.find(p => p.low < 1);
      const { pavers } = photoPaths.find(([n]) => n === row)[1];
      for (const t of [-.5, 0, .5]) {
        const x = X + .7 * u - t * width * v, y = Y + .7 * v + t * width * u;
        assert.ok(insidePolygon([pavers[0].flat()], x, y));
        // The door extends six inches below the glass.
        const lip = base + low - .5 - terrain.elevationAt(x, y) - pathHeight;
        assert.ok(lip > .15 && lip < .35, "threshold above brick " + lip);
      }
      const steel = groups.find(g => g.paint === "#35363a");
      const level = steel.faces.filter(f => f.every(p => p[2] === f[0][2]));
      for (let i = 1; i < 12; i++) {
        assert.ok(level.some(f => Math.abs(f[0][2] - i * 8 / 12) < .003), "tread " + i);
      }
    }
    if (row === 6654) {
      assert.deepEqual(lifts, [pathHeight, pathHeight, .31, .31, .31, .31]);
      assert.ok(Math.abs(surface - (pathHeight + 2 * .31) / 3) < .000001);
      continue;
    }
    if (row === 4846) {
      assert.deepEqual(lifts, [pathHeight, pathHeight, .33, .33]);
      assert.equal(surface, .343);
      continue;
    }
    // At 395 Columbia one end rests on the public sidewalk and one on
    // the private landing. Keep the stair level and test both rises above.
    if (row === 6880) {
      assert.deepEqual(lifts, [pathHeight, .39]);
      assert.equal(surface, (pathHeight + .39) / 2);
    } else if (row === 5406) {
      assert.deepEqual(lifts, [pathHeight, pathHeight, .39, pathHeight, .39, pathHeight]);
      assert.equal(surface, (4 * pathHeight + 2 * .39) / 6);
    } else if (row === 5705) {
      assert.deepEqual(lifts, [.39, .39, pathHeight, pathHeight]);
      assert.equal(surface, (.39 + pathHeight) / 2);
    } else if (row === 5420) {
      assert.deepEqual(lifts, [pathHeight, .39]);
      assert.equal(surface, (pathHeight + .39) / 2);
    } else if (row === 4041) {
      assert.deepEqual(lifts, [.39, pathHeight, .39, pathHeight]);
      assert.equal(surface, (pathHeight + .39) / 2);
    } else if (row === 4578) {
      assert.deepEqual(lifts, [pathHeight, pathHeight, pathHeight, .39]);
      assert.ok(Math.abs(surface - (pathHeight * 3 + .39) / 4) < 1e-10);
    } else if (row === 4107 || row === 5699 || row === 4499 || row === 4679 || row === 4730) {
      assert.deepEqual(lifts, [pathHeight, pathHeight, .31, .31]);
      assert.equal(surface, .333);
    } else if (row === 4657) {
      // Auburn has separate flights onto the drive and the sidewalk.
      assert.deepEqual(lifts, [.33, .33, .39, .39]);
      assert.equal(surface, (.33 + .39) / 2);
    } else if (row === 5939 || row === 4087 || row === 4636 || row === 4874) {
      assert.deepEqual(lifts, [.31, .31, pathHeight, pathHeight]);
      assert.equal(surface, .333);
    } else if (row === 5658) {
      assert.deepEqual(lifts, [.31, .33]);
      assert.equal(surface, .32);
    } else if (row === 4705 || row === 5735) {
      // The east end of the lowest tread sits just beyond the walk.
      assert.deepEqual(lifts, [.39, .31]);
      assert.equal(surface, .35);
    } else assert.deepEqual(lifts, ends.map(() => surface), row + " surface");
  }
});

test("measured stairs connect to their mapped sidewalks or driveways", () => {
  for (const [row, layer, id, type] of [
    [4226, "walks", 96, 1], [5000, "drives", 7371, 1], [5931, "walks", 3689, 2],
    [4520, "drives", 549, 1], [5839, "walks", 2336, 1], [6756, "walks", 5570, 1],
    [4076, "walks", 2717, 1],
    [4956, "walks", 4817, 2], [6040, "walks", 496, 1], [6899, "walks", 2163, 1],
    [5351, "walks", 384, 1], [6209, "walks", 2364, 1], [6239, "walks", 2326, 1],
    [6735, "walks", 536, 1], [6966, "drives", 7465, 1],
    [5699, "walks", 451, 1],
    [1949, "lawns", 1762, 1], [5312, "walks", 380, 1], [5420, "walks", 2332, 1],
    [6601, "lawns", 3802, 1], [8192, "walks", 669, 1],
    [5331, "walks", 4624, 1], [6499, "walks", 2338, 1],
    [4039, "walks", 88, 1], [4060, "walks", 2797, 1], [4354, "walks", 2740, 1],
    [4682, "walks", 190, 1], [4958, "walks", 291, 1],
    [4082, "walks", 88, 1], [4362, "walks", 3449, 1], [4388, "walks", 120, 1],
    [4618, "walks", 3508, 1], [4653, "drives", 670, 1], [4897, "walks", 3543, 2],
    [5195, "walks", 4755, 1], [5545, "walks", 410, 1],
    [8012, "walks", 2069, 1], [8189, "walks", 4489, 1],
    [6826, "walks", 2325, 1], [6924, "walks", 2284, 1],
    [4179, "walks", 96, 1], [4580, "walks", 3503, 1], [4651, "walks", 2661, 1],
    [4860, "walks", 2604, 1], [4911, "walks", 2595, 1], [4934, "walks", 2607, 1], [4944, "walks", 4823, 1],
    [5242, "walks", 3652, 1],
    [4679, "drives", 692, 1], [4806, "walks", 2576, 1], [4820, "walks", 2604, 1],
    [4846, "walks", 2618, 1], [4848, "walks", 254, 1], [4874, "drives", 830, 1],
    [4964, "drives", 938, 1], [4981, "drives", 961, 1], [5458, "walks", 2481, 1],
    [5740, "walks", 3318, 1], [5743, "walks", 438, 1], [6654, "walks", 3775, 1],
    [4087, "roads", 1134, 1], [4435, "walks", 3474, 1], [4594, "walks", 210, 1],
    [4636, "walks", 3510, 1], [4730, "walks", 4863, 1],
    [4041, "walks", 4894, 2], [4043, "walks", 2797, 1], [4059, "walks", 2903, 1],
    [4107, "walks", 3434, 1], [4161, "walks", 2734, 1], [4166, "walks", 2895, 1], [4212, "walks", 4914, 1],
    [4259, "walks", 3443, 1], [4322, "walks", 115, 1], [4349, "walks", 2740, 1],
    [4499, "walks", 2693, 1],
    [3858, "walks", 4916, 1], [5260, "walks", 4766, 1], [5346, "walks", 4631, 1],
    [5371, "walks", 2330, 1], [5939, "walks", 5641, 1], [6799, "walks", 2285, 1],
    [5558, "walks", 2312, 1], [5749, "walks", 3300, 1], [6423, "roads", 1612, 2],
    [6716, "walks", 2298, 1], [6880, "walks", 2300, 1], [6974, "walks", 4621, 1],
    [6086, "walks", 3700, 2], [5907, "walks", 4769, 1], [6309, "walks", 504, 2], [5498, "walks", 4765, 1],
    [6736, "walks", 5595, 1], [6578, "walks", 2342, 1], [6395, "walks", 2338, 1],
    [5746, "walks", 2337, 1], [6854, "walks", 2252, 1], [5788, "walks", 473, 1],
    [6247, "walks", 3311, 1], [6442, "walks", 2338, 1], [6273, "drives", 1840, 1],
    [3696, "walks", 45, 1], [5191, "walks", 2467, 2], [5259, "walks", 4759, 2], [5565, "drives", 1510, 1],
  ]) {
    const house = byRow.get(row);
    const [, , points, surface] = stairs.find(([n]) => n === row);
    // At 76–80 Tremont each flight has its own path. Elsewhere a
    // shared slab or the pad at the street side serves the approach.
    const last = row === 5939 || row === 4087 || row === 4636 || row === 4874;
    const front = [4107, 5699, 4499, 4679, 4730, 4846, 6654].includes(row);
    const ends = last ? points.slice(2) : front ? points.slice(0, 2) : points;
    const split = row === 6880 || row === 4041 || row === 5420;
    if (row === 4846) assert.equal(surface, .343);
    else if (row === 6654) assert.ok(Math.abs(surface - (pathHeight + 2 * .31) / 3) < .000001);
    else assert.equal(surface, split ? (pathHeight + .39) / 2 : last || front ? .333 : pathHeight);
    const [x, y] = ends[0];
    function pathFor(data, b = house) {
      const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
      const pavement = paths(data, P, new Group(), material, x, y, 150);
      let rings;
      measuredApproach(b, { shrubs: [], paving: { add(...args) {
        const study = args[3];
        rings = study.patio ? [study.patio, ...(study.stones ?? [])] : study.pavers;
        return pavement.add(...args);
      } } });
      const mesh = pavement.finish();
      if (!mesh) return;
      assert.deepEqual([...mesh.geometry.attributes.pavingType.array], Array(rings.flat().length).fill(type));
      return rings;
    }
    const rings = pathFor(streets);
    assert.equal(rings.length, row === 4041 || row === 4618 || row === 6924 ? 2 : 1);
    for (const ring of rings)
      assert.ok(ring.filter(([u, v]) => insidePolygon(streets[layer][id], u * 10, v * 10)).length >= 2, row + " connection");
    ends.forEach(([u, v], i) => {
      const ring = rings.length === 2 ? rings[Math.floor(i / 2)] : rings[0];
      assert.ok(insidePolygon([ring.flat()], u, v), row + " tread");
    });
    assert.equal(pathFor({ ...streets, [layer]: [] }), undefined);
    assert.equal(pathFor(streets, house.with(0, "another house")), undefined);
  }
});

test("the walk at 327 Columbia runs inside the fence from the sidewalk to the side step", () => {
  const { patio, onCourt } = photoPaths.find(([n]) => n === 6124)[1];
  assert.ok(onCourt(streets));
  assert.ok(!onCourt({ ...streets, walks: [] }));
  assert.equal(patio.filter(([x, y]) => insidePolygon(streets.walks[496], x * 10, y * 10)).length, 2);
  for (const [u, v] of [[4370.357, -2479.54], [4366.901, -2478.023]]) assert.ok(insidePolygon([patio.flat()], u, v));
  for (const [x, y] of patio) assert.ok(!insidePolygon(streets.drives[1806], x * 10, y * 10));
});

test("the Green Street passage joins the two surveyed ends of the drive", () => {
  const house = byRow.get(4971);
  const study = photoPaths.find(([n]) => n === 4971)[1];
  const [pad] = study.pavers;
  assert.ok(study.asphalt);
  assert.ok(study.onCourt(streets));
  for (const id of [275, 280]) {
    const ring = streets.parking[id];
    assert.ok(pad.filter(([x, y]) => insidePolygon(ring, x*10, y*10)).length >= 2);
    const parking = streets.parking.with(id, [ring[0].map(x => x + 1)]);
    assert.ok(!study.onCourt({ ...streets, parking }));
    assert.equal(houseStreetView(house, { ...streets, parking }), undefined);
  }
});

test("Soden meets the canopy and both side stoops, and the third Callender ramp meets the walk", async t => {
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  globalThis.fetch = async file => new Response(readFileSync(new URL(file, root)));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  for (const [row, walk, end, sides] of [
    [4851, 255, [[1017.961, -4514.945], [1019.289, -4526.267]], [
      [976.705, -4473.063], [969.256, -4473.936], [990.028, -4589.303], [982.579, -4590.176],
    ]],
    [4857, 2595, [[210.63, -4576.352], [210.225, -4572.775]], []],
  ]) {
    const b = B.find(h => h[4] === row);
    const houses = new Map([[row, b]]);
    const site = b => buildingSite(b, terrain, streets);
    const { base } = houseSeats(houses, () => true, terrain, site).get(b);
    assert.equal(houseSeats(houses, () => false, terrain, site), undefined);
    await ensureTiles(...index.rows[row].origin);
    const vertices = detailFor(b).groups.flatMap(g => g.faces.flat());
    function rise([x, y], lift) {
      const top = Math.max(...vertices.filter(([u, v]) => Math.hypot(x-u, y-v) < .01).map(p => p[2]));
      return base + top - terrain.elevationAt(x, y) - lift;
    }
    for (const xy of sides) {
      const dz = rise(xy, .31);
      assert.ok(dz > .45 && dz < .78, "side landing " + dz);
    }
    const path = photoPaths.find(([n]) => n === row)[1];
    assert.ok(path.onCourt(streets));
    assert.ok(!path.onCourt({ ...streets, walks: [] }));
    assert.ok(path.patio.filter(([x, y]) => insidePolygon(streets.walks[walk], x*10, y*10)).length >= 2);
    for (const xy of end) {
      const dz = rise(xy, pathHeight);
      assert.ok(dz > 0 && dz < .21, row + " threshold " + dz);
      assert.ok(insidePolygon([path.patio.flat()], ...xy), row + " approach");
    }
  }
});

test("the Howard porch keeps both lines and the stair to their left", () => {
  const gate = photoGates(row => row === 4911);
  const [,, ends] = stairs.find(([n]) => n === 4911);
  for (const id of [4876, 4877]) {
    const original = streets.perimeters.fences.find(([n]) => n === id);
    const line = original[3];
    const [kept] = gate(id, "FENCE", line);
    assert.deepEqual(kept.slice(), line);
    assert.equal(kept.courtScreen, id);
    assert.equal(line.courtScreen, undefined);
    assert.equal(gate(id, "FENCE", line.with(3, 0)), undefined);
    assert.equal(gate(id, "WALL", line), undefined);
    assert.equal(gate(4878, "FENCE", line), undefined);
    for (const [u, v] of ends) {
      const [x, y, a, b] = line.map(t => t/10);
      const turn = Math.max(0, Math.min(1, ((u-x)*(a-x)+(v-y)*(b-y)) / ((a-x)**2+(b-y)**2)));
      assert.ok(Math.hypot(x+turn*(a-x)-u, y+turn*(b-y)-v) > 3.5);
    }
    const group = new Group(), mat = new MeshBasicMaterial();
    drawPerimeters(group, { fences: [original], walls: [] }, 276, -4310, { solid: { mat } }, null, gate);
    const [mesh] = group.children;
    const m = new Matrix4();
    const heights = Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, m);
      return Math.round(m.elements[5] * 1000);
    });
    mesh.geometry.dispose();
    mat.dispose();
    assert.equal(heights.filter(h => h === 3167).length, id === 4877 ? 1 : 0);
    assert.equal(heights.includes(2788), id === 4876);
  }
  assert.equal(photoGates(() => false), undefined);
});

test("the garden shrubs leave each approach and public walk clear", () => {
  for (const [row, count, walk] of [
    [4956, 4, 4817],
    [4226, 2, 96], [5931, 10, 3689],
    [4039, 11, 88], [4060, 5, 2797], [4651, 2, 2661], [4944, 3, 4823],
    [6239, 1, 2326], [6945, 2, 2285], [6966, 1, 2285],
  ]) {
    const b = byRow.get(row);
    const study = photoPaths.find(([n]) => n === row)[1];
    const shrubs = [];
    const accept = (_, __, ___, path) => path.onCourt(streets);
    measuredApproach(b, { shrubs, paving: { add: () => false } });
    measuredApproach(b.with(0, "other"), { shrubs, paving: { add: accept } });
    assert.deepEqual(shrubs, []);
    measuredApproach(b, { shrubs, paving: { add: accept } });
    assert.equal(shrubs.length, count);
    const { leaves } = generateTrees({ Vector3 }, shrubs.map(p => ["shrub", ...p]), 0, true);
    assert.ok(leaves.pos.length);
    for (let i = 0; i < leaves.pos.length; i += 3) {
      const x = leaves.pos[i], y = -leaves.pos[i + 2];
      if (row === 4651 || row === 4944) {
        assert.ok(!insidePolygon(b[3], x * 10, y * 10), row + " building");
      }
      assert.ok(!insidePolygon(streets.walks[walk], x * 10, y * 10), row + " sidewalk");
      assert.ok(!insidePolygon([(study.patio ?? study.pavers[0]).flat()], x, y), row + " approach");
    }
  }
});

test("the low Tremont hedge stays below the sills, clear of both paths and the drive", () => {
  const b = byRow.get(6924), [X, Y] = index.rows[6924].origin;
  const shrubs = [], study = photoPaths.find(([n]) => n === 6924)[1];
  const [u, v] = study.axis;
  measuredApproach(b, { shrubs, paving: { add: () => true } });
  assert.equal(shrubs.length, 9);
  const { leaves } = generateTrees({ Vector3 }, shrubs.map(p => ["shrub", ...p]), 0, true);
  assert.ok(leaves.pos.length);
  for (let i = 0; i < leaves.pos.length; i += 3) {
    const x = leaves.pos[i], y = -leaves.pos[i + 2];
    assert.ok(leaves.pos[i + 1] < 4.68);
    const along = -v * (x - X) + u * (y - Y);
    const depth = u * (x - X) + v * (y - Y);
    assert.ok(depth > -34 && depth < -26.8 && along > -6 && along < 18.2);
    assert.ok(!insidePolygon(streets.drives[2068], x * 10, y * 10));
    for (const pad of [study.patio, ...study.stones]) assert.ok(!insidePolygon([pad.flat()], x, y));
  }
  const missing = [];
  measuredApproach(b, { shrubs: missing, paving: { add: () => false } });
  assert.deepEqual(missing, []);
});

test("the shrubs flank the railings at Prince, Fairmont and Pleasant", () => {
  for (const [row, axis, min, max] of [[4130, [-.633573, -.773683], -7.2, 7.2],
      [4322, [-.649569, -.760303], -8.8, -4.7],
      [4593, [.75363, -.6573], -9.255, -5.25]]) {
    const b = byRow.get(row), [X, Y] = index.rows[row].origin;
    function beds(data, house = b) {
      const shrubs = [];
      measuredApproach(house, { shrubs, paving: { add: (_, __, ___, study) => study.onCourt(data) } });
      return shrubs;
    }
    const plants = beds(streets);
    assert.equal(plants.length, row === 4322 ? 2 : 4);
    assert.deepEqual(beds({}), []);
    assert.deepEqual(beds(streets, b.with(0, "other")), []);
    const sides = new Set();
    for (const plant of plants) {
      const { leaves } = generateTrees({ Vector3 }, [["shrub", ...plant]], 0, true);
      let low = Infinity, high = -Infinity, height = 0;
      for (let i = 0; i < leaves.pos.length; i += 3) {
        const side = -axis[1] * (leaves.pos[i] - X) + axis[0] * (-leaves.pos[i + 2] - Y);
        low = Math.min(low, side);
        high = Math.max(high, side);
        height = Math.max(height, leaves.pos[i + 1]);
      }
      assert.ok(high < min || low > max);
      sides.add(high < min ? -1 : 1);
      assert.equal(height > 10, row === 4322);
    }
    assert.equal(sides.size, 2);
  }
});

for (const [row, layer, id] of [[4149, "drives", 339], [4560, "walks", 174]]) {
  test("the low door sill meets its paved approach at row " + row, () => {
    const b = B.find(b => b[4] === row);
    const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
    terrain.enabled = true;
    const houses = new Map([[row, b]]);
    const [x, y] = index.rows[row].origin;
    const study = photoPaths.find(([n]) => n === row)[1];
    const draw = (data, house) => {
      const paving = paths(data, P, new Group(), { w: 5, h: 5, mat: new MeshBasicMaterial() }, x, y, 150);
      measuredApproach(house, { paving });
      return paving.finish();
    };
    assert.deepEqual([...draw(streets, b).geometry.attributes.pavingType.array], [1, 1, 1, 1]);
    assert.equal(draw({ ...streets, [layer]: [] }, b), undefined);
    assert.equal(draw(streets, b.with(0, "other building")), undefined);
    assert.ok(study.patio.slice(-2).every(([x, y]) => insidePolygon(streets[layer][id], x * 10, y * 10)));
    assert.equal(houseSeats(houses, (_, close) => !close, terrain, () => ({})), undefined);
    const { base } = houseSeats(houses, () => true, terrain, () => ({})).get(b);
    const door = packed(row).panes.find(p => p.low < 1 && p.height > 5);
    for (const t of [-.5, 0, .5]) {
      const x = door.X + .25 * door.u - door.v * t * door.width;
      const y = door.Y + .25 * door.v + door.u * t * door.width;
      assert.ok(insidePolygon([study.patio.flat()], x, y));
      const lip = base + door.low - .5 - terrain.elevationAt(x, y) - pathHeight;
      assert.ok(lip > 0 && lip < .2, "door sill " + lip);
    }
  });
}

test("the Norfolk side and uphill Crawford flights meet their own footpaths", () => {
  for (const [row, layer, id, walk, ends] of [
    [6367, "drives", 1787, 1827, [[1287.821, -2487.72], [1285.076, -2492.829]]],
    [6945, "walks", 2285, 2285, [[4157.113, -1920.468], [4155.391, -1924.43]]],
  ]) {
    const b = byRow.get(row);
    const [, , primary] = stairs.find(([n]) => n === row);
    const study = photoPaths.find(([n]) => n === row)[1];
    const pad = [study.patio.flat()];
    assert.ok(study.onCourt(streets));
    assert.equal(study.onCourt({ ...streets, [layer]: [] }), false);
    assert.ok(ends.every(([x, y]) => insidePolygon(pad, x, y)));
    assert.ok(study.patio.filter(([x, y]) => insidePolygon(streets[layer][id], x * 10, y * 10)).length >= 2);
    for (const [x, y] of primary) {
      assert.ok(!insidePolygon(pad, x, y));
      assert.ok(insidePolygon(streets[layer][walk], x * 10, y * 10));
    }
    assert.equal(houseStreetView(b.with(0, "other building"), streets), undefined);
  }
});

test("Lincoln and Norfolk open only the pickets across their approach", () => {
  for (const [row, id] of [[6239, 1088], [6945, 625]]) {
    const path = streets.perimeters.fences.find(([i]) => i === id)[3];
    const gate = photoGates(n => n === row);
    const [left, right] = gate(id, "FENCE", path);
    const { patio } = photoPaths.find(([n]) => n === row)[1];
    assert.deepEqual(left.slice(0, -2), path.slice(0, 2));
    assert.deepEqual(right.slice(2), path.slice(2));
    assert.equal(gate(id, "FENCE", path.with(1, 0)), undefined);
    assert.equal(photoGates(() => false), undefined);
    const [x, y] = left.slice(-2), [a, b] = right;
    const d = Math.hypot(x - a, y - b) / 10;
    assert.ok(d > 4 && d < 4.75);
    for (const t of [0, .5, 1]) {
      const inside = insidePolygon([patio.flat()], (x + t * (a - x)) / 10, (y + t * (b - y)) / 10);
      assert.equal(inside, t === .5);
    }
  }
});

test("the Callender pickets end beside the gate and Soden keeps both fence runs", () => {
  for (const [row, id] of [[4806, 4829], [4846, 3574]]) {
    const path = streets.perimeters.fences.find(([i]) => i === id)[3];
    const gate = photoGates(n => n === row);
    const spans = gate(id, "FENCE", path);
    const left = spans[0].slice(-2);
    assert.equal(spans.length, row === 4806 ? 1 : 2);
    assert.deepEqual(spans[0].slice(0, 2), path.slice(0, 2));
    const ends = stairs.find(([n]) => n === row)[2].slice(0, 2);
    const [x, y] = left;
    if (row === 4806) {
      assert.deepEqual(spans[0].slice(0, -2), path.slice(0, -2));
      assert.ok(Math.abs(Math.hypot(path.at(-2) - x, path.at(-1) - y) / 10 - .6) < .01);
    } else {
      const [a, b] = spans[1], d = Math.hypot(a - x, b - y);
      assert.deepEqual(spans[1].slice(2), path.slice(2));
      assert.ok(Math.abs(d - 45) < .1);
      for (const [X, Y] of ends) {
        const t = ((10 * X - x) * (a - x) + (10 * Y - y) * (b - y)) / d;
        assert.ok(t > 2 && t < d - 2);
      }
    }
    assert.equal(gate(id, "WALL", path), undefined);
    assert.equal(gate(id, "FENCE", path.with(0, 0)), undefined);
    assert.equal(photoGates(() => false, () => "same")(id, "FENCE", path), "same");
  }
});

test("Pleasant keeps the rear court finishes separate from both street steps", () => {
  for (const [row, walk, tone] of [[4578, 3500, 1], [4593, 4880, -1]]) {
    const b = byRow.get(row);
    const { patio, stones: [rear], onCourt } = photoPaths.find(([i]) => i === row)[1];
    const ends = stairs.find(([n]) => n === row)[2];
    const [x, y] = ends[0];
    const build = (data, h = b) => {
      const paving = paths(data, P, new Group(), { w: 5, h: 5, mat: new MeshBasicMaterial() }, x, y, 150);
      measuredApproach(h, { paving, shrubs: [] });
      return paving.finish();
    };
    assert.equal(onCourt(streets), true);
    assert.equal(build({ ...streets, walks: streets.walks.with(walk, []) }), undefined);
    assert.equal(build(streets, b.with(0, "other")), undefined);
    const types = build(streets).geometry.attributes.pavingType.array;
    assert.deepEqual([...types], [...patio.map(() => 1), ...rear.map(() => tone)]);
    assert.ok(patio.some(([u, v]) => insidePolygon(streets.walks[walk], u * 10, v * 10)));
    for (const [i, [u, v]] of ends.entries()) {
      const street = row === 4593 ? i < 2 : i >= 2;
      assert.equal(insidePolygon([patio.flat()], u, v), street);
      assert.equal(insidePolygon([rear.flat()], u, v), !street);
    }
  }
});

test("the iron entry and lift replace only the matching fence segments at 46 Pleasant", () => {
  const gates = photoGates(row => row === 4593);
  for (const id of [4231, 5559, 14931]) {
    const path = streets.perimeters.fences.find(([i]) => i === id)[3];
    const spans = gates(id, "FENCE", path);
    if (id === 4231) assert.equal(spans, undefined);
    if (id === 14931) assert.deepEqual(spans, []);
    if (id === 5559) {
      assert.equal(spans.length, 1);
      assert.deepEqual(spans[0].slice(0, 2), path.slice(0, 2));
      assert.ok(Math.abs(Math.hypot(spans[0][2] - path[0], spans[0][3] - path[1]) / 10 - 3.92) < .02);
    }
    assert.equal(gates(id, "WALL", path), undefined);
    assert.equal(gates(id, "FENCE", path.with(1, 0)), undefined);
    assert.equal(photoGates(() => false, () => "survey")(id, "FENCE", path), "survey");
  }
});

test("the two planted front yards leave the trim and approaches clear", () => {
  for (const [row, west, east, south, north, height] of [
    [3940, -36, -27.4, -13.74, 4, 8],
    [5699, -31.47, -24.7, -19, 14, 7.5],
  ]) {
    const [X, Y] = index.rows[row].origin;
    const b = byRow.get(row), shrubs = [];
    const { axis: [u, v], patio, stones = [] } = photoPaths.find(([n]) => n === row)[1];
    measuredApproach(b, { shrubs, paving: { add: () => false } });
    assert.equal(shrubs.length, 0);
    measuredApproach(b, { shrubs, paving: { add: () => true } });
    assert.equal(shrubs.length, 3);
    const { leaves: { pos } } = generateTrees({ Vector3 }, shrubs.map(p => ["shrub", ...p]), 0, true);
    assert.ok(pos.length > 0);
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = -pos[i + 2];
      const depth = u * (x - X) + v * (y - Y);
      const along = -v * (x - X) + u * (y - Y);
      assert.ok(depth > west && depth < east && along > south && along < north, [row, depth, along]);
      assert.ok(pos[i + 1] < height);
      if (row === 5699) assert.ok(along < -8 || along > 8.2);
      for (const pad of [patio, ...stones]) assert.ok(!insidePolygon([pad.flat()], x, y));
    }
  }
});

test("Pearl's diagonal checks fill one pad, leaving both doorways and the slab distinct", () => {
  const row = 3940, b = byRow.get(row);
  const { patio, stones: [drive, other], inlay } = photoPaths.find(([i]) => i === row)[1];
  const ends = stairs.find(([i]) => i === row)[2];
  const area = ring => {
    const [x, y] = ring[0];
    return ring.reduce((a, [u, v], i) => {
      const [w, t] = ring[(i + 1) % ring.length];
      return a + (u - x) * (t - y) - (v - y) * (w - x);
    }, 0) / 2;
  };
  assert.equal(inlay.pad, drive);
  assert.deepEqual(inlay.tiles.map(([tone, parts]) => [tone, parts.length]), [[0xd5cec2, 36], [0x66666b, 25]]);
  for (const [, parts] of inlay.tiles) {
    assert.ok(parts.every(t => area(t) > 0));
    assert.ok(Math.abs(parts.reduce((sum, t) => sum + area(t), 0) - area(drive) / 2) < .002);
  }
  assert.deepEqual(patio.slice(1, 3), [drive[0], drive[3]]);
  const build = (data, house = b) => {
    const paving = paths(data, P, new Group(), { w: 5, h: 5, mat: new MeshBasicMaterial() }, ...ends[0].slice(0, 2), 150);
    measuredApproach(house, { paving, shrubs: [] });
    return paving.finish();
  };
  const { pavingType } = build(streets).geometry.attributes;
  const count = inlay.tiles.flatMap(([, tiles]) => tiles.flat()).length;
  assert.deepEqual([...pavingType.array], [...patio.map(() => 1), ...Array(count).fill(-1), ...other.map(() => 1)]);
  assert.equal(build({ ...streets, walks: streets.walks.with(2787, []) }), undefined);
  assert.equal(build(streets, b.with(0, "another house")), undefined);
  for (const [i, [x, y]] of ends.entries()) {
    assert.equal(insidePolygon([drive.flat()], x, y), i < 2);
    assert.equal(insidePolygon([other.flat()], x, y), i >= 2);
  }
});

test("Seckel's two entrances use the sidewalk and the low stoop meets the drive", () => {
  const { patio, stones: [side, rear], onCourt } = photoPaths.find(([i]) => i === 5406)[1];
  const ends = stairs.find(([i]) => i === 5406)[2];
  assert.ok(onCourt(streets));
  assert.equal(onCourt({ ...streets, walks: streets.walks.with(2330, []) }), false);
  for (const [i, patch] of [rear, patio, side].entries()) {
    const pavement = i ? streets.walks[2330] : streets.drives[8407];
    assert.ok(patch.filter(([x, y]) => insidePolygon(pavement, x * 10, y * 10)).length >= 2);
    for (const [j, [x, y]] of ends.entries())
      assert.equal(insidePolygon([patch.flat()], x, y), Math.floor(j / 2) === i);
  }
});

test("the Franklin walk reaches the door through one gap between the two beds", () => {
  const [id, kind, , path] = streets.perimeters.walls.find(([i, k]) => i === 795 && k === "RETWALL");
  const open = () => photoGates(row => row === 4897);
  const split = open();
  const [a, b] = split(id, kind, path);
  assert.deepEqual(a.slice(0, -2), path.slice(0, 38));
  assert.deepEqual(b.slice(2), path.slice(38));
  const [x, y] = a.slice(-2), dx = b[0] - x, dy = b[1] - y;
  const length = Math.hypot(dx, dy);
  assert.ok(length > 86 && length < 89);
  for (const [u, v] of photoPaths.find(([n]) => n === 4897)[1].pavers[0]) {
    const along = ((u * 10 - x) * dx + (v * 10 - y) * dy) / length;
    assert.ok(along > 6 && along < length - 6);
  }
  assert.equal(split(id, kind, path.with(36, 0)), undefined);
  assert.equal(split(id, "FENCE", path), undefined);
  assert.equal(photoGates(() => false), undefined);
  const row = index.rows[4897], version = row.file;
  try {
    row.file = "other";
    assert.equal(open(), undefined);
  } finally {
    row.file = version;
  }
});

test("only the common Windsor stair opens the return, and Thorndike keeps the brick turn beside the wing", () => {
  const id = 14092, run = streets.perimeters.fences.find(([i]) => i === id)[3];
  const gate = photoGates(row => row === 5699);
  const [left, right] = gate(id, "FENCE", run);
  assert.deepEqual(left.slice(0, -2), run.slice(0, -2));
  assert.deepEqual(right.slice(2), run.slice(-2));
  const [x, y] = left.slice(-2), [u, v] = right;
  const length = Math.hypot(u - x, v - y);
  assert.ok(length > 51 && length < 54);
  for (const [a, b] of stairs.find(([row]) => row === 5699)[2].slice(0, 2)) {
    const d = ((10 * a - x) * (u - x) + (10 * b - y) * (v - y)) / length;
    assert.ok(d > 3 && d < length - 3);
  }
  assert.equal(gate(id, "FENCE", run.with(0, 0)), undefined);
  assert.equal(gate(id, "WALL", run), undefined);
  assert.equal(photoGates(() => false), undefined);

  const { pavers: [walk] } = photoPaths.find(([n]) => n === 5705)[1];
  const ends = stairs.find(([n]) => n === 5705)[2];
  for (const [i, [a, b]] of ends.entries())
    assert.equal(insidePolygon([walk.flat()], a, b), i >= 2);
  assert.ok(walk.every(([a, b]) => !insidePolygon(streets.walks[3673], a * 10, b * 10)));
});

test("the Pleasant and Auburn steps clear the fence and William keeps its return", () => {
  for (const [row, id, width] of [[4544, 3471, 14.8], [4657, 4199, 4.5], [4661, 18157, .79]]) {
    const path = streets.perimeters.fences.find(([i]) => i === id)[3];
    const gate = photoGates(n => n === row);
    const spans = gate(id, "FENCE", path);
    assert.deepEqual(spans.at(-1).slice(-2), path.slice(-2));
    const [x, y] = spans.length === 2 ? spans[0].slice(-2) : path;
    const [a, b] = spans.at(-1);
    assert.ok(Math.abs(Math.hypot(a - x, b - y) / 10 - width) < .02);
    if (id === 18157) assert.deepEqual(spans[0].slice(2), path.slice(2));
    else {
      assert.deepEqual(spans[0].slice(0, 2), path.slice(0, 2));
      const tread = stairs.find(([n]) => n === row)[2].slice(id === 4199 ? 2 : 0);
      for (const [u, v] of tread) {
        const t = ((10 * u - x) * (a - x) + (10 * v - y) * (b - y)) / Math.hypot(a - x, b - y);
        assert.ok(t > 2 && t < width * 10 - 2, row + " clearance");
      }
    }
    assert.equal(gate(id, "WALL", path), undefined);
    assert.equal(gate(id, "FENCE", path.with(0, 0)), undefined);
    assert.equal(photoGates(() => false, () => "same")(id, "FENCE", path), "same");
  }
});

test("the opening on Chalk spans the stair and preserves both fence ends", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 5582)[3];
  const gate = photoGates(row => row === 4349);
  const [left, right] = gate(5582, "FENCE", path);
  assert.deepEqual(left.slice(0, 2), path.slice(0, 2));
  assert.deepEqual(right.slice(-2), path.slice(-2));
  const [x, y] = left.slice(-2), [a, b] = right;
  const run = Math.hypot(a - x, b - y);
  assert.ok(run > 57 && run < 60);
  for (const [u, v] of stairs.find(([n]) => n === 4349)[2]) {
    const t = ((10 * u - x) * (a - x) + (10 * v - y) * (b - y)) / run;
    assert.ok(t > 2 && t < run - 2, "post clearance");
  }
  assert.equal(gate(5582, "FENCE", path.with(0, 0)), undefined);
  assert.equal(gate(5582, "WALL", path), undefined);
  assert.equal(photoGates(() => false, () => "retained")(5582, "FENCE", path), "retained");
});

test("Clinton opens at the walk, Acorn ends at the porch and Seventh keeps its fence", () => {
  const path = id => streets.perimeters.fences.find(([key]) => key === id)[3];
  const gate = photoGates(row => row === 3696 || row === 5259 || row === 5565);
  const [left, right] = gate(18190, "FENCE", path(18190));
  const [x, y] = left.slice(-2), [u, v] = right;
  const width = Math.hypot(x - u, y - v) / 10;
  assert.ok(width > 5 && width < 5.6);
  const [[a, b], [c, d]] = stairs.find(([row]) => row === 5259)[2];
  const offset = ((x + u) / 20 - (a + c) / 2) * (c - a) + ((y + v) / 20 - (b + d) / 2) * (d - b);
  assert.ok(Math.abs(offset) < .15 * Math.hypot(c - a, d - b));
  assert.deepEqual(left.slice(0, 4), path(18190).slice(0, 4));
  assert.deepEqual(right.slice(2), path(18190).slice(4));
  const [rail] = gate(14661, "FENCE", path(14661));
  assert.deepEqual(rail.slice(2), path(14661).slice(2));
  const trim = Math.hypot(rail[0] - path(14661)[0], rail[1] - path(14661)[1]) / 10;
  assert.ok(trim > 1.7 && trim < 1.9);
  for (const id of [18190, 14661]) {
    assert.equal(gate(id, "FENCE", path(id).with(0, 0)), undefined);
    assert.equal(gate(id, "WALL", path(id)), undefined);
  }
  assert.equal(gate(535, "FENCE", path(535)), undefined);
});

test("the two Gore gates follow separate close models on one continuous survey line", () => {
  const lines = streets.perimeters.fences;
  const path = lines.find(([id]) => id === 2647)[3];
  const other = () => "other gate";
  const gate = (...rows) => photoGates(row => rows.includes(row), other);
  assert.equal(gate(), other);
  const both = gate(6732, 6741);
  const [left, middle, right] = both(2647, "FENCE", path);
  assert.deepEqual(left.slice(0, -2), path.slice(0, -2));
  assert.deepEqual(right.slice(-2), path.slice(-2));
  assert.deepEqual(gate(6732)(2647, "FENCE", path), [left, [...middle.slice(0, 2), ...path.slice(-2)]]);
  assert.deepEqual(gate(6741)(2647, "FENCE", path), [[...path.slice(0, -2), ...middle.slice(-2)], right]);
  assert.equal(both(2647, "HEDGE", path), other());
  assert.equal(both(2647, "FENCE", path.with(0, path[0] + 1)), other());
  assert.equal(both(2523, "FENCE", path), other());
});

test("a direct visit to 6 Tremont faces its bay instead of the house at 4", () => {
  const b = byRow.get(5303);
  assert.equal(houseStreetView(b, {}), undefined);
  assert.equal(houseStreetView(b.with(0, "441-43"), streets), undefined);
  const [x, y, tx, ty] = houseStreetView(b, streets);
  const nav = createNavigator(streets.paths), street = nav.nearest(x, y);
  assert.equal(nav.sample(street).name, "Tremont St");
  assert.ok(street.dist < .1);
  assert.ok(b[3].some(ring => insidePolygon(ring, 10 * tx, 10 * ty)));
  assert.equal(createWalls(B.filter(other => other !== b)).reach(x, y, tx - x, ty - y), 1);
});

test("the two Illustrated Otis entrances open independently on the same survey line", () => {
  const line = id => streets.perimeters.fences.find(([n]) => n === id)[3];
  const path = line(2891);
  function run(old, paired, type = "FENCE", points = path) {
    const other = gateOpenings(new Set(old ? [5764] : []), districtGates);
    return photoGates(row => paired && row === 5777, other)?.(2891, type, points);
  }
  const [a, b, c] = run(true, true);
  assert.deepEqual(run(true, false), [a, [...b.slice(0, 2), ...path.slice(2)]]);
  assert.deepEqual(run(false, true), [[...path.slice(0, 2), ...b.slice(-2)], c]);
  assert.equal(run(false, false), undefined);
  assert.equal(run(true, true, "HEDGE"), undefined);
  assert.equal(run(true, true, "FENCE", [path[0] - 1, ...path.slice(1)]), undefined);
  const [x, y] = b.slice(-2), [u, v] = c;
  assert.ok(Math.abs(Math.hypot(x - u, y - v) / 10 - 12.82) < .05);
  const [X, Y] = index.rows[5777].origin;
  const { axis: [east, north] } = photoPaths.find(([r]) => r === 5777)[1];
  const along = (i, j) => -north * (i / 10 - X) + east * (j / 10 - Y);
  assert.ok(along(x, y) > 5.8 && along(u, v) < -5.95);
  const gate = photoGates(n => n === 5420);
  assert.equal(gate(748, "FENCE", line(748)), undefined);
  const [end] = gate(14108, "FENCE", line(14108));
  assert.deepEqual(end.slice(0, 2), line(14108).slice(0, 2));
  assert.ok(Math.abs(Math.hypot(end[2] - end[0], end[3] - end[1]) / 10 - 2.48) < .01);
});

test("the Inman entry surround leaves the upper glass visible", () => {
  const { groups, panes } = packed(6601);
  const light = panes.find(p => Math.hypot(p.X - 2948.178, p.Y + 2147.571, p.low - 4.7) < .01);
  assert.ok(light && Math.abs(light.width - 1.9) < .01);
  const { X, Y, low, u, v } = light;
  const outward = new Vector3(u, v, 0);
  const ray = new Ray(new Vector3(), outward), hit = new Vector3();
  const faces = groups.flatMap(g => g.faces).map(f => f.map(p => new Vector3(...p)));
  for (const side of [-.74, 0, .74]) for (const height of [2.85, 4.23, 6.44]) {
    ray.origin.set(X - v * side, Y + u * side, low + height);
    for (const f of faces) {
      if (ray.intersectTriangle(...f, false, hit)) assert.ok(hit.distanceTo(ray.origin) > 1);
    }
  }
});

test("the Irving rear landing ends short of the iron fence", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 17174)[3];
  assert.deepEqual(path, [1399, -7358, 1092, -7306]);
  const [[a, b], [x, y]] = [[path[0] / 10, path[1] / 10], [path[2] / 10, path[3] / 10]];
  const len = Math.hypot(a - x, b - y), u = (a - x) / len, v = (b - y) / len;
  // Include the .27 ft post caps at both ends of the run.
  const fence = new Box3(new Vector3(-.135, -.135, -1), new Vector3(len + .135, .135, 3.6));
  const local = ([e, n, h]) =>
    new Vector3((e - x) * u + (n - y) * v, (n - y) * u - (e - x) * v, h);
  for (const face of packed(8192).groups.flatMap(g => g.faces))
    assert.ok(!fence.intersectsTriangle(new Triangle(...face.map(local))));
});

test("the Madison greenhouse reflects the sky without changing the house lights", () => {
  const row = 1949, entry = index.rows[row];
  const { panes } = packed(row);
  assert.equal(panes.length, 18);
  const glass = panes.filter(p => p.exterior);
  assert.equal(glass.length, 4);
  assert.deepEqual(glass.map(p => Math.round(100 * p.width)).sort((a, b) => a - b), [143, 158, 562, 593]);
  for (const stale of [{ file: "changed" }, { id: "other" }]) {
    const regular = packed(row, { ...entry, ...stale }).panes;
    assert.deepEqual(regular, panes.map(({ exterior, ...p }) => p));
  }
});

test("the hedge at Irving Terrace leaves both stairs clear of the foliage", () => {
  const b = byRow.get(8192), [X, Y] = index.rows[8192].origin, shrubs = [];
  const { axis: [u, v], patio } = photoPaths.find(([n]) => n === 8192)[1];
  measuredApproach(b, { shrubs, paving: { add: () => false } });
  assert.deepEqual(shrubs, []);
  measuredApproach(b, { shrubs, paving: { add: () => true } });
  assert.equal(shrubs.length, 9);
  const { leaves: { pos } } = generateTrees({ Vector3 }, shrubs.map(p => ["shrub", ...p]), 0, true);
  assert.ok(pos.length > 0);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = -pos[i + 2];
    const depth = u * (x - X) + v * (y - Y);
    assert.ok(depth > -23.85 && depth < -20, depth);
    assert.ok(!insidePolygon([patio.flat()], x, y));
  }
});

test("the gates at 6 and 8 Tremont work together and with either close model missing", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 1172)[3];
  const run = (...rows) => photoGates(row => rows.includes(row))?.(1172, "FENCE", path);
  const [a, b, c] = run(5303, 5346);
  assert.deepEqual(run(5303), [a, [...b.slice(0, 2), ...path.slice(2)]]);
  assert.deepEqual(run(5346), [[...path.slice(0, 2), ...b.slice(-2)], c]);
  assert.equal(run(), undefined);
  assert.deepEqual(c.slice(2), path.slice(2));
  const [x, y] = b.slice(-2), [u, v] = c;
  assert.ok(Math.abs(Math.hypot(x - u, y - v) / 10 - 6.43) < .1);
  const { patio } = photoPaths.find(([n]) => n === 5346)[1];
  for (const [i, j] of [[x, y], [u, v]]) assert.ok(insidePolygon([patio.flat()], i / 10, j / 10));
});

test("the shared parcel views identify only the supported entrances", () => {
  for (const [row, address, evidence] of [
    [4956, "410 Franklin St", /screen divisions/], [6003, "28 Willow St", /tread caps/],
    [6040, "319 Columbia St", /rear door/], [6124, "323–327 Columbia St", /inside the fence/],
    [6899, "14–16 Warren St", /fanlight/],
  ]) {
    const b = byRow.get(row), parcel = P[b[5][0][0]];
    assert.equal(houseAddress(b, parcel), address);
    assert.equal(houseAddress(b.with(0, "other"), parcel), undefined);
    assert.equal(houseAddress(b, parcel.with(1, "other")), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
    assert.match(modelNote(b, true), evidence);
    assert.doesNotMatch(modelNote(b), evidence);
  }
});

test("the entrance finishes follow only these versions of Franklin, Willow and Warren", () => {
  for (const [row, color, kind] of [
    [4956, "#776c61", "cedar"], [6003, "#6d4a47", "cedar"],
    [6003, "#84605a", "brick"], [6899, "#4c3f3d", "brick"],
  ]) {
    const entry = index.rows[row];
    for (const changes of [{}, { file: row + ".bin?v=other" }, { id: "other" }]) {
      const { groups } = packed(row, { ...entry, ...changes });
      const group = groups.find(g => g.paint === color && g.kind !== "brick");
      assert.equal(group.finish, Object.keys(changes).length ? undefined : kind);
      if (row === 6899) {
        const roof = groups.find(g => g.kind === "roof");
        assert.deepEqual(roof.slate?.slice(1), Object.keys(changes).length ? undefined : ["#77695f", .15, .219]);
      }
    }
  }
});

test("the two neighbors of 109 Gore and the paired addresses stay distinct", () => {
  for (const [row, address, evidence] of [
    [4520, "15–17 Pleasant Pl", /side hood/], [5839, "168–170 Webster Ave", /screen profiles/],
    [6756, "111 Gore St", /Panel relief/], [6804, "16 Fifth St", /fanlight/],
  ]) {
    const b = byRow.get(row), parcel = P[b[5][0][0]];
    assert.equal(houseAddress(b, parcel), address);
    assert.equal(houseAddress(b.with(0, "other"), parcel), undefined);
    assert.equal(houseAddress(b, parcel.with(1, "other")), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
    assert.match(modelNote(b, true), evidence);
    assert.doesNotMatch(modelNote(b), evidence);
  }
  assert.equal(houseAddress(B.find(b => b[4] === 6794), P[byRow.get(6756)[5][0][0]]), undefined);
});

test("the brick below the two entries follows each measured version", () => {
  for (const [row, color] of [[6756, "#a4573a"], [6804, "#8a5a4c"]]) {
    const entry = index.rows[row];
    for (const changes of [{}, { file: row + ".bin?v=other" }, { id: "other" }]) {
      const { groups } = packed(row, { ...entry, ...changes });
      const group = groups.find(g => g.paint === color && g.kind !== "brick");
      assert.equal(group.finish, Object.keys(changes).length ? undefined : "brick");
    }
  }
});

test("the parcel name does not override a matched entrance", () => {
  for (const [row, address, evidence] of [
    [4226, "22 Fairmont St", /granite step/], [5000, "429 Franklin St", /porch rail/],
    [5352, "9 Hamlin St", /teal shade/], [5658, "53 Eighth St", /width of the gate/],
    [5735, "63–69 Fulkerson St", /Repeated doors/], [5931, "346 Harvard St", /hedge sizes/],
  ]) {
    const b = byRow.get(row), parcel = P[b[5][0][0]];
    assert.equal(houseAddress(b, parcel), address);
    assert.equal(houseAddress(b.with(0, "other"), parcel), undefined);
    assert.equal(houseAddress(b, parcel.with(1, "other")), undefined);
    assert.equal(houseAddress(b, parcel.with(2, "other")), undefined);
    assert.match(modelNote(b, true), evidence);
    assert.doesNotMatch(modelNote(b), evidence);
  }
});

test("the shingles at 53 Eighth leave the painted lower story alone", () => {
  const entry = index.rows[5658];
  for (const changes of [{}, { file: "5658.bin?v=other" }, { id: "other" }]) {
    const { groups } = packed(5658, { ...entry, ...changes });
    const group = paint => groups.find(g => g.paint === paint);
    assert.equal(group("#7690a3").finish, undefined);
    assert.equal(group("#cdb98a").finish, Object.keys(changes).length ? undefined : "cedar");
  }
});

test("the Eighth Street route passes between the two fence returns", () => {
  const b = byRow.get(5658), gate = photoGates(row => row === 5658);
  const path = streets.perimeters.fences.find(([id]) => id === 106)[3];
  const [left, right] = gate(106, "FENCE", path);
  assert.deepEqual(left.slice(0, 2), path.slice(0, 2));
  assert.deepEqual(right.slice(-2), path.slice(-2));
  const [x, y, , , u, v] = houseCourt(b, streets);
  const side = (a, c) => ((a / 10 - x) * (v - y) - (c / 10 - y) * (u - x)) / Math.hypot(u - x, v - y);
  assert.ok(side(...left.slice(-2)) < -1.6 && side(...right) > 1.6);
  assert.equal(gate(106, "HEDGE", path), undefined);
  assert.equal(gate(106, "FENCE", path.with(0, path[0]+1)), undefined);
  assert.equal(photoGates(row => row === 5352)?.(106, "FENCE", path), undefined);
  assert.equal(houseCourt(b, { ...streets, drives: [] }), undefined);
});

test("the street and rear houses on the Decatur parcel keep separate addresses", () => {
  const front = byRow.get(4166), rear = B.find(b => b[4] === 4186);
  const parcel = P[front[5][0][0]];
  assert.equal(parcel[0], "9 Decatur St");
  assert.equal(P[rear[5][0][0]], parcel);
  assert.equal(houseAddress(front, parcel), "7 Decatur St");
  assert.match(modelNote(front, true), /construction photo shows three window openings/);
  assert.doesNotMatch(modelNote(front), /construction photo/);
  assert.equal(houseAddress(rear, parcel), undefined);
  assert.equal(houseAddress(front.with(0, rear[0]), parcel), undefined);
  assert.equal(houseAddress(front, parcel.with(1, "another lot")), undefined);
  assert.equal(houseAddress(front, parcel.with(2, "another parcel")), undefined);
});

test("the path to 7 Decatur passes through the fence only with the measured stair", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 12823)[3];
  const gate = photoGates(row => row === 4166);
  const [a, b] = gate(12823, "FENCE", path);
  assert.deepEqual(a.slice(0, -2), path.slice(0, 2));
  assert.deepEqual(b.slice(2), path.slice(2));
  const pad = photoPaths.find(([row]) => row === 4166)[1].patio;
  const [x, y] = pad[0], w = Math.hypot(pad[1][0] - x, pad[1][1] - y);
  const along = (u, v) => ((u / 10 - x) * (pad[1][0] - x) + (v / 10 - y) * (pad[1][1] - y)) / w;
  assert.ok(along(...a.slice(-2)) > w + .3 && along(...b) < -.3);
  assert.equal(gate(12823, "FENCE", path.with(4, 0)), undefined);
  assert.equal(photoGates(row => row === 4186)?.(12823, "FENCE", path), undefined);
});

test("the Putnam stair and newels fit between the two fence returns", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 17087)[3];
  const gate = photoGates(row => row === 3658);
  const [a, b] = gate(17087, "FENCE", path);
  assert.deepEqual(a.slice(0, -2), path.slice(0, 6));
  assert.deepEqual(b.slice(2), path.slice(6));
  const [[x, y], [u, v]] = stairs.find(([row]) => row === 3658)[2];
  const w = Math.hypot(u - x, v - y);
  const along = (X, Y) => ((X / 10 - x) * (u - x) + (Y / 10 - y) * (v - y)) / w;
  assert.ok(along(...a.slice(-2)) < -.4 && along(...b) > w + .4);
  assert.equal(gate(17087, "HEDGE", path), undefined);
  assert.equal(gate(17087, "FENCE", path.with(4, 0)), undefined);
  assert.equal(photoGates(row => row === 3858)(17087, "FENCE", path), undefined);
});

test("the gate at 6 Tremont opens only on the original path for that flight", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 1172)[3];
  const other = () => "other gate";
  const gate = photoGates(row => row === 5303, other);
  const [a, b] = gate(1172, "FENCE", path);
  assert.deepEqual(a.slice(0, -2), path.slice(0, 2));
  assert.deepEqual(b.slice(2), path.slice(2));
  assert.equal(gate(1172, "HEDGE", path), other());
  assert.equal(gate(1172, "FENCE", path.with(2, path[2] + 1)), other());
  assert.equal(photoGates(row => row === 5711, other)(1172, "FENCE", path), other());
});

test("Tremont, Thorndike and Gore line up with the gaps, Trowbridge keeps both hedge runs", () => {
  const gate = photoGates(() => true);
  const lines = streets.perimeters.fences;
  const path = key => lines.find(([id]) => id === key)[3];
  const gore = gate(2647, "FENCE", path(2647));
  for (const [row, [before, after]] of [
    [5303, gate(1172, "FENCE", path(1172))], [5711, gate(2523, "FENCE", path(2523))],
    [6732, gore], [6741, gore.slice(1)], [3858, gate(14625, "FENCE", path(14625))],
  ]) {
    const [[x, y], [u, v]] = stairs.find(([n]) => n === row)[2];
    const [a, b] = before.slice(-2), [c, d] = after;
    const width = Math.hypot(c - a, d - b) / 10;
    assert.ok(width > 3 && width < 5, row + " gate span");
    const offset = ((a + c) / 20 - (x + u) / 2) * (u - x) + ((b + d) / 20 - (y + v) / 2) * (v - y);
    assert.ok(Math.abs(offset) < .6 * Math.hypot(u - x, v - y), row + " alignment");
  }
  const [south] = gate(20016, "HEDGE", path(20016));
  const [north] = gate(20181, "HEDGE", path(20181));
  assert.deepEqual(south.slice(2), path(20016).slice(4));
  assert.deepEqual(north.slice(0, -2), path(20181).slice(0, -2));
  assert.equal(gate(20016, "FENCE", path(20016)), undefined);
});

function packed(row, entry = index.rows[row]) {
  const bytes = readFileSync(new URL("walk/house-details/" + row + ".bin", root));
  return readDetail(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), entry);
}

function detailBatches(row, detail, panels) {
  const lists = {};
  function batch(kind) {
    return { mat: { uuid: kind }, extend(list, owner) {
      assert.equal(owner, row);
      lists[kind] = list;
    } };
  }
  const surfaces = Object.fromEntries(["wall", "paint", "brick", "roof"].map(kind =>
    [kind, { batch: batch(kind), tint: [1, 1, 1] }]));
  if (panels) surfaces.tiles = { ...panels, batch: batch("tiles") };
  const panes = drawDetail(detail, row, { surfaces, linear: hex => new Color(hex).toArray(), pane() {} });
  assert.equal(panes, index.rows[row].panes);
  assert.equal(Object.values(lists).reduce((n, list) => n + list.xyz.length, 0), 9 * detail.triangles);
  return lists;
}

test("only the measured slate pitches pick up the mansard courses", () => {
  for (const [row, count, hex] of [
    [5351, 4, "#4b4a4b"],
    [4354, 28, "#57515b"], [4682, 11, "#565761"],
    [4661, 69, "#7a6156"],
    [5303, 48, "#8d6660"], [5337, 25, "#4b4848"], [5371, 39, "#4d5157"], [5939, 36, "#7d7d82"],
  ]) {
    const entry = index.rows[row];
    const slate = detailBatches(row, packed(row));
    const color = new Color(hex).toArray();
    const painted = slate.roof.cols.filter((v, i) => v === color[i % 3]);
    assert.equal(painted.length, 9 * count);
    assert.ok(slate.roof.uv.every(Number.isFinite));
    for (const changed of [{ id: "another building" }, { file: row + ".bin?v=other" }]) {
      const fallback = detailBatches(row, packed(row, { ...entry, ...changed }));
      // Inman's shallower skirt already gets the general roof texture.
      const moved = row === 5939 ? 0 : 9 * count;
      assert.equal(slate.roof.xyz.length - fallback.roof.xyz.length, moved);
      // William also moves the 108 red foundation faces from paint to brick.
      const brick = row === 4661 ? 108 * 9 : 0;
      assert.equal(fallback.paint.xyz.length - slate.paint.xyz.length, moved + brick);
      assert.notDeepEqual(slate.roof.cols, fallback.roof.cols);
      assert.deepEqual(slate.wall, fallback.wall);
    }
  }
});

test("the three tile fronts at 204 Prospect reuse their six triangles, leaving the sign and returns alone", () => {
  const row = 5748, b = byRow.get(row), entry = index.rows[row];
  const detail = packed(row);
  const panels = prospectTiles(b);
  assert.ok(panels);
  assert.equal(prospectTiles(b.with(0, "different building")), undefined);
  assert.equal(prospectTiles(b.with(4, 5901)), undefined);
  assert.equal(prospectTiles(b, { ...entry, file: "5748.bin?v=other" }), undefined);
  assert.equal(prospectTiles(b, { ...entry, id: "other" }), undefined);
  const draw = show => detailBatches(row, detail, show ? panels : undefined);
  const plain = draw(false), tiled = draw(true);
  assert.deepEqual(tiled.wall, plain.wall);
  assert.deepEqual(tiled.roof, plain.roof);
  assert.equal(plain.paint.xyz.length - tiled.paint.xyz.length, 54);
  assert.equal(tiled.tiles.xyz.length, 54);
  assert.equal(tiled.tiles.uv.length, 36);
  assert.ok(tiled.tiles.uv.every(q => q > 0 && q < 1));
  const levels = tiled.tiles.xyz.filter((_, i) => i % 3 === 1);
  assert.deepEqual([...new Set(levels)].sort((a, b) => a - b), [.2, 2.3, 4.4, 10.4, 10.7, 13.4]);
  assert.deepEqual(draw(false), plain);
});

test("the 204 Prospect paving reaches the entry only with all three mapped edges", () => {
  const b = byRow.get(5748);
  function entrance(data, house = b) {
    const material = { w: 5, h: 5, mat: new MeshBasicMaterial() };
    const pavement = paths(data, P, new Group(), material, 3220, -2760, 150);
    let ring;
    measuredApproach(house, { paving: { add(...args) {
      ring = args[3].pavers[0];
      return pavement.add(...args);
    } } });
    const mesh = pavement.finish();
    if (mesh) {
      assert.deepEqual([...mesh.geometry.attributes.pavingType.array], Array(ring.length).fill(3));
      return ring;
    }
  }
  const ring = entrance(streets);
  assert.deepEqual(ring.slice(0, 2).flat().map(x => Math.round(x * 10)), streets.parking[448][0].slice(74, 78));
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const { base } = houseSeats(new Map([[5748, b]]), () => true, terrain, () => ({ bottom: 0 })).get(b);
  const { panes } = packed(5748);
  const door = panes.find(p => p.height > 6 && p.low < 1);
  for (const t of [-.5, 0, .5]) {
    const x = door.X - door.v * door.width * t, y = door.Y + door.u * door.width * t;
    assert.ok(insidePolygon([ring.flat()], x, y));
    const sill = base + door.low - terrain.elevationAt(x, y) - pathHeight;
    assert.ok(sill > 0 && sill < .1, String(sill));
  }
  for (const layer of ["parking", "walks", "perimeters"])
    assert.equal(entrance({ ...streets, [layer]: [] }), undefined);
  assert.equal(entrance(streets, b.with(0, "other")), undefined);
});

function drawPack(row, record = index.rows[row], extras = []) {
  const bytes = readFileSync(new URL(`walk/house-details/${row}.bin`, root));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const lists = {};
  const surfaces = Object.fromEntries(["wall", "paint", "brick", "roof", ...extras].map(k =>
    [k, { batch: { mat: { uuid: k }, extend(list) { lists[k] = list; } }, tint: [1, 1, 1] }]));
  const detail = readDetail(data, record);
  drawDetail(detail, row, { surfaces, linear: hex => new Color(hex).toArray(), pane() {} });
  return lists;
}

test("shade stays inside the porch under the upper room at 30 Chalk", () => {
  const row = 4349, entry = index.rows[row], [X, Y] = entry.origin;
  const porch = drawPack(row), before = drawPack(row, { ...entry, file: "changed" });
  assert.deepEqual(drawPack(row, { ...entry, id: "other" }), before);
  let shaded = 0;
  for (const [kind, { xyz, cols }] of Object.entries(porch)) {
    assert.deepEqual(xyz, before[kind].xyz);
    for (let i = 0; i < xyz.length; i += 3) {
      if (cols[i] === before[kind].cols[i]) continue;
      const x = xyz[i] - X, y = -xyz[i+2] - Y;
      const depth = -.62987 * x - .7767 * y;
      assert.ok(depth > -27.3 && depth <= -19.3);
      assert.ok(xyz[i+1] >= 3.3 && xyz[i+1] <= 11.45);
      assert.ok(cols[i] < before[kind].cols[i]);
      shaded++;
    }
  }
  assert.ok(shaded > 100);
});

test("the skirt at 199 Hamilton stops where the upper bay shingles begin", () => {
  const entry = index.rows[4041], extra = ["cedar", "scallop"];
  const front = drawPack(4041, entry, extra);
  const heights = batch => batch.xyz.filter((_, i) => i % 3 === 1);
  // Left and right flares plus the estimated short returns.
  assert.equal(front.scallop.xyz.length, (28 + 20 + 16 + 8) * 9);
  assert.deepEqual([...new Set(heights(front.scallop))].sort((a, b) => a - b), [12.2, 13.8]);
  assert.ok(front.cedar.xyz.length > front.scallop.xyz.length);
  assert.ok(Math.max(...heights(front.cedar)) > 25);
  const fallback = drawPack(4041);
  assert.equal(fallback.wall.xyz.length, front.wall.xyz.length + front.cedar.xyz.length + front.scallop.xyz.length);
  for (const changed of [{ id: "other" }, { file: "4041.bin?v=new" }])
    assert.deepEqual(drawPack(4041, { ...entry, ...changed }, extra), fallback);
});

test("33 Hancock keeps both painted courses in its clapboard batch", () => {
  const entry = index.rows[5079];
  const { wall, paint } = drawPack(5079);
  const colors = ["#a59a90", "#bcc2bc"].map(hex => new Color(hex).toArray());
  const heights = [[], []];
  for (let i = 0; i < wall.xyz.length; i += 3) {
    const z = wall.xyz[i + 1];
    const band = colors.findIndex(rgb => rgb.every((v, j) => Math.abs(wall.cols[i + j] - v * wallTone(z)) < 1e-6));
    if (band >= 0) heights[band].push(z);
  }
  assert.ok(heights[0].length && heights[1].length);
  assert.ok(Math.abs(Math.max(...heights[0]) - 11.4) < .01);
  assert.ok(Math.abs(Math.min(...heights[1]) - 11.4) < .01);
  for (const stale of [{ id: "different house" }, { file: "5079.bin?v=other" }]) {
    const fallback = drawPack(5079, { ...entry, ...stale });
    assert.equal(wall.xyz.length - fallback.wall.xyz.length, 3 * (heights[0].length + heights[1].length));
    assert.equal(fallback.paint.xyz.length - paint.xyz.length, wall.xyz.length - fallback.wall.xyz.length);
  }
});

test("Kelly, Pleasant and Otis have square shingles on the steep faces only", () => {
  for (const [row, count, hex] of [[4435, 465, "#7a3a38"], [4544, 389, "#d2a23c"], [6137, 556, "#a19d98"]]) {
    const entry = index.rows[row], original = drawPack(row);
    const drawn = drawPack(row, entry, ["cedar"]);
    const color = new Color(hex).toArray();
    assert.equal(drawn.cedar.xyz.length, 9 * count);
    assert.ok(drawn.cedar.uv.every(Number.isFinite));
    assert.ok(drawn.cedar.cols.every((v, i) =>
      Math.abs(v - color[i % 3] * wallTone(drawn.cedar.xyz[i - i % 3 + 1])) < 1e-6));
    assert.equal(drawn.wall, undefined);
    assert.deepEqual(drawn.roof, original.roof);
    assert.deepEqual(drawn.paint, original.paint);
    for (const stale of [{ id: "other" }, { file: row + ".bin?v=other" }]) {
      assert.deepEqual(drawPack(row, { ...entry, ...stale }, ["cedar"]), original);
    }
  }
});

test("the William Street brick stops at the cream sill", () => {
  const entry = index.rows[4661], drawn = drawPack(4661);
  const heights = drawn.brick.xyz.filter((_, i) => i % 3 === 1);
  assert.equal(heights.length, 108 * 3);
  assert.ok(Math.abs(Math.max(...heights) - 4.6) < .01);
  assert.equal(drawPack(4661, { ...entry, id: "other" }).brick, undefined);
  assert.equal(drawPack(4661, { ...entry, file: "missing" }).brick, undefined);
});

test("secondary siding keeps the measured colors and changes courses at the recorded heights", () => {
  const extras = ["boards", "cedar", "scallop", "buffBrick", "ashlar"];
  for (const [row, bands] of [
    [5352, [["boards", "#43bfc3", 3.1, 23.33]]],
    [4566, [["brick", "#74483f", -2.07, 2.4]]],
    [4971, [["boards", "#9b9d99", 3.8, 13.5]]],
    [6073, [["wall", "#b3ae9e", -2.35, 1.7]]],
    [6898, [["wall", "#c8c2b0", -1.935, 7.45], ["boards", "#77797a", 26.50, 35.745]]],
    [4082, [["ashlar", "#bcbcb0", -2.64, 13.90]]],
    [4672, [["boards", "#363c50", 2.25, 12.1]]],
    [4857, [["boards", "#8e2f38", -2.1, 29.52]]],
    [4934, [["boards", "#b18a62", 3.06, 32.52]]],
    [5312, [["ashlar", "#ac9986", -3.73, 14.15]]],
    [5420, [["boards", "#8a4a3c", -1.29, 13.1], ["boards", "#935346", -1.29, 13.1],
      ["boards", "#e2dfd6", -1.29, 26.155]]],
    [8192, [["scallop", "#416570", 13.585, 39.735]]],
    [4593, [["scallop", "#62697c", 24.9, 33.4], ["brick", "#6f463c", -2.28, 3.4]]],
    [5749, [["boards", "#c6ccd6", 13.8, 19.54]]],
    [6779, [["wall", "#44616c", -1.47, 12.62]]],
    [6974, [["brick", "#7a3b35", -2.19, 2.05]]],
    [4617, [["brick", "#7c3a36", -1.82, 4.2], ["cedar", "#85797b", 4.2, 27.5]]],
    [4413, [["scallop", "#bca693", 22.37, 32.615]]],
    [5062, [["cedar", "#445f7c", 4.795, 18.81]]],
    [3696, [["brick", "#8a4a3a", -1.695, 2.6]]],
    [5565, [["buffBrick", "#a08a70", -1.835, 9.62]]],
    [5498, [["brick", "#96504a", -2.065, 2.7], ["scallop", "#587058", 20.2, 28.8]]],
    [6799, [["wall", "#7d5a4c", -2.10, 12.15]]],
    [5746, [["scallop", "#cbc5b8", 10.9, 24.35]]],
    [5619, [["brick", "#7b4b3e", -2.1, 10.6]]],
    [6973, [["brick", "#7a4a42", -2.34, 3]]],
    [6273, [["brick", "#75504a", -2.02, 3.6]]],
    [6442, [["brick", "#6e5c55", -2.23, 2.1]]],
    [6764, [["brick", "#5b3630", -2.92, 3.7]]],
    [4259, [["boards", "#7d5f66", 4, 39.65], ["brick", "#7a3a30", -2.17, 3.4]]],
    [4349, [["boards", "#c4b896", 12, 21.9]]],
    [5029, [["brick", "#70403a", -2.275, 1.5], ["cedar", "#8a908b", 1.5, 4.6], ["boards", "#8b7d74", 4.6, 34.295]]],
    [5561, [["boards", "#7f8766", 4.1, 13.6]]],
    [6140, [["scallop", "#adb091", 25.4, 32.6]]],
    [6527, [["cedar", "#c49f75", 3.1, 26.68]]],
  ]) {
    const entry = index.rows[row];
    const drawn = drawPack(row, entry, extras);
    let moved = 0;
    // Only the three sloping skirts on Pleasant. Keep the upper caps
    // and the seven dormers with the regular roof.
    if (row === 4593) assert.equal(drawn.scallop.xyz.length, (26 + 24 + 12) * 9);
    for (const [kind, hex, low, high] of bands) {
      const { xyz, cols, uv } = drawn[kind];
      const color = new Color(hex).toArray(), heights = [];
      assert.ok(uv.every(Number.isFinite) && uv.length * 3 === xyz.length * 2);
      for (let i = 0; i < xyz.length; i += 3) {
        const z = xyz[i + 1], shade = kind === "brick" || kind === "buffBrick" ? 1 : wallTone(z);
        if (color.every((v, j) => Math.abs(cols[i + j] - v * shade) < 1e-6)) heights.push(z);
      }
      assert.ok(Math.abs(Math.min(...heights) - low) < .01, `${row} ${kind} base`);
      assert.ok(Math.abs(Math.max(...heights) - high) < .01, `${row} ${kind} top`);
      moved += heights.length * 3;
    }
    const size = lists => Object.values(lists).reduce((n, { xyz }) => n + xyz.length, 0);
    for (const stale of [{ id: "other" }, { file: row + ".bin?v=new" }]) {
      const fallback = drawPack(row, { ...entry, ...stale }, extras);
      assert.equal(size(drawn), size(fallback));
      assert.equal(fallback.paint.xyz.length - drawn.paint.xyz.length, moved);
      for (const key of extras) assert.equal(fallback[key], undefined);
    }
    assert.equal(size(drawPack(row)), size(drawn));
  }
});

test("Prince ashlar follows the bay courses and Franklin keeps the panel seams", () => {
  const { ashlar } = drawPack(4082, index.rows[4082], ["ashlar"]);
  assert.equal(byRow.get(4082)[9]?.tone ?? 4082 % 4, 2);
  for (let i = 0; i < ashlar.xyz.length / 3; i++)
    assert.ok(Math.abs(6.5 * ashlar.uv[2 * i + 1] + .52 - ashlar.xyz[3 * i + 1]) < .001);
  const row = 4897, entry = index.rows[row], fitted = drawPack(row);
  assert.equal(fitted.wall, undefined);
  for (const stale of [{ id: "other" }, { file: row + ".bin?v=new" }]) {
    const old = drawPack(row, { ...entry, ...stale });
    assert.ok(old.wall.xyz.length > 0);
    assert.equal(fitted.paint.xyz.length, old.paint.xyz.length + old.wall.xyz.length);
    assert.deepEqual(fitted.brick.xyz, old.brick.xyz);
    assert.deepEqual(fitted.roof.xyz, old.roof.xyz);
  }
});

test("the open arches on West keep the painted brick on the right wall", () => {
  const entry = index.rows[5722];
  const extras = ["buffBrick"];
  const { buffBrick, paint, brick } = drawPack(5722, entry, extras);
  assert.equal(buffBrick.xyz.length, 30 * 9);
  const [x, y] = entry.origin;
  const distances = new Set();
  for (let i = 0; i < buffBrick.xyz.length; i += 3) {
    const dx = buffBrick.xyz[i] - x, dy = -buffBrick.xyz[i + 2] - y;
    distances.add(Math.round(10 * (dx * .900921 - dy * .433984)));
  }
  assert.deepEqual(distances, new Set([483, 486, 489]));
  for (const stale of [{ id: "other" }, { file: "5722.bin?v=old" }]) {
    const bare = drawPack(5722, { ...entry, ...stale }, extras);
    assert.equal(bare.buffBrick, undefined);
    assert.equal(bare.paint.xyz.length, paint.xyz.length + buffBrick.xyz.length);
    assert.deepEqual(bare.brick.xyz, brick.xyz);
  }
});

test("103 Seventh uses narrow stone courses up to the dormer", () => {
  const entry = index.rows[5749];
  const { wall } = drawPack(5749);
  const b = byRow.get(5749);
  assert.equal(b[9]?.tone ?? b[4] % 4, 1);
  for (const stale of [{ id: "other" }, { file: "5749.bin?v=new" }]) {
    const plain = drawPack(5749, { ...entry, ...stale }).wall;
    assert.deepEqual(plain.xyz, wall.xyz);
    assert.deepEqual(plain.cols, wall.cols);
    for (let j = 0; j < wall.uv.length; j += 2) {
      assert.ok(Math.abs(wall.uv[j] * 4 - plain.uv[j] * 8.3) < .001);
      assert.ok(Math.abs(wall.uv[j + 1] * 1.5 - plain.uv[j + 1] * 9) < .001);
    }
  }
});

test("149 Hamilton keeps its timber bay on the brick building", () => {
  const entry = index.rows[3925];
  assert.equal(entry.id, "710-13");
  assert.equal(entry.siding, "#718578");
  assert.deepEqual(entry.groups.filter(([k]) => k === "wall" || k === "brick"), [
    ["brick", "#7a4a3f", 188], ["wall", "#718578", 174],
  ]);
});

// Translate each inset pane to the wall line on the local survey plan.
// The close-up kit recesses this glass by 0.24 ft along the face normal.
function windowFaces(row) {
  const [X, Y] = index.rows[row].origin;
  const spec = new URL(`building-models/specs/${row}.json`, root);
  const angle = JSON.parse(readFileSync(spec)).frame.x_axis_deg * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  return packed(row).panes.map(({ X: east, Y: north, u, v, low }) => {
    const a = east - X + .24 * u, b = north - Y + .24 * v;
    return { x: a * c + b * s, y: b * c - a * s, nx: u * c + v * s, ny: v * c - u * s, low };
  });
}

test("the slanted windows stop at the upper room on Columbia and face out on Trowbridge", () => {
  const porch = windowFaces(6107).filter(p => Math.hypot(p.x + 21.1, p.y + 1.78) < .02);
  assert.equal(porch.length, 1);
  assert.ok(5 < porch[0].low && porch[0].low < 6);
  const bay = windowFaces(6096).filter(p => Math.hypot(p.x + .825, p.y + 25.84) < .02);
  assert.deepEqual(bay.map(p => Math.round(p.low)).sort((a, b) => a - b), [6, 17, 28]);
  // The front edge runs from (-2.45, -24.93) to (0.8, -26.75).
  for (const { nx, ny } of bay) {
    assert.ok(nx < 0 && ny < 0);
    assert.ok(Math.abs(3.25 * nx - 1.82 * ny) < .001);
  }
});

test("repeated windows follow the steps in the wall at four measured houses", () => {
  const bay = windowFaces(3925).filter(p => p.x < -23 && p.y > -1);
  assert.equal(bay.length, 6);
  assert.ok(bay.every(p => p.x < -24));
  const side = windowFaces(4188).filter(p => Math.abs(p.y - 14.8) < .02);
  assert.equal(side.length, 12);
  assert.ok(side.every(p => p.x < 6.1));
  const left = windowFaces(5561).filter(p => p.ny > .99 && p.y > 21 && p.x < 27.2);
  assert.equal(left.length, 18);
  assert.equal(left.filter(p => p.x > 15.3).length, 3);
  for (const p of left) assert.ok(Math.abs(p.y - (p.x > 15.3 ? 23.4 : 22)) < .02);
  const rear = windowFaces(6482);
  assert.equal(rear.filter(p => p.x > 7 && Math.abs(p.y + 25.9) < .02).length, 3);
  assert.ok(!rear.some(p => p.x < 16.1 && Math.abs(p.y + 8.4) < .02));
});

test("the low brick band and recessed steps on Seventh clear the basement glass", () => {
  const row = 6736, b = byRow.get(row), entry = index.rows[row];
  const detail = packed(row), terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const site = houseSeats(byRow, () => true, terrain, house => buildingSite(house, terrain, streets)).get(b);
  const low = detail.panes.filter(p => p.low < .3);
  assert.equal(low.length, 7);
  for (const pane of low) {
    assert.ok(pane.low > site.skirtLimit);
    for (const s of [-.5, .5]) {
      const x = pane.X - s * pane.width * pane.v, y = pane.Y + s * pane.width * pane.u;
      assert.ok(insidePolygon(streets.lawns[4733], 10 * x, 10 * y));
      assert.ok(site.base + pane.low > terrain.elevationAt(x, y) + .31);
    }
  }
  const face = detail.groups.find(g => g.finish === "brick");
  assert.equal(face.paint, "#7d4b47");
  const levels = face.faces.flat().map(p => p[2]);
  assert.equal(Math.min(...levels), 1.1);
  assert.equal(Math.max(...levels), 4.6);
  const next = drawPack(row), old = drawPack(row, { ...entry, file: row + ".bin?v=other" });
  assert.equal(next.brick.xyz.length - old.brick.xyz.length, face.indices.length * 3);
  assert.deepEqual(next.wall, old.wall);
});

test("the pale stucco on Windsor leaves the brick heads and the maroon hood separate", () => {
  const row = 6395, entry = index.rows[row];
  const draw = info => drawPack(row, info, ["stucco"]);
  const surface = draw(entry);
  assert.ok(surface.stucco.xyz.length && surface.stucco.uv.every(Number.isFinite));
  assert.equal(surface.wall, undefined);
  const brick = packed(row).groups.find(g => g.finish === "brick");
  assert.equal(brick.paint, "#8d4c42");
  const heights = brick.faces.flat().map(p => p[2]);
  assert.equal(Math.min(...heights), 4.2);
  assert.equal(Math.max(...heights), 22.11);
  for (const other of [{ id: "another house" }, { file: "6395.bin?v=other" }]) {
    const old = draw({ ...entry, ...other });
    assert.equal(old.stucco, undefined);
    assert.deepEqual(old.wall.xyz, surface.stucco.xyz);
    assert.equal(surface.brick.xyz.length - old.brick.xyz.length, brick.indices.length * 3);
    assert.equal(old.paint.xyz.length - surface.paint.xyz.length, brick.indices.length * 3);
    assert.deepEqual(old.roof, surface.roof);
  }
  const noTexture = drawPack(row);
  assert.deepEqual(noTexture.wall.xyz, surface.stucco.xyz);
});

test("the Hancock gate opens beside the stair without shortening the corner return", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 17860)[3];
  const gate = photoGates(row => row === 5498);
  const [a, b] = gate(17860, "FENCE", path);
  assert.deepEqual(a.slice(0, 4), path.slice(0, 4));
  assert.deepEqual(b.slice(2), path.slice(4));
  const [x, y] = a.slice(-2), [u, v] = b;
  const width = Math.hypot(x - u, y - v) / 10;
  assert.ok(width > 4 && width < 4.6);
  const pad = photoPaths.find(([n]) => n === 5498)[1].patio;
  for (const s of [.14, .5, .86])
    assert.ok(insidePolygon([pad.flat()], (x + (u - x) * s) / 10, (y + (v - y) * s) / 10));
  assert.equal(gate(17860, "WALL", path), undefined);
  assert.equal(gate(17860, "FENCE", path.with(0, path[0] + 1)), undefined);
  assert.equal(photoGates(row => row === 6086, () => false)(17860, "FENCE", path), false);
});

test("the entrance below the Putnam arch meets the path in the existing fence gap", () => {
  const row = 3731, b = B.find(b => b[4] === row);
  const byId = new Map([[row, b]]);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const seats = active => houseSeats(byId, (_, closeOnly) => !closeOnly || active,
    terrain, house => buildingSite(house, terrain, streets));
  assert.equal(seats(false), undefined);
  const { base } = seats(true).get(b);
  const study = photoPaths.find(([n]) => n === row)[1];
  assert.ok(study.onCourt(streets));
  assert.ok(!study.onCourt({ walks: [] }));
  assert.ok(study.patio.filter(([x, y]) => insidePolygon(streets.walks[51], 10 * x, 10 * y)).length >= 2);
  const fence = id => streets.perimeters.fences.find(([n]) => n === id)[3];
  const [x, y] = fence(5393), [u, v] = fence(5394).slice(-2);
  const ring = [study.patio.flat()];
  assert.ok(insidePolygon(ring, (u + x) / 20, (v + y) / 20));
  assert.ok(!insidePolygon(ring, x / 10, y / 10) && !insidePolygon(ring, u / 10, v / 10));
  const door = packed(row).panes.find(p => p.low < 1 && p.height === 6);
  // The door glass starts half a foot above the bottom rail.
  for (const s of [-.5, 0, .5]) {
    const px = door.X - door.v * door.width * s + .25 * door.u;
    const py = door.Y + door.u * door.width * s + .25 * door.v;
    assert.ok(insidePolygon(ring, px, py));
    const lip = base + door.low - .5 - terrain.elevationAt(px, py) - pathHeight;
    assert.ok(lip > 0 && lip < .07);
  }
});

test("the doors at Sciarappa, Winter and Murdock meet the paving at both jambs", () => {
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  for (const [row, layer, walk, bottom, color] of [
    [5694, "walks", 3681, 1.95, "#3a3b3d"], [6973, "walks", 5570, -.05, "#dcdcda"],
    [6234, "roads", 1600, .6, "#e2e3e0"],
  ]) {
    const b = B.find(house => house[4] === row);
    const seats = active => houseSeats(new Map([[row, b]]), (_, closeOnly) => !closeOnly || active,
      terrain, house => buildingSite(house, terrain, streets));
    assert.equal(seats(false), undefined);
    const { base } = seats(true).get(b);
    const study = photoPaths.find(([n]) => n === row)[1];
    assert.ok(study.onCourt(streets));
    assert.ok(!study.onCourt({ ...streets, [layer]: [] }));
    const ring = study.patio ?? study.pavers[0];
    assert.ok(ring.filter(([x, y]) => insidePolygon(streets[layer][walk], 10 * x, 10 * y)).length >= 2);
    const door = packed(row).groups.find(g => g.paint === color);
    const corners = door.faces.flat().filter(p => Math.abs(p[2] - bottom) < .005);
    assert.ok(new Set(corners.map(([x, y]) => [x, y].join())).size >= 4);
    for (const [x, y, z] of corners) {
      assert.ok(insidePolygon([ring.flat()], x, y), row + " sill");
      const lip = base + z - terrain.elevationAt(x, y) - pathHeight;
      assert.ok(lip > 0 && lip < .2, row + " threshold " + lip);
    }
  }
});

test("11 Magazine leaves room for the timber end post beside the stair stringer", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 15009)[3];
  const gate = photoGates(row => row === 4682);
  const [run] = gate(15009, "FENCE", path);
  assert.deepEqual(run.slice(0, 4), path.slice(0, 4));
  const [x, y] = run.slice(-2);
  const [[a, b], [c, d]] = stairs.find(([row]) => row === 4682)[2];
  const gap = ((x / 10 - c) * (c - a) + (y / 10 - d) * (d - b)) / Math.hypot(c - a, d - b);
  // The 0.29 ft post and the rail cap both project beyond their axes.
  assert.ok(gap > .45 && gap < .55);
  assert.equal(gate(15009, "HEDGE", path), undefined);
  assert.equal(gate(15009, "FENCE", path.with(-1, 0)), undefined);
  assert.equal(photoGates(row => row === 6854)(15009, "FENCE", path), undefined);
});

test("71 Tremont keeps the end post off the left edge of the steps", () => {
  const path = streets.perimeters.fences.find(([id]) => id === 14188)[3];
  const gate = photoGates(row => row === 6854);
  const pieces = gate(14188, "FENCE", path);
  assert.equal(pieces.length, 1);
  const [x, y, ...rest] = pieces[0];
  assert.deepEqual(rest, path.slice(4));
  const [[a, b], [c, d]] = stairs.find(([row]) => row === 6854)[2];
  const gap = ((x / 10 - c) * (c - a) + (y / 10 - d) * (d - b)) / Math.hypot(c - a, d - b);
  assert.ok(gap > .3 && gap < .45);
  assert.equal(gate(14188, "HEDGE", path), undefined);
  assert.equal(gate(14188, "FENCE", path.with(0, 0)), undefined);
  assert.equal(photoGates(row => row === 5303)(14188, "FENCE", path), undefined);
});

test("the short gate on Murdock reaches the walk without losing the side fence", () => {
  const path = streets.perimeters.fences.find(([n]) => n === 14191)[3];
  const gate = photoGates(row => row === 6234);
  const [[x, y, ...rest]] = gate(14191, "FENCE", path);
  assert.deepEqual(rest, path.slice(2));
  assert.ok(Math.abs(Math.hypot(x - path[0], y - path[1]) / 10 - 3.53) < .05);
  const { patio } = photoPaths.find(([n]) => n === 6234)[1];
  assert.ok(insidePolygon([patio.flat()], (x + path[0]) / 20, (y + path[1]) / 20));
  assert.equal(gate(14191, "HEDGE", path), undefined);
  assert.equal(gate(14191, "FENCE", path.with(2, 0)), undefined);
  assert.equal(photoGates(row => row === 5346)(14191, "FENCE", path), undefined);
});

test("both glazed shop doors on Hampshire clear the jog in the pavement", () => {
  const b = byRow.get(6491);
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("data/terrain.json", root))));
  terrain.enabled = true;
  const { base } = houseSeats(byRow, () => true, terrain, h => buildingSite(h, terrain, streets)).get(b);
  const { patio, onCourt } = photoPaths.find(([n]) => n === 6491)[1];
  assert.ok(onCourt(streets));
  assert.ok(!onCourt({ walks: [] }));
  assert.ok(patio.filter(([x, y]) => insidePolygon(streets.walks[2256], 10 * x, 10 * y)).length >= 2);
  const doors = packed(6491).panes.filter(p => p.low < .4 && p.height > 6);
  assert.equal(doors.length, 2);
  for (const { X, Y, u, v, width, low } of doors) {
    for (const t of [-.5, 0, .5]) {
      const x = X - t * width * v, y = Y + t * width * u;
      assert.ok(insidePolygon([patio.flat()], x, y));
      const lip = base + low - terrain.elevationAt(x, y) - pathHeight;
      // The dark frame reaches a tenth of a foot below the glass.
      assert.ok(lip > .1 && lip < .2, "glass over paving " + lip);
    }
  }
});

test("226 Brattle has a single low porch step and a walk between the two fences", () => {
  const { patio, onCourt } = photoPaths.find(([n]) => n === 8108)[1];
  assert.ok(onCourt(streets));
  assert.ok(!onCourt({ walks: [] }));
  const [[a, b], [c, d], [e, f], [g, h]] = patio;
  for (const [x, y] of [[e, f], [g, h]]) assert.ok(insidePolygon(streets.walks[1620], 10 * x, 10 * y));
  const [[x, y], [u, v]] = stairs.find(([n]) => n === 8108)[2];
  // The porch is wider than the path. Check the middle at both ends.
  assert.ok(insidePolygon([patio.flat()], x + (u - x) * .3, y + (v - y) * .3));
  assert.ok(Math.hypot(c - a, d - b) < Math.hypot(u - x, v - y));
  for (const id of [6188, 17947]) {
    const path = streets.perimeters.fences.find(([n]) => n === id)[3];
    for (let i = 0; i < path.length; i += 2)
      assert.ok(!insidePolygon([patio.flat()], path[i] / 10, path[i+1] / 10));
    assert.equal(photoGates(() => true)(id, "FENCE", path), undefined);
  }
});

test("the brick on both ends and piers at 10 Soden stays pale with this one pack", () => {
  const entry = index.rows[4851];
  const next = drawPack(4851, entry, ["buffBrick"]);
  assert.equal(next.brick, undefined);
  assert.equal(next.buffBrick.xyz.length, 9 * 1982);
  assert.ok(next.buffBrick.uv.every(Number.isFinite));
  for (const stale of [{ id: "other" }, { file: "4851.bin?v=other" }]) {
    const fallback = drawPack(4851, { ...entry, ...stale }, ["buffBrick"]);
    assert.equal(fallback.buffBrick, undefined);
    assert.deepEqual(fallback.brick.xyz, next.buffBrick.xyz);
    assert.deepEqual(fallback.paint, next.paint);
  }
  assert.deepEqual(drawPack(4851).brick.xyz, next.buffBrick.xyz);
});

test("23 White keeps a plain white coat over its painted brick with this one pack", () => {
  const entry = index.rows[12009];
  const [, , triangles] = entry.groups.find(([kind, paint]) => kind === "brick" && paint === "#e9eaeb");
  const next = drawPack(12009);
  assert.equal(next.brick, undefined);
  for (const stale of [{ id: "other" }, { file: "12009.bin?v=other" }]) {
    const fallback = drawPack(12009, { ...entry, ...stale });
    assert.equal(fallback.brick.xyz.length, 9 * triangles);
    assert.equal(next.paint.xyz.length, fallback.paint.xyz.length + fallback.brick.xyz.length);
  }
});

test("369 Franklin keeps the courtyard screen on the same three fence segments", () => {
  const original = streets.perimeters.fences.find(([id]) => id === 15026);
  const [id, kind, , path] = original;
  const gate = photoGates(row => row === 4944);
  const [screen] = gate(id, kind, path);
  assert.deepEqual(screen.slice(), path);
  assert.equal(screen.courtScreen, 15026);
  assert.equal(path.courtScreen, undefined);
  assert.equal(gate(5113, kind, path), undefined);
  assert.equal(gate(id, kind, path.with(2, 0)), undefined);
  assert.equal(gate(id, "WALL", path), undefined);
  const other = photoGates(row => row === 4911);
  assert.equal(other(id, kind, path), undefined);
  function render(split) {
    const group = new Group();
    const mat = new MeshBasicMaterial();
    drawPerimeters(group, { fences: [original], walls: [] }, 1105, -4251, { solid: { mat } }, null, split);
    const [mesh] = group.children;
    assert.equal(mesh.name, "Mapped fences, hedges and walls");
    const m = new Matrix4();
    const pieces = Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, m);
      return m.elements.slice();
    });
    mesh.geometry.dispose();
    mat.dispose();
    return pieces;
  }
  const plain = render(), boards = render(gate);
  assert.equal(boards.filter(m => Math.abs(m[5] - 4.426) < .001).length, 3);
  assert.equal(boards.filter(m => Math.abs(m[5] - 6.028) < .001).length, 9);
  assert.deepEqual(render(other), plain);
  assert.deepEqual(render(gate), boards);
  const approach = photoPaths.find(([n]) => n === 4944)[1];
  assert.ok(approach.onCourt(streets));
  assert.ok(!approach.onCourt({ ...streets, walks: [] }));
  assert.equal(approach.patio.filter(([x, y]) => insidePolygon(streets.walks[4823], x*10, y*10)).length, 2);
});

test("the light brick in the photograph at 8 Tremont replaces just its brick group", () => {
  const entry = index.rows[5346];
  const next = drawPack(5346, entry, ["buffBrick"]);
  assert.equal(next.brick, undefined);
  assert.equal(next.buffBrick.xyz.length, 9 * 438);
  assert.ok(next.buffBrick.uv.every(Number.isFinite));
  for (const stale of [{ id: "441-42" }, { file: "5346.bin?v=other" }]) {
    const fallback = drawPack(5346, { ...entry, ...stale }, ["buffBrick"]);
    assert.equal(fallback.buffBrick, undefined);
    assert.deepEqual(fallback.brick.xyz, next.buffBrick.xyz);
    assert.deepEqual(fallback.paint, next.paint);
  }
  assert.deepEqual(drawPack(5346).brick.xyz, next.buffBrick.xyz);
});

test("the water table at 454 Green stops at the door and leaves all four yellow panels visible", () => {
  const row = 4958, [x, y] = index.rows[row].origin;
  const [u, v] = photoPaths.find(([n]) => n === row)[1].axis;
  const ray = new Ray(new Vector3(), new Vector3(u, v, 0).normalize()), hit = new Vector3();
  const panels = packed(row).groups.flatMap(g => g.faces.map(f => ({
    paint: g.paint, face: f.map(p => new Vector3(...p))
  })));
  // Look straight at the leaf from the landing, behind the porch posts.
  function paintAt(across, z) {
    ray.origin.set(x - 30 * u - across * v, y - 30 * v + across * u, z);
    let nearest = Infinity, paint;
    for (const { face, paint: color } of panels) {
      if (!ray.intersectTriangle(...face, false, hit)) continue;
      const distance = hit.distanceToSquared(ray.origin);
      if (distance < nearest) {
        nearest = distance;
        paint = color;
      }
    }
    return paint;
  }
  for (const y of [-12.64, -11.68, -10.7]) {
    for (const z of [5.04, 5.88, 6.72, 10.13]) assert.equal(paintAt(y, z), "#dfba3a");
    for (const z of [5.47, 6.31]) assert.equal(paintAt(y, z), "#452432");
  }
  for (const y of [-14.25, -9.14]) assert.equal(paintAt(y, 5.04), "#f0ece6");
});
