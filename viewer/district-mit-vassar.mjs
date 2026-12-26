// Two new residence halls at opposite ends of Vassar Street. See the
// building-specific evidence and coverage limits in walk/DISTRICT-MIT.md.
export const vassarStudies = {
  17179: {
    id: "703-2",
    name: "New Vassar",
    kind: "brick",
    tone: 0xe5dfd8,
    use: "residential",
    floors: 6,
    bearing: 146,
    frontX: 3750,
    frontY: -7042,
    upper: true,
    roof: 0x989691,
    blank: true,
  },
  17933: {
    id: "746-6",
    name: "Graduate Junction W87",
    kind: "brick",
    tone: 0x935744,
    use: "residential",
    floors: 10,
    bearing: 146,
    frontWidth: 41,
    upper: true,
    inset: 15,
    roof: 0xafaba4,
    crown: [101, 0xb6b3ab, "metal"],
    blank: true,
  },
};

const graphite = 0x32383d,
  chalk = 0xe6e4dd,
  rust = 0xcf704d,
  blue = 0x3e99c3;

function commons(f, p, height, sign, trim) {
  const { w, fine } = f;
  const bays = Math.max(2, Math.round(w / 4.4)),
    pitch = w / bays;
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * pitch;
    const door = sign && Math.abs(x - w / 2) < 5;
    p.glass(x, 0.72, 0.19, pitch - 0.11, 8.1, door ? 5 : 1);
    p.glass(x, 8.96, 0.18, pitch - 0.11, height - 9.17, 5, 0.71);
    p.box(x - pitch / 2, 0.31, 0.27, 0.145, height - 0.31, 0.41, trim);
    if (door) {
      p.box(x, 2.85, 0.47, 0.16, 2.23, 0.09, 0xb3bab7);
      if (fine) p.box(x, 3.61, 0.54, pitch * 0.76, 0.09, 0.19, 0xb3bab7);
    }
  }
  p.box(w / 2, 0.29, 0.2, w, 0.49, 0.55, trim);
  p.box(w / 2, 8.75, 0.23, w, 0.23, 0.38, trim);
  p.box(w / 2, height - 0.29, 0.44, w, 0.32, 0.86, trim);
  if (sign) {
    const width = Math.min(w - 0.24, 18);
    p.box(w / 2, 9.77, 2.3, width, 0.39, 4.65, trim);
    p.box(w / 2, 9.58, 4.62, width, 0.58, 0.24, trim);
    p.sign(w / 2, 10.67, 0.44, 5.24, 1.69, sign, 0x43505a, 0xf6f5ec);
  }
}

// New Vassar's broad glazing and asymmetrical shades. Small windows
// have a projecting louvered hood, color-matched to each masonry field.
function windowHood(f, p, x, y, w, h, tone, shade) {
  const close = f.fine && !f.mobile;
  p.glass(x, y, 0.19, w, h, 0);
  if (f.dist > (f.mobile ? 245 : 367)) return;
  p.box(x, y - 0.17, 0.21, w + 0.28, 0.18, 0.51, 0x737b80);
  if (f.fine) {
    p.box(x, y, 0.079, w + 0.29, h + 0.14, 0.13, 0x56616a);
    p.box(x - w * 0.095, y, 0.29, 0.094, h, 0.13, 0x93a0a5);
    if (w > 4) p.box(x, y + h * 0.34, 0.27, w, 0.09, 0.12, 0x929b9c);
  }
  if (!shade) return;
  p.box(x, y + h + 0.03, 0.93, w + 0.44, 0.138, 1.83, tone);
  p.box(x, y + h - 0.27, 1.82, w + 0.44, 0.41, 0.11, tone);
  if (f.fine) {
    p.box(x + w * 0.5 + 0.128, y + h - 1.42, 0.91, 0.16, 1.55, 1.82, tone);
    if (close) {
      for (let i = 0; i < 3; i++) p.box(x, y + h + 0.38 + i * 0.31, 1.68, w + 0.42, 0.127, 0.18, tone);
      for (const s of [-1, 1]) p.box(x + s * w * 0.41, y + h + 0.07, 1.67, 0.07, 1.04, 0.11, 0x85867f);
    }
  }
}

