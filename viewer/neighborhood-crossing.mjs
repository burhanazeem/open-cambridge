// The compact block opposite Christina’s, including the high oriel
// of 1262/1264 between two low commercial buildings.
import { cornice, sash } from "./district-frontage.mjs";
import { shop, doorway } from "./neighborhood-market.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";
import { oriel, brackets } from "./neighborhood-bays.mjs";
import { archTrim, arched, rail, disk } from "./district-stonework.mjs";

const gray = 0x565658,
  cream = 0xe2d4b7,
  spruce = 0x365251,
  ivory = 0xf1e9d9,
  stone = 0xb9ad97;
function copperBay(f, p) {
  if (!f.front) return false;
  // Its lowest surveyed brick is 0.482 feet above the City floor.
  // Three illustrated risers return the sill to the walk.
  const { w, h } = f;
  const dark = 0x384643,
    verdigris = 0x54756e;
  shop({ ...f, base: 0 }, p, "", dark, {
    x: 0.571 * w,
    w: w * 0.792,
    h: 11.53,
    entry: 0.83,
    sill: 2,
    light: false,
    style: 2,
    seed: 0.43,
  });
  doorway(f, p, 2.372, 3.525, 8.19, 0x47352d);
  p.sign(2.372, 8.53, 0.528, 3.37, 0.81, "1264", spruce, ivory);
  p.box(w / 2, -0.48, 0.281, w, 0.56, 0.619, stone);
  for (const x of [2.372, w * 0.832]) {
    for (let k = 0; k < 2; k++) p.box(x, -0.53, 1.08 + 0.822 * k, 4.07, 0.595 - k * 0.312, 1.05, stone);
  }
  p.box(w / 2, 11.37, 0.231, w, 0.57, 0.783, dark);
  oriel(f, p, w * 0.363, 12.06, 14, 3.12, 30.78, 3, verdigris, cream, 0x37534e);
  for (const y of [14.78, 24.76, 34.78]) sash(f, p, 0.827 * w, y, 3.56, 6.22, ivory, cream, 0);
  cornice(f, p, 0x425752, 1.15);
  p.box(w / 2, h - 1.72, 0.51, w, 0.624, 1.228, verdigris);
  brackets(f, p, w / 2, h - 1.65, w - 1.16, 10, 0x46605b);
  return true;
}

function corner(f, p) {
  const { front, bearing: b, w } = f;
  if (!front && b > 175) return false;
  const clay = 0x8e5442,
    sill = 0xc7bbab;
  if (front) {
    const a = 0.296 * w;
    shop(f, p, "", 0x36423f, { x: a * 0.5, w: a - 0.58, h: 12.87, entry: 0.706, style: 1 });
    shop(f, p, "1260", 0x495757, {
      x: a + 9.07,
      w: 17.51,
      h: 12.87,
      full: true,
      entry: 0.5,
      style: 1,
      mark: "1260",
    });
    shop(f, p, "", 0x503f3e, {
      x: a + (w - a + 18.5) / 2,
      w: w - a - 18.83,
      h: 12.87,
      entry: 0.24,
      style: 2,
    });
  } else if (w > 12) {
    millWindow(f, p, w / 2, 2.43, w * 0.878, 7.69, 6, gray, sill, 1);
  } else {
    doorway(f, p, w / 2, 4.01, 8.22, gray);
  }
  f.tone = 0x9c5c49;
  p.box(w * 0.5, 12.78, 0.25, w, 1.47, 0.61, clay);
  p.box(w * 0.5, 13.91, 0.38, w, 0.57, 0.93, sill);
  p.box(w * 0.5, 14.43, 0.21, w, 0.187, 0.64, gray);
  const n = front ? 7 : w > 10 ? 3 : 1;
  for (let i = 0; i < n; i++)
    sash(f, p, ((i + 0.5) * w) / n, 17.51, Math.min(4.34, w - 0.92), 4.43, gray, sill, 1);
  cornice(f, p, gray, 0.97);
  return true;
}

function academy(f, p) {
  const { w, h } = f;
  if (!f.front) {
    if (f.bearing > 180 && f.bearing < 230) {
      const n = 5;
      for (let j = 0; j < n; j++) millWindow(f, p, ((j + 0.5) * w) / n, 4.83, 8.62, 5.73, 3, gray, stone);
      cornice(f, p, cream, 0.81);
      return true;
    }
    return false;
  }
  const wood = 0x344b50,
    colors = [0x347484, 0xc85932, 0xdba93e, 0x729653];
  p.box(w / 2, 0.08, 0.136, w, 1.63, 0.34, 0xb3a493);
  for (let i = 0; i < 7; i++) {
    const dx = w / 7,
      x = (i + 0.5) * dx;
    if (i === 4) {
      doorway(f, p, x, 7.19, 8.28, wood, cream);
      p.box(x, 8.53, 1.91, dx + 0.37, 0.472, 4.61, wood);
      p.box(x, 9.08, 2.34, dx + 0.413, 0.284, 4.09, 0x507376);
      p.sign(x, 10.35, 0.623, 14.64, 1.71, "KIDDIE ACADEMY", wood, ivory);
    } else {
      millWindow(f, p, x, 2.52, dx - 2.71, 6.99, 3, wood, stone, 1);
      if (f.fine) {
        for (let k = 0; k < 4; k++) {
          const a = x + (k - 1.5) * 1.92,
            c = colors[(i + k) % 4];
          // A row of paper cutouts on the inside of the classroom window.
          p.form(
            [
              [a - 0.47, 3.12],
              [a - 0.47, 3.94],
              [a, 4.27],
              [a + 0.47, 3.94],
              [a + 0.47, 3.12],
            ],
            0.381,
            c,
          );
          p.box(a, 3.12, 0.421, 0.206, 0.492, 0.107, cream);
        }
      }
    }
    p.box(x - dx / 2 + 0.42, 0.22, 0.26, 0.96, h - 0.55, 0.69, 0x885241);
  }
  p.box(w * 0.5, h - 2.14, 0.224, w, 0.27, 0.613, stone);
  cornice(f, p, stone, 0.89);
  return true;
}

