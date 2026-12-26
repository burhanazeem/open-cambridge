// The street view of a car-free Harvard Square (data/car-free-harvard-square.json). The closed
// roadway is raised to the sidewalk and paved. Paving, posts, tables, trees and people are
// illustrations of the idea. They are not a design, and nothing here changes the mapped streets.
import * as T from "three";
import { Batch, curb } from "./ground.js";
import { createActor, poseActor } from "./vehicles.js";
import { CENTER } from "./car-free.js";

export const nearSquare = (x, y, feet = 1000) => Math.hypot(x - CENTER[0], y - CENTER[1]) < feet;
// Keep the selected scenario for the return to Illustrated. Geometry shows
// only the existing streets regardless of the selection or shared link.
export function visiblePlaza(square, plain, x, y) {
  return !plain && square && nearSquare(x, y, 1700) ? square : null;
}
const HEIGHT = 0.4, POST_FT = 6, STEP = 26, CLEAR_EDGE = 7, FIRE_LANE = 10, GATE_FT = 34, LANE_EDGE = 6;

function edges(paving) {
  const out = [];
  for (const poly of paving) for (const r of poly)
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length;
      out.push([r[i] / 10, r[i + 1] / 10, r[j] / 10, r[j + 1] / 10]);
    }
  return out;
}
export function inside(list, x, y) {
  let odd = false;
  for (const [a, b, c, d] of list) if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) odd = !odd;
  return odd;
}
const away = ([a, b, c, d], x, y) => {
  const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a - t * dx, y - b - t * dy);
};

const laneWalls = data => (data.service_lanes || []).flatMap(l => l.line.slice(1).map((p, i) => [...l.line[i], ...p]));

// Same furniture on every visit. The truck and bus lanes stay clear. A 20 ft lane down the middle of each street stays clear for
// emergency vehicles, and so do the openings.
export function furnish(data, blocked = () => false) {
  const lanes = laneWalls(data), half = Math.max(0, ...(data.service_lanes || []).map(l => l.feet / 2));
  const free = (x, y, room) => lanes.every(l => away(l, x, y) > half + room);
  const list = edges(data.paving), gates = data.openings.flatMap(l => l.slice(1).map((p, i) => [...l[i], ...p]));
  const [xs, ys] = [0, 1].map(k => list.map(e => e[k]));
  const items = [], posts = [], people = [];
  let n = 0;
  for (let x = Math.min(...xs); x < Math.max(...xs); x += STEP / 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y += STEP / 2) {
      if (!inside(list, x, y) || blocked(x, y)) continue;
      const edge = Math.min(...list.map(e => away(e, x, y)));
      if (edge < CLEAR_EDGE || gates.some(g => away(g, x, y) < GATE_FT)) continue;
      if (edge <= CLEAR_EDGE + FIRE_LANE && free(x, y, LANE_EDGE) && items.every(i => Math.hypot(i.x - x, i.y - y) >= STEP))
        items.push({ kind: ["tables", "tree", "tables", "bench"][n++ % 4], x, y });
      else if (free(x, y, 3) && items.every(i => Math.hypot(i.x - x, i.y - y) > 7) && people.every(p => Math.hypot(p[0] - x, p[1] - y) > 21))
        people.push([x, y]);
    }
  for (const line of data.openings)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], len = Math.hypot(c - a, d - b);
      for (let s = POST_FT / 2; s < len; s += POST_FT) {
        const post = [a + ((c - a) * s) / len, b + ((d - b) * s) / len];
        if (free(...post, 1)) posts.push(post);
      }
    }
  return { items, posts, people };
}

