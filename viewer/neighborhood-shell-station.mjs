// The Shell station at 187 Magazine Street, below the 1933 landmark sign.
// The City records the open canopy and the service building as two features.
// The sign itself is in magazine-beach.mjs. See walk/NEIGHBORHOOD-EAST.md.
import { offset, panel, stroke, light } from "./neighborhood-harvard-joinery.mjs";

const white = 0xf1f1ec, cream = 0xdfe0da, gray = 0x5c666d, dark = 0x2c3133, red = 0xc2262c, yellow = 0xf0bd27, steel = 0xb4b7b5, concrete = 0xaaa79e, glass = 0x43525a;

// Local feet: a runs right along the front, n runs back from it.
const turn = (q) => (q * Math.PI) / 180;
export const canopy = { at: [-587.33, -7791.67], angle: turn(37.5), w: 51.9, d: 24.9, under: 14.46, eave: 16.1, ridge: 18.3 };
export const kiosk = { a: 38.8, A: 45.2, n: 8, N: 20, h: 9.6 };
export const islands = [{ a: 13, n: -3, N: 22, posts: [6.4, 18.5], pumps: [1.8, 13] }, { a: 42, n: -1, N: 27.5, posts: [5.6, 21.6], pumps: [2] }];
export const garage = { at: [-559.1, -7689.75], angle: turn(-51.5), w: 61.4, d: 44.8, eave: 15.4, ridge: 19.7 };
export const pylon = [-548, -7838];

const base = { kind: "metal", tone: white, floors: 1, use: "shop", blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 0.5, minW: 1, roof: 0x747b82 };
export const studies = {
  3570: {
    ...base, id: "999-3396", type: "GAS-STATION", name: "Shell station canopy · 187 Magazine Street", bearing: 142.5, frontWidth: canopy.w,
    sourceDate: "2018-04-12", sourcePeak: 18.306, sourceHeight: 17.7, displayShape: open,
    shapeNote: "The City model stands the canopy on four thick corner piers. The illustration uses the slim posts and the kiosk in the photographs.",
  },
  3591: {
    ...base, id: "718-2", name: "Shell station service building · 187 Magazine Street", bearing: 231.5, frontWidth: garage.w,
    sourceDate: "2010-04-14", sourcePeak: 19.779, sourceHeight: 24.3,
  },
};

const place = ({ at, angle }) => (a, n) => [at[0] + a * Math.cos(angle) - n * Math.sin(angle), at[1] + a * Math.sin(angle) + n * Math.cos(angle)];
const under = place(canopy), shop = place(garage);

// Keep the mapped roof. Replace its piers with the kiosk only.
function open(shape, { base: floor }) {
  if (shape.vertices.length !== 180 || shape.index.length !== 276) return shape;
  const v = [], ix = [], { w, d, under: low, eave, ridge } = canopy;
  const face = (...points) => {
    const s = v.length / 3;
    for (const [a, n, h] of points) v.push(...under(a, n), floor + h);
    for (let i = 2; i < points.length; i++) ix.push(s, s + i - 1, s + i);
  };
  face([0, 0, eave], [w, 0, eave], [w, d / 2, ridge], [0, d / 2, ridge]);
  face([w, d, eave], [0, d, eave], [0, d / 2, ridge], [w, d / 2, ridge]);
  face([0, 0, low], [w, 0, low], [w, 0, eave], [0, 0, eave]);
  face([w, d, low], [0, d, low], [0, d, eave], [w, d, eave]);
  face([w, 0, low], [w, d, low], [w, d, eave], [w, d / 2, ridge], [w, 0, eave]);
  face([0, d, low], [0, 0, low], [0, 0, eave], [0, d / 2, ridge], [0, d, eave]);
  face([0, d, low], [w, d, low], [w, 0, low], [0, 0, low]);
  const { a, A, n, N, h } = kiosk, ring = [[a, n], [A, n], [A, N], [a, N]];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4];
    face([...p, 0], [...q, 0], [...q, h], [...p, h]);
  });
  face(...ring.map((p) => [...p, h]));
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
}

