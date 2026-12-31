// The Cooper-Frost-Austin House at 21 Linnaean Street, built from 1681 and
// kept by Historic New England. The City mesh supplies the saltbox roof, the
// chimney and the long shed. The near display adds the front vestibule and the
// overhanging east gable. See walk/NEIGHBORHOOD-WEST.md.
import { offset, panel, stroke, arched, archTrim, light } from "./neighborhood-harvard-joinery.mjs";
import { lines } from "./neighborhood-cooper-frost-fences.mjs";

const white = 0xf0f2f0, shade = 0xc7cbcb, sash = 0xf3f4f2, dark = 0x262b2d, screen = 0x343a3b, soot = 0x2b2a2c, brick = 0x8f5444;
const granite = 0x9c9b97, glass = 0x39464e, blue = 0x2468b4, tin = 0x9fa8ab;

// Local feet: a runs right along the front, n runs back from Linnaean Street.
const center = [-2680, 2347.9], turn = (15.9 * Math.PI) / 180, axis = [Math.cos(turn), Math.sin(turn)];
export const house = { w: 42.3, eave: 16, ridge: 9.2, top: 27.1, back: 30, low: 8.1 };
export const vestibule = { from: 18.2, to: 27.8, out: 4.5, eave: 7.7, top: 9.9, ridge: [20.6, 25.4] };
export const jetty = 0.75;
export const upper = [6.4, 12.5, 22.2, 31.2, 36.6], lower = [6.3, 12.5, 31.4, 36.8];
export const shed = { from: [-36.3, 8.2], to: [0, 21.8], arches: [15.8, 24.8, 33.8], half: 4.05, spring: 6.1, rise: 2.3 };
export const gate = [22.3, 25.7];

export const studies = {
  11080: {
    id: "156-9", name: "Cooper-Frost-Austin House", tone: 0xffffff, kind: "wood", floors: 2, use: "civic", bearing: 164, frontWidth: house.w,
    blank: true, entry: false, upper: true, section: true, screenFinish: true, minH: 3, minW: 1, roof: 0xb9b4a8,
    sourceDate: "2010-04-14", sourcePeak: 32.394, sourceHeight: 30, replacesPilot: true,
    displayShape: finish,
    shapeNote: "The illustration adds the front vestibule and the overhang of the east gable. The City model leaves both out.",
  },
};

const world = (a, n) => [center[0] + a * axis[0] - n * axis[1], center[1] + a * axis[1] + n * axis[0]];
const rear = (n) => house.top - ((n - house.ridge) * (house.top - house.low)) / (house.back - house.ridge);

// Add closed pieces to the City mesh. Leave any other survey as it was.
function finish(shape, { base }) {
  if (shape.vertices.length !== 138 || shape.index.length !== 231) return shape;
  const v = [...shape.vertices], ix = [...shape.index];
  const face = (...points) => {
    const s = v.length / 3;
    for (const [a, n, h] of points) v.push(...world(a, n), base + h);
    for (let i = 2; i < points.length; i++) ix.push(s, s + i - 1, s + i);
  };
  const { from: a, to: A, out, eave: e, top, ridge: [r, R] } = vestibule, o = 0.4;
  face([a, -out, 0], [A, -out, 0], [A, -out, e], [a, -out, e]);
  face([A, -out, 0], [A, 0, 0], [A, 0, e], [A, -out, e]);
  face([a, 0, 0], [a, -out, 0], [a, -out, e], [a, 0, e]);
  face([a - o, -out - o, e], [A + o, -out - o, e], [R, 0, top], [r, 0, top]);
  face([A + o, -out - o, e], [A + o, 0, e], [R, 0, top]);
  face([a - o, 0, e], [a - o, -out - o, e], [r, 0, top]);
  face([a - o, 0, e], [A + o, 0, e], [A + o, -out - o, e], [a - o, -out - o, e]);
  // East gable, from the front eave to the point where the back slope passes it.
  const w = house.w, W = w + jetty, low = house.eave, end = house.back - ((low - house.low) * (house.back - house.ridge)) / (house.top - house.low);
  face([W, 0.1, low], [W, end, low], [W, house.ridge, house.top]);
  face([w, 0.1, low], [w, end, low], [W, end, low], [W, 0.1, low]);
  face([w, 0.1, low], [W, 0.1, low], [W, house.ridge, house.top], [w, house.ridge, house.top]);
  face([W, end, low], [w, end, low], [w, house.ridge, house.top], [W, house.ridge, house.top]);
  return { ...shape, vertices: Float32Array.from(v), index: Uint32Array.from(ix), triangles: ix.length / 3 };
}

