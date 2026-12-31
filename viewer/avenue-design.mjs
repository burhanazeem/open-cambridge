import { shopColors, fittings, shopWindow, windowScene } from "./midway-fronts.mjs";
import { harvard } from "./avenue-harvard.mjs";
// Illustrative finishes and relief, in feet on a street-facing wall.
// Local x runs to the right. All y values are lower edges, z projects out.
import { northDesign } from "./avenue-north.mjs";
import { southDesign } from "./avenue-south.mjs";
import { displaySeed } from "./avenue-glass.mjs";
import { drawFront, measuredFronts } from "./measured-fronts.mjs";

const ivory = 0xeee5d7,
  stone = 0xc5b49d,
  iron = 0x252d30,
  bronze = 0x665242,
  green = 0x26483f;
const bands = [
  [0x263531, 0xffdf9b],
  [0x712f27, 0xffedce],
  [0x234458, 0xf6eecb],
  [0x303136, 0xffe9be],
  [0xd7d2bd, 0x2b3437],
];
function palette(label, i) {
  if (label === "1369 COFFEE HOUSE") return [0xfff5da, 0x252427];
  if (/Leader|Jersey/.test(label)) return [0xeee7d8, 0x822523];
  if (/Eastern/.test(label)) return [0x163864, 0xedce86];
  if (/CVS/.test(label)) return [0x173a33, 0xff5552];
  if (/TD Bank/.test(label)) return [0x098151, 0xffffff];
  if (/PHOENIX/.test(label)) return [0x1c2826, 0xffd77c];
  if (/SUPREME/.test(label)) return [0xf3ebe0, 0x224a87];
  if (/H MART|BLICK|CHIPOTLE/.test(label)) return [0xf3eddf, 0xbf3128];
  if (/target/.test(label)) return [0xbd1d2e, 0xffffff];
  if (/CHEAPO|FLORIST|DUNKIN/.test(label)) return [0x252a29, 0xffde98];
  if (/CANTAB/.test(label)) return [0x224731, 0xfcf2da];
  return bands[i % bands.length];
}

// Segmental arches and fanlights. Draw the soffit with short straight voussoirs.
function arch(box, cx, y, w, rise, z, depth, color) {
  const at = (t) => [cx + (t - 0.5) * w, y + rise * (1 - (2 * t - 1) ** 2)];
  const n = 10;
  for (let j = 0; j < n; j++) {
    const [a, b] = at(j / n),
      [c, d] = at((j + 1) / n);
    box(
      (a + c) / 2,
      (b + d) / 2 - 0.14,
      z,
      Math.hypot(c - a, d - b) + 0.025,
      0.28,
      depth,
      color,
      Math.atan2(d - b, c - a),
    );
  }
}

