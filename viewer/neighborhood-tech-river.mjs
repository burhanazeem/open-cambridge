// The lower end of River Street, toward the crossing with Putnam.
// Local z is positive toward the street, y is height above the shell's base.
import { faces, near, sash, portal, iron, cement } from "./neighborhood-tech-detail.mjs";

export const river = {
  4213: {
    id: "681-5",
    name: "River Street market",
    kind: "brick",
    tone: 0x9c543d,
    floors: 2,
    use: "shop",
    bearing: 336.9,
    frontWidth: 39.2,
    roof: 0x627267,
    upper: true,
    inset: 25,
    section: true,
    blank: true,
  },
  4326: {
    id: "681-1",
    name: "330 River pharmacy",
    kind: "stucco",
    tone: 0xd4c8b3,
    floors: 1,
    use: "shop",
    bearing: 336.9,
    frontWidth: 27.2,
    roof: 0xaf633c,
    blank: true,
  },
  4444: {
    id: "630-16",
    name: "River and Putnam shops",
    kind: "stucco",
    tone: 0xc7ac79,
    floors: 1,
    use: "shop",
    bearing: 154.5,
    frontWidth: 75,
    roof: 0x6d645c,
    blank: true,
  },
  17175: {
    id: "671-11",
    name: "Row 300",
    kind: "brick",
    tone: 0x924c3d,
    floors: 3,
    use: "residential",
    bearing: 335,
    frontWidth: 34.7,
    roof: 0x5b5654,
    blank: true,
  },
  4442: {
    id: "659-15",
    name: "77 Pleasant",
    kind: "brick",
    tone: 0x6c3d32,
    floors: 1,
    use: "shop",
    bearing: 131.5,
    frontWidth: 34.2,
    roof: 0x6d665d,
    blank: true,
  },
  4448: {
    id: "636-12",
    name: "Putnam fish market",
    kind: "wood",
    tone: 0xa6bfd2,
    floors: 2,
    use: "shop",
    bearing: 81,
    frontWidth: 16,
    sourceHeight: 33.2,
    height: 18.8,
    peak: 25.4,
    roof: 0x544f49,
    blank: true,
  },
};
const cream = 0xe6deca,
  spruce = 0x245341,
  claret = 0x9e2636,
  concrete = 0xbcae95;

function awning(f, p, x, y, w, d, color, stripe = null) {
  const e = x - w / 2,
    end = x + w / 2;
  const ribbon = (a, b, z, hex) =>
    p.form(
      [
        [a, y, z],
        [b, y, z],
        [b, y - d * 0.55, d + z],
        [a, y - d * 0.55, d + z],
      ],
      0,
      hex,
      "plan",
    );
  ribbon(e, end, 0.16, color);
  for (const a of [e, end])
    p.form(
      [
        [a, y, 0.16],
        [a, y - d * 0.55, 0.16],
        [a, y - d * 0.55, d + 0.16],
      ],
      0,
      color,
      "side",
    );
  p.box(x, y - d * 0.55 - 0.4, d + 0.14, w, 0.42, 0.132, color);
  if (!stripe || !f.fine) return;
  for (let a = e + 0.4; a < end - 0.23; a += 0.51) ribbon(a, a + 0.068, 0.23, stripe);
}

function gabledLight(f, p, x, z, w, base) {
  // Set back at the plane of a dormer in the City roof.
  const y = base + 0.19,
    half = w / 2;
  p.form(
    [
      [x - half, base],
      [x + half, base],
      [x, base + w * 0.523],
    ],
    z,
    cream,
  );
  if (f.fine)
    for (let t = -half + 0.81; t < half - 0.62; t += 0.79) {
      const h = (half - Math.abs(t)) * 0.523 - 0.22;
      if (h > 0.13) p.box(x + t, y, z + 0.067, 0.21, h, 0.12, 0xa8a391);
    }
  for (const s of [-1, 1])
    p.box(x + s * w * 0.25, base + w * 0.2615, z + 0.18, w * 0.746, 0.37, 0.51, cream, -s * 0.808);
}

