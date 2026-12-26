// Illustrated finishes for existing December 2026 street studies only.
// The recorded business names select a window display, never a new tenant.
const cream = 0xf0dfbb,
  brass = 0xc39a57,
  iron = 0x20282a,
  red = 0xab3625,
  navy = 0x213c73;
const colors = [
  [/PLOUGH|CANTAB|CELLAR/i, 0x173a32, 0xf2cc79],
  [/DANA HILL|DUMPLING|SINGH|HONG KONG/i, 0x9e3025, 0xffe2a3],
  [/MASS AVE DINER|Bartley/i, 0x203554, 0xfff1ce],
  [/Pammy|WAYPOINT|SAKANA/i, 0xebe1ce, 0x273a3a],
  [/Zinneken|JEWELER|TIBET|SEVEN STARS/i, 0x4a3029, 0xeac98b],
  [/TANJORE|PILL HARDWARE|TAVERN|ASMARA/i, 0x782f27, 0xffebc7],
  [/KUNG FU|DUNKIN|PIZZA/i, 0xebe4d7, 0xae3925],
];
export function shopColors(label) {
  return colors.find(([match]) => match.test(label))?.slice(1);
}
export function windowScene(label, entry, seed) {
  const style =
    /PLOUGH|CANTAB|CELLAR|SINGH|TAVERN|WAYPOINT|SAKANA|Pammy|DUMPLING|TANJORE|SUSHI|ASMARA|HONG KONG/i.test(label)
      ? 3
      : /DINER|COFFEE|Zinneken|TEA|dado|TATTE|Bartley/i.test(label)
        ? 2
        : /HARDWARE|JEWELER|DANA HILL/i.test(label)
          ? 0
          : /TIBET|ATTIC|MARKET|SEVEN STARS/i.test(label)
            ? 1
            : null;
  if (style === null) return [entry ? 3 : 2, seed];
  return [entry ? 7 : 6, (style + seed * 0.98) / 4];
}
// Short courses form a rolled fabric canopy. The folds descend toward
// the street, with dark tie rods and a shallow hanging hem.
function canopy(box, x, y, w, c, stripe) {
  const depth = 2.48;
  for (let j = 0; j < 7; j++) {
    const a = j / 7;
    box(x, y - 0.14 - 1.33 * a * a, 0.74 + depth * a, w, 0.22 + 0.29 * a, 0.45, c);
  }
  box(x, y - 1.65, 2.99, w, 0.76, 0.14, c);
  if (stripe) {
    const count = Math.floor(w / 1.6);
    for (let i = 0; i < count; i++)
      box(x + w * ((i + 0.5) / count - 0.5), y - 1.65, 3.08, 0.36, 0.76, 0.055, stripe);
  }
  for (const s of [-1, 1]) box(x + s * (w / 2 - 0.26), y - 1.54, 1.81, 0.085, 0.1, 2.36, iron);
}
export function fittings(f, pen, label, x, w, top, display, bg, fg, door) {
  if (!f.fine || !label || w < 8 || display < 7.8) return;
  const { box } = pen;
  const pub = /PLOUGH|CANTAB|CELLAR|TAVERN/i.test(label);
  const diner = /DINER|Bartley/i.test(label);
  const food = /SUSHI|TANJORE|WAYPOINT|SAKANA|SINGH|ASMARA|DUMPLING|Pammy/i.test(label);
  const book = /SEVEN STARS|PILL HARDWARE|JEWELER/i.test(label);
  const tea = /TEA|COFFEE|Zinneken|dado/i.test(label);
  const border = book || pub ? brass : fg;
  for (const y of [display + 0.035, top - 0.19]) box(x, y, 0.839, w - 0.12, 0.065, 0.105, border);
  // Fascia standoffs, paired downlights and narrow return moldings.
  for (const s of [-1, 1]) {
    const edge = x + s * (w / 2 - 0.28);
    box(edge, 0.54, 0.78, 0.145, display - 0.52, 0.21, bg);
    box(edge, display + 0.03, 0.82, 0.105, top - display - 0.17, 0.12, border);
    box(edge, 0.46, 0.79, 0.47, 0.59, 0.46, iron);
    if (w >= 12) {
      const at = x + s * w * 0.311;
      box(at, top - 0.08, 1.35, 0.085, 0.13, 1.68, iron);
      box(at, top - 0.42, 2.11, 0.1, 0.43, 0.1, iron);
      box(at, top - 0.55, 2.11, 0.59, 0.24, 0.48, iron);
      box(at, top - 0.61, 2.11, 0.47, 0.072, 0.4, cream);
    }
  }
  if (display > 9.45 && (diner || /Pammy|Zinneken|TANJORE|WAYPOINT|DUMPLING|PILL HARDWARE/i.test(label)))
    canopy(
      box,
      x,
      display,
      w - 0.33,
      diner ? iron : /Pammy/i.test(label) ? 0x647368 : bg,
      /Zinneken|Bartley|PILL/i.test(label) ? cream : null,
    );
  if (pub || food || tea || book) {
    // Framed menu or notice in the window beside the door, not across it.
    const at = x + (door === 0 ? 1 : -1) * (w * 0.5 - 1.44);
    box(at, 3.02, 0.76, 1.53, 2.19, 0.098, book ? iron : brass);
    box(at, 3.13, 0.831, 1.33, 1.97, 0.053, pub ? 0x1b302a : cream);
    for (let i = 0; i < 8; i++)
      box(
        at,
        3.39 + 0.189 * i,
        0.869,
        i % 3 === 0 ? 0.62 : 0.99,
        i === 7 ? 0.084 : 0.029,
        0.028,
        pub ? cream : iron,
      );
  }
}
export function shopWindow(pen, label, x, w, top, bg) {
  if (w < 2.8 || top < 7.4) return;
  const { box } = pen;
  const pub = /PLOUGH|CANTAB|CELLAR|TAVERN/i.test(label);
  const diner = /DINER|Bartley/i.test(label);
  const bottles = /DANA HILL/.test(label);
  const books = /SEVEN STARS/.test(label);
  const jewelry = /JEWELER/.test(label);
  if (pub || diner) {
    const height = pub ? 2.5 : 1.4;
    box(x, 1.17, 0.68, w - 0.14, height, 0.14, pub ? bg : 0x912f22);
    box(x, 1.34, 0.76, w - 0.59, height - 0.35, 0.07, pub ? 0x112b27 : 0xd9cbb0);
    box(x, 1.51, 0.815, w - 0.92, height - 0.69, 0.061, pub ? bg : 0xaa3829);
    box(x, 1.17 + height, 0.78, w - 0.11, 0.115, 0.37, brass);
    if (pub) for (const t of [-1, 0, 1]) box(x + t * w * 0.25, 3.65, 0.6, 0.082, top - 3.74, 0.13, bg);
  }
  if (bottles || books || jewelry) {
    const count = Math.max(3, Math.floor((w - 0.48) / (jewelry ? 1.2 : books ? 0.54 : 0.49)));
    const palette = [0x625135, 0x405a42, 0x642b26, 0xb27842, 0x333c47];
    for (let j = 0; j < (jewelry ? 1 : 2); j++) {
      const y = 1.37 + j * 1.07;
      box(x, y, 0.67, w - 0.23, 0.11, 0.245, brass);
      for (let k = 0; k < count; k++) {
        const xx = x + ((k + 0.5) / count - 0.5) * (w - 0.54),
          c = palette[(k * 3 + j) % 5];
        if (jewelry) {
          box(xx, y + 0.13, 0.69, 0.62, 0.74, 0.18, 0xd8d4c9);
          for (const s of [-1, 1]) box(xx + s * 0.123, y + 0.35, 0.81, 0.055, 0.5, 0.05, brass, s * -0.49);
        } else {
          const h = books ? 0.72 + 0.09 * (k % 3) : 0.55;
          box(xx, y + 0.11, 0.68, books ? 0.41 : 0.25, h, 0.18, c);
          if (bottles) box(xx, y + 0.66, 0.68, 0.098, 0.27, 0.11, c);
          box(xx, y + 0.31, 0.789, books ? 0.29 : 0.21, books ? 0.088 : 0.21, 0.048, cream);
        }
      }
    }
  }
}