function surgery(f, p) {
  const { bearing: b, w, h } = f;
  if (b > 200 && !f.front) return false;
  const n = Math.max(1, Math.round(w / 12));
  p.box(w / 2, 0.11, 0.099, w, 2.37, 0.37, 0x736458);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    if (f.front && i === n - 1) {
      doorway(f, p, x, 6.18, 8.71, spruce, ivory);
      p.sign(x, 9.31, 0.563, 6.95, 1.56, "126", spruce, cream);
      p.box(x, 11.39, 1.62, 9.68, 0.43, 3.93, gray);
    } else {
      millWindow(f, p, x, 4.09, w / n - 2.64, 6.83, 2, spruce, stone);
    }
  }
  p.box(w * 0.5, 12.25, 0.27, w, 0.47, 0.64, stone);
  if (h > 15) p.box(w * 0.5, h - 2.34, 0.17, w, 0.166, 0.34, gray);
  cornice(f, p, gray, 0.85);
  return true;
}

function immanuel(f, p) {
  const { w, h } = f;
  const white = 0xefe7d5,
    charcoal = 0x44403e,
    oak = 0x72513a;
  if (f.front) {
    const x = 16.01;
    rail(p, -0.69, h, x, 38.66, 0.14, 0.49, 0.92, white);
    rail(p, x, 38.66, w + 0.79, h, 0.14, 0.49, 0.92, white);
    for (const s of [-1, 1]) {
      const a = x + s * 11.63;
      arched(p, a, 13.62, 0.137, 1.83, 3.44, 5.071, charcoal, true);
      archTrim(p, a, 13.62, 0.226, 1.85, 3.46, 0.39, white, true);
      p.glass(a, 5.31, 0.219, 3.46, 8.23, 4);
      p.box(a, 4.99, 0.238, 4.59, 0.46, 0.72, white);
      for (const dx of [-1, 1]) p.box(a + dx * 1.92, 5.39, 0.16, 0.286, 8.27, 0.416, white);
      if (f.fine) for (let j = 0; j < 5; j++) p.box(a, 6.52 + 1.49 * j, 0.33, 3.55, 0.11, 0.16, white);
    }
    p.box(x, 0.17, 0.157, 14.72, 12.85, 0.34, white);
    p.box(x, 1.26, 0.45, 9.26, 9.53, 0.65, charcoal);
    for (const s of [-1, 1]) {
      const a = x + s * 2;
      p.box(a, 0.93, 0.727, 3.81, 8.91, 0.263, oak);
      p.glass(a, 4.41, 0.925, 2.71, 4.04, 4);
      p.box(a - s * 1.51, 3.48, 1.047, 0.118, 1.41, 0.193, 0xb39559);
      rail(p, x, 16.79, x + s * 8.64, 12.18, 1.17, 0.49, 3.18, white);
      p.box(x + s * 6.24, 0.43, 1.84, 0.624, 11.74, 0.67, white);
    }
    p.form(
      [
        [x - 8.36, 12.12],
        [x, 16.66],
        [x + 8.36, 12.12],
      ],
      2.62,
      0xe7ddc6,
    );
    for (let j = 0; j < 3; j++) p.box(x, 0.08, 2.09 + 1.05 * j, 14.29, 1.22 - j * 0.41, 1.99, stone);
    p.sign(x, 10.54, 2.36, 13.96, 1.42, "IMMANUEL", spruce, cream);
    p.box(x, 10.47, 1.34, 14.13, 1.66, 1.94, spruce);
    disk(p, x, 23.58, 0.14, 4.61, white);
    disk(p, x, 23.58, 0.19, 4.02, charcoal);
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6;
      rail(p, x, 23.58, x + 4.06 * Math.cos(t), 23.58 + 4.06 * Math.sin(t), 0.247, 0.126, 0.253, white);
    }
    disk(p, x, 23.58, 0.41, 0.94, 0xc5a96b);
    return true;
  }
  const n = Math.max(1, Math.round(w / 11.06));
  for (let j = 0; j < n; j++) {
    const x = (w * (j + 0.5)) / n;
    const y = h * 0.7;
    p.glass(x, 4.23, 0.177, 3.64, y - 4.23, 4);
    arched(p, x, y, 0.179, 1.83, 2.59, y, charcoal, true);
    archTrim(p, x, y, 0.205, 1.84, 2.61, 0.321, white, true);
    for (const side of [-1, 1]) p.box(x + side * 1.95, 4.16, 0.17, 0.31, y - 4.1, 0.38, white);
    p.box(x, 3.84, 0.28, 4.38, 0.46, 0.719, white);
  }
  cornice(f, p, white, 0.78);
  return true;
}
const sites = { 16737: copperBay, 7246: corner, 7087: academy, 7137: surgery, 6694: immanuel };
export function crossing(f, p, study) {
  return sites[f.row]?.(f, p, study) ?? false;
}
