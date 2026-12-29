import { mcdonough } from "./midway-fronts.mjs";
import { garage } from "./avenue-garage.mjs";
import { religiousCenter, leeBuilding, bosworth } from "./avenue-campus.mjs";
// Street studies from the river to Plympton Street. See walk/AVENUE-SOUTH.md.
// [December 2026 BldgID, treatment, finish, fallback feet, text, floors]
// The wall frame comes from avenue.mjs. Dimensions below are illustrated feet.
export const southCatalog = {
  3741: ["728-1", "maseeh", 0x974c41, 0, "", 6],
  3800: ["708-1", "w11", 0xd9cdad, 14.5, "", 1],
  17066: ["668-1", "institute", 0xd7cbbc, 72, "", 4],
  17065: ["668-5", "institute", 0xd7cbbc, 73, "", 4],
  17064: ["668-7", "rogers", 0xefe6d4, 0, "MASSACHVSETTS INSTITVTE OF TECHNOLOGY|WILLIAM BARTON ROGERS FOVNDER", 4],
  17174: ["999-5043", "institute", 0xd7cbbc, 73, "", 4],
  17062: ["668-9", "lee", 0xe3dac8, 74, "", 4],
  17061: ["668-33", "institute", 0xd8cfbb, 71, "", 4],
  17060: ["668-35", "institute", 0xd8cfbb, 72, "", 4],
  3922: ["708-18", "stratton", 0xbdb6a6, 0, "", 5],
  16573: ["708-5", "ribbon", 0xcabbaa, 0, "", 4],
  4069: ["703-1", "shop", 0x965340, 0, "134"],
  14052: ["673-1", "lab", 0x88a4a6, 0, "SALONIKI", 4],
  16580: ["688-4", "shop", 0xa96049, 29, "", 2],
  14015: ["673-2", "shop", 0x8e5042, 0, "211", 3],
  4216: ["688-2", "lab", 0x8baaaa, 0, "Flour Bakery|Social Wines|220", 4],
  4341: ["669-9", "shop", 0xa0523b, 0, "CAMBRIDGE BICYCLE|BEANTOWN TAQUERIA|CAMBRIDGE PIZZA", 3],
  14060: ["669-6", "masonry", 0x8c5042, 0, "", 5],
  17509: ["669-5", "shop", 0xad714d, 0, "275"],
  4286: ["688-1", "ribbon", 0x738183, 0, "", 7],
  16847: ["662-9", "masonry", 0x944839, 63, "", 5],
  16925: ["669-1", "corner", 0xede3cb, 0, "MIRACLE OF SCIENCE|MIDDLESEX|THE SMOOT STANDARD", 1],
  14048: ["662-2", "lab", 0x919fa4, 0, "ROXY’S ARCADE|VERVEINE|PAGU", 5],
  16854: ["650-8", "masonry", 0xa55541, 0, "", 4],
  14081: ["662-1", "masonry", 0xa95240, 0, "", 5],
  14103: ["644-7", "engine", 0xac5036, 0, "", 2],
  14126: ["644-6", "masonry", 0xb5694a, 0, "", 2],
  14166: ["632-2", "shop", 0xab6f51, 0, "NEW CITY MICROCREAMERY|DESI DHABA", 1],

  4955: ["575-4", "post", 0xd5ccbd, 0, "UNITED STATES POST OFFICE", 2],
  5030: ["517-38", "hall", 0xcac0ae, 0, "", 3],
  16604: ["575-2", "masonry", 0x955448, 0, "", 3],
  4990: ["575-1", "ymca", 0x974b3a, 0, "Y", 5],
  5040: ["506-37", "masonry", 0x9a5643, 0, "", 2],
  16607: ["539-20", "masonry", 0x874831, 0, "", 4],
  5056: ["539-16", "masonry", 0xac755b, 0, "", 3],
  5129: ["501-31", "ribbon", 0xb9aa98, 0, "", 8],
  15896: ["539-2", "ribbon", 0xd2c9bc, 0, "", 10],
  5084: ["539-12", "shop", 0xad684e, 0, "TANJORE", 1],
  5175: ["490-37", "masonry", 0x925141, 0, "", 7],
  5184: ["490-36", "masonry", 0x89483b, 0, "", 4],
  438: ["493-10", "garage", 0xe4dfd0, 0, "JOHN & NICK’S", 1],
  16613: ["490-30", "masonry", 0x9a5b4d, 0, "", 3],
  5168: ["539-6", "corner", 0x84533f, 18, "MASS AVE DINER|DANA HILL LIQUORS|THE PLOUGH AND STARS", 1],
  5200: ["524-7", "masonry", 0x92543d, 0, "", 4],
  16612: ["524-6", "shop", 0xac6547, 17, "Pammy’s", 1],
  5218: ["524-2", "shop", 0x928472, 0, "Retrospect", 2],
  5300: ["493-11", "office", 0x9d6550, 0, "dado", 9],
  5235: ["524-1", "shop", 0x9b5043, 0, "DUMPLING HOUSE", 7],
  16617: ["453-29", "shop", 0xb6624a, 0, "SAKANA", 1],
  17140: ["453-28", "shop", 0x904a3b, 68, "THE CELLAR", 6],
  5325: ["453-3", "panels", 0xa88671, 25, "SUSHI KINGDOM|SINGH’S DHABA|DUNKIN’", 2],
  5293: ["489-18", "masonry", 0x9d5443, 0, "", 5],
  16616: ["489-2", "ribbon", 0xc7c1b1, 0, "", 8],
  5327: ["489-10", "masonry", 0x824334, 0, "", 6],
  5579: ["444-21", "office", 0xb7ac99, 0, "Domino’s", 6],
  17474: ["489-5", "shop", 0x985240, 0, "WAYPOINT", 4],
  5626: ["444-4", "masonry", 0x854838, 0, "", 6],
  5680: ["444-20", "shop", 0xd4c2ab, 0, "DESIGN WITHIN REACH", 1],
  5541: ["489-3", "ribbon", 0x626264, 0, "", 5],
  5851: ["433-16", "ribbon", 0xbcb8ae, 0, "", 1],
  5854: ["439-14", "ribbon", 0xaba297, 0, "", 5],
  6029: ["433-12", "shop", 0x995144, 0, "", 1],
  5929: ["439-3", "ribbon", 0x433e39, 0, "", 2],
  6007: ["439-8", "shop", 0x964332, 0, "KONG MOUNTAIN TEA", 1],
  16674: ["407-2", "shop", 0xac947d, 36, "Zinneken’s|MARKET SQUARE JEWELERS|KUNG FU TEA", 3],
  16675: ["407-9", "shop", 0xa0593d, 39, "TIBETS JINTEN", 3],
  6631: ["408-3", "masonry", 0x9a5542, 0, "", 3],
  6459: ["407-8", "office", 0xbdaa91, 0, "1200", 5],
  6597: ["407-3", "shop", 0x924636, 0, "THE ATTIC", 4],
  6843: ["401-3", "shop", 0x933e38, 0, "", 2],
  16717: ["401-2", "books", 0x984836, 0, "Mr. Bartley’s|Harvard Book Store", 6],
  16721: ["395-1", "masonry", 0x904839, 0, "", 4],
  6931: ["395-2", "shop", 0x9e5c43, 0, "SEE|TATTE", 5],
};
const limestone = 0xe5ddce,
  sand = 0xcabcac,
  iron = 0x272d32,
  oak = 0x704737;
