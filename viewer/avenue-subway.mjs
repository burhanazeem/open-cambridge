// Street illustrations only. Anchors and photographs in AVENUE-TRANSIT.md.
// Use the same local frame and batches as the stops. S is positive toward
// the viewer, T runs to their right. Coordinates and dimensions in feet.
import * as T from "three";
import { frame, mount, signs } from "./avenue-transit.mjs";
import survey from "../data/central-transit.json" with { type: "json" };

const charcoal = 0x222a2a,
  granite = 0xb7afa1,
  steel = 0x8b999b,
  dark = 0x394446,
  brick = 0x904736;
const sides = [-1, 1];

function marker({ face, place }, x, y, z, d = 3.35) {
  place(x, (y - 0.23) / 2, z, 0.28, y - 0.23, 0.28, charcoal);
  place(x, 0.42, z, 0.52, 0.84, 0.52, dark);
  for (const side of sides) face(x, y, z + side * 0.15, d, d, "T", side < 0 ? Math.PI : 0);
}
function board({ place, face }, x, y, z, w, h, key) {
  place(x, y, z, w + 0.24, h + 0.28, 0.38, charcoal);
  for (const side of sides) face(x, y, z + side * 0.207, w, h, key, side < 0 ? Math.PI : 0);
}

function stairs(f, w, l, id, mobile) {
  const { place, beam } = f;
  const church = id >= 10;
  const both = id === 6;
  const key = church ? "RED LINE|TO TRAINS" : [4, 6, 8].includes(id) ? "CENTRAL|INBOUND" : "CENTRAL|OUTBOUND";
  // Shallow tread illustration fading into shade. Do not open a hole
  // in the ground mesh or claim an underground path.
  place(0, 0.025, 0, w, 0.13, l, 0x161b20);
  for (const side of sides) {
    const x = side * (w / 2 - 0.26);
    if (church) {
      place(x, 1.8, 0, 0.84, 3.67, l, brick);
      if (!mobile) for (let j = 1; j <= 14; j++) place(x, j * 0.25, 0, 0.86, 0.025, l + 0.015, 0xbb7b5a);
      place(x, 3.72, 0, 0.93, 0.22, l + 0.2, 0xc1b9a7);
    } else {
      place(x, 0.52, 0, 0.54, 1.18, l, 0xa59087);
      place(x, 1.12, 0, 0.59, 0.14, l + 0.08, granite);
      for (const h of [1.34, 2.95, 3.48]) place(x, h, 0, 0.16, h > 3 ? 0.22 : 0.1, l, steel);
      const count = Math.ceil(l / (mobile ? 0.71 : 0.36));
      for (let j = 0; j <= count; j++) {
        const thick = j % 10 === 0 ? 0.18 : 0.077;
        place(x, 2.28, (j / count - 0.5) * l, thick, 2.29, thick, steel);
      }
    }
  }
  if (!both) {
    place(0, church ? 1.8 : 0.52, -l * 0.5, w, church ? 3.67 : 1.18, 0.62, church ? brick : granite);
    place(0, church ? 3.72 : 3.47, -l * 0.5, w + 0.12, 0.19, 0.7, church ? granite : steel);
  }
  for (const end of both ? sides : [1]) {
    const x = w / 2 - 0.46,
      z = end * (l * 0.5 - 3);
    for (const side of sides) {
      place(x * side, 3.7, z, 0.19, 7.4, 0.23, church ? charcoal : steel);
      const s = end * (l * 0.5 - 0.38);
      beam([side * (x - 0.22), 2.86, s], [side * (x - 0.22), 0.18, s - 4.3 * end], 0.117, dark);
    }
    board(f, 0, 6.53, z, w - 0.54, 1.44, key);
    if (!church) {
      for (const side of sides) beam([side * x, 7.29, z], [0, 8.37, z], 0.077, steel);
      const loop = (cx, r) => {
        const point = (i) => [
          cx + r * Math.cos((i * Math.PI) / 7),
          7.34 + r + r * Math.sin((i * Math.PI) / 7),
          z,
        ];
        for (let i = 0; i < 14; i++) beam(point(i), point(i + 1), 0.052, steel);
      };
      loop(0, 0.74);
      for (const side of sides) loop(side * 1.04, 0.34);
    }
    for (let j = 0; j < 7; j++) {
      const s = end * (l * 0.5 - 0.42 - j * 0.77);
      place(
        0,
        0.135 - j * 0.006,
        s,
        w - 0.97,
        0.034,
        0.73,
        new T.Color(0x887c68).multiplyScalar(0.83 ** (j + 1)).getHex(),
      );
      place(
        0,
        0.163 - j * 0.006,
        s + end * 0.31,
        w - 0.95,
        0.021,
        0.083,
        new T.Color(0xefbb48).multiplyScalar(0.62 ** j).getHex(),
      );
    }
  }
  if (church || id >= 6)
    marker(
      f,
      (id === 7 || id === 10 ? 1 : -1) * (w / 2 - 0.17),
      church ? 8.61 : 10.88,
      church ? 3 - l / 2 : l / 2 - 1.62,
    );
}

