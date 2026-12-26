// See walk/AVENUE-HARVARD.md for the existing-condition photographs.
// Both Fairfax Hall and 1972 Mass Ave have several coplanar rectangles in
// one wall bin. Keep complete triangle pairs together. The low return at
// Fairfax duplicates part of a taller rectangle on precisely the same plane.
// Test that coverage only once. Never bridge the gap between glass wings.
export function splitHarvard(planes) {
  for (const [r, tris] of planes) {
    if (r.lo > 0.46 || r.max - r.min < 100 || tris.length < 6) continue;
    const spans = [];
    for (const t of tris) {
      const min = Math.min(...t[1]),
        max = Math.max(...t[1]);
      let span = spans.find((s) => Math.abs(s.min - min) < 0.01 && Math.abs(s.max - max) < 0.01);
      if (!span) {
        span = { min, max, hi: 0, triangles: [] };
        spans.push(span);
      }
      span.hi = Math.max(span.hi, ...t[0].map((p) => p[2]));
      span.triangles.push(t);
    }
    if (spans.length < 2) continue;
    planes.delete(r);
    for (const s of spans) {
      if (spans.some((q) => q !== s && q.min <= s.min + 0.01 && q.max >= s.max - 0.01 && q.hi >= s.hi))
        continue;
      // Keep t[2] as the original wall so picking, material and all City
      // triangles stay together. frontFrame still checks every new span.
      planes.set({ ...r, min: s.min, max: s.max, hi: s.hi, cut: s.hi }, s.triangles);
    }
  }
}

const ivory = 0xede1d0,
  buff = 0xcbb79b,
  iron = 0x25272a,
  green = 0x058749;

function windowPair(p, x, y, w, h, fine) {
  p.box(x, y - 0.23, 0.12, w + 0.48, h + 0.46, 0.32, ivory);
  p.glass(x, y, 0.31, w, h);
  p.box(x, y, 0.37, 0.15, h, 0.16, ivory);
  p.box(x, y + h * 0.53, 0.36, w, 0.13, 0.15, ivory);
  p.box(x, y - 0.43, 0.31, w + 0.99, 0.39, 0.76, buff);
  if (fine) for (const s of [-1, 1]) p.box(x + (s * w) / 4, y, 0.34, 0.073, h, 0.09, ivory);
}

function grille(p, x, y, w) {
  p.box(x, y, 0.64, w, 0.28, 1.37, iron);
  p.box(x, y + 2.38, 1.23, w, 0.17, 0.19, iron);
  for (let i = -5; i <= 5; i++) p.box(x + (i * (w - 0.2)) / 10, y, 1.23, 0.09, 2.45, 0.09, iron);
}

