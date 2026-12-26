// River, Magazine, Putnam and Upton. All of the gables, tower tops,
// wall offsets and changes of eave are those of the surveyed buildings.
import { faces, near, portal, sash, iron, cement } from "./neighborhood-tech-detail.mjs";
const brick = 0x9b4436,
  sand = 0x916350,
  russet = 0x7b3528,
  coal = 0x28272a,
  cream = 0xe2ddcf,
  lead = 0x5b5b58;

export const civic = {
  4543: {
    id: "641-9",
    name: "River Street firehouse",
    kind: "brick",
    tone: 0x985442,
    roof: 0x4f4846,
    use: "civic",
    floors: 2,
    bearing: 332.5,
    frontWidth: 12.16,
    blank: true,
  },
  4410: {
    id: "676-1",
    name: "Grace church at 56 Magazine",
    kind: "wood",
    tone: 0xe2e0d9,
    roof: 0x575755,
    use: "civic",
    floors: 2,
    bearing: 308.36,
    frontWidth: 17.29,
    crown: [71.45, 0x5c6063, "metal"],
    upper: true,
    section: true,
    blank: true,
  },
  3867: {
    id: "717-1",
    name: "Cambridgeport Baptist Church",
    kind: "brick",
    tone: 0x8a4335,
    roof: 0xa84e39,
    crown: [55.91, 0x67514a, "stone"],
    use: "civic",
    floors: 2,
    bearing: 349.8,
    frontWidth: 18.36,
    upper: true,
    section: true,
    inset: 12,
    blank: true,
  },
  4013: {
    id: "709-3",
    name: "395 Putnam Avenue",
    kind: "brick",
    tone: 0x917055,
    roof: 0x5b636d,
    use: "civic",
    floors: 1,
    bearing: 39,
    frontWidth: 48.6,
    blank: true,
  },
  4531: {
    id: "642-26",
    name: "Amigos School",
    kind: "brick",
    tone: 0xaf6249,
    roof: 0x968776,
    use: "academic",
    floors: 3,
    bearing: 218.89,
    frontWidth: 38.54,
    upper: true,
    section: true,
    blank: true,
  },
};

function wheel(p, x, y, z, r, thick, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * (i + 0.5)) / n;
    p.box(
      x + r * Math.cos(a),
      y + r * Math.sin(a) - thick * 0.5,
      z,
      r * 2 * Math.tan(Math.PI / n) + 0.025,
      thick,
      0.13,
      color,
      a + Math.PI / 2,
    );
  }
}

// A round or two-centred head with separate extrados and reveal. Each
// profile is sampled in two halves so there is always an apex vertex.
function arch(f, p, x, y, r, ht, z, wall, fill, pointed = false, edge = 0.27) {
  const n = f.fine ? 20 : 10;
  const curve = (i, gap) => {
    const t = ((i - n / 2) * 2) / n;
    const v = pointed
      ? Math.sqrt(Math.max(0, 4 - (1 + Math.abs(t)) ** 2) / 3)
      : Math.sqrt(Math.max(0, 1 - t * t));
    return [x + t * (r + gap), y + (ht + gap) * v];
  };
  const path = Array.from({ length: n + 1 }, (_, i) => curve(i, 0));
  p.form(path, z, fill);
  if (near(f))
    for (let i = 0; i < n; i++) {
      p.form([path[i], curve(i, edge), curve(i + 1, edge), path[i + 1]], z + 0.034, wall);
    }
}

function dentils(f, p, w, y, z, color, step = 0.78) {
  if (!near(f)) return;
  const n = Math.round(w / step);
  for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, y, z, step * 0.56, 0.51, 0.35, color);
}

