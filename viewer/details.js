// details.js: procedural window bays and belt courses for address-level Cambridge houses.
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Open Cambridge contributors
//
// Units are feet. Origin: wall centre (x), floor of this story (y), wall face (z = 0).
// Positive z points out of the wall. Every box starts at z >= 0.006 so nothing touches the
// cladding plane. Callbacks receive CENTRES: box(x,y,z,w,h,d,'#rrggbb'), pane(x,y,z,w,h,'#rrggbb').
//
// detailBay(p, box, pane) -> { boxes, panes, period }
//   p = { width, height, kind, style, year, story, levels, seed, trim, accent, front, quality }
//   near (quality 1): <= 22 boxes + 2 panes; medium (quality 0): <= 6 boxes + 2 panes.
// belt(p, box) -> { boxes }  cornice on the top story, otherwise a modest band; upper 0.8 ft, <= 8 boxes.

const EPS = 0.006;

// ------------------------------------------------------------------ helpers
function rng(seed) {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hex(c, fallback) {
  if (typeof c === "string") {
    let s = c.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, (ch) => ch + ch);
    if (/^[0-9a-f]{6}$/i.test(s)) return "#" + s.toLowerCase();
  }
  if (typeof c === "number" && c >= 0 && c <= 0xffffff)
    return "#" + (c | 0).toString(16).padStart(6, "0");
  return fallback;
}
function shade(h, f) {
  const n = parseInt(h.slice(1), 16),
    c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
      clamp(Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f), 0, 255),
    );
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
const num = (v, d) => (Number.isFinite(+v) ? +v : d);

// Cambridge housing-stock period from the assessor style string, kind and year
export function period(style, kind, year) {
  const s = String(style || "").toUpperCase();
  if (kind === "glass" || kind === "metal") return "modern";
  if (/MODERN|CONTEMP|CONDO-?MID|OFFICE|LAB/.test(s) || year >= 1960) return "modern";
  if (/TUDOR/.test(s)) return "tudor";
  if (/THREE|DECKER|3-DECK|TRIPLE/.test(s)) return "threedecker";
  if (/COLONIAL|CAPE|GARRISON|GEORGIAN|FEDERAL/.test(s))
    return year && year < 1830 ? "federal" : "colonial";
  if (/GREEK/.test(s)) return "greek";
  if (/ITALIAN|MANSARD|EMPIRE/.test(s)) return "italianate";
  if (/QUEEN|SHINGLE|STICK/.test(s)) return "queenanne";
  if (/APART|MULT|ROW|TENEMENT|>8|4-8/.test(s))
    return year && year < 1885 ? "italianate" : year && year < 1945 ? "apartment" : "modern";
  // VICTORIAN, CONVENTIONAL, TWO-FAMILY, OLD STYLE, unknown: decide by year
  if (!year) return /VICTORIAN/.test(s) ? "queenanne" : "threedecker";
  if (year < 1830) return "federal";
  if (year < 1858) return "greek";
  if (year < 1885) return "italianate";
  if (year < 1912) return /VICTORIAN/.test(s) || year < 1895 ? "queenanne" : "threedecker";
  if (year < 1945) return "colonial";
  return "modern";
}

// collects boxes with a priority group so the budget drops whole features, never half of one
function collector() {
  const items = [];
  let group = 0,
    prio = 0;
  return {
    items,
    feature(pr) {
      group++;
      prio = pr;
    },
    B(x0, x1, y0, y1, z0, z1, color) {
      if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
      items.push({ x0, x1, y0, y1, z0, z1, color, group, prio });
    },
    trim(max) {
      while (items.length > max) {
        let worst = items[0];
        for (const it of items)
          if (it.prio > worst.prio || (it.prio === worst.prio && it.group > worst.group)) worst = it;
        const g = worst.group;
        for (let i = items.length - 1; i >= 0; i--) if (items[i].group === g) items.splice(i, 1);
      }
    },
  };
}
function emit(items, box, W, H) {
  const hw = W / 2;
  let n = 0;
  for (const b of items) {
    const x0 = Math.max(b.x0, -hw),
      x1 = Math.min(b.x1, hw),
      y0 = Math.max(b.y0, 0),
      y1 = Math.min(b.y1, H),
      z0 = Math.max(b.z0, EPS);
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || b.z1 - z0 < 1e-4) continue;
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + b.z1) / 2, x1 - x0, y1 - y0, b.z1 - z0, b.color);
    n++;
  }
  return n;
}

