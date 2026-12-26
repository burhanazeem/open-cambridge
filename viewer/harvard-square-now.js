// Harvard Square as photographed in fall 2026: fenced plaza work, temporary asphalt and traffic.
// Drawn in the Today view only. References and limits: walk/HARVARD-SQUARE.md.
import * as T from "three";
import earcut from "earcut";
import { createActor, poseActor } from "./vehicles.js";

// Work areas in 2019 plan feet, right of and up from the kiosk. The fence line is estimated from
// photographs of the kiosk's south and west sides and the City's weekly notices.
export const sites = [
  { name: "The Point", screen: "#2f4a40", edge: [[-17, 84], [-8, 52], [4, 32], [-13, 30], [-18, 54]] },
  { name: "Plaza", screen: "#33467c", edge: [[-10, -27], [-6, -43], [8, -50], [44, -50], [78, -52], [78, -46], [57, -22], [41, -14], [38, -2], [22, 20], [18, 20], [18, -27]] },
];
export function insideSite(u, v, room = 0) {
  return sites.some(({ edge }) => {
    let odd = false, near = Infinity;
    edge.forEach(([a, b], i) => {
      const [c, d] = edge[(i + 1) % edge.length], w = (c - a) ** 2 + (d - b) ** 2;
      if (b > v !== d > v && u < a + ((c - a) * (v - b)) / (d - b)) odd = !odd;
      const t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / w));
      near = Math.min(near, Math.hypot(u - a - t * (c - a), v - b - t * (d - b)));
    });
    return odd || near < room;
  });
}

export function patch(group, plan, edge, h, color) {
  const flat = edge.flatMap(p => plan(...p)), xyz = [];
  for (let i = 0; i < flat.length; i += 2) xyz.push(flat[i], h, -flat[i + 1]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(earcut(flat));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ color, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  mesh.receiveShadow = true;
  mesh.name = "Harvard Square ground";
  group.add(mesh);
}

export function construction(group, k, plan, planters) {
  sites.forEach(({ edge, screen }, site) => {
    patch(group, plan, edge, 0.42, 0xb39a78);
    const turn = Math.sign(edge.reduce((sum, [u, v], i) => { const [p, q] = edge[(i + 1) % edge.length]; return sum + u * q - p * v; }, 0));
    edge.forEach((from, i) => {
      const a = plan(...from), b = plan(...edge[(i + 1) % edge.length]), length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const t = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], n = [t[1], -t[0]], count = Math.max(1, Math.round(length / 8)), w = length / count;
      for (let j = 0; j < count; j++) {
        const s = (j + 0.5) * w, x = a[0] + t[0] * s, y = a[1] + t[1] * s, tone = site && (i + j) % 5 > 2 ? "#3f6a52" : screen;
        k.box(0, x, y, 4.4, ...n, w - 0.12, 6.2, 0.06, tone);
        if (site && j % 3 === 1) k.box(0, x, y, 5.2, ...n, w * 0.6, 0.5, 0.1, "#c9d0dc");
        k.box(0, x, y, 7.7, ...n, w, 0.14, 0.14, "#a9b0b3");
        k.box(0, x - t[0] * w / 2, y - t[1] * w / 2, 4.2, ...n, 0.2, 7.6, 0.2, "#a9b0b3");
        // Water-filled barriers stand along the public side.
        const color = (i * 3 + j) % 4 === 3 ? "#e8e4da" : "#d9532c";
        for (const [h, deep] of [[0.95, 1.5], [2, 1], [2.9, 0.7]])
          k.box(0, x + n[0] * turn * 1.2, y + n[1] * turn * 1.2, h, ...n, w - 0.4, h > 2.5 ? 0.7 : 1.1, deep, color);
      }
    });
  });
  // Waterproofing over the station, along the side nearest the Yard.
  const strip = [[24, 13], [35, -5], [41, -17], [56, -26], [72, -45], [65, -46], [51, -32], [35, -21], [28, -7], [18.5, 10]];
  patch(group, plan, strip, 0.45, 0xd2c8b4);
  patch(group, plan, strip.map((q, i) => { const o = strip[strip.length - 1 - i]; return [q[0] + (o[0] - q[0]) * 0.16, q[1] + (o[1] - q[1]) * 0.16]; }), 0.48, 0x34383a);
  // Bare planter walls, stacked pavers and pipe behind the fence.
  for (const { edge } of planters) edge.forEach((q, i) => {
    const r = edge[(i + 1) % edge.length];
    if (!insideSite((q[0] + r[0]) / 2, (q[1] + r[1]) / 2)) return;
    const a = plan(...q), b = plan(...r), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k.box(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.2, (b[1] - a[1]) / w, -(b[0] - a[0]) / w, w, 1.6, 0.8, "#b4b1a9");
  });
  for (const [u, v, turn] of [[4, -36, 0.2], [12, -39, 0.35], [26, -12, 1], [-11, 44, 0.3]]) {
    const [x, y] = plan(u, v), n = [Math.cos(turn), Math.sin(turn)];
    k.box(0, x, y, 0.7, ...n, 4, 0.5, 4, "#9a7a4e");
    k.box(0, x, y, 2.2, ...n, 3.6, 2.5, 3.6, "#9c5a45");
  }
}