const far = (f) => f.dist > (f.mobile ? 170 : 330);
const near = (f) => f.dist < (f.mobile ? 75 : 170);
function spot(f, [X, Y]) {
  const x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen for the wall between two plan points, measured from its left end.
function wall(f, p, from, to) {
  const [x, z] = spot(f, from), [X, Z] = spot(f, to), angle = Math.atan2(z - Z, X - x), pen = offset(p, x, 0, z, angle);
  pen.w = Math.hypot(X - x, Z - z);
  pen.ground = (u, d = 0) => f.rise?.(x + u * Math.cos(angle) + d * Math.sin(angle), z - u * Math.sin(angle) + d * Math.cos(angle)) ?? 0;
  return pen;
}

function pump(f, pen, x, y, number) {
  pen.box(x, y, 0, 2.6, 7.3, 1.7, steel);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    const z = 0.86 * s, face = (cx, cy, w, h, c, out = 0) => pen.box(x + cx, y + cy, z + (0.03 + out) * s, w, h, 0.07, c);
    face(0, 0.1, 2.3, 0.75, yellow);
    face(0, 0.85, 2.3, 1.5, red);
    face(0, 2.35, 2.3, 2.6, dark);
    face(0, 5, 2, 1.6, 0x7a7f7f);
    face(0, 4.05, 1.5, 0.7, 0x9fb1ae, 0.04);
    face(-0.05, 2.7, 1.9, 0.5, yellow, 0.05);
    // Lit band above, yellow at one end and red over the rest.
    pen.box(x, y + 7.3, z + 0.1 * s, 3.9, 0.95, 0.25, red);
    pen.box(x - 1.25 * s, y + 7.3, z + 0.12 * s, 1.4, 0.95, 0.27, yellow);
    if (!near(f)) continue;
    pen.sign(x - 0.95 * s, y + 7.42, z + 0.27 * s, 0.6, 0.65, String(number + (s > 0 ? 0 : 1)), null, red, s > 0 ? 0 : Math.PI);
    pen.sign(x + 0.85 * s, y + 7.42, z + 0.27 * s, 1.3, 0.62, "Self", null, yellow, s > 0 ? 0 : Math.PI);
    const hose = [[0.85, 3.6], [1.12, 2.4], [0.9, 1.2], [0.35, 0.75], [-0.2, 1.3], [-0.35, 2.9]];
    hose.slice(1).forEach(([X, Y], i) => stroke(pen, x + hose[i][0], y + hose[i][1], x + X, y + Y, z + 0.2 * s, 0.13, dark));
  }
}

