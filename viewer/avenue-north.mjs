// Cambridge snapshot 2026-12-23. See walk/AVENUE-NORTH.md for the photo
// comparisons, the limits on shop locations and the illustrated roof heights.
// On the odd side of this stretch the numbers generally fall from left to right.
import { restaurant, wineBar, riceShops } from "./avenue-franks.mjs";

export const northCatalog = {
  // Harvard Square, the Yard and the Law School
  16726: ["389-6", "shop", 0x9c5040, 0, "ZINNIA|J.P. LICKS|1316", 5],
  16727: ["389-4", "college", 0x9d5d49, 0, "1324", 4],
  16730: ["357-6", "pavilion", 0xbdbcb5, 38, "1336", 3],
  7110: ["357-2", "smith", 0xb3b4b1, 0, "SMITH CAMPUS CENTER"],
  7269: ["318-29", "college", 0x984f3d, 0, "", 5],
  7399: ["318-25", "college", 0x9e5341, 0, "", 3],
  7623: ["318-20", "straus", 0x92483d, 0, "", 3],
  16981: ["357-5", "cambridge-bank", 0x974f40, 0, "CAMBRIDGE SAVINGS BANK", 4],
  16736: ["357-4", "read", 0x84776a, 39, "BLANK STREET|THE HARVARD SHOP", 3],
  16995: ["345-10", "coop", 0x874537, 53, "THE COOP", 3],
  7611: ["345-7", "office", 0xb9ae9f, 52, "1414", 4],
  16994: ["345-2", "shop", 0xa55843, 0, "OTTO|C’EST BON|PopUp Bagels", 3],
  8617: ["266-14", "college", 0xa05a48, 0, "", 3],
  9247: ["266-3", "college", 0x9d4c3c, 0, "1563", 4],
  9529: ["253-6", "college", 0xa05842, 0, "1595", 4],
  // Cambridge Common to Porter
  9640: ["243-2", "strip", 0x65453a, 0, "STOKED PIZZA CO."],
  10043: ["226-6", "college", 0xa05a45, 0, "1651", 5],
  9954: ["220-7", "strip", 0x9c563f, 16, "MONTROSE SPA"],
  10092: ["220-3", "shop", 0xb76247, 0, "Marathon Sports", 6],
  10249: ["212-7", "strip", 0x966856, 0, "HARVARD WINE COMPANY|RAMEN O’ BOWL"],
  16802: ["214-26", "shop", 0x995548, 0, "PAVEMENT COFFEEHOUSE", 3],
  10253: ["214-7", "strip", 0x915039, 18, "CAMBRIDGE COMMON|LIZARD LOUNGE"],
  16801: ["212-9", "strip", 0xcbb799, 0, "NAGOMI BENTO"],
  16804: ["196-20", "strip", 0x974c39, 16, "1674"],
  16805: ["196-19", "strip", 0x915446, 16, "SEASON TO TASTE"],
  16806: ["196-18", "strip", 0xb3795c, 16, "NIRVANA"],
  16807: ["196-17", "strip", 0xa46249, 16, "GIULIA"],
  10553: ["190-2", "strip", 0xab674e, 0, "CITY MARKET|1687|Made by Me"],
  16808: ["196-12", "strip", 0x945440, 17, "BARCELONA WINE BAR"],
  10673: ["196-3", "strip", 0xb99270, 0, "THE LUCKY PUP|Honeycomb Creamery|HARVARD HOUSE OF PIZZA"],
  10772: ["167-21", "strip", 0xddc8a4, 17, "CHANGSHO"],
  10968: ["167-2", "strip", 0x935741, 0, "POKE CITY|1724|1726|CHIVO TAQUERIA"],
  10945: ["173-7", "garage", 0x995343, 0, "JR’S AUTOMOTIVE"],
  11040: ["173-14", "transom", 0xb8af9f, 0, "UNIVERSITY WINE SHOP|WE THIEVES|WardMaps"],
  11126: ["167-1", "strip", 0xba795b, 0, "Simon’s Coffee Shop|Walgreens"],
  11113: ["160-26", "strip", 0x924f42, 0, "DEAR ANNIE|1739"],
  11379: ["153-2", "strip", 0xb27c58, 0, "GUITAR STOP|THE HALF SHELL|1766|1770"],
  11382: ["151-6", "strip", 0x9c674f, 0, "Clothware|NOMAD"],
  11568: ["137-11", "strip", 0xb29476, 17, "1780|1784|1786|1790|ONE ZO|CHARLIE’S BARBER SHOP|BAGELSAURUS"],
  11694: ["120-8", "shop", 0x99513c, 0, "1808|PAPER SOURCE|1812", 5],
  11802: ["112-8", "exchange", 0xcdb37d, 0, "LESLEY UNIVERSITY", 3],
  11891: ["112-4", "porter", 0x687675, 0, "Porter"],
  // The railroad to Rindge Avenue
  11967: ["110-12", "shop", 0x8f4836, 0, "1900", 3],
  16823: ["110-9", "strip", 0x94543b, 0, "1906"],
  12010: ["110-1", "shop", 0xe0d2b5, 0, "McCARTHY’S", 2],
  16829: ["99-3", "shop", 0x964b3e, 0, "1925|YUME WO KATARE|ONO POKEBAR", 4],
  12034: ["104-10", "office", 0x807c74, 0, "1924"],
  16827: ["101-10", "strip", 0x974c3a, 17, "1945|1939|1937|SUGAR & SPICE"],
  12084: ["104-2", "shop", 0x985643, 0, "1950", 3],
  12171: ["101-5", "shop", 0xa96451, 0, "1957|1953", 2],
  12181: ["100-2", "office", 0x847f74, 0, "1972", 4],
  17086: ["82-15", "strip", 0x976049, 0, "CSCA CAFÉ|1991"],
  12221: ["100-1", "shop", 0x994d38, 0, "2000|DOWN UNDER YOGA", 2],
  16831: ["95-1", "shop", 0xa55c44, 38, "2028|ANDY’S DINER|2036|2038", 3],
  12298: ["87-1", "strip", 0x95503c, 0, "2044|SHINE SQUARE PUB"],
  12501: ["74-28", "henderson", 0xb25e47, 0, "GUSTAZO|DRINKWATER’S|2067|GENERAL OPTICAL", 5],
  12347: ["87-2", "strip", 0xa8634e, 0, "2072"],
  12425: ["84-5", "strip", 0x9d5644, 0, "WASABI AT PORTER|2094|2096|2098"],
  16832: ["84-3", "strip", 0xa15843, 0, "CHINA FAIR"],
  // North Cambridge through the auto-service strip near Alewife Brook
  12607: ["77-5", "strip", 0xc7b8a1, 0, "2150|2154|2166|2168"],
  16834: ["77-4", "strip", 0xad7058, 0, "2180"],
  12992: ["57-8", "farm", 0xcec299, 0, "Pemberton Farms"],
  12928: ["56-7", "tile", 0x9f5640, 0, "2226|2230|2232|FOODLAND"],
  13096: ["54-19", "strip", 0xbc9779, 0, "CURIO SPICE CO.|URBAN HEARTH|2261|Nüssli 118|SPINDLER CONFECTIONS"],
  13145: ["53-10", "strip", 0xaa604a, 0, "2284|2286|2288"],
  13202: ["53-5", "rice", 0xe9e5db, 0, "2298|2300|RASPBERRY BERET|MOMMA’S GROCERY + WINE"],
  13270: ["43-11", "restaurant", 0x8c4737, 0, "FRANK’S STEAK HOUSE"],
  16838: ["43-7", "winebar", 0x9a4d3d, 0, "Zusammen"],
  13361: ["39-21", "strip", 0xaf6a50, 0, "2335|2331|2329|2327|BIG DIG RECORDS|2323"],
  16840: ["40-4", "strip", 0x9f5e43, 16, "2360"],
  13435: ["40-3", "strip", 0xe1d0b2, 0, "GREEK CORNER"],
  16842: ["37-1", "shop", 0xc9ae8d, 0, "QING DAO GARDEN|2384|Joe Sent Me", 3],
  13559: ["28-2", "shop", 0xd3c8aa, 0, "2400|2404", 2],
  13580: ["28-1", "strip", 0xa75541, 0, "2408|CAMBRIDGE HOUSE OF PIZZA"],
  13645: ["21-22", "strip", 0xb3765d, 0, "2449|2447|SIMPLE FARE"],
  13658: ["15-43", "strip", 0x9f5842, 0, "NORTON LIQUOR"],
  3267: ["11-33", "garage", 0x995f4a, 0, "2485"],
  13715: ["22-5", "office", 0xac5945, 0, "2500", 3],
  13808: ["11-30", "strip", 0xc2b9a9, 16, "2501"],
  13874: ["10-14", "garage", 0xa16750, 0, "JACK’S GAS"],
  13875: ["14-4", "strip", 0xa9624b, 0, "CITY PAINT & SUPPLY"],
  13883: ["14-2", "garage", 0xbcb8a7, 0, "2578"],
  13950: ["6-7", "garage", 0xa25b44, 0, "Mobil"],
};