// ------------------------------------------------------------------ window bay
const MUNTINS = {
  // [cols, rows] for upper and lower sash
  federal: [
    [
      [3, 3],
      [3, 3],
    ],
    [
      [3, 2],
      [3, 2],
    ],
  ],
  greek: [
    [
      [3, 2],
      [3, 2],
    ],
  ],
  italianate: [
    [
      [2, 1],
      [2, 1],
    ],
    [
      [1, 1],
      [1, 1],
    ],
  ],
  queenanne: [
    ["border", [1, 1]],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [2, 1],
      [1, 1],
    ],
  ],
  threedecker: [
    [
      [1, 1],
      [1, 1],
    ],
    [
      [2, 1],
      [1, 1],
    ],
    [["vert3"], [1, 1]],
  ],
  colonial: [
    [
      [3, 2],
      [1, 1],
    ],
    [
      [3, 2],
      [3, 2],
    ],
    [
      [2, 2],
      [1, 1],
    ],
  ],
  apartment: [
    [
      [1, 1],
      [1, 1],
    ],
    [
      [2, 1],
      [2, 1],
    ],
    [
      [3, 1],
      [1, 1],
    ],
  ],
  tudor: [
    [
      [2, 3],
      [2, 3],
    ],
  ],
  modern: [
    [
      [1, 1],
      [1, 1],
    ],
  ],
};
const STONES = ["#cbc2ad", "#aaa7a1", "#8d5c4a", "#d6cfbf"];
const GLASS = ["#24303a", "#2b3640", "#1f2a31", "#303b44"];