const half = Math.PI / 2;

// A round-headed opening with actual dark infill behind the arched trim.
function vault(box, x, y, z, w, rise, trim, depth = 0.86, fill = iron) {
  const n = 12;
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) * Math.PI) / n,
      dx = w * 0.5 * Math.cos(a),
      dy = rise * Math.sin(a);
    const width = w * Math.sin(a) * Math.sin(half / n);
    box(x + dx * Math.cos(half / n), y - 0.04, z - 0.08, width + 0.034, dy + 0.05, depth * 0.53, fill);
    const dyStep = 2 * rise * Math.cos(a) * Math.sin(half / n);
    box(x + dx, y + dy - 0.28, z, Math.hypot(width, dyStep) + 0.03, 0.6, depth, trim, -Math.atan2(dyStep, width));
  }
}

function light(p, x, y, w, h, z = 0.32, trim = limestone, kind = 1) {
  p.box(x, y - 0.21, z - 0.12, w + 0.49, h + 0.42, 0.39, trim);
  p.glass(x, y, z + 0.11, w, h, kind);
  p.box(x, y - 0.44, z, w + 0.96, 0.34, 0.83, trim);
  p.box(x, y + h * 0.56, z + 0.2, w, 0.14, 0.16, iron);
}

function stairs(p, x, w, h, n, run, landing) {
  const depth = run / n;
  p.box(x, 0, landing * 0.5, w, h, landing, sand);
  for (let i = 0; i < n; i++) {
    const y = h * (1 - i / n),
      z = landing + (i + 0.5) * depth;
    p.box(x, 0, z, w, y, depth + 0.02, 0xb2a797);
    p.box(x, y - 0.12, z, w + 0.06, 0.14, depth + 0.09, limestone);
  }
  // The cap follows the stair pitch between the first and last posts.
  const last = n - 1;
  for (const dir of w > 70 ? [-1, 0, 1] : [-1, 1]) {
    const at = x + dir * (w * 0.5 - 0.75);
    for (let i = 0; i <= last; i++) {
      if (i % 3 === 0 || i === last) p.column(at, h * (1 - i / n), landing + (i + 0.5) * depth, 0.13, 3.11, iron);
    }
    p.box(
      at,
      h * (1 - last / (2 * n)) + 3,
      landing + ((last + 1) * depth) / 2,
      (Math.hypot(run, h) * last) / n + 0.34,
      0.17,
      0.17,
      iron,
      Math.atan2(h, run),
      half,
    );
  }
}

// At Maseeh Hall, use the actual projecting planes of the municipal mesh.
function riverBrick(f, p) {
  const { w, h, fine } = f,
    { box, glass } = p;
  const tall = f.front ? 7 : Math.max(1, Math.min(7, Math.floor((h - 4) / 8.5))),
    level = (h - 4.75) / tall;
  const count = Math.max(1, Math.round(w / 13.4)),
    span = w / count;
  const pair = span > 10,
    sash = Math.min(pair ? 3.63 : 4.83, span * 0.59),
    halfWidth = pair ? sash + 0.27 : sash * 0.5;
  for (let j = 0; j < tall; j++) {
    const y = 2.14 + (j + 0.14) * level,
      high = level * 0.635;
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * span;
      box(x, y - 0.29, 0.22, 2 * halfWidth + 0.85, high + 0.65, 0.62, limestone);
      for (const dx of pair ? [-halfWidth * 0.5, halfWidth * 0.5] : [0]) {
        const cx = x + dx;
        glass(cx, y, 0.56, sash, high, 0);
        box(cx, y + high * 0.5, 0.68, sash, 0.16, 0.16, limestone);
        for (const dir of [-1, 1]) {
          box(cx + (dir * sash) / 6, y + high * 0.5, 0.65, 0.087, high * 0.5, 0.11, limestone);
          if (dir === 1) box(cx, y + high * (0.5 + 0.25 * dir), 0.65, sash, 0.085, 0.11, limestone);
        }
      }
      box(x, y - 0.49, 0.43, 2 * halfWidth + 1.12, 0.28, 0.84, sand);
    }
  }
  for (const y of [0.78, h - 0.9]) box(w / 2, y, 0.41, w, 0.43, 0.89, sand);
  {
    for (const k of [1, 4]) if (k < tall) box(w / 2, 2.07 + k * level, .46, w, .45, .91, sand);
    for (let j = 0; j < h - 1.68; j += 1.74) {
      const a = fine && j % 3.48 < 1 ? 1.22 : 0.72;
      for (const x of [a / 2, w - a / 2]) box(x, j, 0.27, a, 1.69, 0.64, limestone);
    }
    if (f.front && w < 20) for (let k = 0; k < 4; k++) box(((k + 0.5) * w) / 4, h, 0.02, w * 0.115, 1.91, 0.98, 0x904d3f);
  }
}

