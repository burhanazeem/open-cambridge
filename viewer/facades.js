// facades.js: deterministic Canvas 2D facade textures for the Open Cambridge 3D atlas.
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Open Cambridge contributors
//
// facadeCanvas(kind, variant, blank) -> HTMLCanvasElement, 384 x 512 px.
// One tile = one window bay (8 ft) by one story (about 10.7 ft), 48 px per foot,
// seamless in both directions. Light comes from the upper left.
// kind: 'brick' | 'wood' | 'stucco' | 'stone' | 'metal' | 'glass'; variant: 0..3;
// blank: true gives the same wall with no window. Results are cached, so repeat
// calls return the same canvas; clone it if you plan to draw on it.

export const FACADE_KINDS = ["brick", "wood", "stucco", "stone", "metal", "glass"];
export const FACADE_SIZE = { width: 384, height: 512, feetWide: 8, feetHigh: 512 / 48 };

const W = 384,
  H = 512;
let factory = null;
const cache = new Map();
// Clear glass drawn into the current tile, as [x, y, w, h]. See maskGlass.
let openings = [];

/** Optional: supply (w,h) => canvas, e.g. for workers or tests. Clears the cache. */
export function setCanvasFactory(fn) {
  factory = fn;
  cache.clear();
  walls.clear();
}

export function facadeCanvas(kind, variant = 0, blank = false) {
  if (!FACADE_KINDS.includes(kind)) throw new RangeError("unknown facade kind: " + kind);
  const v = (((Math.floor(+variant) || 0) % 4) + 4) % 4;
  const key = kind + v + (blank ? "b" : "w");
  let c = cache.get(key);
  if (c) return c;
  c = makeCanvas();
  // Each window mask reads and writes its glass region before upload.
  const ctx = c.getContext("2d", { willReadFrequently: !blank });
  const wallRng = rng(hash("wall:" + kind + v));
  const winRng = rng(hash("win:" + kind + v));
  openings = [];
  KINDS[kind](ctx, wallRng, winRng, v, !!blank);
  if (openings.length) maskGlass(ctx);
  cache.set(key, c);
  return c;
}

// Store the glass at half alpha. Opaque materials ignore it, while architecture.js reads it as
// the place to show the room behind the painted window. Frames and muntins stay at full alpha.
function maskGlass(ctx) {
  for (const [x, y, w, h] of openings) {
    const x0 = Math.ceil(x), y0 = Math.ceil(y), x1 = Math.floor(x + w), y1 = Math.floor(y + h);
    if (x1 <= x0 || y1 <= y0) continue;
    const img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 128;
    ctx.putImageData(img, x0, y0);
  }
}
function makeCanvas() {
  if (factory) return factory(W, H);
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  }
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(W, H);
  throw new Error("facades: no canvas available; call setCanvasFactory");
}

// ---------------------------------------------------------------- utilities
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const jitter = (c, r, amt) => {
  const f = 1 + (r() - 0.5) * amt;
  return [
    c[0] * f * (1 + (r() - 0.5) * amt * 0.12),
    c[1] * f,
    c[2] * f * (1 + (r() - 0.5) * amt * 0.12),
  ];
};
function rect(ctx, x, y, w, h, style) {
  ctx.fillStyle = style;
  ctx.fillRect(x, y, w, h);
}
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}
function hgrad(ctx, x0, x1, stops) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}
// draw something that may cross the left/right edge so it wraps
function wrapX(x, w, draw) {
  x = ((x % W) + W) % W;
  draw(x);
  if (x + w > W) draw(x - W);
}

