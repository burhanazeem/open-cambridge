// The gateway is a pair of existing elevated wall planes. Neither the
// plaza nor the canopy fills the walk-through void in the City model.
import {
  at,
  centres,
  clamp,
  close,
  grade,
  layout,
  limestone,
  pair,
  panel,
  granite,
  bronze,
  brass,
  warm,
  offset,
  lamp,
} from "./neighborhood-harvard-joinery.mjs";

const common = {
  kind: "brick",
  floors: 5,
  use: "academic",
  blank: true,
  upper: true,
  section: true,
  roof: 0x767370,
};
export const pavilions = {
  16692: {
    ...common,
    id: "398-3",
    name: "Taubman and the Eliot Street gateway",
    tone: 0x9f4b38,
    bearing: 28.31,
    frontWidth: 10.6,
  },
  16691: {
    ...common,
    id: "398-8",
    name: "Kennedy School courtyard pavilions",
    tone: 0x974f3c,
    floors: 4,
    bearing: 29.86,
    frontWidth: 101.53,
  },
  16964: {
    ...common,
    id: "398-9",
    name: "Rubenstein Building",
    tone: 0xa4543d,
    bearing: 301.48,
    frontWidth: 32.1,
  },
  16963: {
    ...common,
    id: "398-1",
    name: "Littauer Center",
    tone: 0x9f5039,
    bearing: 121.27,
    frontWidth: 32.17,
  },
  6891: {
    ...common,
    id: "398-2",
    name: "Charles Square and The Charles Hotel",
    use: "hotel",
    tone: 0x914634,
    floors: 8,
    bearing: 121.38,
    frontWidth: 56.06,
    frontX: -2865.3,
    frontY: -2071.2,
  },
};

const metal = 0x483f37,
  sand = 0xbe9a6b,
  bronzeEdge = 0x84603e,
  lead = 0x565758;
function curtain(f, p, w, h, n, entry = -1, fins = false) {
  const x = w / 2,
    count = layout(w, fins ? 4.36 : 5.4),
    pitch = w / count;
  const top = h - 0.51,
    s = top / n;
  panel(p, x, 0, 0.058, w, h, metal);
  for (let i = 0; i < n; i++) {
    const y = i * s;
    const display = i === 0 && entry >= 0;
    const atDoor = display ? entry : -10;
    if (f.fine || f.dist < 287) {
      for (let k = 0; k < count; k++) {
        const a = (k + 0.5) * pitch;
        const door = Math.abs(k - atDoor) < 0.8;
        const d = door ? grade(f, a) : 0;
        p.glass(
          a,
          y + 0.32 + d,
          0.143,
          pitch - 0.18,
          s - 0.75 - d,
          display ? (f.row === 6891 && !f.front ? (door ? 7 : 6) : door ? 9 : 8) : fins ? 5 : 1,
        );
        if (door)
          for (const sign of pair)
            p.box(a + sign * pitch * 0.31, y + 2.97 + d, 0.345, 0.105, 1.38, 0.38, brass);
      }
    } else p.glass(x, y + 0.31, 0.143, w - 0.26, s - 0.74, 1);
    const deep = fins ? 0.978 : 0.75;
    p.box(x, y, 0.235, w, deep, 0.34, metal);
    if (!f.fine) continue;
    p.box(x, y + 0.16, 0.365, w, 0.23, 0.37, fins ? sand : lead);
    p.box(x, y + s * 0.782, 0.177, w, 0.174, 0.226, metal);
    if (s > 12) p.box(x, y + s * 0.215, 0.189, w, 0.132, 0.181, metal);
  }
  p.box(x, top, 0.342, w, 0.514, 0.846, metal);
  for (let k = 0; k <= count; k++) {
    const a = clamp(k * pitch, 0.126, w - 0.126);
    if (f.fine || (fins && f.dist < 264)) {
      p.box(a, 0, 0.282, 0.224, h - 0.405, 0.479, metal);
      if (fins) {
        p.box(a, 0.62, 0.858, 0.152, h - 1.24, 1.113, bronzeEdge);
        if (f.fine) p.box(a, 0.62, 1.436, 0.229, h - 1.24, 0.088, sand);
      }
    } else panel(p, a, 0, 0.204, 0.23, h - 0.51, metal);
  }
}