const stone = 0xe5dac5,
  iron = 0x283339,
  bronze = 0x645044,
  gold = 0xe3bf77;
const grille = 0x4f6264,
  green = 0x235047,
  crimson = 0x872732;

// All dimensions here are illustrative feet in the host wall's local frame.
// Use the shared glazing, sign atlas and trim batches even for unique buildings.
function lintel(pen, x, y, w, color = stone) {
  pen.box(x, y, 0.4, w, 0.32, 0.84, color);
  pen.box(x, y + 0.31, 0.64, w + 0.14, 0.18, 1.2, color);
}

function sash(pen, x, y, w, h, smallPanes, trim = stone) {
  const { box, glass } = pen;
  box(x, y - 0.23, 0.13, w + 0.48, h + 0.46, 0.34, trim);
  glass(x, y, 0.36, w, h, 1);
  box(x, y + h * 0.48, 0.43, w, 0.16, 0.14, trim);
  if (smallPanes) {
    for (const offset of [-0.25, 0, 0.25]) box(x + w * offset, y, 0.41, 0.065, h, 0.11, trim);
    for (const offset of [0.25, 0.75]) box(x, y + h * offset, 0.41, w, 0.065, 0.11, trim);
  }
  box(x, y - 0.32, 0.46, w + 0.78, 0.29, 0.66, stone);
}

