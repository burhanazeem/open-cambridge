import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { BURY, LIFT, MARGIN, buildingSite, createTerrain, drapeDetails, drapeSquareDetails, drapeGeometry, drapeGround, drapeProps, drapeTrees,
  sampleGrid, seatBuildings } from "./terrain.js";
import { clipBelowStreet, precipitation, reflectCamera } from "./rain.js";
import { onRoad, walkTrains } from "./walk-trains.js";
import { walkBuses } from "./walk-buses.js";
import { walkStorefronts } from "./walk-storefronts.js";
import { local } from "./rail.js";
import { readCity } from "./context.js";

const read = (file) => readFileSync(new URL("../" + file.split("?")[0], import.meta.url));
const data = JSON.parse(read("data/terrain.json"));
const browserFetch = globalThis.fetch;
globalThis.fetch = async (file) => new Response(read(file));
const { B, water, streets } = await readCity();
globalThis.fetch = browserFetch;
const city = createTerrain(data, water);
const close = (a, b, within, note) => assert.ok(Math.abs(a - b) <= within, `${note || "Value"}: ${a} is not within ${within} of ${b}`);

// A steady slope, 10% up to the east and 4% up to the north, on the real grid's layout.
function slope(east = 0.1, north = 0.04) {
  const g = { west: -1000, north: 1000, step: 125, cols: 17, rows: 17 };
  const values = Array.from({ length: g.rows }, (_, j) =>
    Array.from({ length: g.cols }, (_, i) => 10 * (100 + east * (g.west + i * g.step) + north * (g.north - j * g.step))));
  return createTerrain({ ...data, grid: { ...data.grid, ...g }, values });
}
const box = (x, y, w = 40, d = 30) => ({
  4: 7, 3: [[[x, y, x + w, y, x + w, y + d, x, y + d].map((n) => n * 10)]], box: [x, y, x + w, y + d],
});

test("Elevation is bilinear between the published points", () => {
  const g = data.grid;
  for (const [i, j] of [[0, 0], [74, 64], [120, 98], [205, 155]]) {
    const x = g.west + i * g.step, y = g.north - j * g.step;
    const [a, b, c, d] = [data.values[j][i], data.values[j][i + 1], data.values[j + 1][i], data.values[j + 1][i + 1]];
    close(sampleGrid(data, x, y), a / 10, 1e-9, "Grid point");
    for (const [u, v] of [[0.5, 0.5], [0.2, 0.9], [0.75, 0.25]])
      close(sampleGrid(data, x + u * g.step, y - v * g.step),
        ((a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v) / 10, 1e-9, "Inside a cell");
  }
  // The drawn surface has two triangles in each 25 ft square. It stays within an inch or two of the curve.
  const dry = createTerrain(data);
  let worst = 0;
  for (let x = -7000; x < 9000; x += 91.7)
    for (let y = -7000; y < 7000; y += 87.3) worst = Math.max(worst, Math.abs(dry.elevationAt(x, y) - sampleGrid(data, x, y)));
  assert.ok(worst < 0.3, "Drawn surface departs from the grid by " + worst);
});

test("Elevation is continuous across cell edges and beyond the grid", () => {
  const g = data.grid;
  for (let k = 3; k < 150; k += 7) {
    const x = g.west + k * g.step, y = g.north - k * g.step;
    for (const f of [(a, b) => sampleGrid(data, a, b), (a, b) => city.elevationAt(a, b)])
      for (const t of [-60, 0, 13]) {
        close(f(x - 1e-4, y + t), f(x + 1e-4, y + t), 1e-3, "Across an east edge");
        close(f(x + t, y - 1e-4), f(x + t, y + 1e-4), 1e-3, "Across a north edge");
      }
  }
  assert.ok(Number.isFinite(city.elevationAt(1e6, -1e6)));
  assert.equal(sampleGrid(data, -1e6, 1e6), data.values[0][0] / 10);
});

test("Hills stand above the river and Alewife", () => {
  const river = city.elevationAt(3000, -9300), alewife = city.elevationAt(-8200, 7600),
    observatory = city.elevationAt(-4500, 1400), garden = city.elevationAt(-4138, 1669), dana = city.elevationAt(657, -2607);
  close(river, 0, 0.1, "Charles River");
  assert.ok(garden > river + 35 && dana > river + 40);
  assert.ok(observatory > alewife + 25, `${observatory} against ${alewife}`);
});

test("Water is level from bank to bank", () => {
  let checked = 0;
  for (const polygon of water) {
    const ring = polygon[0], levels = [];
    for (let i = 0; i < ring.length; i += 2) levels.push(city.elevationAt(ring[i] / 10, ring[i + 1] / 10));
    close(Math.max(...levels), Math.min(...levels), 1e-3, "Water edge");
    checked++;
  }
  assert.ok(checked > 0);
});

test("The level view returns zero everywhere and moves nothing", () => {
  const flat = slope();
  flat.enabled = false;
  assert.equal(flat.elevationAt(300, 200), 0);
  assert.deepEqual(flat.slopeAt(300, 200), [0, 0]);
  const g = new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), before = [...g.attributes.position.array];
  assert.equal(drapeGeometry(g, flat), g);
  assert.deepEqual([...g.attributes.position.array], before);
  assert.deepEqual(buildingSite(box(0, 0), flat, null), { base: 0, bottom: 0, low: 0, high: 0, street: 0 });
});

