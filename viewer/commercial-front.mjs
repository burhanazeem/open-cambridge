// Illustrated Walk only. Feet, in the same wall frame as shop.js.
// Design reference, not a survey of equipment on any building: City of Cambridge
// CDD, FY23 Storefront Improvement Program Guidelines, III A.4–9 (checked
// 2026-12-26). https://www.cambridgema.gov/-/media/files/cdd/econdev/smallbusiness/fy23storefrontimprovementprogramguidelines_cdd.pdf#page=3
import * as T from "three";

// Copy the unit profile so tile-specific terrain offsets are never shared.
let canvas;
export function canvasProfile() {
  canvas ??= makeCanvas();
  return canvas.clone();
}

// The straight rafters slope away from the wall to a scalloped, turned-down hem.
function makeCanvas() {
  const positions = [],
    colors = [];
  function tri(shade, ...vs) {
    for (const [x, y, z] of vs) {
      positions.push(x - 0.5, y - 0.5, z - 0.5);
      colors.push(shade, shade, shade);
    }
  }
  function quad(c, a, b, d, e) {
    tri(c, a, b, d);
    tri(c, d, e, a);
  }
  for (let i = 0; i < 9; i++) {
    const l = i / 9,
      r = (i + 1) / 9,
      tint = i % 2 ? 0.83 : 1;
    quad(tint, [l, 0.33, 1], [r, 0.33, 1], [r, 1, 0], [l, 1, 0]);
    quad(tint * 0.55, [l, 0.29, 0.99], [l, 0.96, 0], [r, 0.96, 0], [r, 0.29, 0.99]);
    for (let j = 0; j < 4; j++) {
      const a = l + j / 36,
        b = a + 1 / 36,
        h = (t) => 0.1 * (t / 2 - 1) ** 2;
      quad(tint * 0.93, [a, h(j), 1], [b, h(j + 1), 1], [b, 0.33, 1], [a, 0.33, 1]);
      quad(tint * 0.55, [a, h(j), 1], [a, 0.3, 1], [b, 0.3, 1], [b, h(j + 1), 1]);
    }
  }
  tri(0.7, [0, 1, 0], [0, 0.33, 0], [0, 0.33, 1]);
  tri(0.7, [1, 1, 0], [1, 0.33, 1], [1, 0.33, 0]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// A small luminous surface. No lights, shadow maps or redraws per fixture.
export const opal = new T.MeshBasicMaterial({ toneMapped: false });
opal.userData.shared = true;

const cloth = ["#255647", "#375776", "#864139", "#806039", "#384654", "#6d3340"];
const metals = ["#424748", "#394c50", "#564d47", "#3f515e"];
const stone = ["#d2c5ad", "#c3b7a8", "#b6ada1", "#d3ccbf"];
export function workFinish(p, work) {
  const factory = work.kind === "industrial" || work.kind === "garage";
  const modern = p.kind === "metal" || p.kind === "glass" || p.year >= 1970 || work.kind === "lab";
  const historic = !modern && p.year > 0 && p.year < 1945;
  const formal = work.kind === "hotel" || work.kind === "bank";
  const paint = cloth[(p.seed >>> 4) % cloth.length];
  return {
    factory,
    modern,
    historic,
    formal,
    paint,
    frame: historic && !factory ? p.accent : metals[(p.seed >>> 8) % 4],
    cap: historic || formal ? stone[(p.seed >>> 12) % 4] : modern ? "#adb5b7" : "#a09b90",
    glass: modern ? "#385664" : factory ? "#435657" : "#36464c",
    light: modern && !formal ? "#fff2da" : "#ffe1a0",
    canvas: !modern || work.permit || work.kind === "food",
  };
}

function lantern(box, x, y, finish) {
  box(x, y, 0.234, 0.35, 0.88, 0.346, finish.frame);
  box(x, y, 0.388, 0.24, 0.56, 0.06, finish.light, "opal");
}

export function fittedShop(p, finish, box, stats) {
  // Match the blank fascia height and the minimum clear headroom in shop.js.
  const modern = p.kind === "glass" || p.kind === "metal" || p.year >= 1985;
  const sign = p.height - (modern ? 0.35 : 0.5);
  const under = sign - Math.min(1.8, Math.max(1.1, p.height * 0.13)) - 0.13;
  const width = p.width - 1.32,
    drop = Math.min(2.05, under - 7.52);
  if (drop >= 0.83 && finish.canvas) {
    box(0, under - drop / 2, 0.9, width, drop, 1.47, finish.paint, "canvas");
    stats.awnings++;
  } else if (drop >= 0.38) {
    box(0, under - 0.1, 0.81, width, 0.18, 1.58, finish.frame);
    box(0, under - 0.155, 1.55, width + 0.04, 0.24, 0.16, finish.cap);
    box(0, under - 0.216, 1.35, width * 0.75, 0.056, 0.12, finish.light, "opal");
    stats.lights++;
    stats.awnings++;
  }
  // Lamps are seated on the piers. Close pedestals behind the raised faces.
  for (const side of [-1, 1]) {
    const x = side * (p.width * 0.5 - 0.26);
    lantern(box, x, 6.58, finish);
    box(x, 0.48, 0.21, 0.47, 0.94, 0.405, finish.frame, "casing");
    stats.lights++;
  }
  box(0, sign - 0.12, 0.444, p.width - 0.3, 0.16, 0.118, finish.cap, "cap");
}

// A moulded stringcourse ties the ground floor together even when the data
// doesn't tell us which use occupies the ground floor of a mixed building.
// Keep private residential bays and their entire opening schedule intact.
export function workCourse(p, f, box, close) {
  const width = p.width - 0.22,
    top = p.height - 0.085;
  const trim = p.kind === "wood" ? p.trim : f.cap;
  box(0, top - 0.32, 0.093, width, 0.4, 0.162, f.modern ? f.frame : trim, close ? "frieze" : null);
  box(0, top - 0.08, 0.19, width + 0.08, 0.152, 0.349, trim, close ? "cap" : null);
  if (close && !f.modern && width > 6) {
    const n = Math.min(16, Math.ceil(width / 7));
    for (let i = 0; i <= n; i++) {
      box((width - 0.7) * (i / n - 0.5), top - 0.335, 0.218, 0.315, 0.356, 0.27, trim, "bracket");
    }
  }
}

// Keep the window schedule at two panes. A narrow slot gets a single leaf
// with a transom. A generous slot has room for a glazed pair of leaves.
export function workDoor(p, f, box, pane, stats) {
  const available = p.width - 1.23,
    pair = available >= 5.6;
  const w = Math.min(pair ? 6.1 : 3.5, available),
    h = Math.min(p.height - 1.15, 7.85);
  const high = p.height - 0.54, tall = high - h > 1.55;
  // Continue the same panes behind a head rail into tall transoms. This
  // keeps a high first storey glazed without stretching the door leaves.
  const top = tall ? high - 0.25 : h - 0.32;
  const jamb = tall ? high : h;
  const brass = f.formal || f.historic ? "#c9a667" : "#c6d0d2";
  box(0, 0.046, 0.177, w + 0.92, 0.09, 0.33, f.cap);
  box(0, 0.32, 0.12, w, 0.49, 0.215, f.frame);
  box(0, h - 0.16, 0.117, w, 0.32, 0.205, f.frame);
  if (pair) {
    box(0, (top + 0.56) / 2, 0.111, 0.18, top - 0.56, 0.185, f.frame);
  } else {
    const head = tall ? h - 0.16 : h - 1;
    if (!tall) box(0, head, 0.116, w, 0.13, 0.199, f.frame);
    pane(0, (head + 0.56) / 2, 0.079, w, head - 0.56, f.glass);
    pane(0, (head + top) / 2, 0.079, w, top - head, f.glass);
  }
  for (const s of [-1, 1]) {
    if (pair) pane((s * w) / 4, (top + 0.56) / 2, 0.079, w / 2 - 0.12, top - 0.56, f.glass);
    box(s * (w / 2 + 0.09), jamb / 2, 0.19, 0.31, jamb, 0.36, f.frame, "casing");
    if (pair || s === 1) {
      const x = pair ? s * 0.25 : w / 2 - 0.28;
      box(x, 3.4, 0.21, 0.076, 1.74, 0.095, brass);
      for (const y of [2.61, 4.19]) box(x, y, 0.14, 0.084, 0.084, 0.14, brass);
    }
    lantern(box, s * (w / 2 + 0.42), 5.82, f);
    stats.lights++;
  }
  const lintel = tall ? top : h;
  box(0, (lintel + high) / 2, 0.146, w + 0.56, high - lintel, 0.26, f.frame);
  box(0, high - 0.11, 0.207, w + 0.94, 0.21, 0.39, f.cap, "cap");
  if (high >= 8.06) {
    box(0, high - 0.37, 0.815, w + 0.98, 0.19, 1.6, f.frame);
    box(0, high - 0.38, 1.57, w + 1, 0.24, 0.16, f.cap);
    box(0, high - 0.49, 1.24, w * 0.72, 0.08, 0.16, f.light, "opal");
    stats.awnings++;
    stats.lights++;
  }
  stats.doors++;
}

// Paired glazing uses one room. Steel lights, punched masonry and ribbon
// glazing have different sill levels, proportions, frames and divisions.
export function workBay(p, f, box, pane, close) {
  const h = p.height,
    ground = p.story === 0;
  const wide = f.factory || f.modern || ground;
  const w = Math.min(p.width - 0.82, p.width * (wide ? 0.79 : 0.54), wide ? 8.28 : 4.66);
  const sill = Math.min(h * 0.28, f.factory ? 3.32 : ground ? 0.75 : f.modern ? 1.48 : 2.22);
  const top = h - (f.historic ? 1.61 : 1.26),
    mid = (top + sill) * 0.5,
    rise = top - sill;
  const split = top - rise * (f.factory ? 0.5 : ground || f.modern ? 0.23 : 0.45);
  const depth = f.modern ? 0.081 : 0.063;
  pane(0, (top + split) / 2, depth, w, top - split, f.glass);
  pane(0, (sill + split) / 2, depth, w, split - sill, f.glass);
  box(0, split, 0.138, w, 0.105, 0.162, f.frame);
  for (const side of [-1, 1]) {
    box(
      side * (w / 2 + 0.08),
      mid,
      0.143,
      0.18,
      rise,
      0.265,
      f.frame,
      close && !f.modern ? "casing" : null,
    );
  }
  box(0, sill - 0.106, 0.195, w + 0.66, 0.224, 0.37, f.cap, close ? "sill" : null);
  const arch = close && f.historic && !f.factory && h > 8;
  const cap = arch ? 0.73 : f.historic ? 0.39 : 0.235;
  box(0, top + cap / 2, 0.179, w + 0.58, cap, 0.34, f.cap, arch ? "arch" : close ? "cap" : null);
  if (f.factory || w > 3.5) {
    const n = f.factory ? Math.max(2, Math.round(w / 1.6)) : w > 6.2 ? 3 : 2;
    for (let i = 1; i < n; i++) box(w * (i / n - 0.5), mid, 0.109, 0.073, rise, 0.13, f.frame);
  }
  if (f.factory && rise > 3.8) {
    for (const s of [-1, 1]) box(0, mid + s * rise * 0.25, 0.126, w, 0.065, 0.162, f.frame);
  } else if (f.modern && ground) {
    box(0, sill - 0.365, 0.12, w + 0.31, 0.28, 0.216, f.frame);
  } else if (arch) {
    box(0, top + 0.51, 0.237, 0.34, 0.5, 0.33, f.cap, "boss");
  }
  if (close && (f.formal || f.historic)) {
    for (const s of [-1, 1])
      box(s * (w / 2 - 0.13), sill - 0.396, 0.155, 0.26, 0.36, 0.29, f.cap, "bracket");
  }
}

// Mixed-use parcels can include apartments and detached wings. Frame the
// original openings without assigning the ground storey to a particular use.
// The caller checks the wall backing at both edges and across the cornice.
export function mixedFrame(style, scheme, box, width, height, near) {
  const wood = style.kind === "wood", modern = scheme.modern;
  const trim = wood ? style.trim : scheme.cap, shade = scheme.frame;
  const post = wood ? .38 : modern ? .44 : .62;
  const top = height - .16;
  box(0, top - .49, .16, width - .2, .54, .36, shade);
  box(0, top - .16, .32, width - .06, .29, .68, trim, near ? "cap" : null);
  box(0, top - .8, .18, width - .18, .12, .42, trim);
  for (const side of [-1,1]) {
    const x = side * (width - post - .2) / 2;
    box(x, (top - .9) / 2, .098, post, top - .9, .22, modern ? shade : trim);
    box(x, top - 1.03, .175, post + .14, .36, .38, trim);
    box(x, .43, .14, post + .16, .84, .32, trim);
    if (near && !modern) box(x, top - 1.3, .16, post + .06, .11, .38, shade);
  }
  if (!near || modern) return;
  const count = Math.min(24, Math.ceil(width / (wood ? 7 : 4)));
  for (let i=0; i<count; i++) {
    const x = (width - 1.4) * ((i + .5) / count - .5);
    box(x, top - .535, .375, wood ? .32 : .43, .46, .32, trim, "bracket");
  }
}
