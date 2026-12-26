// Residential neighbors of the market and the church.
import { archTrim, arched } from "./district-stonework.mjs";
import { cornice } from "./district-frontage.mjs";
import { brackets, oriel } from "./neighborhood-bays.mjs";
import {
  portico,
  doubleHung,
  panelDoor,
  stoop,
  watertable,
  chalk,
  bone,
  coal,
} from "./neighborhood-porch.mjs";
import { corniced } from "./neighborhood-mansards.mjs";
const putty = 0x645c54,
  brown = 0x674536,
  claret = 0x543330;

function italianate(f, p) {
  const { w, front, bearing, base, h } = f,
    x = w / 2;
  if (front) {
    // The roof of the central porch is already solid. Set the front
    // threshold and columns against that piece of the elevation.
    p.box(x, 3.36, 0.033, w - 0.34, h - 3.55, 0.144, 0x4a4038);
    portico(f, p, x, {
      width: 10.43,
      depth: 1.89,
      run: 5.46,
      height: 3.49,
      top: 10.71,
      round: true,
      trim: putty,
      door: 0x67362f,
      cap: 0x5b5046,
      walk: 10.18,
    });
    for (const d of [-6.52, 6.52]) {
      const a = x + d;
      arched(p, a, 10.63, 0.191, 2.14, 2.13, 3.33, coal);
      p.glass(a, 3.67, 0.233, 4.16, 6.86, 0);
      archTrim(p, a, 10.63, 0.339, 2.14, 2.13, 0.334, putty);
      for (const j of [-1, 1]) p.box(a + j * 2.26, 3.38, 0.289, 0.35, 7.39, 0.6, putty);
    }
    cornice(f, p, putty, 1.49);
    return true;
  }
  if (base && bearing > 290 && bearing < 305) {
    doubleHung(f, p, x, 1.72, 3.11, 6.68, putty, coal);
    cornice(f, p, putty, 1);
    return true;
  }
  if (base) return false;
  if (bearing > 290 && bearing < 305 && w > 19) {
    watertable(f, p, 3.14, putty);
    for (const a of [x - 2.89, x, x + 2.89]) {
      arched(p, a, 10.04, 0.173, 1.294, 1.67, 4.54, coal);
      archTrim(p, a, 10.04, 0.254, 1.3, 1.63, 0.272, putty);
      p.glass(a, 4.66, 0.208, 2.412, 5.29, 0);
      p.box(a, 7.53, 0.262, 2.57, 0.124, 0.184, putty);
      for (const s of [-1, 1]) p.box(a + s * 1.32, 4.12, 0.245, 0.26, 6.03, 0.64, putty);
    }
    p.box(x, 4.03, 0.355, 9.42, 0.52, 1.03, putty);
    p.box(x, 11.84, 0.288, 9.91, 0.498, 0.89, putty);
    doubleHung(f, p, x, 17.12, 3.37, 6.96, putty, coal);
    cornice(f, p, putty, 1.47);
    brackets(f, p, x, h - 1.71, w - 0.28, 6, putty);
    return true;
  }
  if (w > 25 && w < 43 && (bearing < 34 || Math.abs(bearing - 208) < 4)) {
    watertable(f, p, 3.12, putty);
    for (const t of [0.24, 0.77])
      for (const y of [5.6, 17.06]) doubleHung(f, p, t * w, y, 3.31, 6.45, putty, coal);
    doubleHung(f, p, x, h + 3.42, 3.13, 4.47, putty, coal);
    cornice(f, p, putty);
    return true;
  }
  return false;
}

function yellow(f, p) {
  const { w, h, front } = f,
    x = w / 2;
  if (front) {
    p.box(x, 3.29, 0.031, w - 0.23, 10.42, 0.146, 0x4b3933);
    for (const a of [3.24, 10.43]) panelDoor(f, p, a, 3.36, 3.71, 7.6, claret, brown);
    stoop(f, p, 3.38, 3.34, 5.31, 1.36, 2.33, true);
    for (const a of [0.59, w - 0.6]) p.box(a, 0.046, 0.613, 0.671, h - 2.72, 0.85, brown);
    p.box(x, 11.6, 0.43, w, 1.86, 1.43, brown);
    p.box(x, 13.26, 0.33, w + 0.3, 0.33, 1.84, claret);
    for (let j = 0; j < 16; j++) p.box(6.68 + j * 0.426, 0.17, 1.17, 0.129, 6.16, 0.149, brown);
    p.box(x + 2.96, 6.17, 1.162, 7.04, 0.211, 0.38, claret);
    cornice(f, p, brown, 1.09);
    return true;
  }
  if (f.base > 0) {
    for (const i of [0.24, 0.76])
      for (const y of [1.08, 11.44]) doubleHung(f, p, i * w, y, 3.19, 5.82, chalk, chalk);
  } else {
    watertable(f, p, 1.72, brown);
    const n = Math.max(1, Math.floor(w / 9.98));
    for (let j = 0; j < n; j++)
      for (const y of [4.52, 17.38, 29.12])
        doubleHung(f, p, ((j + 0.5) * w) / n, y, Math.min(w - 1.22, 3.31), 6.04, chalk, chalk);
    if (w < 9) p.box(x, 13.14, 0.124, w, 0.376, 0.491, brown);
  }
  cornice(f, p, brown, 1.2);
  return true;
}

export function houses(f, p) {
  switch (f.row) {
    case 17890:
      return italianate(f, p);
    case 14659:
      return yellow(f, p);
    case 14632:
      if (!f.front) return corniced(f, p, chalk, coal);
      watertable(f, p, 3.16, bone);
      cornice(f, p, bone, 1.19);
      portico(f, p, 4.76, {
        height: 3.54,
        depth: 3.3,
        width: 6.72,
        top: 9.01,
        door: 0x852e30,
        walk: 9.71,
        run: 5.61,
        cap: putty,
        round: true,
      });
      oriel(f, p, 16.79, 2.51, 12.32, 3.91, 11.46, 1, chalk, bone, chalk, 1);
      for (const x of [4.79, 12.44, 20.71]) doubleHung(f, p, x, 16.21, 3.24, 6.76, chalk, bone);
      return true;
    case 14658:
      if (!f.front) return corniced(f, p, chalk, bone);
      portico(f, p, f.w * 0.5, { height: 3.06, width: 6.31, depth: 1.44, walk: 10, door: claret, cap: coal });
      cornice(f, p, chalk);
      return true;
    default:
      return false;
  }
}