// Stopped cars and one bus on lanes that carry cars today. Positions are invented.
const lanes = [
  { line: [[-1894.7, -1117.7], [-1856.5, -1253.3], [-1845.5, -1334.3], [-1852.4, -1392.7], [-1874.8, -1459.2], [-1912, -1535]], at: [14, 86, 150, 246, 318, 402], bus: 2 },
  { line: [[-2162.5, -1959.5], [-2053.8, -1773.5], [-1994.2, -1683.8], [-1930, -1612.8], [-1886.2, -1534.4], [-1831.2, -1395.4], [-1801.9, -1254.7]], at: [40, 74, 168, 204, 238, 455, 560, 628, 690] },
];
export function traffic(limit = 15) {
  const out = [];
  for (const { line, at, bus } of lanes) at.forEach((want, n) => {
    let left = want;
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]], w = Math.hypot(c - a, d - b);
      if (left <= w) {
        out.push({ kind: n === bus ? "bus" : "car", x: a + ((c - a) * left) / w, y: b + ((d - b) * left) / w, dx: (c - a) / w, dy: (d - b) / w });
        break;
      }
      left -= w;
    }
  });
  return out.slice(0, limit);
}
// A replacement block can be built and then cancelled while the previous
// one is still visible. Do not keep either block alive through its actors.
const parkedByBlock = new WeakMap();
export function parkTraffic(group, limit) {
  const parked = traffic(limit).map((p, i) => poseActor(createActor(p.kind, "harvard-road-" + i), { ...p, elevation: 0.02 }));
  parkedByBlock.set(group, parked);
  group.add(...parked);
}
// The walk follows street centerlines, so a vehicle steps aside when the viewer reaches it.
export function yieldTraffic(viewer, group) {
  const parked = parkedByBlock.get(group);
  if (!parked) return;
  for (const o of parked) o.visible = !viewer || Math.hypot(o.position.x - viewer.x, o.position.z + viewer.y) > (o.userData.kind === "bus" ? 40 : 26);
}

