// The short row between Russell and St. John’s. Several porches in the
// survey are full-height boxes. Keep their solids and draw a shaded back
// wall, raised floor, open railing and freestanding columns in front.
import { doubleHung, panelDoor, stoop, portico, chalk, bone, coal, brick } from "./neighborhood-porch.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { rail, archTrim, disk } from "./district-stonework.mjs";
import { sash, cornice } from "./district-frontage.mjs";
import { corniced } from "./neighborhood-mansards.mjs";
import { brackets } from "./neighborhood-bays.mjs";

const deep = 0x25362f,
  gold = 0xd1b47a,
  cedar = 0x6b4a32,
  iron = 0x292b2b,
  green = 0x34594b;
const gray = 0x6c7276,
  ivory = 0xe1d9b9,
  dusk = 0x746753;

function handrail(f, p, x, y, z, w, paint) {
  const count = Math.ceil(w / (f.fine ? 0.431 : 0.98));
  for (const h of [0.317, 2.66]) p.box(x, y + h, z, w, 0.193, 0.21, paint);
  for (let i = 0; i < count; i++)
    p.box(x + w * ((i + 0.5) / count - 0.5), y + 0.474, z, 0.107, 2.23, 0.111, paint);
}

function signboard(f, p) {
  const x = 5.641,
    z = 24.92,
    y = (f.rise?.(x, z) ?? 0) + 0.04;
  p.box(x - 3.19, y, z, 0.481, 9.68, 0.523, deep);
  p.box(x - 0.32, y + 8.737, z, 7.107, 0.346, 0.364, deep);
  p.column(x - 3.19, y + 9.59, z, 0.619, 0.428, gold);
  for (const s of [-1, 1]) p.box(x + s * 1.91, y + 7.78, z, 0.112, 1.082, 0.091, iron);
  const q = pivot(p, x, z, 0, y + 3.13);
  q.box(0, 0, 0, 5.584, 4.837, 0.294, deep);
  for (const t of [0, Math.PI]) {
    const a = pivot(q, 0, 0, t);
    a.box(0, 0.131, 0.156, 5.33, 4.573, 0.062, ivory);
    a.sign(0, 3.391, 0.219, 5.086, 0.762, "CAMBRIDGE", null, deep);
    a.sign(0, 2.444, 0.219, 4.289, 0.864, "HOUSE", null, deep);
    a.sign(0, 0.657, 0.219, 4.168, 1.628, "INN", null, deep);
  }
}

function inn(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (f.front) {
    f.tone = dusk;
    const deck = 3.337,
      depth = 3.79;
    p.apron(
      [
        [13.57, 0],
        [19.2, 0],
        [18.43, 31.25],
        [12.44, 31.25],
      ],
      0xb7ab97,
    );
    p.box(x, 0.216, depth / 2, w, deck - 0.216, depth, 0x896951);
    p.box(x, deck - 0.294, depth / 2, w + 0.24, 0.307, depth + 0.35, chalk);
    p.box(x, h - 1.162, depth / 2, w + 0.983, 1.15, depth + 0.84, chalk);
    p.box(x, h - 0.312, depth / 2, w + 1.255, 0.396, depth + 1.06, 0x584b42);
    p.box(x, h - 1.693, depth / 2, w + 0.15, 0.53, depth + 0.46, ivory);
    const entry = 16.218;
    panelDoor(f, p, entry, deck, 3.53, 8.25, cedar, chalk);
    for (const s of [-1, 1]) {
      const a = entry + s * 10.26;
      for (let i = -1; i <= 1; i++) doubleHung(f, p, a + i * 2.693, 5.415, 2.061, 5.894, ivory, deep);
      handrail(f, p, a, deck, depth - 0.547, 11.019, cedar);
      sash(f, p, entry + s * 2.679, 5.041, 1.069, 5.37, chalk, ivory, 0);
      for (const d of [4.84, 15.649]) {
        const u = x + s * d;
        p.box(u, deck - 0.123, depth - 0.54, 0.568, h - deck - 0.78, 0.568, chalk);
        for (const r of [deck, deck + 2.873, h - 2.381]) {
          p.box(u, r, depth - 0.54, 0.851, 0.527, 0.85, ivory);
          p.box(u, r + 0.432, depth - 0.54, 0.921, 0.206, 0.926, chalk);
        }
        p.box(u, 0.154, depth - 0.53, 1.051, deck - 0.22, 1.081, chalk);
      }
      for (const dx of [4.13, 5.564])
        if (f.fine) p.box(x + s * dx, deck, depth - 0.54, 0.285, h - deck - 1.137, 0.332, ivory);
      if (f.fine) planter(p, entry + s * 3.797, deck, 1.61, 1.44, 0x965344, 0xb83230);
    }
    stoop(f, p, entry, deck, 7.323, depth - 0.06, 5.34, true, brick);
    signboard(f, p);
    // The central gabled dormer splits into small wall triangles.
    // Draw the Palladian opening in the measurable plane behind the porch.
    const attic = pivot(p, 16.315, -10.264, 0);
    for (const s of [-1, 1]) sash(f, attic, s * 3.312, 27.844, 1.446, 3.211, chalk, chalk, 0);
    disk(attic, 0, 31.091, 0.319, 1.844, gray);
    archTrim(attic, 0, 31.091, 0.452, 1.806, 1.806, 0.345, chalk);
    sash(f, attic, 0, 27.868, 3.577, 3.22, chalk, chalk, 0, 2);
    for (const s of [-1, 1]) rail(attic, 0, 36.28, s * 5.334, 31.624, 0.235, 0.423, 0.683, chalk);
    return true;
  }
  if (base > 21 && bearing < 85) return true;
  if (base > 12 && bearing < 75 && w > 26) {
    cornice(f, p, chalk);
    for (const a of [w * 0.218, w * 0.788]) doubleHung(f, p, a, 1.272, 3.77, 6.491, chalk, deep, green);
    doubleHung(f, p, x, 2.238, 2.071, 4.821, chalk, deep);
    for (const s of [-1, 1]) p.box(x + s * 2.182, 2.391, 0.338, 1.06, 4.358, 0.186, green);
    return true;
  }
  if (w < 10 && h < 16) {
    f.tone = 0xa59370;
    return true;
  }
  return corniced(f, p, chalk, deep);
}

