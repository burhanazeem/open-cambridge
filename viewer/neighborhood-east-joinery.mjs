// Local wall coordinates in Walk feet. The façade kit only paints details.
// See walk/NEIGHBORHOOD-EAST.md for site-specific observations and limits.
import { archTrim, arched, roundHead } from "./district-stonework.mjs";

export const coal = 0x303437,
  iron = 0x465052,
  ink = 0x202528,
  zinc = 0x8d999c,
  nickel = 0xb5bec0,
  white = 0xe0ded5,
  sand = 0xc6bca9,
  granite = 0x968d82,
  oxblood = 0x794134,
  fired = 0xac5e43,
  brass = 0xc5904f;

export function site(id, name, kind, tone, floors, bearing, use, detail = {}) {
  return { id, name, kind, tone, floors, bearing, use, blank: true, ...detail };
}
export function facing(f, bearing, span = 4) {
  return Math.abs(((f.bearing - bearing + 540) % 360) - 180) < span;
}
export function interval(span, pitch, minWidth) {
  return Math.min(Math.floor(span / minWidth), Math.max(1, Math.round(span / pitch)));
}

// A short door sill rests on the modeled grade. The terrain in Walk can
// differ from the building's common base by several feet at a single jamb.
export function ground(f, x, d = 0.4) {
  return (f.rise?.(x, d) ?? 0) + 0.39;
}
export function paving(p, x, width, depth) {
  const l = x - width / 2,
    r = x + width / 2;
  p.apron([
    [l, 0],
    [r, 0],
    [r, depth],
    [l, depth],
  ]);
}
export function door(f, p, x, width, h, frame = coal, z = 0.48, y = ground(f, x, z), kind = 3) {
  const n = width > 5.1 ? 2 : 1;
  const w = width / n,
    bottom = y + 0.16;
  p.box(x, y - 0.66, z * 0.5, width + 0.28, 0.82, z * 2 + 0.35, granite);
  p.box(x, bottom, z, width, h, 0.24, frame);
  for (let i = 0; i < n; i++) {
    const u = x + (i + 0.5 - n * 0.5) * w,
      side = i ? -1 : 1;
    p.glass(u, bottom + 0.33, z + 0.136, w - 0.33, h - 0.56, kind, 0.83);
    if (!f.fine) continue;
    p.box(u, bottom + 0.04, z + 0.141, w - 0.17, 0.26, 0.06, zinc);
    const handle = u + side * (w / 2 - 0.36);
    p.box(handle, bottom + 2.31, z + 0.324, 0.094, 2.14, 0.098, nickel);
    for (const v of [2.5, 4.2]) p.box(handle, bottom + v, z + 0.239, 0.118, 0.106, 0.228, nickel);
  }
}
export function shade(p, x, y, w, depth, finish, edge = iron) {
  p.box(x, y, depth / 2, w, 0.34, depth, finish);
  p.box(x, y - 0.075, depth - 0.07, w + 0.1, 0.54, 0.163, edge);
  p.box(x, y - 0.044, depth * 0.5, w - 0.16, 0.044, depth - 0.33, 0x676461);
}
export function metalBand(p, w, y, h, d, c) {
  p.box(w / 2, y, d * 0.44, w, h, d, c);
}

// Use one sheet of glazing for each factory opening. Narrow applied steel
// bars keep the proportions of the old panes without splitting reflections.
export function factorySash(f, p, x, y, w, h, panes, frame = iron, header = fired, arch = 0, kind = 1) {
  const { box, glass } = p;
  const simple = !f.fine && (f.mobile || f.dist > 300);
  const d = f.fine ? 0.09 : 0.17;
  if (!simple) box(x, y - 0.04, 0.05, w + 0.3, h + 0.25, 0.14, ink);
  glass(x, y, 0.142, w, h, kind);
  if (simple) return;
  box(x, y - 0.28, 0.196, w + 0.68, 0.28, 0.67, sand);
  if (arch) {
    const radius = w / 2 + 0.04;
    arched(p, x, y + h, 0.152, radius, arch, y + h - 0.09, ink);
    archTrim(p, x, y + h, 0.173, radius, arch, 0.49, header);
    if (f.fine && !f.mobile) roundHead(p, x, y + h, 0.196, radius, arch, 0.45, header, oxblood, 11);
  } else box(x, y + h + 0.08, 0.125, w + 0.53, 0.48, 0.43, header);
  for (let k = 1; k < panes; k++) {
    if (!f.fine && k !== panes / 2) continue;
    box(x + (k / panes - 0.5) * w, y, 0.18, d, h, 0.12, frame);
  }
  const rows = f.fine ? Math.max(2, Math.round(h / 2.4)) : 2;
  for (let k = 1; k < rows; k++)
    box(x, y + (h * k) / rows, 0.193, w, k * 2 === rows ? 0.16 : d, 0.132, frame);
  if (f.fine) for (const side of [-1, 1]) box(x + side * (w / 2 + 0.028), y, 0.163, 0.173, h, 0.28, frame);
}

