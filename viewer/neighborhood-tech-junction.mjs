// Surveyed during construction on 8 April 2023. The public 2020 sections,
// 2021 changes and completed elevations support a light metal west tower
// closing against a six-storey brick wing. The field mesh stops at 21.66 ft.
// All added planes, including the roof, belong to the same row.
import { iron, faces, near, portal } from "./neighborhood-tech-detail.mjs";

export const junctionStudy = {
  id: "746-7",
  name: "Graduate Junction W88",
  kind: "brick",
  tone: 0x9d5d4b,
  use: "residential",
  floors: 10,
  bearing: 146.2,
  frontWidth: 184,
  frontX: 2198,
  frontY: -8075,
  roof: 0x8e8b85,
  blank: true,
  seams: true,
  peak: 100,
  sourceHeight: null,
  sourcePeak: 21.662,
  sourceDate: "2023-04-08",
};
const brick = 0xaa6550,
  metal = 0xc8c4b9,
  fold = 0xe4e1d6,
  shadow = 0x605b57;
const podium = 20,
  lowRoof = 60;

// Local origin is the SW end of the long Vassar wall of the low wing.
// The 32-foot inclined return follows the measured line of the step.
function roofs(f, p, high) {
  const { X, Y, u, v } = f;
  const cut = -36.5;
  for (const tri of f.roof) {
    const flat = tri.map(([x, y]) => [u * (x - X) + v * (y - Y), lowRoof, v * (x - X) - u * (y - Y)]);
    p.form(flat, 0, 0x9b9791, "plan");
    // Clip west of the step. A small parapet conceals the skew where
    // two slightly different survey directions meet.
    const edges = [];
    flat.forEach(([x, , z], i) => {
      const [x1, , z1] = flat[(i + 1) % 3];
      if (x <= cut) edges.push([x, high, z]);
      if (x <= cut !== x1 <= cut) edges.push([cut, high, z + ((z1 - z) * (cut - x)) / (x1 - x)]);
    });
    if (edges.length > 2) p.form(edges, 0, 0x93918b, "plan");
  }
  p.box(-37, lowRoof, -41, 1.55, high - lowRoof, 34.5, metal);
  // Screen set well inside the surveyed outline.
  p.box(-119, high - 0.08, -24, 83, 7.2, 28, 0xb4b2ac);
  p.box(-119, high + 7, -24, 83.4, 0.38, 28.4, 0x958f88);
  p.box(77, lowRoof - 0.1, -43, 92, 3.4, 17, 0x858583);
}

// The jambs flare outwards to deep folded metal panels. Keep the
// daylight opening constant even as the smaller folds drop out.
function tower(f, p, top) {
  const { w, fine } = f;
  const main = faces(f, 146);
  const count = main ? 17 : Math.floor((w - 5) / 10);
  if (count > 0) {
    const dx = (w - 3) / count;
    const step = (top - podium - 0.75) / 8;
    for (let i = 0; i < count; i++) {
      const x = 1.5 + dx * (i + 0.5);
      const opening = Math.min(dx * 0.55, 5.63);
      const a = x - opening / 2,
        b = x + opening / 2;
      if (near(f)) p.box(x, podium + 0.12, 0.15, opening + 0.51, top - podium - 0.6, 0.185, shadow);
      for (let j = 0; j < 8; j++) {
        const y = podium + 0.51 + j * step,
          h = step - 0.98;
        p.glass(x, y, 0.26, opening, h, 0);
        if (!near(f)) continue;
        // The folded sill and the inclined right return catch different light.
        p.form(
          [
            [a, y, 0.27],
            [b, y, 0.27],
            [b + 0.91, y - 0.93, 1.27],
            [a - 0.23, y - 0.93, 1.27],
          ],
          0,
          fold,
        );
        p.form(
          [
            [b, y, 0.27],
            [b, y + h, 0.27],
            [b + 0.91, y + h + 0.05, 1.27],
            [b + 0.91, y - 0.93, 1.27],
          ],
          0,
          0xb4ada4,
        );
        if (fine && !f.mobile) {
          p.box(x + opening * 0.24, y, 0.35, 0.13, h, 0.16, iron);
          p.box(x, y + 2.04, 0.35, opening, 0.14, 0.18, iron);
        }
      }
      if (near(f)) {
        p.box(a - 0.21, podium - 0.32, 0.54, 0.28, top - podium, 0.96, metal);
        p.box(b + (dx - opening) / 2, podium, 0.082, 0.09, top - podium, 0.065, 0x908b83);
      }
    }
  }
  if (near(f))
    for (let j = 0; j <= 8; j++)
      p.box(w / 2, podium + ((top - podium - 0.95) * j) / 8 - 0.26, 0.65, w, 0.36, 1.5, fold);
}