// Chainage follows the measured long elevations, from the Pacific Street
// end toward the Met Warehouse. The 2020 mesh contains alternating courts
// and small shifts in grade. Use a common datum for windows across them.
export function newVassar(f, p) {
  const { w, h, bearing, X, Y, u, v, base, fine } = f;
  if (w < 3 || h < 8) return false;
  const east = X + (u * w) / 2 - 3566.5,
    north = Y + (v * w) / 2 + 7170.3;
  const s = 0.82904 * east + 0.55919 * north,
    depth = 0.55919 * east - 0.82904 * north;
  const south = bearing > 139 && bearing < 153,
    rail = bearing > 312 && bearing < 341;
  const court = s > 256 && s < 281 && bearing > 32 && bearing < 116;
  const middle = s > 162 && s < 263 && depth > -29;
  const forward = south && depth > -12;
  const line = south && depth < -53 && s > 310;
  const orange = (s > 43 && s < 131 && depth > -29) || middle || forward;
  const tone = court ? blue : orange ? rust : chalk;
  f.tone = tone;
  if (w < 7 || base > 48) return true;
  p.box(w / 2, h - 0.25, 0.12, w, 0.28, 0.31, tone === chalk ? 0xbec3c1 : 0x9d968a);
  // The continuous rear face at the west courtyard lies behind two
  // nearly parallel frontage planes. Keep these inset openings on the
  // measured setback at 47.5 ft, above the intervening solid screen.
  if (forward && s > 85 && s < 95 && base > 2) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const at = 134 + i * 13.6;
        const y = 21.81 + 11.96 * j;
        if (at > 168 && y < 32.5) continue;
        const dx = 0.82904 * at - 0.55919 * 47.5 + 3566.5 - X;
        const dy = 0.55919 * at + 0.82904 * 47.5 - 7170.3 - Y;
        const x = dx * u + dy * v,
          z = dx * v - dy * u;
        p.glass(x, y - base, z + 0.39, 5.2, 4.88, 0);
        p.box(x, y - base + 4.84, z + 0.86, 5.52, 0.18, 1.83, chalk);
        if (fine) p.box(x, y - base, z + 0.49, 0.11, 4.82, 0.14, 0x9b9e9e);
      }
  }
  if (line) {
    // A recessed spine, only the top storey visible above the returns.
    if (h > 75) for (let x = 6; x < w - 3; x += 15) p.glass(x, 73.2, 0.21, 4.1, 4.54, 0);
    return true;
  }
  if (fine)
    for (let y = 21 - base; y < h - 2; y += 12.08)
      p.box(w / 2, y, 0.038, w, 0.061, 0.066, tone === blue ? 0x277393 : tone === rust ? 0xaa5c40 : 0xb9b6b3);

  // Central lobby volume and recessed court-facing cyan return.
  if (middle && south && s > 220 && s < 253) {
    commons(f, p, 13.37, "189", graphite);
    p.glass(w / 2, 22.64, 0.23, w * 0.65, 12.8, 5);
    for (let j = -1; j <= 1; j++) p.box(w / 2 + j * w * 0.1625, 22.6, 0.38, 0.24, 12.8, 0.42, graphite);
    p.box(w / 2, 25.51, 0.37, w * 0.65, 0.19, 0.26, graphite);
    p.box(w / 2, 22.28, 0.37, w * 0.7, 0.41, 0.99, graphite);
    return true;
  }
  if ((court && h > 35) || (middle && h > 35)) {
    commons(f, p, 12.3, null, tone === blue ? 0x8da0ac : graphite);
    const shapes = [
      [0.16, 19, 0.18, 7.6],
      [0.57, 17, 0.16, 3.9],
      [0.87, 26, 0.093, 6.1],
      [0.27, 34, 0.217, 4.1],
      [0.61, 34, 0.143, 5.9],
      [0.165, 48, 0.102, 6.8],
      [0.74, 46, 0.21, 4.62],
      [0.43, 58, 0.234, 2.1],
      [0.83, 56, 0.068, 6.85],
    ];
    for (const [cx, y, rise, high] of shapes) {
      if (y + high >= h - 3 || (!court && cx > 0.61)) continue;
      windowHood(f, p, w * cx, y, w * rise, high, tone, false);
    }
    return true;
  }
  if (h < 35) {
    if (south && s < 160) {
      // The pale upper screen over the approach towards the first court.
      p.box(w / 2, 1, 0.16, w, h - 1.24, 0.24, 0xb9bfc3);
      for (let i = 0; i < 2; i++)
        p.column((i + 0.5) * w * 0.5, -base + 0.18, 1.25, 2.6, base + h - 0.41, 0xd4d6d1);
      for (let x = 2.48; x < w; x += 4.77) p.box(x, 1, 0.31, 0.074, h - 1.33, 0.08, 0x878c8e);
    } else if (middle) {
      commons(f, p, Math.min(h - 3.3, 13.85), null, graphite);
      for (let x = 3.36; x < w - 2.85; x += 5.52) p.glass(x, 16.61, 0.12, 5.19, 7.93, 5);
    }
    return true;
  }
  const tall = forward && s < 130;
  const stepped = forward && s > 328 && s < 420;
  if (south && s > 295 && s < 302 && depth < -43) {
    // The low return is visible in the City mesh but lies outside its
    // 2D footprint, 11 ft in front of this wall. A slim warm screen
    // marks the street side of the blue courtyard.
    p.box(w - 26.66, 0.5, 11.63, 53.21, 22.79, 0.43, 0xba6547);
    p.box(w - 26.66, 23.16, 11.66, 53.21, 0.23, 0.72, 0x92523c);
    for (let x = w - 49.4; x < w; x += 5.8) p.box(x, 0.72, 11.88, 0.058, 22.35, 0.065, 0x90492f);
  }
  if (stepped)
    p.form(
      [
        [0, 55],
        [w, 55],
        [w, h - 0.28],
        [0, h - 0.28],
      ],
      0.096,
      chalk,
    );
  if (!rail && w >= 18) commons(f, p, Math.max(10, 16.96 - base), null, 0xb1b7b8);
  if (rail) p.box(w / 2, 0.1, 0.17, w, 1.48, 0.59, 0x9d9690);

  const cols = Math.max(1, Math.round(w / (rail ? 13.54 : 12.85)));
  const pitch = w / cols;
  const floors = tall ? 3 : h >= 75 ? 5 : 4;
  for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * pitch;
    for (let level = 0; level < floors; level++) {
      const y = 21.73 + level * 11.96 - base;
      if (y + h * 0.086 > h - 0.83) continue;
      const narrow = (i === 2 || i === 3) && cols > 5;
      const width = Math.min(pitch * 0.64, narrow ? 3.94 : 5.19);
      windowHood(f, p, x, y, width, 4.88, stepped && level === 3 ? chalk : tone, !rail);
    }
    if (rail && i % 3 === 1) p.glass(x, 6.46, 0.21, 4.29, 5.18, 4);
  }
  return true;
}