function central(build, near, mobile) {
  for (const {
    objectid: id,
    center: [x, y],
    ring,
  } of survey.headhouses) {
    if (!near(x, y)) continue;
    if (id === 8) {
      // Western. The northwest part of the City ring also contains bin
      // 612. Stay inside the southeast end, clear of the bin and signal.
      stairs(build(2102.2, -4483.2, 0.89), 6.55, 15.3, id, mobile);
      continue;
    }
    let angle = 0,
      longest = 0;
    for (let j = 1; j < ring.length; j++) {
      const dx = ring[j][0] - ring[j - 1][0],
        dy = ring[j][1] - ring[j - 1][1],
        len = Math.hypot(dx, dy);
      if (len > longest) {
        longest = len;
        angle = Math.atan2(dy, dx);
      }
    }
    if (Math.cos(angle) < 0) angle += Math.PI;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const size = (a, b) => {
      const q = ring.map(([e, n]) => (e - x) * a + (n - y) * b);
      return Math.max(...q) - Math.min(...q) - 0.18;
    };
    stairs(build(x, y, angle + ((id === 7 ? -1 : 1) * Math.PI) / 2), size(-v, u), size(u, v), id, mobile);
  }
}

// The low modern canopy is south of the historic kiosk. Two shallow
// stair surrounds at Church Street are much farther up the avenue.
function harvard(build, near, mobile) {
  if (near(-1870, -1339)) stairs(build(-1870.5, -1339.5, -1.623), 7.44, 15, 10, mobile);
  if (near(-1793, -1312)) stairs(build(-1793.2, -1311.6, -0.241), 7.1, 16, 11, mobile);
  if (!near(-1871, -1688, 480)) return;
  const f = build(-1871.2, -1688, -1.91);
  const { place, face } = f;
  place(0, -0.17, 0, 24.7, 0.39, 27.65, 0x211f20);
  for (let j = -2; j <= 2; j++) {
    const t = j * 4.84;
    place(t, 7.32, 0, 4.73, 0.16, 27.53, 0x6f8280, -0.108);
    place(t - 2.36, 7.45, 0, 0.19, 0.23, 27.77, dark, -0.108);
    for (let k = -3; k < 4; k++) place(t, 7.46 + k * 0.421, k * 3.91, 4.65, 0.14, 0.11, charcoal, -0.108);
  }
  for (const side of sides) {
    const t = 12.1 * side;
    place(t, 1.2, 0, 0.68, 2.55, 28, brick);
    place(t, 2.53, 0, 0.78, 0.21, 28, granite);
    place(t, 4.14, 0, 0.11, 3.23, 27.74, 0x85afab, 0, true);
    for (let i = -3; i <= 3; i++) place(t, 4.46, i * 4.44, 0.21, 4.12 + 0.48 * i, 0.21, charcoal);
    place(t, 7.39, 0, 0.39, 0.62, 28, charcoal, -0.108);
  }
  for (const x of [-12, -4, 12]) place(x, 4.25, 13.71, 0.54, 8.74, 0.64, charcoal);
  for (const x of [-10, -6, -3, 3, 5, 10]) {
    place(x, 1.23, 6, 0.37, 2.36, 9, steel);
    place(x, 2.44, 6, 0.41, 0.21, 9.1, charcoal);
  }
  place(0, 0.071, 12.05, 23.56, 0.073, 3.71, 0x945749);
  for (const t of [-8, 0, 8]) {
    place(t, 6.4, -3.1, 5.54, 0.47, 1.14, charcoal);
    place(t, 6.32, -2.49, 5.11, 0.26, 0.12, 0xffefbc);
    for (let i = 0; i < 10; i++) {
      place(
        t,
        0.118 - i * 0.006,
        10 - i,
        4.02,
        0.056,
        0.92,
        new T.Color(0xb9b7a5).multiplyScalar(0.78 ** i).getHex(),
      );
    }
  }
  for (const side of sides) {
    const h = side > 0 ? 8.25 : 5.14;
    board(f, 0, h, 13.85 * side, 8.72, 1.46, side > 0 ? "HARVARD|BUSES AND TRAINS" : "HARVARD|RED LINE");
    for (const x of [-8.36, 8.36]) {
      place(x, h, 13.85 * side, 7.82, 1.74, 0.39, charcoal);
      place(x, h + 0.37, 14.05 * side, 7.46, 0.69, 0.045, 0xc02b33);
      place(x, h - 0.37, 14.05 * side, 7.46, 0.69, 0.045, 0xeee7d8);
    }
  }
  place(0, 2.17, -13.46, 24, 4.4, 0.51, 0x333b3b);
  face(12.47, 1.22, 11.92, 1.7, 1.7, "T", Math.PI / 2);
}