// periodic value-noise fBm over the tile: octaves [[cellsX, cellsY, amp], ...]
function noise(seed, octaves) {
  const out = new Float32Array(W * H),
    r = rng(seed);
  const X0 = new Int32Array(W),
    X1 = new Int32Array(W),
    UX = new Float32Array(W);
  for (const [nx, ny, amp] of octaves) {
    const L = new Float32Array(nx * ny);
    for (let i = 0; i < L.length; i++) L[i] = (r() * 2 - 1) * amp;
    for (let x = 0; x < W; x++) {
      const fx = (x * nx) / W,
        ix = fx | 0,
        t = fx - ix;
      X0[x] = ix % nx;
      X1[x] = (ix + 1) % nx;
      UX[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0, p = 0; y < H; y++) {
      const fy = (y * ny) / H,
        iy = fy | 0,
        ty = fy - iy,
        uy = ty * ty * (3 - 2 * ty);
      const r0 = (iy % ny) * nx,
        r1 = ((iy + 1) % ny) * nx;
      for (let x = 0; x < W; x++, p++) {
        const x0 = X0[x],
          x1 = X1[x],
          ux = UX[x];
        const a = L[r0 + x0] + (L[r0 + x1] - L[r0 + x0]) * ux,
          b = L[r1 + x0] + (L[r1 + x1] - L[r1 + x0]) * ux;
        out[p] += a + (b - a) * uy;
      }
    }
  }
  return out;
}
// grit: large mottling + fine speckle + optional vertical weathering streaks; tiles seamlessly
function grit(ctx, seed, o) {
  const img = ctx.getImageData(0, 0, W, H),
    d = img.data;
  const n = noise(seed, [
    [3, 4, 0.5],
    [12, 16, 0.3],
    [48, 64, 0.2],
  ]);
  const r = rng(seed ^ 0x5bd1e995);
  const streak = new Float32Array(W);
  if (o.streak) {
    const s = noise(seed ^ 77, [
      [24, 1, 1],
      [96, 1, 0.6],
    ]);
    for (let x = 0; x < W; x++) streak[x] = Math.max(0, s[x]) * o.streak;
  }
  const tint = o.tint || [1, 1, 1];
  for (let p = 0, i = 0; p < W * H; p++, i += 4) {
    const x = p % W;
    let f = 1 + o.mottle * n[p] + o.speckle * (r() - 0.5) - streak[x] * (0.6 + 0.4 * n[p]);
    if (o.salt && r() < o.salt) f *= r() < 0.5 ? 0.6 : 1.3;
    d[i] *= f * tint[0];
    d[i + 1] *= f * tint[1];
    d[i + 2] *= f * tint[2];
  }
  ctx.putImageData(img, 0, 0);
}
// soft cast shadow of a rectangle (light from the upper left)
function castShadow(ctx, x, y, w, h, alpha = 0.35, dx = 4, dy = 6, blur = 8) {
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = dx + 2000;
  ctx.shadowOffsetY = dy;
  ctx.fillStyle = "#000";
  ctx.fillRect(x - 2000, y, w, h);
  ctx.restore();
}
// a lit bar (frame member, muntin, trim board) with bevel edges
function bar(ctx, x, y, w, h, c) {
  rect(ctx, x, y, w, h, rgb(c));
  if (w >= 3 && h >= 3) {
    rect(ctx, x, y, w, 1, rgb(mul(c, 1.14)));
    rect(ctx, x, y, 1, h, rgb(mul(c, 1.08)));
    rect(ctx, x, y + h - 1, w, 1, rgb(mul(c, 0.72)));
    rect(ctx, x + w - 1, y, 1, h, rgb(mul(c, 0.8)));
  }
}
// shadow cast by the surrounding frame into a pane (upper and left edges)
function paneShade(ctx, x, y, w, h, k = 1) {
  rect(
    ctx,
    x,
    y,
    w,
    Math.min(h, 7),
    vgrad(ctx, y, y + 7, [
      [0, `rgba(0,0,0,${0.42 * k})`],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  rect(
    ctx,
    x,
    y,
    Math.min(w, 5),
    h,
    hgrad(ctx, x, x + 5, [
      [0, `rgba(0,0,0,${0.3 * k})`],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
}

// ----------------------------------------------------------------- glass
// o: { sky: [r,g,b], inside: [r,g,b], blind: 0..1, blindColor, warm, mirror: 0..1, curtain }
function glass(ctx, r, x, y, w, h, o = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const ins = o.inside || [22, 27, 32];
  rect(
    ctx,
    x,
    y,
    w,
    h,
    vgrad(ctx, y, y + h, [
      [0, rgb(mul(ins, 1.25))],
      [0.5, rgb(ins)],
      [1, rgb(mul(ins, 0.55))],
    ]),
  );
  // the room behind: a back wall edge and a soft lamp
  if (o.warm) {
    const g = ctx.createRadialGradient(
      x + w * (0.3 + r() * 0.4),
      y + h * 0.35,
      2,
      x + w * 0.5,
      y + h * 0.4,
      w * 0.9,
    );
    g.addColorStop(0, `rgba(255,214,150,${0.35 * o.warm})`);
    g.addColorStop(1, "rgba(255,214,150,0)");
    rect(ctx, x, y, w, h, g);
  }
  rect(ctx, x, y + h * (0.55 + r() * 0.1), w, h, "rgba(0,0,0,0.18)"); // furniture line
  if (o.curtain) {
    const cw = w * (0.12 + r() * 0.12),
      cc = o.curtain;
    for (const cx of [x, x + w - cw]) {
      rect(ctx, cx, y, cw, h, rgb(mul(cc, 0.8), 0.9));
      for (let k = 0; k < 5; k++)
        rect(ctx, cx + ((k + r() * 0.5) * cw) / 5, y, 2, h, rgb(mul(cc, 0.55 + r() * 0.2), 0.5));
    }
  }
  const b = o.blind ?? (r() < 0.55 ? 0.12 + r() * 0.45 : 0);
  if (b > 0) {
    const bh = h * b,
      bc = o.blindColor || [214, 206, 188];
    rect(
      ctx,
      x,
      y,
      w,
      bh,
      vgrad(ctx, y, y + bh, [
        [0, rgb(mul(bc, 0.8))],
        [1, rgb(bc)],
      ]),
    );
    for (let yy = y + 3; yy < y + bh - 2; yy += 3) rect(ctx, x, yy, w, 1, "rgba(0,0,0,0.07)");
    rect(ctx, x, y + bh - 2, w, 2, rgb(mul(bc, 0.6)));
  }
  // reflections: sky, the street across, and two diagonal sheens
  const sky = o.sky || [182, 202, 220],
    m = o.mirror ?? 0.35;
  ctx.globalAlpha = 0.35 + 0.6 * m;
  rect(
    ctx,
    x,
    y,
    w,
    h,
    vgrad(ctx, y - h * 0.2, y + h, [
      [0, rgb(mul(sky, 1.08), 0.9)],
      [0.45, rgb(sky, 0.5)],
      [1, rgb(mul(sky, 0.45), 0.25)],
    ]),
  );
  ctx.globalAlpha = 0.1 + 0.2 * m;
  ctx.fillStyle = rgb(mul(sky, 0.22));
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  let px = x - r() * 30;
  const base = y + h * (0.5 + r() * 0.15);
  while (px < x + w) {
    const bw = 14 + r() * 46,
      top = base - r() * h * 0.22;
    ctx.lineTo(px, top);
    ctx.lineTo(px + bw, top);
    px += bw;
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  const s0 = r() * w;
  for (const [off, wid, a] of [
    [0, w * 0.22, 0.05 + 0.06 * m],
    [w * 0.35, w * 0.08, 0.035 + 0.04 * m],
  ]) {
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    const sx = x + s0 - w * 0.5 + off;
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + wid, y + h);
    ctx.lineTo(sx + wid + h * 0.7, y);
    ctx.lineTo(sx + h * 0.7, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// a sash window inside opening (x,y,w,h): frame, two sashes with muntins [cols, rows] each
function sashWindow(ctx, r, x, y, w, h, o) {
  const fc = o.frame,
    fw = o.fw ?? 7,
    st = o.stile ?? 6,
    mb = o.muntin ?? 3;
  glass(ctx, r, x, y, w, h, o.glass);
  const ix = x + fw,
    iw = w - 2 * fw,
    iy = y + fw,
    ih = h - 2 * fw;
  const sashes = o.single
    ? [[iy, ih]]
    : [
        [iy, ih / 2 + 2],
        [iy + ih / 2 - 2, ih / 2 + 2],
      ];
  const [cols, rows] = o.lites || [1, 1];
  const panes = [];
  sashes.forEach(([sy, sh]) => {
    const gx = ix + st,
      gy = sy + st,
      gw = iw - 2 * st,
      gh = sh - 2 * st;
    for (let c = 0; c < cols; c++)
      for (let k = 0; k < rows; k++) {
        const pw = (gw - (cols - 1) * mb) / cols,
          ph = (gh - (rows - 1) * mb) / rows;
        panes.push([gx + c * (pw + mb), gy + k * (ph + mb), pw, ph]);
      }
  });
  openings.push(...panes);
  panes.forEach((p) => paneShade(ctx, p[0], p[1], p[2], p[3], 0.9));
  sashes.forEach(([sy, sh], si) => {
    const sc = si ? mul(fc, 1.02) : fc;
    bar(ctx, ix, sy, st, sh, sc);
    bar(ctx, ix + iw - st, sy, st, sh, sc);
    bar(ctx, ix, sy, iw, st, sc);
    bar(ctx, ix, sy + sh - st - (si ? 2 : 0), iw, st + (si ? 2 : 0), sc);
    const gx = ix + st,
      gy = sy + st,
      gw = iw - 2 * st,
      gh = sh - 2 * st;
    for (let c = 1; c < cols; c++)
      bar(ctx, gx + (c * (gw - (cols - 1) * mb)) / cols + (c - 1) * mb, gy, mb, gh, sc);
    for (let k = 1; k < rows; k++)
      bar(ctx, gx, gy + (k * (gh - (rows - 1) * mb)) / rows + (k - 1) * mb, gw, mb, sc);
  });
  if (!o.single) rect(ctx, ix, iy + ih / 2 + 2, iw, 2, "rgba(0,0,0,0.25)"); // meeting rail shadow
  bar(ctx, x, y, w, fw, fc);
  bar(ctx, x, y + h - fw, w, fw, mul(fc, 0.95));
  bar(ctx, x, y, fw, h, fc);
  bar(ctx, x + w - fw, y, fw, h, fc);
}

// masonry reveal: opening O shrinks inward by depth d; faces shaded for upper-left light
function reveal(ctx, x, y, w, h, d, c) {
  const poly = (pts, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
    ctx.fill();
  };
  poly(
    [
      [x, y],
      [x + d, y + d],
      [x + d, y + h],
      [x, y + h],
    ],
    rgb(mul(c, 0.48)),
  ); // left jamb (faces right: shade)
  poly(
    [
      [x + w, y],
      [x + w - d, y + d],
      [x + w - d, y + h],
      [x + w, y + h],
    ],
    rgb(mul(c, 0.86)),
  ); // right jamb (lit)
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w - d, y + d],
      [x + d, y + d],
    ],
    rgb(mul(c, 0.35)),
  ); // head soffit
}
// projecting sill: top face, front face, cast shadow, rain streaks below
function sill(ctx, r, x, y, w, c, o = {}) {
  const top = o.top ?? 5,
    front = o.front ?? 9;
  castShadow(ctx, x, y, w, top + front, 0.45, 3, 7, 7);
  bar(ctx, x, y, w, top, mul(c, 1.12));
  bar(ctx, x, y + top, w, front, mul(c, 0.88));
  rect(ctx, x, y + top + front - 1, w, 1, rgb(mul(c, 0.5)));
  streaks(ctx, r, x + 6, y + top + front, w - 12, o.streak ?? 0.12);
}
function streaks(ctx, r, x, y, w, a) {
  const room = H - y - 6;
  for (let k = 0; k < 5; k++) {
    const sx = x + r() * w,
      sw = 2 + r() * 10,
      sh = room * (0.3 + r() * 0.65);
    rect(
      ctx,
      sx,
      y,
      sw,
      sh,
      vgrad(ctx, y, y + sh, [
        [0, `rgba(30,24,18,${a * (0.5 + r())})`],
        [1, "rgba(30,24,18,0)"],
      ]),
    );
  }
}

// ----------------------------------------------------------------- brick
const BRICK = [
  {
    b: [150, 58, 42],
    m: [196, 188, 174],
    frame: [238, 236, 230],
    lites: [1, 1],
    lintel: "soldier",
    sill: [196, 190, 178],
  },
  {
    b: [112, 46, 36],
    m: [150, 140, 128],
    frame: [32, 34, 32],
    lites: [3, 2],
    lintel: "stone",
    stone: [176, 168, 150],
    sill: [176, 168, 150],
  },
  {
    b: [172, 94, 62],
    m: [214, 206, 190],
    frame: [232, 224, 200],
    lites: [2, 1],
    lintel: "soldier",
    sill: [150, 148, 142],
  },
  {
    b: [226, 222, 214],
    m: [214, 210, 200],
    frame: [36, 40, 38],
    lites: [1, 1],
    lintel: "stone",
    stone: [208, 204, 196],
    sill: [208, 204, 196],
    painted: true,
  },
];
function brickWall(ctx, r, v) {
  const P = BRICK[v],
    rows = 48,
    bw = 32;
  rect(ctx, 0, 0, W, H, rgb(P.m));
  for (let k = 0; k < rows; k++) {
    const y0 = Math.round((k * H) / rows),
      y1 = Math.round(((k + 1) * H) / rows);
    const header = v === 1 && k % 6 === 0;
    const w = header ? 16 : bw,
      off = header ? 8 : (k % 2) * 16;
    for (let x = off; x < W + off; x += w) {
      const dark = r() < 0.07 ? (P.painted ? 0.94 : 0.74) : 1;
      const c = mul(jitter(P.b, r, P.painted ? 0.05 : 0.22), dark);
      wrapX(x + 1, w - 2, (xx) => {
        rect(ctx, xx, y0 + 1, w - 2, y1 - y0 - 2, rgb(c));
        rect(ctx, xx, y0 + 1, w - 2, 1, rgb(mul(c, 1.12)));
        rect(ctx, xx, y1 - 2, w - 2, 1, rgb(mul(c, 0.82)));
        if (!P.painted && r() < 0.4)
          rect(
            ctx,
            xx + r() * (w - 8),
            y0 + 2 + r() * 5,
            3 + r() * 6,
            2,
            rgb(mul(c, 0.85 + r() * 0.3), 0.5),
          );
      });
    }
    rect(ctx, 0, y1 - 1, W, 1, "rgba(0,0,0,0.22)"); // recessed bed joint in shadow
  }
}
function brickWindow(ctx, r, v) {
  const P = BRICK[v],
    x = 124,
    y = 132,
    w = 136,
    h = 238;
  if (P.lintel === "soldier") {
    castShadow(ctx, x - 16, y - 34, w + 32, 34, 0.2, 2, 3, 4);
    for (let i = 0; i < 9; i++) {
      const bw = (w + 32) / 9,
        c = jitter(P.b, r, 0.2);
      bar(ctx, x - 16 + i * bw + 1, y - 33, bw - 2, 32, mul(c, 0.96));
    }
  } else {
    castShadow(ctx, x - 18, y - 28, w + 36, 28, 0.35, 3, 5, 6);
    bar(ctx, x - 18, y - 28, w + 36, 28, P.stone);
    rect(
      ctx,
      x - 18,
      y - 28,
      w + 36,
      28,
      vgrad(ctx, y - 28, y, [
        [0, "rgba(255,255,255,0.06)"],
        [1, "rgba(0,0,0,0.1)"],
      ]),
    );
  }
  reveal(ctx, x, y, w, h, 10, mix(P.b, P.m, 0.3));
  sashWindow(ctx, r, x + 10, y + 10, w - 20, h - 10, {
    frame: P.frame,
    lites: P.lites,
    glass: { curtain: v === 2 ? [232, 226, 210] : null },
  });
  rect(
    ctx,
    x + 10,
    y + 10,
    w - 20,
    16,
    vgrad(ctx, y + 10, y + 26, [
      [0, "rgba(0,0,0,0.45)"],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  sill(ctx, r, x - 10, y + h, w + 20, P.sill, { top: 5, front: 11, streak: P.painted ? 0.08 : 0.14 });
}

// ----------------------------------------------------------------- wood clapboard
const WOOD = [
  { c: [236, 234, 226], trim: [250, 249, 244], sash: [250, 249, 244], lites: [3, 2] },
  { c: [118, 136, 148], trim: [244, 242, 234], sash: [244, 242, 234], lites: [1, 2] },
  {
    c: [226, 212, 164],
    trim: [250, 247, 236],
    sash: [250, 247, 236],
    lites: [3, 2],
    shutters: [34, 46, 40],
  },
  { c: [84, 98, 86], trim: [238, 234, 222], sash: [238, 234, 222], lites: [1, 1] },
];
function woodWall(ctx, r, v) {
  const P = WOOD[v],
    rows = 32,
    bh = H / rows;
  for (let k = 0; k < rows; k++) {
    const y0 = k * bh,
      c = jitter(P.c, r, 0.05);
    rect(
      ctx,
      0,
      y0,
      W,
      bh,
      vgrad(ctx, y0, y0 + bh, [
        [0, rgb(mul(c, 0.93))],
        [1, rgb(mul(c, 1.03))],
      ]),
    );
    for (let g = 0; g < 4; g++)
      rect(ctx, 0, y0 + 3 + r() * (bh - 5), W, 1, rgb(mul(c, 0.9 + r() * 0.15), 0.35));
    rect(
      ctx,
      0,
      y0,
      W,
      5,
      vgrad(ctx, y0, y0 + 5, [
        [0, "rgba(0,0,0,0.38)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    );
    rect(ctx, 0, y0 + bh - 2, W, 1, "rgba(255,255,255,0.14)");
    rect(ctx, 0, y0 + bh - 1, W, 1, "rgba(0,0,0,0.3)");
    const joints = 1 + (r() < 0.5 ? 1 : 0);
    for (let j = 0; j < joints; j++)
      wrapX(r() * W, 2, (xx) => {
        rect(ctx, xx, y0 + 1, 1, bh - 1, "rgba(0,0,0,0.3)");
        rect(ctx, xx + 1, y0 + 1, 1, bh - 1, "rgba(255,255,255,0.18)");
      });
  }
}
function woodWindow(ctx, r, v) {
  const P = WOOD[v],
    x = 128,
    y = 150,
    w = 128,
    h = 214,
    cw = 18;
  if (P.shutters)
    for (const sx of [x - cw - 62, x + w + cw + 2]) {
      castShadow(ctx, sx, y - 2, 60, h + 4, 0.4, 4, 6, 7);
      bar(ctx, sx, y - 2, 60, h + 4, P.shutters);
      for (let yy = y + 8; yy < y + h - 6; yy += 7) {
        rect(ctx, sx + 6, yy, 48, 4, rgb(mul(P.shutters, 1.25)));
        rect(ctx, sx + 6, yy + 4, 48, 2, rgb(mul(P.shutters, 0.6)));
      }
      bar(ctx, sx + 4, y + h / 2 - 3, 52, 6, P.shutters);
    }
  // casing + head with drip cap, sill and apron
  castShadow(ctx, x - cw, y - 30, w + 2 * cw, h + 30, 0.4, 4, 6, 8);
  bar(ctx, x - cw, y - 26, w + 2 * cw, h + 26, P.trim);
  bar(ctx, x - cw - 6, y - 34, w + 2 * cw + 12, 8, mul(P.trim, 1.02));
  rect(
    ctx,
    x - cw,
    y - 26,
    w + 2 * cw,
    6,
    vgrad(ctx, y - 26, y - 20, [
      [0, "rgba(0,0,0,0.3)"],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  rect(ctx, x - 2, y - 2, w + 4, h + 4, "rgba(0,0,0,0.35)");
  sashWindow(ctx, r, x, y, w, h, {
    frame: P.sash,
    lites: P.lites,
    fw: 5,
    stile: 6,
    muntin: 3,
    glass: { curtain: v === 0 ? [236, 232, 222] : null, warm: v === 2 ? 0.7 : 0 },
  });
  rect(
    ctx,
    x,
    y,
    w,
    12,
    vgrad(ctx, y, y + 12, [
      [0, "rgba(0,0,0,0.35)"],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  sill(ctx, r, x - cw - 8, y + h, w + 2 * cw + 16, P.trim, { top: 4, front: 7, streak: 0.04 });
  castShadow(ctx, x - cw + 4, y + h + 11, w + 2 * cw - 8, 14, 0.3, 3, 4, 5);
  bar(ctx, x - cw + 4, y + h + 11, w + 2 * cw - 8, 14, mul(P.trim, 0.97));
}

// ----------------------------------------------------------------- stucco / poured concrete
const STUCCO = [
  { c: [222, 208, 182], frame: [64, 54, 44] },
  { c: [170, 168, 162], frame: [44, 46, 48] },
  { c: [160, 158, 152], frame: [38, 40, 42] },
  { c: [204, 176, 152], frame: [236, 234, 228] },
];
function stuccoWall(ctx, r, v) {
  const P = STUCCO[v];
  rect(ctx, 0, 0, W, H, rgb(P.c));
  if (v === 1) {
    // plywood-formed concrete: 4 ft panels, tie holes on a 2 ft grid, story reveal
    for (let px = 0; px < 2; px++)
      for (let py = 0; py < 2; py++) rect(ctx, px * 192, py * 256, 192, 256, rgb(jitter(P.c, r, 0.07)));
    for (const xx of [0, 192]) {
      rect(ctx, xx, 0, 1, H, "rgba(0,0,0,0.18)");
      rect(ctx, xx + 1, 0, 1, H, "rgba(255,255,255,0.12)");
    }
    rect(ctx, 0, 256, W, 1, "rgba(0,0,0,0.18)");
    rect(ctx, 0, 257, W, 1, "rgba(255,255,255,0.12)");
    for (let tx = 48; tx < W; tx += 96)
      for (let ty = 64; ty < H; ty += 128) {
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath();
        ctx.arc(tx + 1, ty + 1, 6, 0, 7);
        ctx.fill();
        ctx.fillStyle = rgb(mul(P.c, 0.55));
        ctx.beginPath();
        ctx.arc(tx, ty, 5, 0, 7);
        ctx.fill();
        ctx.fillStyle = rgb(mul(P.c, 0.3));
        ctx.beginPath();
        ctx.arc(tx + 1, ty + 1, 2.5, 0, 7);
        ctx.fill();
      }
    rect(
      ctx,
      0,
      H - 4,
      W,
      4,
      vgrad(ctx, H - 4, H, [
        [0, rgb(mul(P.c, 0.8))],
        [1, rgb(mul(P.c, 0.45))],
      ]),
    );
    rect(
      ctx,
      0,
      0,
      W,
      4,
      vgrad(ctx, 0, 4, [
        [0, rgb(mul(P.c, 0.6))],
        [1, rgb(mul(P.c, 0.95))],
      ]),
    );
  } else if (v === 2) {
    // board-formed concrete
    const rows = 20,
      bh = H / rows;
    for (let k = 0; k < rows; k++) {
      const y0 = k * bh,
        c = jitter(P.c, r, 0.07);
      rect(ctx, 0, y0, W, bh, rgb(c));
      for (let g = 0; g < 7; g++) {
        const gy = y0 + r() * bh;
        rect(ctx, 0, gy, W, 1, rgb(mul(c, 0.86 + r() * 0.2), 0.45));
      }
      for (let j = 0; j < 2; j++)
        wrapX(r() * W, 2, (xx) => rect(ctx, xx, y0, 1, bh, "rgba(0,0,0,0.15)"));
      rect(ctx, 0, y0, W, 1, "rgba(255,255,255,0.16)");
      rect(ctx, 0, y0 + 1, W, 1, "rgba(0,0,0,0.16)");
    }
  }
}
function stuccoWindow(ctx, r, v) {
  const P = STUCCO[v];
  if (v === 0 || v === 3) {
    const x = 126,
      y = 140,
      w = 132,
      h = 226;
    if (v === 0) {
      castShadow(ctx, x - 12, y - 12, w + 24, h + 12, 0.3, 3, 5, 6);
      bar(ctx, x - 12, y - 12, w + 24, h + 12, mul(P.c, 1.06));
    }
    reveal(ctx, x, y, w, h, 14, P.c);
    if (v === 0) {
      // pair of casements
      const gx = x + 14,
        gy = y + 14,
        gw = w - 28,
        gh = h - 14;
      sashWindow(ctx, r, gx, gy, gw / 2 + 2, gh, {
        frame: P.frame,
        single: true,
        lites: [1, 1],
        fw: 5,
        stile: 5,
        glass: { warm: 0.4 },
      });
      sashWindow(ctx, r, gx + gw / 2 - 2, gy, gw / 2 + 2, gh, {
        frame: P.frame,
        single: true,
        lites: [1, 1],
        fw: 5,
        stile: 5,
        glass: { warm: 0.4 },
      });
    } else
      sashWindow(ctx, r, x + 14, y + 14, w - 28, h - 14, {
        frame: P.frame,
        lites: [1, 1],
        fw: 6,
        stile: 6,
      });
    rect(
      ctx,
      x + 14,
      y + 14,
      w - 28,
      18,
      vgrad(ctx, y + 14, y + 32, [
        [0, "rgba(0,0,0,0.5)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    );
    sill(ctx, r, x - 14, y + h, w + 28, mul(P.c, 1.02), { top: 6, front: 9, streak: 0.13 });
  } else {
    // concrete: deep punched opening, dark aluminum, transom, metal flashing sill
    const x = 104,
      y = 128,
      w = 176,
      h = 246;
    reveal(ctx, x, y, w, h, 18, P.c);
    const gx = x + 18,
      gy = y + 18,
      gw = w - 36,
      gh = h - 18;
    glass(ctx, r, gx, gy, gw, gh, { sky: [176, 196, 212], mirror: 0.45 });
    openings.push([gx + 6, gy + 6, gw - 12, 50], [gx + 6, gy + 62, gw / 2 - 9, gh - 68], [gx + gw / 2 + 3, gy + 62, gw / 2 - 9, gh - 68]);
    paneShade(ctx, gx, gy, gw, gh, 1.2);
    bar(ctx, gx, gy, gw, 6, P.frame);
    bar(ctx, gx, gy + gh - 6, gw, 6, P.frame);
    bar(ctx, gx, gy, 6, gh, P.frame);
    bar(ctx, gx + gw - 6, gy, 6, gh, P.frame);
    bar(ctx, gx, gy + 56, gw, 6, P.frame);
    bar(ctx, gx + gw / 2 - 3, gy + 56, 6, gh - 56, P.frame);
    rect(
      ctx,
      gx + 6,
      gy + 62,
      gw - 12,
      6,
      vgrad(ctx, gy + 62, gy + 68, [
        [0, "rgba(0,0,0,0.35)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    );
    rect(
      ctx,
      gx,
      gy,
      gw,
      20,
      vgrad(ctx, gy, gy + 20, [
        [0, "rgba(0,0,0,0.5)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    );
    sill(ctx, r, x - 4, y + h, w + 8, [150, 152, 154], { top: 3, front: 4, streak: 0.2 });
  }
}

// ----------------------------------------------------------------- stone
const STONE = [
  {
    c: [208, 198, 174],
    m: [186, 178, 160],
    frame: [40, 44, 42],
    lites: [1, 2],
    courses: [96, 112, 96, 112, 96],
  },
  {
    c: [152, 150, 148],
    m: [124, 122, 120],
    frame: [236, 234, 228],
    lites: [1, 1],
    courses: [128, 128, 128, 128],
    rock: true,
  },
  {
    c: [124, 80, 64],
    m: [104, 70, 58],
    frame: [30, 38, 34],
    lites: [1, 2],
    courses: [96, 112, 96, 112, 96],
    chamfer: true,
  },
  { c: [150, 140, 126], m: [196, 188, 172], frame: [240, 238, 232], lites: [3, 2], rubble: true },
];
function stoneWall(ctx, r, v) {
  const P = STONE[v];
  rect(ctx, 0, 0, W, H, rgb(P.m));
  if (P.rubble) {
    const rows = 8,
      rh = H / rows;
    for (let k = 0; k < rows; k++) {
      let x = r() * W;
      const end = x + W;
      while (x < end - 20) {
        const sw = Math.min(28 + r() * 56, end - x),
          c = mix(jitter(P.c, r, 0.35), r() < 0.3 ? [168, 130, 104] : [120, 124, 128], 0.35);
        const pts = [
          [3 + r() * 6, 4 + r() * 8],
          [sw - 3 - r() * 6, 3 + r() * 8],
          [sw - 2 - r() * 5, rh - 4 - r() * 8],
          [2 + r() * 6, rh - 3 - r() * 8],
        ];
        wrapX(x, sw, (xx) => {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.beginPath();
          pts.forEach(([a, b], i) =>
            (i ? ctx.lineTo : ctx.moveTo).call(ctx, xx + a + 2, k * rh + b + 3),
          );
          ctx.closePath();
          ctx.fill();
          const g = ctx.createLinearGradient(xx, k * rh, xx + sw * 0.6, k * rh + rh);
          g.addColorStop(0, rgb(mul(c, 1.15)));
          g.addColorStop(1, rgb(mul(c, 0.78)));
          ctx.fillStyle = g;
          ctx.beginPath();
          pts.forEach(([a, b], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, xx + a, k * rh + b));
          ctx.closePath();
          ctx.fill();
        });
        x += sw;
      }
    }
    return;
  }
  let y0 = 0;
  for (const ch of P.courses) {
    let x = r() * W;
    const end = x + W;
    while (x < end - 1) {
      let bw = [96, 128, 160, 192][(r() * 4) | 0];
      if (end - x - bw < 64) bw = end - x;
      const c = jitter(P.c, r, P.rock ? 0.12 : 0.1);
      wrapX(x, bw, (xx) => {
        const bx = xx + 1,
          by = y0 + 1,
          w = bw - 2,
          h = ch - 2;
        rect(ctx, bx, by, w, h, rgb(c));
        if (P.rock) {
          // pitched face: bulging centre, dark margins
          const g = ctx.createRadialGradient(
            bx + w * 0.4,
            by + h * 0.35,
            4,
            bx + w / 2,
            by + h / 2,
            Math.max(w, h) * 0.7,
          );
          g.addColorStop(0, "rgba(255,255,255,0.12)");
          g.addColorStop(0.7, "rgba(0,0,0,0.05)");
          g.addColorStop(1, "rgba(0,0,0,0.38)");
          rect(ctx, bx, by, w, h, g);
        } else
          rect(
            ctx,
            bx,
            by,
            w,
            h,
            vgrad(ctx, by, by + h, [
              [0, "rgba(255,255,255,0.06)"],
              [1, "rgba(0,0,0,0.06)"],
            ]),
          );
        const e = P.chamfer ? 4 : 2;
        rect(ctx, bx, by, w, e, rgb(mul(c, 1.16)));
        rect(ctx, bx, by, e, h, rgb(mul(c, 1.08)));
        rect(ctx, bx, by + h - e, w, e, rgb(mul(c, 0.66)));
        rect(ctx, bx + w - e, by, e, h, rgb(mul(c, 0.76)));
      });
      x += bw;
    }
    rect(ctx, 0, y0 + ch - 1, W, 1, "rgba(0,0,0,0.25)");
    y0 += ch;
  }
}
function stoneWindow(ctx, r, v) {
  const P = STONE[v],
    x = 128,
    y = 142,
    w = 128,
    h = 226;
  const lc = v === 3 ? [176, 172, 166] : mul(P.c, 1.03);
  if (v === 2) {
    // hooded lintel with a projecting cornice
    castShadow(ctx, x - 22, y - 44, w + 44, 44, 0.45, 4, 8, 8);
    bar(ctx, x - 18, y - 34, w + 36, 34, lc);
    bar(ctx, x - 24, y - 44, w + 48, 10, mul(lc, 1.08));
    rect(
      ctx,
      x - 18,
      y - 34,
      w + 36,
      8,
      vgrad(ctx, y - 34, y - 26, [
        [0, "rgba(0,0,0,0.45)"],
        [1, "rgba(0,0,0,0)"],
      ]),
    );
  } else {
    castShadow(ctx, x - 16, y - 30, w + 32, 30, 0.35, 3, 5, 6);
    bar(ctx, x - 16, y - 30, w + 32, 30, lc);
    if (v === 0) {
      // keystone
      ctx.fillStyle = rgb(mul(lc, 1.05));
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 12, y - 34);
      ctx.lineTo(x + w / 2 + 12, y - 34);
      ctx.lineTo(x + w / 2 + 8, y);
      ctx.lineTo(x + w / 2 - 8, y);
      ctx.closePath();
      ctx.fill();
      rect(ctx, x + w / 2 + 6, y - 34, 3, 34, "rgba(0,0,0,0.18)");
    }
  }
  reveal(ctx, x, y, w, h, 12, P.c);
  sashWindow(ctx, r, x + 12, y + 12, w - 24, h - 12, { frame: P.frame, lites: P.lites });
  rect(
    ctx,
    x + 12,
    y + 12,
    w - 24,
    18,
    vgrad(ctx, y + 12, y + 30, [
      [0, "rgba(0,0,0,0.5)"],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  sill(ctx, r, x - 14, y + h, w + 28, lc, { top: 6, front: 12, streak: 0.12 });
}

// ----------------------------------------------------------------- metal
const METAL = [
  { c: [104, 110, 116], frame: [34, 36, 38] },
  { c: [178, 182, 184], frame: [52, 58, 60] },
  { c: [198, 190, 172], frame: [40, 42, 44] },
  { c: [140, 74, 40], frame: [28, 28, 28] },
];
function metalWall(ctx, r, v) {
  const P = METAL[v];
  if (v === 0) {
    // standing seam zinc, 16 in pans
    for (let px = 0; px < W; px += 64) {
      const c = jitter(P.c, r, 0.05);
      rect(
        ctx,
        px,
        0,
        64,
        H,
        hgrad(ctx, px, px + 64, [
          [0, rgb(mul(c, 1.04))],
          [0.5, rgb(c)],
          [1, rgb(mul(c, 0.94))],
        ]),
      );
      for (let k = 0; k < 3; k++)
        rect(ctx, px + 8 + r() * 48, 0, 10 + r() * 14, H, `rgba(255,255,255,${0.02 + r() * 0.03})`);
    }
    for (let px = 0; px < W; px += 64)
      wrapX(px - 2, 5, (xx) => {
        rect(
          ctx,
          xx + 5,
          0,
          5,
          H,
          hgrad(ctx, xx + 5, xx + 10, [
            [0, "rgba(0,0,0,0.3)"],
            [1, "rgba(0,0,0,0)"],
          ]),
        );
        rect(ctx, xx, 0, 2, H, rgb(mul(P.c, 1.3)));
        rect(ctx, xx + 2, 0, 3, H, rgb(mul(P.c, 0.7)));
      });
  } else if (v === 1) {
    // corrugated galvanized, 36 corrugations per bay
    const img = ctx.createImageData(W, H),
      d = img.data,
      per = W / 36;
    for (let x = 0; x < W; x++) {
      const s = Math.sin((x / per) * Math.PI * 2),
        f = 0.82 + 0.22 * s + 0.12 * Math.max(0, Math.sin((x / per) * Math.PI * 2 + 1.1)) ** 8;
      for (let y = 0; y < H; y++) {
        const i = (y * W + x) * 4;
        d[i] = P.c[0] * f;
        d[i + 1] = P.c[1] * f;
        d[i + 2] = P.c[2] * f;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    rect(ctx, 0, H - 2, W, 2, "rgba(0,0,0,0.25)"); // sheet end lap
  } else {
    // ACM or weathering-steel panels with open reveals
    const cols = v === 2 ? 2 : 1,
      rows = v === 2 ? 2 : 3;
    for (let a = 0; a < cols; a++)
      for (let b = 0; b < rows; b++) {
        const px = (a * W) / cols,
          py = (b * H) / rows,
          c = jitter(P.c, r, v === 3 ? 0.14 : 0.04);
        const g = ctx.createLinearGradient(px, py, px + W / cols, py + H / rows);
        g.addColorStop(0, rgb(mul(c, 1.06)));
        g.addColorStop(1, rgb(mul(c, 0.93)));
        rect(ctx, px, py, W / cols, H / rows, g);
      }
    const jw = v === 2 ? 6 : 4,
      jc = v === 2 ? [52, 52, 54] : [30, 26, 24];
    for (let a = 0; a < cols; a++)
      wrapX((a * W) / cols - jw / 2, jw, (xx) => {
        rect(ctx, xx, 0, jw, H, rgb(jc));
        rect(ctx, xx + jw, 0, 3, H, "rgba(0,0,0,0.22)");
      });
    for (let b = 0; b < rows; b++) {
      const yy = (b * H) / rows;
      const draw = (y) => {
        rect(ctx, 0, y, W, jw, rgb(jc));
        rect(ctx, 0, y + jw, W, 3, "rgba(0,0,0,0.25)");
      };
      draw(yy - jw / 2);
      if (yy - jw / 2 < 0) draw(yy - jw / 2 + H);
    }
  }
}
function metalWindow(ctx, r, v) {
  const P = METAL[v],
    x = 96,
    y = 136,
    w = 192,
    h = 236;
  rect(ctx, x - 4, y - 4, w + 8, h + 8, "rgba(0,0,0,0.5)");
  castShadow(ctx, x - 8, y - 8, w + 16, 8, 0.4, 2, 4, 4);
  bar(ctx, x - 8, y - 8, w + 16, 8, mul(P.c, 1.1)); // head flashing
  const fc = P.frame;
  glass(ctx, r, x, y, w, h, { sky: v === 3 ? [190, 196, 200] : [172, 194, 214], mirror: 0.5 });
  if (v === 1) {
    // steel factory sash, 4 x 5 lites with a centre hopper
    const cols = 4,
      rows = 5,
      mb = 4;
    for (let c = 0; c < cols; c++)
      for (let k = 0; k < rows; k++)
        paneShade(ctx, x + (c * w) / cols, y + (k * h) / rows, w / cols, h / rows, 0.8);
    for (let c = 0; c < cols; c++)
      for (let k = 0; k < rows; k++) {
        if (k === 2 && (c === 1 || c === 2)) continue; // the hopper vent keeps its painted glass
        const l = x + (c ? (c * w) / cols + 2 : 8), r1 = x + (c < cols - 1 ? ((c + 1) * w) / cols - 2 : w - 8);
        const t = y + (k ? (k * h) / rows + 2 : 8), b1 = y + (k < rows - 1 ? ((k + 1) * h) / rows - 2 : h - 8);
        const vt = (c === 1 || c === 2) && k === 3 ? 2 : 0, vb = (c === 1 || c === 2) && k === 1 ? 2 : 0;
        openings.push([l, t + vt, r1 - l, b1 - t - vt - vb]);
      }
    for (let c = 1; c < cols; c++) bar(ctx, x + (c * w) / cols - mb / 2, y, mb, h, fc);
    for (let k = 1; k < rows; k++) bar(ctx, x, y + (k * h) / rows - mb / 2, w, mb, fc);
    bar(ctx, x + w / 4 - 3, y + (2 * h) / 5 - 3, w / 2 + 6, h / 5 + 6, mul(fc, 1.1));
    rect(ctx, x + w / 4 + 3, y + (2 * h) / 5 + 3, w / 2 - 6, 4, "rgba(0,0,0,0.3)");
  } else {
    paneShade(ctx, x, y, w, h, 1.1);
    for (const l of [x + 8, x + w / 2 + 4])
      for (const [t, b1] of v !== 0 ? [[y + 8, y + 62], [y + 70, y + h - 8]] : [[y + 8, y + h - 8]])
        openings.push([l, t, w / 2 - 12, b1 - t]);
    bar(ctx, x + w / 2 - 4, y, 8, h, fc);
    if (v !== 0) bar(ctx, x, y + 62, w, 8, fc);
  }
  bar(ctx, x, y, w, 8, fc);
  bar(ctx, x, y + h - 8, w, 8, fc);
  bar(ctx, x, y, 8, h, fc);
  bar(ctx, x + w - 8, y, 8, h, fc);
  rect(
    ctx,
    x + 8,
    y + 8,
    w - 16,
    10,
    vgrad(ctx, y + 8, y + 18, [
      [0, "rgba(0,0,0,0.4)"],
      [1, "rgba(0,0,0,0)"],
    ]),
  );
  sill(ctx, r, x - 8, y + h + 4, w + 16, v === 3 ? [70, 66, 62] : mul(P.c, 1.05), {
    top: 3,
    front: 5,
    streak: v === 3 ? 0.3 : 0.1,
  });
}

// ----------------------------------------------------------------- glass curtain wall
const GLASS = [
  { sky: [150, 196, 206], ins: [16, 34, 38], mull: [168, 174, 178], span: [58, 92, 98], mirror: 0.55 },
  { sky: [128, 136, 140], ins: [14, 16, 18], mull: [44, 46, 48], span: [34, 36, 38], mirror: 0.5 },
  {
    sky: [196, 210, 220],
    ins: [44, 46, 44],
    mull: [196, 198, 200],
    span: [118, 126, 130],
    mirror: 0.22,
    warm: 1,
  },
  {
    sky: [196, 214, 232],
    ins: [60, 70, 80],
    mull: [182, 186, 190],
    span: [150, 166, 180],
    mirror: 0.9,
  },
];
function glassWall(ctx, r, wr, v, blank) {
  const P = GLASS[v],
    span0 = 424,
    mw = 12; // spandrel from y=424 to the top of the next tile at y=+12
  const lites = [
    [0, 192],
    [192, 192],
  ];
  let clouds = walls.get("clouds" + v);
  if (!clouds) {
    clouds = noise(hash("cloud" + v), [
      [2, 3, 0.6],
      [6, 8, 0.3],
      [24, 32, 0.1],
    ]);
    walls.set("clouds" + v, clouds);
  }
  const drawLite = (x0, w0, y0, h0, vision, rr) => {
    if (vision)
      glass(ctx, rr, x0, y0, w0, h0, {
        sky: P.sky,
        inside: P.ins,
        mirror: P.mirror,
        warm: P.warm,
        blind: rr() < 0.5 ? rr() * 0.4 : 0,
        blindColor: [200, 198, 190],
      });
    else {
      rect(
        ctx,
        x0,
        y0,
        w0,
        h0,
        vgrad(ctx, y0, y0 + h0, [
          [0, rgb(mul(P.span, 1.12))],
          [1, rgb(mul(P.span, 0.9))],
        ]),
      );
      rect(
        ctx,
        x0,
        y0,
        w0,
        h0,
        hgrad(ctx, x0, x0 + w0, [
          [0, "rgba(255,255,255,0.08)"],
          [0.6, "rgba(255,255,255,0)"],
          [1, "rgba(0,0,0,0.06)"],
        ]),
      );
    }
  };
  // spandrel bands (wrap across the tile's bottom/top edge)
  for (const [x0, w0] of lites) {
    drawLite(x0, w0, span0, H - span0, false);
    drawLite(x0, w0, 0, mw, false);
  }
  for (const [x0, w0] of lites) {
    if (blank) drawLite(x0, w0, mw, span0 - mw, false);
    else {
      drawLite(x0, w0, mw, span0 - mw, true, wr);
      // interior ceiling with linear lights, visible through the top of the vision lite
      if (v !== 3) {
        rect(
          ctx,
          x0,
          mw,
          w0,
          24,
          `rgba(${P.warm ? "200,196,186" : "110,120,124"},${P.warm ? 0.4 : 0.14})`,
        );
        rect(ctx, x0, mw + 11, w0, 2, `rgba(255,250,235,${P.warm ? 0.75 : 0.25})`);
      }
    }
  }
  // cloud reflection across the whole tile (periodic, so it tiles)
  const img = ctx.getImageData(0, 0, W, H),
    d = img.data,
    cm = blank ? 0.5 : 1,
    sr = rng(hash("speck" + v));
  for (let p = 0, i = 0; p < W * H; p++, i += 4) {
    const c = Math.max(0, clouds[p] + 0.15) * 70 * P.mirror * cm + (sr() - 0.5) * 4;
    d[i] += c;
    d[i + 1] += c;
    d[i + 2] += c * 1.05;
  }
  ctx.putImageData(img, 0, 0);
  // frit band at the spandrel top and the slab edge shadow
  for (let fx = 2; fx < W; fx += 6)
    for (let fy = span0 + 4; fy < span0 + 22; fy += 6)
      rect(ctx, fx, fy, 3, 3, "rgba(240,240,236,0.22)");
  // mullions (half at each tile edge), transoms at the spandrel line
  const mull = (x) => {
    castShadow(ctx, x, 0, mw, H, 0.35, 4, 0, 6);
    rect(
      ctx,
      x,
      0,
      mw,
      H,
      hgrad(ctx, x, x + mw, [
        [0, rgb(mul(P.mull, 1.2))],
        [0.35, rgb(P.mull)],
        [1, rgb(mul(P.mull, 0.7))],
      ]),
    );
    rect(ctx, x + mw / 2 - 0.5, 0, 1, H, "rgba(0,0,0,0.25)");
  };
  for (const yy of [span0 - mw / 2, mw / 2 - mw / 2]) {
    castShadow(ctx, 0, yy, W, mw, 0.4, 0, 5, 6);
    rect(
      ctx,
      0,
      yy,
      W,
      mw,
      vgrad(ctx, yy, yy + mw, [
        [0, rgb(mul(P.mull, 1.2))],
        [0.4, rgb(P.mull)],
        [1, rgb(mul(P.mull, 0.68))],
      ]),
    );
  }
  rect(
    ctx,
    0,
    H - mw / 2,
    W,
    mw / 2,
    vgrad(ctx, H - mw / 2, H, [
      [0, rgb(mul(P.mull, 1.2))],
      [1, rgb(P.mull)],
    ]),
  );
  rect(
    ctx,
    0,
    0,
    W,
    mw / 2,
    vgrad(ctx, 0, mw / 2, [
      [0, rgb(P.mull)],
      [1, rgb(mul(P.mull, 0.68))],
    ]),
  );
  if (!blank) openings.push([mw / 2, mw, 192 - mw, span0 - mw * 1.5], [192 + mw / 2, mw, 192 - mw, span0 - mw * 1.5]);
  mull(192 - mw / 2);
  mull(-mw / 2);
  mull(W - mw / 2);
}

// ----------------------------------------------------------------- assembly
const GRIT = {
  brick: (v) => ({ mottle: 0.1, speckle: 0.12, streak: 0.05 }),
  wood: (v) => ({ mottle: 0.04, speckle: 0.05, streak: 0.02 }),
  stucco: (v) => ({
    mottle: v === 1 || v === 2 ? 0.12 : 0.08,
    speckle: 0.12,
    streak: v === 0 ? 0.04 : 0.09,
    salt: v === 1 ? 0.004 : 0,
  }),
  stone: (v) => ({
    mottle: 0.1,
    speckle: v === 1 ? 0.3 : 0.1,
    salt: v === 1 ? 0.06 : 0.004,
    streak: 0.06,
  }),
  metal: (v) => ({
    mottle: v === 3 ? 0.3 : 0.05,
    speckle: v === 3 ? 0.15 : 0.04,
    streak: v === 3 ? 0.1 : 0.03,
    tint: v === 3 ? [1.04, 0.98, 0.92] : null,
  }),
};
const walls = new Map();
function build(wall, win, kind) {
  return (ctx, r, wr, v, blank) => {
    const key = kind + v;
    let base = walls.get(key);
    if (!base) {
      // the bare wall is shared by the windowed and blank tiles
      base = makeCanvas();
      const b = base.getContext("2d");
      wall(b, r, v);
      grit(b, hash("grit:" + kind + v), GRIT[kind](v)); // grit before windows keeps glass and trim clean
      walls.set(key, base);
    }
    ctx.drawImage(base, 0, 0);
    if (!blank) {
      ctx.save();
      win(ctx, wr, v);
      ctx.restore();
    }
  };
}
const KINDS = {
  brick: build(brickWall, brickWindow, "brick"),
  wood: build(woodWall, woodWindow, "wood"),
  stucco: build(stuccoWall, stuccoWindow, "stucco"),
  stone: build(stoneWall, stoneWindow, "stone"),
  metal: build(metalWall, metalWindow, "metal"),
  glass: (ctx, r, wr, v, blank) => glassWall(ctx, r, wr, v, blank),
};
