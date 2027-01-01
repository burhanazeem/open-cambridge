import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { roomGLSL, paneRooms, HOME, SHOP, OFFICE, NO_ROOM } from "./rooms.js";
import { reflectSky, keepShader } from "./window-sky.js";
import { art, setMood, shadeArchitecture } from "./architecture.js";
import { createLighting } from "./lighting.js";
import { streetMaterials } from "./surfaces.js";
import { relief } from "./frontage.js";

const sky = { towardSun: { value: 0 }, high: { value: 0 }, low: { value: 0 }, lite: { value: false } };
// Run a material's hook on the stock Lambert program, as the renderer would.
function compile(material) {
  const shader = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  material.onBeforeCompile(shader);
  return shader;
}
const balanced = (s) => (s.match(/{/g) || []).length === (s.match(/}/g) || []).length;

test("room and architecture shaders hook into the pinned Three.js programs", () => {
  assert.ok(balanced(roomGLSL));
  const glass = new T.MeshLambertMaterial();
  reflectSky(glass, sky);
  const programs = [compile(glass)];
  for (const kind of ["wall", "facade", "ground"]) programs.push(compile(shadeArchitecture(new T.MeshLambertMaterial(), kind)));
  for (const { vertexShader, fragmentShader } of programs) {
    assert.ok(balanced(vertexShader) && balanced(fragmentShader));
    assert.ok(vertexShader.includes("ocAt = ") && fragmentShader.includes("if (ocOn>.5"));
    assert.ok(!/undefined|\[object/.test(vertexShader + fragmentShader));
  }
  assert.ok(programs[0].fragmentShader.includes("ocRoom(vAt") && programs[2].fragmentShader.includes("ocRoom("));
  for (const i of [0, 2]) assert.equal(programs[i].uniforms.ocLateNight, art.lateNight);
  assert.ok(!programs[1].fragmentShader.includes("ocRoom("), "plain walls skip the room code");
  for (const {vertexShader, fragmentShader} of programs.slice(1, 3)) {
    assert.match(vertexShader, /vHeight = ocAt.y - wallBase/);
    assert.match(fragmentShader, /vHeight<=vWall.x/);
  }
  // Each kind compiles once and never borrows another kind's program.
  const keys = ["wall", "facade", "ground"].map((k) => shadeArchitecture(new T.MeshLambertMaterial(), k).customProgramCacheKey());
  assert.equal(new Set(keys).size, 3);
});

test("glass seen head on stays clear and only turns to sky along the wall", () => {
  const [, base, gain] = /sky,(\.\d+)\+(\.\d+)\*F\)/.exec(roomGLSL);
  assert.match(roomGLSL, /pow\(1\.-max\(dot\(n,eye\),0\.\),4\.\)/);
  const weight = (degrees) => +base + +gain * (1 - Math.cos((degrees * Math.PI) / 180)) ** 4;
  assert.ok(weight(0) < 0.03);
  assert.ok(weight(45) < 0.03);
  assert.ok(weight(60) < 0.06);
  assert.ok(weight(85) > 0.25 && weight(90) < 0.5);
});

test("every pane in a batched mesh sits inside the room behind it", () => {
  const quads = [[3, 5, 6], [9, 6, 4], [1.2, 2, 30], [7, 10, 5]]; // width, height, centre height
  const xyz = quads.flatMap(([w, h, y], i) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [20 * i + (a * w) / 2, y + (b * h) / 2, 0]));
  xyz.push(0, 5, 0, 4, 5, 0, 4, 5, 4, 0, 5, 4); // a flat skylight
  const { room, pane } = paneRooms(new T.Float32BufferAttribute(xyz, 3));
  assert.equal(room.count, 20);
  for (let i = 0; i < 16; i++) {
    const [W, H] = [room.getX(i), room.getY(i)], [x, y, w, h] = [0, 1, 2, 3].map((k) => pane.array[4 * i + k]);
    assert.ok(Math.abs(x) + w / 2 < W / 2 && y - h / 2 > 0 && y + h / 2 < H);
    assert.equal(room.getW(i), HOME);
    assert.equal(room.getZ(i), room.getZ(i - (i % 4)), "four corners share a seed");
  }
  assert.equal(room.getW(16), NO_ROOM);
  assert.equal(room.getX(16), 0);
});

test("both sashes of a city window share one room, and the shader survives the relief clone", () => {
  const glass = new T.MeshLambertMaterial();
  reflectSky(glass, sky);
  assert.equal(Object.hasOwn(glass.clone(), "onBeforeCompile"), false, "Three.js still drops hooks on clone");
  assert.equal(keepShader(glass.clone(), glass).onBeforeCompile, glass.onBeforeCompile);
  const mats = Object.fromEntries(["solid", "brick"].map((k) => [k, { mat: new T.MeshLambertMaterial() }]));
  mats.glass = { mat: glass };
  const wall = (w, h) => {
    const reg = { min: 0, max: w, hi: h, lo: 0, cut: h, band: 10, nx: 0, ny: 1 };
    const quad = [[0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]];
    return [[0, 1, 2], [0, 2, 3]].map((t) => { const p = t.map((i) => quad[i]); return [p, p.map((q) => q[0]), reg]; });
  };
  for (const [residential, kind] of [[true, HOME], [false, OFFICE]]) {
    const group = new T.Group(), decoration = relief(group, mats, { mobile: false });
    const b = [0, 21, "BLDG"]; b[4] = 7; b.box = [0, -30, 32, 0]; b.residential = residential;
    const style = { kind: "brick", trim: "#ffffff", accent: "#445566", wall: "#ffffff", seed: 91, year: 1900, style: "" };
    assert.ok(decoration.building(b, wall(32, 21), 2, null, style, 40, null) > 0);
    decoration.flush();
    const mesh = group.children.find((m) => m.name === "Glazing");
    const { room, pane } = mesh.geometry.attributes;
    assert.equal(room.count, mesh.count);
    assert.ok(room.isInstancedBufferAttribute && pane.isInstancedBufferAttribute);
    assert.equal(mesh.material.customProgramCacheKey(), glass.customProgramCacheKey());
    const rooms = new Map();
    for (let i = 0; i < room.count; i++) {
      assert.equal(room.getW(i), kind);
      assert.ok(Math.abs(pane.getX(i)) + pane.getZ(i) / 2 <= room.getX(i) / 2 + 1e-4);
      assert.ok(pane.getY(i) - pane.getW(i) / 2 >= -1e-4 && pane.getY(i) + pane.getW(i) / 2 <= room.getY(i) + 1e-4);
      rooms.set(room.getZ(i), (rooms.get(room.getZ(i)) || 0) + 1);
    }
    assert.ok([...rooms.values()].every((n) => n === 2), "upper and lower sash");
  }
  assert.notEqual(SHOP, OFFICE);
});

