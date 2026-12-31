// William James Hall, Minoru Yamasaki's white concrete tower on Kirkland Street.
// The 2010 City mesh is a solid block at the outline of the roof slab. Near
// views set the walls back under the slab, so the piers and open top storey show.
import { offset, panel } from "./neighborhood-harvard-joinery.mjs";

const white = 0xe6e2d8, face = 0xd9d5ca, joint = 0x9a968c, soffit = 0x8f8c85, glass = 0x39424a, dark = 0x24282b, stone = 0xc2bbab, metal = 0x77797a;

// Survey feet: a runs right along the front, n runs back from Kirkland Street.
const center = [-394, -300], turn = (16.1 * Math.PI) / 180, A = Math.cos(turn), N = Math.sin(turn);
export const slab = { left: -78.85, right: 75.6, front: -42, back: 30.9, top: 200.7 };
export const inset = 8;
const core = { left: -1.7, right: 34.8, back: 53.1 };
const piers = [-71.4, -36.45, -1.5, 33.45, 68.2];
const first = 19, pitch = 12.2, floors = 13, parapet = 184.2, under = 196.6;

export const james = {
  8688: {
    id: "241-53", name: "William James Hall", tone: white, kind: "concrete", use: "academic", floors: 15,
    bearing: 163.9, frontWidth: 154.5, upper: true, section: true, blank: true, minH: 3, minW: 1.5, roof: 0xd8d6cf,
    sourceDate: "2010-04-14", sourcePeak: 216.868, sourceHeight: 211.3, replacesPilot: true,
    displayShape: setBack,
    shapeNote: "The illustration sets the walls back beneath the roof slab. The City model fills that space.",
  },
};

const local = (x, y) => [(x - center[0]) * A + (y - center[1]) * N, (y - center[1]) * A - (x - center[0]) * N];

// Move the outer corners in by eight feet. The stair tower and the roof
// penthouse stay where they are. A changed mesh is left alone.
function setBack(shape, { base }) {
  const v = shape.vertices, out = v.slice();
  const sides = new Set();
  for (let i = 0; i < v.length; i += 3) {
    const [a, n] = local(v[i], v[i + 1]), h = v[i + 2] - base;
    if (h > slab.top + 0.5 || n > slab.back + 1) continue;
    let [b, m] = [a, n];
    if (Math.abs(a - slab.left) < 0.4) { b = slab.left + inset; sides.add("left"); }
    if (Math.abs(a - slab.right) < 0.4) { b = slab.right - inset; sides.add("right"); }
    if (Math.abs(n - slab.front) < 0.4) { m = slab.front + inset; sides.add("front"); }
    if (Math.abs(n - slab.back) < 1.1) { m = slab.back - inset; sides.add("back"); }
    if (b === a && m === n) continue;
    out[i] = center[0] + b * A - m * N;
    out[i + 1] = center[1] + b * N + m * A;
  }
  return sides.size === 4 ? { ...shape, vertices: out } : shape;
}

const far = (f) => f.dist > (f.mobile ? 260 : 520);
function spot(f, a, n) {
  const x = center[0] + a * A - n * N - f.X, y = center[1] + a * N + n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen along a wall in plan, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to);
  const pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

// Square shaft that sweeps outward over the lowest floors.
function pier(f, pen, x, w = 4.4) {
  const depth = (y) => 5.4 + 2.5 * Math.max(0, 1 - y / 62) ** 2, l = x - w / 2, r = x + w / 2;
  const ys = far(f) ? [-2, 62, under] : [-2, 6, 14, 24, 36, 50, 62, under];
  for (let i = 1; i < ys.length; i++) {
    const [y, Y] = [ys[i - 1], ys[i]], [d, D] = [depth(Math.max(0, y)), depth(Y)];
    pen.form([[l, y, d], [r, y, d], [r, Y, D], [l, Y, D]], 0, white);
    for (const u of [l, r]) pen.form([[u, y, 0], [u, y, d], [u, Y, D], [u, Y, 0]], 0, face, "side");
  }
  if (f.fine) for (let i = 0; i < 8; i++) { const y = first + pitch * (2 * i + 0.55); if (y < under) panel(pen, x, y, depth(y) + 0.03, w, 0.12, joint); }
}

// One bay: patterned concrete below a strip of ten windows on each floor.
function bay(f, pen, from, to) {
  const w = to - from, x = (from + to) / 2, z = 3;
  for (let i = 0; i <= floors; i++) {
    const y = first + pitch * i, h = i === floors ? parapet - y : 7;
    pen.box(x, y, z / 2, w, h, z, white);
    if (!far(f)) pen.box(x, y + h - 0.35, z / 2 + 0.12, w, 0.4, z, white);
    if (i === floors) continue;
    pen.box(x, y + 7, 1.1, w, pitch - 7, 2.2, glass);
    if (far(f)) continue;
    for (let k = 1; k < 10; k++) panel(pen, from + (w * k) / 10, y + 7, 2.26, 0.22, pitch - 7, white);
    if (!f.fine) continue;
    for (let k = 0; k < 9; k++) {
      const u = from + (w * (k + 0.5)) / 9, hex = (a, b, c) => [[u - a, y + c], [u + a, y + c], [u + b, y + 3.3], [u + a, y + 6.2 - c + 0.4], [u - a, y + 6.2 - c + 0.4], [u - b, y + 3.3]];
      pen.form(hex(0.85, 1.32, 0.7), z + 0.03, joint);
      pen.form(hex(0.72, 1.17, 0.85), z + 0.06, face);
    }
  }
  // Open storey beneath the slab.
  panel(pen, x, parapet - 1, 0.1, w, under - parapet + 1, dark);
}