export function rogers(f, p) {
  const { w, h } = f,
    { box, glass, column, sign } = p,
    c = w / 2;
  if (!f.front || w < 78 || w > 84 || h < 76) return bosworth(f, p);
  // The mapped wall is a solid slab. Set the grille just ahead of that slab
  // and move the shafts forward to suggest the depth of the recessed lobby.
  stairs(p, c, w - 2, 10.6, 18, 18.5, 9.2);
  box(c, 10.58, 0.22, w - 5, 44, 0.55, 0x302e28);
  const verdigris = 0x35443e,
    metalwork = 0x1f2828;
  for (const k of [-2, -1, 0, 1, 2]) {
    const x = c + k * w * 0.184,
      side = Math.abs(k) === 2;
    // The end lights have garland spandrels. Only the three deep
    // middle bays contain double doors. Their grilles have diagonal stays.
    if (side) {
      box(x, 10.59, 0.67, 12.67, 44, 0.41, 0xd4c6b0);
      box(x, 38.86, 0.97, 7.68, 0.35, 0.49, sand);
      light(p, x, 44.12, 6.02, 6.1, 0.97, sand, 4);
      for (const edge of [-1, 1]) {
        box(x + edge, 44.12, 1.23, 0.16, 6.1, 0.18, iron);
        column(x + edge * 2.87, 40.82, 1.24, 0.44, 1.38, 0xab9a81);
      }
      for (let i = -7; i <= 7; i++)
        box(x + i * 0.36, 40.47 + 0.021 * i * i, 1.24, 0.43, 0.34, 0.35, 0xaa9981, 0.11 * i);
    }
    const bottom = side ? 10.74 : 18.81,
      top = side ? 38.86 : 48.6,
      width = side ? 7.98 : 13.57;
    const cols = side ? 3 : 5,
      rows = 10,
      dx = width / cols,
      dy = (top - bottom) / rows;
    glass(x, bottom, 0.96, width, top - bottom, 4);
    for (let j = 0; j <= cols; j++) box(x - width / 2 + j * dx, bottom, 1.08, 0.157, top - bottom, 0.27, metalwork);
    for (let j = 0; j <= rows; j++) box(x, bottom + j * dy, 1.09, width, 0.163, 0.24, metalwork);
    if (f.fine)
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const center = x - width / 2 + (i + 0.5) * dx,
            y = bottom + (j + 0.5) * dy;
          for (const d of [-1, 1])
            box(center, y - 0.037, 1.135, Math.hypot(dx, dy), 0.074, 0.084, metalwork, d * Math.atan2(dy, dx));
        }
    if (side) continue;
    box(x, 10.61, 1.14, 7.12, 8.42, 0.52, verdigris);
    for (const off of [-1.55, 1.55]) {
      const cx = x + off;
      box(cx, 10.64, 1.46, 3.03, 7.44, 0.23, 0x372e27);
      glass(cx, 11.96, 1.603, 2.52, 5.83, 4);
      box(cx, 10.66, 1.61, 2.78, 0.46, 0.11, 0x827054);
      box(cx - Math.sign(off) * 1.14, 13.39, 1.74, 0.108, 1.56, 0.21, 0xd2b373);
      box(cx, 13.7, 1.71, 2.69, 0.085, 0.14, 0x8e775b);
    }
    for (const edge of [-1, 1]) box(x + edge * 3.53, 10.61, 1.38, 0.42, 8.48, 0.51, verdigris);
    box(x, 18.37, 1.39, 8.02, 0.77, 0.88, verdigris);
    box(x, 19.14, 1.49, 8.31, 0.16, 1.12, 0x677063);
  }
  for (const dir of [-1, 1]) {
    box(c + dir * (w * 0.5 + 4.24), 0.2, -7.23, 8.72, h - 0.54, 4.75, sand);
    const x = c + dir * (w * 0.5 - 2.28);
    box(x, 10.58, 3.28, 4.68, 44.16, 6.62, 0xfaf1dd);
    box(x, 10.6, 3.6, 5.19, 0.79, 7.34, limestone);
    for (const edge of [-1, 1]) box(x + edge * 2.03, 11.35, 6.64, 0.27, 41.38, 0.22, limestone);
    box(x, 52.59, 3.51, 5.48, 2.05, 7.68, sand);
    box(x + dir * 1.39, 0, 9.54, 3.12, 11.72, 18.96, 0xd6c9b6);
    box(x + dir * 1.39, 11.72, 9.54, 3.31, 0.5, 19.12, limestone);
  }
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const x = c + k * w * 0.184;
    column(x, 10.65, 5.1, 5.65, 42.64, 0xfffae9);
    if (f.fine)
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 15;
        column(x + 2.79 * Math.cos(a), 12.18, 5.1 + 2.79 * Math.sin(a), 0.23, 39.62, 0xfff6dc);
      }
    for (const [y, d, t] of [
      [10.62, 7.82, 0.55],
      [11.17, 7.12, 0.58],
      [11.75, 6.47, 0.49],
      [51.8, 6.27, 0.52],
      [52.32, 6.95, 1.33],
    ])
      column(x, y, 5.1, d, t, sand);
    box(x, 53.41, 5.07, 7.41, 1.36, 7.61, limestone);
    for (const dir of [-1, 1])
      for (let j = 0; j < 23; j++) {
        const a = (dir * j * Math.PI) / 7;
        const r = 1.04 - 0.041 * j;
        box(x + dir * 2.75 + Math.cos(a) * r, 52.58 + Math.sin(a) * r, 8.29, 0.49, 0.23, 0.65, 0xfff6de, a + half);
      }
  }
  // Roof soffit and the two shallow-cut inscriptions share the stone color.
  box(c, 53.95, 4.5, w, 1.04, 9.34, 0xf5ecd7);
  box(c, 54.6, 4, w, 10.75, 8.2, limestone);
  for (const [y, depth] of [
    [54.6, 8.96],
    [56.1, 9.18],
    [62.3, 9.33],
    [64, 10.28],
    [65.1, 10.71],
  ])
    box(c, y, depth * 0.5, w + 1.13, 0.84, depth, limestone);
  for (let i = 1; i < w / 1.49; i++) box(i * 1.49, 63.06, 9, 0.62, 1, 1.44, sand);
  box(c, 65.92, 2.73, w - 2, 12.75, 5.67, 0xd7cbb7);
  for (const y of [67.36, 74.02, 78.04]) box(c, y, 3.09, w - 1.55, 0.45, 5.92, limestone);
  const [instituteName, founder] = southCatalog[f.row][4].split("|");
  sign(c, 68.46, 5.65, w - 1.5, 5.21, instituteName, null, 0x5d5241);
  for (const dir of [-1, 1]) {
    // Carved roundels flank the founder inscription.
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      box(
        c + dir * (w / 2 - 2) + 1.26 * Math.cos(a),
        59.27 + 1.26 * Math.sin(a),
        8.3,
        0.54,
        0.21,
        0.27,
        sand,
        a + half,
      );
    }
  }
  sign(c, 57.04, 8.21, w - 4, 4.79, founder, null, 0x705e49);
}

