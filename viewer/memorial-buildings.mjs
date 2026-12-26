// Geometry and finishes for the river route. Inputs, accuracy and credits in
// walk/memorial-buildings.md. No changes to the factual atlas or its picking.
import * as T from "three";
import { buildingFinish, profiles, layers } from "./memorial-buildings-finish.mjs";

const tones = {
  boards: [0xf8f6e3, 0xc4d5e2, 0xeac896, 0xded0ba, 0xb4cbc6, 0xeae1cf, 0x9faab4],
  collegiate: [0xe2dfe0, 0xf6f3eb, 0xe4dbda, 0xe7cac0],
  brick: [0xf7e6cb, 0xf1f5fb, 0xd4caca, 0xf1dfcc],
  ribbon: [0xfaf4df, 0xd7d4cd, 0xadb8c5, 0xd5c3b1],
  glass: [0xcfd4da, 0x90a5b2, 0xb5cdd6],
};
const colors = new Map();
function rgb(hex) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex).toArray());
  return colors.get(hex);
}
const trim = 0xe7dbc6,
  stone = 0xc1b4a0,
  umber = 0x735741,
  iron = 0x3d4244;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
// Floor rhythms used for the illustrations only. Surveyed vertices stay put.
const levelsByRow = {
  4295: 5,
  16558: 6,
  16568: 3,
  16939: 3,
  16940: 3,
  16960: 2,
  16845: 4,
  15700: 4,
  15698: 3,
  16579: 4,
  14071: 14,
  6297: 4,
  16559: 1,
  4091: 19,
  16958: 1,
  6729: 2,
  6435: 1,
  5125: 19,
  3505: 5,
  3477: 5,
  15706: 6,
  5365: 2,
  16957: 4,
  16655: 4,
  16615: 4,
  7657: 20,
  3970: 4,
  17064: 4,
  17065: 4,
  17071: 4,
  17170: 4,
  17171: 4,
  17931: 3,
};
const colorByRow = {
  16579: 0xffffff,
  16559: 0xfffaf1,
  16564: 0xb9a7a4,
  16635: 0xf7fbff,
  16976: 0xe0ebf3,
  17167: 0xdde9ed,
  15501: 0xdde9ed,
  16957: 0xf8eee3,
  16655: 0xf8eee3,
  15700: 0xf8eee3,
  6435: 0x766961,
  6729: 0xada495,
  5365: 0xfff6df,
  15706: 0xffe6c6,
  7657: 0xeadac6,
  16589: 0xffffff,
  4155: 0xffffff,
};

// Positions retain Walk east/north and local elevation until this boundary.
class Sector {
  xyz = [];
  color = [];
  uv = [];
  layer = [];
  index = [];
  rows = [];
  vertex(p, u, v, layer, color, shade = 1) {
    this.xyz.push(p[0], p[2], -p[1]);
    this.color.push(color[0] * shade, color[1] * shade, color[2] * shade);
    this.layer.push(layer);
    this.uv.push(u, v);
  }
  quad(a, b, c, d, hex, shade = 1) {
    const offset = this.layer.length,
      tint = rgb(hex);
    this.vertex(a, 0, 0, layers.paint, tint, shade);
    this.vertex(b, 1, 0, layers.paint, tint, shade);
    this.vertex(c, 1, 1, layers.paint, tint, shade);
    this.vertex(d, 0, 1, layers.paint, tint, shade);
    this.index.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset);
  }
  finish(material) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("surfaceIndex", new T.Uint8BufferAttribute(this.layer, 1));
    g.setAttribute(
      "color",
      new T.Uint8BufferAttribute(
        this.color.map((c) => Math.round(255 * clamp(c, 0, 1))),
        3,
        true,
      ),
    );
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.buildingRows = this.rows;
    return mesh;
  }
}

function nearest(route, x, y) {
  let best = Infinity,
    east = 0,
    north = 0;
  for (let i = 1; i < route.length; i++) {
    const [ax, ay] = route[i - 1],
      dx = route[i][0] - ax,
      dy = route[i][1] - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const ex = ax + t * dx - x,
      ny = ay + t * dy - y,
      d = ex * ex + ny * ny;
    if (d < best) {
      best = d;
      east = ex;
      north = ny;
    }
  }
  const distance = Math.sqrt(best);
  return [east / (distance || 1), north / (distance || 1), distance];
}