// Lobby walls set back between the feet of the piers.
function lobby(f, pen, from, to, doors) {
  const w = to - from, x = (from + to) / 2;
  panel(pen, x, 0, 0.08, w, first, stone);
  pen.form([[from, first, 0], [to, first, 0], [to, first, 3], [from, first, 3]], 0, soffit, "plan");
  for (const u of doors ? [-0.31, -0.1, 0.1, 0.31] : [-0.27, -0.09]) {
    panel(pen, x + u * w, 0.4, 0.14, 5.4, 17.6, glass);
    if (far(f)) continue;
    for (const s of [-1, 1]) pen.box(x + u * w + s * 2.8, 0, 0.6, 0.35, 18.4, 1.1, dark);
    if (doors && Math.abs(u) < 0.2) pen.box(x + u * w, 8.2, 0.2, 5.4, 0.35, 0.25, metal);
  }
}

function long(f, pen, at, entries) {
  piers.forEach((a, i) => {
    if (at(a) === null) return;
    if (i && at(piers[i - 1]) !== null) {
      const [l, r] = [at(piers[i - 1]), at(a)].sort((x, y) => x - y);
      bay(f, pen, l + 2.2, r - 2.2);
      lobby(f, pen, l + 2.2, r - 2.2, entries.includes(i));
    }
    pier(f, pen, at(a));
  });
}

// Blank end walls of large panels, with a slot of glass beside each pier.
function end(f, pen) {
  const { w } = pen, x = w / 2, l = 5.2, r = w - 5.2;
  pen.box(x, first, 1.5, r - l, parapet - first, 3, white);
  for (const u of [3.6, w - 3.6]) {
    panel(pen, u, first, 0.15, 3.2, parapet - first, white);
    for (let i = 0; i < floors; i++) panel(pen, u, first + pitch * i + 6, 0.2, 1.9, 6.2, glass);
  }
  panel(pen, x, parapet - 1, 0.1, w, under - parapet + 1, dark);
  if (!far(f)) {
    for (let i = 0; i <= floors; i++) panel(pen, x, first + pitch * i + 6.6, 3.04, r - l, f.fine ? 0.16 : 0.3, joint);
    for (let i = 1; i < 4; i++) panel(pen, l + ((r - l) * i) / 4, first, 3.05, f.fine ? 0.14 : 0.28, parapet - first, joint);
  }
  lobby(f, pen, l - 3, r + 3, false);
  for (const u of [0.2, w - 0.2]) pier(f, pen, u, 3.6);
}

function roof(f, p) {
  const { left, right, front, back, top } = slab;
  const long = wall(f, p, [left, front], [right, front]);
  long.box(long.w / 2, under, (front - back) / 2, long.w, top + 0.15 - under, back - front, white);
  long.box(long.w / 2, under - 0.05, (front - back) / 2, long.w - 1, 0.1, back - front - 1, soffit);
  if (far(f)) return;
  // Short ribs along the gutter.
  for (const pen of [long, wall(f, p, [right, front], [right, back]), wall(f, p, [left, back], [left, front])]) {
    const n = Math.round(pen.w / (f.fine ? 1.6 : 4.8));
    for (let i = 0; i < n; i++) panel(pen, (pen.w * (i + 0.5)) / n, top - 1.3, 0.06, f.fine ? 0.5 : 1.5, 1.2, joint);
  }
}

// The windowless lift and stair tower rises past the roof on the north side.
function tower(f, p) {
  const { left, right, back } = core;
  for (const [from, to] of [[[right, back], [left, back]], [[right, slab.back - inset], [right, back]], [[left, back], [left, slab.back - inset]]]) {
    const pen = wall(f, p, from, to), { w } = pen;
    if (far(f)) continue;
    for (let i = 0; i < 16; i++) panel(pen, w / 2, first + pitch * i, 0.06, w, f.fine ? 0.16 : 0.3, joint);
    if (w > 33) for (const u of [0.25, 0.5, 0.75]) panel(pen, w * u, 0, 0.06, f.fine ? 0.14 : 0.28, 215.5, joint);
    if (w > 33) { panel(pen, w / 2, 0.2, 0.12, 6.5, 8, dark); pen.box(w / 2, 8.4, 1.5, 9, 0.5, 3, white); }
  }
}

export function drawJames(f, p) {
  if (f.row !== 8688) return false;
  if (!f.front) return true;
  const { left, right, front, back } = slab, l = left + inset, r = right - inset, s = front + inset, n = back - inset;
  long(f, wall(f, p, [l, s], [r, s]), (a) => a - l, [2, 3]);
  // The stair tower takes the place of one bay on the north side.
  const rear = wall(f, p, [r, n], [l, n]);
  long(f, rear, (a) => (a > 0 ? null : r - a), []);
  pier(f, rear, r - piers[4]);
  bay(f, rear, r - piers[4] + 2.2, r - core.right);
  lobby(f, rear, r - piers[4] + 2.2, r - core.right, false);
  end(f, wall(f, p, [r, s], [r, n]));
  end(f, wall(f, p, [l, n], [l, s]));
  tower(f, p);
  roof(f, p);
  return true;
}
