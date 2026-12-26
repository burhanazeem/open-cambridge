// West of Portland. Contrast the former Polaroid blocks and the
// contemporary replacement wings facing the courts behind Main.
import { iron, cement, sash, portal, near, faces } from "./neighborhood-tech-detail.mjs";
const lab = (id, name, tone, kind, floors, bearing, fields = {}) => ({
  id,
  name,
  tone,
  kind,
  floors,
  bearing,
  use: "lab",
  blank: true,
  roof: 0x97958f,
  ...fields,
});
const white = 0xd8d5cb,
  frost = 0xc5c4bd,
  screen = 0xa9aeae,
  graphite = 0x343c40;
export const mainLabs = {
  17806: lab("655-1", "The Engine at 750 Main", white, "brick", 5, 5.7, {
    upper: true,
    section: true,
    frontWidth: 84,
    crown: [71.42, screen, "metal"],
  }),
  17807: lab("655-2", "730 Main Street", 0xd0d0c9, "concrete", 5, 5.6, {
    upper: true,
    section: true,
    crown: [63.2, screen, "metal"],
  }),
  16853: lab("658-1", "Davenport works at 710 Main", 0x9f5843, "brick", 3, 5.4, {
    sourceHeight: 79.8,
    height: 27.4,
    peak: 45.2,
  }),
  14096: lab("658-2", "700 Main Street rotunda", 0x556b73, "glass", 4, 134.5, {
    upper: true,
    section: true,
    frontWidth: 19.7,
    crown: [57.1, screen, "metal"],
  }),
};

// Shallow heads in the historic masonry, using the actual bay spacing.
function archedHead(f, p, x, y, w, depth, shade = 0x694439, trim = graphite) {
  const point = (t, b) => [x + (w / 2 + b) * t, y + (0.38 + b) * (1 - t * t) + b * 0.3];
  const n = f.fine ? 8 : 4;
  const path = Array.from({ length: n + 1 }, (_, j) => point((j * 2) / n - 1, 0));
  const band = Array.from({ length: n + 1 }, (_, j) => point((j * 2) / n - 1, 0.42));
  p.form([...path, ...band.reverse()], depth, shade);
  p.form(path, depth + 0.032, trim);
}

function intake(f, p) {
  f.tone = screen;
  f.kind = "metal";
  if (f.w < 9 || !near(f)) return true;
  for (let y = 0.62; y < f.h - 0.51; y += 1.14) p.box(f.w / 2, y, 0.11, f.w, 0.17, 0.31, 0x858b8c);
  const n = Math.max(1, Math.round(f.w / 12.87));
  for (let i = 0; i < n; i++) p.box((f.w * (i + 0.43)) / n, 0.08, 0.22, 0.16, f.h, 0.32, 0xc7cbca);
  return true;
}