function firefront(f, p) {
  // In this frame the two towers span [-10.7,0] and [12.0,23.4],
  // each 0.4 feet ahead of the 12-foot central wall. The two doors
  // cross the survey seams and the sign boards cover the jambs.
  const x = f.w / 2,
    bronze = 0x295646;
  p.box(x, -0.14, 0.53, 31.22, 13.13, 0.57, 0x403328);
  for (const s of [-1, 1]) {
    const a = x + 7.57 * s,
      span = 13.37;
    p.box(a, 0.14, 0.92, 14.36, 12.79, 0.61, bronze);
    for (let i = 0; i < 4; i++)
      p.glass(
        a + span * (i / 4 - 0.375),
        0.38,
        1.27,
        span / 4,
        11.85,
        5,
        0.12 + i * 0.21 + (s < 0 ? 0.11 : 0),
      );
    for (let i = 0; i <= 4; i++) p.box(a + span * (i / 4 - 0.5), 0.34, 1.36, 0.28, 12.08, 0.31, bronze);
    for (let i = 0; i <= 6; i++) p.box(a, 0.36 + (11.86 * i) / 6, 1.36, span, 0.27, 0.28, bronze);
    p.box(a, 12.78, 1.08, 14.76, 1.61, 0.49, 0x302225);
    p.sign(a, 12.92, 1.41, 14.09, 1.33, s < 0 ? "ENGINE CO. NO. 6" : "HOSE NO. 6", 0x211f20, 0xee7e74);
    p.box(x + s * 15.72, 0.14, 0.71, 2.06, 14.36, 0.69, brick);
    p.box(x + s * 15.74, 14.37, 0.91, 2.41, 0.39, 1.21, sand);
    p.box(x + s * 15.87, 10.99, 0.84, 2.06, 0.38, 1.19, sand);
  }
  p.box(x, 0.13, 1.04, 2.94, 12.53, 0.91, brick);
  p.box(x, 14.32, 0.63, 33.28, 0.98, 0.96, sand);
  p.sign(x, 14.27, 1.19, 14.46, 1.02, "CAMBRIDGE FIRE DEPT", null, 0x4b342b);
  // Small lantern hung between the apparatus doors.
  p.box(x, 9.89, 1.74, 0.39, 2.56, 0.56, coal);
  p.box(x, 11.74, 2.25, 0.22, 0.27, 1.57, coal);
  p.box(x, 10.24, 2.79, 0.98, 1.35, 0.93, 0xf7eed9);
  p.box(x, 11.54, 2.79, 1.34, 0.17, 1.21, coal);
  p.box(x, 10.16, 2.79, 1.11, 0.19, 1.09, coal);
  for (const d of [-1, 1]) p.box(x + d * 0.52, 10.27, 3.18, 0.1, 1.39, 0.11, coal);
  if (f.fine) {
    p.box(x, 3.47, 1.63, 0.67, 0.94, 0.34, 0xa63629);
    wheel(p, x - 15.82, 8.44, 1.28, 0.24, 0.13, 0xb43b2f, 10);
    p.box(x, 6.17, 1.53, 0.87, 0.55, 0.18, 0x40453c);
  }
  for (const a of [x - 3.94, x, x + 3.94]) {
    sash(f, p, a, 16.2, 2.84, 5.94, 1, 2, coal, 5, 0.38);
    arch(f, p, a, 22.18, 1.55, 1.76, 0.43, russet, 0x4a657a, false, 0.48);
    if (f.fine) {
      for (const dx of [-0.7, 0, 0.7]) p.box(a + dx, 19.25, 0.54, 0.063, 3.94, 0.08, coal);
      for (let j = 0; j < 3; j++) p.box(a, 19.91 + j * 0.81, 0.54, 2.88, 0.061, 0.08, coal);
    }
  }
  p.box(x, 25.1, 0.4, f.w, 0.43, 0.98, russet);
  dentils(f, p, f.w, 24.6, 0.65, 0x8c3d2c);
  p.apron?.([
    [-10, 0.17],
    [23, 0.17],
    [22.8, 6.53],
    [-10.12, 6.53],
  ]);
}