const pearl = 0xc1bbb1,
  groove = 0x7b7571,
  sill = 0xd2cebf;

function metalStoreys(f, p, start, high, endWall) {
  const { w, fine } = f;
  if (!start) {
    f.kind = "metal";
    f.tone = pearl;
  }
  // At a step, upper and lower runs can share one City triangle.
  // Keep the metal skin continuous across that internal diagonal.
  p.box(w / 2, start, 0.095, w, high, 0.17, pearl);
  if (endWall) {
    for (let x = 3.43, i = 0; x < w; x += 4.75, i++) {
      p.box(x, start, 0.22, i % 5 ? 0.103 : 0.62, high, 0.25, i % 5 ? 0x988f89 : groove);
      if (i % 5 === 1 && fine) p.box(x + 1.74, start + high * 0.52, 0.22, 3.38, 0.12, 0.25, groove);
    }
    return;
  }
  const count = Math.max(1, Math.round(w / 10.37)),
    pitch = w / count;
  const step = (high - 1.44) / 5;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * pitch;
    const opening = pitch * 0.576;
    for (let j = 0; j < 5; j++) {
      const y = start + j * step + 0.85;
      p.glass(x, y, 0.26, opening, step - 0.95, 0);
      if (fine) p.box(x - opening * 0.16, y, 0.42, 0.13, step - 0.95, 0.14, graphite);
    }
    p.box(x, start + 0.39, 0.213, opening + 0.48, high - 1.29, 0.062, graphite);
    p.box(x + pitch * 0.39, start, 0.36, 0.118, high, 0.21, groove);
  }
  for (let j = 0; j < 5; j++) p.box(w / 2, start + j * step + 0.16, 0.44, w, 0.74, 0.69, sill);
}