// Both wings are split away from the tower in the City mesh. In the tower
// frame their planes are 0.9 ft behind the face, 65.1 and 65.4 ft wide.
// The clock has its own narrow plane. Use the real wing planes for
// the arches, rather than drawing a second facade behind the tower.
// Longmeadow brownstone. The tint alone also matches the brick palette.
const brown = Object.freeze({ stone: 0x795442 });
function hallWing(f, p) {
  const { w, h, front } = f;
  const { box } = p, c = w / 2;
  const outer = w > 90;
  const rear = w > 56 && w < 64;
  const court = w < 34;
  box(c, .02, .09, w, 4.61, .65, brown);
  for (const y of [1, 4, 18.6, 20, 38.9, 49]) box(c, y, .43, w + .08, .99, 1.4, brown);
  box(c, h - .71, .51, w + .52, .59, 1.48, iron);
  for (const x of [.8, w - .8]) box(x, 1.85, .39, .29, h - 2.62, .42, 0x574d45);

  function lower(x, width) {
    light(p, x, 6, width, 10.92, .47, brown);
    box(x, 13.33, .76, width + .66, .54, .73, brown);
    for (const s of [-1, 1]) box(x + s * (width / 2 + .37), 5.6, .38, .74, 11.94, .57, brown);
  }
  function arch(x) {
    light(p, x, 21, 6.53, 11.5, .47, brown);
    vault(box, x, 32.5, .78, 7.02, 3.95, brown);
    vault(box, x, 32.5, .59, 8.21, 4.74, brown);
    for (const s of [-1, 1]) box(x + s * 3.79, 20.98, .76, 1.03, 11.54, 1.23, brown);
    box(x, 21, 1, .25, 14, .34, brown);
  }
  function pair(x) {
    for (const s of [-1, 1]) light(p, x + 1.61 * s, 41, 2.5, 6.38, .55, brown, 4);
    box(x, 40.65, .79, .62, 7.26, .6, brown);
  }
  if (front) {
    for (let j = 0; j < 5; j++) {
      const x = c + (j - 2) * 11.56;
      lower(x, 6.27);
      arch(x);
      pair(x);
    }
    // Fit the two dormers per wing to the roof tile, measured from
    // the tower end of the wall. Keep the gable filled at a low angle.
    for (const offset of [21.2, 41.1]) {
      const x = f.X < 1700 ? w - offset : offset;
      box(x, 50.2, -1.82, 8.94, 11.8, .94, brown);
      for (let i = 0; i < 12; i++)
        box(x, 61.8 + .69 * i, -1.79, 8.89 - .74 * i, .73, .84, brown);
      for (const dir of [-1, 1]) {
        light(p, x + dir * 1.69, 53.1, 2.72, 7.31, -1.18, brown, 4);
        box(x + dir * 2.25, 65.61, -1.52, 10.12, .87, 1.74, brown, -dir * 1.09);
      }
      box(x, 61.2, -1.15, 9.6, .5, .97, brown);
      box(x, 70.1, -1.92, .63, 1.57, .63, brown);
    }
  } else if (outer) {
    // From the street to the chambers. Three arches give way to
    // tall square-headed bays under the paired attic lights.
    const at = t => w * (f.u > 0 ? t : 1 - t);
    const east = f.u > 0;
    const first = east ? [.106, .206, .307, .405, .603, .895] : [.1, .227, .357, .5, .635, .776, .898];
    for (const t of first) lower(at(t), 5.76);
    for (let i = 0; i < 6; i++) {
      const x = at((i + .68) / 6.36);
      pair(x);
      if (i < 3) arch(x);
      else {
        light(p, x, 21, 6.4, 16.91, .41, brown);
        box(x, 21, .78, .77, 17.53, .64, brown);
        box(x, 32.03, .78, 7.15, .78, .64, brown);
        for (const s of [-1, 1]) box(x + s * 3.62, 20.99, .61, .83, 17.86, 1.03, brown);
      }
    }
    box(at(.51), 2, .59, .45, h - 3, .49, 0x574d45);
  } else {
    // The historic plan has two high chambers at the back, with
    // high lights in the frieze. Keep the lower wall between them solid.
    const n = rear ? 5 : court ? 2 : 3;
    for (let j = 0; j < n; j++) {
      const x = w * (j + .5) / n;
      lower(x, 5.56);
      if (!rear) light(p, x, 22, 5.32, 14.02, .49, brown);
      pair(x);
    }
  }
}

