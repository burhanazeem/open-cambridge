// The Old Burying Ground of 1635 beside First Parish and Christ Church. Tombs
// stand where the 2021 USGS lidar found them, and headstones where the state's
// 2025 aerial shows them. walk/old-burying-ground.md lists what is estimated.
import * as T from "three";
import { batch, canvasOf } from "./place-kit.mjs";
import { center, marks, tombs } from "./old-burying-ground-stones.mjs";

export const burying = { x: center[0], y: center[1] };
export const headstones = Array.from({ length: marks.length / 2 }, (_, i) => [center[0] + marks[2 * i] / 2, center[1] + marks[2 * i + 1] / 2]);
export { tombs };
// Walk's lawns stand a little above the bare terrain.
const LIFT = 0.42;
const SLATE = [0x5a5e63, 0x666a6c, 0x6f7070, 0x55585e, 0x7a7974, 0x625f60], PALE = [0xa3a198, 0xb1aea4, 0x959389];
const GRANITE = 0xa3a29c, LIGHT = 0xb7b5ad, BRICK = 0x7c4a3c;
const random = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// Outlines one unit wide and one unit tall: a round tympanum between two small
// shoulders, a plain round top, a flat top, and a low arch.
const arc = (x, y, r, R, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n; return [x + r * Math.cos(t), y + R * Math.sin(t)]; });
const outlines = [
  [[-0.5, 0], [0.5, 0], [0.5, 0.74], ...arc(0.42, 0.74, 0.08, 0.06, 0, Math.PI, 5), ...arc(0, 0.76, 0.34, 0.24, 0, Math.PI, 12), ...arc(-0.42, 0.74, 0.08, 0.06, 0, Math.PI, 5)],
  [[-0.5, 0], [0.5, 0], ...arc(0, 0.72, 0.5, 0.28, 0, Math.PI, 12)],
  [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]],
  [[-0.5, 0], [0.5, 0], ...arc(0, 0.88, 0.5, 0.12, 0, Math.PI, 8)],
].map((points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))));

// A winged head, a border and worn lines. No real epitaph is drawn.
function carving(c, w, h) {
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = "#aeb0b2";
  c.lineWidth = 2;
  c.strokeRect(w * 0.09, h * 0.3, w * 0.82, h * 0.5);
  c.strokeRect(w * 0.14, h * 0.33, w * 0.72, h * 0.44);
  c.beginPath();
  c.arc(w / 2, h * 0.15, w * 0.1, 0, 7);
  c.stroke();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(w / 2 + s * w * 0.04, h * 0.145, 3, 0, 7);
    c.fill();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w / 2 + s * w * 0.11, h * (0.15 + i * 0.015)); c.quadraticCurveTo(w / 2 + s * w * 0.24, h * (0.1 + i * 0.02), w / 2 + s * w * (0.31 - i * 0.03), h * (0.19 + i * 0.02)); c.stroke(); }
  }
  for (let i = 0; i < 7; i++) c.fillRect(w * 0.19, h * (0.37 + i * 0.054), w * [0.6, 0.52, 0.62, 0.45, 0.58, 0.5, 0.34][i], 4);
}

// Rows run nearly north at the west side and lean east toward the avenue.
export function stone(i) {
  const [x, y] = headstones[i], r = (k) => random(i, k);
  const lean = Math.min(1, Math.max(0, (x + 2230) / 200)) * 14, small = r(1) < 0.3;
  return {
    x, y, kind: small ? (r(2) < 0.5 ? 1 : 3) : r(2) < 0.66 ? 0 : r(2) < 0.86 ? 1 : 2,
    w: small ? 0.9 + r(3) * 0.4 : 1.5 + r(3) * 0.9, h: small ? 0.9 + r(4) * 0.6 : 1.7 + r(4) * 1.5, t: 0.2 + r(5) * 0.12,
    face: ((180 - lean + (r(6) - 0.5) * 9) * Math.PI) / 180, back: (r(7) - 0.5) * 0.2, side: (r(8) - 0.5) * 0.12,
    color: r(9) < 0.84 ? SLATE[Math.floor(r(10) * SLATE.length)] : PALE[Math.floor(r(10) * PALE.length)],
  };
}

function stones(group, ground) {
  const all = headstones.map((_, i) => stone(i)), map = canvasOf(192, 256, carving);
  const body = new T.MeshLambertMaterial({ color: 0xffffff }), front = new T.MeshLambertMaterial(map ? { map } : { color: 0xffffff });
  const at = new T.Object3D(), tone = new T.Color();
  at.rotation.order = "YXZ";
  outlines.forEach((shape, kind) => {
    const set = all.filter((s) => s.kind === kind), solid = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1 });
    solid.translate(0, 0, -0.5);
    const plate = new T.ShapeGeometry(shape), uv = plate.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 0.5);
    plate.translate(0, 0, 0.53);
    for (const [name, shapeOf, material] of [["stones", solid, body], ["carving", plate, front]]) {
      const m = new T.InstancedMesh(shapeOf, material, set.length);
      set.forEach((s, i) => {
        at.position.set(s.x, ground(s.x, s.y) - 0.35, -s.y);
        at.rotation.set(s.back, s.face + Math.PI / 2, s.side);
        at.scale.set(s.w, s.h + 0.35, s.t);
        at.updateMatrix();
        m.setMatrixAt(i, at.matrix);
        m.setColorAt(i, tone.set(s.color));
      });
      m.name = `Old Burying Ground ${name} ${kind + 1}`;
      m.castShadow = name === "stones";
      m.receiveShadow = true;
      m.computeBoundingSphere();
      group.add(m);
    }
  });
}

// Slabs that lie low are drawn flat on a curb. Taller tombs carry an
// overhanging slab on a granite or brick box.
function tables(ground) {
  const b = batch();
  tombs.forEach(([x, y, l, w, turn, h], i) => {
    const t = (turn * Math.PI) / 180, dir = [Math.cos(t), Math.sin(t)], z = ground(x, y);
    if (h < 1.7) {
      b.block([x, y, z - 0.5], dir, l - 0.3, w - 0.3, h + 0.2, i % 3 ? GRANITE : BRICK);
      b.block([x, y, z + h - 0.3], dir, l, w, 0.3, LIGHT, i % 2 ? 0x8b8c8a : 0x9d9c95);
      return;
    }
    b.block([x, y, z - 0.5], dir, l - 1.1, w - 0.8, h + 0.1, i % 3 === 1 ? BRICK : GRANITE);
    b.block([x, y, z + h - 0.4], dir, l, w, 0.4, LIGHT, 0xa8a69e);
    // Slate tablet let into the top.
    b.block([x + dir[0] * l * 0.12, y + dir[1] * l * 0.12, z + h], dir, l * 0.55, w * 0.72, 0.035, 0x5d6165);
  });
  return b.mesh("Old Burying Ground tombs");
}

export const nearBurying = (x, y) => Math.hypot(x - burying.x, y - burying.y) <= 900;

export function oldBuryingGround(group, x, y, terrain) {
  if (!nearBurying(x, y)) return;
  const ground = (a, c) => terrain.elevationAt(a, c) + LIFT;
  stones(group, ground);
  group.add(tables(ground));
}