function instances(group, geometry, spots, color, name) {
  if (!spots.length) return geometry.dispose();
  const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const at = new T.Object3D(), tint = new T.Color();
  spots.forEach(([x, y, h, turn = 0], i) => {
    at.position.set(x, HEIGHT + h, -y);
    at.rotation.y = turn;
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
    mesh.setColorAt(i, tint.set(Array.isArray(color) ? color[i % color.length] : color));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = name;
  group.add(mesh);
}

export function pavePlaza(group, data, mats) {
  const stone = new Batch(mats.walk), edge = new Batch(mats.solid);
  for (const poly of data.paving) stone.plane(poly, HEIGHT, new T.Color(0xffe3cb));
  for (const line of data.openings) curb(edge, line.flat().map(v => v * 10));
  // One slow lane each way for trucks, buses and emergency vehicles, flush with the paving.
  for (const lane of data.service_lanes || []) {
    const strip = (from, to, height, color) => {
      const side = (i, d) => {
        const p = lane.line, a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [p[i][0] - ((b[1] - a[1]) / w) * d, p[i][1] + ((b[0] - a[0]) / w) * d, height];
      };
      for (let i = 1; i < lane.line.length; i++) edge.quad(side(i - 1, from), side(i, from), side(i, to), side(i - 1, to), new T.Color(color));
    };
    const half = lane.feet / 2;
    strip(-half, half, HEIGHT + 0.03, 0x8d8579);
    for (const s of [-1, 1]) strip(s * half - 0.3, s * half + 0.3, HEIGHT + 0.045, 0xcfc6b4);
    for (let i = 2; i + 1 < lane.line.length; i += Math.max(3, Math.round(lane.line.length / 5))) {
      const [[a, b], [c, d]] = [lane.line[i], lane.line[i + 1]], w = Math.hypot(c - a, d - b), u = (c - a) / w, v = (d - b) / w;
      const at = (f, k) => [a + u * f - v * k, b + v * f + u * k, HEIGHT + 0.05];
      edge.quad(at(0, -0.35), at(5, -0.35), at(5, 0.35), at(0, 0.35), new T.Color(0xf4efe2));
      edge.quad(at(4.6, -1.5), at(8.4, 0), at(8.4, 0), at(4.6, 1.5), new T.Color(0xf4efe2));
    }
  }
  stone.mount(group, "Car-free paving");
  edge.mount(group, "Car-free edge");
}

export function furnishPlaza(group, data, buildings) {
  const boxes = buildings.map(b => b.box);
  const blocked = (x, y) => boxes.some(b => x > b[0] - 5 && x < b[2] + 5 && y > b[1] - 5 && y < b[3] + 5 && b[2] - b[0] < 90);
  const { items, posts, people } = furnish(data, blocked), of = kind => items.filter(i => i.kind === kind);
  const tables = of("tables"), benches = of("bench"), planters = of("tree");
  const cloth = [0xc8402f, 0xf0b93a, 0x176e7b, 0xf4ead6];
  instances(group, new T.CylinderGeometry(0.3, 0.36, 3.2, 10), posts.map(p => [...p, 1.6]), 0x2e3b3d, "Posts at the openings");
  instances(group, new T.CylinderGeometry(1.35, 1.35, 0.14, 18), tables.map(t => [t.x, t.y, 2.4]), 0xf2ebdd, "Café tables");
  instances(group, new T.CylinderGeometry(0.1, 0.1, 8.2, 8), tables.map(t => [t.x, t.y, 4.1]), 0x59635f, "Umbrella poles");
  instances(group, new T.ConeGeometry(4.3, 1.7, 8), tables.map(t => [t.x, t.y, 8.3]), cloth, "Umbrellas");
  instances(group, new T.BoxGeometry(1.3, 0.16, 1.3), tables.flatMap(t => [0, 1, 2, 3].map(k =>
    [t.x + 2.5 * Math.cos(k * Math.PI / 2), t.y + 2.5 * Math.sin(k * Math.PI / 2), 1.5])), 0x3e7f78, "Chair seats");
  instances(group, new T.BoxGeometry(1.1, 1.45, 1.1), tables.flatMap(t => [0, 1, 2, 3].map(k =>
    [t.x + 2.5 * Math.cos(k * Math.PI / 2), t.y + 2.5 * Math.sin(k * Math.PI / 2), 0.72])), 0x2f5f5b, "Chair legs");
  instances(group, new T.BoxGeometry(7, 0.35, 1.8), benches.map(b => [b.x, b.y, 1.5, b.x % 3]), 0xa8743f, "Benches");
  instances(group, new T.BoxGeometry(5.6, 1.35, 1.3), benches.map(b => [b.x, b.y, 0.67, b.x % 3]), 0x8f8a80, "Bench bases");
  instances(group, new T.CylinderGeometry(3.4, 3.1, 1.7, 18), planters.map(p => [p.x, p.y, 0.85]), 0xb8a78e, "Planters");
  instances(group, new T.CylinderGeometry(3.05, 3.05, 0.1, 18), planters.map(p => [p.x, p.y, 1.72]), 0x4f7a3a, "Planting");
  people.slice(0, 40).forEach(([x, y], i) =>
    group.add(poseActor(createActor("ped", "square-" + i), { x, y, heading: i * 2.4, elevation: HEIGHT }, (i * 0.37) % 1)));
  // One delivery truck and one bus on their way through.
  for (const [toward, kind, share] of [["southbound", "truck", 0.46], ["northbound", "bus", 0.62]]) {
    const line = data.service_lanes?.find(l => l.toward === toward)?.line;
    if (!line) continue;
    const i = Math.min(line.length - 2, Math.round(line.length * share)), [[a, b], [c, d]] = [line[i], line[i + 1]];
    group.add(poseActor(createActor(kind, "square-" + kind), { x: (a + c) / 2, y: (b + d) / 2, dx: c - a, dy: d - b, elevation: HEIGHT }));
  }
  return planters.map(p => [p.x, p.y]);
}