function storefront(f, pen, entryHeight, labels, style) {
  const { box, glass, sign } = pen,
    { w, row, fine } = f;
  const count = Math.min(labels.length, Math.max(1, Math.floor(w / 9)));
  const width = w / count;
  const leader = style === "leader",
    western = style === "western";
  const dowse = style === "dowse",
    essex = style === "essex";
  const top = entryHeight - (western ? 1.31 : dowse ? 1.36 : 0.33);
  const faceH = Math.min(leader ? 3.03 : 2.36, top * 0.241),
    display = top - faceH - 0.24;
  const trim = leader ? 0xded7c9 : western ? 0xcab99e : dowse ? 0xd9c6ad : essex ? 0x804432 : 0x3a3432;
  for (let j = 0; j < count; j++) {
    const cx = width * (j + 0.5),
      label = labels[j];
    const custom = f.front && f.X >= -1860 && f.X < 2340 && label;
    const [bg, fg] = custom && shopColors(label) || (western ? [0x1a2527, 0xf7f5e8] : palette(label, row + j));
    const frame = leader || western || essex ? iron : style === "station" ? green : bg;
    const pier = western ? 1.01 : dowse ? 1.03 : leader ? 1.25 : 0.66;
    const bayWidth = width - 2 * pier + 0.08;
    const cols = Math.max(2, Math.round(bayWidth / (western ? 4.15 : 5.8)));
    const door = j % 2 === 0 ? Math.floor((cols - 1) / 2) : Math.floor(cols / 2);
    const span = bayWidth / cols;
    box(cx, 0.33, 0.1, width - 0.05, top - 0.33, 0.32, trim);
    box(cx, 0.45, 0.28, bayWidth, display - 0.37, 0.17, frame);
    for (let k = 0; k < cols; k++) {
      const seed = displaySeed(label, (row * 0.3173 + j * 0.572 + k * 0.327) % 1);
      const mid = cx + span * (k - (cols - 1) / 2),
        entry = k === door;
      const sill = entry ? 0.48 : 1.28,
        z = entry ? 0.42 : 0.54;
      const [scene, id] = custom ? windowScene(label, entry, seed) : [entry ? 3 : 2, seed];
      glass(mid, sill, z, span - 0.23, display - sill - 0.09, scene, id);
      if (custom && fine && !entry) shopWindow(pen, label, mid, span, display, bg);
      box(mid - span / 2, 0.43, 0.55, 0.16, display - 0.38, 0.28, iron);
      if (!entry) box(mid, 0.46, 0.47, span - 0.1, 0.82, 0.28, frame);
      if (entry) {
        box(mid, 0.42, 0.57, span, 0.1, 0.36, stone);
        if (fine) {
          box(mid, 0.52, 0.56, 0.12, 7.36, 0.18, iron);
          for (const side of [-1, 1]) box(mid + side * 0.29, 3.21, 0.69, 0.066, 1.53, 0.13, 0xd5cbb5);
        }
      }
      if (fine || entry) box(mid, Math.min(display - 1.02, 8.03), 0.595, span, 0.14, 0.19, iron);
    }
    box(cx + bayWidth / 2, 0.43, 0.55, 0.18, display - 0.38, 0.28, iron);
    for (const s of [-1, 1]) {
      const a = cx + s * (width - pier) * 0.5;
      box(a, 0.41, 0.57, pier, entryHeight - 0.41, 1.16, trim);
      if (fine) {
        box(a, 0.45, 0.62, pier + 0.15, 0.94, 1.24, 0xa39b8a);
        box(a, display - 0.28, 0.66, pier + 0.21, 0.325, 1.32, stone);
      }
    }
    box(cx, display, 0.47, bayWidth, faceH + 0.2, 0.62, essex ? trim : bg);
    if (western) {
      box(cx, top - 0.2, 0.23, bayWidth, 1.35, 0.39, iron);
      arch(box, cx, top - 0.23, bayWidth, 1.07, 0.73, 0.77, iron);
      arch(box, cx, top + 0.05, bayWidth, 1.07, 0.87, 0.62, stone);
      for (let k = 1; k < 6; k++)
        box(cx + bayWidth * (k / 6 - 0.5), display - 0.98, 0.67, 0.11, 0.98, 0.22, bronze);
    }
    if (label) {
      const sw = Math.min(bayWidth - 0.2, (label.length * 0.76 + 2) * faceH * (leader ? 0.82 : 0.68));
      sign(cx, display + 0.12, 0.798, sw, faceH, label, bg, fg);
    }
    if (!western) box(cx, top - 0.14, 0.58, width, 0.27, 1.27, leader || dowse ? ivory : frame);
    if (dowse) {
      box(cx, top + 0.05, 0.55, width, 1.14, 1.13, 0xdac5ac);
      box(cx, entryHeight - 0.22, 0.91, width, 0.29, 1.82, ivory);
    }
    // Measured pieces laid over this wall leave no room for made-up lamps.
    if (custom && !measuredFronts(f).length) fittings(f, pen, label, cx, bayWidth, top, display, bg, fg, door);
    const awning = /CHEAPO|target|TAVERN|CANTAB|CAFFÈ|DOSA|VIALE|Life Alive/i.test(label);
    if (awning) {
      const cloth = label === "target" ? 0xb82729 : label.includes("CHEAPO") ? 0xdd952d : bg;
      box(cx, display - 0.17, 1.36, bayWidth, 0.21, 1.97, cloth);
      box(cx, display - 0.81, 2.29, bayWidth, 0.72, 0.13, cloth);
      if (fine && label.includes("CHEAPO"))
        for (let k = 0; k < 12; k++)
          box(cx + bayWidth * ((k + 0.5) / 12 - 0.5), display - 0.82, 2.37, bayWidth / 24, 0.72, 0.06, 0xad3429);
    }
    if (fine && style === "dowse")
      for (const a of [-0.32, 0, 0.32]) {
        const at = cx + a * bayWidth;
        box(at, top + 0.57, 1.86, 0.115, 0.115, 1.87, iron);
        box(at, top - 0.14, 2.74, 0.12, 0.76, 0.12, iron);
        box(at, top - 0.31, 2.74, 0.72, 0.26, 0.65, iron);
        box(at, top - 0.37, 2.74, 0.57, 0.08, 0.52, 0xffe0a8);
      }
  }
}

