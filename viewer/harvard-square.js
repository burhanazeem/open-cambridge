// Harvard Square in the Illustrated walk. Sources, dates and limits are in walk/HARVARD-SQUARE.md.
// The snapshot gives several buildings here the height of a taller neighbor on the same lot and
// files the brick plaza under open land. This layer redraws those pieces from City drawings and
// photographs. Geometry view, the parcel records and every measurement keep the City's own data.
import * as T from "three";
import earcut from "earcut";
import paving from "../walk/harvard-square.json";
import { nearHarvard, squareBuilding, specHeight, dark } from "./harvard-square-data.mjs";
import { finish } from "./frontage.js";
import { storefront } from "./shop.js";
import { createActor, poseActor } from "./vehicles.js";
export { yieldTraffic } from "./harvard-square-now.js";
import { bankSign, construction, insideSite, lehmanHall, parkTraffic, patch } from "./harvard-square-now.js";

// Only the wall material changes. The mapped shapes stay as they are. The Yard halls are brick in the 2019 aerial view.
const finishes = { 7623: ["318-20", "brick"], 7604: ["318-21", "brick"], 16992: ["345-5", "brick"], 7603: ["345-3", "brick"], 16976: ["357-3", "stone"], 16977: ["357-11", "stone"] };
const KIOSK = { row: 945, id: "357-1" }, PAVILION = { row: 932, id: "999-878" };

// The mapped fences and walls on the island predate the present plaza project.
export function oldPlaza(id, kind, path) {
  const x = path[0] / 10, y = path[1] / 10;
  return x > -1945 && x < -1800 && y > -1712 && y < -1640;
}

// Consecutive walls that turn less than 25 degrees make one front, so a round corner is one front.
export function fronts(ring) {
  const points = [];
  for (let i = 0; i < ring.length; i += 2) points.push([ring[i] / 10, ring[i + 1] / 10]);
  let area = 0;
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    area += x * v - u * y;
  });
  if (area < 0) points.reverse();
  const walls = points.map((a, i) => {
    const b = points[(i + 1) % points.length], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, b, w, dx: (b[0] - a[0]) / w, dy: (b[1] - a[1]) / w };
  }).filter(e => e.w > 0.05);
  const turns = (p, q) => p.dx * q.dx + p.dy * q.dy < 0.906;
  const start = Math.max(0, walls.findIndex((e, i) => turns(walls.at(i - 1), e)));
  const out = [];
  for (let i = 0; i < walls.length; i++) {
    const e = walls[(start + i) % walls.length];
    if (!out.length || turns(out.at(-1).at(-1), e)) out.push([]);
    out.at(-1).push(e);
  }
  return out;
}

function kit(group, mats) {
  const boxes = [], panes = [], walls = new Map();
  const box = (row, x, y, h, nx, ny, w, tall, deep, color) => boxes.push([row, x, y, h, nx, ny, w, tall, deep, color]);
  const pane = (row, x, y, h, nx, ny, w, tall, color) => panes.push([row, x, y, h, nx, ny, w, tall, 1, color]);
  function quad(row, key, points, uv, color) {
    if (!walls.has(key)) walls.set(key, { xyz: [], uv: [], rgb: [], rows: [] });
    const m = walls.get(key), c = new T.Color(color);
    for (const i of points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      const [x, y, h] = points[i];
      m.xyz.push(x, h, -y);
      m.uv.push(...uv[i]);
      m.rgb.push(c.r, c.g, c.b);
    }
    for (let i = 2; i < points.length; i++) m.rows.push(row);
  }
  function flush() {
    for (const [key, m] of walls) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(m.xyz, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(m.uv, 2));
      g.setAttribute("color", new T.Float32BufferAttribute(m.rgb, 3));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, mats[key].mat);
      mesh.userData.rows = new Uint32Array(m.rows);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = "Harvard Square walls";
      group.add(mesh);
    }
    for (const [items, glass] of [[boxes, false], [panes, true]]) {
      if (!items.length) continue;
      const mesh = new T.InstancedMesh(glass ? new T.PlaneGeometry() : new T.BoxGeometry(),
        finish(glass ? mats.glass.mat : mats.solid.mat), items.length);
      const m = new T.Matrix4(), c = new T.Color(), pale = new T.Color("#eaf1f2");
      mesh.userData.instances = new Uint32Array(items.map((item, i) => {
        const [row, x, y, h, nx, ny, w, tall, deep, color] = item;
        m.set(-ny * w, 0, nx * deep, x, 0, tall, 0, h, -nx * w, 0, -ny * deep, -y, 0, 0, 0, 1);
        mesh.setMatrixAt(i, m);
        c.set(color);
        mesh.setColorAt(i, glass ? c.lerp(pale, 0.62) : c);
        return row;
      }));
      mesh.castShadow = !glass;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.name = glass ? "Harvard Square glass" : "Harvard Square trim";
      group.add(mesh);
    }
  }
  return { box, pane, quad, flush };
}

