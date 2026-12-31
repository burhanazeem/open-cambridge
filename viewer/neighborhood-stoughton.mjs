// The Mary Fiske Stoughton House at 90 Brattle Street. Walls, roofs and dormers
// stay on the City model, which fills the porch between the turret and the
// garage. The drawing opens it. walk/NEIGHBORHOOD-WEST.md lists the estimates.
import { offset, panel, rail } from "./neighborhood-harvard-joinery.mjs";
import { arcade } from "./shopfronts/arcade.mjs";

const shingle = 0x5b5e60, shade = 0x484a4c, trim = 0x3d4043, bar = 0x34373a, glass = 0x47545d, brick = 0x673f35, pot = 0x774a3d, lead = 0x7b8388, roof = 0x7d776a, dark = 0x232425, paving = 0x77716a;

// Survey feet from the middle: s runs west along the front, n runs out to Brattle Street.
const center = [-3450, -820], turn = (286.1 * Math.PI) / 180, S = [Math.sin(turn), Math.cos(turn)], E = [S[1], -S[0]];
const world = (s, n) => [center[0] + s * S[0] + n * E[0], center[1] + s * S[1] + n * E[1]];
export const gable = { from: -39.2, to: -19.6, n: 28.9, eave: 24.7, ridge: [-28.5, 33.7] };
export const turret = [[-19.5, 21.9], [-11.2, 21.9], [-8.8, 20.7], [-6.5, 19], [-4.4, 16.8], [-4.4, 9.7]];
export const porch = { wall: [-4.4, 31.7], n: 9.7, from: -2.4, to: 21.8, head: 9.8, depth: 9 };
export const wing = { from: 31.7, to: 53.4, n: 14.45 };
export const bay = [[-39.2, -15.4], [-42.3, -11.6], [-42.3, -4.6], [-39.2, -1.1]];
// Middle, size, foot and top of each brick stack. The City model has only the last.
export const chimneys = [[-22.6, 11.2, 3.2, 3.6, 30, 41], [-28.6, -19.8, 6.4, 2.4, 32, 41], [28.35, -6.7, 9.8, 9.7, 31.5, 39.3]];

