// Austin Hall, H. H. Richardson's law school building of 1884.
// The 2010 City mesh supplies the walls, stair turret, roofs and chimneys.
// Photographs guide the stonework, windows, porch and inscription.
import { offset, panel, stroke, arched, archTrim, roundHead, arc } from "./neighborhood-harvard-joinery.mjs";
import { arcade } from "./shopfronts/arcade.mjs";

const red = 0x7d5449, smooth = 0x85594d, deep = 0x5c3b34, tan = 0xb3a98c, pale = 0xc9c0a4, shade = 0x8f866c;
const glass = 0x46535b, trim = 0x9c4b41, slate = 0x6b6f76, copper = 0x7fae98, iron = 0x25292b, dark = 0x241c1b, paving = 0x93594c;

// Survey feet: a runs right along the front, n runs back from it.
const center = [-1828, -330], turn = (7.6 * Math.PI) / 180, A = Math.cos(turn), N = Math.sin(turn);
const left = -63.3, front = -44, eave = 47.7, porch = 4.3, spring = 13.4;
export const arches = [[-20.9, 3.6], [-3.8, 5.4], [12.7, 3.6]];

export const austin = {
  8658: {
    id: "266-15", name: "Austin Hall", tone: red, kind: "stone", use: "civic", floors: 3,
    bearing: 172.4, frontWidth: 82.8, upper: true, section: true, blank: true, screenFinish: true, minH: 3, minW: 1.5, roof: slate,
    sourceDate: "2010-04-14", sourcePeak: 70.272, sourceHeight: 62.3, replacesPilot: true,
  },
};

const far = (f) => f.dist > (f.mobile ? 190 : 330);

function spot(f, a, n) {
  const x = center[0] + a * A - n * N - f.X, y = center[1] + a * N + n * A - f.Y;
  return [x * f.u + y * f.v, x * f.v - y * f.u];
}
// A pen along a wall in plan, left to right from outside.
function wall(f, p, from, to) {
  const [x, z] = spot(f, ...from), [X, Z] = spot(f, ...to), angle = Math.atan2(z - Z, X - x);
  const pen = offset(p, x, 0, z, angle);
  pen.w = Math.hypot(X - x, Z - z);
  pen.words = (u, y, d, w, h, text) => p.sign(x + u * Math.cos(angle) + d * Math.sin(angle), y, z - u * Math.sin(angle) + d * Math.cos(angle), w, h, text, null, 0x4b4437, angle, 0, 0);
  return pen;
}

function pane(f, pen, x, y, w, h, cols = 3) {
  if (far(f)) return panel(pen, x, y, 0.14, w, h, glass);
  panel(pen, x, y - 0.14, 0.1, w + 0.28, h + 0.28, trim);
  if (!f.fine) return panel(pen, x, y, 0.15, w, h, glass);
  pen.glass(x, y, 0.15, w, h);
  panel(pen, x, y + h / 2 - 0.05, 0.19, w, 0.1, trim);
  for (let i = 1; i < cols; i++) panel(pen, x - w / 2 + (w * i) / cols, y, 0.18, 0.07, h, trim);
}

// Alternating light and dark squares, four or five to a band.
function checks(f, pen, from, to, y, h, rows = 4) {
  panel(pen, (from + to) / 2, y, 0.07, to - from, h, far(f) ? 0x957268 : tan);
  if (far(f)) return;
  const size = h / rows, n = Math.max(1, Math.round((to - from) / size)), w = (to - from) / n;
  for (let r = 0; r < rows; r++) for (let i = r % 2; i < n; i += 2) panel(pen, from + w * (i + 0.5), y + size * r, 0.1, w, size, red);
}

function zigzag(f, pen, from, to, y, h = 0.6) {
  if (!f.fine) return;
  panel(pen, (from + to) / 2, y, 0.08, to - from, h, tan);
  const n = Math.max(1, Math.round((to - from) / 0.95)), w = (to - from) / n;
  for (let i = 0; i < n; i++) pen.form([[from + w * i, y], [from + w * (i + 1), y], [from + w * (i + 0.5), y + h]], 0.11, deep);
}