// One continuous front. s runs left to right as seen from the street.
function wallFront(k, row, walls) {
  const length = walls.reduce((sum, e) => sum + e.w, 0);
  function at(s) {
    let left = s;
    for (const e of walls) {
      if (left <= e.w || e === walls.at(-1)) return { x: e.a[0] + e.dx * left, y: e.a[1] + e.dy * left, nx: e.dy, ny: -e.dx };
      left -= e.w;
    }
  }
  const place = (s, a, deep) => {
    const p = at(s);
    return [p.x + p.nx * deep - p.ny * a, p.y + p.ny * deep + p.nx * a, p.nx, p.ny];
  };
  const box = (s, a, h, deep, w, tall, thick, color) => {
    const [x, y, nx, ny] = place(s, a, deep);
    k.box(row, x, y, h, nx, ny, w, tall, thick, color);
  };
  const pane = (s, a, h, deep, w, tall, color = "#2c3a45") => {
    const [x, y, nx, ny] = place(s, a, deep);
    k.pane(row, x, y, h, nx, ny, w, tall, color);
  };
  function band(h, tall, deep, color, from = 0, to = length) {
    let s = 0;
    for (const e of walls) {
      const a = Math.max(from, s), b = Math.min(to, s + e.w);
      if (b - a > 0.05) box((a + b) / 2, 0, h, deep / 2, b - a + (walls.length > 1 ? deep * 0.3 : 0), tall, deep, color);
      s += e.w;
    }
  }
  function sheet(key, low, high, color, inset = 0, lean = 0) {
    let s = 0;
    for (const e of walls) {
      const p = ([x, y], h, d) => [x - e.dy * d, y + e.dx * d, h];
      k.quad(row, key, [p(e.a, low, inset), p(e.b, low, inset), p(e.b, high, inset + lean), p(e.a, high, inset + lean)],
        [[s / 8, low / 8], [(s + e.w) / 8, low / 8], [(s + e.w) / 8, high / 8], [s / 8, high / 8]], color);
      s += e.w;
    }
  }
  return { length, at, box, pane, band, sheet };
}

function sash(f, s, low, feet, look, o = {}) {
  const w = o.w || 3.8, h = Math.min(o.h || 6.4, feet - 2.6), z = low + feet / 2 + 0.1, frame = o.frame || "#f2ede1";
  f.pane(s, 0, z, 0.1, w, h);
  for (const t of [-1, 1]) {
    f.box(s, t * w / 2, z, 0.14, 0.26, h + 0.26, 0.28, frame);
    f.box(s, 0, z + t * h / 2, 0.14, w, 0.24, 0.28, frame);
  }
  f.box(s, 0, z, 0.13, w, 0.17, 0.2, frame);
  for (const a of o.pair ? [-w / 6, w / 6] : [0]) f.box(s, a, z, 0.12, 0.13, h, 0.15, frame);
  f.box(s, 0, z - h / 2 - 0.3, 0.2, w + 0.9, 0.34, 0.5, look.trim);
  f.box(s, 0, z + h / 2 + 0.5, 0.12, w + 0.9, 0.76, 0.26, look.trim);
  f.box(s, 0, z + h / 2 + 0.56, 0.17, 0.62, 0.98, 0.34, look.trim);
}