test("Every City footprint has a foundation below its lowest ground", () => {
  let exposed = 0;
  for (const b of B) {
    const site = buildingSite(b, city, streets);
    let minCornerElevation = Infinity;
    for (const [ring] of b[3])
      for (let i = 0; i < ring.length; i += 2)
        minCornerElevation = Math.min(minCornerElevation, city.elevationAt(ring[i] / 10, ring[i + 1] / 10));
    assert.ok(site.bottom <= minCornerElevation - MARGIN + 1e-6, "Row " + b[4] + " floats");
    assert.ok(site.base >= site.street - 1e-6 && site.base <= site.street + LIFT + 1e-6, "Row " + b[4] + " leaves its street");
    if (site.base > site.low + 1) exposed++;
  }
  assert.ok(exposed > 1000, "Hillside buildings show a foundation");
});

test("Walls and stoops of a building on a slope continue into the ground", () => {
  const terrain = slope(), b = box(200, 100), group = new T.Group();
  const shell = (name, h0, h1) => {
    const g = new T.BoxGeometry(40, h1 - h0, 30).toNonIndexed();
    g.translate(220, (h0 + h1) / 2, -115);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
    mesh.name = name;
    mesh.userData.rows = new Uint32Array(g.attributes.position.count / 3).fill(7);
    group.add(mesh);
    return mesh;
  };
  const walls = shell("Walls", 0, 25), stoop = shell("Illustrated entry", -0.3, 2);
  const mats = { brick: { mat: new T.MeshBasicMaterial(), w: 4, h: 4 }, solid: { mat: new T.MeshBasicMaterial(), w: 1, h: 1 } };
  seatBuildings(group, terrain, { find: (row) => (row === 7 ? b : null), byId: () => null, streets: null, mats, plain: false });
  const { base, bottom, low, high } = buildingSite(b, terrain, null);
  assert.ok(high - low > 4);
  walls.geometry.computeBoundingBox();
  close(walls.geometry.boundingBox.min.y, base, 1e-3, "Floor");
  close(walls.geometry.boundingBox.max.y, base + 25, 1e-3, "Eaves");
  stoop.geometry.computeBoundingBox();
  close(stoop.geometry.boundingBox.min.y, bottom, 1e-3, "Stoop");
  close(stoop.geometry.boundingBox.max.y, base + 2, 1e-3, "Landing");
  const skirt = group.children.find((m) => m.name === "Foundations");
  // Look at each side from outside, just above the ground. Something solid must be in the way.
  group.updateMatrixWorld();
  for (const m of group.children) m.material.side = T.DoubleSide;
  const ray = new T.Raycaster();
  for (const [x, y, dx, dy] of [[190, 115, 1, 0], [250, 115, -1, 0], [220, 90, 0, 1], [220, 140, 0, -1]])
    for (const t of [-0.45, 0, 0.45]) {
      const wide = dx ? 30 : 40, u = x + (dx ? 0 : t * wide), v = y + (dx ? t * wide : 0);
      const ground = terrain.elevationAt(u + 10 * dx, v + 10 * dy);
      ray.set(new T.Vector3(u, ground + 0.05, -v), new T.Vector3(dx, 0, -dy));
      const hit = ray.intersectObjects(group.children)[0];
      assert.ok(hit && hit.distance < 10.1, "Gap under the wall at " + [u, v]);
    }
  skirt.geometry.computeBoundingBox();
  assert.ok(skirt.geometry.boundingBox.min.y <= low - MARGIN + 1e-3);
  assert.ok(base >= high - BURY - 1e-6 || base <= buildingSite(b, terrain, null).street + LIFT + 1e-6);
});