// The 675 Mass Ave reference shows three groups of six vertical panes per
// floor. Carry that rhythm around the corner, with continuous projecting fins.
function tower(f, pen, labels) {
  const { w, h, fine } = f,
    { box, glass } = pen;
  const sill = 14.6,
    base = 30,
    cap = 6.7;
  const groups = Math.max(1, Math.round(w / 30)),
    pitch = (w - 1.2) / groups;
  const floor = (h - base - cap) / 12;
  storefront(f, pen, sill, labels, "leader");
  box(w / 2, sill, 0.1, w, base - sill, 0.39, 0xcec7ba);
  for (let i = 0; i < groups; i++) {
    const x = 0.6 + i * pitch;
    for (let j = 0; j < 6; j++) {
      const step = pitch / 6,
        c = x + step * (j + 0.5);
      glass(c, sill + 2.12, 0.4, step - 0.23, 9.23, 4);
      box(x + j * step, sill + 1.64, 0.5, 0.14, 10.2, 0.21, iron);
      for (let k = 0; k < 12; k++) {
        const y = base + floor * k;
        glass(c, y + 1.31, 0.23, step - 0.91, floor - 2.24, 1);
        box(c, y + 0.08, 0.52, step - 0.84, 0.61, 0.29, 0x655d55);
        if (fine) box(c, y + 1.07, 0.72, step - 0.87, 0.23, 1.36, 0xc5bbaa);
      }
      box(x + j * step, base - 0.54, 0.73, 0.9, h - base - cap + 1, 1.41, 0xd5ccbd);
    }
  }
  for (let j = 0; j <= groups; j++) {
    const x = 0.6 + j * pitch;
    box(x, 0.41, 0.82, 1.49, h - cap, 1.69, 0xe2dcd0);
    box(x, base - 0.6, 1.28, 0.82, h - cap - base + 0.58, 1.11, 0xe9e5dc);
  }
  for (let k = 0; k <= 12; k++) {
    const y = base + k * floor;
    box(w / 2, y - 0.95, 0.71, w, 1.04, 1.36, 0xd4ccbf);
    box(w / 2, y + 0.66, 0.74, w, 0.61, 1.45, 0xd4ccbf);
  }
  box(w / 2, h - cap, 0.25, w, cap, 0.59, 0xd7d2c6);
  for (let i = 0; i < groups; i++) box(0.6 + pitch * (i + 0.5), h - cap + 1.14, 0.64, 1.47, 4.22, 0.28, 0x98968e);
  box(w / 2, h - 0.52, 0.45, w + 0.48, 0.52, 1.2, 0xbeb8ab);
}

