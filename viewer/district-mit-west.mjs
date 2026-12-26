// West Vassar and the Albany industrial elevations.
const mill = {
  kind: "brick",
  tone: 0x9a5943,
  trim: 0x84543f,
  sill: 0x6e6050,
  frame: 0x363937,
  use: "lab",
  floors: 2,
  pattern: "factory",
  bay: 12.6,
  entry: false,
  cornice: 0.85,
};
export const westStudies = {
  3783: { ...mill, id: "703-3", name: "Heinz Building", tone: 0xa15b42, bearing: 146, frontWidth: 78.6 },
  3723: {
    id: "703-4",
    name: "David H. Koch Childcare Center",
    kind: "metal",
    tone: 0xd4d2be,
    floors: 2,
    use: "academic",
    bearing: 146,
    frontWidth: 71,
    blank: true,
    upper: true,
  },
  4028: { ...mill, id: "702-6", name: "Albany Street • NW17", bearing: 149, tone: 0x976454, frame: 0x423c33 },
  4005: { ...mill, id: "702-8", name: "Albany Street • NW22", bearing: 150, tone: 0x96533d, sill: 0xb6a48b },
  16572: {
    ...mill,
    id: "702-9",
    name: "Albany Street • NW23",
    bearing: 146,
    frontWidth: 60,
    tone: 0x9f664f,
    bay: 13.15,
  },
  17508: {
    ...mill,
    id: "699-17",
    name: "184–190 Albany Street",
    bearing: 327,
    frontWidth: 87.5,
    tone: 0x8b4631,
    sill: 0x49372f,
  },
  14045: {
    id: "666-1",
    name: "Albany Garage",
    kind: "concrete",
    tone: 0xaba99e,
    use: "civic",
    floors: 4,
    bearing: 326,
    blank: true,
  },
};

function blade(f, p, x, span, y) {
  const steel = 0x46545d;
  // Recessed glass below a projecting steel hood with fine stays.
  p.box(x, y, 1.97, span, 0.26, 4.07, steel);
  p.box(x, y + 0.23, 2, span - 0.37, 0.13, 3.87, 0x91abb4);
  for (let i = 0; i < 5; i++) {
    const a = x + span * 0.23 * (i - 2);
    p.box(a, y - 0.18, 2.11, 0.22, 0.27, 4.38, steel);
    if (f.fine && i % 2 === 0) {
      p.box(a, y + 1.49, 2, 5.08, 0.1, 0.11, 0x777f7f, Math.atan2(3.12, 4), Math.PI / 2);
      p.box(a, y + 2.96, 0.13, 0.31, 0.47, 0.46, steel);
    }
  }
}

function dock(f, p, x, width, height) {
  p.box(x, 0.1, 0.34, width + 0.48, height, 0.72, 0x383934);
  for (let i = 0; i < 4; i++) {
    const cx = x + (width * (i - 1.5)) / 4;
    p.glass(cx, 0.36, 0.82, width / 4 - 0.21, 8.04, i === 1 || i === 2 ? 5 : 4);
    p.glass(cx, 8.68, 0.82, width / 4 - 0.21, height - 9.06, 1);
    if (f.fine) {
      p.box(cx - width * 0.125, 0.22, 0.94, 0.18, height - 0.43, 0.22, 0x667075);
      if (i === 1 || i === 2) p.box(x + (i === 1 ? -0.32 : 0.32), 2.68, 1.07, 0.14, 2.64, 0.22, 0xd4d3bc);
    }
  }
}

function ironWindow(f, p, x, y, w, h, arched, groups) {
  const { fine } = f;
  const bronze = 0x363732;
  p.glass(x, y, 0.21, w, h, 1);
  if (f.dist > (f.mobile ? 176 : 301)) return;
  p.box(x, y - 0.18, 0.11, w + 0.58, h + 0.38, 0.13, bronze);
  p.box(x, y - 0.61, 0.37, w + 0.94, 0.46, 0.78, 0x85725d);
  for (let j = 1; j < groups; j++) p.box(x + (j / groups - 0.5) * w, y, 0.28, 0.12, h, 0.21, bronze);
  if (fine)
    for (let k = 1; k < 5; k++) p.box(x, y + (h * k) / 5, 0.33, w, k === 3 ? 0.21 : 0.09, 0.17, bronze);
  if (arched) {
    const rise = 0.57;
    const vertex = (j, dy) => [x + w * (j / 8 - 0.5), y + h + dy + rise * (1 - ((j - 4) / 4) ** 2)];
    if (fine)
      for (let i = 0; i < 8; i++) {
        p.form(
          [vertex(i, 0.06), vertex(i + 1, 0.06), vertex(i + 1, 0.88), vertex(i, 0.88)],
          0.27,
          i % 2 ? 0x884a32 : 0x955339,
        );
      }
    p.form(
      Array.from({ length: 9 }, (_, j) => vertex(j, -0.04)),
      0.23,
      bronze,
    );
  }
}