function brickWing(f, p) {
  const { w } = f;
  const end = faces(f, 56);
  const n = end ? 4 : Math.max(1, Math.floor(w / 9.2));
  const dx = end ? 9.43 : w / n;
  const step = (lowRoof - 13) / 5;
  const tall = !end && w > 100;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * dx + (end ? w * 0.21 : 0) + (tall ? Math.cos(i * 1.1) * 0.77 : 0);
    const width = Math.min(4.12, dx * 0.47);
    const panel = i % 6 === 1 || i % 6 === 4 ? 0x5e4a45 : 0x6e5a51;
    for (let j = 0; j < 5; j++) {
      const y = 13 + j * step + 0.74;
      p.glass(x, y, 0.31, width, step - 1.84, 0);
      if (near(f) && j < 4) p.box(x, y + step - 1.84, 0.24, width + 0.34, 1.99, 0.18, panel);
      if (f.fine && !f.mobile) p.box(x, y + step * 0.53, 0.42, width, 0.18, 0.18, iron);
    }
    if (near(f)) {
      for (const side of [-1, 1])
        p.box(
          x + side * (width + 0.33) * 0.5,
          13,
          0.44,
          0.35,
          lowRoof - 13,
          0.95,
          side < 0 ? 0x854a3c : 0x9b5542,
        );
      p.box(x + dx * 0.43, 13, 0.22, 0.14, lowRoof - 13, 0.36, 0x965343);
    }
  }
  for (const j of [0, 3, 5]) p.box(w / 2, 12.6 + step * j, 0.49, w, 0.89, 1, brick);
}

function curtain(f, p, top) {
  const { w } = f;
  const n = Math.ceil(w / 5.3),
    dx = w / n;
  for (let j = 0; j < Math.ceil(top / 10); j++) {
    const h = top / Math.ceil(top / 10);
    for (let i = 0; i < n; i++) p.glass((i + 0.5) * dx, 0.43 + j * h, 0.26, dx - 0.11, h - 0.39, 5, 0.41);
    p.box(w / 2, 0.16 + j * h, 0.41, w, 0.36, 0.47, iron);
  }
  for (let i = 0; i <= n; i++) p.box(i * dx, 0.09, 0.32, 0.13, top - 0.12, 0.63, iron);
}

export function graduateWest(f, p, s) {
  const { w, h, front } = f;
  if (Math.abs(h - 21.662) > 0.25) return false;
  if (front && f.roof?.length && w > 183) roofs(f, p, s.peak);
  const west = (f.X + f.u * w * 0.5 - 2121.15) * 0.83093 + (f.Y + f.v * w * 0.5 + 8125.97) * 0.55637 < -36.21;
  const hall = faces(f, 144, 2) && w > 35 && w < 39;
  const glassEnd = faces(f, 56) && w < 35;
  const height = west ? s.peak : lowRoof;
  const far = f.dist > (f.mobile ? 353 : 500);
  const cladding = far && (hall || glassEnd) ? 0x6e7f8b : west ? metal : brick;
  // Dress all fifteen existing edges, including the two short returns.
  p.box(
    w / 2,
    west ? podium : h - 0.18,
    -0.18,
    w + 0.21,
    height - (west ? podium : h - 0.18),
    0.465,
    cladding,
  );
  p.box(w / 2, height - 0.44, 0.13, w + 0.16, 0.48, 0.54, 0x484a4c);
  if (far) return true;
  if (hall || glassEnd) {
    curtain(f, p, height);
    if (glassEnd && west && w > 30) {
      portal(f, p, 15.2, 11.2, 10.96, iron, "299", 0.91);
      p.box(15.2, 11, 2.29, 12.3, 0.36, 4.67, iron);
    }
    // Existing crosswalk faces this recessed court. The paved connection
    // stops at the mapped walk and does not alter the fence or path.
    if (hall && p.apron)
      p.apron([
        [1.1, 0],
        [w - 1, 0],
        [w - 3, 38.3],
        [4.4, 38.1],
      ]);
    return true;
  }
  if (w < 8) return true;
  if (west) tower(f, p, height);
  else if (w > 40) brickWing(f, p);
  // Ground floor under the double-height colonnade and the low court.
  const south = faces(f, 146);
  const head = west ? podium : 12.7;
  if (w > 22) {
    const n = Math.max(2, Math.round(w / (west ? 15 : 10.3))),
      dx = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * dx;
      if (west && south && i < 3) continue;
      if (!west && faces(f, 56) && i === Math.floor(n / 2)) {
        portal(f, p, x, Math.min(9, dx - 0.37), 12.45, iron);
        p.box(x, 10.44, 2.07, dx + 0.4, 0.4, 4.3, iron);
      } else {
        const glass = west ? dx * 0.83 : dx * 0.56;
        p.glass(x, 1.06, 0.173, glass, head - 1.45, west ? 5 : 4);
        if (west && south && near(f)) {
          p.box(x, 12.72, 0.29, glass, 0.17, 0.25, iron);
          for (const side of [-1, 1])
            p.box(x + side * glass * 0.25, 0.93, 0.29, 0.13, head - 1.1, 0.24, iron);
        }
        if (f.fine) {
          p.box(x, 1, 0.3, 0.16, head - 1.42, 0.31, iron);
          p.box(x, 8.22, 0.29, glass, 0.15, 0.22, iron);
        }
      }
    }
  }
  p.box(w / 2, 0.03, 0.15, w, 0.8, 0.48, 0x786e66);
  p.box(w / 2, head - 0.23, 0.25, w, 0.36, 0.76, 0x72483d);
  return true;
}
