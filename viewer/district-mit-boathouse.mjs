// Building W8 projects over the river. The 2018 solid supplies the
// main floor heights, roof and terrace. The renovation photographs show
// the current doors, lower sills and railing. See walk/DISTRICT-MIT.md.
export const reschStudy = {
  id: "742-5",
  name: "Richard J. Resch Boathouse",
  kind: "stucco",
  tone: 0xa4adb0,
  use: "civic",
  floors: 2,
  blank: true,
  bearing: 335,
  frontWidth: 107.8,
  section: true,
  upper: true,
  roof: 0xb0b2ad,
};
const white = 0xebebe2,
  gray = 0x9eaaa9,
  trim = 0xcacdc7,
  seal = 0x525c5b;
const red = 0x99372e,
  timber = 0x94532f,
  rubber = 0x424742;
const near = (f) => f.dist < (f.mobile ? 188 : 330);

function fascia(p, w, h) {
  p.box(w / 2, h - 2.21, 0.84, w + 0.41, 2.28, 2.08, white);
  p.box(w / 2, h - 0.33, 1.06, w + 0.43, 0.39, 2.18, trim);
  p.box(w / 2, h - 2.45, 0.67, w + 0.27, 0.24, 1.92, 0x747876);
}

function piles(p, w, count) {
  p.box(w / 2, -1.26, -0.21, w - 0.04, 1.61, 1.78, 0x727871);
  for (let i = 0; i <= count; i++) {
    const x = 1.37 + (i * (w - 2.74)) / count;
    p.column(x, -5.15, -1.18, 1.55, 4.36, 0x787b72);
  }
}

// Use the gap in the two existing runs of retaining wall and fence
// facing Memorial Drive. Its center lies 8.95 ft east of the wall center.
// The climb is compressed into the measured space between bank and wall.
function entranceStair(p, center, level) {
  const width = 10.61,
    start = 14.47,
    landing = 3.41,
    steps = 13,
    x = center + 1.72;
  const rise = (level - 0.36) / steps,
    tread = (start - landing) / steps;
  if (p.apron)
    p.apron([
      [center - 7, 13.9],
      [center + 7, 13.9],
      [center + 7, 18.75],
      [center - 7, 18.75],
    ]);
  p.box(center, level - 0.87, landing / 2, 14.08, 0.87, landing + 0.06, trim);
  // Narrow side of the entrance landing, enclosed by a low parapet.
  p.box(center - 5.41, -2.33, 7.21, 3.51, 2.74, 14.48, trim);
  p.box(center - 7, 0.23, 8.63, 0.26, 3.42, 11.82, gray);
  p.box(center - 7, 3.63, 8.63, 0.34, 0.18, 11.82, white);
  p.box(center - 5.41, 0.38, landing, 3.43, level + 0.91, 0.69, 0xc3c6c1);
  p.box(center - 5.41, level + 1.21, landing, 3.55, 0.23, 0.9, white);
  for (let i = 0; i < steps; i++) {
    const z = start - tread * (i + 0.5),
      height = 0.36 + rise * (i + 1);
    p.box(x, height - 1.45, z, width, 1.45, tread + 0.009, 0x9a9a90);
    p.box(x, height - 0.14, z + 0.04, width + 0.08, 0.14, tread + 0.08, 0xc9c6b9);
  }
  const incline = Math.atan2(level - 0.36, start - landing),
    length = Math.hypot(level - 0.36, start - landing);
  const middle = (level + 0.36) / 2;
  for (const s of [-1, 0, 1]) {
    const edge = x + s * (width / 2 - 0.22);
    // Sloped stringer, two rails and posts are attached to the treads.
    const slope = (y, size, tint) =>
      p.box(
        edge,
        middle + y - size / 2,
        (start + landing) / 2,
        length + 0.27,
        size,
        size,
        tint,
        incline,
        Math.PI / 2,
      );
    if (s) slope(-0.84, 0.75, gray);
    slope(3.3, 0.19, white);
    slope(1.84, 0.12, trim);
    if (s) p.box(edge, level + 3.22, landing / 2, 0.18, 0.19, landing, white);
    for (let i = 0; i <= steps; i += 2) {
      p.box(edge, 0.36 + i * rise, start - i * tread, 0.17, 3.33, 0.17, trim);
    }
  }
}

