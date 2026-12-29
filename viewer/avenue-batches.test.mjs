import { test } from "node:test";
import assert from "node:assert/strict";
import { Color, Group, Euler, Matrix4, Quaternion, ShaderLib, Vector3 } from "three";
import { dispose } from "./dispose.js";
import { facadeBatches } from "./avenue-batches.mjs";

test("lettering keeps its pixel insets and picking rows on compact desktop and mobile sheets", t => {
  const doc = globalThis.document;
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  let canvases = 0, painted = 0;
  const ctx = {
    save() {}, translate() {}, scale() {}, restore() {}, fillRect() {}, strokeRect() {},
    measureText: () => ({ width: 120 }),
    fillText() { painted++; },
  };
  globalThis.document = {
    createElement() {
      canvases++;
      return { getContext: () => ctx };
    },
  };
  for (const mobile of [false, true]) for (const count of [0, 1, 3, 4, 5, 9, 31, 64, 65, 129]) {
    const group = new Group();
    const pens = facadeBatches(group, null, null, mobile);
    const draw = (id, row) => {
      const { sign } = pens.writer({ X: 10, Y: 10, row, u: 1, v: 0 });
      sign(1, 10, 2, 5, 1, "Shop " + id, 0, 0xffffff);
    };
    painted = canvases = 0;
    for (let i = 0; i < count; i++) draw(i, 100 + i);
    // A second face can point at the same label even when the sheet is full.
    if (count) draw(0, 200);
    const steps = pens.finishSteps();
    let pauses = 0, result;
    while (!(result = steps.next()).done) {
      assert.equal(group.children.length, pauses, "one complete sheet at a time");
      pauses++;
    }
    const maps = result.value;
    assert.equal(pauses, maps.length);
    const labels = count, perSheet = mobile ? 4 : 64;
    assert.equal(maps.length, Math.ceil(labels / perSheet));
    assert.equal(canvases, maps.length);
    assert.equal(painted, labels);
    assert.equal(group.children.length, maps.length);
    for (const [sheet, map] of maps.entries()) {
      const mesh = group.children[sheet];
      assert.equal(mesh.material.map, map);
      const start = sheet * perSheet, size = Math.min(perSheet, labels - start);
      const { width, height } = map.image;
      assert.equal(width, Math.min(4, size) * 512);
      assert.equal(height, Math.ceil(size / 4) * 96);
      const uv = mesh.geometry.attributes.uv;
      const faces = size + (sheet === 0 ? 1 : 0);
      assert.equal(uv.count, 4 * faces);
      for (let n = 0; n < faces; n++) {
        const i = n % size, x = (i % 4) * 512, y = Math.floor(i / 4) * 96;
        const row = n === size ? 200 : start + n + 100;
        assert.equal(mesh.userData.rows[n * 2], row);
        assert.equal(mesh.userData.rows[n * 2 + 1], row);
        for (const [a, b, k] of [[3, 93, 0], [509, 93, 1], [509, 3, 2], [3, 3, 3]]) {
          assert(Math.abs(width * uv.getX(4 * n + k) - x - a) < .001);
          assert(Math.abs(height * (1 - uv.getY(4 * n + k)) - y - b) < .001);
        }
      }
    }
  }
  // The incoming and outgoing blocks share a label, but not its
  // location or row. Cancelling either must leave the survivor usable.
  function build(row, width = 5) {
    const group = new Group(), pens = facadeBatches(group, null, null, true, "Avenue", 205);
    const { sign } = pens.writer({ X: row, Y: 10, row, u: 1, v: 0 });
    sign(1, 10, 2, width, 1, "Corner shop", 0, 0xffffff);
    return { group, map: pens.finish()[0] };
  }
  const first = build(1), second = build(2), other = build(3, 8);
  assert.equal(first.map, second.map);
  assert.notEqual(first.map, other.map);
  assert.equal(first.group.children[0].userData.rows[0], 1);
  assert.equal(second.group.children[0].userData.rows[0], 2);
  let released = 0;
  first.map.addEventListener("dispose", () => released++);
  dispose(second.group);
  assert.equal(released, 0);
  dispose(first.group);
  assert.equal(released, 1);
  const next = build(4);
  assert.notEqual(next.map, first.map);
  dispose(next.group);
  dispose(other.group);
});