// Sandstone base, and the wide frieze and dentils under the eaves.
function base(f, pen, from = 0, to = pen.w) {
  const x = (from + to) / 2, w = to - from;
  pen.box(x, -3.5, 0.3, w, 8, 0.75, tan);
  for (const [y, h, d] of [[4.5, 1.2, 0.55], [5.7, 1.1, 0.42], [6.8, 1.1, 0.3]]) pen.box(x, y, d / 2, w, h, d, y === 5.7 ? pale : tan);
  if (f.fine) for (const y of [1.4, 2.9]) panel(pen, x, y, 0.69, w, 0.1, shade);
}
function frieze(f, pen, y, top, from = 0, to = pen.w) {
  const x = (from + to) / 2, w = to - from;
  panel(pen, x, y, 0.12, w, top - y, tan);
  pen.box(x, top - 1.05, 0.35, w, 0.75, 0.7, pale);
  pen.box(x, top - 0.35, 0.6, w, 0.4, 1.3, iron);
  if (!f.fine) return;
  const n = Math.round(w / 1.05);
  for (let i = 0; i < n; i++) pen.box((from + (w * (i + 0.5)) / n), top - 1.5, 0.25, 0.42, 0.4, 0.3, tan);
}

// Slender red shaft with a carved sandstone capital.
function shaft(f, pen, x, y, top, d = 0.75) {
  if (far(f)) return;
  pen.column(x, y, 0.32, d, top - y - 0.8, smooth);
  pen.box(x, top - 0.85, 0.35, d + 0.45, 0.85, 0.85, pale);
}

// Round window with banded jambs, striped arch and red outer ring.
function eyelet(f, pen, x, sill, spring, w, wide) {
  const r = w / 2, R = wide / 2;
  panel(pen, x, sill - 0.2, 0.05, wide, spring + R - sill + 0.2, red);
  if (!far(f)) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) panel(pen, x + s * (r + R) / 2, sill + ((spring - sill) * (i + 0.5)) / 4 - 0.4, 0.09, R - r, 0.62, i % 2 ? pale : tan);
      pen.box(x + s * (r + R) / 2, spring - 0.3, 0.2, R - r + 0.15, 0.55, 0.45, pale);
    }
    roundHead(pen, x, spring, 0.12, r + 0.12, r + 0.12, R - r - 0.15, pale, smooth, f.fine ? 13 : 7);
  }
  arched(pen, x, spring, 0.13, r + 0.14, r + 0.14, sill - 0.14, trim);
  arched(pen, x, spring, 0.17, r, r, sill, glass);
  if (!f.fine) return;
  panel(pen, x, spring - 0.6, 0.21, w, 0.13, trim);
  for (const s of [-1, 1]) panel(pen, x + s * w / 6, sill, 0.2, 0.07, spring + r * 0.9 - sill, trim);
}

// Second-floor bay: small lights above, then an arch or two tall sashes.
function upper(f, pen, x, arch) {
  const w = 6.3, sill = 26.3, top = 42;
  panel(pen, x, sill, 0.06, w, top - sill, deep);
  for (const s of [-1, 1]) {
    const u = x + s * 1.72;
    pane(f, pen, u, 39.3, 2.15, 2.1);
    if (arch) pane(f, pen, u, 35.7, 2.15, 2.4);
    else { pane(f, pen, u, 33.2, 2.3, 4.8); pane(f, pen, u, 26.7, 2.3, 5.5); }
    shaft(f, pen, x + s * 3.35, sill, top);
  }
  if (!far(f)) {
    shaft(f, pen, x, arch ? 35 : sill, top, 0.6);
    for (const y of arch ? [38.4, 34.6] : [38.4, 32.3]) pen.box(x, y, 0.2, w, 0.75, 0.42, smooth);
  }
  if (arch) eyelet(f, pen, x, 26.6, 31.2, 2.65, 6.3);
}

function steps(f, pen, from, to) {
  const n = far(f) ? 2 : 5, run = 8.4 / n;
  pen.box((from + to) / 2, -1.5, 1.6, to - from, porch + 1.5, 3.2, paving);
  for (let i = 0; i < n; i++) {
    const y = porch - ((porch - 0.9) * (i + 1)) / (n + 0.4), grow = 1.6 * (i + 1);
    // The flight widens to the west and stops at the turret.
    pen.box((from - grow + to) / 2, -1.5, 3.2 + run * (i + 0.5), to - from + grow, y + 1.5, run, i % 2 ? 0x895246 : paving);
    pen.box(from - grow + 0.8, -1.5, 1.6, 1.6, y + 1.5, 3.4 + 2 * run * i, i % 2 ? 0x895246 : paving);
  }
  if (far(f)) return;
  for (const x of [arches[1][0] - 5.4 - left, arches[1][0] + 5.4 - left]) {
    for (const [z, y] of [[3, porch], [11.4, 1]]) pen.box(x, y, z, 0.12, 3, 0.12, iron);
    for (const d of [0, 0.06]) pen.form([[x + d, porch + 2.9, 3], [x + d, 3.9, 11.4], [x + d, 4.05, 11.4], [x + d, porch + 3.05, 3]], 0, iron, "side");
  }
}

