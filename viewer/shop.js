// shop.js: one small-shopfront bay for the Open Cambridge 3D walk.
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Open Cambridge contributors
//
// Same conventions as details.js. Units are feet. Origin: bay centre (x), sidewalk/floor (y),
// wall face (z = 0); +z points out of the wall. Callbacks receive centres:
//   box(x, y, z, w, h, d, '#rrggbb')   pane(x, y, z, w, h, '#rrggbb')
// storefront(p, box, pane) -> { boxes, panes, era }
//   p = { width 7..15, height 8..14, year, kind, accent, seed, door, quality }
// Budget: <= 38 boxes and <= 6 panes. Depth: anything reaching below 7.5 ft stays within
// 0.42 ft of the wall; above 7.5 ft (awning, cornice) it may project up to 1.7 ft.
// No lettering or logos: the fascia is a dark blank band.

const EPS = 0.006,
  LOW = 7.5,
  LOWZ = 0.42,
  MAXZ = 1.7;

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
const num = (v, d) => (Number.isFinite(+v) ? +v : d);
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

const AWNING = ["#2f5d3a", "#7a2430", "#22385c", "#3d3a36", "#8a5a1f"];
const CREAM = "#efe8d8";
const GLASS = ["#2a3640", "#25313a", "#2e3b44"];