// Narrow frame around a row of panes. Cap the requested subdivision count
// before constructing the sill and jambs to keep clipped returns tidy.
export function ribbon(f, p, x, y, w, h, n, kind = 5, frame = zinc, z = 0.162) {
  if (w < 0.75 || h < 0.62) return;
  const count = Math.max(1, Math.min(n, Math.floor(w / 0.96)));
  const width = w / count;
  const edge = f.fine ? 0.112 : 0.148;
  for (let i = 0; i < count; i++) p.glass(x + (i + 0.5 - count / 2) * width, y, z, width - edge, h, kind);
  if (!f.fine && (f.dist > 256 || f.mobile)) return;
  p.box(x, y - 0.14, z - 0.02, w, 0.18, 0.29, frame);
  for (let j = 0; j <= count; j++) {
    if (!f.fine && j % 2 && j !== count) continue;
    p.box(x + (j - count / 2) * width, y, z + 0.018, edge + 0.045, h, 0.242, frame);
  }
  if (f.fine) p.box(x, y + h - 0.09, z + 0.01, w, 0.119, 0.226, frame);
}

// Trace a metal joint on the roof in local xyz. Chamfer the visible strip
// up from the roof plane so the light differs on the two sides.
export function seam(p, a, b, width, color, lip = width * 0.42) {
  const [x, y, z] = a,
    [X, Y, Z] = b,
    span = Math.hypot(X - x, Z - z);
  if (span < 0.05) return;
  const ox = ((Z - z) * width) / (span * 2),
    oz = ((x - X) * width) / (span * 2);
  for (const s of [-1, 1]) {
    p.form(
      [
        [x + s * ox, y + 0.044, z + s * oz],
        [X + s * ox, Y + 0.044, Z + s * oz],
        [X, Y + 0.044 + lip, Z],
        [x, y + 0.044 + lip, z],
      ],
      0,
      color,
      "plan",
    );
  }
}

// At regular intervals in plan, intersect lines with each *actual*
// sloping roof triangle. Transparent gaps and courtyards stay open.
export function standingSeams(f, p, spacing, hex, accept = () => true) {
  if (!f.roof || f.mobile || !f.fine) return;
  for (const tri of f.roof) {
    const local = tri.map(([x, y, h]) => [
      (x - f.X) * f.u + (y - f.Y) * f.v,
      h - (f.base || 0),
      (x - f.X) * f.v - (y - f.Y) * f.u,
    ]);
    if (!accept(local)) continue;
    const [[x, y, z], [X, Y, Z], [a, b, c]] = local;
    const nx = (Y - y) * (c - z) - (Z - z) * (b - y),
      nz = (X - x) * (b - y) - (Y - y) * (a - x);
    if (Math.hypot(nx, nz) < 0.001) continue;
    const len = Math.hypot(nx, nz),
      axis = ([x, , z]) => (x * nz - z * nx) / len;
    const t = local.map(axis);
    for (let i = Math.ceil(Math.min(...t) / spacing); i <= Math.max(...t) / spacing; i++) {
      const d = i * spacing,
        cut = [];
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3;
        if (t[j] < d === t[k] < d) continue;
        const q = (d - t[j]) / (t[k] - t[j]);
        cut.push(local[j].map((v, r) => v + q * (local[k][r] - v)));
      }
      if (cut.length === 2) seam(p, cut[0], cut[1], 0.135, hex, 0.097);
    }
  }
}

// An upper story of folded cladding with slit vents. Most mechanical
// penthouses are seen obliquely, so draw the individual blades only on
// selected long street-facing enclosures at close range.
export function mechanical(f, p, plate = 0x969fa0, slats = 0x6f7c7e) {
  const { w, h, fine } = f;
  f.tone = plate;
  f.kind = "metal";
  if (w < 6 || h < 3.2 || f.dist > 348) return;
  metalBand(p, w, h - 0.43, 0.43, 0.66, plate);
  if (w > 24 && h > 7.2) {
    metalBand(p, w, h * 0.24, h * 0.49, 0.25, slats);
    if (fine && !f.mobile && w > 33) {
      for (let i = 0; i < Math.min(18, Math.floor(h * 0.49)); i++)
        metalBand(p, w, h * (0.255 + (i * 0.47) / Math.min(18, Math.floor(h * 0.49))), 0.18, 0.51, plate);
    }
  }
  if (fine && w > 12) {
    const n = interval(w, 8.63, 5);
    for (let i = 1; i < n; i++) p.box((w * i) / n, 0.06, 0.184, 0.17, h - 0.16, 0.34, plate);
  }
}