function entrance(f, pen) {
  const at = (a) => a - left, from = -25.4, to = 17.2, top = 20, back = -11.5;
  f.recess = arcade(f, eave, [[-Infinity, at(from), 0], [at(from), at(to), null, top, porch], [at(to), Infinity, 0]]);
  const mid = at((from + to) / 2), w = to - from;
  // The covered porch behind the arches.
  pen.box(mid, porch - 0.4, back / 2, w, 0.4, -back, paving);
  pen.box(mid, top, back / 2, w, 0.3, -back, deep);
  pen.box(mid, porch, back - 0.15, w, top - porch, 0.3, smooth);
  for (const a of [from, to]) pen.box(at(a), porch, back / 2, 0.3, top - porch, -back, smooth);
  const inner = offset(pen, 0, 0, back);
  if (f.fine) for (let y = porch + 1.6; y < top; y += 1.6) panel(inner, mid, y, 0.02, w, 0.09, deep);
  const door = at(arches[1][0]) + 0.6;
  arched(inner, door, 12, 0.05, 3.1, 3.1, porch, deep);
  arched(inner, door, 12, 0.08, 2.75, 2.75, 12, 0x8e6a34);
  panel(inner, door, porch, 0.09, 5.5, 7.6, 0x2d3338);
  if (!far(f)) {
    for (const s of [-1, 1]) for (const y of [0.6, 4.2]) panel(inner, door + s * 1.35, porch + y, 0.12, 1.9, 3, 0x6d767b);
    for (let i = -2; i < 3; i++) panel(inner, door + i * 0.92, 12, 0.11, 0.1, Math.sqrt(7.5 - (i * 0.92) ** 2), iron);
    pen.box(at(-3.8), 16.6, -5.5, 1.5, 1.1, 1.5, 0xe3b65c);
  }
  for (const a of [arches[0][0] + 1.4, arches[2][0]]) {
    arched(inner, at(a), 12, 0.05, 2.1, 2.1, 7.4, deep);
    arched(inner, at(a), 12.2, 0.09, 1.75, 1.75, 12.2, glass);
    for (const s of [-1, 1]) panel(inner, at(a) + s * 0.95, 7.8, 0.09, 1.5, 3.9, glass);
    if (f.fine) { pen.box(at(a), porch + 1.3, back + 1.5, 5, 0.25, 1.5, 0x9a6237); pen.box(at(a), porch + 1.5, back + 0.7, 5, 1.7, 0.2, 0x9a6237); for (const s of [-1, 1]) pen.box(at(a) + s * 2.3, porch, back + 1.5, 0.25, 1.4, 1.4, 0x8a5631); }
  }
  // Wall over the openings, then three deep arches.
  const edges = [from, (arches[0][0] + 3.6 + arches[1][0] - 5.4) / 2, (arches[1][0] + 5.4 + arches[2][0] - 3.6) / 2, to];
  arches.forEach(([c, r], i) => {
    const l = at(edges[i]), e = at(edges[i + 1]), x = at(c), n = far(f) ? 6 : 14, head = arc(x, spring, r, r, n, Math.PI, 0);
    pen.form([[l, top], [l, spring], ...head, [e, spring], [e, top]], 0.02, red);
    for (let k = 1; k < head.length; k++) {
      const [a, y] = head[k - 1], [b, Y] = head[k];
      pen.form([[a, y, 0.5], [b, Y, 0.5], [b, Y, -2.6], [a, y, -2.6]], 0, k % 2 ? pale : tan, "plan");
    }
    const R = r + (i === 1 ? 3.4 : 3.2);
    archTrim(pen, x, spring, 0.5, r, r, 1.15, pale);
    archTrim(pen, x, spring, 0.44, r + 1.15, r + 1.15, 1.35, tan);
    archTrim(pen, x, spring, 0.62, R - 0.72, R - 0.72, 0.72, shade);
    if (!f.fine) return;
    for (let k = 1; k < 17; k++) {
      const t = (Math.PI * k) / 17, C = Math.cos(t), S = Math.sin(t);
      stroke(pen, x + (r + 0.1) * C, spring + (r + 0.1) * S, x + (r + 2.4) * C, spring + (r + 2.4) * S, 0.53, 0.07, shade);
    }
    const beads = i === 1 ? 44 : 34;
    for (let k = 0; k <= beads; k++) {
      const t = (Math.PI * k) / beads;
      pen.box(x + (R - 0.95) * Math.cos(t), spring + (R - 0.95) * Math.sin(t) - 0.12, 0.6, 0.24, 0.24, 0.24, shade);
      if (k % 2) pen.box(x + (R - 0.36) * Math.cos(t), spring + (R - 0.36) * Math.sin(t) - 0.2, 0.68, 0.42, 0.42, 0.24, tan);
    }
  });
  // Clusters of sandstone columns carry the arches.
  const groups = [[-28, -25.6], [-16.2, -14, -11.9, -10.1], [2.5, 4.4, 6.3, 8.2], [17.2, 19]];
  for (const g of groups) {
    const l = at(g[0]) - 1, e = at(g.at(-1)) + 1, x = (l + e) / 2, w = e - l;
    pen.box(x, porch, -0.7, w, 1, 3.4, pale);
    pen.box(x, spring - 0.55, -0.7, w + 0.3, 0.6, 3.5, tan);
    for (const a of g) {
      for (const z of far(f) ? [0.05] : [0.05, -1.7]) {
        pen.column(at(a), porch + 1, z, 1.35, 5.8, pale);
        pen.box(at(a), porch + 6.7, z, 1.85, 1.9, 1.75, tan);
        if (f.fine) pen.box(at(a), porch + 1, z, 1.7, 0.4, 1.7, shade);
      }
    }
  }
  // Eight-petal flowers between the arches.
  if (!far(f)) for (const a of [-12.95, 5.2]) {
    const x = at(a), y = 20.2;
    pen.form(arc(x, y, 1.35, 1.35, 14, 0, 2 * Math.PI), 0.12, tan);
    for (let k = 0; k < 8; k++) {
      const t = (Math.PI * k) / 4, q = (d, s) => [x + d * Math.cos(t + s), y + d * Math.sin(t + s)];
      pen.form([q(0.12, 0), q(0.75, -0.3), q(1.25, 0), q(0.75, 0.3)], 0.16, deep);
    }
  }
  steps(f, pen, at(-29.2), at(19.6));
}