const far = (f) => f.dist > (f.mobile ? 170 : 330);
const near = (f) => f.dist < (f.mobile ? 75 : 170);
function spot(f, [a, n]) {
  const [X, Y] = world(a, n), x = X - f.X, y = Y - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen for the wall between two plan points, measured from its left end.
function wall(f, p, from, to) {
  const [x, z] = spot(f, from), [X, Z] = spot(f, to), angle = Math.atan2(z - Z, X - x), pen = offset(p, x, 0, z, angle);
  pen.w = Math.hypot(X - x, Z - z);
  pen.ground = (u, d = 1) => f.rise?.(x + u * Math.cos(angle) + d * Math.sin(angle), z - u * Math.sin(angle) + d * Math.cos(angle)) ?? 0;
  return pen;
}

function window(f, pen, x, y, w, h, rows = 5, cols = 4) {
  light(f, pen, x, y, w, h, sash, cols, rows);
  if (far(f)) return;
  pen.box(x, y - 0.42, 0.14, w + 0.75, 0.24, 0.36, white);
  pen.box(x, y + h + 0.2, 0.12, w + 0.8, 0.2, 0.36, white);
}
const board = (pen, x, from, to, w = 0.55) => pen.box(x, from, 0.05, w, to - from, 0.2, sash);

// The three arched, screened bays of the shed and the wide door beside them.
function carriage(f, p) {
  const { from, to, arches, half, spring, rise } = shed, pen = wall(f, p, from, to);
  pen.box(pen.w / 2, 12.5, 0.12, pen.w, 0.5, 0.5, shade);
  for (const [i, x] of arches.entries()) {
    arched(pen, x, spring, 0.06, half, rise, 0.9, screen);
    if (far(f)) continue;
    archTrim(pen, x, spring, 0.16, half + 0.02, rise + 0.02, 0.3, sash);
    for (const s of [-1, 1]) {
      board(pen, x + s * (half + 0.2), 0, spring, 0.4);
      pen.box(x + s * (half + 0.2), spring - 0.1, 0.12, 0.7, 0.2, 0.4, sash);
      pen.box(x + (s * half) / 3, 0.9, 0.1, 0.16, spring + rise * 0.92 - 0.9, 0.12, sash);
    }
    pen.box(x, 0.75, 0.12, 2 * half, 0.25, 0.3, shade);
    pen.box(x, 4.1, 0.1, 2 * half, 0.14, 0.12, sash);
    // The bay beside the house holds a screen door.
    if (i === 2) for (const [y, h] of [[0.9, 0.7], [2.9, 0.4], [7.1, 0.3]]) pen.box(x, y, 0.13, 2.6, h, 0.14, sash);
  }
  // Boarded doors at the far end.
  panel(pen, 5.7, 0.6, 0.08, 9.6, 8.6, white);
  if (far(f)) return;
  for (let x = 0.9; x < 10.6; x += 1.2) panel(pen, x, 0.6, 0.1, 0.07, 8.6, shade);
  pen.box(5.7, 9.2, 0.12, 10.2, 0.35, 0.3, sash);
  for (const y of [1.6, 7.8]) pen.box(9.4, y, 0.14, 1.9, 0.16, 0.1, dark);
}

// White paint on the brick stack, a dark cap and lead at the roof.
function chimney(f, p) {
  const plan = [[18.1, 7.5], [24.4, 8], [24.2, 10.2], [19.9, 9.9], [19.8, 11.3], [17.9, 11.2]];
  plan.forEach((from, i) => {
    const to = plan[(i + 1) % plan.length], pen = wall(f, p, from, to), w = pen.w;
    panel(pen, w / 2, 24, 0.06, w + 0.1, 8.4, 0xefeadd);
    pen.box(w / 2, 31.35, 0.08, w + 0.45, 0.75, 0.5, soot);
    pen.box(w / 2, 32.1, 0.08, w + 0.25, 0.35, 0.35, soot);
    if (far(f)) return;
    // Raised strips of brick at the corners and middle of the broad sides.
    for (const x of w > 5 ? [0.45, w * 0.42, w - 0.45] : [0.3, w - 0.3]) pen.box(x, 24, 0.12, w > 5 ? 0.95 : 0.6, 7.35, 0.3, 0xf6f2e7);
    if (near(f)) for (let y = 26.6; y < 31.2; y += 0.42) panel(pen, w / 2, y, 0.285, w, 0.045, 0xbdb6a6);
  });
  const front = wall(f, p, plan[0], plan[1]);
  front.box(front.w / 2, 25.3, 0.25, front.w + 0.3, 0.6, 0.45, 0x55534f);
}

function entry(f, p) {
  const { from, to, out, eave } = vestibule, pen = wall(f, p, [from, -out], [to, -out]), mid = pen.w / 2;
  for (const x of [0.2, pen.w - 0.2]) board(pen, x, 0, eave, 0.42);
  pen.box(mid, eave - 0.55, 0.12, pen.w + 0.3, 0.5, 0.35, sash);
  pen.box(mid, eave - 0.1, 0.24, pen.w + 0.75, 0.2, 0.6, white);
  // Six-panel door with two lights at the top.
  for (const s of [-1, 1]) board(pen, mid + s * 1.6, 0.3, 7, 0.42);
  pen.box(mid, 6.85, 0.05, 3.6, 0.3, 0.24, sash);
  panel(pen, mid, 0.35, 0.09, 2.75, 6.5, 0xdfe1dd);
  pen.box(mid, 0.1, 0.45, 3.7, 0.25, 1, granite);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    panel(pen, mid + s * 0.62, 6.05, 0.12, 0.85, 0.55, glass);
    for (const [y, h] of [[0.75, 1.9], [3.3, 2.4]]) {
      panel(pen, mid + s * 0.62, y, 0.11, 0.95, h, shade);
      panel(pen, mid + s * 0.62, y + 0.1, 0.13, 0.78, h - 0.2, 0xe6e8e4);
    }
  }
  pen.box(mid, 2.85, 0.13, 0.85, 0.2, 0.08, 0x8b7a4c);
  pen.box(mid + 1.12, 3.1, 0.17, 0.13, 0.55, 0.16, dark);
  pen.sign(mid + 2.12, 4.55, 0.12, 0.55, 0.42, "21", null, dark);
  // Lantern on an iron bracket.
  pen.box(mid + 3.1, 6.35, 0.22, 0.2, 0.5, 0.14, dark);
  pen.box(mid + 3.1, 5.2, 0.42, 0.42, 0.85, 0.42, 0xb9a878);
  for (const y of [5.05, 6.05]) pen.box(mid + 3.1, y, 0.42, 0.52, 0.14, 0.52, dark);
  for (const [s, side] of [[-1, wall(f, p, [from, 0], [from, -out])], [1, wall(f, p, [to, -out], [to, 0])]]) {
    side.box(side.w / 2, eave - 0.55, 0.1, side.w, 0.5, 0.3, sash);
    if (s < 0) window(f, side, side.w / 2, 2.5, 1.75, 3.9, 4, 3);
  }
}