export function detailBay(p, box, pane) {
  if (typeof box !== "function" || typeof pane !== "function")
    throw new TypeError("detailBay needs box and pane callbacks");
  p = p || {};
  const W = clamp(num(p.width, 6), 3.2, 11),
    H = clamp(num(p.height, 9), 6, 14);
  const kind = ["wood", "brick", "stone", "stucco", "metal", "glass"].includes(p.kind)
    ? p.kind
    : "wood";
  const year = num(p.year, 0),
    story = Math.max(0, num(p.story, 0) | 0),
    levels = Math.max(1, num(p.levels, 1) | 0);
  const near = p.quality !== 0;
  const per = period(p.style, kind, year);
  const r = rng(hashStr(String(p.seed ?? 0) + "|" + per + "|" + kind));
  const trim = hex(p.trim, "#f2efe6"),
    accent = hex(p.accent, "#2f3a33");
  const masonry = kind === "brick" || kind === "stone" || kind === "stucco";
  const glassColor = GLASS[(r() * GLASS.length) | 0];
  const C = collector();
  const panes = [];

  if (per === "modern") return finish(modernBay());

  // ---- opening size
  const sashColor = per === "italianate" || per === "apartment" ? (r() < 0.5 ? accent : trim) : trim;
  const cas = masonry
    ? 0
    : per === "federal" || per === "greek"
      ? 0.42
      : per === "threedecker"
        ? 0.38
        : 0.36;
  const over = masonry ? 0.3 : 0.12; // cap / sill overhang beyond the casing
  const shutters =
    near &&
    !masonry &&
    (per === "colonial" || per === "greek" || per === "federal") &&
    p.front !== false &&
    r() < 0.65;
  let unit =
    clamp(
      per === "apartment" || per === "italianate" ? 3.1 : per === "federal" ? 2.7 : 2.85,
      2.2,
      3.3,
    ) *
    (0.96 + r() * 0.08);
  const roomForOne = W - 2 * (cas + over) - 0.12;
  const paired =
    (per === "threedecker" || per === "apartment" || per === "colonial") &&
    roomForOne >= 2 * unit + 0.4 &&
    W >= 7.5;
  let ow = paired ? 2 * unit + 0.4 : unit; // opening width
  const shutterW = shutters ? ow / 2 : 0;
  ow = Math.min(ow, roomForOne - 2 * shutterW > 2.0 ? roomForOne - 2 * shutterW : roomForOne);
  const useShutters = shutters && roomForOne - ow >= 2 * shutterW - 1e-9 && shutterW > 0.8;
  const headH =
    per === "italianate" ? 1.0 : per === "greek" || per === "federal" ? 0.85 : masonry ? 0.62 : 0.6;
  let sillY = clamp(story === 0 ? 2.75 : 2.55, 1.1, H * 0.34);
  let oh = clamp(H * (story === 0 ? 0.6 : 0.56) + (r() - 0.5) * 0.3, 3.2, H - sillY - headH - 0.12);
  if (per === "italianate" && story === 0) oh = Math.min(oh + 0.5, H - sillY - headH - 0.12);
  const xL = -ow / 2,
    xR = ow / 2,
    yB = sillY,
    yT = sillY + oh,
    mid = yB + oh * 0.5;

  if (!near) return finish(mediumBay());

  // ---- glass (behind the sash)
  pane(0, (mid + yT) / 2, 0.07, ow, yT - mid, glassColor);
  pane(0, (yB + mid) / 2, 0.064, ow, mid - yB, shade(glassColor, 0.9));
  panes.push(2);

  // ---- sash: stiles, rails, meeting rail (essential)
  const st = paired ? 0.17 : 0.18,
    rail = 0.2;
  C.feature(0);
  C.B(xL, xL + st, yB, yT, 0.05, 0.165, sashColor);
  C.B(xR - st, xR, yB, yT, 0.05, 0.165, sashColor);
  C.B(xL + st - 0.01, xR - st + 0.01, yT - 0.16, yT - 0.004, 0.08, 0.175, sashColor);
  C.B(xL + st - 0.01, xR - st + 0.01, yB, yB + rail + 0.04, 0.05, 0.155, sashColor);
  C.B(xL + st - 0.01, xR - st + 0.01, mid - 0.06, mid + 0.07, 0.05, 0.185, sashColor);
  if (paired) {
    C.feature(0);
    C.B(-0.2, 0.2, yB, yT + 0.012, 0.04, 0.2, trim);
  }

  // ---- muntins
  const choice = MUNTINS[per] || MUNTINS.threedecker;
  const [up, lo] = choice[(r() * choice.length) | 0];
  const lites = paired
    ? [
        [xL + st, -0.2],
        [0.2, xR - st],
      ]
    : [[xL + st, xR - st]];
  const mw = 0.065,
    mz0 = 0.075,
    mz1 = 0.145;
  const grid = (spec, y0, y1) => {
    C.feature(1);
    for (const [a, b] of lites) {
      if (spec === "border") {
        // Queen Anne: small border lites around a large centre lite
        const m = Math.min(0.32, (b - a) * 0.16);
        C.B(a + m - mw / 2, a + m + mw / 2, y0, y1, mz0, mz1, sashColor);
        C.B(b - m - mw / 2, b - m + mw / 2, y0, y1, mz0, mz1, sashColor);
        C.B(a, b, y1 - m - mw / 2, y1 - m + mw / 2, mz0, mz1 - 0.005, sashColor);
      } else if (spec[0] === "vert3") {
        // Craftsman-era vertical three-light upper sash
        for (let i = 1; i < 3; i++) {
          const x = a + ((b - a) * i) / 3;
          C.B(x - mw / 2, x + mw / 2, y0, y1, mz0, mz1, sashColor);
        }
      } else {
        const [cols, rows] = spec;
        for (let i = 1; i < cols; i++) {
          const x = a + ((b - a) * i) / cols;
          C.B(x - mw / 2, x + mw / 2, y0, y1, mz0, mz1, sashColor);
        }
        for (let j = 1; j < rows; j++) {
          const y = y0 + ((y1 - y0) * j) / rows;
          C.B(a, b, y - mw / 2, y + mw / 2, mz0, mz1 - 0.005, sashColor);
        }
      }
    }
  };
  if (!(up.length === 2 && up[0] === 1 && up[1] === 1)) grid(up, mid + 0.07, yT - 0.16);
  if (!(lo.length === 2 && lo[0] === 1 && lo[1] === 1)) grid(lo, yB + rail + 0.04, mid - 0.06);

  if (masonry) masonryTrim();
  else woodTrim();
  return finish();

  // ------------------------------------------------ trim for frame houses
  function woodTrim() {
    const cL = xL - cas,
      cR = xR + cas;
    // layered jambs: inner jamb liners stand proud of the sash
    C.feature(1);
    C.B(xL - 0.07, xL + 0.01, yB, yT + 0.02, EPS, 0.215, trim);
    C.B(xR - 0.01, xR + 0.07, yB, yT + 0.02, EPS, 0.215, trim);
    // side casings
    C.feature(0);
    C.B(cL, xL - 0.06, yB, yT, EPS, 0.115, trim);
    C.B(xR + 0.06, cR, yB, yT, EPS, 0.115, trim);
    // head
    const hTop = yT + headH;
    C.feature(0);
    C.B(cL - 0.012, cR + 0.012, yT - 0.01, hTop - 0.18, EPS, 0.135, trim);
    if (per === "italianate") {
      // bracketed hood: hood board, projecting cap, two scrolled brackets
      C.feature(1);
      C.B(cL - over - 0.08, cR + over + 0.08, hTop - 0.18, hTop, EPS, 0.42, trim);
      C.feature(2);
      const bw = 0.14;
      C.B(cL + 0.02, cL + 0.02 + bw, hTop - 0.62, hTop - 0.16, 0.12, 0.36, shade(trim, 0.96));
      C.B(cR - 0.02 - bw, cR - 0.02, hTop - 0.62, hTop - 0.16, 0.12, 0.36, shade(trim, 0.96));
    } else if (per === "queenanne") {
      // corner blocks (bullseye rosettes) and a peaked-looking cap
      C.feature(1);
      C.B(cL - over, cR + over, hTop - 0.18, hTop - 0.06, EPS, 0.3, trim);
      C.feature(2);
      C.B(-ow * 0.18, ow * 0.18, hTop - 0.06, hTop, EPS, 0.24, trim);
      C.feature(2);
      C.B(cL, cL + cas, yT - 0.02, yT + cas * 0.9, 0.11, 0.17, shade(trim, 0.97));
      C.B(cR - cas, cR, yT - 0.02, yT + cas * 0.9, 0.11, 0.17, shade(trim, 0.97));
    } else {
      // Greek / Federal entablature, three-decker and Colonial Revival caps
      C.feature(1);
      C.B(cL - over, cR + over, hTop - 0.18, hTop - 0.05, EPS, 0.3, trim);
      C.feature(3);
      C.B(cL - 0.03, cR + 0.03, hTop - 0.26, hTop - 0.17, EPS, 0.19, shade(trim, 0.95)); // bed moulding
      if (per === "federal" || per === "greek") {
        C.feature(2);
        C.B(cL - over + 0.03, cR + over - 0.03, hTop - 0.05, hTop, EPS, 0.24, trim);
      }
    }
    // sill and apron
    C.feature(0);
    C.B(cL - over, cR + over, yB - 0.14, yB + 0.01, EPS, 0.3, trim);
    C.feature(1);
    C.B(cL + 0.05, cR - 0.05, yB - 0.5, yB - 0.14, EPS, 0.1, trim);
    if (per === "italianate" && story === 0) {
      C.feature(2);
      C.B(cL, cL + 0.13, yB - 0.42, yB - 0.14, 0.1, 0.26, trim);
      C.B(cR - 0.13, cR, yB - 0.42, yB - 0.14, 0.1, 0.26, trim);
    }
    // back band on the casing edge
    C.feature(3);
    C.B(cL - 0.07, cL + 0.01, yB, yT + 0.01, EPS, 0.155, shade(trim, 0.97));
    C.B(cR - 0.01, cR + 0.07, yB, yT + 0.01, EPS, 0.155, shade(trim, 0.97));
    // shutters (louvered, accent colour)
    if (useShutters) {
      C.feature(2);
      const sw = shutterW;
      C.B(cL - 0.1 - sw, cL - 0.1, yB, yT, 0.02, 0.09, accent);
      C.B(cR + 0.1, cR + 0.1 + sw, yB, yT, 0.02, 0.09, accent);
    }
  }

  // ------------------------------------------------ trim for brick, stone, stucco
  function masonryTrim() {
    const stone =
      kind === "stone" ? shade(STONES[(r() * 2) | 0], 1.04) : STONES[(r() * STONES.length) | 0];
    const reveal =
      kind === "brick"
        ? shade(["#8a3d2d", "#7a3428", "#9b5038"][(r() * 3) | 0], 0.85)
        : kind === "stone"
          ? shade(stone, 0.8)
          : shade(trim, 0.9);
    const depth = kind === "stucco" ? 0.34 : 0.36;
    // reveal returns: the opening reads as recessed because the sash sits far behind these
    C.feature(0);
    C.B(xL - 0.08, xL + 0.01, yB, yT, EPS, depth, reveal);
    C.B(xR - 0.01, xR + 0.08, yB, yT, EPS, depth, reveal);
    C.feature(0);
    C.B(xL - 0.085, xR + 0.085, yT - 0.01, yT + 0.07, EPS, depth + 0.006, shade(reveal, 0.8));
    // brick moulding around the sash
    C.feature(3);
    C.B(xL + 0.005, xL + 0.07, yB, yT + 0.02, 0.03, 0.2, trim);
    C.B(xR - 0.07, xR - 0.005, yB, yT + 0.02, 0.03, 0.2, trim);
    const hTop = yT + headH;
    if (kind === "stucco") {
      C.feature(1);
      C.B(xL - 0.24, xR + 0.24, yT + 0.07, yT + 0.24, EPS, 0.058, shade(trim, 0.96));
      C.feature(2);
      C.B(xL - 0.2, xL - 0.08, yB, yT + 0.1, EPS, 0.05, shade(trim, 0.96));
      C.B(xR + 0.08, xR + 0.2, yB, yT + 0.1, EPS, 0.05, shade(trim, 0.96));
      if (per === "tudor") {
        C.feature(2);
        C.B(xL - 0.35, xR + 0.35, yT + 0.22, yT + 0.4, EPS, 0.14, accent);
      }
    } else if (per === "italianate" && kind === "brick") {
      // segmental brick arch read as a projecting hood
      C.feature(0);
      C.B(xL - over, xR + over, yT + 0.07, hTop - 0.1, EPS, 0.12, stone);
      C.feature(1);
      C.B(xL - over - 0.08, xR + over + 0.08, hTop - 0.1, hTop, EPS, 0.26, stone);
      C.feature(2);
      C.B(xL - over + 0.02, xL - over + 0.16, hTop - 0.42, hTop - 0.08, 0.1, 0.24, stone);
      C.B(xR + over - 0.16, xR + over - 0.02, hTop - 0.42, hTop - 0.08, 0.1, 0.24, stone);
    } else {
      // flat lintel, keystone on stone and older apartment blocks
      C.feature(0);
      C.B(xL - over, xR + over, yT + 0.07, hTop, EPS, 0.14, stone);
      if (kind === "stone" || per === "apartment" || r() < 0.3) {
        C.feature(2);
        C.B(-0.16, 0.16, yT + 0.02, hTop - 0.012, 0.08, 0.2, shade(stone, 1.05));
      }
    }
    C.feature(0);
    C.B(
      xL - over,
      xR + over,
      yB - 0.32,
      yB + 0.02,
      EPS,
      0.3,
      kind === "stucco" ? shade(trim, 0.95) : stone,
    );
    C.feature(2);
    C.B(
      xL - over + 0.03,
      xR + over - 0.03,
      yB - 0.38,
      yB - 0.32,
      EPS,
      0.2,
      shade(kind === "stucco" ? trim : stone, 0.82),
    ); // drip edge
  }

  // ------------------------------------------------ medium LOD: 6 boxes
  function mediumBay() {
    const cL = xL - (masonry ? 0.1 : cas),
      cR = xR + (masonry ? 0.1 : cas);
    const frame = masonry ? sashColor : trim;
    C.feature(0);
    C.B(cL, cR, yB, yT, EPS, 0.1, frame); // frame slab behind the glass
    pane(0, (mid + yT) / 2, 0.106, ow - 0.3, yT - mid - 0.2, glassColor);
    pane(0, (yB + mid) / 2, 0.106, ow - 0.3, mid - yB - 0.2, shade(glassColor, 0.9));
    panes.push(2);
    C.feature(0);
    C.B(xL + 0.1, xR - 0.1, mid - 0.07, mid + 0.07, 0.05, 0.16, frame); // meeting rail
    const lint = masonry
      ? kind === "stucco"
        ? shade(trim, 0.95)
        : STONES[(r() * STONES.length) | 0]
      : trim;
    C.feature(0);
    C.B(cL - over, cR + over, yT, yT + headH - 0.12, EPS, masonry ? 0.14 : 0.13, lint);
    C.feature(0);
    C.B(cL - over, cR + over, yB - 0.2, yB + 0.01, EPS, 0.28, lint);
    C.feature(1);
    C.B(
      cL - over - 0.06,
      cR + over + 0.06,
      yT + headH - 0.12,
      yT + headH,
      EPS,
      per === "italianate" ? 0.4 : 0.26,
      lint,
    );
    if (paired) {
      C.feature(1);
      C.B(-0.2, 0.2, yB + 0.004, yT - 0.004, 0.05, 0.17, frame);
    } else {
      C.feature(2);
      C.B(cL + 0.05, cR - 0.05, yB - 0.48, yB - 0.2, EPS, 0.09, lint);
    }
  }

  // ------------------------------------------------ modern, metal and curtain wall
  function modernBay() {
    const frame = kind === "glass" ? hex(p.accent, "#8c9297") : accent;
    if (kind === "glass") {
      // curtain-wall bay: pressure-capped mullions at both edges, spandrel at the slab
      const sp = clamp(H * 0.2, 1.2, 2.6),
        cap = 0.11;
      pane(0, (sp + H) / 2, 0.1, W - 2 * cap, H - sp - cap, glassColor);
      pane(0, sp / 2, 0.1, W - 2 * cap, sp - cap / 2, shade(glassColor, 1.25));
      panes.push(2);
      C.feature(0);
      C.B(-W / 2, -W / 2 + cap, 0, H, EPS, near ? 0.32 : 0.22, frame);
      C.B(W / 2 - cap, W / 2, 0, H, EPS, near ? 0.32 : 0.22, frame);
      C.feature(0);
      C.B(-W / 2 + cap - 0.01, W / 2 - cap + 0.01, sp - 0.06, sp + 0.06, EPS, 0.2, frame);
      C.feature(0);
      C.B(-W / 2 + cap - 0.01, W / 2 - cap + 0.01, H - 0.1, H - 0.004, EPS, 0.2, frame);
      C.feature(1);
      C.B(-W / 2 + cap - 0.01, W / 2 - cap + 0.01, 0.004, 0.1, EPS, 0.2, frame);
      if (W > 6.5) {
        C.feature(1);
        C.B(-0.05, 0.05, sp, H - 0.1, EPS, 0.26, frame);
      }
      if (near) {
        C.feature(2);
        C.B(-W / 2 + cap - 0.01, W / 2 - cap + 0.01, H - 1.3, H - 1.22, EPS, 0.16, frame); // transom
        C.feature(3);
        C.B(
          -W / 2 + cap - 0.01,
          W / 2 - cap + 0.01,
          sp + 0.06,
          sp + 0.1,
          0.12,
          0.17,
          shade(frame, 0.7),
        ); // sill
      }
      return;
    }
    // punched modern window: thin frame, deep reveal, mullion and awning transom
    const ow2 = clamp(W * (masonry ? 0.5 : 0.55) * (0.95 + r() * 0.1), 2.4, W - 0.7);
    const sy = clamp(story === 0 ? 2.4 : 2.2, 1.0, H * 0.3),
      oh2 = clamp(H * 0.58, 3.2, H - sy - 0.6);
    const a = -ow2 / 2,
      b = ow2 / 2,
      t = sy + oh2,
      f = 0.14,
      tr = t - Math.min(1.2, oh2 * 0.25);
    pane(0, (tr + t) / 2, 0.08, ow2 - 2 * f, t - tr - f, glassColor);
    pane(0, (sy + tr) / 2, 0.08, ow2 - 2 * f, tr - sy - f, shade(glassColor, 0.92));
    panes.push(2);
    C.feature(0);
    C.B(a, a + f, sy, t, 0.03, 0.168, frame);
    C.B(b - f, b, sy, t, 0.03, 0.168, frame);
    C.feature(0);
    C.B(a + f - 0.01, b - f + 0.01, t - f, t - 0.004, 0.03, 0.16, frame);
    C.B(a + f - 0.01, b - f + 0.01, sy + 0.004, sy + f, 0.03, 0.16, frame);
    C.feature(0);
    C.B(a - 0.12, b + 0.12, sy - 0.1, sy + 0.01, EPS, 0.24, near ? shade(frame, 1.2) : frame); // metal sill flashing
    C.feature(1);
    C.B(a + f - 0.01, b - f + 0.01, tr - 0.05, tr + 0.05, 0.04, 0.14, frame);
    if (!near) return;
    C.feature(1);
    if (ow2 > 4) C.B(-0.05, 0.05, sy + f, tr - 0.05, 0.04, 0.133, frame);
    C.feature(2);
    C.B(a - 0.09, a, sy, t + 0.09, EPS, 0.3, masonry ? shade(trim, 0.85) : shade(frame, 0.85));
    C.B(b, b + 0.09, sy, t + 0.09, EPS, 0.3, masonry ? shade(trim, 0.85) : shade(frame, 0.85));
    C.feature(2);
    C.B(
      a - 0.095,
      b + 0.095,
      t,
      t + 0.095,
      EPS,
      0.306,
      masonry ? shade(trim, 0.85) : shade(frame, 0.85),
    );
  }

  function finish() {
    C.trim(near ? 22 : 6);
    const n = emit(C.items, box, W, H);
    return { boxes: n, panes: 2, period: per };
  }
}

