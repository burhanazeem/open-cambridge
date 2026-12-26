// 322 Broadway. A shop and a separate open island canopy. Four supports
// already stand in the City mesh. Distances below use the northwest one.
import { doorway, cloth } from "./neighborhood-market.mjs";
import { onGround, pivot } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";
import { millWindow } from "./neighborhood-workshop.mjs";

const red = 0xc03636,
  navy = 0x25395c,
  cream = 0xeee7d1,
  dark = 0x36393b,
  blue = 0x355982,
  coal = 0x202325,
  bright = 0xabc0c6;

function dispenser(f, p, n) {
  p.box(0, -0.48, 0, 4.47, 0.74, 6.35, 0xaaa69b);
  p.box(0, 0.21, 0, 3.21, 2.73, 1.98, navy);
  p.box(0, 2.91, 0, 3.41, 3.08, 2.14, dark);
  p.box(0, 6, 0, 3.64, 0.56, 2.41, red);
  p.box(0, 6.51, 0, 3.69, 0.12, 2.46, cream);
  for (const s of [-1, 1]) {
    p.column(0, 0.18, 2.59 * s, 0.464, 3.23, 0xd9a345);
    p.box(0, 3.27, 1.077 * s, 2.28, 2.42, 0.184, cream);
    p.box(0, 4.23, 1.11 * s, 1.74, 1.22, 0.176, coal);
    p.box(0, 4.35, 1.22 * s, 1.49, 0.93, 0.058, bright);
    p.box(0, 2.38, 1.07 * s, 2.65, 0.489, 0.121, red);
    if (!f.fine) continue;
    p.sign(0, 1.42, 1.029 * s, 0.93, 0.921, String(n), null, cream, s > 0 ? 0 : Math.PI);
    for (let j = 0; j < 3; j++)
      p.box((j - 1) * 0.72, 3.41, 1.189 * s, 0.41, 0.38, 0.124, j === 2 ? red : blue);
    // No prices or real pump controls. A bent hose loops around each end.
    const q = pivot(p, 1.73 * s, 0, Math.PI / 2);
    const path = [
      [-0.7, 5.72],
      [-1.14, 5.03],
      [-1.32, 2.23],
      [-1.08, 1.14],
      [-0.53, 0.78],
      [0.29, 1.01],
      [0.81, 1.69],
      [0.69, 4.1],
    ];
    for (let i = 1; i < path.length; i++) rail(q, ...path[i - 1], ...path[i], 0.24 * s, 0.117, 0.11, coal);
    rail(q, 0.69, 4.04, 0.433, 4.69, 0.24 * s, 0.264, 0.25, blue);
  }
}

function pumps(f, p) {
  // Keep the hard surface within the surveyed parking footprint's hole.
  p.apron(
    [
      [-28.53, -45.06],
      [5.79, -45.06],
      [5.79, 7.37],
      [-28.53, 7.37],
    ],
    0x999997,
  );
  let n = 1;
  for (const x of [0.9, -23.64])
    for (const d of [-1.34, -38.57]) {
      const direction = d > -10 ? -1 : 1;
      const q = pivot(p, x, d, 0);
      q.box(0, 0.01, 0, 2.24, 2.04, 3.03, 0x55595c);
      q.box(0, 8.37, 0, 2.01, 1.59, 2.9, navy);
      q.box(0, 12.38, direction * 5.41, 2.17, 0.48, 11.31, dark);
      onGround(f, p, x, d + direction * 6.07, (r) => dispenser(f, r, n++), Math.PI / 2);
    }
  for (const x of [-25.26, -12.1, 2.41])
    for (const d of [-4.21, -20, -35.26]) {
      p.box(x, 12.76, d, 2.19, 0.39, 1.83, 0x575857);
      p.box(x, 12.689, d, 1.94, 0.08, 1.54, 0xf8e6ba);
    }
}

function service(f, p) {
  const { w, h } = f;
  if (f.row === 5319) {
    if (f.front) pumps(f, p);
    if (f.base > 11 && h > 3.42) {
      f.tone = red;
      p.box(w / 2, 0.013, 0.024, w, 0.173, 0.251, navy);
      p.box(w / 2, h - 0.179, 0.114, w, 0.146, 0.33, cream);
      if (f.bearing < 140)
        p.sign(w / 2, 0.684, 0.143, Math.min(w * 0.85, 35.21), 2.21, "AUTOMOTIVE CAR CARE", null, cream);
    }
    return true;
  }
  if (f.row !== 15179) return false;
  if (f.front) {
    for (const a of [w * 0.25, w * 0.75]) {
      p.box(a, 0.08, 0.119, w * 0.5 - 1.08, 10.61, 0.323, 0xbabbb4);
      for (let i = 1; i < 8; i++) p.box(a, i * 1.32, 0.32, w * 0.5 - 1.11, 0.084, 0.105, 0x888580);
      millWindow(f, pivot(p, 0, 0.31, 0), a, 4.37, w * 0.5 - 1.75, 3.28, 5, dark, cream);
    }
    p.box(w * 0.5, 10.76, 0.232, w, 2.56, 0.623, 0xbdbfb5);
    p.sign(w / 2, 11.13, 0.583, w * 0.84, 1.77, "Automotive Car Care Center", null, navy);
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 3.72],
        [0, 3.72],
      ],
      0xa09b94,
    );
  } else if (f.bearing < 35 && w > 9) {
    doorway(f, p, 3.06, 3.72, 8.38, navy, cream, 1);
    millWindow(f, p, 8.38, 2.62, 5.17, 5.83, 2, navy, cream);
    cloth(f, p, w / 2, 8.51, w, navy, cream);
  }
  p.box(w * 0.5, h - 0.64, 0.187, w, 0.67, 0.573, navy);
  return true;
}
export { service };