test("splitting a street into trim cells preserves rows, transforms, sill grades and colors", () => {
  function draw(cell) {
    const group = new Group();
    const pens = facadeBatches(group, null, null, true, "District", cell);
    for (const [row, X] of [[42, -205], [43, -194], [75, 8], [88, 400]]) {
      const pen = pens.writer({ X, Y: 3, w: 20, u: 1, v: 0, row, trimGrade: row / 4 });
      pen.box(10, 2, .3, 18, .4, .5, 0x865432);
      pen.box(5, 3, .3, 2, 4, .2, 0x345678);
    }
    pens.finish();
    const seen = [];
    for (const mesh of group.children) {
      assert.ok(mesh.userData.seatTrim);
      assert.ok(mesh.castShadow && mesh.receiveShadow);
      for (let i = 0; i < mesh.count; i++) {
        seen.push([mesh.userData.instances[i], mesh.userData.trimGrades[i],
          ...mesh.instanceMatrix.array.slice(16 * i, 16 * i + 16),
          ...mesh.instanceColor.array.slice(3 * i, 3 * i + 3)]);
      }
    }
    return { seen, count: group.children.length };
  }
  const together = draw(), split = draw(165);
  assert.equal(together.count, 1);
  assert.equal(split.count, 3);
  assert.equal(split.seen.length, 8);
  assert.deepEqual(split.seen, together.seen);
});