// ------------------------------------------------------------------ belt / cornice
export function belt(p, box) {
  if (typeof box !== "function") throw new TypeError("belt needs a box callback");
  p = p || {};
  const W = Math.max(0.5, num(p.width, 20)),
    H = clamp(num(p.height, 9), 6, 14);
  const kind = ["wood", "brick", "stone", "stucco", "metal", "glass"].includes(p.kind)
    ? p.kind
    : "wood";
  const year = num(p.year, 0),
    story = Math.max(0, num(p.story, 0) | 0),
    levels = Math.max(1, num(p.levels, 1) | 0);
  const per = period(p.style, kind, year),
    top = story >= levels - 1;
  const trim = hex(p.trim, "#f2efe6"),
    accent = hex(p.accent, "#2f3a33");
  const r = rng(hashStr(String(p.seed ?? 0) + "|belt|" + per));
  const C = collector(),
    y = H - 0.8,
    hw = W / 2;
  const masonry = kind === "brick" || kind === "stone" || kind === "stucco";
  const col =
    kind === "glass" || kind === "metal"
      ? hex(p.accent, "#8c9297")
      : masonry && kind !== "stucco"
        ? STONES[(r() * 3) | 0]
        : trim;
  if (top) {
    if (per === "modern") {
      // metal coping and a shallow fascia
      C.feature(0);
      C.B(-hw, hw, H - 0.45, H - 0.12, EPS, 0.12, col);
      C.feature(0);
      C.B(-hw, hw, H - 0.12, H, EPS, 0.22, shade(col, 0.85));
    } else if (masonry && kind !== "stucco") {
      // corbelled brick or stone cornice
      C.feature(0);
      C.B(-hw, hw, y, y + 0.22, EPS, 0.1, kind === "brick" ? shade("#8a3d2d", 0.9) : col);
      C.feature(0);
      C.B(-hw, hw, y + 0.22, y + 0.44, EPS, 0.2, kind === "brick" ? shade("#8a3d2d", 0.95) : col);
      C.feature(0);
      C.B(-hw, hw, y + 0.44, y + 0.62, EPS, 0.32, col);
      C.feature(0);
      C.B(-hw, hw, y + 0.62, H, EPS, 0.42, shade(col, 1.06));
      if (per === "italianate" || per === "apartment") addBrackets(0.29, col, 4);
    } else {
      // wood: frieze board, bed moulding, corona, cymatium, brackets on Italianate and Queen Anne
      C.feature(0);
      C.B(-hw, hw, y, y + 0.42, EPS, 0.1, trim);
      C.feature(0);
      C.B(-hw, hw, y + 0.42, y + 0.52, EPS, 0.2, shade(trim, 0.95));
      C.feature(0);
      C.B(-hw, hw, y + 0.52, y + 0.7, EPS, per === "threedecker" ? 0.55 : 0.48, trim);
      C.feature(0);
      C.B(-hw, hw, y + 0.7, H, EPS, per === "threedecker" ? 0.6 : 0.53, shade(trim, 1.04));
      if (per === "italianate" || per === "queenanne")
        addBrackets(0.44, per === "queenanne" ? accent : trim, 4);
      else if (per === "greek" || per === "federal") {
        C.feature(1);
        C.B(-hw, hw, y + 0.06, y + 0.12, 0.1, 0.13, shade(trim, 0.92));
      }
    }
  } else {
    if (per === "modern") {
      C.feature(0);
      C.B(-hw, hw, H - 0.3, H - 0.1, EPS, 0.12, col);
    } else if (masonry && kind !== "stucco") {
      // stone stringcourse with a drip
      C.feature(0);
      C.B(-hw, hw, H - 0.55, H - 0.2, EPS, 0.14, col);
      C.feature(0);
      C.B(-hw, hw, H - 0.2, H - 0.12, EPS, 0.2, shade(col, 1.05));
    } else {
      // wood: water table / belt board with drip cap
      C.feature(0);
      C.B(-hw, hw, H - 0.6, H - 0.18, EPS, 0.09, trim);
      C.feature(0);
      C.B(-hw, hw, H - 0.18, H - 0.1, EPS, 0.17, shade(trim, 1.03));
    }
  }
  C.trim(8);
  return { boxes: emit(C.items, box, W, H), period: per };

  function addBrackets(depth, c, n) {
    C.feature(1);
    const bw = 0.18,
      inset = Math.min(0.5, W * 0.05);
    const count = W < 3 ? 2 : n;
    for (let i = 0; i < count; i++) {
      const x = -hw + inset + bw / 2 + (W - 2 * inset - bw) * (count === 1 ? 0.5 : i / (count - 1));
      C.B(x - bw / 2, x + bw / 2, y + 0.06, y + 0.56, 0.1, depth, c);
    }
  }
}