// Light-framed curtain wall. Continuous uprights can carry the full
// sheet height as an instance while each pane has its own reflection.
export function curtain(f, p, left, width, y, h, floors, pitch, opts = {}) {
  if (width < 0.85 || h < 1.15 || floors < 1) return;
  const {
    frame = iron,
    spandrel = null,
    sill = 1.41,
    depth = 0.2,
    kind = 5,
    extra = false,
    thickness = 0.147,
    fin = 0,
    finEvery = 2,
    finColor = nickel,
    seed = null,
  } = opts;
  const n = Math.max(1, Math.round(width / pitch));
  const step = width / n,
    dy = h / floors;
  const wh = dy - sill;
  if (wh < 0.63) return;
  const distant = !f.fine && (f.dist > 243 || f.mobile);
  for (let j = 0; j < floors; j++) {
    const v = y + j * dy;
    for (let i = 0; i < n; i++) {
      const x = left + step * (i + 0.5);
      // Skip panes behind the continuous brick pilaster or service
      // panel. A pane spanning the edge must stay in place.
      if (opts.pier && Math.abs(x - opts.pier[0]) + (step - thickness) * 0.5 < opts.pier[1] * 0.5) continue;
      p.glass(x, v + sill, depth, step - thickness, wh, kind, seed);
    }
    if (spandrel != null && (!distant || j === 0))
      p.box(left + width / 2, v, depth - 0.062, width, sill, 0.18, spandrel);
    if (!distant) p.box(left + width / 2, v + sill - 0.09, depth + 0.034, width, 0.168, 0.28, frame);
    if (extra && f.fine && !f.mobile)
      p.box(left + width / 2, v + dy - 0.14, depth + 0.018, width, 0.14, 0.239, frame);
  }
  for (let i = 0; i <= n; i++) {
    if (distant && i % 3 && i !== n) continue;
    const x = left + i * step;
    p.box(x, y, depth + 0.055, thickness + 0.041, h, 0.324, frame);
    if (fin > 0 && i > 0 && i < n && i % finEvery === 0 && !distant)
      p.box(x, y, depth + fin / 2, thickness * 1.35, h, fin, finColor);
  }
}

export function lobby(f, p, x, width, h, address, frame = iron, awning = zinc, depth = 5.82, kind = 1) {
  if (width < 3.4 || h < 8.7) return;
  const y = ground(f, x);
  const doors = Math.min(width - 0.68, width > 18 ? 9.41 : 7.24);
  const side = (width - doors - 0.39) / 2;
  const head = Math.min(9.16, h - 1.79);
  const cap = y + head + 0.28;
  if (side > 0.9) {
    for (const i of [-1, 1])
      ribbon(
        f,
        p,
        x + i * (doors / 2 + 0.18 + side * 0.5),
        y + 0.26,
        side,
        head,
        Math.round(side / 4.2),
        kind,
        frame,
        0.47,
      );
  }
  door(f, p, x, doors, head, frame, 0.556, y);
  p.box(x, cap, 0.3, width, 0.32, 0.91, frame);
  const top = h - cap - 0.3;
  if (top > 1.1) ribbon(f, p, x, cap + 0.32, width, top, Math.round(width / 4.74), kind, frame, 0.445);
  const level = Math.min(h - 0.82, cap + 1.52);
  if (depth > 0) {
    shade(p, x, level, width + 0.86, depth, awning, frame);
    if (f.fine) {
      for (let i = -1; i <= 1; i += 2) {
        const u = x + i * width * 0.41;
        p.box(u, level + 0.15, depth * 0.52, 0.125, 0.19, depth - 0.19, frame);
        if (top > 3.2)
          p.box(
            u,
            level + 1.31,
            depth * 0.5,
            Math.hypot(depth - 0.95, 2.52),
            0.096,
            0.096,
            zinc,
            Math.atan2(2.52, depth - 0.95),
            Math.PI / 2,
          );
      }
    }
  }
  if (!address) return;
  const r = Math.min(width - 0.4, 3.6 + 0.72 * String(address).length);
  p.box(x, cap - 0.07, 0.772, r, 1.35, 0.29, frame);
  p.sign(x, cap + 0.047, 0.932, r - 0.16, 1.11, String(address), null, white);
}

// Return a pen for a vertical return or setback in the current elevation.
// Rotate once and carry the same building owner through glass and lettering.
export function turnPen(p, x, y, z, turn) {
  const a = Math.cos(turn),
    b = Math.sin(turn);
  const X = (u, d) => x + a * u + b * d,
    Z = (u, d) => z - b * u + a * d;
  return {
    box(u, v, d, w, h, t, color, tilt = 0, angle = 0) {
      p.box(X(u, d), y + v, Z(u, d), w, h, t, color, tilt, turn + angle);
    },
    column(u, v, d, w, h, color) {
      p.column(X(u, d), y + v, Z(u, d), w, h, color);
    },
    glass(u, v, d, w, h, kind, seed, angle = 0) {
      p.glass(X(u, d), y + v, Z(u, d), w, h, kind, seed, turn + angle);
    },
    sign(u, v, d, w, h, label, bg, ink, angle = 0) {
      p.sign(X(u, d), y + v, Z(u, d), w, h, label, bg, ink, turn + angle);
    },
  };
}