test("Windows that a hill would cut through give way to plain wall", () => {
  const terrain = slope(0.4, 0), b = box(200, 100), group = new T.Group(), { base, high } = buildingSite(b, terrain, null);
  assert.ok(high - base > BURY + 1);
  // One textured wall along the slope: five window columns, two 12 ft storeys.
  const g = new T.BufferGeometry(), corners = [[200, 0, 0, 0], [240, 0, 5, 0], [240, 24, 5, 2], [200, 0, 0, 0], [240, 24, 5, 2], [200, 24, 0, 2]];
  g.setAttribute("position", new T.Float32BufferAttribute(corners.flatMap(([x, y]) => [x, y, -100]), 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(corners.flatMap(([, , u, v]) => [u, v]), 2));
  g.setAttribute("color", new T.Float32BufferAttribute(corners.flatMap(() => [0.7, 0.7, 0.7]), 3));
  const wall = new T.Mesh(g, new T.MeshBasicMaterial({ map: new T.Texture(), side: T.DoubleSide }));
  wall.userData.rows = new Uint32Array([7, 7]);
  // Two panes in front of it, at the low and at the high end.
  const panes = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), 2);
  panes.name = "Glazing";
  panes.userData.instances = new Uint32Array([7, 7]);
  [204, 236].forEach((x, i) => panes.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(x, 5, -99.8), new T.Quaternion(), new T.Vector3(3, 5, 1))));
  group.add(wall, panes);
  const mats = { brick: { mat: new T.MeshBasicMaterial(), w: 4, h: 4 }, solid: { mat: new T.MeshBasicMaterial(), w: 1, h: 1 } };
  wall.material.userData.architecture = mats.brick.mat.userData.architecture = true;
  seatBuildings(group, terrain, { find: () => b, byId: () => null, streets: null, mats, plain: false });
  assert.equal(panes.instanceMatrix.array[0], 3, "The pane in the open stays");
  assert.equal(panes.instanceMatrix.array[16], 0, "The pane in the hill goes");
  const plain = group.children.find((m) => m.name === "Walls cut into a hill");
  // The shader shades by height above the building base, including the new faces.
  for (const mesh of [wall, plain, group.getObjectByName("Foundations")]) {
    const { position, wallBase } = mesh.geometry.attributes;
    assert.equal(wallBase?.count, position.count, mesh.name);
    for (const h of wallBase.array) close(h, base, 1e-4);
  }
  const p = plain.geometry.attributes.position, { uv } = plain.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getX(i) >= 208 - 1e-3, "Open windows downhill stay");
    assert.ok(p.getY(i) <= base + 12 + 1e-3, "The storey above keeps its windows");
    assert.ok(uv.getY(i) > 0 && uv.getY(i) < 0.2, "The fill has no window in it");
  }
  assert.equal(plain.userData.rows.length, p.count / 3);
});

test("Draped layers keep their order, their area and their drawing offsets", () => {
  const layer = (h, size) => {
    const g = new T.PlaneGeometry(size, size, 1, 1).rotateX(-Math.PI / 2);
    return g.translate(-4100, h, -1500);
  };
  const road = drapeGeometry(layer(0, 400), city), paint = drapeGeometry(layer(0.025, 37), city);
  assert.ok(road.attributes.position.count > 500);
  for (const [g, h, size] of [[road, 0, 400], [paint, 0.025, 37]]) {
    const p = g.attributes.position;
    let area = 0;
    for (let i = 0; i < g.index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => g.index.array[i + k]);
      area += ((p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a)) - (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a))) / 2;
      // Triangle centers too, where a badly cut layer would cross the one below.
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      close((p.getY(a) + p.getY(b) + p.getY(c)) / 3, city.elevationAt(x, -z) + h, 2e-3, "Triangle center");
    }
    close(area, size * size, size * size * 1e-3, "Area");
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
  }
});

