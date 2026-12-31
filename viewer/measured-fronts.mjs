// Storefronts drawn from measurements. Each record in measured-fronts.json describes one real wall:
// where its doors, glass, trim, awnings and signs are, in feet, read from Cyvl's October 2026 street
// photos after the laser scan put them square to the wall. No photo is drawn or shipped.
//
// x runs right from the wall's left end as seen from the street, y up from the sidewalk, z out of the
// wall. A record goes on top of whatever shape the building already has. Its `base` is the height of the
// street storey. Without `upper`, the floors above keep the drawing they had. With `add`, the whole wall
// keeps its drawing or model and the record only puts lettering and small pieces on it.
import { clipRect } from "./shopfronts/clip.mjs";
import data from "./measured-fronts.json" with { type: "json" };

const byRow = new Map();
for (const front of data.fronts) {
  if (!byRow.has(front.row)) byRow.set(front.row, []);
  byRow.get(front.row).push(front);
}
export const fronts = data.fronts;

export const BRICK = 1 << 24, STONE = 1 << 25;
const shades = new Map();
export function paint(c) {
  if (typeof c === "number") return c;
  if (!shades.has(c)) shades.set(c, parseInt(c.slice(1), 16));
  return shades.get(c);
}
function shade(c, k) {
  const n = paint(c), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255);
}

// The City's wall and the measured wall are separate surveys of one line. Accept a wall that faces the
// same way within 8 degrees and lies within 5 feet, and shares at least half its length.
export function measuredFronts(f) {
  const found = [];
  for (const front of byRow.get(f.row) ?? []) {
    const [ax, ay] = front.left, [bx, by] = front.right, w = Math.hypot(bx - ax, by - ay);
    const u = (bx - ax) / w, v = (by - ay) / w;
    if (!(u * f.u + v * f.v >= 0.99)) continue;
    const dx = ax - f.X, dy = ay - f.Y, x = dx * f.u + dy * f.v;
    if (Math.abs(dx * f.v - dy * f.u) > 5) continue;
    const shared = Math.min(f.w, x + w) - Math.max(0, x);
    if (shared < Math.min(f.w, w) * 0.5) continue;
    found.push({ front, x });
  }
  return found.sort((a, b) => a.x - b.x);
}

// Fronts that only add lettering to a building with its own detailed model.
export function addedFronts(row) {
  return (byRow.get(row) ?? []).filter((front) => front.add);
}

const crosses = (a, b) => a[0] < b[1] - 0.01 && a[1] > b[0] + 0.01 && a[2] < b[3] - 0.01 && a[3] > b[2] + 0.01;
// What is left of one rectangle once the recesses are taken out of it.
export function around(at, holes) {
  let rest = [at];
  for (const h of holes) rest = rest.flatMap((q) => {
    if (!crosses(q, h)) return [q];
    const [a, b, c, d] = q, lo = Math.max(c, h[2]), hi = Math.min(d, h[3]);
    return [[a, b, c, lo], [a, b, hi, d], [a, h[0], lo, hi], [h[1], b, lo, hi]].filter(([x0, x1, y0, y1]) => x1 - x0 > 0.01 && y1 - y0 > 0.01);
  });
  return rest;
}

export function recesses(f) {
  return measuredFronts(f).flatMap(({ front, x }) => [...front.parts, ...(front.upper ?? [])]
    .filter((p) => p.type === "recess").flatMap((p) => (p.repeat ?? [0]).map((d) => [p.at[0] + x + d, p.at[1] + x + d, p.at[2], p.at[3]])));
}