// Two pots by the door, a brick walk and granite steps down to the street.
function yard(f, p) {
  const at = (a, n) => { const [x, z] = spot(f, [a, n]); return [x, (f.rise?.(x, z) ?? 0) + 0.62, z]; };
  const quad = (a, n, A, N, c, up = 0) => p.form([at(a, n), at(A, n), at(A, N), at(a, N)].map(([x, y, z]) => [x, y + up, z]), 0, c, "plan");
  for (let n = -5; n > -16.3; n -= 1.25) quad(gate[0] - 0.4, n, gate[1] + 0.4, Math.max(-16.3, n - 1.25), brick);
  const top = at(24, -16)[1], foot = at(24, -20)[1], steps = 3, step = wall(f, p, [gate[0], -16.3], [gate[1], -16.3]);
  for (let i = 0; i < steps; i++) {
    const y = foot + ((top - foot) * (i + 1)) / steps;
    step.box(step.w / 2, foot - 0.4, (steps - i) * 1.05 - 0.5, step.w - 0.3, y - foot + 0.4, 1.05, i % 2 ? granite : 0xa9a8a3);
  }
  if (!near(f)) return;
  const pots = wall(f, p, [vestibule.from, -vestibule.out], [vestibule.to, -vestibule.out]);
  for (const s of [-1, 1]) {
    const x = pots.w / 2 + s * 2.6, y = Math.max(0, pots.ground(x, 0.9));
    pots.column(x, y, 0.9, 0.85, 0.75, 0x35304a);
    pots.column(x, y + 0.75, 0.9, 1.15, 0.4, 0x6f8f4a);
    pots.column(x, y + 1.1, 0.9, 0.7, 0.35, s > 0 ? 0xc9c24e : 0x86a05c);
  }
}