test("Trees, lamps and fences stand on the ground beneath them", () => {
  const trees = new T.Group();
  trees.add(new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 20).translate(120, 10, -80), new T.MeshBasicMaterial()));
  const terrain = slope();
  drapeTrees(trees, terrain);
  trees.children[0].geometry.computeBoundingBox();
  const low = trees.children[0].geometry.boundingBox.min.y;
  close(low, terrain.elevationAt(120, 80), 0.07, "Trunk");

  const ground = new T.Group(), lamp = new T.Mesh(new T.BoxGeometry(1, 20, 1).translate(50, 10, -40), new T.MeshBasicMaterial());
  lamp.name = "Street lights";
  ground.add(lamp);
  ground.userData.lampHeads = [new T.Vector3(50, 21, -40)];
  drapeGround(ground, terrain, 0, 0);
  close(ground.userData.lampHeads[0].y, 21 + terrain.elevationAt(50, 40), 1e-6, "Lamp head");

  // A 60 ft rail up a 10% slope, 3 ft above the ground, and a post.
  const props = new T.Group(), rail = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2);
  rail.setMatrixAt(0, new T.Matrix4().compose(new T.Vector3(100, 3, 0), new T.Quaternion(), new T.Vector3(60, 0.1, 0.1)));
  rail.setMatrixAt(1, new T.Matrix4().compose(new T.Vector3(70, 1.5, 0), new T.Quaternion(), new T.Vector3(0.2, 3, 0.2)));
  props.add(rail);
  drapeProps(props, terrain);
  const m = new T.Matrix4(), p = new T.Vector3();
  assert.equal(rail.count, 6);
  for (let i = 0; i < 5; i++)
    for (const end of [-0.5, 0.5]) {
      rail.getMatrixAt(i, m);
      p.set(end, 0, 0).applyMatrix4(m);
      close(p.y - terrain.elevationAt(p.x, -p.z), 3, 0.02, "Rail");
    }
  rail.getMatrixAt(5, m);
  p.set(0, -0.5, 0).applyMatrix4(m);
  close(p.y, terrain.elevationAt(70, 0), 0.02, "Post");
});

test("A bus rests on both axles of a hill", () => {
  const terrain = slope(), length = 40;
  for (const heading of [0, 1.57, 3.75]) {
    const { y, pitch } = onRoad(terrain, [30, 60], heading, length);
    for (const end of [-0.5, 0.5]) {
      const run = end * length * Math.cos(pitch), ground = terrain.elevationAt(30 + run * Math.sin(heading), 60 + run * Math.cos(heading));
      close(y + end * length * Math.sin(pitch), ground, 0.05, "Axle");
    }
  }
});

test("The rain camera mirrors across a street at any elevation", () => {
  for (const y0 of [0, 8.9, 41.3, -3.5]) {
    const cam = new T.PerspectiveCamera(66, 1.6, 0.35, 1450), mirror = new T.PerspectiveCamera();
    cam.position.set(-4138, y0 + 5.75, -1669);
    cam.lookAt(-4120, y0 + 8, -1690);
    cam.updateMatrixWorld();
    reflectCamera(cam, mirror, new T.Vector3(), y0);
    assert.equal(mirror.position.y, 2 * y0 - cam.position.y);
    mirror.updateMatrixWorld();
    const street = new T.Vector3(-4110, y0, -1720), a = street.clone().project(cam), b = street.clone().project(mirror);
    close(a.x, b.x, 1e-9, "Column");
    close(a.y, -b.y, 1e-9, "Row");
  }
});

test("On a slope the rain camera leans with the street and leaves out what is below it", () => {
  const terrain = slope(), cam = new T.PerspectiveCamera(66, 1.6, 0.35, 1450), mirror = new T.PerspectiveCamera();
  const y0 = terrain.elevationAt(20, 30), normal = terrain.normalAt(20, 30);
  cam.position.set(20, y0 + 5.75, -30);
  cam.lookAt(60, y0 + 9, -40);
  cam.updateMatrixWorld();
  reflectCamera(cam, mirror, new T.Vector3(), y0, normal);
  mirror.updateMatrixWorld();
  for (const [x, y] of [[60, 40], [90, 20], [150, 90]]) {
    const street = new T.Vector3(x, terrain.elevationAt(x, y), -y), a = street.clone().project(cam), b = street.clone().project(mirror);
    close(a.x, b.x, 1e-4, "Column");
    close(a.y, -b.y, 1e-4, "Row");
  }
  clipBelowStreet(mirror, cam, y0, normal);
  const depth = (x, y, h) => new T.Vector3(x, terrain.elevationAt(x, y) + h, -y).project(mirror).z;
  assert.ok(depth(90, 40, -2) < -1, "A foundation below the street is clipped");
  assert.ok(depth(90, 40, 12) > -1, "A window above the street is kept");
});