function dress(f, look, seed, street) {
  const L = f.length, total = look.floors.reduce((sum, x) => sum + x[0], 0);
  const wall = look.solid ? "solid" : "brick";
  f.sheet(wall, look.stone || 0, total + (look.mansard ? 0 : look.parapet || 0), look.wall);
  if (look.stone) f.sheet("solid", 0, look.stone, look.trim);
  if (L < 4) return;
  let low = 0;
  look.floors.forEach(([feet, kind, o], level) => {
    const n = Math.max(1, Math.round(L / (look.bay || (o?.pair ? 11 : 8.6)))), slot = L / n;
    const each = draw => { for (let i = 0; i < n; i++) draw((i + 0.5) * slot, i); };
    if ((kind === "shop" || kind === "arcade" || kind === "bank") && !street) kind = "sash";
    if (kind === "shop") {
      const bays = Math.max(1, Math.round(L / 12)), width = L / bays;
      if (width >= 7) for (let i = 0; i < bays; i++) {
        const s = (i + 0.5) * width;
        storefront({ width: Math.min(15, width) - 0.05, height: Math.min(13.2, feet - 0.8), year: 1920, kind: "brick",
          accent: look.accent || ["#2f4a3a", "#5a2f2b", "#2d3a4a", "#4a4238"][(seed + (i >> 1)) % 4], seed: seed + i * 71, door: i % 3 === 1 || bays < 3 },
          (a, h, z, w, tall, deep, c) => f.box(s, a, h + 0.38, z, w, tall, deep, c),
          (a, h, z, w, tall, c) => f.pane(s, a, h + 0.38, z, w, tall, c));
      }
      f.band(low + feet - 0.35, 0.7, 0.7, look.trim);
    } else if (kind === "arcade") {
      // Tall shop windows between limestone piers.
      const bays = Math.max(1, Math.round(L / 11.5)), width = L / bays;
      for (let i = 0; i < bays; i++) {
        const s = (i + 0.5) * width, w = width - 3;
        f.pane(s, 0, 6.3, 0.08, w, 9.4, "#3a3a35");
        f.box(s, 0, 1.2, 0.2, w, 1.1, 0.4, "#5b5750");
        for (const a of [-w / 2, -w / 6, w / 6, w / 2]) f.box(s, a, 6.3, 0.15, 0.24, 9.4, 0.3, dark);
        for (const h of [1.8, 8.6, 11]) f.box(s, 0, h, 0.15, w, 0.24, 0.3, dark);
        f.box(s, 0, 11.6, 0.14, 1, 1.5, 0.42, look.trim);
      }
      for (const h of [3, 5.4, 7.8, 10.2]) f.band(h, 0.09, 0.03, "#b7ab92");
      f.band(13.2, 1, 0.9, look.trim);
    } else if (kind === "bank") {
      const bays = Math.max(1, Math.round(L / 20)), width = L / bays;
      for (let i = 0; i < bays; i++) {
        const s = (i + 0.5) * width, w = width - 6;
        f.pane(s, 0, 9.6, 0.1, w, 16.5, "#33434f");
        for (let j = 0; j <= 4; j++) f.box(s, w * (j / 4 - 0.5), 9.6, 0.2, 0.3, 16.5, 0.4, dark);
        for (const h of [1.2, 8.6, 13.4, 17.8]) f.box(s, 0, h, 0.2, w, h === 8.6 ? 1.6 : 0.3, 0.42, dark);
        f.box(s, 0, 18.9, 0.2, w + 1.4, 1.1, 0.5, "#e6decc");
      }
      for (let h = 3; h < 18; h += 2.6) f.band(h, 0.1, 0.03, "#b3a992");
      f.band(21.4, 0.5, 0.5, "#e6decc");
      f.band(23.6, 0.9, 1.1, "#e6decc");
    } else if (kind === "grid") {
      f.band(low + feet / 2, feet, 0.05, look.trim);
      const bays = Math.max(2, Math.round(L / 5.4)), width = L / bays;
      for (let i = 0; i < bays; i++) f.pane((i + 0.5) * width, 0, low + feet * 0.56, 0.09, width - 0.9, feet * 0.62);
      for (let i = 0; i <= bays; i++) f.box(Math.min(L - 0.3, Math.max(0.3, i * width)), 0, low + feet / 2, 0.35, 0.62, feet, 0.7, look.trim);
      f.band(low + 0.4, 0.9, 0.8, look.trim);
    } else if (kind === "sash" && !o?.blank) {
      each(s => sash(f, s, low, feet, look, o));
      if (level) f.band(low + 0.1, 0.3, 0.22, look.trim);
    } else if (kind === "band") f.band(low + 0.2, 0.7, 0.5, look.trim);
    low += feet;
  });
  if (look.piers && street) {
    const n = Math.max(1, Math.round(L / look.piers));
    for (let i = 0; i <= n; i++)
      f.box(Math.min(L - 0.8, Math.max(0.8, (i * L) / n)), 0, (total + look.floors[0][0]) / 2, 0.16, 1.5, total - look.floors[0][0], 0.32, look.trim);
  }
  if (look.quoins)
    for (let h = (look.stone || look.floors[0][0]) + 0.8, i = 0; h < total - 1.4; h += 1.5, i++)
      for (const s of [0.9, L - 0.9]) f.box(s, 0, h, 0.1, i % 2 ? 1.8 : 1.2, 1.36, 0.24, look.trim);
  if (look.mansard) {
    f.band(total + 0.3, 0.8, 1.1, look.trim);
    f.sheet("shingle", total + 0.6, total + look.mansard - 1, "#6d7076", 0.2, 6);
    const n = Math.max(1, Math.round(L / 11));
    for (const level of [0, 1]) for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * L) / n, h = total + 5 + level * 8.4, back = -1.6 - level * 2.7;
      f.box(s, 0, h, back, 4.4, 6, 3.4, "#4b4d52");
      f.pane(s, 0, h - 0.2, back + 1.74, 2.7, 4.4);
      for (const t of [-1, 1]) f.box(s, t * 1.5, h - 0.2, back + 1.72, 0.34, 4.8, 0.2, "#d8d0c0");
      f.box(s, 0, h + 3.1, back + 0.3, 5, 0.5, 3.8, "#3b3d42");
    }
    f.band(total + look.mansard - 0.6, 0.7, 0.4, "#3b3d42");
  } else if (look.cornice && street) {
    for (const [up, tall, deep] of [[-1.6, 0.6, 0.6], [-0.7, 0.8, 1.3], [0.1, 0.7, 2]]) f.band(total + up, tall, deep, look.cornice);
    for (let s = 1; s < L; s += 1.9) f.box(s, 0, total - 1.05, 0.7, 0.55, 0.55, 0.9, look.cornice);
  }
  f.band(total + (look.mansard || look.parapet || 0) + 0.1, 0.35, 0.5, look.trim);
}

// The portico, balcony window and clock gable on the Coop's Massachusetts Avenue front.
function coopFront(f, row, k, look) {
  const L = f.length, c = L / 2, white = look.trim, w = L * 0.6;
  f.pane(c, 0, 8.4, 0.06, w - 1, 15.6, "#26292b");
  for (const a of [-0.32, -0.11, 0.11, 0.32]) f.box(c, a * w, 5, 0.16, 0.2, 9.4, 0.3, "#54422f");
  f.box(c, 0, 9.8, 0.16, w - 1, 0.5, 0.3, "#54422f");
  for (const t of [-1, 1]) {
    f.box(c, t * (w / 2 + 0.4), 8.4, 1.1, 2.3, 16, 2.2, white);
    for (const h of [0.9, 15.6]) f.box(c, t * w * 0.17, h, 1.2, 2.4, 0.7, 2.4, white);
    for (let i = 0; i < 5; i++) f.box(c, t * w * 0.17 + (i - 2) * 0.34, 8.2, 1.2, 0.26, 14.2, 1.7 - Math.abs(i - 2) * 0.34, white);
    f.pane(c, t * (L / 2 - 3), 5.6, 0.1, 3.4, 6.4);
    f.box(c, t * (L / 2 - 3), 2.2, 0.2, 4.2, 0.4, 0.5, white);
  }
  f.box(c, 0, 17.6, 1.1, w + 3, 2.6, 2.4, white);
  f.box(c, 0, 19.3, 1.4, w + 4.4, 0.7, 3, white);
  f.band(20.6, 1, 0.8, white);
  f.box(c, 0, 22.6, 1.4, 6, 0.4, 2.4, dark);
  for (let i = 0; i <= 12; i++) f.box(c, i / 2 - 3, 23.9, 2.4, 0.09, 2.4, 0.09, dark);
  f.box(c, 0, 25.1, 2.4, 6.1, 0.14, 0.16, dark);
  const eave = 42, rise = 8.6, half = L / 2;
  for (let i = 0; i < 22; i++) {
    const a = (i + 0.5) / 22 - 0.5, tall = rise * (1 - 2 * Math.abs(a));
    f.box(c, a * L, eave + tall / 2, -0.4, L / 22 + 0.02, tall, 1, look.wall);
    f.box(c, a * L, eave + tall, 0.5, L / 22 + 0.1, 0.9, 1.6, white);
  }
  f.band(eave, 0.9, 1.3, white);
  for (let i = 0; i < 12; i++) f.box(c, 1.5 * Math.cos(i * Math.PI / 6), eave + 3.6 + 1.5 * Math.sin(i * Math.PI / 6), 0.3, 0.75, 0.75, 0.5, white);
  f.box(c, 0, eave + 3.6, 0.2, 2.5, 2.5, 0.4, "#f7f4ea");
  f.box(c, 0, eave + 4.2, 0.45, 0.14, 1.1, 0.1, dark);
  f.box(c, 0.35, eave + 3.6, 0.45, 0.8, 0.14, 0.1, dark);
}