// Map every upright triangle back to its longest horizontal edge. A typical
// rectangular wall is two triangles with the same endpoints in plan, even if
// duplicated in the OBJ. Tilted surfaces retain their mesh, without relief.
function surfaces(vertices, indices) {
  const walls = new Map(),
    roofs = [];
  for (let i = 0; i < indices.length; i += 3) {
    const p = vertices[indices[i]],
      q = vertices[indices[i + 1]],
      r = vertices[indices[i + 2]];
    const ax = q[0] - p[0],
      ay = q[1] - p[1],
      az = q[2] - p[2];
    const bx = r[0] - p[0],
      by = r[1] - p[1],
      bz = r[2] - p[2];
    const nx = ay * bz - by * az,
      ny = az * bx - bz * ax,
      nz = ax * by - bx * ay;
    const area = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (area < 1e-5) continue;
    if (Math.abs(nz) > 0.26 * area) {
      if (Math.max(p[2], q[2], r[2]) > 0.5) roofs.push([p, q, r, Math.abs(nz) / area]);
      continue;
    }
    const ab = ax * ax + ay * ay,
      ac = bx * bx + by * by,
      bc = (ax - bx) ** 2 + (ay - by) ** 2;
    let a = p,
      b = ab >= ac ? q : r;
    if (bc > ab && bc > ac) {
      a = q;
      b = r;
    }
    if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) [a, b] = [b, a];
    const key = a[3] + "/" + b[3];
    let w = walls.get(key);
    if (!w) {
      const width = Math.sqrt(Math.max(ab, ac, bc));
      w = {
        x: a[0],
        y: a[1],
        dx: (b[0] - a[0]) / width,
        dy: (b[1] - a[1]) / width,
        width,
        low: Infinity,
        top: -Infinity,
        points: [],
        area: 0,
      };
      walls.set(key, w);
    }
    w.low = Math.min(w.low, p[2], q[2], r[2]);
    w.top = Math.max(w.top, p[2], q[2], r[2]);
    w.points.push(p, q, r);
    w.area += area * 0.5;
  }
  // A stepped facade can have many triangles with different spans. Project
  // touching, overlapping spans onto one common wall to avoid diagonal seams.
  const byPoint = new Map();
  for (const [key, w] of [...walls].sort((a, b) => b[1].width - a[1].width)) {
    const starts = key.split("/");
    const match = starts
      .flatMap((s) => byPoint.get(s) || [])
      .find((other) => {
        const delta = other.dx * w.dy - other.dy * w.dx;
        if (Math.abs(delta) * w.width > 0.165 || Math.abs(delta) > 0.02) return false;
        const shift = (w.x - other.x) * other.dx + (w.y - other.y) * other.dy;
        const end = shift + w.width * (other.dx * w.dx + other.dy * w.dy);
        return Math.min(shift, end) >= -0.16 && Math.max(shift, end) <= other.width + 0.16;
      });
    if (match) {
      match.points.push(...w.points);
      match.low = Math.min(match.low, w.low);
      match.top = Math.max(match.top, w.top);
      match.area += w.area;
      walls.delete(key);
    }
    for (const s of starts) {
      if (!byPoint.has(s)) byPoint.set(s, []);
      byPoint.get(s).push(match || w);
    }
  }
  return { walls, roofs };
}

function bodyHeight(walls, peak) {
  // Favor the predominant top of street-facing walls over isolated spires,
  // chimneys, penthouses and the short retaining walls of a podium.
  const heights = new Map();
  for (const w of walls.values()) {
    if (w.low > 6 || w.top < 8) continue;
    const level = Math.round(w.top / 2);
    heights.set(level, (heights.get(level) || 0) + w.area);
  }
  let best = 0,
    h = peak;
  for (const [level, area] of heights) {
    if (area > best) {
      best = area;
      h = level * 2;
    }
  }
  return h;
}

// Split selected triangles at the eave so that full window rows cannot
// be sliced diagonally by a gable. Keep the city vertices and wall plane.
function cutAtHeight(points, height) {
  const lower = [],
    upper = [];
  for (let i = 0; i < points.length; i += 3) {
    const a = [],
      b = [];
    for (let n = 0; n < 3; n++) {
      const p = points[i + n],
        q = points[i + ((n + 1) % 3)];
      if (p[2] <= height) a.push(p);
      if (p[2] >= height) b.push(p);
      if ((p[2] - height) * (q[2] - height) < 0) {
        const t = (height - p[2]) / (q[2] - p[2]);
        const edge = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), height];
        a.push(edge);
        b.push(edge);
      }
    }
    for (let j = 2; j < a.length; j++) lower.push(a[0], a[j - 1], a[j]);
    for (let j = 2; j < b.length; j++) upper.push(b[0], b[j - 1], b[j]);
  }
  return [lower, upper];
}