const porterPlaza = [
  [-1956.87, 3610],
  [-2005.1, 3827],
  [-2006, 3838],
  [-2001, 3852],
  [-1987, 3862],
  [-1962, 3851],
  [-1842, 3748],
  [-1885, 3630],
];
const harvardPlaza = [
  [-1966, -1674],
  [-1949.5, -1661.2],
  [-1929.5, -1641.7],
  [-1911.3, -1616.5],
  [-1887.1, -1568],
  [-1878.7, -1564.3],
  [-1863, -1536],
  [-1856, -1536],
  [-1851, -1568],
  [-1846, -1591],
  [-1848, -1608],
  [-1834, -1641],
  [-1812, -1676],
  [-1807, -1696],
  [-1813, -1709],
  [-1880, -1708],
  [-1966, -1685],
];

function pavement(group, ring, clay) {
  const geometry = new T.ShapeGeometry(new T.Shape(ring.map(([x, y]) => new T.Vector2(x, y))));
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0.373, 0);
  const mat = new T.MeshLambertMaterial({ color: clay ? 0xae7460 : 0xb9b6ac });
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = clay ? "#b19588" : "#98938e";
    ctx.fillRect(0, 0, 512, 512);
    const width = clay ? 32 : 128,
      depth = clay ? 16 : 128;
    for (let y = 0; y < 512; y += depth) {
      for (let x = clay && y % 32 ? -16 : 0; x < 512; x += width) {
        const k = 225 + Math.round(18 * Math.sin(95 * x + 9.52 * y));
        ctx.fillStyle = "rgb(" + k + "," + k + "," + k + ")";
        ctx.fillRect(x + 1, y + 1, width - 1, depth - 1);
      }
    }
    const tex = new T.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.rotation = clay ? 0.343 : 0.465;
    tex.repeat.setScalar(1 / (clay ? 12 : 21));
    tex.anisotropy = 4;
    mat.map = tex;
  }
  const mesh = new T.Mesh(geometry, mat);
  mesh.receiveShadow = true;
  mesh.name = "Station plaza · illustrated paving";
  group.add(mesh);
}

function elevator(build) {
  // Brown metal casing and ventilation band around the existing City
  // cylinder. The larger overhang follows the broader upper drum.
  const x = -1906.26,
    y = -1657.04;
  for (let j = 0; j < 24; j++) {
    const { place } = build(x, y, (j * Math.PI) / 12);
    place(0, 6.95, 5.62, 1.54, 12.54, 0.22, 0x976655);
    place(0, 0.74, 5.67, 1.57, 1.54, 0.28, granite);
    place(0, 7.89, 8.12, 2.19, 0.35, 0.48, 0x614a3f);
    place(0, 10.69, 8.1, 2.19, 5.32, 0.43, 0x935e49);
    place(0, 11.91, 8.34, 2.2, 1.25, 0.12, 0x4e403e);
    place(0, 13.37, 8.29, 2.29, 0.52, 0.59, 0xb07561);
  }
  const f = build(x, y, -0.42);
  f.place(0, 3.64, 5.85, 4.64, 7.27, 0.4, steel);
  for (const side of sides) f.place(side * 0.99, 3.46, 6.12, 1.83, 6.7, 0.24, 0x465354);
  board(f, 0, 7.29, 6.25, 4.58, 0.77, "HARVARD|ELEVATOR");
}