function fire(f, p) {
  const { w, h } = f;
  if (f.front) firefront(f, p);
  if (faces(f, 333, 2)) {
    if (!f.front) {
      const x = w / 2;
      p.box(x, 16, 0.22, 5.81, 8.51, 0.48, russet);
      sash(f, p, x, 16.57, 3.72, 6.13, 1, 2, coal, 5, 0.57);
      if (f.fine)
        for (let i = 0; i < 3; i++) {
          p.box(x, 20.11 + i * 0.83, 0.74, 3.77, 0.074, 0.095, coal);
          p.box(x + (i - 1) * 0.92, 19.68, 0.74, 0.071, 3.04, 0.091, coal);
        }
      p.form(
        [
          [x - 2.5, 22.87],
          [x + 2.5, 22.87],
          [x + 3.15, 24.17],
          [x - 3.15, 24.17],
        ],
        0.63,
        0x924534,
      );
      p.box(x, 24.75, 0.2, 6.03, 0.32, 0.64, russet);
      for (const s of [-1, 1]) {
        p.box(x + s * 3.74, 14.6, 0.36, 1.66, 10.95, 0.76, brick);
        p.box(x + s * 3.74, 14.98, 0.54, 1.98, 0.53, 1.14, 0x804c38);
      }
      dentils(f, p, w, 26.48, 0.38, russet, 0.5);
      p.box(x, h - 0.7, 0.33, w, 0.38, 0.83, russet);
    }
    p.box(w / 2, h - 0.35, 0.44, w + 0.41, 0.35, 1.04, 0x4a4b44);
  } else if (w > 18.01) {
    const n = w > 50 ? 6 : 2;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      sash(f, p, x, 16.32, 3.47, 6.57, 1, 2, coal, 1, 0.27);
      if (faces(f, 62) && i === 5) {
        p.box(x, 0, 0.23, 4.11, 9.22, 0.47, bronzeDoor);
        sash(f, p, x, 3.08, 2.72, 4.97, 1, 2, coal, 3, 0.55);
      } else sash(f, p, x, 4.54, 3.51, 6.43, 1, 2, coal, 1, 0.27);
      if (near(f)) p.box(x, 15.93, 0.45, 4.33, 0.39, 0.94, sand);
    }
    p.box(w / 2, h - 0.56, 0.29, w, 0.54, 0.74, russet);
  }
  return true;
}
const bronzeDoor = 0x304d42;

function belfry(f, p, side, base, white) {
  const { w } = f;
  const n = white ? 3 : 4,
    pitch = (w - 2.12) / n;
  const height = white ? 11.8 : 8.54,
    y = (white ? 47.32 : 42.21) - base;
  if (y < -0.16) return;
  const r = pitch * (white ? 0.42 : 0.29);
  for (let i = 0; i < n; i++) {
    const x = 1.06 + pitch * (i + 0.5);
    const cap = white ? 2.38 : 1.23;
    p.box(x, y, 0.14, r * 2, height - cap, 0.32, white ? 0x413c37 : 0x271d1b);
    arch(
      f,
      p,
      x,
      y + height - cap,
      r,
      cap,
      0.31,
      white ? 0xd0cbbd : russet,
      white ? 0x413c37 : 0x271d1b,
      white,
    );
    if (near(f)) {
      for (const s of [-1, 1]) {
        const a = x + s * r;
        if (white) p.column(a, y, 0.36, 0.38, height - cap, cream);
        p.box(a, y + height - cap - 0.36, 0.39, 0.56, 0.32, 0.78, white ? 0xece7d8 : brick);
      }
      if (f.fine)
        for (let j = 1; j < 7; j++)
          p.box(x, y + (j * (height - cap)) / 7, 0.32, 2 * r - 0.23, 0.13, 0.11, white ? 0x615954 : 0x433029);
    }
  }
  p.box(w / 2, y - 0.76, 0.39, w + 0.61, 0.62, 1.14, white ? 0xe5e0d3 : 0x783022);
  p.box(w / 2, y + height + 1.41, 0.33, w + 0.47, 0.4, 0.97, white ? 0xe7e2d8 : russet);
  dentils(f, p, w, y + height + 1.96, 0.49, white ? 0xbcb8ad : brick, 0.91);
  p.box(w / 2, side - base - 1.14, 0.6, w + 1.42, 0.43, 1.51, white ? cream : 0x612721);
  p.box(w / 2, side - base - 0.41, 0.65, w + 1.68, 0.39, 1.67, white ? lead : 0x592b25);
}

function lancet(f, p, x, y, w, h, z = 0.28) {
  const r = w / 2,
    ht = r * 1.35;
  if (ht + 0.66 > h) return;
  sash(f, p, x, y, w, h - ht, 2, 3, lead, 4, z);
  arch(f, p, x, y + h - ht, r, ht, z + 0.12, lead, 0x4e5d62, true);
  p.box(x, y - 0.26, z, w + 0.49, 0.27, 0.91, 0xafa99d);
}