// Take the recesses out of the building's own wall, so a doorway really goes in. Only this drawing
// changes. The surveyed shape stays as it is for walking, picking and measuring.
export function cutWall(faces, wall, f) {
  const holes = recesses(f);
  if (!holes.length) return;
  const far = 1e4, kept = [];
  for (const face of faces) {
    if (!wall.has(face)) { kept.push(face); continue; }
    const [pts, , reg] = face, flat = pts.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z]);
    const near = holes.filter((h) => crosses([Math.min(...flat.map((p) => p[0])), Math.max(...flat.map((p) => p[0])), Math.min(...flat.map((p) => p[1])), Math.max(...flat.map((p) => p[1]))], h));
    if (!near.length) { kept.push(face); continue; }
    const depth = pts.map(([x, y]) => (x - f.X) * f.v - (y - f.Y) * f.u)[0];
    for (const [x0, x1, y0, y1] of around([-far, far, -far, far], near)) {
      const piece = clipRect(flat, x0, x1, y0, y1);
      for (let i = 1; i < piece.length - 1; i++) {
        const tri = [piece[0], piece[i], piece[i + 1]].map(([a, z]) => [f.X + a * f.u + depth * f.v, f.Y + a * f.v - depth * f.u, z]);
        kept.push([tri, tri.map(([x, y]) => x * reg.ny - y * reg.nx), reg]);
      }
    }
  }
  faces.splice(0, faces.length, ...kept);
}