function market(f, p) {
  const { w, h } = f;
  if (f.base > 0) {
    if (h > 13 && w > 56) {
      f.kind = "wood";
      f.tone = 0x888997;
      p.box(w / 2, 0, 0.067, w, h, 0.18, 0x888997);
      p.box(w / 2, h - 0.41, 0.42, w, 0.51, 1.24, cream);
      for (let x = 6; x < w - 5; x += 9.98) p.box(x, 0, 0.17, 0.57, h, 0.45, cream);
      for (const x of [14.2, 24.2, 44.2, 54.2]) sash(f, p, x, 2.35, 4.75, 8.61, 2, 2, cream, 0, 0.265);
    }
    return true;
  }
  if (w < 10) return true;
  const broad = h > 31,
    deep = h > 41;
  const top = broad ? 21.1 : h - 0.22;
  if (broad) {
    p.box(w / 2, top, 0.043, w, h - top, 0.129, 0x868794);
    p.box(w / 2, top - 0.19, 0.25, w, 0.51, 0.65, cream);
    const bays = Math.max(2, Math.round(w / 10.8));
    for (let i = 0; i <= bays; i++) {
      const x = (i * w) / bays;
      p.box(x, top, 0.212, 0.53, h - top, 0.44, cream);
      if (f.fine) p.box(x, h - 1.65, 0.73, 0.36, 2.21, 0.44, cream, 0.0, 0);
      if (i && near(f) && !deep && i % 3 && !(f.front || (faces(f, 337) && w > 130)))
        sash(f, p, x - w / bays / 2, top + 3.86, 4.82, 8.18, 2, 2, cream, 1, 0.203);
    }
  }
  p.box(w / 2, h - 0.51, 0.42, w + 0.21, 0.82, 1.47, cream);
  p.box(w / 2, 3.71, 0.181, w, 0.38, 0.39, concrete);
  if (deep || faces(f, 173)) return true;
  if (f.front) {
    for (const x of [10.3, 28.9]) {
      portal(f, p, x, 14.71, 12.8, cream);
      p.box(x, 13.09, 3.49, 17.32, 0.68, 7.19, spruce);
      for (const sign of [-1, 1]) p.column(x + sign * 7.69, -0.29, 6.32, 0.31, 13.49, spruce);
    }
    p.box(w / 2, 14.32, 0.37, w - 0.92, 5.27, 0.78, cream);
    p.sign(w / 2, 14.78, 0.81, w - 2.13, 4.24, "WHOLE FOODS MARKET", null, spruce);
    for (let i = 0; i < 6; i++) sash(f, p, 4.1 + i * 6.2, 24.39, 5.47, 9.83, 2, 3, cream);
    gabledLight(f, p, 19.2, -2.04, 22.3, 42.8);
    return true;
  }
  if (faces(f, 337) && w > 130) {
    for (const x of [39, 81]) {
      p.box(x, h - 0.36, -1.67, 20.4, 5.56, 0.28, cream);
      for (const k of [-1, 0, 1]) sash(f, p, x + k * 6.13, h + 0.9, 5.29, 3.76, 2, 1, cream, 4, -1.31);
    }
  }
  if (faces(f, 80) && !broad) {
    portal(f, p, 34, 6.45, 13.14, cream);
    p.apron([
      [29, 0.1],
      [39, 0.1],
      [39, 8.1],
      [29, 8.1],
    ]);
    for (const x of [6.1, 12.1, 18.1, 24.1, 41, 47, 53, 59])
      sash(f, p, x, 3.03, 4.54, 10.69, 2, 3, cream, 1, 0.25);
    awning(f, p, 31.1, 18.09, 62.36, 4.74, 0x536e60, 0x345c55);
    return true;
  }
  const count = Math.max(2, Math.round(w / (broad ? 11.27 : 6.63)));
  for (let i = 0; i < count; i++) {
    const x = (w / count) * (i + 0.5);
    const framed = faces(f, 83) && i === Math.floor(count / 3);
    if (framed) {
      portal(f, p, x, w / count - 0.84, 13.44, cream);
      p.box(x, 13.3, 0.37, w / count + 1, 1, 0.96, cream);
    } else sash(f, p, x, 3.19, w / count - (broad ? 2.94 : 1.66), 10.65, broad ? 3 : 2, 3, cream, 4, 0.29);
    if (broad && faces(f, 337)) sash(f, p, x, 24.1, 5.82, 9.26, 2, 2, cream, 1);
  }
  return true;
}