function bridge(f, p) {
  const { w, h } = f;
  curtain(f, p, w, h, 2, -1, true);
  p.box(w / 2, -0.31, 0.517, w, 0.825, 1.58, sand);
  if (!at(f, 51.84) || f.dist > 240) return;
  // A soffit carried on the surveyed lower plane, behind the edge and
  // terminating before the rear face. The clear gap starts 6 ft in.
  p.box(35.5, -0.381, -21.93, 58.5, 0.427, 43.7, 0x936039);
  if (!f.fine) return;
  for (let k = 0; k < 18; k++) p.box(35.5, -0.41, -1.2 - k * 2.407, 58.5, 0.045, 0.171, 0x623a26);
  for (const z of [-6, -21, -36])
    for (const x of centres(7, 35.5, 8.05)) {
      p.box(x, -0.46, z, 0.667, 0.082, 0.677, metal);
      p.box(x, -0.481, z, 0.439, 0.034, 0.453, 0xffe6aa);
    }
}

function brickLights(f, p, x, y, w, h, hotel = false) {
  const c = hotel ? 0x443b34 : metal;
  if (f.fine) panel(p, x, y - 0.29, 0.051, w + 0.677, h + 0.646, 0x573025);
  if (f.dist < 320) panel(p, x, y - 0.14, 0.087, w + 0.307, h + 0.296, c);
  p.glass(x, y, 0.13, w, h, hotel ? 0 : 1);
  if (!f.fine) return;
  p.box(x, y - 0.24, 0.194, w + 0.658, 0.194, 0.417, hotel ? 0xb39a80 : 0x744131);
  if (w > 5.8) panel(p, x, y, 0.168, 0.144, h, c);
  panel(p, x, y + h * (hotel ? 0.37 : 0.732), 0.175, w, 0.159, c);
  if (close(f) && w > 7.7)
    for (const d of pair) panel(p, x + d * w * 0.258, y, 0.187, 0.129, h, hotel ? metal : bronzeEdge);
}

// The footprint ring follows the bridge perimeter, concealing the
// abutments from a ground-only inside test. Register the three window
// banks to their actual lower quads in the left pier's coordinates.
function abutments(f, p) {
  for (const [ax, z, u, v, width] of [
    [12.2, -3.75, 1, 0, 15.2],
    [29.05, -2.9, 0, -1, 27.68],
    [78.81, -3.22, -0.3999, 0.91656, 29.72],
  ]) {
    const turn = Math.atan2(-v, u);
    const local = { ...f, rise: (x, d) => f.rise?.(ax + u * x - v * d, z + v * x + u * d) ?? 0 };
    curtain(local, offset(p, ax, 0, z, turn), width, 22.66, 2, width > 20 ? 2 : -1);
  }
}
function academic(f, p) {
  const { w, h, row, base } = f,
    x = w / 2;
  if (w < 5.43 || h < 8) return;
  if (row === 16692) {
    if (w > 76 && Math.abs(base - 23.1) < 0.2) {
      bridge(f, p);
      return;
    }
    if (f.front) {
      // Projection of the bridge axis onto the angled left abutment.
      p.apron?.(
        [
          [16, -61],
          [54, -61],
          [54, 25],
          [16, 25],
        ].map(([x, z]) => [4.6 + 0.917 * x - 0.399 * z, 4 + 0.399 * x + 0.917 * z]),
      );
      abutments(f, p);
      p.box(x, 5, 0.196, 9.92, 2.62, 0.511, limestone);
      p.sign(x, 5.54, 0.488, 9.22, 1.57, "KENNEDY SCHOOL", null, metal);
      p.box(x, 0, 0.239, w, 1.38, 0.504, granite);
      return;
    }
    if ((w > 69 && at(f, 120.6)) || (at(f, 54.76, 3) && w > 28 && base < 8)) {
      curtain(f, p, w, h, h > 46 ? 4 : 2, base < 4 ? 2 : -1, at(f, 120.6));
      return;
    }
  }
  if (row === 16691 && ((w > 75 && at(f, 30)) || (base > 30 && w > 78) || (at(f, 119.9) && w > 22))) {
    curtain(f, p, w, h, h > 49 ? 4 : 2, f.front ? Math.floor(w / 11) : -1, true);
    return;
  }
  // Wide office openings on the heads of the projecting bays, smaller
  // single windows on the returns. Stop at each survey setback.
  const n = Math.max(1, Math.round(h / (row === 16691 ? 16.55 : 14.65)));
  const story = (h - 1.17) / n,
    tall = w > 22 && w < 34;
  const count = tall ? 3 : layout(w, 11.8),
    step = w / count;
  const slim = w < 10;
  if (!base) p.box(x, -0.64, 0.083, w, 1.84, 0.257, 0x824936);
  p.box(x, h - 0.736, 0.188, w, 0.47, 0.487, 0x703926);
  p.box(x, h - 0.268, 0.22, w, 0.294, 0.636, bronze);
  for (let i = 0; i < n; i++) {
    const lower = f.front && row === 16963 && i === 0;
    if (lower) {
      p.box(x, 1.8, 0.231, 28.3, 7.65, 0.568, limestone);
      p.sign(x, 5.34, 0.564, 25.93, 2.41, "HARVARD KENNEDY SCHOOL", null, metal);
      if (f.fine) {
        for (const d of pair) lamp(f, p, x + d * 14.94, 6.17);
        p.box(x, 1.5, 0.413, 28.6, 0.376, 0.932, granite);
      }
      continue;
    }
    const y = i * story + story * 0.203;
    if (slim && w < 7.7) continue;
    const width = Math.min(step * (slim ? 0.51 : tall ? 0.747 : 0.652), 8.72);
    for (const a of centres(count, x, step)) brickLights(f, p, a, y, width, story * (slim ? 0.493 : 0.58));
    if (f.fine && w > 20) p.box(x, i * story + story * 0.907, 0.096, w, 0.28, 0.239, 0x80402c);
  }
}