const concrete = new Set([
  "garage",
  "garageGray",
  "screen",
  "terrace",
  "terraceLow",
  "terraceEnd",
  "green",
  "fins",
  "panels",
  "frame",
  "cage",
  "library",
  "ashlar",
  "arch",
  "buff",
]);
const historicBrick = ["collegiate", "shutters", "whiteSash"];
function eaves(w, kind) {
  if (
    ![...historicBrick, "boards", "clapboard", "stone", "brick"].includes(kind) ||
    w.low >= 1 ||
    w.top < 12 ||
    w.width < 8
  )
    return null;
  const ratio = w.area / (w.width * (w.top - w.low));
  if (ratio > 0.97 || ratio < 0.6) return null;
  let left = -Infinity,
    right = -Infinity;
  for (const p of w.points) {
    const u = (p[0] - w.x) * w.dx + (p[1] - w.y) * w.dy;
    if (u < 0.3) left = Math.max(left, p[2]);
    if (u > w.width - 0.3) right = Math.max(right, p[2]);
  }
  const eave = Math.min(left, right);
  if (eave < 8 || Math.abs(left - right) > 2 || w.top - eave < 2.5) return null;
  const [lower, upper] = cutAtHeight(w.points, eave);
  w.points = lower;
  w.top = eave;
  w.area = 0;
  for (let i = 0; i < lower.length; i += 3) {
    const a = lower[i],
      b = lower[i + 1],
      c = lower[i + 2];
    const u = (b[0] - a[0]) * w.dx + (b[1] - a[1]) * w.dy,
      v = (c[0] - a[0]) * w.dx + (c[1] - a[1]) * w.dy;
    w.area += Math.abs(u * (c[2] - a[2]) - v * (b[2] - a[2])) * 0.5;
  }
  return upper;
}

function prepareWall(w, kind, h, story, row, dist, route) {
  const [bay] = profiles[kind],
    { x, y, width, dx, dy, top, low } = w;
  const count = Math.max(1, Math.round(width / bay));
  const span = width / count;
  const cut = top - low;
  const aspect = Math.abs(w.area / (cut * width) - 1);
  const dormer =
    low > 16 &&
    cut > 4 &&
    cut < 8 &&
    aspect < 0.08 &&
    width > 4 &&
    width < 10 &&
    historicBrick.includes(kind);
  const plain =
    !dormer &&
    ((low > 16 && width < 10 && cut > 8 && historicBrick.includes(kind)) ||
      span < bay * 0.56 ||
      cut < story * 0.64 ||
      kind === "plain" ||
      (low > 3 && aspect > 0.29 && cut < 1.2 * story));
  // Keep the pattern on adjoining full-height wings at the same elevation.
  const anchor = low < 1 ? 0 : low;
  const tall = Math.abs(top - h) < 2 && anchor === 0;
  const floors = Math.max(1, Math.round((top - anchor) / story));
  const band = tall ? story : (top - anchor) / floors;
  const surface = plain
    ? concrete.has(kind) || ["stone", "ribbon", "glass", "shop"].includes(kind)
      ? "membrane"
      : "plain"
    : kind;
  const layout = { count, span, band, anchor, floors, surface, relief: false };
  if (kind === "terrace" && [4993, 15847, 4926].includes(row) && width < 45 && !plain)
    layout.surface = "terraceEnd";
  if (dist < 225 && width > 5 && low < 3 && top > 8 && aspect < 0.012 && !plain) {
    const [east, north, range] = nearest(route, x + dx * width * 0.5, y + dy * width * 0.5);
    const alignment = east * dy - north * dx;
    if ((row === 5125 || range < 310) && Math.abs(alignment) > 0.14) {
      layout.sign = alignment >= 0 ? 1 : -1;
      layout.relief = true;
      layout.range = range;
      if (width >= 19 && low < 0.5 && band > 8.1 && range < 215 && Math.abs(alignment) > 0.63)
        layout.score = (Math.abs(alignment) * Math.min(width, 55)) / (range + 15);
    }
  }
  return layout;
}

