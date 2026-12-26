// Three industrial buildings with different conversions on Vassar Street.
import { iron, cement, faces, near, portal, sash, shutter } from "./neighborhood-tech-detail.mjs";

export const vassar = {
  16560: {
    id: "746-2",
    name: "Theater Arts W97",
    tone: 0x46484c,
    kind: "brick",
    floors: 2,
    bearing: 146.1,
    frontWidth: 89.7,
    upper: true,
    blank: true,
    roof: 0x6d7071,
    crown: [32.65, 0x6f7477, "metal"],
    use: "academic",
  },
  3482: {
    id: "746-4",
    name: "325 Vassar Street",
    tone: 0xb77c57,
    kind: "brick",
    floors: 2,
    bearing: 146.1,
    upper: true,
    blank: true,
    crown: [35, 0xd1cbbd, "metal"],
    roof: 0x9c9c95,
    use: "lab",
  },
  3480: {
    id: "750-1",
    name: "304 Vassar Street W92",
    tone: 0xb37257,
    kind: "brick",
    floors: 2,
    bearing: 250,
    frontWidth: 16.8,
    blank: true,
    roof: 0x838482,
    use: "office",
  },
};
const marigold = 0xe39b30,
  coal = 0x27292d,
  zinc = 0x878b8b;

function railing(f, p, high, depth) {
  if (!near(f)) return;
  const n = Math.ceil(f.w / 8.1);
  for (let i = 0; i < n; i++) p.box(((i + 0.48) * f.w) / n, high, depth, 0.089, 2.42, 0.09, zinc);
  p.box(f.w / 2, high + 2.38, depth, f.w - 0.3, 0.12, 0.125, zinc);
}

// Painted address turned ninety degrees. Short connected bands retain
// the punched centres of the figures at oblique sidewalk angles.
function stencil(p, x) {
  const line = (lift, pts) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i];
      const k = 0.29 / Math.hypot(d - b, c - a),
        dx = k * (b - d),
        dy = k * (c - a);
      const loc = (u, v) => [x + 3.04 - v, lift + u];
      p.form(
        [loc(a + dx, b + dy), loc(c + dx, d + dy), loc(c - dx, d - dy), loc(a - dx, b - dy)],
        0.073,
        coal,
      );
    }
  };
  line(0.71, [
    [0.12, 4.69],
    [0.37, 5.48],
    [1.18, 5.97],
    [2.36, 6],
    [3.17, 5.46],
    [3.44, 4.57],
    [3.27, 3.84],
    [2.62, 3.32],
    [1.56, 3.18],
    [2.7, 3.08],
    [3.47, 2.58],
    [3.74, 1.7],
    [3.57, 0.84],
    [2.9, 0.24],
    [1.96, 0.09],
    [0.93, 0.28],
    [0.33, 0.8],
    [0.08, 1.51],
  ]);
  line(5.65, [
    [2.91, 0],
    [2.9, 6.13],
    [0.09, 2.06],
    [0.07, 1.77],
    [3.82, 1.77],
  ]);
  line(10.74, [
    [3.61, 5.93],
    [0.76, 5.93],
    [0.42, 3.19],
    [1.37, 3.86],
    [2.55, 3.84],
    [3.46, 3.17],
    [3.75, 1.96],
    [3.4, 0.83],
    [2.63, 0.21],
    [1.49, 0.16],
    [0.55, 0.58],
    [0.12, 1.29],
  ]);
}

function reveal(f, p, x, y, w, h) {
  p.box(x, y, 0.24, w, h, 0.42, marigold);
  sash(f, p, x, y + 0.35, w - 0.89, h - 0.72, 1, 2, coal, 4, 0.61);
  p.box(x - w * 0.5 + 0.18, y, 0.59, 0.37, h, 1.12, marigold);
}