export const stoughton = {
  8104: {
    id: "312-4", name: "Mary Fiske Stoughton House", kind: "wood", tone: shingle, floors: 2, use: "residential", bearing: 16.1, frontWidth: 92.6,
    sourceDate: "2010-04-14", sourcePeak: 39.969, sourceHeight: 43,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 1.2, minW: 1, roof,
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 31 October 2009",
      url: "https://commons.wikimedia.org/wiki/File:Mary_Fisk_Stoughton_House_-_IMG_1721.jpg",
    },
    exteriorNote: "Photographs guide the Brattle Street front. The Ash Street side, the west side and the back are estimated.",
  },
};

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, from, to) {
  const spot = ([s, n]) => {
    const [X, Y] = world(s, n), x = X - f.X, y = Y - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// A dark casing with small panes in the upper sash, or over the whole light.
function sash(f, pen, x, y, h, w = 2.6, { z = 0, full = false, cut = 0 } = {}) {
  if (far(f)) return panel(pen, x, y, z + 0.1, w, h, glass);
  pen.box(x, y - 0.4, z + 0.08, w + 0.7, h + 0.75, 0.16, trim);
  pen.box(x, y - 0.45, z + 0.16, w + 0.9, 0.22, 0.32, trim);
  if (!near(f)) panel(pen, x, y, z + 0.18, w, h, glass);
  else {
    pen.glass(x, y, z + 0.18, w, h);
    const low = full ? y : y + h / 2;
    if (!full) panel(pen, x, low - 0.08, z + 0.24, w, 0.18, bar);
    if (!f.mobile) {
      const across = Math.max(2, Math.round(w / 0.85)), up = Math.max(2, Math.round((y + h - low) / 1));
      for (let k = 1; k < across; k++) panel(pen, x - w / 2 + (w * k) / across, low, z + 0.23, 0.07, y + h - low, bar);
      for (let k = 1; k < up; k++) panel(pen, x, low + ((y + h - low) * k) / up, z + 0.23, w, 0.07, bar);
    }
  }
  // Clipped upper corners.
  if (cut) for (const k of [-1, 1]) {
    const c = [[x + (k * w) / 2, y + h - cut], [x + (k * w) / 2, y + h], [x + k * (w / 2 - cut), y + h]];
    pen.form(k > 0 ? c : c.reverse(), z + 0.26, trim);
  }
}
const row = (f, pen, xs, ...rest) => { for (const x of xs) sash(f, pen, x, ...rest); };

// Broad shingle courses, a flared foot and the eave board.
function clad(f, pen, top, l = 0, r = pen.w, foot = 0) {
  if (near(f) && !f.mobile) for (let y = foot + 1.05; y < top - 0.6; y += 1.05) panel(pen, (l + r) / 2, y, 0.03, r - l, 0.09, shade);
  if (!far(f) && !foot) pen.box((l + r) / 2, -2, 0.1, r - l, 2.5, 0.3, shade);
}
const eave = (pen, y, l = -0.4, r = pen.w + 0.4) => pen.box((l + r) / 2, y - 0.5, 0.4, r - l, 0.55, 0.9, trim);
function rakes(pen, path) {
  for (let i = 1; i < path.length; i++) rail(pen, path[i - 1][0], path[i - 1][1] - 0.25, path[i][0], path[i][1] - 0.25, 0.15, 0.65, 0.8, trim);
}
function courses(f, pen, [l, low], [x, top], r) {
  if (!near(f) || f.mobile) return;
  for (let y = low + 1; y < top - 0.8; y += 1.05) { const t = (y - low) / (top - low), a = l + (x - l) * t, b = r + (x - r) * t; panel(pen, (a + b) / 2, y, 0.03, b - a, 0.09, shade); }
}

function street(f, p) {
  // Gabled end at the corner of Ash Street.
  const pen = wall(f, p, [gable.from, gable.n], [gable.to, gable.n]), x = gable.ridge[0] - gable.from;
  clad(f, pen, gable.eave);
  courses(f, pen, [0, gable.eave], [x, gable.ridge[1]], pen.w);
  rakes(pen, [[-0.5, gable.eave - 0.2], [x, gable.ridge[1] + 0.35], [pen.w + 0.4, gable.eave - 0.2]]);
  pen.box(pen.w / 2, 11.4, 0.3, pen.w, 0.45, 0.6, trim);
  row(f, pen, [4.6, 8.7, 12.8], 3.2, 7, 3.6);
  row(f, pen, [7.6, 11.9], 14.2, 6.6, 3.8);
  sash(f, pen, x + 0.2, 24.6, 4.9, 3.8);
  // Round turret, on the facets of the City model.
  const facets = turret.slice(1).map((to, i) => wall(f, p, turret[i], to));
  for (const q of facets) { clad(f, q, 24.7); eave(q, 24.7, -0.15, q.w + 0.15); }
  sash(f, facets[0], 6.7, 14.8, 5.4, 2.3);
  for (const i of [1, 2]) sash(f, facets[i], facets[i].w / 2, 14.8, 5.4, 2.1);
  row(f, facets[0], [4, 6.8], 4.2, 3.2, 2.1, { full: true });
  for (const i of [1, 2]) sash(f, facets[i], facets[i].w / 2, 4.2, 3.2, 2, { full: true });
  // Finial over the turret roof.
  const tip = wall(f, p, [-12.6, 12.2], [-11.6, 12.2]);
  for (let k = 0; k < 5; k++) tip.column(0, 33.2 + k * 0.75, 0, 1.9 - k * 0.38, 0.8, roof);
}

// The porch between the turret and the garage wing.
function recess(f, p) {
  const { wall: [a, b], n, from, to, head, depth: d } = porch, pen = wall(f, p, [a, n], [b, n]), l = from - a, r = to - a, x = (l + r) / 2, w = r - l;
  clad(f, pen, 22, 0, pen.w, 11.2);
  clad(f, pen, 11, r, pen.w);
  eave(pen, 22);
  pen.box(x, -1, -d / 2, w, 1.25, d, paving);
  pen.box(x, head, -d / 2, w, 0.2, d, shade);
  pen.box(x, 0, -d, w, head, 0.3, shingle);
  for (const k of [l, r]) pen.box(k, 0, -d / 2, 0.3, head, d, shingle);
  pen.box(x, head - 0.1, 0.1, w + 1, 0.45, 0.35, trim);
  for (const k of [-1, 1]) {
    const e = k < 0 ? l : r, c = [[e, head - 2.4], [e, head], [e - k * 2.4, head], [e - k * 0.7, head - 0.7]];
    pen.form(k > 0 ? c : c.reverse(), 0.04, shingle);
    pen.box(e + k * 0.2, 0, 0.1, 0.4, head, 0.35, trim);
  }
  const back = offset(pen, 0, 0, -d + 0.15);
  sash(f, back, l + 5, 2.8, 5.6, 5, { full: true });
  panel(back, x + 3.4, 0.3, 0.06, 5, 8, trim);
  panel(back, x + 3.4, 0.3, 0.1, 3.6, 7.2, dark);
  if (near(f)) for (const y of [1, 4.2]) for (const k of [-0.85, 0.85]) panel(back, x + 3.4 + k, y, 0.14, 1.3, 2.6, bar);
  // Broad windows with clipped corners above.
  row(f, pen, [4.6, 13.6, 22.6], 14.6, 4.6, 5, { full: true, cut: 0.9 });
  sash(f, pen, 31, 14.6, 4.6, 3.4);
  sash(f, pen, 31, 3.6, 5.2, 3.4);
}

function garage(f, p) {
  const pen = wall(f, p, [wing.from, wing.n], [wing.to, wing.n]), x = 11.2, w = 15.6, h = 9;
  clad(f, pen, 24.7, 0, pen.w, 11);
  clad(f, pen, 11, 0, x - w / 2);
  clad(f, pen, 11, x + w / 2, pen.w);
  eave(pen, 24.7);
  pen.box(pen.w / 2, 11.2, 0.35, pen.w, 0.4, 0.7, trim);
  panel(pen, x, -1, 0.06, w + 0.8, h + 1.4, trim);
  panel(pen, x, -1, 0.1, w, h + 1, 0x3a3f42);
  if (!far(f)) {
    for (let k = 0; k < 6; k++) {
      const at = x - w / 2 + ((k + 0.5) * w) / 6;
      if (near(f)) { pen.glass(at, 7.2, 0.14, 2.1, 1.2); for (const y of [0.4, 3.7]) panel(pen, at, y, 0.14, 2.1, 2.9, 0x474c4f); }
      else panel(pen, at, 7.2, 0.14, 2.1, 1.2, glass);
    }
    for (const k of [-1, 1]) { const e = x + (k * w) / 2, c = [[e, h - 1.6], [e, h], [e - k * 1.6, h]]; pen.form(k > 0 ? c : c.reverse(), 0.18, trim); }
  }
  row(f, pen, [4.2, 7.7, 11.2, 14.7, 18.2], 14.6, 6, 2.6, { full: true });
  const dormer = wall(f, p, [39.1, 12.7], [46.4, 12.7]);
  sash(f, dormer, dormer.w / 2, 26.9, 2.2, 4.8, { full: true });
  eave(dormer, 30, -0.9, dormer.w + 0.9);
}

// Ash Street, the back and the west side, which the photographs barely show.
function rest(f, p) {
  const plain = (a, b, top, items, peak) => {
    const q = wall(f, p, a, b);
    clad(f, q, top);
    if (peak) rakes(q, peak); else eave(q, top, 0, q.w);
    for (const [x, y, h, w] of items) sash(f, q, x, y, h, w);
  };
  const two = (xs, w = 3) => xs.flatMap((x) => [[x, 3.2, 6.6, w], [x, 14.4, 6, w]]);
  plain([-39.2, 7.9], [-39.2, 28.9], 24.7, two([6, 15], 3.6));
  plain([-39.2, -1.1], [-39.2, 7.9], 32.5, two([4.5]));
  for (let i = 1; i < bay.length; i++) plain(bay[i - 1], bay[i], 32.5, two([i === 2 ? 3.5 : 2.4], i === 2 ? 3.4 : 2.4));
  plain([-42.3, -34.8], [-42.3, -17.4], 24.7, two([5, 12.4]), [[-0.4, 24.4], [9.2, 34.2], [17.4, 25]]);
  plain([2.9, -34.8], [-42.3, -34.8], 24.7, two([5, 13, 22.6, 32, 40]));
  plain([2.9, -15.4], [2.9, -34.8], 24.7, [[14, 3.2, 6.6, 3], [9.5, 14.4, 6, 3], [15, 14.4, 6, 3]]);
  plain([20.4, -27.2], [3.7, -27.1], 11.8, [2.6, 6.5, 10.3, 14.2].map((x) => [x, 2.4, 7, 3]));
  plain([23.6, -15.4], [2.9, -15.4], 22, [4, 10.4, 16.8].map((x) => [x, 14.4, 5, 3]));
  plain([53.4, 14.5], [53.5, -34.8], 24.7, two([6, 16, 26, 36, 44]));
  plain([50.2, -39.4], [34.4, -39.4], 24.2, two([4, 11.8]));
  for (const [s, n, w, d, foot, top] of chimneys) {
    const pen = wall(f, p, [s, n], [s + 1, n]);
    pen.box(0, foot, 0, w, top - foot, d, brick);
    pen.box(0, top - 0.5, 0, w + 0.4, 0.5, d + 0.4, brick);
    pen.box(0, foot, 0, w + 0.2, 0.9, d + 0.2, lead);
  }
  const [s, n, , , , top] = chimneys[0], pots = wall(f, p, [s, n], [s, n + 1]);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) { pots.column(x, top, 0, 0.62, 2, pot); pots.column(x, top + 1.7, 0, 0.78, 0.3, pot); }
}

export function drawStoughton(f, p) {
  if (f.row !== 8104) return false;
  // Open the City model's solid wall between the turret and the garage wing.
  const x = f.X + (f.w * f.u) / 2 - center[0], y = f.Y + (f.w * f.v) / 2 - center[1], s = x * S[0] + y * S[1], n = x * E[0] + y * E[1];
  const [a, b] = porch.wall;
  if (Math.abs(s - (a + b) / 2) < 0.6 && Math.abs(n - porch.n) < 0.4) {
    const l = porch.from - a, r = porch.to - a;
    f.recess = arcade(f, 40, [[-Infinity, l, 0], [l, r, null, porch.head, 0], [r, Infinity, 0]]);
  }
  if (!f.front) return true;
  street(f, p);
  recess(f, p);
  garage(f, p);
  if (!far(f)) rest(f, p);
  return true;
}