// Real geometry for raking light along the route. A shallow projection has
// a visible face, top and return(s), and a shaded underside. All dimensions
// are fractions of the supporting wall or floor, in survey feet.
function details(batch, w, kind, row, entry) {
  const { x, y, dx, dy, width, top, layout } = w;
  const { span, band, sign, count, floors, range } = layout;
  const [, , fw, fh] = profiles[kind];
  const historic = historicBrick.includes(kind) || ["stone", "courtyard", "ashlar"].includes(kind);
  const modern =
    concrete.has(kind) ||
    ["ribbon", "glass", "shop", "mather", "tenTen", "rivermark", "brickGrid", "oneMain"].includes(kind);
  const tone = [15700, 16957, 16655, 6297].includes(row)
    ? 0xfff8ec
    : kind === "mill"
      ? 0xaa9174
      : modern
        ? 0xbbc0c3
        : trim;
  const point = (u, z, d) => [x + u * dx + dy * d * sign, y + u * dy - dx * d * sign, z];
  function face(u, v, a, b, d, c, shade = 1) {
    batch.quad(point(u, a, d), point(v, a, d), point(v, b, d), point(u, b, d), c, shade);
  }
  function strip(u, v, a, b, d, c, returns = false) {
    if (v <= u || a >= b) return;
    const pa = point(u, a, d),
      pb = point(v, a, d),
      pc = point(v, b, d),
      pd = point(u, b, d);
    batch.quad(pa, pb, pc, pd, c);
    batch.quad(pd, pc, point(v, b, 0), point(u, b, 0), c);
    batch.quad(pa, pb, point(v, a, 0), point(u, a, 0), c, 0.44);
    if (returns) {
      batch.quad(pa, pd, point(u, b, 0), point(u, a, 0), c, 0.78);
      batch.quad(pb, pc, point(v, b, 0), point(v, a, 0), c, 0.78);
    }
  }
  const eave = Math.min(1.35, band * 0.105);
  strip(0, width, top - eave * 0.5, top, 0.63, tone);
  strip(0, width, top - eave, top - eave * 0.5, 0.34, tone);
  face(0, width, top - eave * 1.18, top - eave, 0.06, umber, 0.58);
  strip(0, width, 0.03, Math.min(band * 0.127, 1.48), 0.225, stone);
  if (historic) {
    strip(0, width, band - 0.05, Math.min(top, band + 0.43), 0.35, stone);
    if (width > 9) {
      strip(0, 0.58, 0.3, top - eave, 0.19, stone, true);
      strip(width - 0.58, width, 0.3, top - eave, 0.19, stone, true);
    }
  }
  if ([16957, 16655, 6297, 15700].includes(row) && width > 10 && top > 21) {
    for (let u = 0.53; u < width - 0.45; u += 1.38)
      strip(u - 0.22, u + 0.22, top - eave - 0.39, top - eave, 0.46, tone, true);
    if (row === 6297)
      for (let u = span; u < width - 1; u += 4 * span)
        strip(u - 0.65, u + 0.65, 0.15, top - eave, 0.39, tone, true);
  }
  if (["terrace", "terraceLow", "garage", "garageGray", "screen"].includes(kind)) {
    if (layout.surface === "terraceEnd") return;
    const depth = kind === "terrace" ? 1.52 : 0.39;
    for (let i = 1; i < floors; i++) strip(0, width, i * band - 0.38, i * band + 0.14, depth, 0xddd7c8, true);
    return;
  }
  if (kind === "mather") {
    // The tower has blank concrete ends interrupted by one vertical line
    // of openings, and panels separated by deep horizontal concrete bands.
    const edge = width < 55 ? (width - span) / 2 : 2.5;
    for (const a of [0, width - edge]) strip(a, a + edge, 0.25, top, 0.35, 0xd7c8ad, true);
    if (width >= 55) {
      for (const floor of [4, 9, 14, 19]) {
        const z = Math.min(floor * band, top);
        strip(2.5, width - 2.5, z - band, z, 0.43, 0xd9cdb6, true);
        if (floor < 19)
          for (let bay = 1; bay < count; bay++) {
            const u = bay * span;
            face(u - 2.25, u + 2.25, z - band * 0.68, z - band * 0.32, 0.49, 0x747875);
          }
      }
    }
  } else if (kind === "tenTen" || kind === "rivermark") {
    for (let bay = 0; bay <= count; bay++) {
      const u = bay * span,
        rw = kind === "tenTen" ? 0.41 : 0.19;
      strip(
        Math.max(0, u - rw),
        Math.min(width, u + rw),
        0.25,
        top - eave,
        0.49,
        kind === "tenTen" ? trim : iron,
        true,
      );
    }
    if (kind === "tenTen")
      for (let i = 1; i < floors; i++) strip(0, width, band * i - 0.18, band * i + 0.13, 0.3, trim);
  } else if (kind === "oneMain" || row === 15698 || row === 17099 || kind === "cage") {
    return;
  } else if (kind === "ashlar") {
    strip(0, width, 9.85, 10.43, 0.52, trim);
    strip(0, width, top - 2.2, top - 1.66, 0.72, trim);
  } else if (modern || kind === "mill") {
    for (let i = 1; i < floors; i++) strip(0, width, band * i - 0.27, band * i + 0.24, 0.39, tone);
    for (let j = 1; j < count; j++) {
      const u = span * j;
      strip(u - 0.2, u + 0.2, 0.5, top - eave, 0.26, kind === "glass" ? iron : tone, true);
    }
  }
  if (row === 15700) strip(0, width, band - 0.2, band + 0.24, 0.43, trim);
  const doorIndex = entry ? Math.floor((count - 1) * 0.5) : -1;
  if (!modern && range < 176) {
    for (let i = 0; i < Math.min(6, floors); i++)
      for (let j = 0; j < count; j++) {
        if ((i === 0 && (j === doorIndex || row === 15700)) || ((row === 3477 || row === 3505) && i === 1))
          continue;
        const u = (j + 0.5) * span,
          sill = band * (i + 0.51 - 0.5 * fh),
          lintel = band * (i + 0.51 + 0.5 * fh);
        const a = span * fw * 0.5 + 0.3;
        strip(u - a, u + a, sill - 0.32, sill, 0.34, tone, true);
        if (historic && i < 3 && range < 130) strip(u - a, u + a, lintel, lintel + 0.4, 0.25, tone, true);
      }
  }
  if (!entry || [3970, 5365, 5125, 6729, 6435].includes(row)) return;
  const u = (doorIndex + 0.5) * span;
  if (row === 16845 && width > 40) {
    for (let step = 0; step < 5; step++)
      strip(u - 7, u + 7, step * 0.53, (step + 1) * 0.53, 6.6 - step * 0.97, stone, true);
    strip(u - 7.4, u + 7.4, band - 0.4, band + 0.25, 2.6, trim, true);
    for (const side of [-1, 1]) {
      const post = u + side * 6;
      strip(post - 0.44, post + 0.44, 2.6, band - 0.4, 1.9, trim, true);
    }
  }
  const rw = Math.min(span * 0.46, 5.6),
    rh = band * 0.84;
  const dark = kind === "mill" ? iron : row % 2 ? 0x264341 : 0x58342a;
  face(u - rw, u + rw, 0.06, rh, 0.28, iron, 0.54);
  for (const side of [-1, 1]) {
    const x = u + side * rw * 0.89;
    strip(x - 0.11 * rw, x + 0.11 * rw, 0.03, rh, 0.48, tone, true);
    const c = u + side * rw * 0.365;
    face(c - rw * 0.35, c + rw * 0.35, 0.14, rh * 0.74, 0.34, dark);
    face(c - rw * 0.268, c + rw * 0.268, rh * 0.315, rh * 0.665, 0.37, 0x536169);
    face(c - 0.07, c + 0.07, rh * 0.315, rh * 0.665, 0.38, iron);
    face(c - rw * 0.27, c + rw * 0.27, 0.42, rh * 0.245, 0.38, dark, 0.62);
    const handle = u + side * 0.31;
    face(handle - 0.065, handle + 0.065, 2.8, 4.05, 0.43, 0xd8af68);
  }
  face(u - rw * 0.73, u + rw * 0.73, rh * 0.77, rh * 0.94, 0.37, 0x64767c);
  strip(u - rw, u + rw, rh * 0.96, rh + 0.22, modern ? 1.94 : 1.15, tone, true);
  // Low landing and threshold stop short of the road. A pad does not
  // establish a mapped entrance, a stair count or a through path.
  const reach = clamp((range - 30) * 0.3, 1.4, 4.4);
  strip(u - rw, u + rw, -0.08, 0.48, reach, stone, true);
  strip(u - rw, u + rw, 0.48, 0.66, reach * 0.59, tone, true);
  strip(u - rw, u + rw, 0.66, 0.82, reach * 0.31, stone, true);
}