export function storefront(p, box, pane) {
  if (typeof box !== "function" || typeof pane !== "function")
    throw new TypeError("storefront needs box and pane callbacks");
  p = p || {};
  const W = clamp(num(p.width, 10), 7, 15),
    H = clamp(num(p.height, 11), 8, 14);
  const year = num(p.year, 1925),
    kind = String(p.kind || "");
  const era =
    kind === "glass" || kind === "metal" || year >= 1985
      ? "glass"
      : year >= 1945 || (kind === "brick" && year >= 1940)
        ? "midcentury"
        : "prewar";
  const r = rng(hashStr(String(p.seed ?? 0) + "|shop|" + era));
  const accent = hex(
    p.accent,
    era === "prewar" ? "#2f4a3a" : era === "midcentury" ? "#3b3530" : "#2b2e31",
  );
  const door = p.door !== false && p.door !== 0 && p.door != null ? !!p.door : false;
  const glassCol = GLASS[(r() * GLASS.length) | 0];
  const items = [],
    panes = [];
  let group = 0,
    prio = 0;
  const F = (pr) => {
    group++;
    prio = pr;
  };
  const B = (x0, x1, y0, y1, z0, z1, c) => {
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && z1 - z0 > 1e-4)
      items.push({ x0, x1, y0, y1, z0, z1, c, group, prio });
  };
  const P = (x0, x1, y0, y1, z, c) => {
    if (x1 - x0 > 1e-3 && y1 - y0 > 1e-3) panes.push({ x0, x1, y0, y1, z, c });
  };

  // ---- shared frame of the bay
  const hw = W / 2;
  const pw = era === "glass" ? 0.5 : era === "midcentury" ? 0.9 + r() * 0.3 : 0.7 + r() * 0.2; // piers
  const capH = era === "glass" ? 0.35 : 0.5,
    fasH = clamp(H * 0.13, 1.1, 1.8);
  const fy1 = H - capH,
    fy0 = fy1 - fasH; // fascia band
  const doorH = clamp(7 + (r() - 0.5) * 0.3, 6.8, Math.min(7.4, fy0 - 0.6));
  const ty0 = doorH; // transom bar top = door head
  const bh = era === "prewar" ? 1.5 + r() * 0.4 : era === "midcentury" ? 1.2 + r() * 0.5 : 0.45; // bulkhead
  const a = -hw + pw,
    b = hw - pw; // storefront opening
  const dw = 3,
    doorPos = !door ? null : era === "prewar" && r() < 0.65 ? "center" : r() < 0.5 ? "left" : "right";
  const dx0 = doorPos === "center" ? -dw / 2 : doorPos === "left" ? a + 0.15 : b - 0.15 - dw;
  const dx1 = dx0 + dw;
  const zDisp = era === "glass" ? 0.2 : 0.3; // display glass plane
  const zFront = 0.4; // front of the low storefront
  const pierCol =
    era === "midcentury"
      ? ["#8a4433", "#7a3c2e", "#9a5a44"][(r() * 3) | 0]
      : era === "glass"
        ? "#6f6c69"
        : accent;
  const frameCol =
    era === "midcentury"
      ? r() < 0.5
        ? "#3b3530"
        : "#b5b9bc"
      : era === "glass"
        ? shade(accent, 0.9)
        : accent;
  const fascia = shade(accent, 0.32);

  // piers (full height to the cornice)
  F(0);
  B(-hw, a, 0, fy1 - 0.003, EPS, era === "midcentury" ? 0.34 : 0.36, pierCol);
  B(b, hw, 0, fy1 - 0.003, EPS, era === "midcentury" ? 0.34 : 0.36, pierCol);
  if (era === "prewar") {
    F(3);
    B(-hw + 0.08, a - 0.08, bh, fy0 - 0.2, 0.3, 0.39, shade(pierCol, 1.08));
    B(b + 0.08, hw - 0.08, bh, fy0 - 0.2, 0.3, 0.39, shade(pierCol, 1.08));
  }
  if (era === "glass") {
    F(1);
    B(-hw + 0.01, hw - 0.01, 0.004, 0.16, EPS, 0.412, "#7d7b78");
  } // granite plinth strip

  // fascia: darkened blank sign band, with a cornice cap above
  F(0);
  B(-hw + 0.02, hw - 0.02, fy0, fy1 + 0.01, EPS, fy0 < LOW ? 0.38 : 0.4, fascia);
  F(1);
  B(-hw + 0.04, hw - 0.04, fy0 - 0.12, fy0 + 0.004, EPS, 0.41, shade(frameCol, 0.9)); // bed moulding under the band
  const capZ = fy1 >= LOW ? (era === "glass" ? 0.5 : 0.62) : LOWZ;
  F(0);
  B(-hw, hw, fy1, H - 0.14, EPS, capZ - 0.06, era === "glass" ? "#5d6064" : shade(accent, 1.15));
  F(1);
  B(-hw, hw, H - 0.14, H, EPS, capZ, era === "glass" ? "#4a4d51" : shade(accent, 1.25));
  if (era === "prewar") {
    F(2);
    B(-hw + 0.012, -hw + 0.6, fy0 - 0.05, fy1 + 0.016, EPS, 0.42, shade(accent, 1.1));
    B(hw - 0.6, hw - 0.012, fy0 - 0.05, fy1 + 0.016, EPS, 0.42, shade(accent, 1.1));
  } // end blocks

  // transom zone: layered and recessed — glass well behind the bar and the fascia moulding
  const tz = 0.12;
  F(0);
  B(a, b, ty0 - 0.16, ty0, EPS, zFront, frameCol); // transom bar / storefront head
  const tSeg = era === "prewar" ? Math.max(3, Math.round((b - a) / 1.2)) : era === "midcentury" ? 2 : 1;
  P(a + 0.05, b - 0.05, ty0, fy0 - 0.12, tz, shade(glassCol, era === "prewar" ? 1.3 : 1.15));
  F(2);
  B(a, b, fy0 - 0.3, fy0 - 0.12, EPS, 0.24, shade(frameCol, 0.85)); // transom head stop
  F(1);
  B(a, b, ty0, ty0 + 0.1, EPS, 0.26, shade(frameCol, 1.1)); // transom sill, second layer
  if (tSeg > 1) {
    F(2);
    for (let i = 1; i < tSeg; i++) {
      const x = a + ((b - a) * i) / tSeg;
      B(x - 0.04, x + 0.04, ty0 + 0.1, fy0 - 0.3, 0.08, 0.2, frameCol);
    }
  }

  // display windows and bulkheads on each side of the door
  const segs = [];
  if (!door) segs.push([a, b]);
  else {
    if (dx0 - a > 0.6) segs.push([a, dx0 - 0.12]);
    if (b - dx1 > 0.6) segs.push([dx1 + 0.12, b]);
  }
  segs.forEach(([s0, s1], i) => {
    const shadeG = i ? shade(glassCol, 0.94) : glassCol;
    P(s0 + 0.04, s1 - 0.04, bh + 0.14, ty0 - 0.16, zDisp, shadeG);
    F(0);
    B(
      s0,
      s1,
      0,
      bh,
      EPS,
      zFront,
      era === "midcentury" ? pierCol : era === "glass" ? "#4c4f52" : accent,
    ); // bulkhead
    F(0);
    B(s0 - 0.02, s1 + 0.02, bh, bh + 0.14, EPS, LOWZ, frameCol); // display sill
    if (era === "prewar") {
      F(2);
      B(s0 + 0.25, s1 - 0.25, 0.3, bh - 0.3, zFront - 0.01, LOWZ - 0.005, shade(accent, 1.12));
    } // raised panel
    // corner posts of the display (the window returns into the recess)
    F(1);
    B(s0, s0 + 0.1, bh + 0.14, ty0 - 0.16, 0.1, zFront - 0.02, frameCol);
    B(s1 - 0.1, s1, bh + 0.14, ty0 - 0.16, 0.1, zFront - 0.02, frameCol);
    // mullions in wide display windows
    const span = s1 - s0,
      n = era === "glass" ? Math.floor(span / 4.5) : Math.floor(span / 3.6);
    if (n > 0) {
      F(1);
      for (let k = 1; k <= n; k++) {
        const x = s0 + (span * k) / (n + 1);
        B(x - 0.05, x + 0.05, bh + 0.14, ty0 - 0.16, 0.1, era === "glass" ? 0.3 : 0.38, frameCol);
      }
    }
    // goods on display: low risers behind the glass, tones vary by seed
    F(3);
    const rw = Math.min(1.6, span * 0.35),
      rx = s0 + 0.3 + r() * Math.max(0.01, span - rw - 0.6);
    B(
      rx,
      rx + rw,
      bh + 0.144,
      bh + 0.5 + r() * 0.6,
      0.03,
      zDisp - 0.08,
      ["#c9b89a", "#8c6f52", "#d8d2c4", "#5f6b70"][(r() * 4) | 0],
    );
    if (span > 3) {
      const rx2 = clamp(rx + rw + 0.3, s0 + 0.2, s1 - 0.9);
      B(
        rx2,
        Math.min(s1 - 0.2, rx2 + 0.7),
        bh + 0.148,
        bh + 1.2 + r() * 0.8,
        0.03,
        zDisp - 0.1,
        ["#b44a3a", "#e3dccb", "#3e5a4a", "#a88f5a"][(r() * 4) | 0],
      );
    }
  });

  // recessed door: glass door at the back of the recess, rails and stiles, threshold
  if (door) {
    const doorCol = era === "prewar" ? shade(accent, 0.85) : frameCol;
    P(dx0 + 0.3, dx1 - 0.3, era === "prewar" ? 1.4 : 0.7, doorH - 0.42, 0.05, shade(glassCol, 0.85));
    F(0);
    B(dx0, dx0 + 0.3, 0.06, doorH - 0.16, EPS, 0.1, doorCol);
    B(dx1 - 0.3, dx1, 0.06, doorH - 0.16, EPS, 0.1, doorCol);
    F(0);
    B(dx0 + 0.29, dx1 - 0.29, doorH - 0.42, doorH - 0.164, EPS, 0.09, doorCol);
    F(0);
    B(dx0 + 0.29, dx1 - 0.29, 0.064, era === "prewar" ? 1.4 : 0.7, EPS, 0.09, doorCol);
    F(1);
    B(dx0 - 0.12, dx1 + 0.12, 0, 0.06, EPS, LOWZ - 0.01, "#8d8a85"); // threshold / recess floor edge
    F(2);
    B(dx0 + 0.42, dx0 + 0.47, 3.3, 3.9, 0.09, 0.16, "#c8b273"); // pull
    if (era !== "glass") {
      F(1);
      B(dx0 - 0.12, dx0, 0.06, ty0 - 0.16, EPS, zFront - 0.03, frameCol);
      B(dx1, dx1 + 0.12, 0.06, ty0 - 0.16, EPS, zFront - 0.03, frameCol);
    }
  }

  // awning: only when it can hang entirely above 7.5 ft
  const room = fy0 - 0.12 - LOW;
  if (!p.fittedAwning && room >= 0.9) {
    const kindAw =
      era === "glass"
        ? "canopy"
        : era === "midcentury"
          ? r() < 0.5
            ? "cloth"
            : "none"
          : r() < 0.7
            ? "stripe"
            : "cloth";
    const awCol = AWNING[(r() * AWNING.length) | 0];
    const top = fy0 - 0.126,
      drop = Math.min(room, 2.2),
      x0 = a - 0.1,
      x1 = b + 0.1;
    if (kindAw === "canopy") {
      // flat metal blade canopy with a thin fascia
      F(2);
      B(x0, x1, top - 0.25, top - 0.12, EPS, 1.5, "#4a4d51");
      B(x0, x1, top - 0.32, top - 0.25, 1.38, 1.52, "#3a3d40");
    } else if (kindAw !== "none") {
      // sloped cloth: three stepped tiers and a valance
      const tiers = 3,
        reach = 1.55,
        valH = Math.min(0.6, drop * 0.3),
        slopeH = drop - valH;
      for (let t = 0; t < tiers; t++) {
        F(2);
        const yTop = top - (slopeH * t) / tiers,
          yBot = top - (slopeH * (t + 1)) / tiers;
        B(
          x0,
          x1,
          yBot,
          yTop,
          EPS,
          (reach * (t + 1)) / tiers,
          kindAw === "stripe" ? (t % 2 ? CREAM : awCol) : shade(awCol, 1 - 0.05 * t),
        );
      }
      const vb = top - drop,
        vt = top - slopeH;
      if (kindAw === "stripe") {
        // vertical stripes on the valance
        const n = clamp(Math.round((x1 - x0) / 1.1), 4, 9);
        F(2);
        for (let i = 0; i < n; i++) {
          const sx0 = x0 + ((x1 - x0) * i) / n,
            sx1 = x0 + ((x1 - x0) * (i + 1)) / n;
          B(sx0, sx1, vb, vt, reach - 0.06, reach, i % 2 ? CREAM : awCol);
        }
      } else {
        F(2);
        B(x0, x1, vb, vt, reach - 0.06, reach, shade(awCol, 0.9));
      }
      F(3);
      B(x0 + 0.012, x0 + 0.07, vb + 0.01, top - 0.01, reach * 0.2, reach - 0.08, shade(awCol, 0.8));
      B(x1 - 0.07, x1 - 0.012, vb + 0.01, top - 0.01, reach * 0.2, reach - 0.08, shade(awCol, 0.8)); // side flaps
    }
  }

  // budget: drop whole features from the least important first
  while (items.length > 38) {
    let w = items[0];
    for (const it of items) if (it.prio > w.prio || (it.prio === w.prio && it.group > w.group)) w = it;
    const g = w.group;
    for (let i = items.length - 1; i >= 0; i--) if (items[i].group === g) items.splice(i, 1);
  }
  let nb = 0;
  for (const it of items) {
    const x0 = Math.max(it.x0, -hw),
      x1 = Math.min(it.x1, hw),
      y0 = Math.max(it.y0, 0),
      y1 = Math.min(it.y1, H),
      z0 = Math.max(it.z0, EPS);
    const z1 = Math.min(it.z1, y0 < LOW ? LOWZ : MAXZ);
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) continue;
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, it.c);
    nb++;
  }
  for (const q of panes.slice(0, 6))
    pane((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, q.z, q.x1 - q.x0, q.y1 - q.y0, q.c);
  return { boxes: nb, panes: Math.min(6, panes.length), era };
}