function hallTower(f, p) {
  const { w } = f, c = w / 2, { box } = p;
  stairs(p, c, 18.1, 5.4, 10, 12, 5.58);
  light(p, c, 5.44, 9.43, 8.85, 0.55, brown, 4);
  for (const dir of [-1, 1]) {
    box(c + dir * 5.69, 5.35, 0.84, 1.82, 9.06, 1.94, brown);
    box(c + dir * 7.63, 13.36, 1.72, 1.36, 2.13, 1.39, iron);
    box(c + dir * 7.63, 13.61, 1.79, 1.43, 1.63, 1.43, 0xe0c595);
  }
  for (let k = 0; k < 3; k++) vault(box, c, 14.25, 1.16 - 0.21 * k, 9.66 + 1.37 * k, 5.08 + 0.77 * k, brown);
  for (const j of [-1, 0, 1]) {
    const x = c + j * 5.72;
    light(p, x, 24, 4.96, 6.66, 0.37, brown, 4);
    vault(box, x, 30.66, 0.45, 5.4, 3.26, brown);
    light(p, x, 39, 4.51, 9.62, 0.55, brown, 4);
  }
  box(c, 22.12, 1.95, 19.87, 2.22, 4.81, brown);
  for (let i = -7; i <= 7; i++) box(c + 1.28 * i, 24.34, 3.73, 0.67, 1.63, 0.63, brown);
  box(c, 25.97, 3.7, 19.97, 0.61, 0.98, brown);
  for (let y = 56; y <= 79; y += 10.91)
    for (const dir of [-1, 1]) light(p, c + dir * 2.49, y, 1.86, 5.11, 0.31, brown, 4);
  for (const y of [99, 100.38, 124, 126]) box(c, y, 0.44, w + 1, 0.98, 1.7, brown);
  for (const dir of [-1, 1]) {
    const x = c + dir * 5.63;
    vault(box, x, 116, 0.55, 10.05, 5.32, brown, 1.32);
    for (const j of [-1, 1]) light(p, x + j * 2.47, 101.41, 4.17, 14.6, 0.31, brown, 4);
    box(x, 101.4, 0.84, 0.6, 18, 0.64, brown);
  }
  // The 28 ft tower has four dials. Leave its lower section behind the roof.
  dial(box, c);
  for (const dir of [-1, 0, 1]) {
    const side = (x, y, z, width, height, depth, color, tilt = 0) => dir
      ? box(c + dir * (c + z), y, -14 - dir * x, width, height, depth, color, tilt, dir * half)
      : box(c - x, y, -28 - z, width, height, depth, color, tilt, Math.PI);
    if (dir) for (const y of [56, 66.91, 77.82]) for (const x of [-2.49, 2.49]) {
      side(x, y, .22, 2.51, 5.84, .62, brown);
      side(x, y + .31, .55, 1.86, 5.11, .22, iron);
    }
    for (const y of [99, 100.38, 124, 126]) side(0, y, 0.48, 28.2, 0.98, 1.51, brown);
    for (const x of [-5.63, 5.63]) {
      side(x, 101.4, 0.45, 9.15, 14.61, 0.41, iron);
      vault(side, x, 116, 0.55, 10.05, 5.32, brown, 1.32);
      side(x, 101.4, 0.84, 0.6, 18, 0.64, brown);
    }
    dial(side, 0);
  }
}
function dial(box, c) {
  // Static dial. The rendering has no link to a real-time public clock.
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16;
    box(c, 90.96, 0.32, 10.82, 1.13, 0.55, 0x502f28, a);
    box(c + 5.43 * Math.cos(a), 91.29 + 5.43 * Math.sin(a), 0.46, 0.67, 1.12, 0.55, sand, a);
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    box(c + 4.26 * Math.cos(a), 91.66 + 4.26 * Math.sin(a), 0.83, 1.28, 0.3, 0.36, 0xf3d284, a);
  }
  box(c + 1.41, 92.27, 1.04, 3.83, 0.31, 0.41, 0xffdc87, 0.47);
  box(c - 0.91, 92.24, 1.1, 2.53, 0.36, 0.47, 0xffdc87, -0.59);
}

function firehouse(f, p) {
  const { w, h } = f,
    { box, glass } = p;
  // Narrow hose tower behind the left eave. In the front frame its
  // outer corners are at (-9,-43.3) and (2.8,-43.1) feet.
  box(-3.1, 29, -43.08, 11.91, 40.96, 0.97, 0x994634);
  box(-3.1, 68.94, -43.11, 12.53, 0.73, 1.67, oak);
  for (const x of [-5, -1.26]) {
    box(x, 60.62, -42.57, 2.49, 5.14, 0.45, iron);
    vault(box, x, 65.76, -42.44, 2.61, 1.34, 0x984335, 0.62);
    light(p, x, 35.7, 1.45, 4.41, -42.58, sand, 4);
  }
  light(p, -3.11, 46.38, 1.46, 4.25, -42.57, sand, 4);
  for (let j = 0; j < 3; j++) {
    const x = ((j + 0.5) * w) / 3;
    box(x, 0.18, 0.33, 12.37, 10.12, 0.63, 0x2a504d);
    vault(box, x, 10.24, 0.59, 12.39, 5.93, 0x8d3929, 1.04, 0x1b3434);
    for (let k = -1; k <= 1; k++) box(x + 3 * k, 0.25, 0.74, 0.18, 12.04, 0.24, 0x183734);
    for (let k = -1.5; k < 2; k++) glass(x + k * 2.95, 5.33, 0.81, 2.51, 4.22, 4);
    for (let y of [2.3, 4.6, 7.41]) box(x, y, 0.98, 12.3, 0.16, 0.32, 0x1d4141);
  }
  for (const x of [0.164, 0.261, 0.405, 0.495, 0.59, 0.748, 0.838])
    light(p, w * x, 19.47, 3.59, 6.48, 0.48, limestone);
  for (const y of [h - 1.21, h - 0.53]) box(w / 2, y, 0.67, w + 1, 0.64, 1.82, oak);
  box(28.56, 33, -2.21, 13.86, 5.84, 1.01, sand);
  for (const i of [-1, 0, 1]) light(p, 28.56 + i * 3.55, 33.91, 2.85, 3.92, -1.4);
  for (const i of [-1, 1]) box(28.56 + i * 3.6, 40.95, -2.06, 9.18, 0.61, 1.22, limestone, -i * 0.638);
  for (const x of [w / 3, (2 * w) / 3]) {
    box(x, 11.74, 0.78, 1.3, 2.46, 1.71, iron);
    box(x, 12.2, 1.63, 0.86, 1.64, 0.41, 0xe2c48a);
  }
}

function post(f, p) {
  const { w, h } = f,
    c = w / 2,
    { box, sign } = p,
    step = w / 14;
  stairs(p, c, 42, 5.24, 10, 11.55, 3.77);
  for (let j = -5; j <= 5; j++) {
    const x = c + j * step,
      door = Math.abs(j) <= 1;
    light(p, x, door ? 22.36 : 8.3, 6.63, door ? 17.46 : 31.52, 0.51, iron, 1);
    if (door) light(p, x, 5.27, 6.68, 13, 0.51, sand, 4);
    for (const d of [-1, 1]) box(x + d * 3.72, 5.3, 0.68, 0.7, 35.64, 1.38, limestone);
    if (!door) box(x, 22, 1.05, 6.8, 1.3, 1.1, 0x64584c);
    if (Math.abs(j) > 1) box(x, 44.31, 1.11, 3.56, 3.56, 0.58, sand, 0.7854);
  }
  for (const y of [4.39, 40.52, 42.56, h - 1.36]) box(c, y, 0.87, w, 0.74, 2.05, limestone);
  sign(c, 44, 1.18, 38, 4.37, "UNITED STATES POST OFFICE", 0xc3b7a7, 0x857666);
}

