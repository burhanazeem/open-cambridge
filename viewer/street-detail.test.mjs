import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as T from "three";
import { contactSamples, streetContact } from "./street-contact.mjs";
import { rollingGeometry } from "./vehicles.js";
import { parkwayTraffic, trafficAt } from "./parkway-traffic.mjs";
import { chaseReflection, coupeShadow } from "./circuit-optics.mjs";
import { createLighting } from "./lighting.js";
import { cloudTile } from "./river-daylight.mjs";
import { autumnVerge } from "./avenue-verge.mjs";
import { selectFigures } from "./avenue-life.mjs";
import { bikePath } from "./memorial-paths.mjs";
import { sample, lane, end } from "./memorial-course.mjs";
import lanes from "../walk/parkway-traffic.json" with { type: "json" };
import street from "../walk/avenue-life.json" with { type: "json" };

test("the corridor sky follows the selected sun and gives back live, wet and plain views", () => {
  const sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight();
  const dome = new T.Mesh(),
    plain = dome.material;
  const light = createLighting(sun, fill, dome, new T.FogExp2(), new T.Color());
  for (const key of ["day", "morning", "springAfterRain", "golden", "autumn"]) {
    light.set(key, false);
    const original = dome.material;
    light.corridor(true);
    assert.notEqual(dome.material, original);
    assert.equal(dome.material.uniforms.field.value, cloudTile());
    assert.equal(dome.material.depthWrite, false);
    light.aim(728, -527);
    const unit = sun.position.clone().sub(sun.target.position).normalize();
    assert.ok(unit.distanceTo(dome.material.uniforms.towardSun.value) < 1e-6);
    light.corridor(false);
    assert.equal(dome.material, original);
  }
  const live = { name: "day", offset: [0.1, 0.75, -0.16], nightFactor: 0.4 };
  for (const key of ["rain", "blueHourEmber", "live"]) {
    light.set(key, false, true, live);
    const m = dome.material;
    light.corridor(true);
    assert.equal(dome.material, m);
    light.corridor(false);
  }
  light.corridor(true);
  light.set("day", true);
  assert.equal(dome.visible, false);
  assert.equal(dome.material, plain);
});

test("warming the opening view links for the target its first frame draws into", async () => {
  let active = null, compiled = [];
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(61, 1, 1, 100);
  const renderer = {
    getDrawingBufferSize: (v) => v.set(800, 600),
    getPixelRatio: () => 1,
    getRenderTarget: () => active,
    setRenderTarget: (next) => (active = next),
    compileAsync: async (object, camera, lit) => {
      const found = [];
      object.traverse((o) => found.push(o));
      object.traverseVisible((o) => assert.notEqual(lit, scene, "the lights would count twice"));
      compiled.push([found, active]);
    },
    render: (object) => object === scene && drawn.push(active),
  }, drawn = [];
  const shown = new T.Mesh(), hidden = new T.Mesh();
  hidden.visible = false;
  scene.add(shown, hidden);
  const pass = streetContact(renderer);
  await pass.warm(scene, cam);
  assert.equal(active, null);
  assert.equal(compiled.length, 2);
  const [[city, target], [quad, screen]] = compiled;
  assert.deepEqual(city, [scene, shown]);
  assert.ok(target.isWebGLRenderTarget);
  assert.ok(quad.length === 1 && quad[0].isMesh);
  assert.equal(screen, null);
  pass.draw(scene, cam);
  assert.deepEqual(drawn, [target]);
  // Without the contact pass, the frame goes to the screen.
  compiled = [];
  await pass.warm(scene, cam, false);
  assert.deepEqual(compiled, [[[scene, shown], null]]);
});