// Shallow applied trim on the original square and octagonal Dunster faces.
// No substitute drum or roof. The center here only selects the outside face.
function dunsterTrim(batch, w) {
  const { x, y, width, dx, dy, top } = w;
  const s = Math.sign((x + 1047) * dy - (y + 3383) * dx);
  const p = (u, h, d) => [x + u * dx + s * d * dy, y + u * dy - s * d * dx, h];
  const ivory = 0xf9f6ec,
    shade = 0xb1aaa0,
    gold = 0xeac576,
    dark = 0x29333d;
  function band(u, v, lo, hi, d, color) {
    const a = p(u, lo, d),
      b = p(v, lo, d),
      c = p(v, hi, d),
      e = p(u, hi, d);
    batch.quad(a, b, c, e, color);
    batch.quad(a, b, p(v, lo, 0), p(u, lo, 0), shade, 0.68);
    batch.quad(e, c, p(v, hi, 0), p(u, hi, 0), ivory);
    batch.quad(a, e, p(u, hi, 0), p(u, lo, 0), shade);
    batch.quad(b, c, p(v, hi, 0), p(v, lo, 0), shade);
  }
  const mid = width / 2;
  const arc = (h, a, r, d) => p(mid + Math.cos(a) * r, h + Math.sin(a) * r, d);
  function ring(h, r, outer, steps, d, color) {
    for (let i = 0; i < steps; i++) {
      const a = (i * Math.PI) / 16,
        b = ((i + 1) * Math.PI) / 16;
      batch.quad(arc(h, a, r, d), arc(h, a, outer, d), arc(h, b, outer, d), arc(h, b, r, d), color);
    }
  }
  if (Math.abs(top - 122.95) < 0.1) {
    for (const [base, height, depth] of [
      [91.25, 1.2, 0.8],
      [92.45, 0.8, 0.48],
      [98, 0.55, 0.39],
      [115.8, 0.7, 0.65],
      [120.8, 0.7, 0.5],
      [121.5, 1.45, 0.95],
    ])
      band(-depth * 0.4, width + depth * 0.4, base, base + height, depth, ivory);
    for (const edge of [0, width - 0.72]) band(edge, edge + 0.72, 93.25, 120.8, 0.36, ivory);
    const r = width * 0.231;
    band(mid - r, mid + r, 99, 111, 0.11, dark);
    ring(111, 0, r, 16, 0.11, dark);
    ring(111, r, r + 0.52, 16, 0.18, shade);
    ring(111, r + 0.52, r + 0.8, 16, 0.26, ivory);
    band(mid - r - 0.54, mid - r, 99, 111, 0.18, shade);
    band(mid + r, mid + r + 0.54, 99, 111, 0.18, shade);
    band(mid - r - 0.8, mid + r + 0.8, 98.6, 99.1, 0.52, ivory);
  } else if (Math.abs(top - 91.25) < 0.1) {
    band(-0.23, width + 0.23, 90.25, 91.25, 0.6, ivory);
    band(0, width, 76.8, 77.5, 0.42, ivory);
    if (width < 13) return;
    const h = 85.95;
    ring(h, 0, 3.71, 32, 0.18, 0x972331);
    ring(h, 3.71, 4.09, 32, 0.23, gold);
    ring(h, 4.09, 4.28, 32, 0.27, ivory);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      batch.quad(
        arc(h, a - 0.039, 2.8, 0.25),
        arc(h, a - 0.039, 3.52, 0.25),
        arc(h, a + 0.039, 3.52, 0.25),
        arc(h, a + 0.039, 2.8, 0.25),
        gold,
      );
    }
    band(mid - 0.11, mid + 0.11, h, h + 3, 0.34, gold);
    band(mid + Math.min(0, s * 2.25), mid + Math.max(0, s * 2.25), h - 0.16, h + 0.16, 0.33, gold);
  }
}