function theater(f, p) {
  const { w, h, fine, front } = f;
  if (f.base) return true;
  const east = faces(f, 146) && !front;
  p.box(w * 0.5, h - 0.19, 0.068, w, 0.31, 0.35, coal);
  if (!front && !east) {
    if (w > 56 && faces(f, 326)) {
      for (let i = 1; i < 6; i++) {
        const x = (i * w) / 6;
        if (i === 4) shutter(f, p, x, 12.1, 12.4, 0x5d6064);
        else sash(f, p, x, 11.5, 4.5, 6.3, 1, 2, coal, 4);
      }
    }
    return true;
  }
  railing(f, p, h, -1.26);
  if (east) {
    // The shallower wing has a narrow horizontal strip of gold and
    // translucent panels rather than another row of double-height bays.
    p.box(w / 2, 6.18, 0.09, w - 0.36, 7.51, 0.134, coal);
    const rhythm = [
      3.5, 2.6, 2.6, 4.6, 2.4, 3, 5, 3.3, 3.3, 3.3, 5.7, 5.7, 4.5, 3.6, 6.2, 4.2, 9, 4.6, 5.7, 3.3, 3, 4, 3.5,
      4,
    ];
    const size = (w - 0.57) / rhythm.reduce((a, b) => a + b);
    let left = 0.28;
    rhythm.forEach((d, i) => {
      const b = d * size,
        x = left + b / 2;
      if ([1, 6, 8, 12, 13, 15, 18, 21, 23].includes(i)) p.box(x, 6.31, 0.28, b - 0.09, 7.21, 0.26, marigold);
      else if ([0, 2, 7, 14, 19, 22].includes(i)) sash(f, p, x, 6.37, b - 0.24, 7.09, 1, 1, coal, 4, 0.32);
      else p.box(x, 6.32, 0.221, b - 0.02, 7.22, 0.098, 0x494a4e);
      left += b;
    });
    p.box(w / 2, 6.06, 0.24, w, 0.24, 0.73, coal);
    if (fine) for (let i = 0; i < 4; i++) p.box(w * (0.18 + i * 0.23), 18.5, 0.23, 0.167, 3.7, 0.28, coal);
    return true;
  }
  if (w < 86) return false;
  const right = w - 21.7,
    c = right + 10.78;
  // Black box, shop opening, service slit, painted street number and
  // tall glass lobby occur in that order on the 89.7-foot wall.
  reveal(f, p, 5.2, 20.14, 8.92, 6.41);
  reveal(f, p, 18.4, 18.31, 2.79, 7.82);
  reveal(f, p, 32.1, 14.12, 5.63, 8.16);
  p.box(27.8, 0.09, 0.21, 17.1, 10.56, 0.38, marigold);
  sash(f, p, 30.8, 0.43, 10.47, 9.26, 3, 2, coal, 5, 0.49);
  p.box(22.6, 0.19, 0.53, 3.18, 7.73, 0.11, 0x5a4430);
  p.box(27.8, 10.26, 0.78, 17.08, 0.52, 1.42, marigold);
  reveal(f, p, 45.35, 8.04, 3.48, 17.65);
  p.box(45.35, 0.12, 0.42, 3.25, 7.86, 0.66, marigold);
  if (near(f)) stencil(p, right - 8.39);
  for (const x of [12, 26, 50, 61]) {
    p.box(x, 18.4, 0.32, 0.21, 7.2, 0.39, coal);
    p.box(x + 0.93, 25.51, 0.64, 2.03, 0.14, 0.44, coal);
  }
  p.box(c, 0.06, 0.21, 21.73, h - 0.02, 0.41, marigold);
  const clear = 18.37;
  const glassHeight = h - 2.15;
  sash(f, p, c, 0.24, clear, glassHeight, 6, 1, coal, 5, 0.62);
  portal(f, p, c - clear / 2 + 3.47, 6.47, 8.11, coal, null, 0.94);
  for (const y of [8.05, 14.9, 21.87, 28.6]) p.box(c, y, 0.89, clear, 0.24, 0.39, coal);
  for (const side of [-1, 1]) {
    const x = c + side * 10.03;
    p.box(x, 0, 1.03, 1.63, h, 2.05, marigold);
    for (const y of [8.05, 14.9, 21.87, 28.6]) p.box(x, y, 2.065, 1.61, 0.075, 0.038, 0x9c661e);
  }
  p.box(c, h - 1.62, 1.24, 21.6, 1.72, 2.41, marigold);
  p.sign(c - 0.86, 5.18, 0.986, 3.08, 1.19, "345", null, 0xf8f7f3);
  p.column(right - 2.92, 0.03, 1.85, 0.47, 3.37, 0xfac637);
  if (fine) {
    p.box(c, glassHeight - 0.19, 0.91, clear, 0.28, 0.47, coal);
    p.box(right - 2.9, 6.74, 0.29, 0.41, 0.64, 0.24, 0x96352a);
    p.box(right - 2.9, 7.18, 0.32, 0.39, 0.19, 0.21, 0xf7e6d4);
    p.box(61.5, 2.45, 0.3, 0.57, 1.14, 0.14, zinc);
  }
  return true;
}