function tracery(f, p) {
  const { w } = f,
    x = w / 2;
  const metal = 0x504840;
  const width = 16.31,
    y = 28.61;
  sash(f, p, x, 18.32, width, 10.3, 3, 2, metal, 4, 0.41);
  for (const s of [-1, 1]) {
    p.box(x + s * width * 0.5, 18.07, 0.53, 0.46, 10.77, 0.71, metal);
    p.box(x + (s * width) / 6, 18.16, 0.54, 0.4, 10.55, 0.56, metal);
  }
  arch(f, p, x, y, width * 0.5, 9.71, 0.55, metal, 0x475659, true, 0.51);
  p.box(x, y - 0.12, 0.64, width, 0.37, 0.23, metal);
  if (near(f)) {
    for (const [dx, dy, r] of [
      [0, 4.55, 2.52],
      [4.84, 2.59, 1.74],
      [-4.84, 2.59, 1.74],
    ]) {
      wheel(p, x + dx, y + dy, 0.73, r, 0.18, 0x918475, f.fine ? 18 : 11);
    }
    p.box(x, y, 0.71, 0.17, 9.34, 0.24, metal);
    p.box(x, y + 4.42, 0.78, 11.81, 0.16, 0.24, metal);
    for (const s of [-1, 1]) p.box(x + s * 2.72, y, 0.71, 0.16, 3.92, 0.19, metal);
  }
  p.box(x, 17.82, 0.52, width + 1.33, 0.45, 1.21, cream);
  sash(f, p, x, 4.36, 15.19, 8.53, 4, 2, metal, 4, 0.36);
  for (let j = 0; j < 5; j++) p.box(x + (j - 2) * 3.8, 4.29, 0.41, 0.49, 8.63, 0.89, cream);
  p.box(x, 13.04, 0.56, 16.96, 0.36, 1.24, cream);
  p.box(x, 14.14, 0.53, w + 0.33, 0.54, 1.23, cream);
  for (let k = 0; k < 4; k++) p.box(2.81 + (k * (w - 5.62)) / 3, 42.95, 0.38, 0.76, 2.67, 0.96, 0xbdb2a4);
  for (const s of [-1, 1]) {
    // Follow the retained gable, 13.5 ft above the 46-foot eave.
    p.box(x + s * w * 0.25, 52.16, 0.33, 19.67, 0.48, 0.78, cream, -s * 0.764);
  }
}