function western(f, pen, labels) {
  const { box, glass } = pen,
    { w, h, fine } = f;
  // EX-3 in the 678 filing shows brick and louvres on the back,
  // with the lettered shop fascia returning on the Western Ave side only.
  if (!f.front && f.v < 0) {
    box(w / 2, 0.4, 0.13, w, h - 0.4, 0.32, 0x945445);
    for (let i = 0; i < 9; i++) {
      const lower = 16 + (i * (h - 19)) / 9;
      box(0.68 * w, lower, 0.44, 7.4, 5.1, 0.36, 0x252825);
      if (fine) for (let k = 0; k < 9; k++) box(0.68 * w, lower + 0.2 + k * 0.55, 0.73, 7.25, 0.17, 0.38, 0x464b48);
    }
    box(w - 0.66, 0.4, 0.43, 1.32, h - 0.4, 0.76, 0xd1c4ab);
    return;
  }
  const n = Math.max(1, Math.round(w / 16)),
    step = (w - 0.9) / n;
  const base = 13.9,
    story = (h - base - 2) / 9;
  const shops = Array(n).fill("");
  shops[f.front ? 0 : n - 1] = f.front ? labels[0] : "BLOCK ADVISORS";
  storefront(f, pen, base, shops, "western");
  for (let i = 0; i < n; i++) {
    const x = 0.45 + (i + 0.5) * step;
    const bw = step * 0.78;
    box(x, base + 0.9, 0.25, bw + 1, story * 2 - 0.4, 0.61, 0x765f51);
    for (let k = 0; k < 9; k++) {
      const y = base + k * story,
        bay = k < 2;
      const m = bay ? 3 : 2;
      const d = bay ? 0.91 : 0.33;
      box(x, y + 0.73, d - 0.18, bw, story - 0.99, 0.46, 0x343639);
      for (let j = 0; j < m; j++) {
        const a = x + bw * ((j + 0.5) / m - 0.5);
        glass(a, y + 1.17, d + 0.11, bw / m - 0.33, story - 2.23, 1);
        if (fine && k < 3) box(a, y + story - 3.31, d + 0.14, bw / m, 0.136, 0.18, bronze);
      }
      box(x, y - 0.84, d - 0.05, bw + 0.15, 1.72, 0.55, k === 2 ? stone : 0x876955);
      box(x, y + 0.81, d + 0.08, bw + 0.43, 0.29, 0.52, k < 3 ? ivory : 0xaa947e);
      if (fine && k !== 2)
        for (const r of [-1, 1]) {
          box(x + r * bw * 0.236, y - 0.55, d + 0.245, bw * 0.4, 1.03, 0.16, 0xa38e76);
          box(x + r * bw * 0.236, y - 0.42, d + 0.34, bw * 0.35, 0.77, 0.082, 0x7c604e);
        }
    }
    for (const r of [-1, 1]) box(x + r * (bw / 2 + 0.36), base, 0.62, 0.6, 2 * story + 0.28, 1.12, 0xd0bfa7);
    arch(box, x, base + 2 * story - 0.38, bw + 1.2, 1.07, 1.04, 0.68, ivory);
  }
  for (let i = 0; i <= n; i++) {
    const p = 0.45 + i * step;
    box(p, base, 0.56, 0.81, h - base, 1.26, 0xe2d2b9);
    for (let k = 0; k < 7; k++) box(p, 0.45 + k * 1.92, 0.72, 1.77, 1.86, 1.63, 0xd4c5af);
  }
  for (const y of [base, base + story * 2 + 0.7, base + story * 3, h - 1.3]) {
    box(w / 2, y, 0.64, w + 0.15, 0.46, 1.35, 0xad9376);
    box(w / 2, y + 0.38, 0.75, w + 0.37, 0.41, 1.75, ivory);
  }
}

function savings(f, pen) {
  const { w, h } = f,
    { box, column, glass, sign } = pen;
  const count = f.front ? 7 : Math.max(1, Math.round(w / 10.7));
  const pitch = w / count;
  for (let j = 0; j < 15; j++) box(w / 2, 1 + j * 2.36, 0.05, w, 0.083, 0.14, 0x9e9182);
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch;
    for (let k = 0; k < 3; k++) {
      const door = f.front && i === 3 && k === 0,
        y = k === 0 ? (door ? 0.48 : 4.1) : 18 + (k - 1) * 9.8;
      const width = door ? 8.5 : 6.6,
        height = k === 0 ? (door ? 14 : 10.5) : 6.87;
      box(x, y - 0.43, 0.16, width + 1.12, height + 0.86, 0.49, 0xc6bdae);
      glass(x, y, 0.46, width, height, door ? 3 : 1);
      box(x, y + height * 0.68, 0.57, width, 0.18, 0.13, bronze);
      box(x, y - 0.48, 0.56, width + 1.53, 0.42, 0.78, ivory);
    }
  }
  for (const y of [16.21, 35.38, h - 2.45, h - 0.92]) box(w / 2, y, 0.53, w + 0.2, 0.61, 1.44, 0xeee9dc);
  if (!f.front) return;
  for (let j = 2; j <= 5; j++) {
    const x = j * pitch;
    column(x, 1.75, 1.36, 2.73, 32.22, 0xe8dfcd);
    for (const [y, d, fat] of [
      [0.45, 1.32, 3.71],
      [1.77, 0.49, 3.33],
      [32.72, 0.45, 3.17],
      [33.18, 1.74, 3.64],
      [34.94, 0.43, 4.12],
    ])
      box(x, y, 1.42, fat, d, fat, ivory);
  }
  sign(w / 2, 36.47, 0.65, Math.min(w * 0.62, 41), 2.52, "SAVINGS BANK BUILDING", 0xe1dbce, 0x877e72);
}

