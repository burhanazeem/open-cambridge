import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { Box3, DataUtils, Ray, Triangle, Vector3 } from "three";
import index from "../walk/house-details/index.json" with { type: "json" };
import { courtTree, houseSeats, readDetail } from "./house-details.mjs";
import { createTerrain } from "./terrain.js";
import { generateTrees } from "./green.js";
import { photoCrowns } from "./photo-crowns.mjs";
import { auburnTree } from "./neighborhood-east-crowns.mjs";
import { localCity } from "./homes/select.mjs";
import { addExtraTrees, yardTrees } from "./tree-records.mjs";
import { treeShapes } from "./tree-mesh.mjs";
import extra from "../tree-models/extra-trees.json" with { type: "json" };

const read = name => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name + ".json.gz", import.meta.url))));
const inventory = read("tree-inventory"), shapes = read("tree-shapes"), yards = read("yard-trees");
const points = inventory.records.map(row => row.slice(0, 3));
addExtraTrees(points, inventory, shapes, [...extra.trees, ...yardTrees(yards)]);
const raw = treeShapes(inventory, shapes);
const survey = courtTree(inventory, yards, raw);
const fitted = photoCrowns(inventory, yards, survey);
const ids = [
  68, 69, 145, 690, 691, 745, 754, 755, 797, 804, 805, 817,
  941, 942, 987, 1209, 1473, 3354, 3381, 3382, 3817, 3874, 3898, 4042,
  4084, 4088, 4089, 4092, 4102, 4127, 4136, 4137, 4194, 4196, 4202, 4340,
  4406, 4624, 4625, 4631, 4640, 4647, 4657, 4674, 5352, 5364, 5420, 5428,
  5432, 5433, 5436, 5516, 6167, 6168, 6208, 6255, 6954, 6955, 7360, 7413,
  8030, 8414, 8933, 11146, 11147, 11416, 11526, 12037, 12189, 14096, 15805, 16097,
  16138, 16439, 18769, 19467, 37878, 44834, 44835, 50963, 51017, 51019, 51033, 51037,
  51038, 51042, 51043, 51048, 51050, 51197, 51198, 51201, 51202, 51205, 51209, 51211,
  51217, 51222, 51224, 51530, 51531, 51532, 51533, 51536, 51537, 51541, 51545, 51547,
  51548, 51549, 51550, 51574, 51575, 51576, 51597, 51632, 51636, 51639, 51657, 51667,
  52139, 52163, 52167, 52190, 52193, 52203, 52206, 52210, 52269, 52273, 52274, 52354,
  52355, 52358, 52360, 52661, 52708, 52719, 52720, 52726, 52727, 52746, 52747, 52761,
  52778, 52781, 52782, 52788, 52789, 52790, 52791, 52792, 52793, 52802, 52814, 52815,
  52819, 52820, 52821, 52822, 52824, 52835, 52839, 52840, 52845, 52887, 53164, 53169,
  53251, 53253, 53254, 53255, 53266, 53267, 53269, 53270, 53274, 53309, 53310, 53347,
  53350, 53392, 53395, 53398, 53399, 53403, 53407, 53622, 53625, 53647, 53650, 53651,
  53705, 53714, 53715, 53729, 53771, 53775, 53781, 53953, 54020, 54134, 54137, 54842,
  54846, 55182, 55183, 55401, 55585, 55590, 55718, 55719, 55739, 55911, 55912, 55915,
  55916, 55917, 55918, 55919, 56164, 56166, 56167, 56168, 56472, 56667, 56672, 56674,
  56685, 56693, 56845, 56846, 57529, 57532, 57804, 57806, 57807, 57809, 57818, 58388,
  58400,
];

function point(i, level, shape) {
  const [x, y, dbh] = points[i];
  return [x / 10, -y / 10, dbh, level === 2, "", i, shape(i), level];
}

function draw(input) {
  return generateTrees({ Vector3 }, input, 0, true, true);
}