// A canvas that accepts every drawing call, for signs and badges.
function fakeCanvas(t) {
  const pen = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "measureText" ? () => ({ width: 90 }) : () => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => pen }) };
  globalThis.Path2D ??= class {};
  t.after(() => { delete globalThis.document; });
}

test("Local place signs keep their height above a hillside street", async (t) => {
  fakeCanvas(t);
  t.mock.method(globalThis, "fetch", async (file) => new Response(read(file)));
  const byRow = new Map(B.map((b) => [b[4], b]));
  const level = (at, b) => (b ? Math.max(city.elevationAt(...at), buildingSite(b, city, streets).base) : city.elevationAt(...at));
  const options = { byRow, buildings: [], streetPoint: (p) => [p[0] + 40, p[1]], inside: () => false, date: () => new Date("2026-12-28T18:00Z") };
  const flat = await walkStorefronts(new T.Scene(), options), hills = await walkStorefronts(new T.Scene(), { ...options, level });
  let seen = 0;
  for (const [x, y] of [[500, -3350], [720, -3430], [1400, -3950], [-700, -2450], [-4800, 1250]]) {
    flat.update(x, y);
    hills.update(x, y);
    assert.equal(hills.count, flat.count);
    hills.group.children.forEach((sign, i) => {
      if (!sign.visible) return;
      const plain = flat.group.children[i].position, ground = city.elevationAt(sign.position.x, -sign.position.z);
      const height = sign.position.y - ground;
      assert.ok(height >= plain.y - 1e-6, "A sign is sunk to " + height);
      assert.ok(height <= plain.y + 6, "A sign floats at " + height);
      seen++;
    });
  }
  assert.ok(seen >= 10, "Only " + seen + " signs checked");
});

test("Rain and snow fade out at the street under the viewer", () => {
  for (const kind of ["rain", "snow"]) {
    const drops = precipitation(kind);
    assert.deepEqual(drops.material.uniforms.street.value.toArray(), [0, 0, 0]);
    assert.match(drops.material.vertexShader, /cameraPosition\.y - ground/);
    drops.geometry.dispose();
    drops.material.dispose();
  }
  // The plane that the shader builds from elevation and slope follows the drawn hill.
  const terrain = slope(), y0 = terrain.elevationAt(20, 30), [e, n] = terrain.slopeAt(20, 30);
  for (const [dx, dz] of [[20, 0], [0, -20], [-12, 9]])
    close(y0 + e * dx - n * dz, terrain.elevationAt(20 + dx, 30 - dz), 0.01, "Ground plane");
});

test("A parked bus moves to the hill and back when the terrain is switched", async (t) => {
  fakeCanvas(t);
  const attributes = { longitude: -71.128, latitude: 42.381, bearing: 0, updated_at: new Date().toISOString() };
  const [x, y] = local(attributes.longitude, attributes.latitude), hill = createTerrain(data, water);
  t.mock.method(globalThis, "fetch", async (url) => Response.json(url === "data/bus-routes.json"
    ? { routes: [{ id: "1", patterns: [{ line: [[x, y - 100], [x, y + 100]] }] }] }
    : { data: [{ id: "bus", attributes, relationships: { route: { data: { id: "1" } } } }] }));
  t.mock.method(globalThis, "setTimeout", () => {});
  const buses = await walkBuses(new T.Scene(), null, hill), [mesh] = buses.group.children, m = new T.Matrix4();
  buses.visible = true;
  t.after(() => { buses.visible = false; });
  await new Promise((resolve) => setImmediate(resolve));
  const height = () => {
    assert.equal(buses.update(x, y), 1);
    mesh.getMatrixAt(0, m);
    return m.elements[13];
  };
  const ground = hill.elevationAt(x, y);
  assert.ok(ground > 15);
  close(height(), ground, 0.5, "Bus");
  hill.enabled = false;
  assert.equal(height(), 0);
  hill.enabled = true;
  close(height(), ground, 0.5, "Bus");
  height();
  assert.equal(buses.changed, false, "A settled bus is not drawn again");
});