const pointIn = (rings, x, y) => {
  let odd = false;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const a = r[i] / 10, b = r[i + 1] / 10, c = r[j] / 10, d = r[j + 1] / 10;
    if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) odd = !odd;
  }
  return odd;
};

function erect(k, b, spec, rows) {
  const row = b[4], beside = rows.filter(o => o !== b && o[2] === "BLDG" && o.box[0] < b.box[2] + 14 && o.box[2] > b.box[0] - 14 && o.box[1] < b.box[3] + 14 && o.box[3] > b.box[1] - 14);
  const height = specHeight(spec) + (spec.mansard ? 0 : spec.parapet || 0);
  for (const poly of b[3]) {
    for (const ring of poly) for (const run of fronts(ring)) {
      const looks = [];
      for (const e of run) {
        const look = spec.part?.((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2) || spec;
        if (looks.at(-1)?.look.floors !== look.floors) looks.push({ look, walls: [] });
        looks.at(-1).walls.push(e);
      }
      for (const { look, walls } of looks) {
        const f = wallFront(k, row, walls), p = f.at(f.length / 2);
        const open = feet => !beside.some(o => o[3].some(q => pointIn(q, p.x + p.nx * feet, p.y + p.ny * feet)));
        const clear = open(3) && open(12), style = look === spec ? spec : { ...look, accent: look.accent || "#30363a" };
        if (!clear) { f.sheet(style.solid ? "solid" : "brick", 0, height, style.wall); continue; }
        const toMassAve = row === 16995 && p.nx > 0.8;
        dress(f, style, row, open(26));
        if (toMassAve) coopFront(f, row, k, spec);
      }
    }
    const flat = [], holes = [];
    for (const r of poly) {
      if (flat.length) holes.push(flat.length / 2);
      flat.push(...r.map(v => v / 10));
    }
    const ix = earcut(flat, holes), top = height - (spec.mansard ? 1 : spec.parapet || 0) + 0.4;
    for (let i = 0; i < ix.length; i += 3) {
      const tri = [0, 1, 2].map(j => [flat[ix[i + j] * 2], flat[ix[i + j] * 2 + 1], top]);
      k.quad(row, "solid", tri, [[0, 0], [1, 0], [1, 1]], "#6c6f72");
    }
    // A few plain rooftop units, well inside the edge.
    const [w, s, e, n] = b.box, turn = [Math.cos(row), Math.sin(row)];
    for (let i = 0; i < 9; i++) {
      const px = w + (e - w) * (0.18 + ((i * 0.618) % 0.66)), py = s + (n - s) * (0.18 + ((i * 0.377) % 0.66)), high = 3 + (i % 3) * 2;
      if ([[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].every(([u, v]) => pointIn(poly, px + u, py + v)))
        k.box(row, px, py, top + high / 2, ...turn, 7 + (i % 4) * 2.4, high, 6 + (i % 2) * 5, i % 2 ? "#8d9192" : "#a4a49e");
    }
  }
}

// The set-back copper-roofed floor on the middle of the Abbot block.
const PENTHOUSE = [-21330, -17240, -21860, -17360, -21990, -17900, -21450, -18330, -21060, -17760];
function penthouse(k, row) {
  const ring = PENTHOUSE, shape = [];
  for (let i = 0; i < ring.length; i += 2) shape.push([ring[i] / 10, ring[i + 1] / 10]);
  const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length, cy = shape.reduce((s, p) => s + p[1], 0) / shape.length;
  for (const run of fronts(ring)) {
    const f = wallFront(k, row, run);
    f.sheet("solid", 48, 60, "#5a5d60");
    const n = Math.round(f.length / 5);
    for (let i = 0; i < n; i++) f.pane((i + 0.5) * f.length / n, 0, 54.6, 0.1, f.length / n - 0.6, 8.4);
    f.band(60, 0.9, 1.8, "#a4613f");
    for (const e of run) k.quad(row, "solid", [[...e.a, 60.4], [...e.b, 60.4], [e.b[0] + (cx - e.b[0]) * 0.4, e.b[1] + (cy - e.b[1]) * 0.4, 65.5], [e.a[0] + (cx - e.a[0]) * 0.4, e.a[1] + (cy - e.a[1]) * 0.4, 65.5]], [[0, 0], [1, 0], [1, 1], [0, 1]], "#b06a45");
  }
  const cap = shape.map(p => [p[0] + (cx - p[0]) * 0.4, p[1] + (cy - p[1]) * 0.4, 65.5]);
  for (let i = 1; i + 1 < cap.length; i++) k.quad(row, "solid", [cap[0], cap[i], cap[i + 1]], [[0, 0], [1, 0], [1, 1]], "#a4613f");
}

// ---- the plaza. Plan feet: right of and up from the kiosk's center on the 2019 site plan (page 27).
const O = [-1872.3, -1612.8], UP = [0.341, 0.94];
export const plan = (u, v) => [O[0] + u * UP[1] + v * UP[0], O[1] - u * UP[0] + v * UP[1]];
export const planters = [
  { edge: [[-17, 80], [-9, 50], [2, 30], [-4, 30], [-15, 52]], trees: [] },
  { edge: [[22, 23], [40, -2], [36, -4], [19, 19]], trees: [[29, 10]] },
  { edge: [[40, -14], [57, -20], [80, -46], [81, -50], [74, -48], [55, -30], [40, -22]], trees: [[50, -22], [62, -33], [74, -46]] },
];

function brickPaving() {
  const c = document.createElement("canvas"), n = 256, g = (c.width = c.height = n, c.getContext("2d"));
  g.fillStyle = "#8d6a5c";
  g.fillRect(0, 0, n, n);
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
    const v = rand();
    g.fillStyle = `rgb(${150 + v * 42},${82 + v * 30},${66 + v * 22})`;
    g.fillRect(x * 32 + (y % 2 ? 16 : 0) + 1, y * 16 + 1, 30, 14);
    if (y % 2 && x === 7) g.fillRect(1 - 16, y * 16 + 1, 30, 14);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}
let brickMat;
// idea: the car-free view, which shows the plaza finished. Today's crossing is temporary asphalt.
export function paveSquare(group, x, y, idea = false) {
  if (!nearHarvard(x, y)) return;
  if (!brickMat) {
    brickMat = new T.MeshLambertMaterial({ map: brickPaving(), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    brickMat.userData.shared = true;
  }
  const xyz = [], uv = [], ix = [];
  for (const [polys, h] of [[paving.brick, 0.405], [idea ? paving.crossing : [], 0.03]]) for (const poly of polys) {
    const flat = [], holes = [], base = xyz.length / 3;
    for (const r of poly) {
      if (flat.length) holes.push(flat.length / 2);
      flat.push(...r);
    }
    for (let i = 0; i < flat.length; i += 2) {
      xyz.push(flat[i] / 10, h, -flat[i + 1] / 10);
      uv.push(flat[i] / 53, flat[i + 1] / 53);
    }
    for (const i of earcut(flat, holes)) ix.push(base + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, brickMat);
  mesh.name = "Brick paving at Harvard Square";
  mesh.receiveShadow = true;
  group.add(mesh);
}

// A turned part: a lathe profile of [radius, height] pairs.
function lathe(group, x, y, profile, color, row, sides = 24) {
  const m = new T.Mesh(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), sides), new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
  m.position.set(x, 0.4, -y);
  m.castShadow = m.receiveShadow = true;
  if (row) m.userData.landmarkRow = row;
  group.add(m);
}

// Raised seams across the kiosk's gray metal roof.
function ribs() {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  [c.width, c.height] = [1024, 4];
  g.fillStyle = "#85888a";
  g.fillRect(0, 0, 1024, 4);
  for (let x = 0; x < 1024; x += 32) {
    g.fillStyle = "#5f6264";
    g.fillRect(x, 0, 5, 4);
    g.fillStyle = "#9da0a1";
    g.fillRect(x + 5, 0, 3, 4);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

// The kiosk: four pairs of brick and limestone piers under crossing vaults, dark at the edges and gray above in the 2025 and 2026 photographs. Bay spacing and
// roof curves follow the detailed study in tour/harvard.mjs, converted from meters.
function kiosk(group, k) {
  const row = KIOSK.row, M = 3.2808, ground = 0.4;
  const west = [-UP[1], UP[0]], south = [-UP[0], -UP[1]];
  // a runs south along the building, d west across it, both in meters.
  const spot = (a, d) => [O[0] + (south[0] * a + west[0] * d) * M, O[1] + (south[1] * a + west[1] * d) * M];
  const box = (a, h, d, w, tall, deep, color) => k.box(row, ...spot(a, d), h * M + ground, ...west, w * M, tall * M, deep * M, color);
  const piers = [-5.46, -0.92, 1.82, 5.46], deep = 2.31;
  for (const a of piers) for (const d of [-deep, deep]) {
    box(a, 0.25, d, 0.44, 0.5, 0.44, "#8d8579");
    for (let i = 0; i < 5; i++) {
      box(a, 0.61 + i * 0.45, d, 0.42, 0.22, 0.42, "#e2d6bd");
      box(a, 0.83 + i * 0.45, d, 0.39, 0.23, 0.39, "#7b3b2c");
    }
    box(a, 2.8, d, 0.55, 0.16, 0.55, "#e2d6bd");
    box(a, 2.88, d * 1.42, 0.18, 0.17, 2.2, "#33302f");
  }
  const wall = (a, w, d, side, apron) => {
    const n = side > 0 ? west : west.map(v => -v);
    if (apron) {
      box(a, 0.6, d, w, 1.2, 0.3, "#8a4636");
      box(a, 1.24, d, w, 0.12, 0.38, "#e2d6bd");
    }
    const low = apron ? 1.3 : 0.1;
    k.pane(row, ...spot(a, d + side * 0.05), (low + 2.7) / 2 * M + ground, ...n, w * M, (2.7 - low) * M, "#3a4348");
    const bays = Math.max(2, Math.round(w / 0.95));
    for (let i = 0; i <= bays; i++) box(a + w * (i / bays - 0.5), (low + 2.7) / 2, d, 0.07, 2.7 - low, 0.13, "#26282a");
    for (const h of [low, 2.7]) box(a, h, d, w, 0.1, 0.14, "#26282a");
  };
  for (let i = 0; i < 3; i++) {
    const a = (piers[i] + piers[i + 1]) / 2, w = piers[i + 1] - piers[i] - 0.38;
    wall(a, w, deep, 1, false);
    wall(a, w, -deep, -1, i !== 1);
  }
  for (const s of [-1, 1]) {
    box(s * 5.46, 0.6, 0, 0.28, 1.2, 4.24, "#8a4636");
    box(s * 5.46, 1.24, 0, 0.36, 0.12, 4.24, "#e2d6bd");
    const n = south.map(v => v * s);
    k.pane(row, ...spot(s * 5.5, 0), 2.05 * M + ground, ...n, 4.24 * M, 1.6 * M, "#3a4348");
    for (let i = 0; i <= 5; i++) box(s * 5.46, 2.05, -2.1 + i * 0.84, 0.13, 1.6, 0.07, "#26282a");
  }
  // Roof. The long vault runs the length of the building and a short one crosses at the doors.
  const roof = new T.Group(), metal = new T.MeshLambertMaterial({ map: ribs(), side: T.DoubleSide }), under = new T.MeshLambertMaterial({ color: 0xcdb892, side: T.DoubleSide });
  const long = d => 3.6 - 0.55 * (d / 4.57) ** 2, cross = a => 3.85 - 0.8 * ((a - 0.45) / 1.45) ** 2;
  for (const [lift, mat] of [[0, metal], [-0.09, under]]) {
    const g = new T.PlaneGeometry(1, 1, 128, 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * 13.76, d = p.getY(i) * 9.4;
      const x = Math.min(4.57, Math.max(-4.57, d)), [e, n] = spot(a, d);
      const h = Math.max(long(x), Math.abs(a - 0.45) < 1.6 && Math.abs(d) > 1.2 ? cross(a) : 0);
      p.setXYZ(i, e, (h + lift) * M + ground, -n);
    }
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, mat);
    mesh.userData.landmarkRow = row;
    mesh.castShadow = mesh.receiveShadow = true;
    roof.add(mesh);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 128; i++) {
      const a = -6.88 + 13.76 * (i + 0.5) / 128, h = Math.max(long(4.57), Math.abs(a - 0.45) < 1.45 ? cross(a) : 0);
      box(a, h - 0.12, s * 4.7, 0.13, 0.24, 0.12, "#39302b");
    }
    for (let i = 0; i < 28; i++) {
      const d = -4.7 + 9.4 * (i + 0.5) / 28;
      box(s * 6.9, long(Math.min(4.57, Math.max(-4.57, d))) - 0.12, d, 0.12, 0.26, 0.36, "#39302b");
    }
  }
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = 1024;
  c.height = 300;
  g.fillStyle = "#23211f";
  g.beginPath();
  g.moveTo(0, 300);
  g.quadraticCurveTo(512, -270, 1024, 300);
  g.fill();
  g.fillStyle = "#f3ead6";
  g.textAlign = "center";
  g.font = "bold 84px Arial";
  [..."HARVARD"].forEach((t, i) => {
    g.save();
    g.translate(512 + (i - 3) * 86, 142 + (i - 3) ** 2 * 9);
    g.rotate((i - 3) * 0.13);
    g.fillText(t, 0, 0);
    g.restore();
  });
  g.fillText("SQUARE", 512, 262);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(new T.PlaneGeometry(2.85 * M, 0.84 * M), new T.MeshLambertMaterial({ map, alphaTest: 0.4, emissive: 0xa01c12, emissiveMap: map }));
  const [e, n] = spot(0.45, 4.8);
  sign.position.set(e, 3.4 * M + ground, -n);
  sign.rotation.y = Math.atan2(west[0], -west[1]);
  sign.userData.landmarkRow = row;
  roof.add(sign);
  group.add(roof);
}

// The round stone-based pavilion beside the station entrance.
function pavilion(group, k) {
  const { row } = PAVILION, x = -1906.3, y = -1657, turn = i => (i + 0.5) * Math.PI / 4;
  lathe(group, x, y, [[0, 0], [5, 0], [5, 2.6], [4.7, 2.9], [0, 2.9]], 0xb9ad98, row, 8);
  for (let i = 0; i < 8; i++) {
    const a = turn(i), b = i * Math.PI / 4;
    k.box(row, x + 4.4 * Math.cos(b), y + 4.4 * Math.sin(b), 6, Math.cos(b), Math.sin(b), 0.8, 6.4, 0.8, "#cfc4ae");
    k.pane(row, x + 4.1 * Math.cos(a), y + 4.1 * Math.sin(a), 6.2, Math.cos(a), Math.sin(a), 2.7, 5.4, "#4a5558");
    k.box(row, x + 4.1 * Math.cos(a), y + 4.1 * Math.sin(a), 3.6, Math.cos(a), Math.sin(a), 2.9, 0.5, 0.3, "#8a7a5c");
  }
  lathe(group, x, y, [[0, 8.8], [7.9, 8.9], [8.2, 9.3], [8.2, 10], [7.7, 10.3], [5.2, 11]], 0x8f846c, row, 32);
  lathe(group, x, y, [[5.2, 11], [5.2, 12.2], [4.9, 12.7], [3.7, 14.2], [1.9, 15.3], [0.5, 15.8], [0.35, 17], [0.12, 17.4], [0.08, 23]], 0x57594c, row, 32);
}

function entrance(group, k) {
  // Station entrance: a glass shelter on posts, on the footprint in the 2019 site plan.
  const c = plan(27, -69), across = [UP[1], -UP[0]], half = [11.2, 14];
  const spot = (u, v) => plan(27 + u, -69 + v);
  const box = (u, v, h, w, tall, deep, color) => k.box(0, ...spot(u, v), h, ...UP, w, tall, deep, color);
  box(0, 0, 0.5, 22.4, 0.3, 28, "#4a4a48");
  for (const u of [-1, 0, 1]) for (const v of [-1, -0.33, 0.33, 1]) if (u || Math.abs(v) === 1) box(u * half[0], v * half[1], 5.6, 0.5, 10.4, 0.5, "#343a3d");
  for (const s of [-1, 1]) {
    for (const u of [-0.5, 0.5]) k.pane(0, ...spot(u * half[0], s * half[1]), 5.4, ...UP.map(v => v * s), half[0] - 0.6, 8.6, "#6d7f86");
    if (s > 0) for (const v of [-0.67, 0, 0.67]) k.pane(0, ...spot(half[0], v * half[1]), 5.4, ...across, half[1] * 0.64, 8.6, "#6d7f86");
    box(0, s * 14.6, 10.9, 24.6, 1.1, 0.3, "#a83229");
    box(s * 12.2, 0, 10.9, 0.3, 1.1, 29.4, "#a83229");
  }
  for (let i = -3; i <= 3; i++) box(i * 3.8, 0, 11.5, 0.3, 0.3, 29, "#4a5154");
  const slab = new T.Mesh(new T.BoxGeometry(24.2, 0.16, 29.2), new T.MeshLambertMaterial({ color: 0x93aab2, transparent: true, opacity: 0.62 }));
  slab.position.set(c[0], 11.35, -c[1]);
  slab.rotation.y = Math.atan2(UP[1], UP[0]) - Math.PI / 2;
  group.add(slab);
  // Stairs going down, seen from the entrance.
  for (let i = 0; i < 7; i++) box(-7 + i * 2, 0, 0.68, 1.2, 0.06, 20, i % 2 ? "#2f2f2f" : "#777570");
  for (const v of [-10.4, 10.4]) box(-2, v, 3.1, 17, 0.14, 0.14, "#b9bec0");
}

function furniture(group, k, idea) {
  patch(group, plan, [[-17, -27], [17, -27], [17, 27], [-17, 27]], 0.41, idea ? 0x9a6a58 : 0x5b5c5d);
  if (!idea) return construction(group, k, plan, planters);
  // Planting beds behind granite seat walls.
  const soil = [];
  for (const { edge } of planters) {
    const p = edge.map(q => plan(...q)), mid = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], w = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / w, ny = -(b[0] - a[0]) / w;
      k.box(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.15, nx, ny, w + 1.1, 1.5, 1.2, "#b9b6ae");
      k.box(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.98, nx, ny, w + 1.3, 0.2, 1.5, "#d0cdc4");
    });
    const flat = p.flat(), ix = earcut(flat);
    for (let i = 0; i < ix.length; i++) soil.push(flat[ix[i] * 2], 1.7, -flat[ix[i] * 2 + 1]);
    for (let i = 0; i < 26; i++) {
      const j = i % p.length, t = ((i * 0.618) % 1) * 0.72, a = p[j], b = p[(j + 1) % p.length], q = (i * 0.37) % 1;
      const x = a[0] + (b[0] - a[0]) * q + (mid[0] - a[0]) * t * 0.5, y = a[1] + (b[1] - a[1]) * q + (mid[1] - a[1]) * t * 0.5;
      if (!pointIn([flat.map(v => v * 10)], x, y)) continue;
      const bush = new T.Mesh(shrub, i % 3 ? leaf : leafLight);
      bush.position.set(x, 2.2, -y);
      bush.scale.setScalar(0.8 + ((i * 7) % 5) * 0.16);
      bush.castShadow = true;
      group.add(bush);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(soil, 3));
  g.computeVertexNormals();
  group.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x5c6b3a, side: T.DoubleSide })));
  for (const [u, v, turn] of [[-20, -30, 0.35], [-24, -44, 0.2], [14, -32, 1.2]]) {
    const [x, y] = plan(u, v), n = [Math.cos(turn), Math.sin(turn)];
    k.box(0, x, y, 1.75, ...n, 7, 0.3, 1.7, "#a8743f");
    for (const a of [-2.6, 2.6]) k.box(0, x - n[1] * a, y + n[0] * a, 1, ...n, 0.5, 1.3, 1.5, "#4b4f50");
  }
}
const shrub = new T.IcosahedronGeometry(1, 1), leaf = new T.MeshLambertMaterial({ color: 0x587a3c }), leafLight = new T.MeshLambertMaterial({ color: 0x7d9449 });
leaf.userData.shared = leafLight.userData.shared = true;