function vassarLab(f, p) {
  const { w, h, fine, front } = f;
  if (f.base) {
    for (let y = 3; y < h; y += 3.09) p.box(w / 2, y, 0.084, w, 0.079, 0.158, 0x9d998f);
    railing(f, p, h, -0.86);
    return true;
  }
  p.box(w / 2, h - 0.49, 0.15, w, 0.68, 0.48, 0x4c4b4a);
  p.box(w / 2, 0.07, 0.2, w, 1.58, 0.57, cement);
  if (faces(f, 236)) return true;
  const n = Math.floor(w / (front ? 16.1 : 19)),
    dx = w / (n + 1);
  if (n < 1) return true;
  const pale = 0xcccac2;
  // Small horizontal steel sashes run above a mixture of ribbon
  // windows, a loading bay and taller entrance lights.
  for (let i = 1; i <= n; i++) {
    const x = dx * i,
      b = Math.min(12.96, dx * 0.77);
    sash(f, p, x, 21.18, b, 7.33, 3, 3, pale, 1);
    p.box(x, 20.71, 0.21, b + 0.46, 0.34, 0.61, 0x856043);
  }
  if (front) {
    shutter(f, p, 16.8, 15, 12.74, 0x899191);
    p.box(4, 0.03, 0.22, 3.51, 8.34, 0.41, 0x565453);
    p.box(4, 0.12, 0.48, 3.17, 7.91, 0.24, 0x91908b);
    for (let i = 0; i < 8; i++) {
      const x = 40.18 + 31.15 * i;
      if (i === 4) {
        sash(f, p, x, 0.85, 17.16, 14.6, 4, 4, pale, 5);
        portal(f, p, x, 8.71, 10.44, iron, "325");
        p.box(x, 10.72, 1.86, 19.5, 0.36, 3.862, zinc);
        continue;
      }
      sash(f, p, x, 6.37, 26.61, 6.04, 6, 3, pale, 1);
      p.box(x, 6, 0.2, 27.1, 0.24, 0.62, 0x7c5942);
    }
    if (fine) for (const x of [30, 64.25, 104, 162, 201, 267]) p.box(x, 12.98, 0.45, 0.72, 0.34, 0.75, iron);
  } else if (w > 45) {
    for (let i = 1; i <= n; i++) {
      if (i === 4 && w > 180) shutter(f, p, i * dx, 14, 12);
      else sash(f, p, i * dx, 5.44, dx * 0.77, 7, 3, 3, pale, 4);
    }
  }
  return true;
}