// Three rails between rounded posts along the sidewalk.
function rails(f, p, from, to) {
  const pen = wall(f, p, from, to), n = Math.max(1, Math.round(pen.w / 8.5)), low = (x) => pen.ground(x, 0);
  for (let i = 0; i <= n; i++) {
    const x = (i * pen.w) / n;
    pen.box(x, low(x) - 0.5, 0, 0.5, 4.1, 0.5, sash);
    pen.box(x, low(x) + 3.6, 0, 0.36, 0.2, 0.36, sash);
    if (i === n) continue;
    const X = ((i + 1) * pen.w) / n;
    for (const h of [0.35, 1.55, 2.75]) for (const z of [0.08, -0.08]) stroke(pen, x, low(x) + h, X, low(X) + h, z, 0.28, white);
    if (near(f)) for (const h of [0.49, 1.69, 2.89]) pen.form([[x, low(x) + h, -0.08], [X, low(X) + h, -0.08], [X, low(X) + h, 0.08], [x, low(x) + h, 0.08]], 0, white, "plan");
  }
}

function pickets(f, p, [x, y, X, Y]) {
  const flat = ([U, V]) => { const u = U - f.X, v = V - f.Y; return [u * f.u + v * f.v, u * f.v - v * f.u]; };
  const [a, z] = flat([x, y]), [A, Z] = flat([X, Y]), w = Math.hypot(A - a, Z - z), n = Math.max(1, Math.round(w / (near(f) ? 0.46 : 1.4)));
  const ground = (t) => f.rise?.(a + (A - a) * t, z + (Z - z) * t) ?? 0, pen = offset(p, a, 0, z, Math.atan2(z - Z, A - a)), posts = Math.max(1, Math.round(w / 7));
  for (let i = 0; i < posts; i++) {
    const t = i / posts, T = (i + 1) / posts;
    pen.box(t * w, ground(t) - 0.4, 0, 0.42, 3.9, 0.42, sash);
    for (const h of [0.7, 2.4]) stroke(pen, t * w, ground(t) + h, T * w, ground(T) + h, 0.04, 0.24, white);
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    pen.box(t * w, ground(t) + 0.2, 0.1, near(f) ? 0.24 : 0.5, 2.8, 0.08, sash);
    if (near(f)) pen.form([[t * w - 0.12, ground(t) + 3], [t * w + 0.12, ground(t) + 3], [t * w, ground(t) + 3.25]], 0.1, sash);
  }
}

// Lights and a small vent lie in the long back slope of the roof.
function skylights(f, p) {
  const pen = wall(f, p, [house.w, 0], [0, 0]), at = (a, n, up = 0.12) => [house.w - a, rear(n) + up, n];
  for (const [a, n, w, l] of [[27.6, 12.2, 2, 2.6], [16.4, 21.6, 2, 2.6], [22.6, 23.4, 2, 2.6], [12, 25.4, 2, 2.6]]) {
    for (const [g, c, up] of [[0.22, tin, 0.14], [0, glass, 0.2]])
      pen.form([at(a - w / 2 - g, n - g, up), at(a + w / 2 + g, n - g, up), at(a + w / 2 + g, n + l * 0.74 + g, up), at(a - w / 2 - g, n + l * 0.74 + g, up)], 0, c, "plan");
  }
}