// People standing and walking on the brick, away from walls and furniture. Same places every visit.
const planAt = (x, y) => [(x - O[0]) * UP[1] - (y - O[1]) * UP[0], (x - O[0]) * UP[0] + (y - O[1]) * UP[1]];
export function squarePeople(limit = 46, idea = false) {
  const out = [], blocked = [[...O, 26], [-1906, -1657, 12], [...plan(27, -69), 22]];
  for (let x = -2190; x < -1770; x += 6.5) for (let y = -1860; y < -1420; y += 6.5) {
    const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    if (n > 0.16 || blocked.some(b => Math.hypot(x - b[0], y - b[1]) < b[2])) continue;
    if (![[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([u, v]) => paving.brick.some(p => pointIn(p, x + u, y + v)))) continue;
    if (!idea && insideSite(...planAt(x, y), 5)) continue;
    if (planters.some(p => p.edge.some(q => Math.hypot(plan(...q)[0] - x, plan(...q)[1] - y) < 9))) continue;
    if (out.every(p => Math.hypot(p.x - x, p.y - y) > 11)) out.push({ x, y, heading: n * 40, phase: (n * 57) % 1 });
  }
  return out.sort((a, b) => Math.hypot(a.x + 1900, a.y + 1640) - Math.hypot(b.x + 1900, b.y + 1640)).slice(0, limit);
}

// Twin-globe posts at the City's mapped light positions, like those in the 2019 photographs.
export const twinGlobe = (x, y) => paving.brick.some(p => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => pointIn(p, x + u, y + v)));
export function squareLamps(group, lights) {
  const spots = lights.map(([p, q]) => [p / 10, q / 10]).filter(([x, y]) => nearHarvard(x, y, 480) && twinGlobe(x, y));
  if (!spots.length) return;
  group.userData.lampHeads?.push(...spots.map(([x, y]) => new T.Vector3(x, 12.8, -y)));
  const put = (geometry, color, places, glow) => {
    const mesh = new T.InstancedMesh(geometry, glow ? new T.MeshBasicMaterial({ color }) : new T.MeshLambertMaterial({ color }), places.length);
    places.forEach(([x, y, h], i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, h, -y)));
    mesh.castShadow = !glow;
    mesh.name = "Twin-globe lamps";
    group.add(mesh);
  };
  const pole = [[0, 0], [0.85, 0], [0.85, 0.7], [0.6, 1], [0.5, 2.6], [0.28, 3], [0.2, 11.6], [0.34, 11.8], [0.12, 12.4], [0, 12.9]];
  put(new T.LatheGeometry(pole.map(p => new T.Vector2(...p)), 10), 0x1f2624, spots.map(([x, y]) => [x, y, 0.4]));
  put(new T.BoxGeometry(3.1, 0.22, 0.22), 0x1f2624, spots.map(([x, y]) => [x, y, 11.7]));
  const arms = spots.flatMap(([x, y]) => [[x - 1.5, y], [x + 1.5, y]]);
  put(new T.CylinderGeometry(0.3, 0.18, 0.5, 8), 0x1f2624, arms.map(([x, y]) => [x, y, 12]));
  put(new T.SphereGeometry(0.62, 12, 9), 0xf6f1df, arms.map(([x, y]) => [x, y, 12.8]), true);
  put(new T.ConeGeometry(0.34, 0.6, 8), 0x1f2624, arms.map(([x, y]) => [x, y, 13.6]));
}

