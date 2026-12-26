import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { readCity } from "./context.js";
import { houses, housesSteps, shellInputs, ensureTiles, hasModel } from "./houses.js";
import { districtSites, districtLayer } from "./districts.mjs";
import { buildShells } from "./building-geometry.mjs";
import { distantWindows } from "./window-mask.mjs";
import { cedarShingles } from "./residential-finish.mjs";
import { stride, walkDetail } from "./walk-visibility.mjs";
import { runSlices } from "./slices.mjs";

const mats = Object.fromEntries(["boards", "brick", "glass", "solid", "shingle"]
  .map(name => [name, { mat: new T.MeshLambertMaterial({ name, map: new T.Texture() }) }]));

// Distant windowed and blank faces may be split into separate batches.
// Compare each vertex with the one at the same position on the close wall.
function wallData(group, row, texture) {
  const vertices = [];
  for (const mesh of group.children) {
    const { position, color, uv, wallInfo } = mesh.geometry.attributes;
    if (!wallInfo || mesh.material === mats.shingle.mat || mesh.material.name.startsWith("Flat roof ")) continue;
    assert.ok(mesh.material.map === texture, "Unexpected wall finish for " + row + " " + mesh.material.name);
    assert.ok(mesh.userData.rows.every(id => id === row));
    for (let i = 0; i < position.count; i++) {
      vertices.push([position.getX(i), position.getY(i), position.getZ(i), uv.getX(i), uv.getY(i),
        color.getX(i), color.getY(i), color.getZ(i), wallInfo.getX(i), wallInfo.getY(i)].join(","));
    }
  }
  assert.ok(vertices.length);
  return vertices.sort();
}

test("block swaps keep wall and roof finishes, colors and texture coordinates", async t => {
  t.mock.method(globalThis, "fetch", async file =>
    new Response(readFileSync(new URL("../" + file.split("?")[0], import.meta.url))));
  const { B, streets } = await readCity();
  for (const [row, id, texture] of [
    [7119, "385-10", mats.brick.mat.map], // Norfolk Street
    [5439, "443-45", mats.boards.mat.map], // Union Street
    [629, "434-6", cedarShingles().map], // Painted shakes and a sloped roof
    [3834, "717-3", mats.boards.mat.map], // Putnam Ave roof at a half-degree projection boundary
    [3951, "710-9", mats.brick.mat.map], // Apartment block with a gravel roof
  ]) {
    const b = B.find(b => b[4] === row);
    assert.equal(b[0], id);
    const [x, y] = b.box;
    assert.equal(await ensureTiles(x, y), 0);
    const draw = (east, worker = false) => {
      const group = new T.Group();
      const shells = worker ? buildShells(shellInputs([b], east, y).houses) : undefined;
      if (worker) assert.ok(shells.rows.has(row));
      houses(group, [b], new Set(), mats, false, streets, east, y, null, null, shells);
      if (east === x) assert.ok(b.windows > 0);
      else {
        assert.equal(b.windows, 0);
        const painted = group.children.find(mesh => mesh.geometry.attributes.framePaint);
        const { framePaint, position } = painted.geometry.attributes;
        assert.equal(framePaint.count, position.count);
        assert.ok(framePaint.array.every(Number.isFinite));
      }
      const roof = group.children.find(m => m.material === mats.shingle.mat || m.material.name.startsWith("Flat roof "));
      assert.ok(roof);
      const { position, color, uv } = roof.geometry.attributes;
      return { walls: wallData(group, row, texture), roof: {
        material: roof.material.uuid, position: position.array, color: color.array, uv: uv.array,
      } };
    };
    const close = draw(x);
    // Hold the eye close while the block center moves behind it.
    const bays = b.windows;
    const approach = new T.Group();
    houses(approach, [b], new Set(), mats, false, streets, x - stride - 32, y,
      null, null, null, null, walkDetail);
    assert.equal(b.windows, bays, "nearby opening count changed on row " + row);
    assert.deepEqual(draw(x - 500), close);
    assert.deepEqual(draw(x - 500, true), close);
    assert.deepEqual(draw(x), close);
  }
});

test("wide shop fronts cover an extra block approach on both screen sizes", async t => {
  t.mock.method(globalThis, "fetch", async file =>
    new Response(readFileSync(new URL("../" + file.split("?")[0], import.meta.url))));
  const { B } = await readCity();
  const b = B.find(b => b[4] === 7288); // One Brattle Square
  const [x, y] = b.box;
  for (const mobile of [true, false]) {
    const at = d => districtSites([b], x - d, y, mobile, () => true);
    const limit = mobile ? 350 : 505;
    assert.ok(at(limit + 50).has(b[4]));
    assert.ok(!at(limit + 150).has(b[4]));
  }
});