function grace(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  if (w < 4.2) return true;
  const tower = base + h > 62 && w > 15 && w < 19;
  if (tower) belfry(f, p, 63.9, base, true);
  if (f.front) {
    // Granite base, red arch, blue-grey doors and a tiny fanlight.
    p.box(x, -0.39, 0.24, w, 14.5, 0.47, 0x79695b);
    if (f.fine)
      for (let j = 0; j < 11; j++) {
        const n = 6 + (j % 2);
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) * w) / n;
          if (Math.abs(a - x) < 4.41) continue;
          p.box(
            a,
            0.32 + j * 1.19,
            0.49,
            w / n - 0.11,
            1.14,
            0.14,
            [0x746657, 0x807263, 0x978473][(i + j) % 3],
          );
        }
      }
    p.box(x, 0.95, 0.58, 8.74, 8.86, 0.47, 0x6f2f25);
    arch(f, p, x, 9.78, 4.39, 4.36, 0.87, russet, 0x302927, false, 0.54);
    p.box(x, 1.62, 0.88, 7.16, 8.32, 0.28, 0x768480);
    p.box(x, 1.51, 1.06, 0.21, 8.58, 0.19, lead);
    for (const sign of [-1, 1]) {
      p.box(x + sign * 1.66, 2.41, 1.08, 2.41, 3.16, 0.15, 0x64726e);
      if (f.fine) wheel(p, x + sign * 1.66, 6.98, 1.27, 0.83, 0.24, 0x35483c, 12);
    }
    wheel(p, x, 11.64, 0.95, 1.67, 0.22, 0x9b9386, 16);
    for (let j = 0; j < 4; j++) p.box(x, -0.28, 1.01 + j * 1.21, 9.43, 2.02 - j * 0.41, 1.27, cement);
    p.apron?.([
      [3.81, 4.42],
      [13.46, 4.42],
      [13.46, 8.68],
      [3.81, 8.68],
    ]);
    lancet(f, p, 4.78, 20.11, 2.83, 7.02);
    lancet(f, p, w - 4.53, 33.06, 2.74, 7.24);
    // The scan includes the dormer solids. Glaze just the front cheek.
    p.box(x, 66.97, -0.54, 3.21, 4.24, 0.36, cream);
    p.box(x, 67.23, -0.29, 2.67, 3.64, 0.12, 0x39444b);
    p.box(x, 68.72, -0.19, 2.71, 0.13, 0.14, cream);
    p.box(x, 104.62, -8.43, 0.45, 1.76, 0.47, 0x668672);
    p.box(x, 105.64, -8.43, 1.71, 0.31, 0.32, 0x668672);
  } else if (tower && base < 1) {
    p.box(x, 0, 0.21, w, 14.11, 0.46, 0x756358);
    lancet(f, p, x, 20.69, 4, 8.31);
    lancet(f, p, w - 4.35, 33.36, 2.64, 7.04);
  } else if (faces(f, 308) && w > 25 && h > 44) tracery(f, p);
  else if (faces(f, 308) && w > 15 && w < 16.4 && h > 31) {
    p.box(x, 1.62, 0.22, 5.44, 9.83, 0.47, 0x758182);
    for (const s of [-1, 1]) {
      p.box(x + s * 2.47, 1.51, 0.61, 0.32, 9.82, 0.42, cream);
      p.box(x + s * 1.06, 2.13, 0.57, 1.87, 4.36, 0.16, 0x697770);
      sash(f, p, x + s * 1.03, 6.91, 1.89, 3.11, 2, 2, lead, 4, 0.72);
    }
    p.box(x - 1.89, 5.77, 0.71, 0.23, 0.53, 0.19, 0xb38b55);
    p.box(x, 12.03, 1.32, 7.41, 0.42, 2.74, cream);
    p.box(x, 11.51, 0.36, 6.78, 0.43, 0.95, cream);
    for (let i = 0; i < 4; i++) p.box(x, -0.21, 0.97 + i, 7.52, 1.93 - 0.4 * i, 1.08, cement);
    for (const s of [-1, 1]) lancet(f, p, x + s * 1.62, 18.5, 2.74, 8.18);
  } else if (!base && w > 18) {
    const n = Math.max(1, Math.round(w / 12.88));
    const pitch = w / n;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * pitch;
      if (h > 28) lancet(f, p, a, 15.93, 6.84, 11.97);
      sash(f, p, a, 3.57, 4.82, 6.71, 2, 2, lead, 4, 0.18);
    }
    if (h > 28) p.box(x, 13.81, 0.39, w, 0.64, 0.84, cream);
  }
  p.box(x, h - 0.61, 0.38, w + 0.32, 0.62, 1.02, cream);
  return true;
}