export function albanyMill(f, p) {
  const { w, h, front, row } = f;
  if (!front) {
    // The survey picks up several much lower sheds on 184–190.
    if (row !== 17508 || h >= 21 || w < 10) return false;
    const count = Math.round(w / 13.45),
      pitch = (w - 1.28) / count;
    p.box(w / 2, h - 0.71, 0.37, w, 0.77, 0.88, 0x714836);
    for (let j = 0; j < count; j++)
      ironWindow(f, p, 0.64 + pitch * (j + 0.5), h * 0.2, pitch * 0.69, h * 0.58, false, 3);
    return true;
  }
  const paired = row === 17508;
  const n = paired ? 5 : Math.round(w / 11.56),
    pitch = (w - 4.76) / n;
  const height = h * 0.31;
  const ledge = paired ? 0x5e4534 : 0x915944;
  p.box(w / 2, 0.17, 0.2, w, 1.42, 0.58, 0x9b8c78);
  p.box(w / 2, h - 2.51, 0.39, w, 0.83, 0.87, ledge);
  p.box(w / 2, h - 1.71, 0.56, w, 0.67, 1.26, paired ? 0x674338 : 0x745341);
  p.box(w / 2, h - 0.31, 0.34, w, 0.34, 0.79, 0xa18f7a);
  p.box(w / 2, h * 0.48, 0.28, w, 0.29, 0.66, ledge);
  for (let j = 0; j < n; j++) {
    const x = 2.38 + (j + 0.5) * pitch;
    if (j > 0) {
      p.box(x - pitch * 0.5, 0.23, 0.32, 1.01, h - 2.52, 0.73, ledge);
      p.box(x - pitch * 0.5, h - 3.21, 0.38, 1.34, 0.71, 0.85, paired ? 0x85513b : 0x89553d);
    }
    for (let i = 0; i < 2; i++) {
      const y = height * 0.24 + i * h * 0.46;
      if (paired) {
        for (let side of [-1, 1])
          ironWindow(f, p, x + side * pitch * 0.18, y, pitch * 0.32, height, false, 2);
      } else if (row === 4005 && i === 0 && j === 3) {
        dock(f, p, x, pitch * 0.79, height + 1.19);
        p.box(x, height + 1.44, 0.61, pitch * 0.96, 0.65, 1.29, 0xb7ac96);
      } else {
        ironWindow(f, p, x, y, pitch * 0.593, height, i > 0 && row !== 16572, 2);
      }
    }
  }
  return true;
}

export function heinz(f, p) {
  const { w, h, bearing } = f;
  if (bearing < 143 || bearing > 149) return false;
  const n = f.front ? 6 : 7;
  const pitch = w / n;
  const front = f.front;
  p.box(w / 2, h - 0.77, 0.34, w, 0.77, 0.86, 0x704c3d);
  p.box(w / 2, 0.03, 0.12, w, 1.19, 0.38, 0x887466);
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    if (front && (i === 2 || i === 3)) continue;
    ironWindow(f, p, x, 3.32, pitch * 0.636, 9.58, false, 3);
    if (front) ironWindow(f, p, x, 18.54, pitch * 0.636, 9.41, false, 3);
  }
  if (front) {
    const c = w / 2;
    dock(f, p, c, 15.5, 13.33);
    blade(f, p, c, 16.81, 9.23);
    ironWindow(f, p, c, 14.46, 15.73, 13.03, false, 5);
    p.box(c, 28.46, 0.36, 19.9, 0.74, 0.97, 0x6d4b39);
    for (let k of [-1, 1]) p.box(c + k * 9.11, 0.17, 0.45, 1.62, 28.4, 0.99, 0x874a35);
  }
  return true;
}