test("detail starts off, follows each light, and never edits the plain materials", () => {
  assert.equal(art.on.value, 0);
  const dome = new T.Mesh();
  const lighting = createLighting(new T.DirectionalLight(), new T.HemisphereLight(), dome, new T.FogExp2(), new T.Color());
  for (const name of ["springAfterRain", "morning", "day", "golden", "blueHourEmber", "rain"]) {
    lighting.set(name, false, false);
    const { cool, warm, day, glow, sun } = art;
    assert.ok(cool.value.b > cool.value.r, name + " shade leans blue");
    assert.ok(warm.value.r > warm.value.b, name + " light leans warm");
    assert.ok(day.value >= 0 && day.value <= 1 && glow.value >= 0 && glow.value <= 1);
    assert.ok(Math.abs(sun.value.length() - 1) < 1e-6);
  }
  assert.ok(art.glow.value > 0.9, "lamps carry a wet evening");
  // Live Cambridge darkens the sky after picking a preset. Rooms and walls follow the final colors.
  const live = { name: "blueHourEmber", offset: [100, 5, 0], nightFactor: 0, cloudBias: 0 };
  lighting.set("live", false, false, live);
  const dusk = { glow: art.glow.value, day: art.day.value };
  assert.equal(dome.renderOrder, 10, "the live sky also draws last");
  lighting.set("live", false, false, { ...live, nightFactor: 1, moon: [-100, 80, 0] });
  assert.ok(art.glow.value > dusk.glow && art.day.value < dusk.day, "lamps take over at night");
  const crown = { material: { color: new T.Color(), userData: { crownSun: new T.Vector3(), crownDim: { value: 0 } } } };
  lighting.tintTrees({ children: [crown] });
  assert.equal(crown.material.userData.crownDim.value, 1, "crowns keep their leaves after dark");
  assert.equal(art.depth.value, 0.5);
  assert.ok(art.high.value.equals(lighting.windowSky.high.value) && art.low.value.equals(lighting.windowSky.low.value));
  lighting.set("day", false);
  assert.equal(dome.renderOrder, 10, "painted daylight also draws at far depth");
  const plainSky = { towardSun: { value: new T.Vector3(0, 1, 0) }, high: { value: new T.Color() }, low: { value: new T.Color() } };
  setMood("no such light", plainSky, true);
  assert.equal(art.lite.value, true);
  const before = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (_, k) => (k === "createImageData" || k === "getImageData" ? (a, b, w, h) => ({ data: new Uint8ClampedArray(4 * (w ?? a) * (h ?? b)) }) : () => ({ addColorStop() {} })), set: () => true }) }) };
  try {
    const source = Object.fromEntries(["solid", "boards", "shingle", "brick", "pave", "walk", "grass"].map((k) => [k, { mat: new T.MeshLambertMaterial({ map: new T.Texture() }), w: 1, h: 1 }]));
    const { mats, prepare } = streetMaterials(source, 64, 8);
    for (const k of Object.keys(source)) {
      assert.equal(Object.hasOwn(source[k].mat, "onBeforeCompile"), false, k);
      assert.ok(Object.hasOwn(mats[k].mat, "onBeforeCompile"), k);
      assert.notEqual(mats[k].mat, source[k].mat);
    }
    assert.equal(mats.brick.mat.map, source.brick.mat.map, "finishes still paint one shared texture");
    const geo = new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2);
    const block = new T.Group().add(new T.Mesh(geo, mats.pave.mat));
    const field = mats.pave.mat.aoMap, version = field.version;
    const cancelled = prepare(block, [], 22, 25);
    assert.equal(cancelled.next().done, false);
    cancelled.return();
    assert.equal(geo.attributes.uv1, undefined);
    const ready = prepare(block, [], 22, 25);
    let step;
    do step = ready.next(); while (!step.done);
    assert.equal(typeof step.value, "function");
    assert.equal(geo.attributes.uv1.count, 4);
    assert.equal(field.version, version, "the visible shadow map stays untouched until publication");
    geo.dispose();
  } finally {
    if (before === undefined) delete globalThis.document; else globalThis.document = before;
  }
});

test("walk asks for sharp oblique textures and switches the detail with its own setting", () => {
  const walk = readFileSync(new URL("./walk.js", import.meta.url), "utf8");
  assert.ok(walk.includes("Math.min(8, renderer.capabilities.getMaxAnisotropy())"));
  assert.ok(walk.includes("art.on.value = detail ? 1 : 0;"));
});