test("street contacts respect the active render target, quality cap, stencil and resize", () => {
  assert.equal(contactSamples(1280, 760, 1), 4);
  assert.equal(contactSamples(1920, 1080, 1), 2);
  // Walk at a 1280 by 800 CSS viewport with 1.55 drawing pixels per CSS pixel.
  assert.equal(contactSamples(1984, 1240, 1.55, 2100000), 0);
  assert.equal(contactSamples(1984, 1240, 1.55), 2);
  assert.equal(contactSamples(1920, 1080, 1, 2100000), 2);
  assert.equal(contactSamples(565, 1223, 1.45, 2100000), 4);
  assert.equal(contactSamples(3200, 1800, 2), 0);
  assert.equal(contactSamples(3840, 2160, 1), 0);
  const original = {},
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.41, 1750);
  let active = original,
    w = 850,
    frames = 0;
  const renderer = {
    getPixelRatio: () => 1,
    getDrawingBufferSize: (p) => p.set(w, 750),
    getRenderTarget: () => active,
    setRenderTarget: (t) => {
      active = t;
    },
    render: () => {
      frames++;
    },
  };
  const pass = streetContact(renderer, { stencil: true });
  let first,
    released = 0;
  renderer.render = (obj) => {
    frames++;
    if (obj !== scene) {
      assert.equal(active, original);
      assert.equal(obj.material.uniforms.planes.value.x, cam.near);
      return;
    }
    assert.equal(active.depthTexture.format, T.DepthStencilFormat);
    assert.equal(active.width, w);
    if (!first || first !== active) {
      first = active;
      first.addEventListener("dispose", () => released++);
    }
  };
  const group = new T.Group(), pending = Promise.resolve(group);
  function checkTarget(expected) {
    renderer.compileAsync = (block, camera, city) => {
      assert.equal(active, expected);
      assert.equal(block, group);
      assert.equal(camera, cam);
      assert.equal(city, scene);
      return pending;
    };
    assert.equal(pass.compileAsync(group, cam, scene), pending);
    assert.equal(active, original);
  }
  checkTarget(original);
  pass.draw(scene, cam);
  checkTarget(first);
  renderer.compileAsync = () => { throw Error("compile interrupted"); };
  assert.throws(() => pass.compileAsync(group, cam, scene), /compile interrupted/);
  assert.equal(active, original);
  pass.draw(scene, cam);
  assert.equal(released, 0);
  w += 100;
  pass.draw(scene, cam);
  assert.equal(released, 1);
  renderer.render = () => {
    frames++;
  };
  pass.draw(scene, cam, false);
  checkTarget(original);
  assert.equal(released, 2);
  assert.equal(frames, 7);
  renderer.render = () => {
    throw Error("render interrupted");
  };
  assert.throws(() => pass.draw(scene, cam), /interrupted/);
  assert.equal(active, original);
  pass.dispose();
});

test("coupe reflections update by distance and turn, exclude all cars and survive a failed render", () => {
  const scene = new T.Scene(),
    probe = chaseReflection();
  const cars = [0, 1, 2, 3].map(() => ({ group: new T.Group() }));
  cars[2].group.visible = false;
  const before = cars.map((c) => c.group.visible);
  const previous = {};
  let active = previous,
    calls = 0;
  const renderer = {
    getRenderTarget: () => active,
    setRenderTarget: (t) => {
      active = t;
    },
    render: () => {
      assert(cars.every((c) => !c.group.visible));
      assert.notEqual(active, previous);
      calls++;
    },
  };
  let now = 0;
  const update = () => probe.update(renderer, scene, cars, true, now);
  update();
  cars[0].group.position.z = 5;
  update();
  assert.equal(calls, 1);
  assert.equal(probe.uniforms.envBlend.value, 0.5);
  cars[0].group.rotation.y = 0.15;
  update();
  assert.equal(calls, 2);
  assert.notEqual(probe.uniforms.envPrevious.value, probe.uniforms.envCurrent.value);
  now = 100;
  update();
  assert.ok(probe.uniforms.envBlend.value > 0 && probe.uniforms.envBlend.value < 1);
  now = 180;
  update();
  assert.equal(calls, 2);
  assert.equal(probe.uniforms.envBlend.value, 1);
  probe.update(renderer, scene, cars, false);
  assert.equal(probe.uniforms.envBlend.value, -1);
  renderer.render = () => {
    throw Error("interrupted");
  };
  assert.throws(update, /interrupted/);
  assert.deepEqual(
    cars.map((c) => c.group.visible),
    before,
  );
  assert.equal(active, previous);
  const shadow = coupeShadow({ value: new T.Vector3(0, 1, 0) });
  const shader = { ...T.ShaderLib.shadow, uniforms: {} };
  shadow.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /sunShade.*getShadowMask/);
  assert(shadow.receiveShadow && !shadow.castShadow && !shadow.material.depthWrite);
});