test("Reject invalid coordinate systems, units and malformed terrain before allocating a surface", () => {
  for (const patch of [
    { crs: "EPSG:4326" }, { vertical_unit: "metre" }, { vertical_datum: "NGVD29" },
    { value_unit: "feet" }, { grid: { ...data.grid, step: 0 } }, { grid: { ...data.grid, step: 1e6 } },
    { grid: { ...data.grid, origin_east_north: [0, 0] } }, { values: data.values.slice(1) },
    { values: data.values.with(0, data.values[0].with(12, null)) },
  ]) assert.throws(() => createTerrain({ ...data, ...patch }), /terrain/);
});

test("Street scenery uses world coordinates for nested batches without reshaping shared instances", () => {
  const terrain = slope(), group = new T.Group(), detail = new T.Group();
  detail.position.set(110, 3, -120);
  detail.rotation.y = Math.PI / 2;
  group.add(detail);
  const geometry = new T.BoxGeometry();
  const model = geometry.attributes.position.array.slice();
  const trees = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 1);
  trees.setMatrixAt(0, new T.Matrix4().makeTranslation(20, 5, 10));
  const path = new T.Mesh(new T.PlaneGeometry().rotateX(-Math.PI / 2));
  detail.add(trees, path);
  drapeDetails(group, terrain);
  assert.deepEqual(geometry.attributes.position.array, model);
  close(trees.instanceMatrix.array[13], terrain.elevationAt(120, 140) + 5, 1e-4);
  const point = new T.Vector3().fromBufferAttribute(path.geometry.attributes.position, 0).applyMatrix4(path.matrixWorld);
  close(point.y, terrain.elevationAt(point.x, -point.z) + 3, 1e-4);
});

test("Mass Ave columns and panels stay at their building's base with picking rows and offsets intact", () => {
  const terrain = slope(), b = box(200, 100), group = new T.Group();
  const { base } = buildingSite(b, terrain);
  const material = new T.MeshBasicMaterial();
  material.userData.architecture = true;
  const column = new T.InstancedMesh(new T.CylinderGeometry(), material, 1);
  column.name = "Savings Bank columns";
  column.userData.instances = new Uint32Array([7]);
  column.setMatrixAt(0, new T.Matrix4().makeScale(2, 12, 2).setPosition(210, 6, -100));
  column.setColorAt(0, new T.Color(0xabcdef));
  const panel = new T.Mesh(new T.PlaneGeometry(10, 12).translate(210, 6, -100), material);
  panel.name = "Avenue glass";
  panel.userData.rows = new Uint32Array([7, 7]);
  group.add(column, panel);
  const finish = { mat: material, w: 4, h: 4 };
  seatBuildings(group, terrain, { find: row => row === 7 && b, mats: { brick: finish, solid: finish } });
  assert.equal(column.instanceMatrix.array[5], 12);
  close(column.instanceMatrix.array[13], base + 6, 1e-4);
  assert.ok(column.geometry.attributes.wallBase.isInstancedBufferAttribute);
  close(column.geometry.attributes.wallBase.getX(0), base, 1e-4);
  for (let i = 0; i < 4; i++) {
    close(panel.geometry.attributes.position.getY(i), base + (i < 2 ? 12 : 0), 1e-4);
    close(panel.geometry.attributes.wallBase.getX(i), base, 1e-4);
  }
  assert.deepEqual([...panel.userData.rows], [7, 7]);
  assert.deepEqual([...column.userData.instances], [7]);
});