function college(f, pen, label, floors, arch) {
  const { w, h, fine } = f,
    { box, glass, sign } = pen;
  const n = Math.max(3, 2 * Math.floor(w / 23) + 1),
    bw = w / n;
  const dh = (h - 2) / floors;
  lintel(pen, w / 2, h - 1.2, w);
  lintel(pen, w / 2, 1.25, w);
  for (let i = 0; i < n; i++) {
    const x = bw * (i + 0.5);
    for (let k = 0; k < floors; k++) {
      if (i === (n - 1) / 2 && k === 0) {
        const door = Math.min(bw * 0.67, 6.4),
          high = Math.min(dh - 0.85, 9.05);
        box(x, 0.42, 0.16, door + 1.41, high, 0.58, stone);
        glass(x, 0.52, 0.52, door, high - 0.7, 3);
        arch(box, x, high + 0.43, door + 1.38, 1.07, 0.46, 0.94, stone);
        if (label) sign(x, high - 1.48, 0.69, door * 0.85, 1.32, label, iron, gold);
      } else sash(pen, x, k * dh + dh * 0.24, bw * 0.43, dh * 0.57, fine);
    }
  }
  if (fine) for (let x = 0.6; x < w; x += 1.55) box(x, h - 1.7, 0.58, 0.51, 0.51, 0.83, stone);
}

function coop(f, pen, label, arch) {
  const { w, h } = f,
    { box, glass, sign } = pen;
  const mid = w / 2,
    base = h * 0.36,
    bay = w / 5;
  // Two central columns and square outer piers, below a small iron balcony.
  for (let i = 0; i < 5; i++) {
    const x = (i + 0.5) * bay;
    glass(x, 0.48, 0.31, bay - 0.74, base - 0.77, i === 2 ? 3 : 2);
    if (i === 0 || i === 4) box(x, base * 0.68, 0.5, bay, base * 0.32, 0.28, 0x894637);
    for (let k = 0; k < 2; k++) sash(pen, x, base + h * (0.077 + k * 0.235), bay * 0.48, h * 0.132, true);
  }
  for (const frac of [-0.3, -0.1, 0.1, 0.3]) {
    const x = mid + w * frac;
    box(x, 0.55, 1.05, bay * 0.23, base - 0.55, 1.69, stone);
    for (const y of [0.4, base - 0.66]) box(x, y, 1.06, bay * 0.32, 0.69, 2.1, stone);
    if (Math.abs(frac) < 0.2)
      for (let j = -1; j <= 1; j++) box(x + j * 0.34, 1.1, 1.93, 0.09, base - 1.85, 0.09, 0xbdb3a1);
  }
  box(mid, base, 0.63, w, 2.5, 1.38, stone);
  lintel(pen, mid, base + 2.4, w);
  sign(mid, base - 3.42, 2.48, Math.min(w * 0.24, 10), 2.94, label, crimson, stone);
  const by = base + 0.064 * h;
  box(mid, by, 1.52, bay * 1.12, 0.38, 2.78, iron);
  box(mid, by + 2.31, 2.77, bay * 1.12, 0.13, 0.19, iron);
  for (let k = -5; k <= 5; k++) box(mid + k * bay * 0.1, by + 0.37, 2.77, 0.091, 2, 0.13, iron);
  arch(box, mid, base + h * 0.22, bay * 0.82, 0.9, 0.63, 0.87, stone);
  const cap = h * 0.834,
    pitch = h * 0.123,
    run = w * 0.343;
  lintel(pen, mid, cap, w);
  // A stepped stone infill stays below the sloping rake moulding.
  for (let i = -15; i <= 15; i++)
    box(mid + (i * run) / 16, cap + 0.45, 0.21, run / 16 + 0.02, pitch * (1 - Math.abs(i) / 16), 0.46, stone);
  for (const s of [-1, 1])
    box(
      mid + (s * run) / 2,
      cap + 0.26 + pitch / 2,
      0.67,
      Math.hypot(pitch, run),
      0.52,
      1.22,
      stone,
      -s * Math.atan2(pitch, run),
    );
  const y = cap + pitch * 0.49;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    box(
      mid + 1.68 * Math.cos(a),
      y + 1.68 * Math.sin(a) - 0.1,
      0.59,
      0.71,
      0.21,
      0.23,
      bronze,
      a + Math.PI / 2,
    );
  }
  box(mid - 0.43, y + 0.16, 0.72, 1.21, 0.15, 0.11, iron, -0.58);
  box(mid + 0.48, y - 0.085, 0.73, 1.04, 0.16, 0.16, iron);
}