test("traffic cache is tied to the unmodified GIS, path and parking snapshots", () => {
  for (const [name, digest] of Object.entries(lanes.sources)) {
    const bytes = readFileSync(new URL("../walk/" + name, import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), digest, name);
  }
  const ids = new Set(street.cars.map((c) => c[3]));
  assert(lanes.omit.every((id) => ids.has(id)));
  for (const [x, y] of street.cars) {
    assert(selectFigures(x, y).cars.every((car) => !lanes.omit.includes(car.id)));
  }
  for (const { xy, area, bus } of lanes.paths) {
    assert.equal(xy.length % 2, 0);
    assert(xy.length > 4 && xy.every(Number.isInteger));
    for (let j = 2; j < xy.length; j += 2) assert(xy[j] !== xy[j - 2] || xy[j + 1] !== xy[j - 1]);
    assert(!bus || area === "avenue");
  }
});

test("passing traffic keeps its own lines, spacing and elevation across wraparound", () => {
  assert.deepEqual(trafficAt(0, {}), []);
  for (let i = 0; i < 108; i++) {
    const time = i * 5.93;
    const rows = trafficAt(time, { avenue: true, memorial: true, graded: true });
    assert(rows.some((r) => r.bus));
    const last = new Map();
    rows.sort((a, b) => a.d - b.d);
    for (const r of rows) {
      assert([r.x, r.y, r.h, r.yaw, r.grade, r.d].every(Number.isFinite));
      assert(r.fade > 0 && r.fade <= 1);
      if (last.has(r.route)) assert(r.d - last.get(r.route) > 45);
      last.set(r.route, r.d);
    }
  }
  const level = trafficAt(333, { memorial: true });
  assert(level.length > 0 && level.every((r) => !r.bus && r.h === 0 && r.grade === 0));
  for (let d = 0; d <= end; d += 5) {
    const q = sample(d, lane(d)),
      b = bikePath[d / 5];
    assert(Math.hypot(q.x - b[0], q.y - b[1]) > 28);
  }
});

test("rolling wheels are centered on four grounded hubs and leave the body stationary", () => {
  for (const coach of [false, true]) {
    const g = rollingGeometry(coach, 1);
    const { hub, position } = g.attributes;
    assert.equal(hub.count, position.count);
    const wheels = new Set();
    let rolling = 0;
    for (let i = 0; i < position.count; i++) {
      const y = hub.getX(i),
        z = hub.getY(i);
      if (!y) continue;
      wheels.add([Math.sign(position.getX(i)), z].join("/"));
      assert.ok(Math.hypot(position.getY(i) - y, position.getZ(i) - z) <= y + 0.001);
      rolling++;
    }
    assert.equal(wheels.size, 4);
    assert(rolling > 100 && rolling < position.count);
    g.dispose();
  }
});

test("street actors reuse a bounded mesh pool and cull behind the camera", () => {
  for (const [small, cap] of [
    [true, 4],
    [false, 8],
  ]) {
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(70, 1.62, 0.42, 1700);
    const { group, update } = parkwayTraffic(scene, small);
    cam.position.set(2230, 6, 4541);
    cam.rotation.y = 0.89;
    let max = 0;
    for (let i = 0; i < 90; i++) {
      update(cam, 2.3 * i, { avenue: true });
      max = Math.max(max, group.children[0].count);
      assert(group.children.length <= cap + 1);
      for (const m of group.children) assert(m.position.toArray().every(Number.isFinite));
    }
    assert(max >= 2);
    update(cam, 0, { memorial: true });
    assert(!group.visible);
  }
});

test("leaf clusters stay on the same curb after rebuilding the next block", () => {
  const line = [[0, 0, 2810, 0]];
  const first = autumnVerge(line, 135, 27),
    second = autumnVerge(line, 144, 12);
  assert(first.count > 0);
  assert.deepEqual(first.instanceMatrix.array, second.instanceMatrix.array);
  assert(first.geometry.attributes.position.array.every(Number.isFinite));
  assert.equal(autumnVerge(line, -1450, 690), undefined);
});