function kiosk(build) {
  // Harvard Square's former newsstand is a separate mapped structure.
  // Retain its barrel roof and distinguish it from the active headhouse.
  const x = -1872.35,
    y = -1612.57;
  const cap = build(x, y, -0.345);
  for (let i = -8; i < 8; i++) {
    const curve = (t) => 14.03 - t * t * 0.0184;
    const t = i * 1.88,
      a = curve(t),
      b = curve(t + 1.88);
    cap.beam([t, a, -23.31], [t + 1.88, b, -23.31], 0.32, 0x456158);
    cap.beam([t, a, 23.31], [t + 1.88, b, 23.31], 0.32, 0x456158);
    const h = (a + b) / 2;
    cap.place(t + 0.94, h, 0, 1.94, 0.45, 46.71, 0x455856);
    for (const side of sides)
      cap.place(t + 0.94, (h + 9.1) / 2, 23.03 * side, 1.89, h - 9.08, 0.44, 0x4f5856);
  }
  for (const side of sides) cap.place(side * 14.69, 10.17, 0, 0.47, 1.74, 46.62, 0x273f3a);
  for (const [angle, s, w, long] of [
    [-0.345, 22.96, 28.76, false],
    [Math.PI - 0.345, 22.96, 28.76, false],
    [Math.PI / 2 - 0.345, 14.48, 45.91, true],
    [-Math.PI / 2 - 0.345, 14.48, 45.91, true],
  ]) {
    const { place, face } = build(x, y, angle);
    const n = long ? 10 : 6,
      b = w / n;
    place(0, 1.22, s, w, 2.7, 0.43, 0x847865);
    place(0, 2.58, s, w + 0.2, 0.18, 0.72, granite);
    place(0, 9.98, s, w + 0.61, 0.87, 1.13, dark);
    place(0, 9.45, s, w + 0.2, 0.36, 0.83, charcoal);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 - n / 2) * b;
      place(t, 5.99, s, b, 6.57, 0.5, charcoal);
      place(t, 5.21, s + 0.26, b - 0.37, 4.69, 0.11, i % 3 === 1 ? 0x495759 : 0x394340);
      place(t, 8.41, s + 0.26, b - 0.39, 1.34, 0.11, 0x67685d);
      place(t, 5.92, s + 0.33, 0.085, 6.28, 0.115, charcoal);
      for (const h of [5.92, 7.56]) place(t, h, s + 0.35, b, 0.12, 0.11, charcoal);
    }
    if (long) {
      place(0, 4.59, s + 0.51, 7.44, 9.1, 0.37, charcoal);
      for (const k of sides) place(k * 1.71, 4.48, s + 0.76, 3, 7.93, 0.18, 0x51585a);
      place(0, 10.23, s + 0.76, 9.04, 1.74, 0.65, charcoal);
      face(0, 10.24, s + 1.11, 8.95, 1.68, "kiosk");
    }
  }
}