function baptist(f, p) {
  const { w, h, base } = f,
    x = w / 2;
  const tower = base + h > 54 && w > 11.87 && w < 16.18;
  if (tower) {
    belfry(f, p, 56.55, base, false);
    if (h > 30)
      for (const [t, y] of [
        [0.34, 36],
        [0.65, 30],
      ]) {
        if (y < base) continue;
        p.box(w * t, y - base, 0.2, 0.71, 3.47, 0.46, coal);
      }
    return true;
  }
  if (f.front) {
    const r = 5.82;
    p.box(x, 0.12, 0.21, r * 2, 6.98, 0.49, 0x352222);
    arch(f, p, x, 7.09, r, 5.41, 0.49, russet, 0x2f2020, false, 1.12);
    p.box(x, 1.06, 0.49, 8.36, 7.85, 0.26, 0x462d25);
    p.box(x, 0.73, 0.61, 0.17, 8.88, 0.18, 0x281c1a);
    for (const s of [-1, 1]) {
      for (const a of [1.16, 3.01]) {
        for (const y of [1.94, 5.41]) {
          p.box(x + s * a, y, 0.74, 1.62, 2.97, 0.23, 0x36221f);
          p.box(x + s * a, y + 0.13, 0.89, 1.36, 2.69, 0.17, 0x53352d);
        }
      }
      p.box(x + s * 0.46, 4.64, 0.97, 0.17, 0.91, 0.13, 0xa67d53);
    }
    for (let j = 0; j < 3; j++) p.box(x, -0.22, 0.63 + j * 0.75, 13.52, 1.34 - j * 0.36, 0.82, 0x706559);
    for (const s of [-1, 1]) {
      p.box(x + s * 7.45, 0.16, 0.44, 3.14, 7.05, 0.79, 0x833225);
      p.box(x + s * 7.45, 0.72, 0.56, 3.23, 0.39, 1.32, 0x935246);
      p.box(x + s * 7.45, 6.69, 0.67, 3.33, 0.46, 1.51, 0x935246);
      for (let j = -1; j <= 1; j++) p.column(x + s * 7.45 + j * 0.62, 1.17, 0.89, 0.42, 5.52, brick);
      p.box(x + s * 4.69, 19.21, 0.27, 12.35, 0.32, 0.71, 0x793125, -s * 0.718);
    }
    return true;
  }
  if (w < 9.51 || base > 0) return true;
  const triple = faces(f, 37) && w > 21 && w < 22;
  const single = (faces(f, 37) && w > 44 && w < 45) || (faces(f, 307) && w > 34.9);
  const n = triple ? 3 : single ? 1 : Math.max(1, Math.round(w / 10.72));
  for (let i = 0; i < n; i++) {
    const a = single ? (w > 40 ? w * 0.62 : w * 0.34) : ((i + 0.5) * w) / n;
    const width = triple ? 3.29 : single ? 10.58 : 4.64;
    const y = h > 18 ? 7.18 : 5.21;
    const top = single ? 16.65 : triple ? 20.47 : h - 4.8;
    sash(f, p, a, y, width, top - y, single ? 3 : 2, 3, coal, 4, 0.35);
    if (single || triple || h > 18) {
      arch(f, p, a, top, width / 2, width * 0.54, 0.42, russet, 0x3c3834, false, 0.46);
    }
    if (near(f)) p.box(a, y - 0.39, 0.31, width + 0.77, 0.32, 0.75, 0x8c503e);
  }
  p.box(x, 4.68, 0.37, w, 0.44, 0.86, 0x89614a);
  if (single) {
    for (let j = 0; j < 3; j++) sash(f, p, ((j + 0.5) * w) / 3, 1.01, 3.64, 2.57, 1, 2, coal, 4, 0.35);
    // Slender vents beneath the peak in the gable above Putnam.
    if (w > 40)
      for (let j = 0; j < 2; j++) p.box(w * 0.625, 26.1 + j * 6.22, 0.23, 1.26, 3.72, 0.48, 0x382828);
  }
  return true;
}

function putnam(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 3.76, 0.47, w + 1.03, 3.74, 1.21, 0x465775);
  p.box(w / 2, h - 0.23, 0.62, w + 1.53, 0.29, 1.37, 0x273552);
  if (f.fine)
    for (let j = 0; j < 5; j++) p.box(w / 2, h - 3.56 + j * 0.65, 1.09, w + 0.87, 0.072, 0.15, 0x687793);
  if (f.front) {
    portal(f, p, w - 5.13, 8.41, 10.14, 0x384966);
    sash(f, p, w - 14.89, 3.66, 8.44, 5.06, 1, 1, iron, 4, 0.23);
    p.box(w - 10.48, 0, 0.55, 0.74, 10.51, 0.83, 0x435172);
  } else if (faces(f, 308)) {
    for (const a of [7.26, w - 14.33]) sash(f, p, a, 4.68, 3.61, 4.48, 1, 2, iron, 4, 0.26);
    p.box(0.57, 0.07, 0.55, 0.87, 10.61, 1.11, 0x435172);
  }
  return true;
}