function pharmacy(f, p) {
  const { w, h } = f;
  if (f.front) {
    const center = w * 0.5;
    const arch = Array.from({ length: 15 }, (_, i) => [
      center - 10 + (i * 20) / 14,
      12.18 + 1.7 * Math.sin((i * Math.PI) / 14),
    ]);
    p.form([...arch, [center + 10, 10.6], [center - 10, 10.6]], 0.32, concrete);
    p.form(
      [...arch.map(([x, y]) => [x, y - 0.42]), [center + 10, 11.04], [center - 10, 11.04]],
      0.38,
      0x938477,
    );
    for (const s of [-1, 1]) {
      p.box(center + s * 11.51, -0.4, 0.27, 4.13, 11.67, 0.74, 0x77574d);
      portal(f, p, center + s * 4.72, 9.31, 10.94, cream);
      p.box(center + s * 7.07, 25.33, 0.27, 22.46, 0.51, 0.87, 0xb37247, -s * 0.881);
    }
    p.sign(center, 16.63, 0.31, 19.3, 3.57, "WALGREENS", null, claret);
    const circle = (radius) =>
      Array.from({ length: 23 }, (_, i) => [
        center + radius * Math.cos((i * Math.PI * 2) / 23),
        24.19 + radius * Math.sin((i * Math.PI * 2) / 23),
      ]);
    p.form(circle(2.49), 0.15, 0xbfa88e);
    p.form(circle(2.12), 0.21, 0x645a4e);
    if (f.fine)
      for (let i = -3; i <= 3; i++)
        p.box(center, 24.16 + i * 0.48, 0.34, 2 * Math.sqrt(4 - i * i * 0.23), 0.16, 0.2, 0xb9a58a);
    return true;
  }
  if (h < 19) {
    portal(f, p, w / 2, w - 0.52, 10.64, cream);
    return true;
  }
  p.box(w * 0.5, h - 0.46, 0.23, w, 0.48, 0.89, cream);
  p.box(w * 0.5, 14.19, 0.24, w, 0.56, 0.63, concrete);
  p.box(w * 0.5, -0.28, 0.11, w, 3.74, 0.41, 0x806052);
  const bays = Math.max(1, Math.round(w / 14.11));
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) * w) / bays;
    p.box(x - (w / bays) * 0.5, 3.46, 0.23, 1.55, 10.74, 0.55, 0x896c5e);
    if ((faces(f, 337) || faces(f, 247)) && i < (w > 85 ? 3 : bays)) {
      sash(f, p, x, 3.76, w / bays - 1.69, 7.1, 4, 2, cream, 4, 0.33);
      p.box(x, 3.76, 0.56, w / bays - 1.64, 0.47, 0.15, 0x525d87);
    }
    if (f.fine && i % 2 === 1) p.box(x, 18.36, 0.48, 1.54, 1.03, 1.22, 0x5a554a);
  }
  if (faces(f, 247) && w > 92) {
    p.sign(23.8, 17.37, 0.44, 31.4, 3.09, "WALGREENS   PHARMACY", null, claret);
    awning(f, p, 6.8, 14.67, 13.74, 3.45, 0xa35232, 0x7d442f);
  }
  return true;
}

function shop(f, p) {
  const { w, h } = f;
  p.box(w / 2, -0.34, 0.099, w, 2.79, 0.24, 0x564939);
  p.box(w / 2, h - 0.16, 0.09, w, 0.22, 0.43, concrete);
  if (!f.front && !faces(f, 244)) return true;
  const cloth = 0x543a40,
    pin = 0x806064;
  for (const x of f.front ? [9.55, 32, 55.5, 69.1] : [22.2]) {
    const width = x > 60 ? 8.33 : 9.04;
    sash(f, p, x, 2.95, width, 5.91, 1, 1, iron, 2, 0.28);
    awning(f, p, x, 10.71, width + 1.31, 3.06, cloth, pin);
    if (f.fine) p.box(x, 2.66, 0.33, width + 0.61, 0.29, 0.59, iron);
  }
  const plaque = (x, width) => p.sign(x, 11.35, 0.38, width, 1.97, "RIVERSIDE PIZZA", 0xe8dfc8, 0x9e4135);
  if (!f.front) {
    plaque(22.12, 14.77);
    return true;
  }
  plaque(10.21, 16);
  for (const x of [20.5, 43.3, 62.81]) {
    p.box(x, -0.29, 0.27, 4.55, 9.23, 0.58, 0x42332a);
    p.glass(x, 0.96, 0.59, 3.41, 6.85, 3, 0.85);
    if (f.fine) p.box(x - 1.3, 3.56, 0.71, 0.14, 1.13, 0.17, cement);
    if (x === 20.5) {
      const radius = 2.61;
      const arc = Array.from({ length: 11 }, (_, i) => [
        x + radius * Math.cos(i * Math.PI * 0.1),
        8.51 + radius * Math.sin(i * Math.PI * 0.1),
      ]);
      p.form(arc, 3.14, cloth);
      for (let i = 1; i < arc.length; i++) {
        const [a, y] = arc[i - 1],
          [b, t] = arc[i];
        p.form(
          [
            [a, y, 0.14],
            [a, y, 3.14],
            [b, t, 3.14],
            [b, t, 0.14],
          ],
          0,
          i % 2 ? pin : cloth,
          "plan",
        );
      }
      p.sign(x, 8.67, 3.18, 3.85, 0.94, "PIZZA", null, cream);
    } else awning(f, p, x, 10.72, 5.96, 3.02, cloth, pin);
  }
  return true;
}