// The three central bays face Mass Ave, the bank turns the corner on
// Plympton. The flat face above the arched portico is a balcony.
function plympton(f, p) {
  const { w, h, front, fine } = f,
    { box, sign } = p;
  const n = front ? 3 : 5,
    b = w / n,
    base = h * 0.287,
    pitch = (h - base - 1.9) / 3;
  box(w / 2, 0.35, 0.21, w, base - 0.35, 0.5, buff);
  for (let j = 0; j < 9; j++) box(w / 2, 2 + j * 1.31, 0.41, w, 1.21, 0.26, 0xd8c8ad);
  box(w / 2, 0.31, 0.38, w, 1.72, 0.65, 0x93836e);
  for (let i = 0; i < n; i++) {
    const x = b * (i + 0.5),
      entry = front && i === 1;
    const opening = entry ? 6.3 : b * 0.63;
    box(x, 0.56, 0.56, opening + 0.4, base - 2.61, 0.28, iron);
    p.glass(x, entry ? 0.52 : 2.1, 0.74, opening, base - (entry ? 2.75 : 6.94), entry ? 3 : 2, 0.84);
    box(x, 2.1, 0.79, 0.19, base - 6.8, 0.18, 0x64736a);
    if (!entry && (front || i >= 2)) {
      box(x, base - 5, 1, opening + 0.26, 2.62, 1.4, green);
      sign(x - opening * 0.23, base - 5.39, 1.75, 5.2, 3.53, "TD", null, 0xffffff);
    }
    for (let j = 0; j < 3; j++) {
      const y = base + (j + 0.19) * pitch,
        ww = b * 0.41;
      windowPair(p, x, y, ww, pitch * 0.62, fine);
      box(x, y + pitch * 0.62 + 0.29, 0.33, ww + 1.04, 0.57, 0.82, buff);
    }
    if (entry) {
      for (const s of [-1, 1]) {
        const col = x + s * 4.21;
        box(col, 0.3, 1.1, 1.92, 2, 2.21, buff);
        p.column(col, 2.26, 1.1, 1.42, base - 3.5, ivory);
        box(col, base - 1.27, 1.08, 2.01, 0.91, 2.22, ivory);
        box(x + s * 4.09, base + 1.25, 0.6, 0.96, 8.23, 1.21, buff);
      }
      box(x, base - 0.44, 1.07, 11.8, 1.15, 2.43, ivory);
      grille(p, x, base + 0.83, 11.1);
      for (let j = 0; j < 12; j++) {
        const a = ((j + 0.5) * Math.PI) / 12;
        box(
          x + Math.cos(a) * 3.62,
          base + 9.02 + Math.sin(a) * 2.4,
          0.68,
          1.01,
          0.7,
          1.17,
          ivory,
          Math.atan2(-2.4 * Math.cos(a), 3.62 * Math.sin(a)),
        );
      }
      box(x - 3.06, 9.05, 2.47, 2.61, 2.61, 0.52, green);
      sign(x - 3.06, 8.62, 2.78, 3.02, 3.38, "TD", null, 0xffffff);
    }
  }
  for (let j = 0; j <= n; j++) {
    const x = 1.1 + ((w - 2.2) * j) / n;
    box(x, base, 0.33, 1.79, h - base, 0.83, buff);
    box(x, base, 0.67, 1.21, h - base - 1.38, 0.34, ivory);
    box(x, h - 2.87, 0.66, 2.31, 1.01, 1.33, ivory);
  }
  for (const y of [base - 0.22, h - 1.94]) {
    box(w / 2, y, 0.65, w, 0.98, 1.42, buff);
    box(w / 2, y + 0.9, 1.01, w, 0.43, 2.06, ivory);
  }
}

function display(p, x, w, label, entry = false) {
  const { box, glass, sign } = p;
  const light = label === "Tatte",
    face = light ? ivory : 0x2c2d30;
  box(x, 0.39, 0.19, w, 13.75, 0.51, 0xc9c0b1);
  box(x, 0.53, 0.49, w - 1.57, 11.94, 0.26, face);
  const cols = Math.max(2, Math.round(w / 5.1)),
    pitch = (w - 2.01) / cols;
  for (let i = 0; i < cols; i++) {
    const a = x + (i - (cols - 1) / 2) * pitch,
      door = entry || i === cols - 1;
    const sill = door ? 0.55 : 1.47;
    glass(
      a,
      sill,
      0.68,
      pitch - 0.17,
      (entry ? 12.41 : 9.67) - sill,
      door ? 3 : 2,
      (light ? 0.5 : 0) + (i + 1) * 0.034,
    );
    box(a, 7.98, 0.74, pitch, 0.17, 0.18, ivory);
  }
  if (entry) {
    for (let j = 0; j < 10; j++) {
      const t = (j + 0.5) / 5 - 1;
      box(x + w * t * 0.5, 11.85 - 1.51 * t * t, 0.73, w * 0.104, 1.62 + 1.51 * t * t, 0.37, 0xc9c0b1);
    }
  } else {
    box(x, 9.8, 0.59, w - 1.56, 2.88, 0.33, face);
    if (label) sign(x, 9.51, 0.81, Math.min(w - 2.57, 16), 3.6, label, null, light ? iron : 0xffffff);
  }
  for (const s of [-1, 1]) box(x + s * (w / 2 - 0.56), 0.44, 0.39, 1.11, 13.48, 0.86, 0xd5caba);
  if (light) {
    box(x - 2.21, 0.45, 1.41, w - 7.5, 1.73, 1.56, iron);
    box(x - 2.21, 1.94, 1.41, w - 7.8, 0.72, 1.41, 0x455833);
  }
}