test("district walls, crowns and roofs retain the illustrated palette beyond the drawing range", async t => {
  t.mock.method(globalThis, "fetch", async file =>
    new Response(readFileSync(new URL("../" + file.split("?")[0], import.meta.url))));
  const { B, streets } = await readCity();
  const row = 3474; // Tang Hall has distinct concrete walls, a crown and a painted roof.
  const b = B.find(b => b[4] === row);
  const [x, y] = b.box;
  assert.equal(await ensureTiles(x, y), 0);
  function draw(d, worker = false, noFrames = false) {
    const group = new T.Group(), distant = new Map();
    const sites = districtSites([b], x - d, y, false, hasModel, null, distant);
    assert.equal(sites.has(row), d < 505);
    assert.equal(distant.has(row), d >= 505);
    const layer = districtLayer({ sites, group, near: [b], x: x - d, y, streets, field: {} });
    if (noFrames) layer.draw = () => false;
    const shells = worker ? buildShells(shellInputs([b], x - d, y, undefined, walkDetail).houses) : null;
    if (worker) assert.ok(shells.rows.has(row));
    houses(group, [b], new Set(), mats, false, streets, x - d, y,
      null, null, shells, layer, walkDetail, new Map(), distant);
    const colors = [];
    for (const mesh of group.children) {
      if (!mesh.userData.rows || mesh.name) continue;
      const { position, color } = mesh.geometry.attributes;
      if (mesh.material.map) {
        // A colored map would multiply the already painted vertex color.
        assert.equal(mesh.material.map.image.data.length, 4);
        assert.ok(mesh.material.map.image.data.every(v => v === 255));
      }
      for (let i = 0; i < color.count; i++) {
        colors.push([position.getX(i), position.getY(i), position.getZ(i),
          ...[color.getX(i), color.getY(i), color.getZ(i)].map(v => v.toFixed(5))].join(","));
      }
    }
    assert.ok(colors.length);
    return colors.sort();
  }
  const near = draw(0);
  assert.deepEqual(draw(490, false, true), near, "retain the crown even if no frames are drawn");
  assert.deepEqual(draw(510), near);
  assert.deepEqual(draw(510, true), near);
  const rejected = new Map();
  districtSites([b], x - 510, y, false, () => false, null, rejected);
  districtSites([b], x - 510, y, false, hasModel, () => true, rejected);
  assert.equal(rejected.size, 0, "missing or already owned buildings must not receive district paint");
});

test("a frontage-only study never tints the entire shell or changes geometry view", () => {
  const b = Object.assign(["sample", 24, "BLDG", [[[0, 0, 300, 0, 300, 200, 0, 200]]], 90000],
    { box: [0, 0, 30, 20] });
  function draw(plain, distant) {
    const group = new T.Group();
    houses(group, [b], new Set(), mats, plain, {}, -510, 0,
      null, null, null, null, walkDetail, new Map(), distant);
    return group.children.map(m => [m.material.uuid, m.geometry.attributes.color.array]);
  }
  const front = { tone: 0xff0000, kind: "brick" };
  assert.deepEqual(draw(false, new Map([[b[4], front]])), draw(false));
  assert.deepEqual(draw(true, new Map([[b[4], { ...front, blank: true, roof: 0xaa3322 }]])), draw(true));
});

test("distant windows share six masks with antialiased glass and a clear strip for hills", () => {
  const masks = new Set();
  for (const wood of [true, false]) for (const profile of ["single", "paired", "modern"]) {
    const body = wood ? mats.boards.mat : mats.brick.mat;
    const material = distantWindows(body, wood, profile);
    assert.equal(material, distantWindows(body, wood, profile));
    assert.equal(material.map, body.map);
    assert.deepEqual(material.defaultAttributeValues.framePaint, [1, 1, 1]);
    const shader = { ...T.ShaderLib.lambert, uniforms: {} };
    material.onBeforeCompile(shader);
    assert.match(shader.vertexShader, /vFramePaint = framePaint/);
    assert.match(shader.fragmentShader, /texture2D\(ocWindowMask, vMapUv\)/);
    assert.match(shader.fragmentShader, /ocGlass\(inside/);
    const mask = shader.uniforms.ocWindowMask.value;
    masks.add(mask);
    assert.equal(mask.generateMipmaps, true);
    const { width, height, data } = mask.image;
    assert.ok(data.subarray(0, Math.ceil(height * .14) * width * 4).every(n => n === 0));
    let glazing = 0, frames = 0;
    for (let i = 0; i < data.length; i += 4) {
      assert.ok(data[i] + data[i + 1] + data[i + 2] <= 255);
      glazing += data[i + 1];
      frames += data[i];
    }
    assert.ok(glazing > 0 && frames > 0);
  }
  assert.equal(masks.size, 6);
});

test("sliced construction keeps differently painted buildings in one batch with intact picking rows", async () => {
  const rows = Array.from({ length: 25 }, (_, i) => {
    const x = i * 400;
    const b = ["sample-" + i, 24, "BLDG", [[[x, 0, x + 300, 0, x + 300, 200, x, 200]]], 90000 + i];
    b.box = [x / 10, 0, x / 10 + 30, 20];
    b[9] = { material: "wood", wall: i % 2 ? "#688999" : "#ffeedd", trim: i % 2 ? "#baddef" : "#ffcc88" };
    return b;
  });
  const group = new T.Group();
  let pauses = 0;
  const appearances = new Map();
  const steps = housesSteps(group, rows, new Set(), mats, false, {}, -500, 0,
    null, null, null, null, undefined, appearances);
  await runSlices(steps, () => true, async () => { pauses++; }, 0);
  assert.ok(pauses >= 3);
  for (const row of rows) {
    const view = appearances.get(row);
    assert.equal(view.detailed, false);
    assert.equal(view.homeDetail, false);
    assert.equal(view.workFront, null);
    for (const key of ["detailed", "homeDetail", "workFront", "workDetail", "entryHint"])
      assert.ok(!Object.hasOwn(row, key));
  }
  const walls = group.children.filter(m => m.geometry.attributes.framePaint);
  assert.equal(walls.length, 1);
  assert.deepEqual(new Set(walls[0].userData.rows), new Set(rows.map(b => b[4])));
  const { color, framePaint } = walls[0].geometry.attributes;
  const next = walls[0].userData.rows.indexOf(rows[1][4]) * 3;
  assert.notEqual(color.getX(0), color.getX(next));
  assert.notEqual(framePaint.getX(0), framePaint.getX(next));
});