// The McDonough stores. See the Commission's 2023 awards slides 102 and
// 105–107. Use a high blade projecting from the parapet, readable both ways.
export function mcdonough(f, p) {
  const { w, h, fine } = f,
    { box, sign } = p;
  if (w < 55 || h < 13) return;
  const stone = 0xd6cbb9,
    shadow = 0x998b78;
  box(w / 2, h - 3.03, 0.75, w, 3.04, 0.98, stone);
  for (const [y, d, c] of [
    [h - 3.23, 1.69, shadow],
    [h - 3.02, 1.86, cream],
    [h - 2.73, 1.64, stone],
    [h - 0.34, 1.7, cream],
  ]) {
    box(w / 2, y, 0.88, w, 0.22, d, c);
  }
  for (let j = 0; j <= 6; j++) {
    const at = 0.72 + (j * (w - 1.44)) / 6;
    if (j % 2 === 0) box(at, 0.37, 0.8, 0.96, h - 3.71, 1.58, j <= 2 ? navy : j <= 4 ? iron : 0x254134);
    box(at, h - 2.52, 1.24, 1.11, 2.12, 0.49, shadow);
    box(at, h - 2.42, 1.39, 0.87, 1.91, 0.31, stone);
    if (j % 2 === 0) continue;
    box(at, h - 0.47, 1.04, 6.22, 0.82, 1.32, stone);
    for (const s of [-1, 1]) box(at + s * 1.59, h + 0.49, 1.01, 3.29, 0.29, 1.59, cream, -s * 0.182);
    if (fine)
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        box(
          at + 1.01 * Math.cos(a),
          h - 1.33 + 0.91 * Math.sin(a),
          1.62,
          0.29,
          0.45,
          0.34,
          k % 2 ? cream : 0xb6aa98,
          a + 0.28,
        );
      }
  }
  const x = w * 0.607,
    y = h - 6.9;
  for (const height of [y + 0.58, y + 5.52]) box(x, height, 2.53, 0.24, 0.26, 4.7, iron);
  // The outer border leans toward the street and curls around the foot.
  // Turn a local elevation through 90 degrees to build the sloping rail.
  box(x, y + 0.12, 5.12, 0.69, 10.73, 1.96, cream);
  box(x, y + 0.23, 5.12, 0.75, 10.34, 1.88, red);
  box(x, y + 0.18, 6.71, 0.66, 10.88, 0.56, cream, 0.148, Math.PI / 2);
  box(x, y + 0.24, 6.71, 0.54, 10.73, 0.62, cream, 0.148, Math.PI / 2);
  box(x, y + 10.49, 6.81, 1.46, 0.48, 0.58, cream, 0.05, Math.PI / 2);
  for (let k = 0; k < 7; k++) {
    const a = ((k + 0.5) * Math.PI) / 7;
    box(
      x,
      y + 0.82 - 0.96 * Math.sin(a),
      5.08 + 0.93 * Math.cos(a),
      0.48,
      0.29,
      0.65,
      cream,
      Math.PI / 2 - a,
      Math.PI / 2,
    );
  }
  box(x, y + 7.29, 4.22, 0.85, 2.32, 5.94, 0xc73b1f);
  for (const s of [-1, 1]) {
    const turn = (s * Math.PI) / 2;
    sign(x + s * 0.438, y + 7.36, 4.22, 5.73, 2.18, "BOTTLED", 0xbf371b, 0xfff9dc, turn);
    for (const [i, l] of [..."LIQUORS"].entries())
      sign(x + s * 0.391, y + 5.95 - i * 0.934, 5.12, 1.46, 0.893, l, 0xaa321c, 0xfff9dc, turn);
    if (fine)
      for (let j = 0; j < 29; j++)
        for (const side of [-1, 1]) {
          const at = y + 0.59 + j * 0.351,
            z = 5.986 + j * 0.052 + side * 0.129;
          box(x + s * 0.316, at, z, 0.099, 0.163, 0.164, 0x9a6739);
          box(x + s * 0.374, at + 0.016, z, 0.09, 0.129, 0.128, 0xfff4b1);
        }
  }
}