test("Toggling terrain renews train buffers without turning unknown grades into surface track", async t => {
  const terrain = slope();
  const line = [0, 100, 200, 300, 400].map(x => [x, 0]);
  const shapes = { shapes: [{ id: "segment", line, route: "Red" }] };
  const depths = { shapes: [{ id: "segment", grade: [0, 0, null, 7, 7], depth_ft: [null, null, null, 20, 22] }] };
  t.mock.method(globalThis, "fetch", async url =>
    Response.json(url.includes("shapes") ? shapes : url.includes("depth") ? depths : {}));
  terrain.enabled = false;
  const trains = await walkTrains(new T.Scene(), [], terrain);
  const bed = trains.group.children.find(m => m.renderOrder === -1);
  const tunnels = trains.group.children.find(m => m.isLineSegments);
  for (const on of [true, false, true]) {
    const old = [bed.geometry, tunnels.geometry];
    let disposed = 0;
    for (const geometry of old) geometry.addEventListener("dispose", () => disposed++);
    terrain.enabled = on;
    trains.layTrack();
    assert.equal(disposed, 2);
    const { position, normal } = bed.geometry.attributes;
    assert.equal(position.count, on ? 24 : 6);
    assert.equal(normal.count, position.count);
    for (let i = 0; i < position.count; i++) {
      assert.ok(position.getX(i) <= 100);
      close(position.getY(i), terrain.elevationAt(position.getX(i), -position.getZ(i)) + 0.95, 1e-4);
    }
    const tunnel = tunnels.geometry.attributes.position;
    assert.equal(tunnel.count, on ? 8 : 2);
    close(tunnel.getY(0), terrain.elevationAt(300, 0) - 20, 1e-4);
    assert.deepEqual(trains.depth, depths);
  }
});

test("Scenery with no building row uses local ground and retains its instance scale", () => {
  const terrain = slope(), group = new T.Group(), mat = new T.MeshBasicMaterial();
  const lamp = new T.InstancedMesh(new T.BoxGeometry(), mat, 1);
  lamp.setMatrixAt(0, new T.Matrix4().makeTranslation(20, 4, -35));
  group.add(lamp);
  drapeGround(group, terrain, 0, 0);
  close(lamp.instanceMatrix.array[13], terrain.elevationAt(20, 35) + 4, 1e-4);
  const trim = new T.InstancedMesh(new T.BoxGeometry(), mat, 1);
  trim.userData.instances = new Uint32Array([0]);
  trim.setMatrixAt(0, new T.Matrix4().makeScale(2, 6, 2).setPosition(120, 3, -125));
  const props = new T.Group(), finish = { mat, w: 1, h: 1 };
  props.add(trim);
  seatBuildings(props, terrain, { find: () => undefined, mats: { brick: finish, solid: finish } });
  close(trim.instanceMatrix.array[13], terrain.elevationAt(120, 125) + 3, 1e-4);
  assert.equal(trim.instanceMatrix.array[5], 6);
});

test("the Square lifts its actors and furniture once and leaves the kiosk with its building", () => {
  const group = new T.Group(), terrain = slope(), old = new T.Mesh(), actor = new T.Group();
  const kiosk = new T.Group(), chairs = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2);
  old.position.set(1, 2, 3);
  actor.position.set(20, 0.4, -10);
  actor.add(new T.Mesh(new T.BoxGeometry()));
  const roof = new T.Mesh(new T.BoxGeometry());
  roof.userData.landmarkRow = 7;
  kiosk.add(roof);
  const parts = new T.Mesh(new T.BoxGeometry());
  parts.userData.rows = new Uint32Array(12).fill(7);
  chairs.setMatrixAt(0, new T.Matrix4().makeTranslation(20, 1, -10));
  chairs.setMatrixAt(1, new T.Matrix4().makeTranslation(50, 1, -10));
  group.add(old, actor, kiosk, parts, chairs);
  drapeSquareDetails(group, 1, terrain);
  close(old.position.y, 2, 0);
  close(actor.position.y, 0.4 + terrain.elevationAt(20, 10), 0.001);
  close(kiosk.position.y, 0, 0);
  close(roof.geometry.attributes.position.getY(0), 0.5, 0);
  close(parts.geometry.attributes.position.getY(0), 0.5, 0);
  for (const [i, x] of [20, 50].entries())
    close(chairs.instanceMatrix.array[16*i+13], 1 + terrain.elevationAt(x, 10), 0.001);
});