function shore(f, p) {
  const { w, h } = f,
    pitch = w / 6,
    entry = w / 2 - 8.95;
  const level = 9.08;
  fascia(p, w, h);
  p.box(w / 2, 0.11, 0.31, w, 1.11, 0.71, 0x727a75);
  for (let i = 0; i <= 6; i++) {
    const x = 0.11 + ((w - 0.22) * i) / 6;
    p.box(x, 0.04, 0.64, 0.36, h - 2.17, 1.77, white);
    p.box(x, h - 2.54, 1.22, 1.15, 0.35, 1.35, trim);
    p.box(x, h - 2.6, 1.31, 0.68, 0.15, 0.85, 0xffebb6);
    p.box(x, h - 2.16, 2.32, 0.37, 0.76, 1.52, trim);
    if (near(f) && i < 6 && i !== 2) {
      for (let j = 1; j < 14; j++) p.box(x + (j * pitch) / 14, 1.27, 0.046, 0.047, h - 3.8, 0.098, 0x8a9697);
    }
  }
  p.box(entry, level - 0.53, 0.17, pitch - 0.37, h - level - 1.87, 0.59, seal);
  p.glass(entry, level + 0.23, 0.58, pitch - 0.89, h - level - 2.86, 1, 0.91);
  p.box(entry, level + 8.16, 0.67, pitch - 0.56, 0.34, 0.58, white);
  p.box(entry, level + 11.6, 0.67, pitch - 0.56, 0.21, 0.58, white);
  const door = entry + 1.74;
  for (const s of [-1, 1]) {
    const x = door + s * 1.74;
    p.box(door + s * 3.63, level, 0.68, 0.39, h - level - 2.44, 0.63, white);
    p.box(entry + s * 6.26, level, 0.65, 0.19, h - level - 2.49, 0.41, trim);
    p.box(x, level + 0.17, 0.71, 3.41, 7.91, 0.27, timber);
    p.box(x, level + 1.29, 0.91, 2.53, 6.06, 0.15, 0x743b24);
    p.box(door + s * 0.46, level + 2.85, 1.08, 0.13, 2.06, 0.24, trim);
  }
  if (f.fine) {
    p.sign(door, level + 8.34, 1.18, 12.13, 1.29, "RICHARD J. RESCH BOATHOUSE", white, 0x313431);
    p.sign(entry + 12.49, level + 8.41, 0.54, 2.47, 1.6, "409", null, 0x3a413e);
    p.sign(entry + 15.76, level + 8.71, 0.54, 4.21, 0.87, "Memorial Drive", null, 0x3a413e);
  }
  entranceStair(p, entry, level);
}

// A continuous bank of upper windows around the three water elevations.
function studio(f, p, x, sill, width, height, count) {
  const pitch = width / count;
  p.box(x, sill - 0.18, 0.19, width + 0.11, 0.26, 0.61, white);
  for (let i = 0; i < count; i++) {
    const a = x - width / 2 + pitch * (i + 0.5);
    p.glass(a, sill, 0.24, pitch - 0.16, height, 1, 0.34);
    p.box(a - pitch / 2, sill, 0.37, 0.22, height, 0.83, white);
    if (near(f)) {
      p.box(a, sill + 0.68 * height, 0.38, pitch, 0.16, 0.33, trim);
      p.box(a, sill, 0.36, 0.12, height, 0.31, trim);
    }
  }
  p.box(x + width / 2, sill, 0.38, 0.22, height, 0.84, white);
}

function rail(f, p, x, deck, z, width) {
  const count = Math.round(width / 5.9);
  p.box(x, deck + 3.16, z, width, 0.18, 0.24, white);
  p.box(x, deck + 0.36, z, width, 0.14, 0.2, trim);
  for (let i = 0; i <= count; i++) {
    p.box(x + width * (i / count - 0.5), deck, z, 0.14, 3.31, 0.16, gray);
  }
  if (near(f)) for (let j = 0; j < 4; j++) p.box(x, deck + 0.82 + j * 0.58, z, width, 0.061, 0.07, seal);
}

function endRail(p, x, level, width) {
  p.box(x, level + 3.16, width / 2, 0.24, 0.18, width, white);
  p.box(x, level + 0.36, width / 2, 0.2, 0.14, width, trim);
  p.box(x, level, width / 2, 0.14, 3.16, 0.14, gray);
  for (let j = 0; j < 4; j++) p.box(x, level + 0.82 + j * 0.58, width / 2, 0.07, 0.061, width, seal);
}

function side(f, p) {
  const { w, h } = f,
    west = f.bearing > 180;
  const glass = w * 0.74,
    x = west ? w - glass / 2 - 0.67 : glass / 2 + 0.67;
  const balcony = west ? 8.74 : 5.15;
  fascia(p, w, h);
  studio(f, p, x, 16.51, glass, h - 19.6, 12);
  p.box(w / 2, 13.83, balcony / 2 - 0.2, w + 0.18, 1.33, balcony + 0.7, trim);
  rail(f, p, w / 2, 15.16, balcony - 0.12, w);
  endRail(p, 0.12, 15.16, balcony);
  endRail(p, w - 0.12, 15.16, balcony);
  for (let i = 0; i <= 5; i++) {
    const a = 0.26 + ((w - 0.52) * i) / 5;
    p.box(a, 0.06, 0.42, 0.58, h - 2.31, 1.19, white);
    p.box(a, h - 2.58, 1.29, 0.54, 0.24, 0.87, 0xffe5b2);
    p.box(a, 13.41, balcony / 2, 0.49, 0.49, balcony - 0.11, gray);
    if (i === 5 || !near(f)) continue;
    for (let k = 1; k < 8; k++) {
      p.box(a + (k * w) / 40, 0.21, 0.09, 0.071, 13.56, 0.2, 0x879190);
    }
  }
}

