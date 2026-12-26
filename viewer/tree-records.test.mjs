import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { generateTrees, treeTransfers } from "./green.js";
import { treeCard, treeForm, treeHit, treeIndex } from "./tree-records.mjs";

const read = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name, import.meta.url))));

test("the inventory aligns with every street point and the original City source", () => {
  const data = read("tree-inventory.json.gz"),
    { trees } = read("streets.json.gz");
  const source = JSON.parse(readFileSync(new URL("../grid/index.json", import.meta.url))).sources
    .ENVIRONMENTAL_StreetTrees;
  assert.equal(data.sha256, source.sha256);
  assert.equal(data.date, source.date);
  assert.equal(data.records.length, trees.length);
  const index = treeIndex(trees, data);
  assert.equal(
    trees.findIndex((p, i) => index.get(p)?.[1] !== i),
    -1,
  );
  // Supported stop on the northbound walk, across from the Cantab.
  const i = data.records.findIndex((r) => r[4] === "15026");
  assert.ok(i >= 0);
  const card = treeCard(data, i);
  assert.equal(card.title, "Callery pear");
  assert.equal(index.get(trees[i])[0], treeForm("Pear"));
  assert.ok(card.lines.includes("Pyrus calleryana"));
  assert.match(card.lines.join(" "), /7\.3 in.*15026/);
});

test("coincident records keep their own identities and stale or missing data cannot label another tree", () => {
  const points = [
    [1, 2, 0],
    [1, 2, 0],
    [3, 4, 5],
  ];
  const data = {
    names: [
      ["Oak", "Red oak", "Quercus rubra"],
      ["", "", ""],
    ],
    records: [
      [1, 2, 0, 0, "A", 8],
      [1, 2, 0, 1, "", 9],
      [3, 4, 6, 0, "B", 10],
    ],
    date: "2026-11-30",
  };
  const index = treeIndex(points, data);
  assert.deepEqual(index.get(points[0]), ["spreading", 0]);
  assert.deepEqual(index.get(points[1]), ["", 1]);
  assert.equal(index.get(points[2]), undefined);
  assert.equal(index.get([...points[0]]), undefined);
  assert.equal(treeIndex(points, null).get(points[0]), undefined);
  assert.equal(treeIndex(points.slice(0, 1), data).get(points[0]), undefined);
  const card = treeCard(data, 1);
  assert.equal(card.title, "Species unrecorded");
  assert.match(card.lines.join(" "), /Row 9/);
  assert.doesNotMatch(card.lines.join(" "), /diameter/i);
});

test("near and distant forms change foliage without moving the trunk base", () => {
  const groups = ["Elm", "Oak", "Honeylocust", "Ginkgo", "Pine", "Serviceberry", "Pear", "Planetree", "Maple"];
  const forms = groups.map(treeForm);
  assert.equal(new Set(forms).size, groups.length);
  assert.ok(forms.every(Boolean));
  for (const far of [false, true]) {
    const render = (form) => generateTrees(T, [[7, -8, 14, far, form, 0]], 0, true);
    const reference = render("");
    const heights = new Set();
    for (const form of forms) {
      const { wood, leaves } = render(form);
      assert.ok(leaves.pos.every(Number.isFinite));
      assert.notDeepEqual(leaves.pos, reference.leaves.pos);
      assert.deepEqual(wood.pos.slice(0, 15), reference.wood.pos.slice(0, 15));
      heights.add(Math.max(...leaves.pos.filter((_, i) => i % 3 === 1)));
      if (form === "cone") assert.ok(leaves.leafTone.every((t) => t === 1));
    }
    assert.ok(heights.size >= 5);
    assert.deepEqual(render("spire").leaves.pos, render("spire").leaves.pos);
  }
});

test("worker transfer keeps the right face ranges around unrecorded decorative trees", () => {
  const buffers = generateTrees(
    T,
    [
      [0, 0, 16, false, "rounded", 0],
      [30, 0, 16],
      [60, 0, 16, true, "cone", 42],
    ],
    0,
    true,
  );
  const { wood, leaves } = structuredClone(buffers, { transfer: treeTransfers(buffers) });
  for (const batch of [wood, leaves]) {
    const [start, end, first, next, last, second] = batch.ranges;
    assert.deepEqual([start, first, last, second], [0, 0, batch.ix.length / 3, 42]);
    assert.ok(end < next);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(wood.pos, 3));
  g.setIndex(new T.BufferAttribute(wood.ix, 1));
  const trunk = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  trunk.userData.treeRanges = wood.ranges;
  const group = new T.Group();
  group.add(trunk);
  const aim = (x) => new T.Raycaster(new T.Vector3(x, 1, 10), new T.Vector3(0, 0, -1));
  assert.equal(treeHit(aim(0), group), 0);
  assert.equal(treeHit(aim(30), group), undefined);
  assert.equal(treeHit(aim(60), group), 42);
  assert.equal(treeHit(aim(0), group, 5), undefined);
  group.visible = false;
  assert.equal(treeHit(aim(0), group), undefined);
});

test("transparent leaf pixels let clicks through to the next visible record", () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 255]);
  const map = new T.CanvasTexture({
    width: 2,
    height: 1,
    getContext: () => ({ getImageData: () => ({ data: pixels }) }),
  });
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.38 });
  const leaf = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial());
  leaf.userData.treeRanges = [0, 2, 1];
  back.userData.treeRanges = [0, 2, 2];
  back.position.z = -1;
  const trees = new T.Group();
  trees.add(leaf, back);
  trees.updateMatrixWorld();
  const click = (x) => treeHit(new T.Raycaster(new T.Vector3(x, 0, 3), new T.Vector3(0, 0, -1)), trees);
  assert.equal(click(-0.6), 2);
  assert.equal(click(0.6), 1);
});

test("a missing short name can still select a form from the recorded genus", () => {
  const points = [[0, 1, 4], [5, 8, 12]];
  const data = {
    names: [["", "", "Acer rubrum"], ["", "Honeylocust", "Gleditsia triacanthos"]],
    records: [[0, 1, 4, 0, "1", 6], [5, 8, 12, 1, "2", 7]],
    date: "2026-11-30",
  };
  const index = treeIndex(points, data);
  assert.equal(index.get(points[0])[0], "rounded");
  assert.equal(index.get(points[1])[0], "airy");
  const { title, lines } = treeCard(data, 0);
  assert.equal(title, "Acer rubrum");
  assert.ok(!lines.includes(title));
});