const darker = (steps, k) => steps.map((s) => s.map((v) => typeof v === "string" && /^#[0-9a-f]{6}$/.test(v) ? "#" + shade(v, k).toString(16).padStart(6, "0") : v));

export function drawFront(f, pen, { front, x: ox }, parts = front.parts) {
  const { fine } = f, { glass, column } = pen;
  // The front lists which of its colors are brick or stone. Two bits over the color carry that to the
  // wall shader in avenue-light.mjs, which draws the bricks or the rough stone.
  const kinds = new Map([...(front.brick ?? []).map((c) => [c, BRICK]), ...(front.stone ?? []).map((c) => [c, STONE])]);
  const hue = (c) => paint(c) | (kinds.get(c) ?? 0), dim = (c, k) => shade(c, k) | (kinds.get(c) ?? 0);
  const slab = (x0, x1, y0, y1, z0, z1, c, detail = false) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    (detail && pen.detailBox || pen.box)(ox + (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, hue(c));
  };
  const holes = [...front.parts, ...(front.upper ?? [])].filter((p) => p.type === "recess")
    .flatMap((p) => (p.repeat ?? [0]).map((d) => [p.at[0] + d, p.at[1] + d, p.at[2], p.at[3]]));
  // A finish stops at a recess unless it is behind the wall or marked `over`.
  const cover = (x0, x1, y0, y1, z, c, detail, over) => {
    const back = z < 0 ? z - 0.2 : 0;
    for (const [a, b, d, e] of z < 0 || over ? [[x0, x1, y0, y1]] : around([x0, x1, y0, y1], holes)) slab(a, b, d, e, back, z, c, detail);
  };
  const draw = {
    // A doorway or a whole bay that goes into the building: back, sides, ceiling and floor.
    recess({ at: [x0, x1, y0, y1], deep = 3, c = "#5b5c5a", side = c, floor = "#8b8a86", ceiling = dim(side, 0.8) }) {
      slab(x0, x1, y0, y1, -deep - 0.15, -deep, c);
      slab(x0 - 0.12, x0, y0, y1, -deep, 0.02, side); slab(x1, x1 + 0.12, y0, y1, -deep, 0.02, side);
      slab(x0, x1, y1, y1 + 0.12, -deep, 0.02, ceiling); slab(x0, x1, y0 - 0.4, y0 + 0.04, -deep, 0.06, floor);
    },
    // A flat area of one finish, with the joints between its panels or blocks.
    wall({ at: [x0, x1, y0, y1], c, z = 0.3, v = [], h = [], joint = 0.05, line, over }) {
      cover(x0, x1, y0, y1, z, c, false, over);
      const dark = line ?? dim(c, 0.66);
      for (const x of v) cover(x - joint / 2, x + joint / 2, y0, y1, z + 0.012, dark, true, over);
      for (const y of h) cover(x0, x1, y - joint / 2, y + joint / 2, z + 0.012, dark, true, over);
    },
    // Blocks in courses, with staggered joints.
    blocks({ at: [x0, x1, y0, y1], c, z = 0.5, course = 1.7, length = 2.6 }) {
      cover(x0, x1, y0, y1, z, c);
      if (!fine) return;
      const dark = dim(c, 0.7);
      for (let y = y0 + course, k = 0; y < y1 - 0.2; y += course, k++) {
        cover(x0, x1, y - 0.03, y + 0.03, z + 0.012, dark, true);
        for (let x = x0 + length * (k % 2 ? 0.5 : 1); x < x1 - 0.2; x += length)
          cover(x - 0.03, x + 0.03, y - course, y, z + 0.012, dark, true);
      }
    },
    // A sunk or raised panel: four strips of moulding around a field.
    panel({ at: [x0, x1, y0, y1], c, z = 0.4, b = 0.14, out = 0.07 }) {
      const edge = dim(c, paint(c) > 0x808080 ? 0.88 : 1.22);
      for (const [a, d, e, g] of [[x0, x1, y0, y0 + b], [x0, x1, y1 - b, y1], [x0, x0 + b, y0, y1], [x1 - b, x1, y0, y1]])
        slab(a, d, e, g, z, z + out, edge, true);
    },
    // Glass in a frame. v and h are the bars, grid is [low, high, across, up] for small panes.
    window({ at: [x0, x1, y0, y1], c = "#23282a", b = 0.22, z = 0.34, v = [], h = [], bar = 0.16, grid, room = 2, seed = null, sill }) {
      glass(ox + (x0 + x1) / 2, y0 + b / 2, z, x1 - x0 - b, y1 - y0 - b, room, seed);
      const front = z + 0.16;
      slab(x0, x1, y0, y0 + b, z - 0.14, front, c); slab(x0, x1, y1 - b, y1, z - 0.14, front, c);
      slab(x0, x0 + b, y0, y1, z - 0.14, front, c); slab(x1 - b, x1, y0, y1, z - 0.14, front, c);
      for (const x of v) slab(x - bar / 2, x + bar / 2, y0, y1, z - 0.05, front - 0.02, c);
      for (const y of h) slab(x0, x1, y - bar / 2, y + bar / 2, z - 0.05, front - 0.03, c);
      if (sill) slab(x0 - 0.2, x1 + 0.2, y0 - 0.34, y0, 0, z + 0.5, sill);
      if (!grid) return;
      const [lo, hi, nx, ny] = grid;
      for (let i = 1; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx; slab(x - 0.035, x + 0.035, lo, hi, z, z + 0.07, c, true); }
      for (let i = 1; i < ny; i++) { const y = lo + (hi - lo) * i / ny; slab(x0, x1, y - 0.035, y + 0.035, z, z + 0.07, c, true); }
    },
    // One or more leaves with stiles, a middle rail, a kick rail and pulls.
    door({ at: [x0, x1, y0, y1], c = "#23282a", leaves = 1, b = 0.36, kick = 0.7, rail, z = 0.36, room = 3, seed = null, pull = "#c9c4b6" }) {
      const w = (x1 - x0) / leaves;
      for (let i = 0; i < leaves; i++) {
        const a = x0 + i * w, d = a + w, right = leaves > 1 ? i % 2 === 0 : true;
        glass(ox + (a + d) / 2, y0 + kick * 0.8, z, w - b, y1 - y0 - kick * 0.8 - b / 2, room, seed);
        slab(a + 0.03, a + b, y0, y1, z - 0.1, z + 0.13, c); slab(d - b, d - 0.03, y0, y1, z - 0.1, z + 0.13, c);
        slab(a, d, y0, y0 + kick, z - 0.1, z + 0.12, c); slab(a, d, y1 - b, y1, z - 0.1, z + 0.12, c);
        if (rail) slab(a, d, rail - 0.12, rail + 0.12, z - 0.1, z + 0.11, c);
        const p = right ? d - b * 0.55 : a + b * 0.55;
        slab(p - 0.045, p + 0.045, y0 + 2.7, y0 + 4.1, z + 0.13, z + 0.26, pull, true);
      }
    },
    // Fill between a curved opening and a straight line above it, then the moulding on the curve.
    arch({ at: [x0, x1, y0, y1], rise, c, z = 0.5, trim, b = 0.45, out = 0.2 }) {
      const n = fine ? 28 : 14, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
      const top = (x) => y0 + rise * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2));
      for (let i = 0; i < n; i++) {
        const a = mid - half * Math.cos((i * Math.PI) / n), d = mid - half * Math.cos(((i + 1) * Math.PI) / n);
        if (c) slab(a, d, Math.min(top(a), top(d)), y1, 0, z, c);
        if (!trim) continue;
        const p = top(a), q = top(d);
        pen.box(ox + (a + d) / 2, (p + q) / 2 - b / 2, z + out / 2 - 0.05, Math.hypot(d - a, q - p) + 0.06, b, out + 0.1,
          hue(trim), Math.atan2(q - p, d - a));
      }
    },
    // A sloping canopy with a hanging edge.
    awning({ at: [x0, x1, y0, y1], out = 3, c, hem = 0.6, edge, z = 0.3 }) {
      const drop = y1 - y0 - hem, len = Math.hypot(out, drop), turn = Math.atan2(drop, out);
      if (pen.slope) pen.slope(ox + (x0 + x1) / 2, y0 + hem + drop / 2, z + out / 2, x1 - x0, 0.09, len, hue(c), turn);
      else for (let i = 0; i < 6; i++) slab(x0, x1, y0 + hem + drop * (1 - (i + 1) / 6), y0 + hem + drop * (1 - i / 6), z, z + out * (i + 1) / 6, c);
      slab(x0, x1, y0, y0 + hem, z + out - 0.07, z + out, edge ?? dim(c, 0.93));
      for (const x of [x0 + 0.06, x1 - 0.06]) slab(x - 0.04, x + 0.04, y0 + hem - 0.05, y0 + hem + 0.05, z, z + out, "#2a2d2e", true);
    },
    // A projecting course. `teeth` puts dentils or brackets under it.
    cornice({ at: [x0, x1, y0, y1], c, out = 0.9, teeth, tooth = 0.45 }) {
      const h = y1 - y0;
      slab(x0, x1, y0, y0 + h * 0.4, 0, out * 0.55, c); slab(x0 - 0.1, x1 + 0.1, y0 + h * 0.4, y1, 0, out, dim(c, 1.05));
      if (teeth && fine) for (let x = x0 + teeth / 2; x < x1; x += teeth) slab(x - tooth / 2, x + tooth / 2, y0 - tooth * 1.3, y0, 0, out * 0.7, c, true);
    },
    // A garland between two points, in short leaning pieces.
    swag({ at: [x0, x1, y0, y1], c, z = 0.5 }) {
      if (!fine) return;
      for (let i = 0; i < 8; i++) {
        const g = (t) => [x0 + (x1 - x0) * t, y1 - (y1 - y0) * (1 - (2 * t - 1) ** 2)], [a, p] = g(i / 8), [d, q] = g((i + 1) / 8);
        const fat = 0.2 + 0.24 * (1 - Math.abs((2 * i + 1) / 8 - 1));
        (pen.detailBox || pen.box)(ox + (a + d) / 2, (p + q) / 2 - fat / 2, z + 0.1, Math.hypot(d - a, q - p) + 0.05, fat, 0.22, hue(c), Math.atan2(q - p, d - a));
      }
    },
    // Gooseneck lights over a sign.
    lamps({ xs, y, out = 1.5, c = "#24282a" }) {
      if (!fine) return;
      for (const x of xs) {
        slab(x - 0.05, x + 0.05, y, y + 0.1, 0, out, c, true); slab(x - 0.05, x + 0.05, y - 0.45, y, out - 0.1, out, c, true);
        slab(x - 0.3, x + 0.3, y - 0.72, y - 0.45, out - 0.35, out + 0.25, c, true);
        slab(x - 0.22, x + 0.22, y - 0.76, y - 0.72, out - 0.27, out + 0.17, "#ffe9bd", true);
      }
    },
    post({ x, y0 = 0, y1, d = 0.8, z = 0.8, c }) { column(ox + x, y0, z, d, y1 - y0, hue(c)); },
    // Lettering and marks, drawn as shapes in feet from the sign's lower left. `box` gives it a cabinet.
    sign({ at: [x0, x1, y0, y1], art, z = 0.5, box, deep = 0.3, raise = 0 }) {
      if (box) slab(x0, x1, y0, y1, z - deep, z, box);
      // Raised letters are the same shapes stacked outward, with darker edges and a clean face.
      const layers = fine ? Math.min(7, Math.ceil(raise / 0.06)) : 0, edge = layers && darker(art, 0.62);
      for (let i = 0; i < layers; i++) pen.art?.(ox + (x0 + x1) / 2, y0, z + 0.03 + (raise * i) / layers, x1 - x0, y1 - y0, edge);
      pen.art?.(ox + (x0 + x1) / 2, y0, z + 0.03 + raise, x1 - x0, y1 - y0, art);
    },
    // A sign that sticks out from the wall and reads from both sides.
    blade({ x, y: [y0, y1], out: [z0, z1], art, c = "#2a2d2e", bar = 0.12 }) {
      slab(x - 0.08, x + 0.08, y0, y1, z0, z1, c);
      slab(x - 0.05, x + 0.05, y1 + 0.05, y1 + 0.05 + bar, 0, z1, c, true);
      for (const s of [-1, 1]) pen.art?.(ox + x + s * 0.1, y0, (z0 + z1) / 2, z1 - z0, y1 - y0, art, (-s * Math.PI) / 2);
    },
  };
  for (const part of parts) for (const shift of part.repeat ?? [0]) {
    const p = shift && part.at ? { ...part, at: [part.at[0] + shift, part.at[1] + shift, part.at[2], part.at[3]],
      v: part.v?.map((x) => x + shift) } : part;
    const mid = p.at ? (p.at[0] + p.at[1]) / 2 : p.x ?? p.xs?.[0] ?? 0;
    if (ox + mid < -1.5 || ox + mid > f.w + 1.5) continue;   // This piece belongs to the wall beside it.
    draw[p.type](p);
  }
}