function rowHouses(f, p) {
  const { w, h } = f;
  const connector = faces(f, 264) && w > 55;
  if (connector) {
    f.kind = "metal";
    f.tone = 0x7d7970;
    const count = 12,
      pitch = w / count;
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch;
      if (i % 4 === 0) portal(f, p, x, pitch - 0.17, 10, iron);
      else sash(f, p, x, 1.44, pitch - 0.32, 8.6, 2, 2, iron, 1);
      if (i % 4 === 1 || i % 4 === 2) sash(f, p, x, 16.44, pitch - 0.74, 12.09, 2, 3, iron, 5);
      else if (f.fine)
        for (let j = 0; j < 6; j++) p.box(x, 12.46 + 3.33 * j, 0.13, pitch - 0.16, 0.09, 0.17, 0x58564f);
      if (i % 4 === 0) p.box(x, 10.94, 0.97, 7.16, 0.34, 2.38, iron);
      p.box(x - pitch * 0.5, 10.56, 0.14, 0.16, h - 10.57, 0.41, 0x625c54);
    }
    p.box(w / 2, 10.1, 0.17, w, 0.47, 0.51, iron);
  } else if (h > 18 && w > 10) {
    const visible = faces(f, 263) || f.front,
      stories = h >= 31 ? 3 : 2;
    const bays = f.front ? 4 : faces(f, 263) ? 5 : Math.round(w / 10.3);
    const pitch = (w - 2.89) / bays,
      height = (h - 2.48) / stories;
    for (let i = 0; i < bays; i++) {
      const x = 1.445 + pitch * (i + 0.5);
      for (let j = 0; j < stories; j++) {
        const y = height * j + (j ? 2.6 : 1.47);
        if (!j && ((f.front && i === 0) || (faces(f, 263) && i === (w > 41 ? 0 : 3)))) {
          portal(f, p, x, 5.77, 9.86, iron, f.front ? "300" : null);
          if (f.front)
            p.apron([
              [x - 4, 0.1],
              [x + 4, 0.1],
              [x + 4, 7.16],
              [x - 4, 7.16],
            ]);
          continue;
        }
        const d = Math.min(4.68, pitch - 1.8);
        sash(f, p, x, y, d, height - (j ? 4.24 : 2.73), 2, 2, iron, 0);
        if (visible && near(f)) {
          p.box(x, y - 0.35, 0.23, d + 0.74, 0.36, 0.69, cream);
          p.box(x, y + height - (j ? 4.16 : 2.65), 0.29, d + 0.85, 0.48, 0.68, concrete);
        }
      }
    }
    if (visible) p.box(w / 2, 25.11, 0.24, w, 0.41, 0.63, cream);
  }
  p.box(w / 2, h - 0.68, 0.66, w + 0.68, 0.71, 1.82, 0x4b4540);
  if (f.fine && h > 28)
    for (let x = 1; x < w - 0.92; x += 4) p.box(x, h - 1.52, 0.59, 0.35, 1.14, 1.63, iron);
  return true;
}