// The short projecting right wing begins around 51 ft along the high wall.
// Keep the lower shops exposed, with the high cornice continuing behind.
function fairfax(f, p) {
  const { w, h, front, fine } = f,
    { box } = p;
  const big = front && w > 75,
    low = front && w < 23;
  const levels = h > 60 ? 4 : h > 45 ? 3 : 2;
  const n = Math.max(2, Math.round(w / 10.27)),
    b = w / n,
    pitch = (h - 16) / levels;
  if (big) {
    display(p, 9.1, 18.2, "", true);
    display(p, 34.6, 32.8, "Tatte");
  } else if (low) display(p, w / 2, w, "SEE");
  else {
    const doors = Math.round(w / 22);
    for (let i = 0; i < doors; i++) display(p, (w * (i + 0.5)) / doors, w / doors, "");
  }
  box(w / 2, 13.7, 0.55, w, 0.65, 1.19, 0xd5c9b4);
  for (let j = 0; j < levels; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * b,
        y = 14.26 + (j + 0.16) * pitch;
      if (big && x > 51 && j < 3) continue;
      windowPair(p, x, y, b * 0.55, pitch * 0.6, fine);
      if (front && i === n - 1 && j === 1) grille(p, x, y - 0.27, b * 0.78);
    }
  }
  box(w / 2, h - 1.9, 0.51, w, 0.56, 1.09, buff);
  box(w / 2, h - 0.66, 0.82, w, 0.45, 1.68, 0xdbd0bd);
}

// The two curtain walls flank a projecting, buff tile stair and entry core.
// The photograph shows no wide commercial fascia.
function beech({ w, h, front }, { box, glass }) {
  const core = front && w < 32;
  const width = core ? w * 0.249 : w,
    n = core ? 2 : Math.round(w / 5.22);
  const left = core ? w * 0.062 : 0,
    sill = core ? 0.56 : 8.17;
  if (core) {
    box(w / 2, 0.24, 0.19, w, h - 0.38, 0.41, 0xbba583);
    for (let i = 1; i < 24; i++) box(w / 2, (h * i) / 24, 0.42, w, 0.07, 0.08, 0x9f8c70);
  } else {
    box(w / 2, 0.16, 0.21, w, 3.81, 0.52, 0xb49b79);
    box(w / 2, 3.96, 0.11, w, 4.18, 0.34, iron);
  }
  const step = (h - 0.49 - sill) / 8;
  for (let i = 0; i < n; i++) {
    const x = left + ((i + 0.5) * width) / n;
    glass(x, sill, 0.47, width / n - 0.09, h - sill - 0.41, 1, 0.291 + i * 0.003);
    box(x - width / n / 2, sill, 0.51, 0.21, h - sill, 0.24, iron);
  }
  for (let i = 0; i <= 8; i++) box(left + width / 2, sill + i * step, 0.53, width, 0.19, 0.22, iron);
  box(w / 2, h - 0.47, 0.35, w, 0.43, 0.91, iron);
}

export function harvard(f, p) {
  if (f.row === 16721 && f.w > 40) plympton(f, p);
  else if (f.row === 6931 && f.h > 30) fairfax(f, p);
  else if (f.row === 12181 && f.h > 40) beech(f, p);
  else return false;
  return true;
}