// Lettering in feet. Each step is an array: ["text", words, x, y, height, color, font, width],
// ["rect", x, y, w, h, color, corner], ["line", x, y, w, h, color, thickness, corner],
// ["disc", x, y, radius, color] or ["path", outline, x, y, scale, color].
const families = {
  sans: "700 100px Helvetica Neue,Arial,sans-serif", heavy: "900 100px Helvetica Neue,Arial Black,Arial,sans-serif",
  light: "400 100px Helvetica Neue,Arial,sans-serif", serif: "700 100px Georgia,Times New Roman,serif",
  book: "400 100px Georgia,Times New Roman,serif", slab: "700 100px Rockwell,Roboto Slab,Georgia,serif",
  round: "700 100px Arial Rounded MT Bold,Nunito,Helvetica Neue,Arial,sans-serif",
  script: "italic 700 100px Snell Roundhand,Brush Script MT,Georgia,cursive", narrow: "700 100px Arial Narrow,Helvetica Neue Condensed,Arial,sans-serif",
  italic: "italic 700 100px Helvetica Neue,Arial,sans-serif",
};
export function paintArt(ctx, art, w, h) {
  // The caller has set one unit to one foot, with y up.
  for (const [kind, ...a] of art) {
    ctx.save();
    if (kind === "rect" || kind === "line") {
      const [x, y, rw, rh, c, p = 0, q = 0] = a, r = kind === "rect" ? p : q;
      ctx.beginPath();
      if (r && ctx.roundRect) ctx.roundRect(x, y, rw, rh, r); else ctx.rect(x, y, rw, rh);
      if (kind === "rect") { ctx.fillStyle = c; ctx.fill(); } else { ctx.strokeStyle = c; ctx.lineWidth = p; ctx.stroke(); }
    } else if (kind === "disc") {
      const [x, y, r, c, ring] = a;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
      if (ring) { ctx.strokeStyle = c; ctx.lineWidth = ring; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); }
    } else if (kind === "path") {
      const [d, x, y, s, c, stroke] = a;
      ctx.translate(x, y); ctx.scale(s, s);
      const shape = new Path2D(d);
      if (stroke) { ctx.strokeStyle = c; ctx.lineWidth = stroke / s; ctx.lineCap = ctx.lineJoin = "round"; ctx.stroke(shape); } else { ctx.fillStyle = c; ctx.fill(shape); }
    } else if (kind === "text") {
      // y is the middle of the capitals and height is their height, as measured on the wall.
      const [words, x, y, size, c, font = "sans", width, space = 0] = a;
      ctx.font = families[font] ?? families.sans; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = c;
      if (space && "letterSpacing" in ctx) ctx.letterSpacing = `${space * 100}px`;
      const s = size / 71, wide = ctx.measureText(words).width * s;
      ctx.translate(x, y - size / 2); ctx.scale(s * (width ? width / wide : 1), -s); ctx.fillText(words, 0, 0);
    }
    ctx.restore();
  }
}