function association(f, p) {
  const { w, h } = f,
    { box, glass, sign } = p,
    step = w / 14;
  for (let i = 0; i < 14; i++) {
    const x = step * (i + 0.5);
    // The broad pale shop windows belong either side of the entrance.
    // The two projecting white Ys frame three narrower brick bays above it.
    if (i < 6 || i > 7) {
      light(p, x, 1.74, 6.73, 11.34, 0.39, limestone);
      for (const s of [-1,1]) box(x + s * 1.17, 1.67, .64, .16, 11.47, .23, limestone);
      box(x, 10, .65, 6.83, .25, .24, limestone);
      box(x, .42, .48, 7.01, 1.07, .77, sand);
    }
    light(p, x, 18, 4.84, 9.68, 0.28, oak, 1);
    if (f.fine) {
      for (const y of [17.4,31.34]) {
        box(x, y, .47, 5.52, .23, 1.28, 0x754433);
        box(x, y + .4, .53, .19, y < 20 ? 9.8 : 7.36, .19, oak);
      }
      if (i >= 1 && i <= 12) {
        for (const s of [-1,1]) {
          box(x + s * 2.76, 17.51, .37, .37, 21.64, .56, 0x83432e);
          box(x + s * 2.99, 17.51, .37, .15, 21.64, .3, 0x773a2a);
        }
      }
      // Small projecting units in a subset of the upper lights.
      if (i % 3 !== 0) {
        const u = x + (i % 2 ? 1.82 : -1.82);
        box(u, 48.3, .74, 1.96, 1.12, 1.09, 0xbdb6a5);
        for (let j=0; j<4; j++) box(u, 48.51 + j*.18, 1.31, 1.58, .098, .072, 0x5a5449);
      }
      box(x, 60.76, .71, step-.21, .62, 1.14, limestone);
      box(x+step*.45, 59.82, .78, .82, 1.58, 1.13, sand);
      box(x+step*.45, 61.5, .42, .96, 13.54, .78, 0x94452f);
    }
    light(p, x, 31.88, 4.66, 7.23, 0.28, oak, 1);
    vault(box, x, 39.1, 0.47, 5, 3.76, 0x803e2a);
    for (const d of [-1, 1]) {
      glass(x + d * 1.82, 48.47, 0.23, 2.57, 5.7, 4);
      vault(box, x + d * 1.82, 54.17, 0.43, 2.7, 1.63, oak);
    }
    vault(box, x, 53, 0.34, step - 0.36, 5.43, 0xbf8161, 0.68, 0x914a35);
    light(p, x, 63.6, 4.38, 5.24, 0.32, sand);
    vault(box, x, 68.83, 0.41, 4.81, 2.59, sand, 0.68, limestone);
  }
  for (const y of [15.44, 46, 60.88, h - 1.66]) box(w / 2, y, 0.42, w, 0.59, 1.43, sand);
  const center = w / 2;
  box(center, 0, 1.12, 18, 13.86, 2.51, limestone);
  box(center, 13.49, 1.39, 18.62, .51, 2.97, sand);
  box(center, 14, 1.53, 18.97, .24, 3.06, limestone);
  for (const s of [-1,1]) {
    const x = center + s*10.27;
    box(x, .34, .58, 2.11, 46.24, 1.07, 0x884331);
    box(x, 6.43, 1.23, 1.31, 1.73, .26, 0xc6a05d);
    for(const dy of [16.59, 18.87]) box(x, dy, 2.19, .12, .119, 2.38, iron);
    sign(x, 16.21, 3.39, 3.51, 3.63, "Y", null, 0xfff7e5);
    for (const side of [-1,1]) sign(x+side*.07, 16.21, 2.09, 2.77, 3.63, "Y", null, 0xfff7e5, side*half);
  }
  for (const d of [-1, 0, 1]) {
    const x = center + d * 5.27;
    glass(x, 1.54, 2.51, 4.38, 9.9, 3);
    box(x, 9.01, 2.6, 4.47, .21, .32, oak);
    box(x, 1.61, 2.6, .16, 7.38, .28, oak);
    for (const s of [-1,1]) box(x+s*.4, 4.63, 2.86, .115, 1.81, .19, 0xc0a276);
  }
  stairs(p, center, 17.68, 1.49, 3, 2.73, 2.76);
  for (const dx of [-2.64,2.64]) {
    for (const [y,z] of [[1.44,2.95],[.48,5.1]]) box(center+dx, y, z, .087, 3.28, .102, iron);
    box(center+dx, 4.15, 4.01, 2.61, .127, .127, iron, .41, half);
  }
}

function stratton(f, p) {
  const { w, h } = f,
    { glass, box } = p;
  const n = Math.max(2, Math.round(w / 7.35)),
    step = w / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    for (const [y, wh] of [
      [1, 5.79],
      [13, 18.23],
      [40.45, 5.72],
    ])
      glass(x, y, 0.32, step - 0.27, wh, y > 38 ? 1 : 4);
    box(x, 22.44, 0.53, step, 0.3, 0.47, iron);
    // The narrow upper ribbon turns the corner beneath a slotted frieze.
    box(x, 50, f.front ? 0.22 : 2.25, 0.32, 2.06, 0.83, 0x68645b);
    box(x - step / 2, 46.17, 0.08, 0.085, 12.48, 0.21, 0x938978);
  }
  for (const [y, t, depth] of [
    [6.92, 5.61, 5.47],
    [31.29, 9.1, 8.21],
    [46.3, h - 46.3, 3.2],
  ]) {
    const d = f.front ? depth : Math.min(depth, 2.2);
    box(w / 2, y, d / 2, w, t, d, 0xbfb49f);
    box(w / 2, y, 0.15 + d, w, 0.46, 0.43, limestone);
    for (let x = 2; x < w; x += 6) box(x, y, d, 0.066, t, 0.14, 0x8b8174);
  }
  if (!f.front) return;
  for (let x = 1.21; x < w; x += 22.34) box(x, 0.21, 2.6, 2.53, 31.17, 3.15, sand);
  const cx = w * 0.44;
  box(cx, 7.2, 8.1, 32, 21, 15.4, iron);
  for (let i = -2; i <= 2; i++) glass(cx + i * 6.26, 11.3, 15.88, 5.98, 16.19, 1);
  box(cx, 7.43, 9.71, 45, 3.91, 19.71, sand);
  stairs(p, cx, 24.57, 11.4, 19, 21.22, 20);
  box(w * 0.72, 21.25, 7.38, w * 0.36, 3.71, 14.34, limestone);
}