function smith(f, pen, pavilion, label) {
  const { box, glass, sign } = pen,
    { w, h } = f;
  const n = Math.max(3, Math.round(w / (pavilion ? 5.5 : 4.4))),
    bw = w / n;
  const base = Math.min(24, h * 0.64),
    rows = pavilion ? 1 : Math.max(2, Math.round((h - base) / 12));
  const sh = (h - base - 1) / rows;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * bw;
    for (let k = 0; k < 2; k++) glass(x, (k * base) / 2 + 0.52, 0.3, bw - 0.2, base / 2 - 0.62, k ? 4 : 3);
    for (let k = 0; k < rows; k++) {
      const y = base + k * sh,
        dark = i % 4 === 1;
      glass(x, y + 0.61, 0.36, bw - 0.32, sh - 1, dark ? 4 : 1);
      box(x, y + 0.6, 0.49, bw, dark ? sh * 0.27 : sh * 0.12, 0.29, dark ? 0x5a5550 : 0xaab4b4);
      if (dark) box(x, y + 0.6 + sh * 0.27, 0.56, bw, 0.21, 0.17, 0xa44240);
    }
    box(i * bw, 0.41, 0.56, 0.23, h - 0.41, 0.63, 0xcacac3);
    if (pavilion) box(i * bw, base, 0.89, 0.48, h - base, 1.79, 0xc8c4be);
  }
  for (let k = 0; k <= rows; k++) box(w / 2, base + k * sh, 0.55, w, 0.65, 1.1, 0xc2bfb9);
  box(w / 2, base / 2, 0.55, w, 0.32, 0.93, stone);
  if (label) sign(w / 2, base * 0.5 - 2.64, 0.91, Math.min(w * 0.75, 32), 2.56, label, iron, stone);
}

// A pale Art Deco shop block. The tall display windows mark the middle
// register. The entrance surround and fins distinguish it from the side runs.
function exchange(f, pen, label) {
  const { box, glass, sign } = pen,
    { w, h } = f;
  const n = Math.max(2, Math.round(w / 19)),
    bw = w / n,
    entry = Math.floor(n * 0.63);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * bw;
    box(i * bw, 0.56, 0.61, 1.52, h - 0.55, 1.08, 0xc6ab77);
    for (let k = 0; k < 3; k++) {
      const y = h * [0.04, 0.377, 0.747][k],
        height = h * [0.24, 0.285, 0.149][k];
      box(x, y - 0.42, 0.18, bw * 0.82, height + 0.88, 0.36, 0x6b5942);
      glass(x, y, 0.44, bw * 0.79, height, k ? 1 : 2);
      box(x, y, 0.62, 0.29, height, 0.33, iron);
      if (k !== 2) box(x, y + height * 0.73, 0.61, bw * 0.79, 0.19, 0.32, iron);
      if (!k) box(x, y - 0.57, 0.51, bw * 0.87, 0.51, 1.32, 0x766049);
    }
    box(x, h * 0.31, 0.53, bw - 0.87, h * 0.048, 0.88, 0xb2a17e);
  }
  if (!label) return;
  const x = (entry + 0.5) * bw;
  box(x, 0.41, 1.13, bw * 1.23, h * 0.423, 2.08, 0xcebea2);
  lintel(pen, x, h * 0.422, bw * 1.26);
  for (const k of [-1, 1]) {
    box(x + bw * k * 0.5, h * 0.434, 1.02, 1.78, h * 0.565, 2, 0xd4c09b);
    box(x + bw * k * 0.5, h - 0.84, 1.12, 2.09, 1.1, 2.62, stone);
  }
  for (let k = -2; k <= 2; k++) {
    box(x + k * bw * 0.15, h * 0.444, 0.99, bw * 0.035, h * 0.52, 1.03, 0xceb17c);
    box(x + k * bw * 0.15, h * 0.716, 0.91, bw * 0.11, h * 0.184, 0.38, 0x864337);
  }
  glass(x, 0.58, 2.24, bw * 0.58, h * 0.202, 3);
  box(x, 0.53, 2.46, 0.24, h * 0.21, 0.25, 0x803838);
  sign(x, h * 0.22, 2.42, bw * 0.96, h * 0.057, label, iron, stone);
  for (let j = -3; j <= 3; j++) {
    box(x + j * bw * 0.118, h * 0.305, 4.4, bw * 0.128, 0.24, 5, 0x91aba2, 0, -j * 0.07);
    box(x + j * bw * 0.118, h * 0.31, 4.4, 0.142, 0.32, 5.2, grille, 0, -j * 0.07);
  }
}