function forecourt(f, p) {
  const { w, d, under: low, eave, ridge } = canopy, slim = !far(f);
  const sides = [[[0, 0], [w, 0]], [[w, 0], [w, d]], [[w, d], [0, d]], [[0, d], [0, 0]]].map(([q, r]) => wall(f, p, under(...q), under(...r)));
  sides.forEach((pen, i) => {
    pen.box(pen.w / 2, low, 0.05, pen.w + 0.3, eave - low, 0.3, white);
    pen.box(pen.w / 2, eave - 0.1, 0.14, pen.w + 0.6, 0.22, 0.5, cream);
    if (i % 2) for (const s of [0, 1]) stroke(pen, s * pen.w, eave, pen.w / 2, ridge, 0.16, 0.4, white);
  });
  const [front] = sides, back = (n) => -n;
  // Concrete covers the gap that the City leaves in its paving here.
  p.apron?.([[-0.6, -0.6], [w + 0.6, -0.6], [w + 0.6, d + 4], [-0.6, d + 4]].map((q) => spot(f, under(...q))), concrete);
  // Slim posts, the low shelter over each curbed island and its pumps.
  let number = 1;
  for (const [i, { a, n, N, posts, pumps }] of islands.entries()) {
    const pen = wall(f, p, under(a, N), under(a, n)), at = (q) => N - q, L = N - n, lift = Math.max(0, pen.ground(L / 2)) + 0.05;
    pen.box(L / 2, lift - 0.7, 0, L - 2.5, 1.2, 4.4, gray);
    pen.box(L / 2, lift + 0.48, 0, L - 2.9, 0.08, 4, concrete);
    pen.box(L / 2, 10.4, 0, L, 0.4, 7.2, white);
    pen.box(L / 2, 10.3, 0, L - 0.6, 0.12, 6.6, cream);
    for (const q of posts) {
      pen.box(at(q), lift, 0, 0.75, low - lift, 0.75, white);
      pen.box(at(q), lift + 0.5, 0, 0.82, 1.5, 0.82, gray);
      // Red fire bottles hang above the low roof.
      if (slim) for (const s of [-1, 1]) pen.column(at(q) + 0.75 * s, 11, 0, 0.62, 2.1, red);
    }
    pumps.forEach((q) => { pump(f, pen, at(q), lift + 0.52, number); number += 2; });
    if (!slim) continue;
    for (const x of [-0.4, L + 0.4]) {
      // White hoops guard the island ends.
      const hoop = [[-1.9, 0], [-1.9, 2.3], [-1.4, 2.85], [1.4, 2.85], [1.9, 2.3], [1.9, 0]], side = offset(pen, x, lift, 0, Math.PI / 2);
      for (const dz of [-0.14, 0.14]) hoop.slice(1).forEach((q, k) => stroke(side, ...hoop[k], ...q, dz, 0.34, white));
      for (const s of [-1, 1]) { side.box(1.9 * s, 0, 0, 0.36, 2.35, 0.28, white); side.box(1.9 * s, 0, 0, 0.4, 1.2, 0.32, gray); }
      side.box(0, 2.68, 0, 3, 0.34, 0.28, white);
    }
    if (i === 0) pen.box(at(9.6), lift + 0.5, 0, 1.7, 3.2, 1.7, gray);
  }
  if (slim) {
    for (const a of [5, 21, 31, 47]) for (const n of [6.5, 18.4]) front.box(a, low - 0.28, back(n), 2.4, 0.28, 1.2, 0xfaf6df);
    front.sign(28, low + 0.42, 0.21, 6.4, 0.72, "CLEARANCE 13'6\"", null, gray);
    for (const x of [0.9, w - 0.9]) front.column(x, low - 1.1, 0.3, 0.3, 1.2, white);
  }
  booth(f, p);
  if (!far(f)) price(f, p);
}

// The attendant's kiosk, white over a gray base, with windows to the pumps.
function booth(f, p) {
  const { a, A, n, N, h } = kiosk, ring = [[a, n], [A, n], [A, N], [a, N]];
  ring.forEach((from, i) => {
    const pen = wall(f, p, under(...from), under(...ring[(i + 1) % 4])), w = pen.w;
    pen.box(w / 2, -0.2, 0.04, w + 0.1, 3, 0.12, gray);
    pen.box(w / 2, h - 0.35, 0.05, w + 0.2, 0.35, 0.2, cream);
    if (i === 2) return;
    const panes = i === 0 ? [[w / 2, w - 1]] : [[w * 0.27, w * 0.42], [w * 0.74, w * 0.42]];
    for (const [x, W] of panes) light(f, pen, x, 3.6, W, 3.7, 0x71512f, 1, 1);
    if (i === 1 && near(f)) pen.sign(w * 0.74, 5, 0.32, 1.5, 1.4, "ATM", 0x2c5fa8, yellow);
  });
}

// Tall gray sign at the Magazine Street corner. It lists no prices.
function price(f, p) {
  const [X, Y] = pylon, t = canopy.angle, pen = wall(f, p, [X - 3.5 * Math.cos(t), Y - 3.5 * Math.sin(t)], [X + 3.5 * Math.cos(t), Y + 3.5 * Math.sin(t)]), low = pen.ground(3.5);
  for (const x of [0.5, 6.5]) pen.box(x, low - 0.5, 0, 0.55, 4.2, 0.55, gray);
  pen.box(3.5, low + 3.6, 0, 7, 15.4, 0.8, gray);
  pen.box(3.5, low + 19, 0, 7, 5.6, 0.85, white);
  for (const s of [-1, 1]) {
    const face = offset(pen, 3.5, low, 0, s > 0 ? 0 : Math.PI);
    for (let y = 5.2; y < 19; y += 1.72) panel(face, 0, y, 0.42, 6.8, 0.12, dark);
    // A plain scallop stands for the company's mark.
    const fan = (r) => [[-0.32 * r, 19.85 + (2.1 - r) * 0.3], ...Array.from({ length: 15 }, (_, i) => { const q = Math.PI * (1.08 - (i * 1.16) / 14); return [r * Math.cos(q), 21.6 + r * Math.sin(q)]; }), [0.32 * r, 19.85 + (2.1 - r) * 0.3]].reverse();
    face.form(fan(2.35), 0.45, red);
    face.form(fan(2), 0.47, yellow);
    for (let i = -2; i <= 2; i++) stroke(face, i * 0.12, 20.2, 1.85 * Math.sin(i * 0.5), 21.6 + 1.85 * Math.cos(i * 0.5), 0.49, 0.1, red);
    for (const [t2, y] of [["Service Center", 16], ["Regular", 14.3], ["Plus", 12.6], ["ATM", 9.1]]) face.sign(0, y, 0.45, t2.length * 0.42, 0.95, t2, null, 0xe5e8e6);
  }
}