export function koch(f, p) {
  const { w, h, base, bearing } = f;
  if (w < 9) return true;
  const front = bearing > 140 && bearing < 150;
  const n = Math.max(1, Math.round(w / 22.1)),
    pitch = w / n;
  const rows = h > 17 ? 2 : 1;
  const rise = h / rows;
  p.box(w / 2, h - 0.29, 0.21, w, 0.3, 0.52, 0xe3e2dd);
  for (let i = 0; i < rows; i++) {
    const y = i * rise;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * pitch;
      const light = (front && base > 0) || (front && w > 42 && w < 45 && i === 1 && j === 1);
      const aqua = (i === 1 && w > 54) || (j % 3 === 0 && w < 43);
      const tone = light ? 0xe8c33d : aqua ? 0x5cb8bb : 0xd6d2be;
      p.box(x, y + 0.13, 0.17, pitch - 0.12, rise - 0.47, 0.31, tone);
      if (light) continue;
      if (front && i === 0 && w > 70 && j === n - 1) {
        dock(f, p, x, 14.7, rise - 0.75);
        continue;
      }
      const span = Math.min(pitch * 0.71, 8.23),
        height = 5.85;
      p.box(x, y + 2.34, 0.41, span + 0.53, height + 0.49, 0.25, 0xe6e2d9);
      p.glass(x, y + 2.58, 0.59, span, height, 4, 0.42);
      p.box(x, y + 2.49, 0.68, 0.16, height + 0.14, 0.23, 0xcfcfca);
      for (let k of [1, 2]) p.box(x, y + 2.55 + (k * height) / 3, 0.72, span, 0.13, 0.18, 0xd1cec3);
      if (f.fine)
        for (let k = 1; k < 4; k++) {
          p.box(x, y + (rise * k) / 4, 0.36, pitch, 0.053, 0.079, 0x98998e);
        }
    }
  }
  return true;
}

export function garage(f, p) {
  // Follow the original inclined surface on all short chords around
  // the helical ramp. Slat heights at the endpoints are continuous.
  const { w, h, left, right, X, bearing } = f;
  if (w < 3 || h < 24) return true;
  const slope = Math.atan2(right - left, w);
  const mid = (left + right) / 2;
  const deck = 10.29;
  const round = w < 15 && X > 5285 && (bearing < 144 || bearing >= 320);
  const shade = 0x333636,
    cement = 0x96938a;
  const strip = (x, y, width, height, depth, thick, color) => {
    p.box(x, y - height / 2, depth, width / Math.cos(slope) + 0.05, height, thick, color, slope);
  };
  if (!round && h > 50) {
    for (let i = 0; i < 4; i++) p.glass(w / 2, 4.82 + i * deck, 0.14, w * 0.43, 6, 4);
    return true;
  }
  const spans = Math.max(1, Math.round(w / 19.14));
  for (let i = 0; i < 4; i++) {
    const top = mid - i * deck;
    if (top < 4) continue;
    strip(w * 0.5, top - 1.53, w, 3.04, 0.33, 0.88, cement);
    strip(w * 0.5, top - 0.15, w, 0.31, 0.49, 0.93, 0xb0aca2);
    strip(w * 0.5, top - 3.52, w, 0.91, 0.33, 0.78, 0x686863);
    strip(w * 0.5, top - 6.99, w, 6.11, 0.14, 0.21, shade);
    if (f.fine || round) {
      strip(w * 0.5, top - 8.71, w, 0.19, 0.42, 0.21, 0x7b7a70);
      strip(w * 0.5, top - 9.21, w, 0.18, 0.42, 0.18, 0x7b7a70);
    }
  }
  for (let k = 0; k <= spans; k++) {
    const x = (k * w) / spans;
    const high = left + ((right - left) * k) / spans + 0.34;
    p.box(x, 0, 0.82, round ? 0.58 : 1.39, high, 1.67, 0x8b8980);
    if (f.fine) p.box(x, 0.34, 1.64, round ? 0.49 : 1.21, high - 0.24, 0.24, 0xa6a39b);
  }
  return true;
}