function henderson(f, pen, labels, helpers) {
  const { w, h, fine } = f,
    { box } = pen;
  const bays = Math.max(4, Math.round(w / 25)),
    bw = w / bays;
  const base = 14.3,
    sh = (h - base - 1.63) / 4;
  const tenants = Array(bays).fill("");
  labels.forEach((label, i) => {
    tenants[Math.floor(((i + 0.5) * bays) / labels.length)] = label;
  });
  helpers.storefront(f, pen, base, tenants, "shop");
  for (let i = 0; i < bays; i++) {
    const x = bw * (i + 0.5);
    box(i * bw, 0.4, 0.37, 0.95, h - 0.6, 0.83, 0x9c4e3c);
    box(x, base - 4.38, 1.91, bw - 1.13, 0.28, 3, i === 1 ? 0xc5944b : green);
    box(x, base - 4.98, 3.35, bw - 1.13, 0.64, 0.15, i === 1 ? 0xc5944b : green);
    for (let j = -1; j <= 1; j++) {
      const a = x + j * bw * 0.286;
      for (let k = 0; k < 4; k++) {
        const y = base + k * sh + 1.58;
        sash(pen, a, y, bw * 0.2, sh * 0.68, false, iron);
        box(a, y, 0.48, 0.132, sh * 0.68, 0.17, iron);
        if (k === 3 || fine)
          helpers.arch(box, a, y + sh * 0.68, bw * 0.218, k === 3 ? 1.41 : 0.51, 0.43, 0.58, 0x73352c);
      }
    }
    if (fine) box(x, h - 1.83, 0.27, bw - 0.7, 0.52, 0.66, 0x8c3e32);
  }
  box(w / 2, h - 0.81, 0.48, w, 0.7, 1.04, 0x874231);
}

function station(f, pen, label) {
  // This is the older concrete envelope behind the plaza. The separate
  // entrance pavilions and the public art are in avenue-subway.mjs.
  const { box, glass, sign } = pen, { w, h } = f;
  const n = Math.max(2, Math.round(w / 6.4)), bw = w / n;
  const door = label && w > 23 && h > 13 ? Math.floor(n * 0.72) : -1;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * bw;
    box(x, 0.41, 0.18, bw - 0.08, h - 0.65, 0.31, j % 3 ? 0xb6b2a6 : 0xaaa79f);
    for (let y = 8.4; y < h; y += 7.42)
      box(x, y, 0.34, bw, 0.071, 0.05, 0x76766c);
    if (j === door) {
      box(x, 0.4, 0.48, bw, 9.11, 0.43, grille);
      for (const side of [-1, 1]) {
        const t = x + side * bw * 0.22;
        box(t, 0.44, 0.72, bw * 0.43, 7.46, 0.21, 0x252829);
        glass(t, 3.16, 0.85, bw * 0.28, 3.9, 4);
      }
      sign(x, 7.96, 0.77, bw * 0.96, 0.73, "PORTER", 0xb32329, 0xfff6ed);
      sign(x, 7.21, 0.87, bw * 0.96, 0.73, "ELEVATOR", 0xeee7d8, 0x212126);
    } else if (door > 0 && door - j > 0 && door - j < 4) {
      glass(x, 3.61, 0.43, bw - 0.16, 2.56, 4);
      for (const y of [3.48, 6.16]) box(x, y, 0.49, bw, 0.16, 0.29, grille);
    }
    if (f.fine)
      for (let y = 10; y < h - 0.56; y += 7.42)
        for (const side of [-1, 1])
          box(x + side * bw * 0.38, y, 0.36, 0.09, 0.09, 0.06, grille);
  }
  box(w / 2, h - 0.37, 0.31, w, 0.36, 0.64, 0x8e8a83);
}