// White factory skeleton. The steel lights carry through all four upper
// floors on the Main and Windsor corner. Smaller arches are grouped on
// the older, lower stretch to the east of 770.
function polaroid(f, p) {
  const { w, h } = f;
  if (w < 13 || h < 34) return true;
  const n = f.front ? 4 : Math.max(2, Math.round((w - 0.67) / 20.02)),
    dx = (w - 2.8) / n;
  p.box(w / 2, h - 1.78, 0.19, w, 1.83, 0.45, white);
  p.box(w / 2, 0.05, 0.07, w, 0.72, 0.15, frost);
  const light = h < 65;
  const levels = light ? 3 : 4;
  const dy = (h - 18.4) / levels;
  for (let i = 0; i < n; i++) {
    const x = 1.4 + dx * (i + 0.5),
      b = dx - 2.54;
    if (!light) p.box(x - dx / 2, 0.53, 0.24, 1.45, h - 0.59, 0.57, white);
    for (let j = 0; j < levels; j++) {
      const y = 17.08 + dy * j;
      const height = dy - 4.45;
      const small = light && (i < n * 0.44 || (i === n - 1 && j === 0));
      if (small) {
        for (const side of [-1, 1]) {
          const a = x + side * dx * 0.229;
          const narrow = b * 0.32;
          sash(f, p, a, y, narrow, height, 2, 3, graphite, 1);
          if (near(f)) {
            archedHead(f, p, a, y + height, narrow, 0.23, 0xb9b6ac);
            p.box(a, y - 0.42, 0.23, narrow + 0.45, 0.4, 0.57, frost);
          }
        }
      } else {
        sash(f, p, x, y, b, height, Math.max(4, Math.round(b / 2.05)), 4, graphite, 1);
        if (near(f)) {
          p.box(x, y - 0.38, 0.23, b + 0.39, 0.35, 0.57, frost);
          for (const side of [-1, 1]) p.box(x + side * b * 0.25, y, 0.282, 0.18, height, 0.31, graphite);
        }
      }
    }
    const lobby =
      (f.front && i === 1) ||
      (light && faces(f, 6) && i === n - 3) ||
      (f.row === 17807 && faces(f, 6) && i === 2);
    if (lobby) {
      p.box(x, 0.03, 0.17, b + 0.66, 13.91, 0.38, graphite);
      sash(f, p, x, 0.28, b, 13.1, 4, 1, iron, 1, 0.51);
      portal(f, p, x, 7.44, 10.26, graphite, f.row === 17807 ? "730" : light ? "750" : "770", 0.94);
      if (f.fine) {
        p.box(x, 13.87, 0.72, 1.33, 0.42, 1.53, graphite);
        p.box(x, 13.78, 1.17, 0.73, 0.16, 0.54, 0xe6dcc0);
      }
    } else {
      sash(f, p, x, 0.75, b + 0.17, 12.86, 3, 1, graphite, faces(f, 6) && (i % 3 === 2 || f.front) ? 2 : 1);
      p.box(x, 10.33, 0.23, b + 0.36, 0.59, 0.48, graphite);
      p.box(x, 0.11, 0.25, b + 0.48, 0.59, 0.62, 0x53555a);
      if (f.fine) p.box(x, 7.71, 0.26, b - 0.03, 0.21, 0.37, graphite);
    }
  }
  // At Main and Windsor the historic window bands end against a narrow
  // projecting stair on the 188-foot return. Its wall is handled separately.
  p.box(w / 2, h - 0.38, 0.32, w, 0.54, 0.78, white);
  if (w > 96) p.box(w / 2, 14.37, 0.19, w, 0.67, 0.54, 0xc9c6bd);
  return true;
}

function courtLab(f, p) {
  const { w, h } = f;
  if (w < 15) return true;
  const pale = f.row === 17807;
  const sienna = 0xb76d33;
  f.tone = pale ? white : graphite;
  f.kind = "metal";
  const n = Math.max(1, Math.round((w - 1) / 16.7)),
    dx = (w - 2.2) / n;
  const y0 = 14.46,
    dy = (h - y0 - 1.67) / 4;
  p.box(w / 2, h - 1.76, 0.22, w, 1.86, 0.54, pale ? white : graphite);
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < n; i++) {
      const x = 1.1 + dx * (i + 0.5),
        y = y0 + dy * j;
      const pitch = dx - 1.36,
        height = dy - 1.38;
      sash(f, p, x, y, pitch, height, 3, 1, graphite, 5);
      if (near(f)) {
        const left = x - pitch / 2;
        p.box(left + pitch * 0.333, y, 0.37, 0.45, height, 0.67, graphite);
        p.box(left + pitch * 0.667, y, 0.37, 0.31, height, 0.56, graphite);
        p.box(left - 0.5, y - 0.1, 0.67, 1.27, dy, 1.37, 0x394247);
        if (j === 0 || i % 2 === 0) p.box(x, y, 0.22, pitch, 1.64, 0.19, 0x718089);
      }
    }
    p.box(w / 2, y0 + dy * j - 0.78, 0.37, w, 0.74, 0.83, 0x374044);
  }
  for (let i = 0; i < n; i++) {
    const x = 1.1 + dx * (i + 0.5);
    if (pale || i % 3 === 2) sash(f, p, x, 0.41, dx - 1.08, 12.75, 3, 1, iron, 5);
    else {
      p.box(x, 0.11, 0.19, dx - 0.09, 13.4, 0.38, sienna);
      if (f.fine)
        for (let j = 1; j < 3; j++) p.box(x + dx * (j / 3 - 0.5), 0.24, 0.427, 0.076, 13.27, 0.09, 0x724729);
    }
  }
  if (pale) {
    p.box(w * 0.39, 11.31, 3.2, 25.8, 1.06, 6.41, 0x303c44);
    portal(f, p, w * 0.39, 11.1, 10.68, graphite);
    p.apron?.([
      [w * 0.39 - 15, 0],
      [w * 0.39 + 15, 0],
      [w * 0.39 + 15, 38],
      [w * 0.39 - 15, 38],
    ]);
  }
  return true;
}