function modern(f, p, kind, stories, label) {
  const { w, h } = f,
    { box, glass, sign } = p,
    lab = kind === "lab",
    wide = f.row === 5929;
  const levels = Math.min(stories, Math.max(1, Math.floor(h / 9.3)));
  const step = h / levels,
    n = Math.max(2, Math.round(w / (lab ? 5.7 : 6.51))),
    pitch = w / n;
  const color = lab ? 0x98b9b7 : 0x6e7272;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    for (let j = 0; j < levels; j++) {
      const y = j * step + (j === 0 ? 0.74 : 1.1),
        height = step * (j === 0 ? 0.84 : wide ? 0.68 : lab ? 0.76 : 0.43);
      glass(x, y, 0.33, pitch - 0.15, height, 1);
      box(x, y + height, 0.29, pitch, 0.22, 0.48, color);
      if (lab && j) box(x, y - 1.41, 0.2, pitch, 1.49, 0.5, 0x82a5a9);
    }
    box(x - pitch / 2, 0.16, 0.38, 0.155, h - 0.29, 0.32, lab ? 0xa6beb9 : iron);
  }
  if (lab) {
    box(w / 2, step - 1, 0.69, w, 0.61, 3.43, 0xb6b7ae);
    if (!f.returnWall && f.row === 4216 && f.X < 4100) box(w * 0.19, 0, 1.04, w * 0.32, h, 2.22, 0xd4a66f);
  }
  if (label) {
    const badge = label === "220";
    sign(
      w * (badge ? 0.66 : 0.5),
      step - 3.32,
      1.01,
      Math.min(w * 0.8, badge ? 7 : 18),
      2.21,
      label,
      0x302e2c,
      0xede2c7,
    );
  }
}

function bookshop(f, p, shops, storefront) {
  const { w, h } = f,
    { box, glass, sign } = p;
  const book = f.front && w < 40;
  if (!book) {
    if (shops) storefront(f, p, 15, ["Mr. Bartley’s", ""], "shop");
  } else {
    box(w / 2, 0.2, 0.4, w, 17, 0.9, 0xddd2c2);
    for (let j = 1; j < 14; j++) box(w / 2, j * 1.2, 0.89, w, 0.075, 0.18, 0x908674);
    box(w / 2, 0, 1, w - 6, 14.26, 0.61, iron);
    for (let i = -2; i <= 2; i++) {
      const x = w / 2 + (i * (w - 6)) / 5;
      glass(x, i ? 0.85 : 0.32, 1.37, (w - 6) / 5 - 0.45, 12.72, i ? 8 : 9, 0.1);
      if (i && f.fine) {
        for (let j = 0; j < 3; j++)
          for (let k = -2; k <= 2; k++) {
            const xx = x + k * 0.94,
              y = 1.04 + j * 0.97;
            const color = [0x812e30, 0x739394, 0xb48c53, 0xe4c891, 0x436083][Math.abs(i * 3 + k + 2 * j) % 5];
            box(xx, y, 1.4, 0.82, 0.9, 0.19, color);
            box(xx, y + 0.62, 1.52, 0.63, 0.12, 0.06, limestone);
          }
      }
    }
    if (f.fine) {
      const step = (w - 6) / 5;
      for (let i=-2; i<=2; i++) {
        const x=w/2+i*step;
        for (const s of [-1,1]) {
          box(x+s*(step/2-.08),.31,1.48,.14,13.85,.28,iron);
          if(!i)box(x+s*.32,3,1.64,.094,1.58,.22,0xbe9a62);
        }
        if(i)for(let j=0;j<3;j++)box(x,.96+j*.97,1.46,step-.24,.089,.31,oak);
        box(x,11.91,1.46,step,.12,.26,iron);
      }
      box(w/2,14.25,1.31,w-4.5,.23,.82,0xb79152);
      // Decals, hanging oval and jointed piers in the 2021 corner photograph.
      for (const s of [-1,1]) {
        const at=w/2+s*1.51*step;
        sign(at,6.61,1.72,step*1.25,2.08,s>0?"New in Hardcover":"New in Paperback",0x9a3934,0xffebc9,0,true);
        const pier=w/2+s*(w/2-1.54);
        box(pier, .24, .97, 2.97, 16.92, .84, 0xe0d3c0);
        for(let j=1;j<14;j++) box(pier,j*1.2,1.39,3,.067,.109,0x91846f);
        for(const y of [.41, 13.67, 16.52])box(pier,y,1,3.26,.28,1.24,sand);
        box(w/2+s*(step*.5+.65),3.83,1.68,1.15,3.37,.076,0x456071);
        for(let j=0;j<8;j++)box(w/2+s*(step*.5+.65),4.11+j*.34,1.75,.83,.064,.071,limestone);
      }
      const hanger=w-1.57;
      box(hanger,15.66,4.71,.119,.148,6.74,iron);
      for(const z of [3.81,6.52])box(hanger,14.23,z,.079,1.47,.073,iron);
      for(const s of [-1,1])
        sign(hanger+s*.086,10.6,5.21,6.55,4.13,"Harvard\nBook Store",0x202a36,0xebce90,s*half,true);
      for(const y of [16.97,17.32])box(w/2,y,1.13,w,.26,1.89,limestone);
    }
    box(w / 2, 10.49, 1.42, w - 6, 0.36, 0.43, iron);
    sign(w / 2, 14.51, 1.39, w - 5, 2.61, "Harvard Book Store", 0x23272d, 0xe7c07d);
  }
  masonry(f, p, shops || book ? 17.46 : 0.43, shops || book ? 5 : 6);
}

function masonry(f, p, base, floors) {
  const { w, h } = f,
    { box } = p;
  const n = Math.max(1, Math.round(w / 9.6)),
    pitch = w / n;
  const count = Math.max(1, Math.min(Math.floor((h - base) / 7.31), floors)),
    step = (h - base - 1.38) / count;
  if (step < 4) return;
  for (let j = 0; j < count; j++) {
    for (let i = 0; i < n; i++) {
      const x = pitch * (i + 0.5),
        y = base + (j + 0.19) * step;
      light(p, x, y, Math.min(pitch * 0.54, 6.39), step * 0.61, 0.3, sand, 0);
      if (f.fine && f.front && f.X>=-1860 && f.X<2340 && pitch>6.4 && step>7.3) {
        const width=Math.min(pitch*.54,6.39);
        box(x,y+.61*step+.4,.39,width+1.24,.18,1.28,limestone);
        box(x,y-.52,.47,width+1.2,.19,1.09,oak);
        for(const s of [-1,1]){
          box(x+s*(width/2+.12),y,.52,.176,step*.61,.38,sand);
          if(f.row%2===1)box(x+s*width*.173,y+.342*step,.565,.077,step*.268,.16,iron);
        }
      }
      if (f.fine) box(x, y + step * 0.61, 0.46, pitch * 0.56 + 0.63, 0.41, 0.89, 0xc09672);
    }
    if (j === 0 || j === count - 1) box(w / 2, base + (j + 1) * step, 0.47, w, 0.52, 0.99, sand);
  }
  box(w / 2, h - 0.92, 0.53, w + 0.2, 0.72, 1.5, limestone);
}