function pavilion(build) {
  const f = build(-1948.2, 3777.05, -0.466);
  const { place, face, beam } = f;
  const rib = 0x4d5150;
  // Southern curtain wall seen from the park. Three rows of sloped
  // glazing rise to a ridge which runs parallel to the front doors.
  const h = 11.3,
    rise = 13.5,
    run = 17.5;
  const slope = Math.atan2(rise, run),
    span = Math.hypot(rise, run);
  place(0, -0.18, -12.5, 38, 0.56, 25, granite);
  place(0, 12.33, -25.03, 38, 24.73, 0.56, 0x565854);
  place(0, 24.82, -21.11, 38, 0.51, 8.41, 0xa39989);
  place(0, 25.15, -17.6, 38.5, 0.89, 1.33, granite);
  for (let j = 0; j <= 10; j++) {
    const t = (j - 5) * 3.7;
    place(t, h / 2, 0, 0.18, h, 0.32, rib);
    place(t, h + rise / 2, -run / 2, 0.18, 0.44, span, rib, slope);
    if (j === 10) continue;
    place(t + 1.85, h / 2, -0.05, 3.56, h - 0.1, 0.13, 0x8db8bd, 0, true);
    place(t + 1.85, h + rise / 2, -run / 2, 3.62, 0.13, span, 0x84adb9, slope, true);
    place(t + 1.85, 8.39, -11.51, 0.16, 16.78, 0.19, steel);
    if (j % 2 === 0) place(t + 1.85, h - 0.49, -1.35, 1.43, 0.17, 0.98, 0xfff2cb);
  }
  for (let i = 0; i <= 3; i++) place(0, h + (rise * i) / 3, (-run * i) / 3, 37.4, 0.26, 0.42, rib, slope);
  for (const side of sides) {
    place(18.79 * side, h / 2, -12.38, 0.69, h, 25.1, 0x827f73);
    place(18.79 * side, h + rise / 2, -run / 2, 0.71, 1.19, span + 0.32, granite, slope);
    for (let i = 0; i < 9; i++) {
      const depth = (i + 0.5) * 2.79,
        height = rise * Math.min(1, depth / run);
      place(18.79 * side, h + height / 2, -depth, 0.67, height, 2.86, 0xaba799);
    }
    for (const j of [0, 1, 2]) {
      const t = side * 9.51;
      beam([t - 8, h - 0.3, -4 - 6 * j], [t + 8, 2, -4 - 6 * j], 0.13, steel);
      beam([t + 8, h - 0.3, -4 - 6 * j], [t - 8, 2, -4 - 6 * j], 0.13, steel);
    }
  }
  for (const y of [0.37, 5.47, 10.95]) place(0, y, 0.1, 37.5, 0.16, 0.31, steel);
  for (let j = 0; j < 4; j++) {
    const t = -15.06 + j * 3.14;
    place(t, 4.15, 0.26, 3.09, 8.34, 0.33, charcoal);
    place(t, 5.22, 0.47, 1.76, 3.95, 0.11, 0x637374);
    place(t + (j % 2 ? -1 : 1) * 1.16, 3.63, 0.65, 0.12, 1.45, 0.25, steel);
  }
  board(f, -10.35, 9.14, 0.4, 12.44, 1.35, "PORTER|ENTRANCE TO ALL TRAINS");
  // Somerville Avenue's four doors and glazing face north.
  const reverse = build(-1936.9, 3799.6, Math.PI - 0.466);
  for (let i = -3; i <= 3; i++) {
    reverse.place(i * 3.51, 10.48, 0.24, 3.42, 20.48, 0.34, 0x5e7277);
    reverse.place(i * 3.51 + 1.7, 10.48, 0.48, 0.19, 20.63, 0.42, charcoal);
  }
  for (const h of [1, 8.45, 13.41, 17.16, 20.58]) reverse.place(0, h, 0.42, 24.63, 0.19, 0.43, charcoal);
  for (let j = 0; j < 4; j++) {
    const t = -4.8 + j * 3.2;
    reverse.place(t, 4, 0.51, 3.14, 8, 0.36, charcoal);
    reverse.place(t, 5.14, 0.72, 1.82, 3.73, 0.13, 0x62727a);
    reverse.place(t + (j % 2 ? -1 : 1) * 1.17, 3.21, 0.84, 0.13, 1.26, 0.22, steel);
  }
  board(reverse, 0, 8.65, 0.81, 12.72, 1.15, "PORTER|ENTRANCE TO ALL TRAINS");
  for (let j = 0; j < 4; j++) {
    const top = Math.min(20.86, 11.11 + j * 4.8);
    place(-19.19, top / 2, -3.13 - 6.25 * j, 0.077, top, 6.17, 0x96948b);
  }
  for (let j = 0; j < 2; j++) place(-19.2, 4.6 + j * 4.66, -12.5, 0.08, 0.071, 24.9, 0x56575a);
  // Granite posts along the park, and a second, smaller glazed enclosure.
  for (let i = 0; i < 9; i++) place(i * 4.69 - 18.5, 1.64, 5.43, 1.04, 3.28, 1.04, granite);
  for (let i = 0; i < 7; i++) {
    const t = i * 3.07 - 1.27;
    for (const side of sides) place(t, 1.16, 12.53 + side * 0.87, 0.14, 2.32, 0.14, steel);
    place(t, 2.3, 12.53, 0.14, 0.14, 1.82, steel);
  }
  const east = build(-1910, 3752, -0.463);
  for (const sign of sides) {
    east.place(sign * 11.3, 8.09, -6, 0.12, 16.12, 12, 0x799d9e, 0, true);
    east.place(sign * 11.3, 8.09, -12, 0.3, 16.12, 0.3, dark);
  }
  east.place(0, 16.16, -6, 23, 0.45, 12.3, 0x8e918c);
  east.place(0, 8, -12, 22.5, 16, 0.2, 0x4e676b);
  east.place(0, 8, 0, 22.51, 16, 0.12, 0x7fafbb, 0, true);
  for (let i = -3; i <= 3; i++) east.place(i * 3.77, 8, 0.032, 0.22, 16.21, 0.32, dark);
  for (const y of [0.2, 5, 9, 16.08]) east.place(0, y, 0.06, 22.82, 0.29, 0.39, steel);
  board(east, -6.81, 9.12, 0.22, 8.56, 1.2, "COMMUTER RAIL|ENTRANCE");
  for (const sign of sides) {
    east.place(11.16 * sign, 8.4, 0.36, 0.29, 16.82, 0.29, charcoal);
    east.place(11.16 * sign, 17.41, 0.36, 0.91, 1.17, 0.91, 0xe7e6d7);
    east.place(11.16 * sign, 18.11, 0.36, 1.02, 0.23, 1.02, charcoal);
  }
}