function amigos(f, p) {
  const { w, h, base } = f;
  if (w < 11) return true;
  if (f.front) {
    const chalk = 0xc2ac8f;
    p.box(w / 2, -0.6, 0.26, w, 26.8, 0.68, chalk);
    const step = w / 3;
    for (let i = 0; i < 3; i++) {
      const x = (i + 0.5) * step;
      p.box(x, 1.21, 0.73, 9.57, 17.31, 0.48, 0x543e32);
      portal({ ...f, rise: () => 2.11 }, p, x, 8.04, 11.63, 0x3c4541, null, 1.41);
      sash(f, p, x, 12.42, 7.99, 5.29, 3, 2, lead, 1, 1.12);
    }
    for (let i = 0; i < 4; i++) {
      const a = 1.31 + (i * (w - 2.62)) / 3;
      if (i === 1 || i === 2) {
        p.column(a, 2.15, 3.11, 3.14, 17.64, chalk);
        p.column(a, 0.32, 3.11, 3.71, 2.18, 0xc8b297);
        p.column(a, 19.24, 3.11, 3.9, 0.52, 0xcab499);
        if (near(f))
          for (let j = 0; j <= 10; j++) {
            const t = (Math.PI * j) / 10;
            p.column(a + 1.51 * Math.cos(t), 2.54, 3.11 + 1.51 * Math.sin(t), 0.18, 16.71, 0xb29e85);
          }
        continue;
      }
      p.box(a, -0.4, 1.35, 2.77, 20.88, 2.94, chalk);
      p.box(a, 19.84, 1.73, 3.45, 0.69, 3.65, 0xd4c0a6);
      if (f.fine) for (let j = 0; j < 16; j++) p.box(a, 1.23 + j * 1.13, 2.84, 2.79, 0.072, 0.11, 0x9b846c);
    }
    for (let j = 0; j < 4; j++)
      p.box(
        w / 2,
        -0.11,
        j ? 5.86 + j * 1.12 : 3.27,
        w - 5.37,
        2.41 - j * 0.51,
        j === 0 ? 6.31 : 1.14,
        cement,
      );
    p.box(w / 2, 19.73, 2.4, w + 1.13, 1.34, 5.17, 0xd6c3a4);
    p.box(w / 2, 21.07, 2.47, w, 3.64, 5.13, chalk);
    p.sign(w / 2, 21.81, 5.08, 19.12, 2.26, "AMIGOS SCHOOL", null, 0x5e4e3d);
    p.box(w / 2, 24.71, 1.27, w + 1.31, 0.63, 7.7, 0x9c866c);
    p.box(w / 2, 25.29, 1.83, w + 1.79, 0.53, 6.94, 0xcab49a);
    p.apron?.([
      [0.22, 0.1],
      [w - 0.13, 0.1],
      [w - 0.13, 24.76],
      [0.22, 24.76],
    ]);
    p.apron?.([
      [5.03, 24.76],
      [13.94, 24.76],
      [13.97, 26.69],
      [5.03, 26.67],
    ]);
    return true;
  }
  const side = faces(f, 308) || faces(f, 129);
  if (!base) {
    p.box(w / 2, -0.3, 0.21, w, 8.21, 0.49, 0x91604a);
    p.box(w / 2, 8.11, 0.34, w, 0.61, 0.91, 0xc7af92);
  }
  for (const s of [0.81, w - 0.81]) p.box(s, 0.34, 0.29, 1.48, h - 0.88, 0.68, 0xab573b);
  if (h + base > 55) {
    p.box(w / 2, h - 4.36, 0.23, w, 0.43, 0.69, 0x7c412e);
    p.box(w / 2, h - 2.27, 0.48, w + 0.78, 1.04, 1.43, 0x974935);
    if (near(f)) p.box(w / 2, h - 1.17, 0.64, w + 1.05, 0.48, 1.76, 0xc4a98a);
  }
  const n = side ? 6 : Math.max(2, Math.round(w / 7.7)),
    pitch = (w - 6.24) / n;
  for (let i = 0; i < n; i++) {
    const x = 3.12 + (i + 0.5) * pitch;
    if (!base) sash(f, p, x, 2.06, Math.min(3.68, pitch - 1.2), 4.33, 1, 2, lead, 4, 0.64);
    for (const y of [10.62, 25.14, 39.64]) {
      if (y < base || y + 10.77 > h + base) continue;
      const a = y - base,
        width = Math.min(pitch - 1.29, 3.94);
      sash(f, p, x, a, width, 10.27, 1, 2, 0x5a443a, 1, 0.29);
      p.box(x, a - 0.41, 0.31, width + 0.71, 0.42, 0.86, 0xc7b29a);
      if (near(f)) p.box(x, a + 10.32, 0.23, width + 0.71, 0.44, 0.62, 0x954733);
    }
  }
  return true;
}

export function onCivic(f, p) {
  switch (f.row) {
    case 4543:
      return fire(f, p);
    case 4410:
      return grace(f, p);
    case 3867:
      return baptist(f, p);
    case 4013:
      return putnam(f, p);
    case 4531:
      return amigos(f, p);
  }
}