// White ribbed metal walls, roll-up doors under a gray band and broad eaves.
function workshop(f, p) {
  const { w, d, eave, ridge } = garage, sw = wall(f, p, shop(0, 0), shop(w, 0)), slim = !far(f);
  sw.box(w / 2, 11.6, 0.2, w, 1.7, 0.5, gray);
  for (const [i, x] of [16.2, 29.8, 43.4].entries()) {
    panel(sw, x, 0, 0.1, 12, 11, steel);
    for (const s of [-1, 1]) sw.box(x + s * 6.2, 0, 0.12, 0.45, 11.4, 0.3, white);
    if (slim) {
      for (let y = 1.8; y < 11; y += 1.85) panel(sw, x, y, 0.13, 12, 0.08, 0x8d918f);
      for (let j = -1.5; j < 2; j++) panel(sw, x + j * 2.8, 5.75, 0.14, 2.2, 1.3, glass);
      sw.sign(x, 11.85, 0.48, [6.6, 4.4, 5][i], 1.15, ["Service", "Tires", "Brakes"][i], null, yellow);
    }
  }
  light(f, sw, 53, 3, 3.6, 4.6, dark, 1, 1);
  panel(sw, 58.2, 0.2, 0.1, 3.2, 7.4, glass);
  for (const s of [-1, 1]) sw.box(58.2 + 1.75 * s, 0, 0.12, 0.3, 7.8, 0.25, cream);
  const se = wall(f, p, shop(w, 0), shop(w, d));
  // The southeast eave carries a strip of light.
  se.box(se.w / 2, eave - 0.75, 0.9, se.w + 2, 0.7, 2.2, white);
  se.box(se.w / 2, eave - 0.95, 1.4, se.w, 0.2, 0.4, 0xfaf6df);
  if (slim) {
    for (let x = 0.6; x < se.w; x += near(f) ? 1.15 : 2.3) panel(se, x, 0.4, 0.07, 0.12, eave - 1.4, 0xcfd2ce);
    panel(se, 3.6, 10.3, 0.12, 6, 2.8, yellow);
    panel(se, 3.6, 0.2, 0.12, 3.3, 7.6, 0xd9dcd8);
    panel(se, 3.6, 3.7, 0.14, 1.6, 3.3, glass);
    panel(se, 13.6, 4.7, 0.12, 3.2, 2.6, 0x7e8583);
    se.box(18, 4.4, 0.25, 1.6, 1.9, 0.5, 0x3b3d2e);
    se.sign(18, 4.8, 0.52, 1.2, 0.9, "AIR", null, yellow);
    light(f, se, 32, 3.6, 3.2, 4, dark, 1, 2);
    se.box(18.2, 9.4, 0.3, 0.8, 1.6, 0.6, 0x9ba09e);
    // Yellow-topped posts keep cars off the wall.
    for (const x of [8.8, 24, 41]) se.column(x, Math.min(0, se.ground(x, 2.6)), 2.6, 0.55, 3.6, white);
  }
  const roof = wall(f, p, shop(w * 0.62, 14), shop(w * 0.62 + 3, 14));
  roof.box(1.5, 15.5, 0, 2.6, 6.2, 2.6, dark);
  roof.box(1.5, 21.7, 0, 1.6, 1.3, 1.6, 0x4b4f50);
}

export function shellStation(f, p) {
  if (f.row !== 3570 && f.row !== 3591) return false;
  if (!f.front) return true;
  (f.row === 3570 ? forecourt : workshop)(f, p);
  return true;
}