// Half-round dark green canopy on the southwest return at W92.
function canopy(f, p, x) {
  const green = 0x34574c;
  const span = 16.4;
  const arc = (t) => [x + Math.cos(t) * span * 0.5, 14.38 + Math.sin(t) * 3.5];
  const n = f.fine ? 18 : 9;
  const end = [];
  for (let i = 0; i <= n; i++) {
    const a = arc((Math.PI * i) / n);
    end.push(a);
    if (i === 0) continue;
    const b = end[i - 1];
    p.form(
      [
        [...a, 0.06],
        [...b, 0.06],
        [...b, 7.45],
        [...a, 7.45],
      ],
      0,
      green,
      "plan",
    );
  }
  p.form(end, 7.45, green);
  p.box(x, 14.16, 3.73, span, 0.31, 7.52, 0x233c34);
}

function systems(f, p) {
  const { w, h, front } = f;
  if (w < 20 && !front) return true;
  p.box(w / 2, h - 0.29, 0.17, w, 0.38, 0.43, 0x464642);
  p.box(w / 2, 0.03, 0.19, w, 0.93, 0.63, cement);
  const count = front ? 1 : Math.floor(w / 18.77);
  const span = (w - 4) / count;
  const green = 0x30423d;
  for (let i = 0; i < count; i++) {
    const x = 2 + (i + 0.5) * span;
    const width = Math.min(13.47, span * 0.71);
    if (!front) p.box(x + span * 0.47, 0.72, 0.27, 1.79, h - 1.23, 0.65, 0xa86850);
    for (const y of [5.19, 20.66]) {
      if (front && i === count - 1 && y < 10) continue;
      sash(f, p, x, y, width, 8.81, 3, 1, green, 4);
      if (near(f)) {
        p.box(x, y - 0.47, 0.29, width + 0.46, 0.35, 0.73, 0xb38971);
        p.box(x, y + 8.55, 0.23, width + 0.53, 0.44, 0.61, green);
      }
    }
  }
  if (front && w > 16) {
    const x = w - 2 - span / 2;
    canopy(f, p, x);
    sash(f, p, x, 3.04, 14.71, 11.07, 5, 2, green, 5);
    p.box(x, 0.07, 1.86, 14.86, 3.08, 3.99, 0x95594a);
    // The level change follows the photograph. The original boundary
    // and walking height remain unchanged.
    const dx = 1.07;
    for (let i = 0; i < 5; i++) {
      const height = 2.68 - 0.56 * i;
      p.box(x, -0.75, 3.75 + (i + 0.5) * dx, 13.85, height + 0.75, dx + 0.031, 0xa16b56);
      p.box(x, height - 0.16, 3.75 + (i + 0.5) * dx, 13.94, 0.16, dx + 0.06, 0xc69479);
    }
    for (const side of [-1, 1]) {
      p.box(x + side * 7.29, -0.31, 4.51, 0.73, 4.59, 9.11, 0x975c48);
      p.box(x + side * 7.29, 4.28, 4.51, 0.83, 0.22, 9.27, cement);
    }
    for (const side of [-1, 1]) {
      const center = x + side * 1.67;
      p.glass(center, 3.32, 0.51, 3.13, 7.37, 3, 0.89);
      p.box(x + side * 0.45, 5.48, 0.67, 0.153, 2.52, 0.21, zinc);
    }
    p.box(x, 3.14, 0.49, 0.17, 7.79, 0.41, green);
    p.box(x, 10.68, 0.56, 7.11, 0.21, 0.34, green);
    p.sign(x, 11.24, 0.68, 4.4, 1.44, "W92", green, 0xf6efe0);
    p.apron?.([
      [x - 7, 8.81],
      [x + 7, 8.81],
      [x + 7, 35.3],
      [x - 7, 38.3],
    ]);
  }
  return true;
}

export function onVassar(f, p) {
  if (f.row === 16560) return theater(f, p);
  if (f.row === 3482) return vassarLab(f, p);
  if (f.row === 3480) return systems(f, p);
  return false;
}