function slips(f, p) {
  // The river in the waterfront view is -4.5 ft. Five doorways open
  // onto an apron and four light floating fingers. The survey has no
  // permanent launch structures in this space. Counts are estimates.
  const { w } = f;
  const porch = 12.35;
  p.box(w / 2, -1.31, porch / 2, w, 0.98, porch, 0x898477);
  p.box(w / 2, -1.38, porch, w, 0.6, 0.16, rubber);
  for (let i = 0; i < 7; i++) p.column(2.16 + ((w - 4.32) * i) / 6, -5.06, 11.77, 0.71, 4.15, 0x56554a);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.112 + 0.259 * i),
      reach = i === 0 || i === 3 ? 75 : 84;
    const z = porch + 9.85 + reach / 2;
    p.box(x, -4.85, z, 7.49, 1.12, reach, 0x989080);
    for (const s of [-1, 1]) p.box(x + s * 3.71, -4.61, z, 0.18, 0.68, reach, rubber);
    p.box(x, -2.63, porch + 5.13, 10.88, 0.47, 6.93, trim, -0.27, -Math.PI / 2);
    for (const d of [-1, 1]) p.column(x + 3.79, -4.92, z + d * (reach / 2 - 4), 0.48, 3.16, 0x56595a);
    if (near(f))
      for (let j = 1; j < reach / 2; j++)
        p.box(x, -3.75, z - reach / 2 + j * 2, 7.27, 0.058, 0.075, 0x686255);
  }
}

function river(f, p) {
  const { w, h } = f;
  if (f.base > 10) {
    fascia(p, w, h);
    // The glazed end room and a single opening interrupt a much
    // quieter river elevation than the windowed training rooms at the sides.
    studio(f, p, w * 0.83, 3.37, w * 0.319, h - 6.03, 6);
    p.glass(w * 0.434, 3.12, 0.37, 6.1, h - 5.78, 1, 0.61);
    p.box(w * 0.434, 3.11, 0.51, 0.25, h - 5.7, 0.27, white);
    for (let i = 0; i <= 6; i++) {
      const a = 0.37 + (i * (w - 0.74)) / 6;
      p.box(a, h - 2.16, 2.32, 0.37, 0.76, 1.52, trim);
      p.box(a, h - 2.63, 1.4, 0.59, 0.21, 0.78, 0xffe5b2);
      if (near(f)) p.box(a, 3.13, 0.14, 0.21, h - 5.31, 0.41, white);
    }
    return;
  }
  const pitch = (w - 5.44) / 5;
  for (let i = 0; i < 5; i++) {
    const x = 2.72 + (i + 0.5) * pitch;
    p.box(x, -0.29, 0.26, 16.13, 11.53, 0.61, seal);
    p.box(x, -0.25, 0.54, 15.42, 11.08, 0.45, red);
    for (let j = 0; j < 2; j++) {
      p.glass(x + (j - 0.5) * 7.32, 5.91, 0.89, 6.83, 2.99, 1, 0.35);
      p.box(x + (j - 0.5) * 7.32, 7.34, 0.94, 6.84, 0.14, 0.15, red);
    }
    if (near(f)) for (let j = 1; j <= 6; j++) p.box(x, j * 1.54, 0.83, 15.43, 0.097, 0.19, 0x7a3029);
  }
  p.box(w / 2, h - 3.21, 2.16, w + 0.21, 1.18, 4.78, white);
  for (let i = 0; i <= 5; i++) p.box(2.75 + i * pitch, -0.58, 1.54, 1.11, h - 2.56, 3.25, gray);
  rail(f, p, w / 2, h - 2, 4.32, w);
  endRail(p, 0.12, h - 2, 4.32);
  endRail(p, w - 0.12, h - 2, 4.32);
  slips(f, p);
}

export function resch(f, p) {
  if (f.w < 22 || f.h < 11) return true;
  if (!f.base) piles(p, f.w, Math.round(f.w / 14));
  if (f.front) shore(f, p);
  else if (Math.abs(f.bearing - 155) < 8) river(f, p);
  else side(f, p);
  return true;
}