test("the photo fits keep the surveyed trees and skip changed records", () => {
  assert.equal(photoCrowns({ ...inventory, sha256: "" }, yards, survey), survey);
  assert.equal(photoCrowns(inventory, { ...yards, sha256: "" }, survey), survey);
  // The Decatur garden is on the opposite side from 140 Pearl.
  // Never apply the latter in isolation to the unaltered survey.
  assert.equal(survey(53651).variant, "decatur");
  assert.deepEqual(photoCrowns(inventory, yards, raw)(53651), raw(53651));
  const other = { ...survey(53651), variant: "another house" };
  assert.equal(photoCrowns(inventory, yards, i => i === 53651 ? other : survey(i))(53651), other);
  // Walk fits rear courts first. Those crowns must pass through intact
  // and are separate from the trees changed by the photo drawings.
  const added = [];
  for (let i = 0; i < points.length; i++) {
    const before = survey(i), after = fitted(i);
    if (before?.facade) assert.deepEqual(after, before, "court tree " + i);
    else if (after?.facade || after?.variant === "magazine") added.push(i);
  }
  assert.deepEqual(added, ids);
  for (const i of ids) {
    const source = survey(i);
    assert.equal(source.facade, undefined);
    const { facade, ...other } = fitted(i);
    if (i === 1209) {
      assert.equal(source.row[2], 14);
      assert.deepEqual(other, { ...source, row: source.row.with(2, 19), variant: "putnam" });
    } else if (i === 4674) {
      assert.equal(source.row[2], 6);
      assert.deepEqual(other, { ...source, row: source.row.with(2, 14), variant: "magazine" });
      assert.equal(facade, undefined);
    } else assert.deepEqual(source, other);
    for (const [east, north, gap, height] of facade ?? []) {
      assert.ok(Math.abs(Math.hypot(east, north) - 1) < .000001);
      assert.ok(gap > source.row[0] / 240 && height > 0);
    }
    for (const stale of [{ row: [] }, { seed: source.seed + 1 }, { near: [0] }, { lean: [1, 0, 5] }]) {
      const changed = { ...source, ...stale };
      assert.equal(photoCrowns(inventory, yards, j => i === j ? changed : survey(j))(i), changed);
    }
  }
});

test("shared yard trees follow each house independently", () => {
  for (const [i, a, b] of [[53270, 4636, 4657], [52782, 4578, 4593], [52193, 4544, 4566], [52839, 4958, 4971], [55917, 6924, 6966]]) {
    const left = index.rows[a], right = index.rows[b];
    const one = left.file, two = right.file;
    const tree = () => photoCrowns(inventory, yards, survey)(i);
    try {
      const both = tree().facade;
      assert.equal(both.length, 2);
      left.file = "replaced";
      const second = tree().facade;
      assert.equal(second.length, 1);
      right.file = "replaced";
      assert.deepEqual(tree(), survey(i));
      left.file = one;
      const first = tree().facade;
      assert.equal(first.length, 1);
      assert.deepEqual([...first, ...second], both);
    } finally {
      left.file = one;
      right.file = two;
    }
  }
});