function street(f, p) {
  const pen = wall(f, p, [left, front], [19.5, front]), at = (a) => a - left;
  base(f, pen, 0, at(-29.2));
  if (!far(f)) for (const a of [-54, -44.2]) pen.box(at(a), 1.6, 0.68, 2.2, 1.7, 0.1, dark);
  // Small office windows with sandstone heads.
  for (const a of [-53.8, -44.2, -34.7]) for (const y of [8.9, 17.2]) {
    if (y > 9) panel(pen, at(a), 21.6, 0.16, 4.8, 1.25, tan);
    pane(f, pen, at(a), y, 2.4, 4.2);
    for (const s of [-1, 1]) shaft(f, pen, at(a) + s * 1.65, y - 0.2, y + 4.5, 0.4);
  }
  panel(pen, at(-46.2), 15.5, 0.12, 34.2, 0.8, tan);
  checks(f, pen, 0, pen.w, 21.8, 3.1);
  // Repaint the ground of the arches over the checks.
  zigzag(f, pen, 0, pen.w, 24.95);
  pen.box(pen.w / 2, 25.55, 0.2, pen.w, 0.85, 0.5, tan);
  for (const a of [-54, -44, -34.1]) upper(f, pen, at(a), true);
  for (const a of [-23, -13.55, -4.1, 5.35, 14.6]) upper(f, pen, at(a), false);
  frieze(f, pen, 42, eave);
  entrance(f, pen);
  // Exodus 18:20 runs along the front, around the turret and past it.
  if (!far(f)) for (const [a, b, text] of [[-59, -47, "AND·THOU·SHALT·"], [-46.8, -37, "TEACH·THEM·"], [-36.6, -26.6, "ORDINANCES·"], [-26.2, -17.8, "AND·LAWS·"], [-17.2, -8.2, "AND·SHALT·"], [-7.8, 1.2, "SHEW·THEM·"], [1.7, 8.6, "THE·WAY·"], [9, 17.6, "WHEREIN·"]])
    pen.words(at((a + b) / 2), 43, 0.18, b - a, 1.75, text);

  const east = wall(f, p, [34.5, front], [55.4, front]), e = (a) => a - 34.5;
  base(f, east);
  checks(f, east, 0, east.w, 21.8, 3.1);
  zigzag(f, east, 0, east.w, 24.95);
  east.box(east.w / 2, 25.55, 0.2, east.w, 0.85, 0.5, tan);
  for (const a of [38, 48.1]) upper(f, east, e(a), true);
  frieze(f, east, 42, eave);
  if (!far(f)) east.words(e(43.4), 43, 0.18, 15.8, 1.75, "THAT·THEY·MUST·DO·");
  // Five wide lights under a flat relieving arch.
  east.box(e(43.4), 19.9, 0.2, 16.4, 2, 0.5, smooth);
  panel(east, e(43.4), 9.2, 0.07, 16.2, 10.7, deep);
  for (let i = 0; i < 5; i++) {
    const x = e(36.9 + i * 3.25);
    pane(f, east, x, 16.8, 1.95, 2.4);
    pane(f, east, x, 9.6, 1.95, 6.1);
    if (!far(f) && i) east.box(x - 1.62, 9.2, 0.25, 0.75, 10.7, 0.5, smooth);
  }
  east.box(e(43.4), 15.8, 0.25, 16.2, 0.75, 0.5, smooth);
  if (!far(f)) for (const a of [39, 42.2, 45.4]) east.box(e(a), 1.4, 0.68, 1.9, 1.7, 0.1, dark);
}