function wind(build) {
  // A static silhouette for Susumu Shingu's Gift of the Wind. Pin one
  // orientation for the illustration, independent of the sky animation.
  const x = -1974.5,
    y = 3801;
  const f = build(x, y, 0);
  f.place(0, 19.8, 0, 0.92, 39.6, 0.92, 0xe4dfd2);
  f.place(0, 1.24, 0, 1.24, 2.5, 1.24, steel);
  f.place(0, 38.6, 0, 1.66, 1.62, 1.66, steel);
  for (let j = 0; j < 3; j++) {
    const angle = (j * 2 * Math.PI) / 3 + 0.23;
    const { place, beam } = build(x, y, angle);
    place(6.21, 39, 0, 12.46, 0.29, 0.32, 0xe8ded2);
    const point = (i) => [
      11.8,
      39 + Math.sin((i * Math.PI) / 10 + j * 0.67) * 6,
      Math.cos((i * Math.PI) / 10 + j * 0.67) * 6,
    ];
    for (let i = 0; i < 10; i++) {
      const [, a, b] = point(i),
        [, c, d] = point(i + 1);
      place(
        11.8,
        (a + c) / 2,
        (b + d) / 2,
        7.1,
        0.13,
        1.93,
        j === 1 ? 0xb42a32 : 0xd14340,
        -Math.atan2(c - a, d - b),
      );
    }
    beam(point(0), point(10), 0.11, 0xa22b30);
    for (const k of [0, 5, 10]) beam(point(k), [11.8, 32.4, 0], 0.105, 0xa22b30);
    place(11.8, 32.5, 0, 0.55, 0.88, 1.25, 0xb03333);
  }
}

// Pass square when viewer/harvard-square.js draws the kiosk and the plaza around it.
export function station(group, x, y, mobile = false, square = false, overlap = 0) {
  const near = (a, b, d = 390) => Math.hypot(x - a, y - b) < d + overlap;
  const solid = [],
    screens = [],
    faces = [];
  const build = (a, b, yaw) => frame(a, b, yaw, solid, screens, faces);
  if (near(2230, -4570, 805)) central(build, near, mobile);
  if (near(-1870, -1500, 840)) {
    harvard(build, near, mobile);
    if (near(-1872, -1612, 490)) {
      if (!square) {
        pavement(group, harvardPlaza, true);
        kiosk(build);
      }
      elevator(build);
    }
  }
  if (near(-1934, 3744, 570)) {
    pavement(group, porterPlaza, false);
    pavilion(build);
    wind(build);
  }
  mount(group, solid, false, "Red Line · station structures");
  mount(group, screens, true, "Red Line · canopy glazing");
  signs(group, faces, "Red Line · wayfinding");
}