function service(f, pen, label) {
  const { box, glass, sign } = pen,
    { w, h } = f;
  const bays = Math.max(1, Math.floor(w / 12)),
    bw = w / bays,
    base = h - 3.46;
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * bw;
    box(x, 0.38, 0.21, bw - 1.3, base - 0.4, 0.46, 0xaea393);
    for (let t = 1; t <= 5; t++) box(x, 0.4 + ((base - 0.61) * t) / 6, 0.49, bw - 1.33, 0.076, 0.163, bronze);
    for (let k = -1; k <= 1; k++) glass(x + k * bw * 0.28, base * 0.57, 0.53, bw * 0.259, base * 0.26, 4);
  }
  box(w / 2, base, 0.31, w, 2.96, 0.88, 0xede7da);
  sign(w / 2, base + 0.24, 0.83, Math.min(w - 1, 21), 2.43, label, 0xede7da, 0x264364);
}

function garden(f, pen, labels, storefront) {
  // The City view documents the two sign colors from an oblique angle.
  // Keep lettering on the wall and show the backs of the projecting blades.
  const { w, h } = f,
    { box } = pen;
  const shopPen = {
    ...pen,
    sign(x, y, z, sw, sh, name, bg, fg) {
      const color = name === "Joe Sent Me" ? 0xa95a2c : name === "QING DAO GARDEN" ? 0x116650 : null;
      if (color) {
        box(x + sw * 0.41, y - 0.56, 2.09, 0.19, sh + 0.4, 3.54, color);
        box(x + sw * 0.41, y + sh - 0.09, 2.12, 0.17, 0.17, 3.98, iron);
        box(x + sw * 0.41, y - 0.58, 2.09, 0.18, 0.13, 3.59, iron);
      }
      pen.sign(x, y, z + 0.015, sw, sh, name, color || bg, color ? stone : fg);
    },
  };
  const base = 13;
  storefront(f, shopPen, base, labels, "shop");
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 2; k++)
      sash(pen, ((i + 0.5) * w) / 6, base + ((k + 0.16) * (h - base)) / 2, w / 13, (h - base) * 0.29, f.fine);
  lintel(pen, w / 2, h - 0.49, w);
  for (const i of [0, 1]) {
    const x = ((i + 0.5) * w) / 3;
    box(x, 9.18, 1.79, w / 3 - 1.24, 0.16, 2.72, crimson);
    box(x, 8.48, 3.09, w / 3 - 1.24, 0.77, 0.16, crimson);
  }
}

function shopsNorth(f, pen, study, storefront) {
  const [, kind, color, , text] = study,
    { box } = pen,
    { w, h } = f;
  const labels = text.split("|"),
    farm = kind === "farm",
    tile = kind === "tile",
    transom = kind === "transom";
  const eave = Math.min(h - 0.49, transom ? 12.6 : 13.36),
    bw = w / labels.length;
  // Match the observed fascia colors without changing the global shop palette.
  const styles = {
    FOODLAND: [0xe5c640, 0x382416],
    "Pemberton Farms": [green, gold],
    "GREEK CORNER": [0x224778, stone],
    WardMaps: [0xede4cd, 0x342f32],
    "NORTON LIQUOR": [crimson, stone],
    BAGELSAURUS: [0xf1e4c5, iron],
    "Simon’s Coffee Shop": [green, stone],
  };
  const shopPen = {
    ...pen,
    sign(x, y, z, sw, sh, name, bg, fg) {
      if (farm) return;
      const [base, type] = styles[name] || [bg, fg];
      pen.sign(x, y, z + 0.032, sw, sh, name, base, type);
    },
  };
  storefront(f, shopPen, eave, labels, "shop");
  if (h - eave > 0.83) {
    box(w / 2, eave, 0.21, w, h - eave, 0.53, color);
    lintel(pen, w / 2, h - 0.46, w);
  }
  for (let i = 0; i < labels.length; i++) {
    const x = (i + 0.5) * bw;
    const name = labels[i];
    if (transom) {
      box(x, eave - 3.87, 0.68, bw - 0.92, 1.25, 0.28, 0xdbc590);
      for (let j = -14; j <= 14; j++)
        box(x + (j * (bw - 1.1)) / 29, eave - 3.91, 0.89, 0.095, 1.31, 0.15, bronze);
      box(x, eave - 3.2, 0.89, bw - 1, 0.12, 0.12, bronze);
    }
    if (farm || tile || transom || h - eave > 1.25)
      box(i * bw + 0.43, 0.41, 0.74, 1.04, h - 0.4, 1.04, farm ? stone : color);
    if (
      /SPICE|CREAMERY|COFFEE|GIULIA|COMMON|RAMEN|BARCELONA|BAGELSAURUS|GREEK|MARKET|TASTE/i.test(name)
    ) {
      const awning = /GREEK/.test(name) ? 0x264568 : i % 2 ? crimson : green;
      box(x, eave - 3.23, 1.7, bw - 1, 0.22, 2.61, awning);
      box(x, eave - 3.94, 2.96, bw - 1, 0.75, 0.15, awning);
      box(x, eave - 4, 2.99, bw - 1, 0.11, 0.19, stone);
    }
  }
  if (farm || tile) {
    const finish = farm ? 0x385864 : 0x944f38;
    box(w / 2, eave - 0.46, 1.18, w, 0.39, 2.36, finish);
    if (farm) box(w / 2, eave - 2.9, 0.86, w - 1.21, 2.38, 0.11, green);
    if (farm) pen.sign(w / 2, eave - 2.83, 0.97, Math.min(w - 0.96, 25), 2.17, text, green, gold);
    if (f.fine) for (let x = 0.81; x < w; x += 1.65) box(x, eave - 0.39, 1.38, 0.14, 0.28, 2.28, finish);
  }
}

