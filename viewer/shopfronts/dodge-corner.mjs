// The cream shop at 279 Western turns on a 9.78 ft diagonal. The
// mansard above goes straight across, set back from both streets.
import { pivot } from "../neighborhood-joinery.mjs";
import { arcade } from "./arcade.mjs";
import { facing, letters, light } from "./joinery.mjs";
import { roofAt } from "./shed-parts.mjs";

export const dodgeCorner = {
  4732: {
    address: "279 Western Ave",
    bearing: 173.66,
    frontWidth: 52.06,
    kind: "brick",
    tone: 0x985c47,
    roof: 0x464448,
    floors: 3,
    minW: 2.2,
    minH: 4.1,
    requiresTerrain: true,
    seams: true,
    paint: exterior,
    exteriorNote:
      "The shop entrance turns under the stepped crest at Western and Dodge. Its carrot relief recalls the archived assessor photo. The 2024 City view shows two side doors and a short dormer between two tall ones. The roof lights follow the 2026 aerial. Obscured panes, trim, the setback and roof fittings are estimates.",
  },
};

const limestone = 0xe1d9c7,
  paint = 0xeee6cf,
  shadow = 0xafa28f,
  blush = 0xcfb7aa,
  steel = 0x363539,
  grey = 0x535356,
  zinc = 0x888784;

// The two rectangular rear lights and the longer pair near the ridge
// follow the roof beneath each corner, including across a hip seam.
function skylights(f, p) {
  if (!f.roof || f.dist > 360) return;
  const at = roofAt(f);
  for (const [x, y, w, d] of [
    [20.58, 25.77, 3.15, 2.44], [31.42, 19.91, 2.63, 4.23],
    [35.37, 19.89, 2.61, 4.26], [46.05, 25.69, 3.16, 2.48],
  ]) {
    const point = (u, v) => [x + u, at(x + u, y + v), -y - v];
    const loop = (inset) => {
      const a = w / 2 - inset, b = d / 2 - inset;
      return [point(-a, -b), point(a, -b), point(a, b), point(-a, b)];
    };
    const curb = loop(0);
    if (!curb.every((q) => q[1] > 32 && q[1] < 36)) continue;
    for (let i = 0; i < 4; i++) {
      const a = curb[i], b = curb[(i + 1) % 4];
      const side = (v, h) => [v[0], v[1] + h, v[2]];
      p.form([side(a, -0.19), side(b, -0.19), side(b, 0.38), side(a, 0.38)], 0, grey,
        i % 2 ? "side" : "wall");
    }
    p.form(curb.map(([u,h,v]) => [u,h + 0.38,v]), 0, zinc, "plan");
    p.form(loop(0.22).map(([u,h,v]) => [u,h + 0.46,v]), 0, 0x354451, "plan");
  }
}

function medallion(p, x, y, w, h, z, color) {
  p.form(Array.from({ length: 16 }, (_, i) =>
    [x + w * Math.cos(i * Math.PI / 8), y + h * Math.sin(i * Math.PI / 8)]), z, color);
}