export const tower = [[19.5, -43.9], [20.3, -46.7], [23, -49.9], [27.4, -51], [31.1, -50], [33.9, -46.8], [34.5, -43.9]];
function turret(f, p) {
  const words = [null, "THEY·", "MUST·", "WALK·", "AND·THE·", "WORK·"];
  for (let i = 1; i < tower.length; i++) {
    const pen = wall(f, p, tower[i - 1], tower[i]), { w } = pen, x = w / 2;
    checks(f, pen, 0, w, 21.6, 3.4);
    zigzag(f, pen, 0, w, 24.95);
    pen.box(x, 25.6, 0.2, w, 0.8, 0.5, tan);
    panel(pen, x, 26.4, 0.05, w, 15.6, deep);
    pen.box(x, 33.8, 0.2, w + 0.1, 1.3, 0.5, smooth);
    const r = Math.min(1.05, w / 2 - 0.75);
    eyelet(f, pen, x, 26.8, 31, 2 * r, Math.min(w - 0.15, 2 * r + 1.6));
    for (const [y, h] of [[35.5, 2.8], [39.1, 2.4]]) pane(f, pen, x, y, Math.min(2.5, w - 1.1), h);
    pen.box(x, 38.35, 0.2, w, 0.7, 0.4, smooth);
    for (const u of [0, w]) { shaft(f, pen, u, 35.1, 42, 0.7); shaft(f, pen, u, 26.4, 31, 0.6); }
    frieze(f, pen, 42, eave + 0.6);
    if (i === 3 || i === 5 || i === 2) panel(pen, x, i === 2 ? 9.6 : 11.2, 0.1, 0.75, 7.4, dark);
    if (!far(f) && words[i - 1]) pen.words(x, 43.1, 0.18, w - 0.4, 1.6, words[i - 1]);
    if (i === 5 && !far(f)) panel(pen, x, 1.8, 0.1, 1.6, 5, dark);
  }
  // Slate cone just outside the City's own, with eaves and a copper finial.
  const hub = [27, -43.7], q = (a, n, h) => { const [x, z] = spot(f, a, n); return [x, h, z]; };
  const rim = tower.map(([a, n]) => [hub[0] + (a - hub[0]) * 1.14, hub[1] + (n - hub[1]) * 1.14]);
  for (let i = 1; i < rim.length; i++) p.form([q(...rim[i - 1], eave + 0.5), q(...rim[i], eave + 0.5), q(...hub, 60.6)], 0, i % 2 ? slate : 0x646870, "plan");
  const [x, , z] = q(...hub, 0);
  p.column(x, 60, z, 0.9, 1.3, copper);
  p.column(x, 61.3, z, 0.4, 2.2, copper);
}