function brickSlots(f, p, start, top) {
  const { w, bearing, fine } = f;
  const end = bearing > 39 && bearing < 66;
  const count = end ? 2 : Math.max(2, Math.round(w / 9.1));
  const pitch = end ? 8.47 : w / count;
  const step = (top - start - 0.94) / 4;
  const near = f.dist < (f.mobile ? 250 : 390);
  for (let i = 0; i < count; i++) {
    // Symmetrical pairs and occasional triplets alternate dark infill
    // and silver spandrels inside a double-storey brick reveal.
    const x = (i + 0.5) * pitch + (end ? w * 0.18 : Math.cos(i * 1.62) * 0.48);
    const width = Math.min(4.21, pitch * 0.53);
    const accent = i % 6 === 1 || i % 7 === 3 ? 0xc1bdb6 : 0x414345;
    for (let j = 0; j < 4; j++) {
      const y = start + j * step + 0.47;
      p.glass(x, y, 0.22, width, step - 0.98, 0);
      if (!near) continue;
      p.box(x, y, 0.53, width + 0.18, 0.26, 0.69, graphite);
      if (fine) p.box(x, y + step * 0.72, 0.39, width, 0.11, 0.23, graphite);
    }
    for (let j = 0; j < 2; j++) {
      const y = start + j * step * 2;
      p.box(x, y, 0.119, width + 0.55, 2 * step - 0.69, 0.16, graphite);
      if (near) {
        p.box(x, y + step - 1.92, 0.31, width - 0.13, 3.54, 0.15, accent);
        p.box(x - width * 0.5 - 0.22, y, 0.34, 0.29, step * 2 - 0.34, 0.79, 0x6d4038);
        p.box(x + width * 0.5 + 0.22, y, 0.39, 0.39, step * 2 - 0.34, 0.82, 0x8c5749);
      }
    }
    if (fine && i % 3 === 1) p.box(x + pitch * 0.46, start, 0.22, 0.13, top - start, 0.44, 0x6f4034);
  }
  p.box(w / 2, start + 2 * step - 0.45, 0.39, w, 0.83, 0.86, 0x955440);
}

export function graduateJunction(f, p) {
  const { w, h, base, bearing } = f;
  if (w < 3 || h < 8) return false;
  const east = bearing > 39 && bearing < 66,
    west = bearing > 227 && bearing < 242;
  const main = bearing > 137 && bearing < 154;
  if (w < 11 || base > 98) return true;
  if (base > 17 && base < 19 && main && w > 32 && w < 35) {
    // A temporary-looking projection survives in the April 2023 solid
    // here, but is absent in the footprint and completion photographs.
    // Follow the measured box in a quiet grey, without suggesting an entry.
    p.box(w / 2, -base, 13.14, w + 0.47, base + 0.11, 26.51, 0x93989b);
    if (f.fine) {
      for (let i = 1; i < 8; i++) p.box((i * w) / 8, -base, 26.43, 0.091, base, 0.11, 0x777d7f);
      p.box(w / 2, -base, 26.43, w + 0.53, 0.95, 0.14, 0x6e706e);
      p.box(w / 2, -0.16, 26.43, w + 0.55, 0.38, 0.27, 0x7e8384);
    }
  }
  if (base > 53) {
    metalStoreys(f, p, 0, h, east || west);
  } else {
    const top = Math.min(54.22 - base, h);
    if (h > 72) {
      metalStoreys(f, p, top, 47.23, east || west);
      if (h > 108) p.box(w / 2, 101.45, 0.18, w, h - 101.45, 0.28, pearl);
    }
    if (w > 14.4) brickSlots(f, p, base ? 1.34 : 14.13, top);
    if (!base) {
      p.box(w / 2, 0.09, 0.12, w, 0.74, 0.45, 0x86796e);
      p.box(w / 2, 13.05, 0.24, w, 0.31, 0.69, 0x763f34);
      if (main && w < 48) commons(f, p, 13.09, "269", graphite);
      else if (w > 29 && !east) {
        const n = Math.max(2, Math.round(w / 11)),
          dx = w / n;
        for (let i = 1; i < n; i++) {
          if (main && i % 6 === 3) continue;
          p.glass(i * dx, 2.24, 0.24, dx * 0.674, 9.51, i % 4 ? 4 : 1);
          if (f.fine) p.box(i * dx, 2.24, 0.37, 0.17, 9.4, 0.19, graphite);
        }
      }
    }
  }
  p.box(w / 2, h - 0.29, 0.18, w, 0.43, 0.63, groove);
  return true;
}