function canopy(f, p, x, width, depth, low, label) {
  p.box(x, low, depth / 2, width, 0.54, depth, lead);
  p.box(x, low - 0.117, depth - 0.07, width + 0.37, 1.33, 0.438, metal);
  p.box(x, low + 1.14, depth, width + 0.41, 0.129, 0.49, brass);
  p.sign(x, low + 0.024, depth + 0.18, width * 0.703, 0.974, label, null, warm);
  if (f.fine) {
    for (const a of centres(4, x, width / 4)) {
      p.box(a, low - 0.24, 0.35 * depth, 0.47, 0.128, 0.496, 0xffd580);
      p.box(a, low - 0.24, 0.78 * depth, 0.47, 0.128, 0.496, 0xffd580);
    }
    for (const side of pair) {
      const a = x + side * width * 0.428;
      const length = Math.hypot(depth * 0.89, 5.5);
      p.box(
        a,
        low + 3.421 - length / 2,
        depth * 0.445,
        0.126,
        length,
        0.119,
        metal,
        Math.atan2(depth * 0.89, 5.5),
        Math.PI / 2,
      );
    }
  }
}
function hotel(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 5 || h < 8) return;
  const east = at(f, 121.5),
    street = at(f, 31.5);
  const lobby = f.front;
  const publicFloor = !base && w > 22 && (east || street || h < 35);
  const bottom = publicFloor ? Math.min(23.5, h * 0.51) : 0;
  if (publicFloor) {
    const n = layout(w, 28.7),
      step = w / n;
    for (const [i, a] of centres(n, x, step).entries()) {
      const width = step - 2.29;
      const pen = offset(p, a - width / 2, 0, 0);
      curtain(f, pen, width, bottom, 2, lobby || i === 0 ? Math.floor(width / 10.8) : -1);
      p.box(a, bottom, 0.211, width + 0.597, 0.67, 0.53, 0x733725);
      if (f.fine) {
        p.box(a, 0.22, 0.205, width, 0.565, 0.426, 0x302f2d);
        if (!lobby && street) lamp(f, p, a - width / 2 - 0.547, 8.6);
      }
    }
    if (lobby) {
      canopy(f, p, x - 7, 35.4, 10.7, 11.01, "THE CHARLES HOTEL");
      p.apron?.([
        [1.9, 0],
        [w - 2, 0],
        [w - 2, 14],
        [94, 14],
        [94, 35],
        [1.9, 35],
      ]);
      for (const d of pair) lamp(f, p, x + d * 0.475 * w, 7.7);
    } else if (east && w > 52 && h < 32) {
      canopy(f, p, x, 24.7, 7.6, 10.04, "REGATTABAR");
    }
  }
  const cap = h > 50 ? 1.55 : 0.7;
  const n = layout(h - bottom, 11.15),
    story = (h - bottom - cap) / n;
  const bays = layout(w, h > 75 ? 9.35 : 10.8),
    pitch = w / bays;
  const width = Math.min(7.7, pitch * (base > 98 ? 0.75 : 0.64));
  for (let i = 0; i < n; i++) {
    for (const a of centres(bays, x, pitch))
      brickLights(f, p, a, bottom + story * (i + 0.241), width, story * 0.607, true);
    if (f.fine && w > 21 && !((n - i) % 3))
      p.box(x, bottom + story * i + 0.397, 0.111, w, 0.245, 0.279, 0x783522);
  }
  p.box(x, h - cap, 0.118, w, 0.502, 0.327, 0x6c392c);
  p.box(x, h - 0.275, 0.217, w, 0.282, 0.578, lead);
}
export function drawPavilions(f, p, s) {
  if (f.row === 6891) hotel(f, p);
  else if (Object.hasOwn(pavilions, f.row)) academic(f, p);
  else return false;
  return true;
}