// Long reading-room wings: blank stone below a band of windows.
function wing(f, p, from, to, top, { windows = 6, crest = false } = {}) {
  const pen = wall(f, p, from, to), { w } = pen;
  base(f, pen);
  panel(pen, w / 2, 16, 0.14, w, 0.8, tan);
  if (windows) {
    const pitch = 7.55, x0 = (w - pitch * (windows - 1)) / 2;
    panel(pen, w / 2, 16.8, 0.05, w, 6.3, deep);
    for (let i = 0; i < windows; i++) {
      const x = x0 + pitch * i;
      pane(f, pen, x, 17.2, 4.7, 5.4, 4);
      if (!far(f) && i % 2 === 0) for (const s of [-0.7, 0.7]) pen.box(x + s, 1.5, 0.68, 1, 1.5, 0.1, dark);
    }
    for (let i = 0; i <= windows; i++) for (const s of [-0.55, 0.55]) shaft(f, pen, x0 + pitch * (i - 0.5) + s, 16.8, 23.1, 0.85);
    for (const [l, r] of [[0, x0 - pitch / 2 - 1], [x0 + pitch * (windows - 0.5) + 1, w]]) if (r > l) panel(pen, (l + r) / 2, 16.8, 0.08, r - l, 6.3, red);
  } else checks(f, pen, 0, w, 16.8, 6.3, 7);
  frieze(f, pen, 23.1, top);
  if (crest) {
    // Carved panel seen on the end wall.
    pen.box(w / 2, 16.6, 0.2, 18, 6.8, 0.5, tan);
    panel(pen, w / 2, 17.1, 0.48, 17, 5.8, shade);
    if (!far(f)) {
      for (const [u, y] of [[-6.5, 18.4], [-3.6, 21.2], [-3.6, 18.4], [-6.5, 21.2], [6.5, 18.4], [3.6, 21.2], [3.6, 18.4], [6.5, 21.2]]) archTrim(pen, w / 2 + u, y, 0.52, 0.75, 0.75, 0.3, pale);
      pen.form([[w / 2 - 1.5, 19.6], [w / 2, 17.4], [w / 2 + 1.5, 19.6], [w / 2 + 1.5, 22.4], [w / 2 - 1.5, 22.4]], 0.55, pale);
    }
  }
  if (!far(f)) for (const x of [0.5, w - 0.5]) { pen.box(x, 0, 0.8, 0.5, top - 3, 0.5, iron); pen.box(x, top - 3.2, 0.8, 1.5, 1.8, 1.3, copper); }
}

// Side and rear walls repeat grouped windows seen from the northeast.
function rear(f, p, from, to, groups, top = eave, low = true) {
  const pen = wall(f, p, from, to), { w } = pen;
  if (low) base(f, pen);
  panel(pen, w / 2, 23.2, 0.12, w, 1.4, tan);
  frieze(f, pen, top - 4.4, top);
  for (const x of groups) for (const u of [-1, 0, 1]) {
    if (low) { pane(f, pen, x + u * 3.3, 9.6, 2.4, 5.6); pane(f, pen, x + u * 3.3, 16.2, 2.4, 3.4); }
    pane(f, pen, x + u * 3.3, 27.6, 2.4, 6); pane(f, pen, x + u * 3.3, 34.6, 2.4, 4.4);
  }
}

function round(f, p, points, top, sills) {
  for (let i = 1; i < points.length; i++) {
    const pen = wall(f, p, points[i - 1], points[i]), { w } = pen;
    base(f, pen);
    frieze(f, pen, top - 3, top);
    if (w > 3) for (const [y, h] of sills) pane(f, pen, w / 2, y, Math.min(2.4, w - 1.4), h);
  }
}