function yellow(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (!f.front) {
    if (base > 20 && bearing < 75) return true;
    if (w < 4.76 && bearing > 20 && bearing < 72) return true;
    return corniced(f, p, chalk, gray);
  }
  p.box(x, 0.13, 0.063, w, 2.597, 0.146, brick);
  p.box(x, 2.545, 0.209, w, 0.449, 0.727, chalk);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      doubleHung(f, p, x + s * (3.11 + i * 2.231), 4.516, 1.738, 6.397, chalk, gray);
    p.box(x + s * (x - 0.43), 2.73, 0.36, 0.736, h - 2.83, 0.689, chalk);
    const a = s < 0 ? -5.52 : 24.27,
      u = pivot(p, a, -7.494, 0);
    doubleHung(f, u, 0, 26.639, 3.481, 5.243, chalk, coal);
    for (const d of [-1, 1]) rail(u, 0, 36.531, d * 4.245, 33.357, 0.212, 0.463, 0.651, chalk);
  }
  panelDoor(f, p, x, 2.928, 3.326, 8.136, 0xbdb9a6, chalk);
  stoop(f, p, x, 2.933, 5.694, 1.833, 4.02, true, 0xa79e90);
  cornice(f, p, chalk, 1.473);
  p.box(x, 12.211, 0.271, w + 0.21, 0.276, 0.694, chalk);
  return true;
}

function white(f, p) {
  const { w, h, base, bearing } = f,
    x = w / 2;
  if (!f.front) {
    if (w > 13 && w < 16 && h > 22 && bearing < 65) {
      p.box(x, 0.12, 0.094, w, 3.47, 0.189, brick);
      p.box(x, 3.43, 0.206, w, 0.381, 0.49, chalk);
      for (const y of [5.544, 15.736]) {
        doubleHung(f, p, x, y, 3.923, 6.386, chalk, gray);
        p.box(x, y + 6.79, 0.323, 5.494, 0.291, 0.782, bone);
      }
      cornice(f, p, chalk, 1.684);
      brackets(f, p, x, h - 1.422, w, 8, bone);
      return true;
    }
    if (base > 21 && bearing < 65) return true;
    return corniced(f, p, chalk, gray);
  }
  f.tone = 0xa69f92;
  portico(f, p, x, {
    height: 3.85,
    width: 9.655,
    depth: 3.39,
    run: 5.949,
    door: iron,
    top: 9.187,
    panel: 4.29,
    walk: 32.44,
    railing: true,
    trim: chalk,
    cap: bone,
  });
  for (const s of [-1, 1]) {
    sash(f, p, x + s * 3.268, 5.24, 1.186, 5.953, chalk, bone, 0);
    p.box(x + s * 5.32, 3.7, 1.66, 0.824, 9.782, 3.58, bone);
  }
  handrail(f, p, x, 14.01, 1.835, w - 0.482, iron);
  p.box(x, 13.876, 1.233, w + 0.51, 0.291, 2.61, chalk);
  for (const s of [-1, 1]) p.box(x + s * (x - 0.258), 14.133, 1.86, 0.299, 3.09, 0.321, iron);
  for (const [a, z] of [
    [-5.554, -6.431],
    [5.928, -6.067],
    [17.112, -7.132],
  ]) {
    const q = pivot(p, a, z + 0.082, 0);
    sash(f, q, 0, 26.237, 3.282, 3.421, chalk, bone, 0);
    archTrim(q, 0, 29.879, 0.278, 2.749, 1.106, 0.291, chalk);
  }
  return true;
}

export function innFront(f, p) {
  if (f.row === 12802) return inn(f, p);
  if (f.row === 12826) return yellow(f, p);
  if (f.row === 12730) return white(f, p);
  return false;
}