// A wide leaf card can span an eave even with all its corners outside.
// Test both directions against the delivered faces and panes, including
// their actual heights on the terrain. Index in five-foot cells.
function houseFaces(terrain) {
  const rows = [
    216, 1949, 3658, 3858, 3940, 4039, 4041, 4043, 4059, 4060, 4076,
    4082, 4087, 4107, 4161, 4166, 4179, 4188, 4212, 4226, 4259, 4322,
    4349, 4354, 4362, 4388, 4435, 4499, 4520, 4544, 4560, 4566, 4578, 4580,
    4593, 4617, 4618, 4636, 4642, 4651, 4653, 4657, 4659, 4661, 4672, 4679,
    4682, 4705, 4730, 4737, 4806, 4820, 4846, 4848, 4851, 4857, 4860, 4863,
    4874, 4897, 4911, 4934, 4944, 4958, 4964, 4971, 4981, 5000, 5195, 5242,
    5260, 5312, 5331, 5371, 5420, 5458, 5545, 5561, 5658, 5699, 5735, 5743,
    5939, 6003, 6040, 6073, 6097, 6124, 6137, 6209, 6234, 6239, 6328, 6367,
    6491, 6499, 6601, 6654, 6735, 6799, 6804, 6826, 6924, 6966, 8012, 8108,
    8189, 8192,
  ];
  const houses = new Map(rows.map(n => [n, [index.rows[n].id, , "BLDG", , n]]));
  const seats = houseSeats(houses, () => true, terrain, () => ({ bottom: 0 }));
  const grid = new Map(), box = new Box3();
  function cells(tri, visit) {
    box.setFromPoints([tri.a, tri.b, tri.c]);
    for (let x = Math.floor(box.min.x / 5); x <= Math.floor(box.max.x / 5); x++)
      for (let y = Math.floor(box.min.y / 5); y <= Math.floor(box.max.y / 5); y++)
        for (let z = Math.floor(box.min.z / 5); z <= Math.floor(box.max.z / 5); z++) visit(x * 1e6 + y * 100 + z);
  }
  for (const [row, b] of houses) {
    const bytes = readFileSync(new URL("../walk/house-details/" + row + ".bin", import.meta.url));
    const detail = readDetail(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), index.rows[row]);
    const { base } = seats.get(b);
    function face(points) {
      const tri = new Triangle(...points.map(([x, y, z]) => new Vector3(x, y, z + base)));
      const item = { row, tri, bounds: new Box3().setFromPoints([tri.a, tri.b, tri.c]) };
      cells(tri, key => {
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(item);
      });
    }
    for (const group of detail.groups) for (const f of group.faces) face(f);
    for (const { X, Y, u, v, width, low, height } of detail.panes) {
      const pt = (s, t) => [X - v * width * s, Y + u * width * s, low + height * t];
      face([pt(-.5, 0), pt(.5, 0), pt(.5, 1)]);
      face([pt(-.5, 0), pt(.5, 1), pt(-.5, 1)]);
    }
  }
  const ray = new Ray(), hit = new Vector3();
  function cuts(a, b, f) {
    ray.origin.copy(a);
    ray.direction.subVectors(b, a).normalize();
    return ray.intersectTriangle(f.a, f.b, f.c, false, hit) && a.distanceToSquared(hit) <= a.distanceToSquared(b);
  }
  const crosses = (a, b) => cuts(a.a, a.b, b) || cuts(a.b, a.c, b) || cuts(a.c, a.a, b);
  return (leaf, label) => cells(leaf, key => {
    for (const { row, tri, bounds } of grid.get(key) ?? []) {
      if (bounds.intersectsBox(box) && (crosses(leaf, tri) || crosses(tri, leaf)))
        assert.fail(label + " intersects building " + row);
    }
  });
}

test("the house side of each crown clears the building while changing detail", async () => {
  const { B } = await localCity();
  const byRow = new Map(B.map(b => [b[4], b]));
  const besideDistrict = i => auburnTree(i, points[i], fitted(i), byRow, true);
  // The original study on the far side must still work when the photo
  // index does not identify this house. Test the exact combined crowns
  // below too. At Prince the order matters around the low stair.
  for (const [i, row] of [[51536, 4082], [52824, 4897]]) {
    const entry = index.rows[row];
    const before = auburnTree(i, points[i], survey(i), byRow, true);
    assert.notDeepEqual(before, survey(i));
    assert.notDeepEqual(besideDistrict(i), before);
    assert.notDeepEqual(besideDistrict(i), fitted(i));
    try {
      for (const change of [undefined, { ...entry, file: "changed" }, { ...entry, id: "other" }]) {
        index.rows[row] = change;
        const shape = photoCrowns(inventory, yards, survey)(i);
        assert.deepEqual(shape, survey(i));
        assert.deepEqual(auburnTree(i, points[i], shape, byRow, true), before);
      }
    } finally {
      index.rows[row] = entry;
    }
  }
  const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
  terrain.enabled = true;
  const clear = houseFaces(terrain);
  const cases = ids.map(i => [i, fitted]);
  cases.push([51536, besideDistrict], [52824, besideDistrict]);
  for (const [i, shape] of cases) for (const level of [0, 1, 2]) {
    const p = point(i, level, shape);
    const mesh = draw([p]), ground = terrain.elevationAt(p[0], -p[1]);
    for (const { pos, ix, leafFade } of [mesh.wood, mesh.leaves]) {
      // Leaf movement is stored as a half-float vector. The canopy
      // subtracts it as the card collapses. Wood stays still.
      const delta = leafFade instanceof Uint16Array ? j => DataUtils.fromHalfFloat(leafFade[j]) : j => leafFade[j];
      for (const shift of leafFade ? [0, .5, .99] : [0]) {
        function at(j) {
          const t = shift && (level === 0 || delta(4 * j + 3)) ? shift : 0;
          const axis = k => pos[3 * j + k] - (t ? t * delta(4 * j + k) : 0);
          return new Vector3(axis(0), -axis(2), axis(1) + ground);
        }
        const label = "tree " + i + " level " + level + " shift " + shift;
        for (let j = 0; j < ix.length; j += 3) clear(new Triangle(at(ix[j]), at(ix[j + 1]), at(ix[j + 2])), label);
      }
    }
  }
});