function straus(f, pen) {
  const { w, h, fine } = f,
    { box } = pen;
  // The Yard entrances face the court. Keep the avenue side residential.
  const n = Math.max(3, Math.round(w / 9.6)),
    bay = (w - 1) / n,
    story = (h - 1.2) / 3;
  for (let j = 0; j < n; j++) {
    const x = 0.5 + (j + 0.5) * bay;
    for (let k = 0; k < 3; k++) {
      const y = story * (k + 0.274);
      if (j % 6 === 2 || j % 6 === 3) {
        for (const d of [-1, 1]) sash(pen, x + d * bay * 0.162, y, bay * 0.281, story * 0.538, fine);
      } else sash(pen, x, y, bay * 0.416, story * 0.538, fine);
      box(x, y + story * 0.538 + 0.22, 0.38, bay * 0.58, 0.36, 0.42, 0xa15543);
    }
  }
  box(w / 2, 0.39, 0.31, w, 0.89, 0.64, 0xb7a991);
  for (const y of [story, story * 2]) box(w / 2, y, 0.19, w, 0.25, 0.61, 0x783e31);
  lintel(pen, w / 2, h - 0.51, w);
  if (fine) for (let x = 0.81; x < w; x += 1.65) box(x, h - 0.94, 0.46, 0.44, 0.43, 0.57, stone);
}

function readBlock(f, pen, labels, storefront) {
  const { w, h } = f,
    { box } = pen;
  const n = Math.max(2, Math.round(w / 8.3)),
    bw = w / n,
    base = 14;
  storefront(f, pen, base, labels.length ? labels : Array(Math.max(1, Math.round(w / 17))).fill(""), "shop");
  for (let i = 0; i < n; i++) {
    const x = bw * (i + 0.5);
    for (let k = 0; k < 2; k++) {
      const y = base + (h - base) * (0.098 + k * 0.467),
        wh = (h - base) * (k ? 0.23 : 0.298);
      box(x, y - 0.72, 0.09, bw * 0.74, wh + 1.63, 0.24, 0x5d5248);
      sash(pen, x, y, bw * 0.57, wh, false, 0xbca98c);
      box(x, y + wh + 0.46, 0.33, bw * 0.78, 0.36, 0.86, 0xcbaf8c);
    }
    for (const y of [base, base + (h - base) * 0.467]) {
      box(i * bw + 0.29, y, 0.26, 0.55, (h - base) * 0.467, 0.72, 0x9f8a73);
      box(i * bw + 0.29, y + (h - base) * 0.467 - 0.56, 0.43, 0.9, 0.37, 0.92, 0xb7a482);
    }
  }
  for (const y of [base, base + (h - base) * 0.467, h - 1.2]) {
    box(w / 2, y, 0.55, w, 0.36, 1.15, 0x554b41);
    box(w / 2, y + 0.33, 0.72, w, 0.26, 1.46, 0xb09f88);
  }
}