function building(batch, record, route, vertices, peak) {
  const [row, dist, kind, levels, , , indices] = record;
  const palette = tones[kind] || [0xffffff];
  const tint = rgb(colorByRow[row] || palette[row % palette.length]);
  const { walls, roofs } = surfaces(vertices, indices);
  const h = bodyHeight(walls, peak);
  const usual = profiles[kind][1];
  const reported = levelsByRow[row] || Math.floor(levels);
  const floors =
    reported && h / reported > 7.5 && h / reported < 19 ? reported : Math.max(1, Math.round(h / usual));
  const story = clamp(h / floors, 7.5, 21);
  const roofColor = rgb(row === 5365 ? 0xb36747 : row === 16559 ? 0xfffbed : 0xffffff);
  for (const [a, b, c, slope] of roofs) {
    const high = Math.min(a[2], b[2], c[2]);
    const tower = (row === 5275 && high >= 80) || (row === 17923 && high >= 80);
    const paint = tower
      ? rgb(
          row === 5275 && high >= 119
            ? 0x9f4333
            : row === 17923 && high >= 159
              ? 0xd2a542
              : row === 17923 && high >= 135
                ? 0x396086
                : 0xece5d4,
        )
      : roofColor;
    const layer =
      (row === 4091 && high > 294) || row === 5365 || row === 16559 || tower
        ? layers.paint
        : slope > 0.985
          ? layers.membrane
          : layers.slate;
    const start = batch.layer.length;
    for (const p of [a, b, c]) batch.vertex(p, p[0] / 30, p[1] / 30, layer, paint, 0.87);
    batch.index.push(start, start + 1, start + 2);
  }
  let doorway = null;
  for (const wall of walls.values()) {
    const gable = eaves(wall, kind);
    if (gable) {
      for (const p of gable) {
        const brick = historicBrick.includes(kind) || kind === "brick";
        batch.index.push(batch.layer.length);
        batch.vertex(
          p,
          ((p[0] - wall.x) * wall.dx + (p[1] - wall.y) * wall.dy) / 27,
          -p[2] / 33,
          brick ? layers.plain : layers.paint,
          brick ? tint : rgb(kind === "stone" ? trim : 0xd5d0c2),
        );
      }
    }
    wall.layout = prepareWall(wall, kind, h, story, row, row === 5125 || row === 6297 ? 0 : dist, route);
    if (row === 16958 && wall.low < 2 && wall.layout.surface === "arcade") {
      wall.layout.band = wall.top;
      wall.layout.floors = 1;
    }
    if (row === 16960 && wall.width > 36 && wall.low < 1 && wall.top > 20 && wall.x < -2383) {
      Object.assign(wall.layout, {
        relief: true,
        sign: -1,
        range: 62,
        score: 1,
        count: 5,
        span: wall.width / 5,
      });
    }
    if (row === 5125 && wall.width < 55) {
      wall.layout.count = 5;
      wall.layout.span = wall.width / 5;
    }
    if (wall.layout.score > (doorway?.layout.score || 0)) doorway = wall;
  }
  for (const w of walls.values()) {
    const { surface, anchor, span, band, relief } = w.layout;
    const start = batch.layer.length;
    let faces = [[w.points, layers[surface]]];
    if (row === 16960 && w.low > 19 && w.width > 25) faces = [[w.points, layers.slate, rgb(0xe7effa)]];
    if (row === 4091) {
      // MIT List describes Pei's 9 x 18 recessed window grid. Leave the
      // fins at either end and the radome free of additional window rows.
      const end = rgb(0xd3c7b5);
      faces = [[w.points, layers.paint, w.low > 274 && w.top > 293 ? rgb(0xf2eee6) : end]];
      if (w.low < 1 && w.width > 80) {
        const [foot, shaft] = cutAtHeight(w.points, 30);
        const [grid, attic] = cutAtHeight(shaft, 262.05);
        faces = [
          [foot, layers.glass, rgb(0x747878), 0, 30],
          [grid, layers.green, tint, 30, (262.05 - 30) / 18, w.width / 9],
          [attic, layers.paint, end],
        ];
      }
    }
    if (row === 17019) {
      faces = [[w.points, layers.paint, rgb(0xc9bca7)]];
      if (w.low < 1 && w.top > 35) {
        const [base, sides] = cutAtHeight(w.points, 22);
        faces = [
          [base, layers.glass, rgb(0x85817a), 0, 22],
          [sides, layers.fins, tint, 22, (w.top - 22) / 4],
        ];
      }
    }
    // Split at actual wall levels without changing the footprint. All the
    // materials stay in a single atlas draw, including open parking bays.
    if (row === 16559) {
      const [sides, top] = cutAtHeight(w.points, 11.1);
      faces = [
        [sides, layers.ribbon, tint, 0, 11.1],
        [top, layers.paint, rgb(0xf5efe3)],
      ];
    }
    if (surface === kind && w.low < 1) {
      if ([16655, 16957].includes(row)) faces = [[w.points, layers.whiteSash]];
      if (row === 14071) {
        const midX = w.x + (w.dx * w.width) / 2;
        const lobby = midX > 8610 && midX < 8641 && w.y < -5730;
        const deck = Math.min(37.14, w.top);
        const [base, upper] = cutAtHeight(w.points, deck);
        faces = [
          [base, lobby ? layers.glass : layers.garage, tint, 0, deck / Math.max(1, Math.round(deck / 10))],
          [
            upper,
            lobby ? layers.glass : layers.oneMain,
            tint,
            deck,
            (w.top - deck) / Math.max(1, Math.round((w.top - deck) / 12.8)),
          ],
        ];
      } else if ([16845, 15700, 17099, 16575, 14016, 16977].includes(row) && w.top > 20) {
        const z = row === 16845 ? 10.29 : row === 16575 ? 12 : band;
        const lowerKind = [14016, 16977].includes(row) ? "glass" : row === 17099 ? "arch" : "plinth";
        const [base, upper] = cutAtHeight(w.points, z);
        faces = [
          [base, layers[lowerKind], rgb(0xffffff), 0, z],
          [upper, layers[surface], tint, z, (w.top - z) / Math.max(1, w.layout.floors - 1)],
        ];
      } else if (row === 15698 && w.top > 25) {
        const [base, upper] = cutAtHeight(w.points, 10);
        const [arcade, attic] = cutAtHeight(upper, 32);
        faces = [
          [base, layers.plinth, tint, 0, 10],
          [arcade, layers.arch, tint, 10, 22],
          [attic, layers.ashlar, tint, 32, Math.max(1, w.top - 32)],
        ];
      } else if (row === 15774 && w.top > 45) {
        const [below, top] = cutAtHeight(w.points, w.top - band);
        faces = [
          [below, layers.mill],
          [top, layers.millTop],
        ];
      }
    }
    // Retain the complete registered Dunster mesh, including the lantern.
    // The older Lowell study also contains its full bell tower geometry.
    if ((row === 5275 || row === 17923) && w.top > 81) {
      const [below, upper] = cutAtHeight(w.points, row === 5275 ? 74 : 81);
      const [body, crown] = cutAtHeight(upper, row === 5275 ? 122.95 : 137);
      faces = [
        [below, layers[surface]],
        [body, layers.paint, rgb(0xeee9dc)],
        [crown, layers.paint, rgb(row === 5275 ? 0x9f4333 : 0x396086)],
      ];
    }
    if (row === 16957 && w.top >= 84) {
      const [lower, clock] = cutAtHeight(w.points, 66);
      faces = [
        [lower, layers[surface]],
        [clock, layers.plain],
      ];
    }
    if ((row === 3477 || row === 3505) && w.low < 1 && w.top >= band * 2 && surface === "dorm") {
      const [first, above] = cutAtHeight(w.points, band);
      const [ribbon, last] = cutAtHeight(above, 2 * band);
      faces = [
        [first, layers.dorm],
        [ribbon, layers.ribbon],
        [last, layers.dorm],
      ];
    }
    for (const [points, layer, faceTint = tint, base = anchor, step = band, bay = span] of faces)
      for (const p of points) {
        const u = ((p[0] - w.x) * w.dx + (p[1] - w.y) * w.dy) / bay;
        const v = (p[2] - base) / step;
        const shade = 0.63 + 0.37 * clamp(p[2] / 20, 0, 1);
        batch.vertex(p, (u + (row % 3)) / 3, (-v + ((row % 7) % 3)) / 3, layer, faceTint, shade);
      }
    for (let i = start; i < batch.layer.length; i++) batch.index.push(i);
    if (relief && row !== 17019 && row !== 16559) details(batch, w, kind, row, w === doorway);
    if (row === 17167 && w.low < 1 && w.y < -5547 && w.dx > 0.98 && w.width > 18) {
      // South-facing lobby only. The street is on the right of this edge.
      const point = (u, z, d) => [w.x + w.dx * u + w.dy * d, w.y + w.dy * u - w.dx * d, z];
      const strip = (x, y, width, h, d, color) =>
        batch.quad(
          point(x, y, d),
          point(x + width, y, d),
          point(x + width, y + h, d),
          point(x, y + h, d),
          color,
        );
      const middle = w.width / 2;
      batch.quad(
        point(0, 0.1, 0),
        point(w.width, 0.1, 0),
        point(w.width, 0.1, 10),
        point(0, 0.1, 10),
        0xb6b3a6,
      );
      for (const side of [-1, 1]) {
        const x = middle + (side === -1 ? -4.3 : 0.1);
        strip(x, 0.08, 4.2, 9.4, 0.15, 0x292d2f);
        strip(x + 0.26, 0.58, 3.68, 8.6, 0.17, 0x436071);
        strip(x + (side === -1 ? 3.52 : 0.46), 2.5, 0.12, 4.4, 0.2, 0xd1cebc);
        strip(middle + side * 6 - 0.14, 0, 0.28, 12, 0.27, 0x282f33);
      }
      strip(0, 11.8, w.width, 1.13, 5.8, 0x292e32);
      strip(0, 12.86, w.width, 0.14, 5.82, 0xc6c1b2);
      for (const h of [11.8, 12.93])
        batch.quad(point(0, h, 0), point(w.width, h, 0), point(w.width, h, 5.8), point(0, h, 5.8), 0x393d42);
      for (const edge of [0, w.width])
        batch.quad(
          point(edge, 11.8, 0),
          point(edge, 12.93, 0),
          point(edge, 12.93, 5.8),
          point(edge, 11.8, 5.8),
          0x31383b,
        );
    }
    if (row === 5275 && w.top > 81) dunsterTrim(batch, w);
  }
}