function engine(f, p) {
  const { row, w, h, base } = f;
  if (base > 30) return intake(f, p);
  if (w < 9) return true;
  if (row === 17806 && faces(f, 276) && w > 185) {
    // One uninterrupted surveyed wall spans a white building, a stair
    // and the new dark wing. The last 66.6 feet turn the south corner.
    const width = 66.6,
      offset = w - width;
    polaroid({ ...f, w: offset }, p);
    const south = {};
    for (const op of ["box", "glass"]) south[op] = (x, ...parts) => p[op](offset + x, ...parts);
    south.box(width / 2, 0.02, 0.04, width, h, 0.12, graphite);
    return courtLab({ ...f, w: width }, south);
  }
  if (row === 17806 && ((faces(f, 186) && h > 65) || (faces(f, 96) && h > 65))) return courtLab(f, p);
  if (row === 17807 && faces(f, 186)) return courtLab(f, p);
  // Close unexposed seams and stair returns in plain white metal.
  if (w < 20 || (row === 17807 && faces(f, 276)) || (row === 17806 && faces(f, 96))) return true;
  return polaroid(f, p);
}

function davenport(f, p) {
  const { w, h, front } = f;
  if (front) {
    // A 45-foot parapet turns the corner over 46 feet of frontage.
    // The longer middle ridge steps twice and stops before the rear.
    p.box(w / 2, h - 0.14, -23.28, w - 0.19, 45.34 - h, 46.74, 0x9e5946);
    p.box(51.17, h - 0.17, -134, 41.42, 6.28, 172, 0x898a81);
    p.box(55.6, 33.19, -134, 21.78, 10.97, 79.43, 0x727a7b);
    if (near(f)) {
      for (let x = 0; x < 6; x++) p.box(45.91 + x * 3.93, 33.47, -134, 0.19, 10.64, 79.71, 0xacafac);
      for (let i = 0; i < 6; i++) p.box(55.6, 34.18 + 1.56 * i, -94.16, 21.87, 0.29, 0.39, 0x959d99);
    }
  }
  if (f.dist > (f.mobile ? 376 : 510) || w < 6) return true;
  const head = 45.2,
    stone = 0xb3a694,
    brick = 0x804837;
  const steel = 0x40504e;
  const upper = front || (faces(f, 95) && f.Y > -5495);
  const peak = upper ? head : h;
  const n = front ? 9 : Math.max(1, Math.round(w / 11.64));
  const dx = (w - 2.7) / n;
  p.box(w / 2, 0.02, 0.125, w, 0.96, 0.32, stone);
  p.box(w / 2, peak - 1.46, 0.23, w, 0.64, 0.63, brick);
  p.box(w / 2, peak - 0.41, 0.31, w, 0.53, 0.82, 0x965341);
  function windows(x, pitch, topOnly = false) {
    const count = topOnly || upper ? 3 : 2;
    for (let j = topOnly ? 2 : 0; j < count; j++) {
      const y = [3.43, 17.49, 31.84][j],
        b = Math.min(5.48, pitch * 0.49);
      const height = j === 2 ? 8.96 : 7.52;
      if (j === 0 && front && x > w * 0.42 && x < w * 0.58) {
        portal(f, p, w / 2, 7.06, 11.87, steel, "710");
        p.box(w / 2, 12.08, 0.62, 8.29, 0.49, 1.38, stone);
        continue;
      }
      sash(f, p, x, y, b, height, 2, 2, steel, j === 0 ? 4 : 1, 0.21);
      if (near(f)) {
        archedHead(f, p, x, y + height, b, 0.27, brick, steel);
        p.box(x, y - 0.43, 0.36, b + 0.82, 0.39, 0.87, stone);
      }
      if (f.fine && j === 2) p.box(x, y + height - 1.09, 0.35, b, 0.22, 0.27, steel);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = 1.35 + (i + 0.5) * dx;
    windows(x, dx);
    if (faces(f, 275) && w > 225 && x < 44.5) windows(x, dx, true);
  }
  if (faces(f, 275) && w > 225) {
    p.box(23.28, head - 0.54, 0.13, 46.53, 0.59, 0.67, brick);
    p.box(23.28, head - 1.29, 0.27, 46.53, 0.63, 0.53, 0x9e5a44);
  }
  if (front) {
    for (let i = 0; i < 32; i++) p.box(((i + 0.5) * w) / 32, 42.37, 0.26, 0.97, 1.58, 0.61, 0x8b4e39);
    // The small dark historical plaque next to the east corner window.
    p.box(2.1, 4.1, 0.21, 2.19, 2.29, 0.41, 0x595749);
    if (f.fine) for (let i = 0; i < 4; i++) p.box(2.1, 5.83 - 0.29 * i, 0.44, 1.46, 0.061, 0.058, 0xae9b70);
  }
  return true;
}

function rotunda(f, p) {
  const { w, h, front } = f;
  if (f.base) return intake(f, p);
  const arc = h > 67,
    lower = arc ? 10.76 : 7.97;
  const high = Math.min(h, 71.55);
  const dy = (high - lower - 0.84) / 4;
  const n = Math.max(1, Math.round(w / (arc ? 5.93 : 10.94))),
    dx = w / n;
  const fin = arc ? 0xa8b1b2 : 0xc3c6c1;
  if (!arc && faces(f, 185) && w < 50) {
    f.kind = "stone";
    f.tone = 0xcec5b7;
    return true;
  }
  for (let j = 0; j < 4; j++) {
    const y = lower + j * dy;
    p.glass(w / 2, y + 0.34, 0.12, w - 0.09, dy - (arc ? 4.38 : 2.73), 5, 0.23 + j * 0.064);
    p.box(w / 2, y, 0.21, w, 0.35, 0.48, fin);
    if (near(f)) p.box(w / 2, y + dy - 2.66, 0.17, w, 0.17, 0.37, arc ? 0x455565 : 0xbac2be);
  }
  for (let i = 0; i < n; i++) {
    const x = i * dx + 0.085;
    p.box(x, lower, 0.29, 0.18, high - lower, 0.57, arc && i % 3 ? 0x464e54 : fin);
    if (near(f) && !arc) p.box(x + dx / 2, lower, 0.25, 0.129, high - lower, 0.36, fin);
  }
  p.box(w / 2, high - 0.7, 0.48, w + 0.08, 0.87, 1.13, fin);
  if (!arc) {
    p.box(w / 2, 0.12, 0.18, w, lower - 0.08, 0.38, 0xbcb6a9);
    if (near(f)) for (let j = 0; j < n; j++) p.box(j * dx, 0.26, 0.412, 0.084, lower - 0.18, 0.091, cement);
    return true;
  }
  sash(f, p, w / 2, 0.23, w - 0.28, lower - 0.37, n, 1, graphite, 1);
  p.box(w / 2, lower - 0.59, 0.82, w + 0.15, 0.79, 1.83, fin);
  if (w > 8) p.column(0.54, -0.28, 0.94, 0.83, lower, fin);
  if (front) portal(f, p, w / 2, 12.04, 10.14, graphite, "700");
  return true;
}
export function onMainLab(f, p) {
  switch (f.row) {
    case 17806:
    case 17807:
      return engine(f, p);
    case 16853:
      return davenport(f, p);
    case 14096:
      return rotunda(f, p);
    default:
      return false;
  }
}