export function cooperFrostAustin(f, p) {
  if (f.row !== 11080) return false;
  if (!f.front) return true;
  const H = house, front = wall(f, p, [0, 0], [H.w, 0]);
  for (const x of upper) window(f, front, x, 10.8, 2, 4.2);
  for (const x of lower) window(f, front, x, 2.7, 2.05, 4.3);
  front.box(H.w / 2, H.eave - 0.6, 0.18, H.w + 0.5, 0.55, 0.5, white);
  front.box(H.w / 2, -0.1, 0.05, H.w, 0.95, 0.2, shade);
  for (const x of [0.32, H.w - 0.32]) board(front, x, 0.6, H.eave - 0.5, 0.65);
  entry(f, p);
  // The gables. Distances on the east wall start at the front corner.
  const east = wall(f, p, [H.w, 0], [H.w, H.back]), west = wall(f, p, [0, H.back], [0, 0]);
  const gable = wall(f, p, [H.w + jetty, 0], [H.w + jetty, H.back]);
  window(f, east, 9.1, 2.6, 2.05, 4.3);
  window(f, east, 20.7, 2.3, 1.9, 3.5, 4);
  window(f, east, 8.9, 10.9, 2, 4.2);
  window(f, east, 19.8, 10.2, 1.4, 2.4, 4, 3);
  window(f, gable, 9.1, 18.8, 1.65, 2.5, 3, 4);
  const back = H.back;
  window(f, west, back - 9.1, 2.6, 2.05, 4.3);
  window(f, west, back - 9, 10.9, 2, 4.2);
  window(f, west, back - 19.6, 9.6, 1.4, 2.4, 4, 3);
  window(f, west, back - 9.1, 18.8, 1.65, 2.5, 4, 3);
  east.box(back / 2, -0.1, 0.05, back, 0.95, 0.2, shade);
  west.box(back / 2 + 4, -0.1, 0.05, back - 8, 0.95, 0.2, shade);
  board(east, 0.3, 0.6, H.eave, 0.6);
  board(east, back - 0.25, 0.6, H.low - 0.4, 0.5);
  board(west, back - 0.3, 0.6, H.eave - 0.4, 0.6);
  // Rake boards follow both slopes.
  const end = back - ((H.eave - H.low) * (back - H.ridge)) / (H.top - H.low);
  for (const [pen, x, d] of [[gable, (n) => n, end], [east, (n) => n, back], [west, (n) => back - n, back]]) {
    if (pen !== east) stroke(pen, x(0), H.eave - 0.2, x(H.ridge), H.top - 0.3, 0.12, 0.55, sash);
    stroke(pen, x(pen === east ? end : H.ridge), rear(pen === east ? end : H.ridge) - 0.3, x(d), rear(d) - 0.3, 0.12, 0.55, sash);
  }
  // Moulded foot of the overhang, with the end of a beam below it.
  gable.box(end / 2, H.eave - 0.12, 0.02, end, 0.32, 0.2, sash);
  east.box(end - 2.2, H.eave - 0.75, jetty / 2, 0.75, 0.6, jetty, white);
  // Back of the lean-to and the small ell with its side door.
  const lean = wall(f, p, [H.w, back], [0, back]), ell = wall(f, p, [34.5, 30], [34.5, 37.3]);
  lean.box(lean.w / 2, H.low - 0.45, 0.1, lean.w, 0.4, 0.4, white);
  opening(f, ell, 4.6);
  for (const x of [7.05]) board(ell, x, 0, 8, 0.4);
  const tail = wall(f, p, [34.5, 37.3], [25.9, 37.3]);
  for (const x of [0.2, tail.w - 0.2]) board(tail, x, 0, 8.2, 0.4);
  carriage(f, p);
  chimney(f, p);
  if (!far(f)) {
    skylights(f, p);
    // Blue oval marker of the Cambridge Historical Commission.
    const oval = (rx, ry) => Array.from({ length: 20 }, (_, i) => [36.7 + rx * Math.cos((i * Math.PI) / 10), 8.9 + ry * Math.sin((i * Math.PI) / 10)]);
    front.form(oval(1.02, 0.66), 0.14, sash);
    front.form(oval(0.95, 0.59), 0.16, blue);
    for (const y of [8.62, 8.86, 9.1]) panel(front, 36.7, y, 0.18, 1.15, 0.06, sash);
  }
  yard(f, p);
  const line = (a) => -24.1 + 0.186 * a;
  rails(f, p, [-5, line(-5)], [gate[0], line(gate[0])]);
  rails(f, p, [gate[1], line(gate[1])], [65.6, line(65.6)]);
  for (const run of lines) for (let i = 2; i < run.length; i += 2) pickets(f, p, run.slice(i - 2, i + 2).map((v) => v / 10));
  if (!far(f)) {
    const post = wall(f, p, [-7.5, -25.3], [-5, -25.3]), low = post.ground(0, 0);
    post.box(0, low - 0.4, 0, 0.36, 8.6, 0.36, dark);
    post.box(1.45, low + 7.2, 0, 2.7, 0.1, 0.1, dark);
    post.box(1.6, low + 4.4, 0, 2.1, 2.7, 0.14, dark);
    ["Cooper-", "Frost-", "Austin", "House"].forEach((t, i) => post.sign(1.6, low + 6.75 - i * 0.48, 0.09, t.length * 0.25, 0.42, t, null, 0xf0f0ec));
    post.sign(1.6, low + 4.75, 0.09, 0.7, 0.3, "1681", null, 0xf0f0ec);
  }
  return true;
}

function opening(f, pen, x) {
  panel(pen, x, 0.3, 0.08, 2.7, 6.6, 0xdfe1dd);
  for (const s of [-1, 1]) board(pen, x + s * 1.5, 0.2, 7.1, 0.34);
  pen.box(x, 6.9, 0.05, 3.3, 0.3, 0.22, sash);
}