function frieze(f, p, side) {
  // One bead and one dentil row continue around both mitred corners.
  const l = side === 0 ? 0 : Math.tan((side === 1 ? 42.14 : 43) * Math.PI / 360);
  const r = side === 2 ? 0 : Math.tan((side === 0 ? 42.14 : 43) * Math.PI / 360);
  const course = (y, h, z, c) => {
    const a = -z * l, b = f.w + z * r;
    p.form([[a, y], [b, y], [b, y + h], [a, y + h]], z, c);
    for (const t of [y, y + h])
      p.form([[0, t, 0], [f.w, t, 0], [b, t, z], [a, t, z]], 0, c, "plan");
    if (!l || !r) p.box(!l ? 0.027 : f.w - 0.027, y, z / 2, 0.061, h, z, c);
  };
  course(11.73, 0.26, 0.519, paint);
  course(11.96, 1.56, 0.165, blush);
  course(13.49, 0.32, 0.398, paint);
  course(13.78, 0.48, 0.273, limestone);
  course(14.25, 0.42, 0.74, paint);
  course(14.65, 0.31, 0.51, shadow);
  course(14.94, 2.77, 0.22, limestone);
  course(17.69, 0.15, 0.33, zinc);
  const cuts = [[0.52, 8.26, 21.26, 39.77, f.w - 0.46], [0.44, f.w - 0.44],
    [0.46, 8.63, 19.31, 28.47, f.w - 0.4]][side];
  for (const x of cuts) {
    p.box(x, 11.98, 0.247, 0.864, 1.53, 0.204, paint);
    if (f.fine && x > 1 && x < f.w - 1) {
      medallion(p, x, 12.75, 0.367, 0.44, 0.359, shadow);
      medallion(p, x, 12.75, 0.296, 0.37, 0.395, limestone);
    }
  }
  if (f.fine) {
    const count = Math.round(f.w / 0.375);
    for (let i = 0; i < count; i++) p.box((i + 0.5) * f.w / count, 14, 0.441, 0.19, 0.27, 0.33, paint);
  }
}

function crest(f, p) {
  const x = f.w / 2;
  p.box(x, 15.23, -0.215, f.w, 3.51, 1.19, limestone);
  p.box(x, 18.71, -0.217, 3.97, 0.94, 1.18, limestone);
  for (const d of [-1, 1]) {
    p.box(x + d * 3.44, 18.73, -0.21, 2.91, 0.094, 1.32, zinc);
    p.box(x + d * 1.99, 18.73, -0.21, 0.079, 0.95, 1.325, zinc);
  }
  p.box(x, 19.61, -0.22, 4.12, 0.096, 1.36, zinc);
  p.box(x, 15.49, 0.385, 5.84, 2.82, 0.111, shadow);
  p.box(x, 15.59, 0.451, 5.66, 2.63, 0.075, limestone);
  medallion(p, x, 16.94, 1.09, 1.33, 0.512, shadow);
  medallion(p, x, 16.94, 0.934, 1.217, 0.547, paint);
  medallion(p, x, 16.88, 0.784, 0.91, 0.566, limestone);
  if (f.fine) {
    for (const d of [-1,1]) for (let i = 0; i < 3; i++)
      medallion(p, x + (0.93 + i * 0.32) * d, 15.8 + i * 0.18, 0.276, 0.203, 0.615, paint);
    p.box(x, 18.16, 0.429, 1.18, 0.303, 0.16, paint);
    medallion(p, x, 18.43, 0.448, 0.29, 0.525, paint);
  }
  // Small horizontally mounted relief above the glazing, drawn in
  // profile. No claim about the present occupant or their signage.
  p.form([[4.02, 10.3], [3.88, 10.45], [3.88, 11.28], [4.15, 11.44], [7.38, 10.94],
    [7.38, 10.8]], 0.362, 0xb34c26);
  for (const [end, h] of [[2.26, 10.33], [2.06, 10.99], [2.79, 11.33]]) {
    p.form([[4.08,10.81], [end + 0.32,h - 0.21], [end,h], [end + 0.27,h + 0.16], [3.96,10.98]], 0.349, 0x486355);
  }
}

function steelBay(f, p, a, b, count) {
  const x = (a + b) / 2, w = b - a;
  p.box(x, 0, 0.063, w + 0.63, 11.82, 0.195, paint);
  p.box(x, 0.88, 0.213, w, 9.16, 0.129, steel);
  p.box(x, 1.08, 0.294, w - 0.19, 2.11, 0.057, 0x868887);
  light(f, p, x, 3.44, w - 0.2, 6.47, { z: 0.385, cols: count, rows: 2, split: 0.617,
    frame: steel, bar: 0.154, kind: 2 });
  for (let i = 1; i < count; i++) p.box(a + i * w / count, 0.94, 0.33, 0.16, 2.52, 0.148, steel);
}