// 765 occupies the northwest opening of the same footprint as 757. Render
// the rusticated arches on the actual corner planes, not over the coffee shop.
function fanlights(f, { box, glass, sign }, height, label) {
  const { w, fine } = f,
    stone = 0xb37655,
    leaf = 0x1c433b;
  const n = Math.max(1, Math.round(w / 12)),
    span = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * span,
      width = span * 0.815,
      rise = width * 0.41;
    box(x, 0.42, 0.24, span, height - 0.42, 0.56, stone);
    glass(x, 1.26, 0.62, width, 7.79, 6, 0.62);
    box(x, 0.4, 0.72, width + 1.24, 0.96, 0.85, 0xb3a693);
    box(x, 8.98, 0.68, width, 0.48, 0.42, leaf);
    for (const d of [-1, 1]) {
      box(x + (d * width) / 2, 1.35, 0.71, 0.24, 7.72, 0.27, 0x542e1c);
      box(x + d * width * 0.25, 1.42, 0.7, 0.127, 7.67, 0.18, 0x75412a);
    }
    box(x, 4, 0.67, width, 0.13, 0.21, 0x77432e);
    const slices = 16;
    for (let j = 0; j < slices; j++) {
      const a = ((j + 0.5) * Math.PI) / slices,
        dx = width * 0.5 * Math.cos(a),
        lift = rise * Math.sin(a);
      box(x + dx, 9.27, 0.61, (Math.sin(a) * Math.PI * width) / 2 / slices + 0.04, lift, 0.26, leaf);
      box(x + dx, 9 + lift, 0.76, (Math.PI * width * 0.51) / slices, 0.65, 0.72, 0x96553c, Math.PI / 2 - a);
      if (fine && j > 0 && j < slices - 1)
        box(x + dx * 0.69, 9.29 + lift * 0.69, 0.806, width * 0.154, 0.068, 0.061, 0xc4af82, a);
    }
    if (fine) {
      for (const d of [-1,1]) {
        const side = x+d*width*.54;
        box(side,8.62,.87,.84,.47,.62,0xa3583d);
        box(side,9.02,.88,1.01,.18,.74,0xe5b490);
        for(let j=0;j<7;j++)box(side,1.58+j*.96,.77,.64,.045,.13,0x694234);
      }
      box(x,8.74+rise,.94,.92,.9,.64,0xcd8562);
    }
    if (label && !i) sign(x, 6.36, 0.89, width * 0.91, 1.74, label, null, 0xfdf1d5);
  }
}

const tools = { storefront, arch, shopReturn };

// Only use a treatment on a return if it can run without an entrance
// or another copy of the street lettering.
const harvardRows = new Set([16721, 6931, 12181]);
const shopsWithReturns = new Set([
  "shop", "office", "strip", "farm", "garage", "market", "leader",
  "dowse", "essex", "station", "frieze",
]);
const returns = new Set([
  ...shopsWithReturns, "hall", "rogers", "institute", "masonry", "ymca", "post", "engine",
  "books", "ribbon", "lab", "college", "w11", "maseeh", "lee", "stratton", "exchange", "smith",
  "rice", "restaurant", "winebar", "porter", "henderson", "read", "coop",
  "cambridge-bank", "western", "savings", "panels",
]);

export function hasReturns(row, kind) {
  // Keep the custom corner entrance at Plympton intact.
  return row !== 16721 && returns.has(kind);
}

// Keep the base and upper courses in line with the street elevation.
// The side lights sit over a solid sill. A rear service bay has a higher
// sill and a deeper lintel. The widths are illustrative.
function shopReturn(f, pen, level, kind) {
  const { w, fine } = f, { box, glass } = pen;
  const rear = f.returnWall === "rear";
  const pitch = kind === "office" ? 8.7 : kind === "shop" ? 10.15 : 13.6;
  const count = Math.max(1, Math.round(w / pitch)), span = w / count;
  const width = span * (rear ? .57 : .76);
  const sill = level * (rear ? .34 : .16), high = level * .77 - sill;
  const trim = kind === "farm" ? green : kind === "office" ? bronze : iron;
  box(w / 2, .22, .19, w, .94, .43, stone);
  for (let i = 0; i < count; i++) {
    const x = span * (i + .5);
    box(x, sill - .23, .16, width + .53, high + .51, .41, trim);
    glass(x, sill, .39, width, high, 1);
    box(x, sill - .36, .34, width + .82, .26, .78, stone);
    box(x, sill, .44, .14, high, .18, trim);
    if (fine) box(x, sill + high * .73, .46, width, .13, .16, trim);
  }
  box(w / 2, level - .87, .18, w, .74, .46, trim);
  box(w / 2, level - .61, .37, w, .49, .85, ivory);
}