function roofs(f, p) {
  const q = (a, n, h) => { const [x, z] = spot(f, a, n); return [x, h, z]; };
  const cap = (a, n, h, b, m, k, w = 0.55) => {
    const l = Math.hypot(b - a, m - n), da = (-(m - n) / l) * w, dn = ((b - a) / l) * w;
    p.form([q(a - da, n - dn, h + 0.2), q(b - da, m - dn, k + 0.2), q(b + da, m + dn, k + 0.2), q(a + da, n + dn, h + 0.2)], 0, copper, "plan");
  };
  for (const [[a, n, h], [b, m, k]] of [
    [[-40, -19.6, 70.2], [32.1, -19.6, 70.2]], [[-4, -19.6, 70.2], [-4, 16.4, 70.2]],
    [[-63.3, -44, eave], [-40, -19.6, 70.2]], [[-63.3, 3.3, eave], [-40, -19.6, 70.2]], [[55.4, -43.9, eave], [32.1, -19.6, 70.2]], [[55.3, 4.1, eave], [32.1, -19.6, 70.2]],
    [[34.5, 55.1, eave], [-4, 16.4, 70.2]], [[-43.5, 55.1, eave], [-4, 16.4, 70.2]],
    [[-63.3, -20.5, 44.2], [-89.9, -20.5, 44.2]], [[-113.2, -43.6, 28.6], [-89.9, -20.5, 44.2]], [[-113.2, 3.3, 28.6], [-89.9, -20.5, 44.2]],
    [[55.4, -19.7, 45], [81.2, -19.7, 45]], [[104.6, -42.7, 27.2], [81.2, -19.7, 45]], [[104.7, 4.1, 27.2], [81.2, -19.7, 45]],
  ]) cap(a, n, h, b, m, k);
  for (const [a, n, h] of [[-40, -19.6, 70.2], [32.1, -19.6, 70.2], [-4, 16.4, 70.2], [-89.9, -20.5, 44.2], [81.2, -19.7, 45]]) {
    const [x, y, z] = q(a, n, h);
    p.column(x, y, z, 0.8, 1.8, copper);
  }
  // Corbelled caps on the three City chimneys.
  for (const [from, to, top, d] of [[[-62.6, -15.5], [-62.6, -25.4], 65.2, 3.8], [[54.9, -24.4], [54.8, -15], 65.2, 3.7], [[2.1, 55.1], [-11.4, 55.1], 64.5, 3.3]]) {
    const pen = wall(f, p, from, to), { w } = pen;
    pen.box(w / 2, top - 2.6, -d / 2, w + 0.7, 0.9, d + 0.7, tan);
    pen.box(w / 2, top - 1.7, -d / 2, w + 1.1, 1.9, d + 1.1, smooth);
    if (!far(f)) for (const y of [top - 8, top - 6.6]) pen.box(w / 2, y, -d / 2, w + 0.35, 0.8, d + 0.35, tan);
  }
}

export function drawAustin(f, p) {
  if (f.row !== 8658) return false;
  if (!f.front) return true;
  street(f, p);
  turret(f, p);
  wing(f, p, [-113.2, -43.6], [-63.3, -43.6], 28.6);
  wing(f, p, [55.4, -42.7], [104.6, -42.7], 27.2);
  wing(f, p, [-113.2, 3.3], [-113.2, -43.6], 28.6, { windows: 0, crest: true });
  wing(f, p, [104.6, -42.7], [104.7, 4.1], 27.2, { windows: 0, crest: true });
  wing(f, p, [-63.3, 3.3], [-113.2, 3.3], 28.6);
  wing(f, p, [104.7, 4.1], [55.3, 4.1], 27.2, { windows: 5 });
  // Main block above the two wings.
  for (const [from, to] of [[[-63.3, 3.3], [-63.3, -44]], [[55.4, -43.9], [55.3, 4.1]]]) {
    const pen = wall(f, p, from, to);
    frieze(f, pen, 42, eave);
    checks(f, pen, 0, pen.w, 38.4, 3.4);
  }
  rear(f, p, [-43.5, 55.1], [-43.5, 19.5], [9, 24]);
  rear(f, p, [34.5, 19.1], [34.5, 55.1], [9, 25]);
  rear(f, p, [34.5, 55.1], [-43.5, 55.1], [11, 25, 53, 67]);
  round(f, p, [[-43.5, 19.5], [-48.8, 18.4], [-52.9, 15.9], [-56.1, 11.9], [-57.5, 7.8], [-58, 4.3]], 28.6, [[10, 7]]);
  round(f, p, [[48.9, 10.5], [45.5, 15.4], [41, 18.1], [36.4, 19.4]], 28.1, [[10, 7]]);
  roofs(f, p);
  return true;
}