test("long Charles River path triangles follow the same grid as the bank", () => {
  const root = new T.Group();
  const geometry = new T.BufferGeometry();
  const pts = [3983,.365,8208, 4119,.365,8237, 3976,.365,8216];
  geometry.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute([2,0,2,12,2,16], 2));
  const mesh = new T.Mesh(geometry);
  mesh.name = "Charles River paths";
  root.add(mesh);
  drapeDetails(root, city);
  const { position, uv } = mesh.geometry.attributes, index = mesh.geometry.index;
  assert.ok(position.count>3 && uv.count===position.count);
  // Test at triangle interiors. Simply raising the three original corners
  // lets the gravel surface cut straight across the bank's relief.
  let count=0;
  for(let i=0;i<index.count;i+=3){
    const center=new T.Vector3();
    for(let j=0;j<3;j++){
      const v=index.getX(i+j);
      assert.equal(uv.getX(v),2);
      center.add(new T.Vector3().fromBufferAttribute(position,v));
    }
    center.divideScalar(3);
    close(center.y, city.elevationAt(center.x,-center.z)+.365,.002,"gravel above terrain");
    count++;
  }
  assert.ok(count>5);
});

test("district piers reach the downhill curb without moving their tops or upper trim", () => {
  const terrain = slope(), b = box(0, 0), group = new T.Group();
  const finish = { mat: new T.MeshBasicMaterial(), w: 1, h: 1 };
  const pier = new T.InstancedMesh(new T.BoxGeometry(), finish.mat, 3);
  pier.userData.instances = new Uint32Array([7, 7, 7]);
  pier.userData.seatTrim = true;
  for (const [i, y] of [5, 15, 5].entries()) {
    const m = new T.Matrix4().makeRotationZ(i === 2 ? .2 : 0);
    pier.setMatrixAt(i, m.scale(new T.Vector3(8, 10, 2)).setPosition(-6, y, 1));
  }
  group.add(pier);
  const before = pier.instanceMatrix.array.slice();
  const sites = seatBuildings(group, terrain, { find: () => b, streets: null, mats: { brick: finish, solid: finish } });
  const { base } = sites.get(b), m = pier.instanceMatrix.array;
  assert.ok(m[5] > 10);
  close(m[13] - m[5] / 2, terrain.elevationAt(-10, -2) - .15, .001);
  close(m[13] + m[5] / 2, base + 10, .001);
  for (const i of [16, 32]) {
    close(m[i+13], base + before[i+13], .001);
    close(m[i+5], before[i+5], .001);
  }
});

test("a lowered doorway seats its jambs while its rail and handle keep their dimensions", () => {
  const terrain = slope(), b = box(0, 0), group = new T.Group();
  const finish = { mat: new T.MeshBasicMaterial(), w: 1, h: 1 };
  const trim = new T.InstancedMesh(new T.BoxGeometry(), finish.mat, 4);
  trim.userData.instances = new Uint32Array([7, 7, 7, 7]);
  trim.userData.seatTrim = true;
  trim.userData.trimGrades = new Float32Array([-.75, -.75, -.75, 0]);
  // The last support sits at the original ground floor on a second wall.
  const parts = [[-.75,8],[-.37,.285],[-.26,1.4],[0,8]];
  for (const [i,[bottom,h]] of parts.entries())
    trim.setMatrixAt(i, new T.Matrix4().makeScale(.27,h,.21).setPosition(-23,bottom+h/2,1));
  group.add(trim);
  const sites = seatBuildings(group, terrain, { find: () => b, streets: null, mats: { brick: finish, solid: finish } });
  const {base} = sites.get(b), m = trim.instanceMatrix.array;
  for (const [i,[bottom,h]] of parts.entries()) {
    const height = m[i*16+5], center = m[i*16+13];
    close(center+height/2,base+bottom+h,.001);
    if (i===0 || i===3) assert.ok(height>h);
    else close(height,h,.001);
  }
});

test("packed paving retains its linear colors across the terrain grid", () => {
  const g = new T.PlaneGeometry(94, 81).rotateX(-Math.PI / 2).translate(-4100,0,-1500);
  const rgb = Array.from({length:g.attributes.position.count},()=>[64,128,170]).flat();
  g.setAttribute("color", new T.Uint8BufferAttribute(rgb,3,true));
  const color = drapeGeometry(g,city).attributes.color;
  assert.ok(color.count > 4);
  for (let i=0;i<color.count;i++) {
    close(color.getX(i),64/255,1e-6);
    close(color.getY(i),128/255,1e-6);
    close(color.getZ(i),170/255,1e-6);
  }
});
