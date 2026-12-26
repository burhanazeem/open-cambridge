import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as T from "three";
import { dispose } from "./dispose.js";
import { streetFigure } from "./streetside-figure.mjs";
import { streetsideLife, streetPose } from "./streetside-life.mjs";
import { buildCourse } from "./circuit-course.mjs";
import { bikePath } from "./memorial-paths.mjs";
import { path } from "./memorial-course.mjs";
import circuit from "../walk/circuit-route.json" with { type: "json" };
import tracks from "../walk/streetside-life.json" with { type: "json" };

const hash = (data) => createHash("sha256").update(data).digest("hex");
const course = buildCourse(circuit);

test("Fitted paths name all inputs and stay in local survey feet", () => {
  assert(Object.keys(tracks.inputs).length >= 12);
  for (const [name, digest] of Object.entries(tracks.inputs)) {
    assert.equal(hash(readFileSync(new URL("../walk/" + name, import.meta.url))), digest, name);
  }
  const areas = new Set(),
    roles = new Set();
  for (const [area, role, h, xy] of tracks.routes) {
    areas.add(area);
    roles.add(role);
    assert(h > 0.34 && h <= 0.5);
    assert(xy.length >= 4 && xy.length % 2 === 0 && xy.every(Number.isInteger));
    if (role === "bike") assert.equal(area, "memorial");
  }
  assert.deepEqual(areas, new Set(["avenue", "memorial", "west"]));
  assert.deepEqual(roles, new Set(["walk", "jog", "bike"]));
  assert(tracks.watch.length >= 80 && tracks.watch.flat().every(Number.isFinite));
});

// The game lets a car's center move within left/right limits at each
// station. Check beyond both limits at bumper length, then separately
// compare the two Memorial Drive centerlines against all movement paths.
test("Spectators and walkers allow clearance for steering on all three courses", () => {
  const bins = new Map();
  const key = (x, y) => Math.floor(x / 36) * 10000 + Math.floor(y / 36);
  function add(x, y, sample) {
    const k = key(x, y);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(sample);
  }
  for (let d = 0; d < course.length; d += 1.5) {
    const p = course.sample(d);
    add(p.x, p.y, p);
  }
  for (const [points, limit] of [
    [path, 11.5],
    [bikePath, 4],
  ]) {
    for (let j = 1; j < points.length; j++) {
      const [x, y] = points[j - 1],
        [a, b] = points[j];
      const dx = a - x,
        dy = b - y;
      add(x, y, { x, y, dx, dy, limit });
    }
  }
  function check(x, y) {
    const k = key(x, y);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        for (const s of bins.get(k + a * 10000 + b) || []) {
          const dx = x - s.x,
            dy = y - s.y;
          if (s.dx !== undefined) {
            const f = T.MathUtils.clamp((dx * s.dx + dy * s.dy) / (s.dx * s.dx + s.dy * s.dy), 0, 1);
            assert((dx - f * s.dx) ** 2 + (dy - f * s.dy) ** 2 >= s.limit ** 2);
          } else if (Math.abs(dx * s.u + dy * s.v) < 8.5) {
            const cross = dx * s.v - dy * s.u;
            assert((cross < 0 ? -cross - s.left : cross - s.right) > 5);
          }
        }
      }
  }
  for (const [, , , xy] of tracks.routes) {
    for (let j = 2; j < xy.length; j += 2) {
      const [x, y, a, b] = xy.slice(j - 2, j + 2).map((v) => v / 10);
      const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 1.5));
      for (let i = 0; i <= n; i++) check(x + ((a - x) * i) / n, y + ((b - y) * i) / n);
    }
  }
  for (const [x, y] of tracks.watch) check(x, y);
});

test("Motion follows the simulation clock, including stops, turns and cycle fades", () => {
  let rests = 0,
    fades = 0;
  for (let i = 0; i < tracks.routes.length; i++) {
    let p = streetPose(i, 0);
    for (let j = 1; j <= 200; j++) {
      const q = streetPose(i, j / 4);
      assert([q.x, q.y, q.yaw, q.travel].every(Number.isFinite));
      assert(q.effort >= 0 && q.effort <= 1 && q.fade >= 0 && q.fade <= 1);
      if (!q.effort) rests++;
      if (q.fade < 1) fades++;
      // Rider paths wrap only after fading at their ends.
      const step = Math.hypot(q.x - p.x, q.y - p.y);
      if (q.role === "bike") assert(step < 4.6 || Math.max(q.fade, p.fade) < 0.14);
      else assert(step <= (q.role === "walk" ? 1.2 : 2.45));
      p = q;
    }
  }
  assert(rests > 500 && fades > 8);
});

test("Articulated rigs return to the same pose and the spokes turn continuously", () => {
  for (const role of ["walk", "jog", "stand", "watch", "bike", "rider"]) {
    const model = streetFigure(role, 617),
      g = model.geometry;
    const positions = g.attributes.position.array,
      initial = hash(positions);
    assert(g.index.array.every((i) => i < positions.length / 3));
    for (let j = 0; j <= 16; j++) {
      model.pose(j / 16);
      assert(positions.every(Number.isFinite));
      assert(g.attributes.normal.array.every(Number.isFinite));
    }
    const full = positions.slice();
    model.pose(1 - 0.000001);
    assert(positions.every((v, i) => Math.abs(v - full[i]) < 0.001));
    if (role === "bike" || role === "rider") assert.notEqual(hash(full), initial);
    model.pose(0);
    assert.equal(hash(positions), initial);
    g.dispose();
  }
});

test("The entire animated layer uses a bounded pair of draws and can sleep or unload", () => {
  const s = course.sample(0);
  const cam = new T.PerspectiveCamera(65, 1.8, 0.1, 1500);
  cam.position.set(s.x, 6, -s.y);
  cam.lookAt(s.x + s.u * 100, 6, -s.y - s.v * 100);
  const areas = { memorial: true, avenue: true, west: true };
  for (const mobile of [false, true]) {
    const scene = new T.Scene();
    scene.add(new T.DirectionalLight(0xffffff, 2));
    const life = streetsideLife(scene, mobile);
    assert(!life.active);
    assert(life.update(cam, 0, areas));
    assert.equal(life.group.children.length, 2);
    const [figures, shadow] = life.group.children;
    const g = figures.geometry;
    assert(shadow.count > 2 && shadow.count <= (mobile ? 15 : 32));
    assert(g.drawRange.count > 0 && g.drawRange.count / 3 < (mobile ? 25000 : 50000));
    const digest = () =>
      hash(g.attributes.position.array.subarray(0, g.attributes.position.updateRanges[0].count));
    const start = digest();
    life.update(cam, 0, areas);
    assert.equal(digest(), start);
    life.update(cam, 0.28, areas);
    assert.notEqual(digest(), start);
    life.update(cam, 0, areas);
    assert.equal(digest(), start);
    life.group.visible = false;
    assert(!life.active);
    assert(!life.update(cam, 2, {}));
    assert.equal(g.drawRange.count, 0);
    assert.equal(shadow.count, 0);
    dispose(life.group);
    assert.equal(scene.children.length, 1);
  }
});