function tiles(f, p) {
  const { w, h } = f;
  if (!f.front) return true;
  const x = w * 0.54;
  p.box(w / 2, 0, 0.05, w - 3.6, 13.05, 0.21, 0xded9cf);
  for (const s of [-1, 1]) {
    const left = s < 0 ? 2.07 : x + 4.35,
      right = s < 0 ? x - 4.37 : w - 2.07,
      center = (left + right) * 0.5;
    sash(f, p, center, 5.13, right - left, 5.23, 3, 2, 0xe5e5dc, 4, 0.24);
    if (f.fine) {
      for (let y = 0.57; y < 4.76; y += 0.54)
        p.box(center, y, 0.161, right - left + 0.31, 0.045, 0.052, 0x938f86);
      for (let a = left; a < right; a += 1.05) p.box(a, 0.35, 0.168, 0.041, 4.66, 0.051, 0x938f86);
    }
  }
  portal(f, p, x, 6.17, 10.33, 0x9c9a8f);
  for (const s of [-1, 1]) p.box(x + s * 3.69, 0, 0.38, 1.93, 10.76, 0.73, 0xd2cabd);
  p.box(w / 2, 13.14, 0.26, w - 2.61, 0.45, 0.74, concrete);
  p.box(w / 2, h - 3.6, 0.16, w, 0.47, 0.68, concrete);
  p.box(w / 2, h - 0.22, 0.17, w, 0.26, 0.56, concrete);
  if (f.fine) {
    for (let a = 2; a < w - 1.86; a += 0.41) p.box(a, h - 4.17, 0.12, 0.14, 0.63, 0.38, concrete);
    for (const s of [-1, 1]) p.box(w / 2 + s * (w * 0.5 - 1.19), h - 3.2, 0.29, 1.84, 2.76, 0.58, concrete);
  }
  return true;
}

function lobster(f, p, s) {
  const { w } = f;
  if (f.front) {
    // The eave crosses two nearly collinear frames.
    const x0 = -0.19,
      x1 = 28.49,
      mid = -12.84,
      top = s.peak;
    for (const d of [-26.1, 0.31]) {
      p.form(
        [
          [x0, 18.78, d],
          [x1, 18.78, d],
          [x1, top, mid],
          [x0, top, mid],
        ],
        0,
        s.roof,
        "plan",
      );
      p.box(14.15, 18.48, d, 28.66, 0.31, 0.38, cream);
    }
    for (const x of [0.02, 28.28])
      p.form(
        [
          [x, 18.75, 0],
          [x, top, mid],
          [x, 18.75, -25.74],
        ],
        0,
        0x96adbf,
        "side",
      );
  }
  if (f.dist > (f.mobile ? 350 : 475) || w < 10) return true;
  if (faces(f, 81)) {
    for (const x of f.front ? [5.3, 13.47] : [5.31]) {
      sash(f, p, x, 12.7, 2.63, 4.83, 1, 2, cream, 0);
      p.box(x, 12.43, 0.21, 3.48, 0.27, 0.58, cream);
      p.box(x, 17.52, 0.18, 3.33, 0.41, 0.48, cream);
    }
    if (f.fine) for (let y = 0.62; y < 18.4; y += 0.47) p.box(w / 2, y, 0.054, w, 0.052, 0.098, 0x778f9f);
    if (f.front) {
      p.box(8.74, -0.13, 0.22, 13.66, 9.66, 0.46, 0x363334);
      sash(f, p, 8.74, 1.09, 12.92, 7.22, 3, 1, iron, 2, 0.61);
      awning(f, p, 11.71, 11.83, 17.44, 2.91, claret, 0xe58070);
      p.apron(
        [
          [0.07, 0.32],
          [29.5, 0.22],
          [27.3, 67.86],
          [9.44, 67.29],
          [0.16, 35.61],
        ],
        0xb6b2ac,
      );
      p.column(26.44, 19.32, -8.13, 0.62, 6.92, cement);
      p.column(26.44, 26.24, -8.13, 1.01, 0.53, iron);
    } else {
      portal(f, p, 4.2, 5.92, 9.03, cream);
      p.box(12.34, 7.84, 0.42, 13.57, 3.77, 0.55, 0x42342a);
      p.sign(12.34, 8.02, 0.74, 13.23, 3.48, "ALIVE AND KICKING", cream, claret);
      p.column(18.67, -0.36, 0.45, 0.32, 8.29, 0x493f37);
    }
    if (near(f)) p.box(0.11, 0, 0.14, 0.39, 18.7, 0.38, cream);
  } else if (w > 24) for (let x = 5; x < w - 4; x += 8.08) sash(f, p, x, 12.67, 2.82, 4.8, 1, 2, cream, 0);
  return true;
}

export function onRiver(f, p, s) {
  switch (f.row) {
    case 4213:
      return market(f, p);
    case 4326:
      return pharmacy(f, p);
    case 4444:
      return shop(f, p);
    case 17175:
      return rowHouses(f, p);
    case 4442:
      return tiles(f, p);
    case 4448:
      return lobster(f, p, s);
  }
}