export function buildingSectors(route, data) {
  const sectors = new Map();
  // Two current IDs once shared the Hyatt model. Draw the registered
  // hotel's low vault only if its separately selectable successor is absent.
  const hasPavilion = data.some((r) => r[0] === 16559 && r[7] === "999-4974");
  for (const record of data) {
    const xyz = record[5],
      vertices = [];
    let x = 0,
      y = 0,
      h = 0;
    for (let i = 0; i < xyz.length; i += 3) {
      const a = xyz[i] / 10,
        b = xyz[i + 1] / 10,
        c = xyz[i + 2] / 10;
      vertices.push([a, b, c, Math.round(xyz[i] * 10) * 1e6 + Math.round(xyz[i + 1] * 10)]);
      x += a;
      y += b;
      h = Math.max(h, c);
    }
    const key = Math.floor(x / vertices.length / 570) + "," + Math.floor(y / vertices.length / 570);
    let sector = sectors.get(key);
    if (!sector) sectors.set(key, (sector = new Sector()));
    sector.rows.push([sector.index.length / 3, record[0]]);
    if (hasPavilion && record[0] === 3476 && record[7] === "750-5") {
      const indices = record[6],
        kept = [];
      for (let i = 0; i < indices.length; i += 3) {
        const tri = indices.slice(i, i + 3);
        if (tri.every((k) => vertices[k][0] > 1900 && vertices[k][1] < -8762 && vertices[k][2] < 21))
          continue;
        kept.push(...tri);
      }
      const hotel = record.slice();
      hotel[6] = kept;
      building(sector, hotel, route, vertices, h);
    } else building(sector, record, route, vertices, h);
  }
  return sectors;
}

export function addBuildings(scene, route, data) {
  const mat = buildingFinish();
  const group = new T.Group();
  group.name = "Cambridge buildings";
  for (const [key, sector] of buildingSectors(route, data)) {
    const mesh = sector.finish(mat);
    mesh.name = "River block " + key;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}