export const squareTrees = () => planters.flatMap(p => p.trees.map(q => plan(...q)));

// Adds the illustrated Square and returns the rows still to be drawn from the City's shapes.
// Buildings this file draws or refinishes, so no other generator does the same work.
export const drawnHere = b => !!squareBuilding(b) || finishes[b[4]]?.[0] === b[0] || [KIOSK, PAVILION].some(s => s.row === b[4] && s.id === b[0]);
// "owned" picks out rows the Massachusetts Avenue layer draws. That layer also has the station
// entrance and the elevator, so with it on they are left out here.
export function addHarvardSquare(group, rows, x, y, mats, idea = false, owned = null) {
  if (!nearHarvard(x, y)) return rows;
  const k = kit(group, mats), done = new Set();
  for (const b of rows) {
    if (owned?.(b)) continue;
    const spec = squareBuilding(b);
    if (spec) {
      erect(k, b, spec, rows);
      if (b[4] === 7213) penthouse(k, b[4]);
      if (b[4] === 16981) bankSign(group, k, b[4], [-1868.4, -1715.2], [0.334, 0.943], specHeight(spec) + (spec.parapet || 0));
      done.add(b);
    } else if (b[4] === KIOSK.row && b[0] === KIOSK.id) {
      kiosk(group, k);
      done.add(b);
    } else if (!owned && b[4] === PAVILION.row && b[0] === PAVILION.id) {
      pavilion(group, k);
      done.add(b);
    }
  }
  if (nearHarvard(x, y, 700)) {
    const phone = globalThis.innerWidth < 650;
    if (!owned) entrance(group, k);
    furniture(group, k, idea);
    if (!idea) parkTraffic(group, phone ? 8 : 15);
    if (rows.some(b => b[4] === 7399 && b[0] === "318-25")) lehmanHall(k, wallFront);
    squarePeople(phone ? 24 : 46, idea).forEach((p, i) =>
      group.add(poseActor(createActor("ped", "harvard-" + i), { ...p, elevation: 0.4 }, p.phase)));
  }
  k.flush();
  return rows.filter(b => !done.has(b)).map(b => {
    const [id, material] = finishes[b[4]] || [];
    if (id !== b[0] || owned?.(b)) return b;
    const copy = Object.create(b);
    copy[9] = { ...b[9], material, tone: material === "brick" ? 0 : undefined };
    return copy;
  });
}