function cambridgeBank(f, pen, label, helpers) {
  const { w, h } = f,
    { box, glass, sign } = pen;
  const bw = w / 5,
    base = h * 0.29,
    step = h * 0.208;
  box(w / 2, 0.39, 0.15, w, base, 0.41, 0xbda991);
  for (let i = 0; i < 5; i++) {
    const x = bw * (i + 0.5);
    glass(x, i === 2 ? 0.53 : 1.47, 0.48, bw * 0.792, base - 3.1, i === 2 ? 3 : 4);
    box(x, base * 0.65, 0.6, bw * 0.8, 0.23, 0.33, iron);
    box(x, 1.46, 0.6, 0.26, base - 3.2, 0.33, iron);
    for (let k = 0; k < 3; k++) {
      const y = base + step * (k + 0.2);
      sash(pen, x, y, bw * 0.56, step * 0.63, true, 0xdcc5a2);
      box(x, y + step * 0.63 + 0.42, 0.45, bw * 0.67, 0.61, 0.93, 0xc1a481);
      box(x, y + step * 0.63 + 0.46, 0.85, 0.71, 0.78, 0.31, stone);
    }
  }
  for (const x of [0.56, w - 0.56]) {
    box(x, base, 0.36, 0.98, 3 * step, 0.83, 0xd2b597);
    for (let i = 0; i < 13; i++) box(x, base + (i * step * 3) / 13, 0.57, 1.69, 1.09, 0.68, 0xc8ae89);
  }
  for (const x of [2 * bw, 3 * bw]) box(x, base, 0.64, 1.16, step * 3, 1.28, 0xd1b695);
  for (const y of [base, base + step * 3]) lintel(pen, w / 2, y, w);
  const top = base + 3 * step,
    run = bw * 0.78;
  for (const s of [-1, 1])
    box(
      w / 2 + s * run * 0.5,
      top + 1.46,
      0.91,
      Math.hypot(run, 3),
      0.55,
      1.87,
      stone,
      -s * Math.atan2(3, run),
    );
  helpers.arch(box, w / 2, top - 0.99, bw * 0.58, 1.5, 0.64, 0.83, stone);
  // The City photograph shows open rails, bare red letters and a clock
  // above the middle bay. Its fixed digits reproduce that pictured moment.
  const width = w * 0.965;
  for (let j = -4; j <= 4; j++) {
    const x = w / 2 + (j * width) / 8;
    box(x, h - 0.26, -0.91, 0.19, 8.67, 0.22, iron);
    box(x, h - 0.13, -0.92, 0.68, 0.51, 0.83, stone);
  }
  for (const y of [h + 3.2, h + 7.41]) box(w / 2, y, -0.95, width, 0.18, 0.23, iron);
  sign(w / 2, h + 0.62, -0.68, w * 1.08, 9.5, label, null, 0xb51f1e);
  box(w / 2, h + 8.26, -1.05, 10.57, 4.87, 1.28, 0x181817);
  sign(w / 2, h + 7.34, -0.37, 10.33, 6.33, "10:20", null, 0xff8d2d);
}

export function northDesign(f, pen, study, shops, helpers) {
  const kind = study[1],
    label = shops ? study[4] : "";
  if (!northCatalog[f.row]) return false;
  if (kind === "rice" || kind === "winebar") {
    if (f.front && shops && f.w > 50) (kind === "rice" ? riceShops : wineBar)(f, pen);
    return true;
  }
  if (kind === "restaurant") {
    restaurant(f, pen, shops);
    return true;
  }
  if (kind === "read" && f.h > 26) {
    readBlock(f, pen, shops ? label.split("|") : [], helpers.storefront);
    return true;
  }
  if (kind === "straus" && f.h > 26) {
    straus(f, pen);
    return true;
  }
  if (!f.front) return false;
  const { w, h } = f;
  if (kind === "exchange" && h > 29) exchange(f, pen, label);
  else if (kind === "smith" || kind === "pavilion") smith(f, pen, kind === "pavilion", label);
  else if (kind === "porter") station(f, pen, label);
  else if (!shops) return false;
  else if (kind === "cambridge-bank" && w > 27 && h > 35) cambridgeBank(f, pen, label, helpers);
  else if (kind === "coop" && w > 24 && h > 34) coop(f, pen, label, helpers.arch);
  else if (kind === "college" && w > 18 && h > 23) college(f, pen, label, study[5], helpers.arch);
  else if (kind === "henderson" && w > 73 && h > 41) henderson(f, pen, label.split("|"), helpers);
  else if (kind === "garage") service(f, pen, label);
  else if (f.row === 16842 && h > 25) garden(f, pen, label.split("|"), helpers.storefront);
  else if (["strip", "farm", "tile", "transom"].includes(kind)) shopsNorth(f, pen, study, helpers.storefront);
  else return false;
  return true;
}