export function design(f, pen, study, shops) {
  // Measured fronts replace the made-up shop bays, and the upper floors too where those were measured.
  // One wall can hold several, side by side.
  const fronts = measuredFronts(f), measured = fronts.find(({ front }) => !front.add);
  for (const found of fronts) drawFront(f, pen, found);
  if (measured?.front.upper) {
    for (const found of fronts) if (found.front.upper) drawFront(f, pen, found, found.front.upper);
    return;
  }
  if (harvardRows.has(f.row) && harvard(f, pen, study, shops)) return;
  if (!measured && northDesign(f, pen, study, shops, tools) || !measured && southDesign(f, pen, study, shops, tools)) return;
  const { w, h, fine, front } = f,
    { box, glass, detailBox = box } = pen;
  const [, kind, , , lettering, stories] = study;
  const labels = front ? lettering.split("|") : kind === "leader" && f.v > 0 ? ["Leader Bank", ""] : [""];
  if (!measured && kind === "leader" && h > 150 && w > 60) return tower(f, pen, labels);
  if (!measured && kind === "western" && h > 90 && w > 32) return western(f, pen, labels);
  if (!measured && kind === "savings" && (front ? w > 70 : w >= 16 && h > 37)) return savings(f, pen);
  const cafe = f.row === 14536 && front && w > 22 && w < 28;
  const service = f.returnWall && shopsWithReturns.has(kind);
  const commercial = cafe || (shops && front) || service;
  const base = measured ? measured.front.base : commercial ? Math.min(14.16, h - 0.33) : 0.65;
  if (measured) {
    if (h - base < 5) return;
  } else if (service) {
    // At 1607 Mass Ave the low shop sits in front of a taller block.
    // Continue the upper floors on that block even with a strip frontage.
    const strip = (kind === "strip" && h < 26) || kind === "garage" || (kind === "farm" && h < 20);
    shopReturn(f, pen, strip ? Math.min(13.36, h - .49) : base, kind);
    if (strip) {
      if (h > 14.2) box(w / 2, h - .68, .42, w, .58, .86, stone);
      return;
    }
  } else if (cafe && f.X < 1805) fanlights(f, pen, base, "LIFE ALIVE");
  else if (cafe) {
    storefront(f, pen, base, ["1369 COFFEE HOUSE"], kind);
    for (const edge of [-1, 1]) {
      const x = w / 2 + edge * (w / 2 - 1.03);
      box(x, 1.81, 0.81, 1.83, 9.5, 0.77, 0xc28c4f);
      for (const y of [2.45, 9.21]) box(x, y, 1.17, 1.48, y > 8 ? 1.76 : 6.23, 0.21, 0xdda664);
      box(x, 0.43, 0.71, 2.02, 1.52, 1.18, stone);
      pen.column(w / 2 + edge * 8.45, 0.42, 2, 1.97, 1.67, 0x876149);
      pen.column(w / 2 + edge * 8.45, 2, 2, 2.06, 1.34, 0x516330);
    }
  } else if (commercial) storefront(f, pen, base, labels, kind);
  if (h - base < 5) return;
  if (kind === "frieze" && (front || h - base < 14)) {
    box(w / 2, base, 0.11, w, h - base, 0.3, 0xe5d5bb);
    const n = Math.round(w / 10);
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) * w) / n;
      box(x, base + 1, 0.34, w / n - 1.33, h - base - 2.73, 0.29, stone);
      box(x, base + 1.32, 0.51, w / n - 1.87, h - base - 3.32, 0.21, ivory);
    }
  } else {
    const levels = Math.min(
      Math.max(1, Math.floor((h - base) / 6.3)),
      Math.max(1, (stories || Math.round(h / 11.3)) - (commercial ? 1 : 0)),
    );
    const sh = (h - base - 1.25) / levels;
    const dowse = kind === "dowse" && front,
      essex = kind === "essex" && front;
    const n = dowse
      ? 8
      : essex
        ? 6
        : kind === "market" && !f.returnWall
          ? 2
          : Math.max(1, Math.round(w / (kind === "office" ? 8.7 : 10.15)));
    const bw = (w - 1.07) / n;
    if (dowse) {
      box(w * 0.8135, base, 0.08, w * 0.373, h - base, 0.23, 0x994734);
      if (fine) for (let m = base; m < h; m += 0.48) box(w * 0.314, m, 0.15, w * 0.617, 0.04, 0.12, 0x9d8f78);
    }
    for (let i = 0; i < n; i++) {
      const mid = 0.535 + (i + 0.5) * bw;
      const ww = bw * (essex ? 0.78 : kind === "market" ? 0.82 : kind === "office" ? 0.8 : dowse ? 0.46 : 0.57);
      for (let j = 0; j < levels; j++) {
        const y = base + j * sh + sh * 0.155,
          wh = sh * (essex ? 0.69 : 0.665);
        box(mid, y - 0.26, 0.24, ww + 0.54, wh + 0.52, 0.33, iron);
        glass(mid, y, 0.46, ww, wh, kind === "residence" ? 0 : 1);
        if (fine || essex || dowse) {
          const jamb = essex || dowse ? box : detailBox;
          for (const k of [-1, 1])
            jamb(
              mid + k * (ww * 0.5 + 0.18),
              y - 0.31,
              0.453,
              0.26,
              wh + 0.64,
              0.33,
              dowse || essex ? ivory : stone,
            );
          jamb(mid, y + wh * 0.5, 0.56, ww, 0.13, 0.16, dowse ? ivory : bronze);
          if (essex || ww > 7) for (const k of [-1, 1]) jamb(mid + k * ww * 0.306, y, 0.56, 0.2, wh, 0.17, iron);
        }
        for (const h0 of [y - 0.53, y + wh + 0.18]) box(mid, h0, 0.42, ww + 1.01, 0.36, 0.93, ivory);
        if (fine && front && f.X>=-1860 && f.X<2340 && !essex && !dowse && kind==="shop" && wh>4.5) {
          detailBox(mid,y-.66,.64,ww+1.17,.19,1.04,bronze);
          if(f.row%3===1){
            for(const s of [-1,1])detailBox(mid+s*ww*.17,y,.565,.072,wh,.14,iron);
            detailBox(mid,y+wh*.81,.56,ww,.104,.16,iron);
          }else if(f.row%3===2 && sh-wh>2.44) {
            arch(detailBox,mid,y+wh+.51,ww+.85,.69,.62,.46,0xb5805a);
            detailBox(mid,y+wh+.67,.78,.62,.74,.55,stone);
          }
        }
        if (essex) arch(box, mid, y + wh + 0.11, ww + 0.8, 1.24, 0.55, 0.81, ivory);
      }
      if (essex) {
        box(mid - bw * 0.5, base, 0.48, 1.32, h - base + 0.73, 0.97, 0xbd7156);
        box(mid - bw * 0.5, h + 0.73, 0.55, 1.72, 0.4, 1.31, ivory);
      }
    }
    if (essex) {
      box(w - 0.55, base, 0.48, 1.32, h - base + 0.73, 0.97, 0xbd7156);
      box(w - 0.55, h + 0.73, 0.55, 1.72, 0.4, 1.31, ivory);
    }
    if (kind === "station" && front) {
      box(w / 2, base, 0.57, w, 5.8, 0.9, green);
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * w) / 12;
        glass(a, base + 0.64, 1.06, w / 12 - 0.63, 4.67, 1);
        box(a, base + 2.87, 1.12, w / 12, 0.11, 0.12, green);
      }
    }
  }
  box(w / 2, h - 1.58, 0.32, w + 0.14, 0.43, 0.81, stone);
  box(w / 2, h - 0.96, 0.49, w + 0.47, 0.66, 1.36, ivory);
  if (fine && kind !== "office" && kind !== "residence")
    for (let i = 1; i < w / 1.73; i++) detailBox(1.73 * i, h - 2.1, 0.49, 0.59, 0.61, 0.88, ivory);
}