function corner(f, p) {
  f.kind = "stone";
  f.tone = limestone;
  f.recess = arcade(f, 10.13, [[-Infinity, 0.81, 0], [0.81, 8.94, 3.22], [8.94, Infinity, 0]]);
  const y = (f.rise?.(0.81, -2.4) ?? 0) + 0.43;
  p.box(4.875, y - 0.72, -1.52, 8.18, 0.73, 3.56, shadow);
  p.box(4.875, 10.02, -1.57, 8.18, 0.121, 3.38, limestone);
  // Two converging walls meet 2.4 feet behind the opening. The door
  // and display have distinct normals, even on the small phone pass.
  const join = 5.43, back = 2.4;
  for (const [start, end, isDoor] of [[0.8, join, false], [join, 8.96, true]]) {
    const w = Math.hypot(end - start, back);
    const angle = (isDoor ? -1 : 1) * Math.atan2(back, end - start);
    const q = pivot(p, start, isDoor ? -back : 0, angle);
    q.box(w / 2, y - 0.13, -0.123, w + 0.03, 10.17 - y, 0.257, steel);
    q.glass(w / 2, 7.82, 0.044, w - 0.43, 2.01, 2, 0.46);
    q.box(w / 2, 7.49, 0.028, w - 0.18, 0.23, 0.16, steel);
    if (isDoor) {
      q.glass(w / 2, y + 0.535, 0.077, w - 0.62, 6.42, 3, 0.34);
      q.box(w / 2, y + 0.09, 0.059, w - 0.34, 0.31, 0.12, zinc);
      if (f.fine) {
        q.box(w - 0.52, y + 2.8, 0.232, 0.106, 1.55, 0.11, steel);
        for (const h of [2.81,4.29]) q.box(w - 0.52, y + h, 0.123, 0.107, 0.12, 0.18, steel);
      }
    } else {
      q.glass(w / 2, 3.44, 0.044, w - 0.35, 3.99, 2, 0.477);
      q.box(w / 2, 1.11, 0.034, w - 0.37, 2.13, 0.098, zinc);
    }
  }
  letters(f, p, 0.425, 5.51, 0.057, 0.667, 0.373, "279", steel);
  crest(f, p);
}

function dodge(f, p) {
  steelBay(f, p, 0.45, 7.48, 2);
  p.box(8.26, 0, 0.13, 1.1, 11.8, 0.37, limestone);
  p.box(8.26, 15, 0.226, 1, 3.71, 0.49, paint);
  medallion(p, 8.26, 18.74, 0.63, 0.63, 0.502, limestone);
  f.recess = arcade(f, 7.84, [
    [-Infinity, 28.51, 0], [28.51,31.69,0.783], [31.69,32.98,0],
    [32.98,36.04,0.783], [36.04, Infinity, 0],
  ]);
  for (const [x, w, paint] of [[30.1, 3.18, grey], [34.51, 3.06, limestone]]) {
    const y = (f.rise?.(x, -0.4) ?? 0) + 0.421;
    p.box(x, y - 0.67, -0.23, w, 0.673, 1.27, zinc);
    p.box(x, y, -0.68, w, 7.85 - y, 0.237, paint);
    p.box(x, 7.63, -0.165, w + 0.71, 0.717, 1.36, limestone);
    for (const d of [-1,1]) p.box(x + w * d / 2, y - 0.164, -0.365, 0.18, 7.84 - y, 0.953, shadow);
    if (f.fine) {
      p.box(x + 1.022, y + 3.038, -0.476, 0.113, 0.929, 0.183, steel);
      p.box(x, y + 0.081, -0.519, w - 0.17, 0.291, 0.088, zinc);
    }
  }
  p.box(22.87, 2.17, 0.065, 0.673, 1.47, 0.125, 0x7e2822);
  for (const h of [2.47,3.28]) medallion(p, 22.87, h, 0.265, 0.265, 0.155, steel);
  // The exhaust crosses the retail roof beside the last dormer.
  if (f.dist < 295) {
    p.box(32.44, 14.08, -6.89, 1.51, 19.79, 1.31, zinc);
    for (const y of [21,24.2,30.71,33.82]) p.box(32.44, y, -6.89, 1.67, 0.19, 1.437, grey);
    p.box(32.44, 33.89, -6.89, 1.77, 0.64, 1.55, steel);
  }
}