export function southDesign(f, pen, study, shops, { storefront, arch, shopReturn }) {
  if (!southCatalog[f.row]) return false;
  const [, kind, color, , text, floors] = study;
  const { w, h, front, row } = f,
    { box } = pen;
  // At 950 the older mesh steps back around a lawn. Use the shop only
  // on the leading wing. Fit the returns to each supported rectangle.
  if (row === 5235 && !shops) {
    masonry(f, pen, .76, 7);
    if (w > 22 && h > 28) {
      box(w/2, .33, .29, w, 1.24, .76, 0x60483b);
      for (const t of [-1,1]) {
        const x = w/2 + t*(w/2-.58);
        box(x, .46, .23, .91, h-1.54, .66, 0x824031);
        for (let j = 1; j < 7; j++) box(x, h*j/7, .56, 1.09, .39, .62, sand);
      }
    }
    return true;
  }
  if (kind === "garage") return garage(f, pen, study);
  if (kind === "w11") religiousCenter(f, pen);
  else if (kind === "lee") leeBuilding(f, pen);
  else if (kind === "maseeh") riverBrick(f, pen);
  else if (kind === "rogers") rogers(f, pen);
  else if (kind === "institute" && h > 50) bosworth(f, pen);
  else if (kind === "stratton" && w > 90 && h > 51) stratton(f, pen);
  else if (kind === "hall" && front && w > 26 && w < 29 && h > 120) hallTower(f, pen);
  else if (kind === "hall" && h > 50 && h < 52 && w > 30) hallWing(f, pen);
  else if (kind === "engine" && front && w > 54) firehouse(f, pen);
  else if (kind === "post" && front && w > 145) post(f, pen);
  else if (kind === "ymca" && front && w > 110) association(f, pen);
  else if (kind === "books" && front && w > 32) bookshop(f, pen, shops, storefront);
  else if (kind === "masonry" || ["engine", "hall", "post", "ymca", "books", "stratton"].includes(kind))
    masonry(f, pen, 0.61, floors);
  else if (kind === "lab" || kind === "ribbon") {
    // Distinct addresses on one folded wall. A sign follows its local plane.
    let label = shops ? text : "";
    if (front && row === 4216)
      label = f.X > 4190 ? "Flour Bakery" : f.X > 4120 && f.X < 4130 ? "Social Wines" : f.X < 4100 ? "220" : "";
    if (front && row === 14048)
      label = f.X > 3680 ? "ROXY’S ARCADE" : f.X > 3640 ? "VERVEINE" : f.X < 3590 ? "PAGU" : "";
    modern(f, pen, kind, floors, label);
  } else if (shops && kind === "corner") {
    if (row === 5168 && w >= 55 && h >= 13) {
      storefront(f, pen, h - 3.18, text.split("|"), "shop");
      mcdonough(f, pen);
      return true;
    }
    storefront(f, pen, h - 2.4, text.split("|"), "shop");
    box(w / 2, h - 2.36, 0.47, w, 2.36, 1.35, color);
    for (let j = 0; j <= 6; j++) {
      const x = 0.69 + (j * (w - 1.38)) / 6;
      box(x, 0.42, 0.69, 0.88, h - 5.52, 1.51, sand);
      box(x, h - 2.44, 0.69, 0.88, 2.21, 1.51, sand);
      arch(box, x, h - 0.4, 2.57, 1.31, 0.96, 0.84, sand);
    }
    box(w / 2, h - 1.79, 0.81, w, 0.49, 1.74, limestone);
  } else if (kind === "panels" && (shops || (f.returnWall && h > 18))) {
    if (shops) storefront(f, pen, 13.7, text.split("|"), "shop");
    else shopReturn(f, pen, 13.7, kind);
    const pitch = w / Math.max(1, Math.round(w / 10.5));
    for (let x = pitch / 2; x < w; x += pitch) {
      box(x, 14.1, 0.25, pitch - 1.31, h - 16.45, 0.35, 0x989584);
      if (f.fine) {
        // Paired corbels bracket the upper relief. Narrow slots form
        // the vent band above the glass.
        for (const s of [-1,1]) {
          const at=x+s*(pitch*.5-.86);
          box(at,h-3.31,.63,.63,2.52,1.12,0x948672);
          box(at,h-1.94,.82,.74,1.13,1.68,0xb3a997);
          box(at,h-2.11,.86,.82,.24,1.74,0x776c5b);
        }
        box(x,13.79,.64,pitch-.27,.66,.51,iron);
        for(let k=-6;k<=6;k++)box(x+k*pitch/14,13.82,.91,.097,.61,.137,0xb0a187);
        for (const offset of [-.64,.64]) {
          box(x,17.56+offset,.44,pitch-1.38,.071,.076,0x605c54);
          box(x+offset,14.16,.44,.078,h-16.64,.076,0x605c54);
        }
      }
      for (const dir of [-1, 1])
        for (const side of [-1, 1]) box(x + dir * 0.67, 17.56 + side * 0.64, 0.52, 0.71, 0.78, 0.32, iron);
      box(x - pitch * 0.44, h - 2.19, 0.52, 1.14, 1.08, 0.44, 0x738276);
    }
    box(w / 2, h - 0.49, 0.52, w, 0.44, 1.31, iron);
  } else if (front && (row === 6029 || row === 6843)) {
    const label =
      row === 6029
        ? f.X < -425
          ? "CAFE SUSHI"
          : f.X < -380
            ? "BOSTON BURGER COMPANY"
            : "UNIVERSITY MARKET"
        : f.X < -1035
          ? "HONG KONG"
          : f.X < -1020
            ? "THE FRIENDLY TOAST"
            : "";
    const level = Math.min(14, h - 0.34);
    storefront(f, pen, level, [label], "shop");
    masonry(f, pen, level, Math.max(1, Math.round((h - level) / 11)));
  } else return false;
  return true;
}