test("a core before the Lee sprays does not split the leaf cards or affect other trees", () => {
  const trees = shape => [point(755, 1, survey), point(53347, 0, shape), point(55585, 2, survey)];
  const before = draw(trees(survey)), after = draw(trees(fitted));
  assert.deepEqual(draw(trees(survey)), before);
  assert.deepEqual(draw(trees(fitted)), after);
  for (const part of ["wood", "leaves"]) {
    const a = before[part], b = after[part];
    assert.deepEqual(b.ix, a.ix);
    assert.deepEqual(b.root, a.root);
    let touched = 0;
    for (let i = 0; i < a.pos.length / 3; i++) {
      const lee = a.root[2 * i] === Math.round(points[53347][0] / 10);
      if (a.pos[3 * i] !== b.pos[3 * i] || a.pos[3 * i + 2] !== b.pos[3 * i + 2]) {
        assert.ok(lee);
        touched++;
      }
      assert.equal(b.pos[3 * i + 1], a.pos[3 * i + 1]);
      if (part === "leaves") {
        assert.equal(a.leafFade[4 * i + 3], b.leafFade[4 * i + 3]);
        if (!lee) for (let k = 0; k < 3; k++) assert.equal(a.leafFade[4*i+k], b.leafFade[4*i+k]);
      }
    }
    assert.ok(touched > 0);
  }
});

test("the Putnam crown clears the porch and restores the street tree on a switch", () => {
  const [x, y] = index.rows[3658].origin;
  // Axis along the bottom tread from the right newel to the left.
  const [east, north] = [1033.222 - 1028.78, -7467.647 + 7464.092];
  const width = Math.hypot(east, north);
  for (const level of [0, 1, 2]) {
    const original = draw([point(1209, level, survey)]);
    const changed = draw([point(1209, level, fitted)]);
    assert.deepEqual(draw([point(1209, level, survey)]), original);
    assert.deepEqual(draw([point(1209, level, fitted)]), changed);
    const { pos } = changed.leaves;
    let count = 0;
    for (let j = 0; j < pos.length; j += 3) {
      const u = pos[j] - x, v = -pos[j + 2] - y;
      const across = (east * u + north * v) / width;
      const out = (east * v - north * u) / width;
      if (across > 0 && across < 8 && out > 30.5 && out < 51) {
        assert.ok(pos[j + 1] > 11, "low spray over the Putnam approach");
        count++;
      }
    }
    assert.ok(count > 0, "retain the upper canopy");
  }
});

test("the Magazine sweetgum clears the sidewalk entrance without changing the street tree on return", () => {
  const entry = index.rows[4039], saved = entry.file;
  try {
    entry.file = "replaced";
    assert.deepEqual(photoCrowns(inventory, yards, survey)(4674), survey(4674));
  } finally {
    entry.file = saved;
  }
  const [x, y] = entry.origin;
  // The illustrated entrance walk runs between -9.25 and -5.56 across the
  // local house axis. Extend it over the public sidewalk to the curb.
  for (const level of [0, 1, 2]) {
    const before = draw([point(4674, level, survey)]);
    const after = draw([point(4674, level, fitted)]);
    assert.deepEqual(draw([point(4674, level, survey)]), before);
    assert.deepEqual(draw([point(4674, level, fitted)]), after);
    let sprays = 0;
    const { pos } = after.leaves;
    for (let j = 0; j < pos.length; j += 3) {
      const u = pos[j] - x, v = -pos[j + 2] - y;
      const along = -.626425 * u - .779481 * v;
      const out = .779481 * u - .626425 * v;
      if (along > -10.5 && along < -4.4 && out > 33 && out < 54) {
        assert.ok(pos[j + 1] > 10, "low spray at the sidewalk");
        sprays++;
      }
    }
    assert.ok(sprays > 0);
  }
});