// Lehman Hall's Massachusetts Avenue front: white pilasters under a brick pediment. It hangs on the
// City model, whose eave and ridge set the heights here.
export function lehmanHall(k, wallFront) {
  const row = 7399, from = [-1791.2, -1585.7], to = [-1749.8, -1649.7], w = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const f = wallFront(k, row, [{ a: from, b: to, dx: (to[0] - from[0]) / w, dy: (to[1] - from[1]) / w, w }]);
  const white = "#efeadd", bays = 7, bay = (w - 3) / bays, eave = 45.4;
  f.sheet("brick", 0, eave, "#f3cdbd", -0.4);
  f.band(1.6, 3.2, 1, "#b9b3a5");
  for (let i = 0; i <= bays; i++) {
    const s = 1.5 + i * bay;
    f.box(s, 0, 21.6, 0.9, 2.2, 36, 1, white);
    f.box(s, 0, 3.9, 1, 2.9, 1.4, 1.3, white);
    f.box(s, 0, 39.2, 1.1, 3, 1.5, 1.5, white);
    if (i === bays) break;
    const c = s + bay / 2;
    f.box(c, 0, 12, 0.5, 5.4, 14, 0.3, white);
    f.pane(c, 0, 12, 0.72, 4.6, 13.2, "#33424c");
    for (let j = -2; j <= 2; j++) f.box(c, 0, 12 + j * 2.6, 0.78, 4.6, 0.16, 0.1, white);
    for (const j of [-0.78, 0.78]) f.box(c, j, 12, 0.78, 0.16, 13.2, 0.1, white);
    for (const [dy, wide] of [[0, 5.2], [0.9, 4.4], [1.6, 2.8]]) f.box(c, 0, 19.4 + dy, 0.6, wide, 1, 0.4, white);
    f.box(c, 0, 31, 0.5, 5, 9.2, 0.3, white);
    f.pane(c, 0, 31, 0.72, 4.3, 8.4, "#33424c");
    for (let j = -1; j <= 1; j++) f.box(c, 0, 31 + j * 2.1, 0.78, 4.3, j ? 0.14 : 0.3, 0.1, white);
    for (const j of [-0.72, 0.72]) f.box(c, j, 31, 0.78, 0.14, 8.4, 0.1, white);
  }
  f.band(24.6, 0.8, 0.7, white);
  f.band(41.4, 2.4, 1.3, white);
  f.band(43.6, 1, 1.7, "#d9d3c4");
  f.band(45, 1.5, 2.6, white);
  const point = (s, h, deep) => { const p = f.at(s); return [p.x + p.nx * deep, p.y + p.ny * deep, h]; };
  const mid = w / 2, ridge = 60.4, uv = [[0, 0], [w / 8, 0], [w / 16, 2]];
  k.quad(row, "brick", [point(0, 45.6, 0.5), point(w, 45.6, 0.5), point(mid, ridge - 0.6, 0.5)], uv, "#f3cdbd");
  for (const s of [0, w]) {
    const flat = [[0, 0], [1, 0], [1, 1], [0, 1]], q = (h, deep) => [point(s, 45.6 + h, deep), point(mid, ridge + h, deep)];
    const [a, b] = q(0, 2.6), [c, d] = q(-1.7, 2.6), [e, g] = q(-1.7, 0.4), [i, j] = q(0, 0.4);
    k.quad(row, "solid", [c, d, b, a], flat, white);
    k.quad(row, "solid", [e, g, d, c], flat, "#cfc9ba");
    k.quad(row, "solid", [a, b, j, i], flat, "#6c6f72");
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 12, b = ((i + 1) * Math.PI) / 12, arc = (t, r, deep) => point(mid + Math.cos(t) * r * 1.5, 48.4 + Math.sin(t) * r, deep);
    k.quad(row, "solid", [arc(a, 5, 0.8), arc(b, 5, 0.8), point(mid, 48.4, 0.8)], [[0, 0], [1, 0], [1, 1]], white);
    k.quad(row, "solid", [arc(a, 4.3, 0.9), arc(b, 4.3, 0.9), point(mid, 48.4, 0.9)], [[0, 0], [1, 0], [1, 1]], i % 2 ? "#a9a89f" : "#bab8ae");
  }
}

// The red rooftop letters and clock in the City's 2025 photograph, facing the kiosk.
export function bankSign(group, k, row, at, n, roof) {
  // A low stone pediment over the middle windows, as in the 2025 photograph.
  const point = (s, h, deep) => [at[0] - n[1] * s + n[0] * deep, at[1] + n[0] * s + n[1] * deep, h];
  for (const [half, low, high, deep, color] of [[12, -6, 0.6, 3.4, "#d9d0bd"], [9.2, -5.2, -1, 3.5, "#a8604c"]])
    k.quad(row, "solid", [point(-half, roof + low, deep), point(half, roof + low, deep), point(0, roof + high, deep)], [[0, 0], [1, 0], [1, 1]], color);
  const c = document.createElement("canvas"), g = c.getContext("2d");
  [c.width, c.height] = [1536, 300];
  g.textAlign = "center";
  g.fillStyle = "#c9241f";
  g.font = "900 124px Arial Black, Arial";
  g.fillText("CAMBRIDGE  SAVINGS  BANK", 768, 288, 1520);
  g.fillStyle = "#191b1c";
  g.fillRect(646, 8, 244, 104);
  g.fillStyle = "#f0a43a";
  g.font = "bold 88px Courier New";
  g.fillText("12:09", 768, 90);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(new T.PlaneGeometry(52, 10.2), new T.MeshBasicMaterial({ map, alphaTest: 0.35, side: T.DoubleSide }));
  sign.position.set(at[0] - n[0] * 3.4, roof + 6.6, -at[1] + n[1] * 3.4);
  sign.rotation.y = Math.atan2(n[0], -n[1]);
  sign.name = "Rooftop sign";
  sign.userData.landmarkRow = row;
  group.add(sign);
}