test("entering one shop keeps complete mobile pages without reusing the picking rows", t => {
  const doc = globalThis.document;
  t.after(() => {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  });
  const ctx = new Proxy({}, { get: () => () => ({ width: 256 }), set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  function draw(labels, start) {
    const group = new Group(), pens = facadeBatches(group, null, null, true, "District", 205);
    for (const [i, name] of labels.entries()) {
      const pen = pens.writer({ X: i, Y: 0, u: 1, v: 0, row: start + i });
      pen.sign(2, 3, .2, 5, 2, name, 0, 0xffffff);
    }
    return { group, pages: pens.finish() };
  }
  const four = ["One", "Two", "Three", "Four"];
  const a = draw(four, 1);
  const b = draw(["New", ...four], 101);
  const c = draw(["Two", "One", "Four", "Three"], 201);
  assert.equal(b.pages.length, 2);
  assert.equal(a.pages[0], b.pages[0]);
  assert.equal(c.pages[0], a.pages[0]);
  assert.deepEqual([...b.group.children[0].userData.rows], [102,102,103,103,104,104,105,105]);
  assert.deepEqual([...b.group.children[1].userData.rows], [101,101]);
  const uv = c.group.children[0].geometry.getAttribute("uv");
  for (const [panel, slot] of [1,0,3,2].entries())
    assert.equal(uv.getX(4 * panel) * 2048, slot * 512 + 3);
  for (const block of [a, b, c]) dispose(block.group);
});


test("fine trim keeps its wall transform and fades without the permanent frame or glass", () => {
  const group = new Group(), field = { center: { x: 30, y: 5 }, span: 1600 };
  const pens = facadeBatches(group, null, field, true, "Avenue", 205, 370);
  const f = { X: 12, Y: 14, u: .8, v: -.6, row: 14, base: 1.5 };
  const pen = pens.writer(f);
  pen.box(3, 1, .2, 5, 6, .25, 0x805732);
  pen.detailBox(5, .4, .65, .26, 7.2, .33, 0xe3cca8, .9, -.22);
  pen.box(4, 5, .3, 5, .9, .25, 0x805732);
  pens.finish();
  const [mesh] = group.children;
  assert.deepEqual([...mesh.geometry.getAttribute("projected").array], [0, 1, 0]);
  assert.deepEqual([...mesh.userData.instances], [14, 14, 14]);
  for (const [i, [x, y, z, w, h, d, tilt, turn]] of [
    [3, 1, .2, 5, 6, .25, 0, 0], [5, .4, .65, .26, 7.2, .33, .9, -.22], [4, 5, .3, 5, .9, .25, 0, 0],
  ].entries()) {
    const expected = new Matrix4().compose(
      new Vector3(f.X + f.u * x + f.v * z, y + f.base + h / 2, -f.Y - f.v * x + f.u * z),
      new Quaternion().setFromEuler(new Euler(0, Math.atan2(f.v, f.u) + turn, tilt, "YXZ")),
      new Vector3(w, h, d),
    );
    assert.deepEqual(mesh.instanceMatrix.array.slice(i * 16, (i + 1) * 16), new Float32Array(expected.elements));
  }
  const shader = { ...ShaderLib.lambert, uniforms: {} };
  mesh.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /smoothstep\(290\.0, 370\.0,/);
  assert.match(shader.fragmentShader, /vProjected > \.5 && usePainting/);
  assert.equal(shader.uniforms.bsPlan.value.x, 30);
  dispose(group);
});

test("only modeled atriums add a clear glass draw, with no room canvas", () => {
  for (const mobile of [true, false]) {
    const group = new Group();
    const sky = {},
      field = { texture: {}, center: {}, span: 500 };
    const empty = facadeBatches(group, sky, field, mobile, "District");
    empty.finish();
    assert.equal(group.children.length, 0);
    const layer = facadeBatches(group, sky, field, mobile, "District");
    for (const row of [9703, 317]) {
      const pen = layer.writer({ X: -3, Y: 7, base: 2, w: 15, row, u: 1, v: 0 });
      pen.clearGlass(6, 1, 0.11, 3.6, 8);
      pen.clearGlass(6, 1, 0.11, 0.1, 8);
    }
    assert.equal(layer.finish().length, 0);
    assert.equal(group.children.length, 1);
    const [mesh] = group.children;
    assert.deepEqual([...mesh.userData.rows], [9703, 9703, 317, 317]);
    assert.equal(mesh.geometry.index.count, 12);
    assert.equal(mesh.geometry.attributes.position.getY(0), 3);
    const { material } = mesh;
    assert.equal(material.uniforms.roof.value, field.texture);
    assert.equal(material.uniforms.bwInterior.value, null);
    assert.equal(material.defines.CLEAR_ATRIUM, 1);
    assert.equal(!!material.defines.COMPACT_GLASS, mobile);
    assert.equal(material.depthWrite, false);
    assert.equal(material.transparent, true);
    material.dispose();
    mesh.geometry.dispose();
  }
});

test("brownstone keeps the box color and transform without applying the brick pattern", () => {
  const field = { center: { x: 30, y: 5 }, span: 1600 };
  for (const mobile of [true, false]) {
    const group = new Group();
    const pens = facadeBatches(group, null, field, mobile, "Avenue", 205);
    const f = { X: 12, Y: 14, u: .8, v: -.6, row: 5030, base: 1.5 };
    const pen = pens.writer(f);
    const tint = 0x795442;
    pen.box(3, 1, .2, 5, 6, .25, { stone: tint }, .53, -.26);
    pens.writer({ ...f, row: 42 }).box(3, 1, .2, 5, 6, .25, tint, .53, -.26);
    pens.finish();
    assert.equal(group.children.length, 2);
    const byRow = row => group.children.find(mesh => mesh.userData.instances[0] === row);
    const stone = byRow(5030), brick = byRow(42);
    assert.equal(stone.count, 1);
    assert.deepEqual(stone.instanceMatrix.array, brick.instanceMatrix.array);
    const paint = new Color();
    stone.getColorAt(0, paint);
    assert.equal(paint.getHex(), tint);
    const fragment = mesh => {
      const shader = { ...ShaderLib.lambert, uniforms: {} };
      mesh.material.onBeforeCompile(shader);
      return shader.fragmentShader;
    };
    assert.match(fragment(brick), /float brick/);
    assert.match(fragment(stone), /float mortar/);
    assert.doesNotMatch(fragment(stone), /float brick/);
    dispose(group);
  }
});