function sash(f, p, x, y, w, h) {
  light(f, p, x, y, w, h, { frame: steel, cols: w > 4.4 ? 2 : 1, rows: 2,
    bar: 0.158, z: 0.22, sill: paint });
  for (const d of [-1,1]) p.box(x + d * (w / 2 + 0.203), y - 0.2, 0.149, 0.336, h + 0.44, 0.4, paint);
  p.box(x, y + h + 0.046, 0.174, w + 0.86, 0.46, 0.49, paint);
  p.box(x, y + h + 0.477, 0.229, w + 1.19, 0.169, 0.61, limestone);
}

function upper(f, p) {
  f.kind = "wood";
  f.tone = 0xd6cbb4;
  if (f.base > 25) {
    sash(f, p, f.w / 2, 0.414, f.w > 6 ? 5.49 : 3.07, f.h - 1.15);
    return;
  }
  if (f.h > 16) sash(f, p, f.w / 2, 11.62, f.w > 6 ? 5.34 : 2.86, 5);
  if (facing(f, 83.8) && f.w > 33) {
    for (const x of [5.99, 13.45, 18.4]) sash(f, p, x, 2.12, 2.65, 6.16);
    // A separate shallow attic light between the outer dormers has
    // no vertical City wall to carry a room or reflective glazing.
    p.box(17.28, 13.91, -1.03, 4.13, 2.93, 1.52, paint);
    p.box(17.28, 14.22, -0.221, 3.33, 2.06, 0.14, steel);
    p.box(17.28, 14.39, -0.137, 3.03, 1.71, 0.089, 0x44505c);
    p.box(17.28, 14.33, -0.071, 0.127, 1.88, 0.09, steel);
    p.box(17.28, 16.77, -0.72, 4.68, 0.304, 1.48, limestone);
    p.box(17.28, 16.99, -0.69, 4.97, 0.198, 1.57, paint);
  }
  if (facing(f, 353.8) && f.w > 41) {
    for (const x of [4.5, 9.29, 31.11, 36.27]) sash(f, p, x, 2.31, 2.48, 5.81);
    p.box(14.91, 0, 0.111, 3.62, 7.47, 0.23, paint);
    light(f, p, 14.91, 3.15, 2.53, 3.88, { rows: 2, frame: paint, z: 0.294 });
    for (let i = 0; i <= 20; i++) p.box(12.65 + i * 0.47, 0, 3.52, 0.123, 2.97, 0.117, paint);
    p.box(17.35, 2.94, 3.52, 9.66, 0.19, 0.27, paint);
    for (const x of [12.65, 22.05]) p.box(x, 2.93, 1.76, 0.184, 0.19, 3.62, paint);
  }
  p.box(f.w / 2, 9.46, 0.09, f.w, 0.362, 0.56, paint);
}

function exterior(f, p) {
  if (f.base) upper(f, p);
  else if (f.front) {
    skylights(f, p);
    f.tone = limestone;
    f.kind = "stone";
    for (const [a,b,n] of [[2.01, 8.13, 2], [9, 19.98, 3], [21.42, 38.96, 4], [40.44, 51.73, 3]])
      steelBay(f, p, a, b, n);
    frieze(f, p, 0);
  } else if (facing(f, 131.52)) {
    corner(f, p);
    frieze(f, p, 1);
  } else if (facing(f, 88.52)) {
    dodge(f, p);
    frieze(f, p, 2);
  }
  return true;
}
