// 975 Mass Ave, 2026 City aerial and the April 2010 garage shell.
// Coordinates in feet from the Dana Street end of the street-facing wall.
// The two red pump housings and fascia take their colors from Boston Drive.
// No fuel prices, hours, brand or operating status are inferred.
const red = 0xb12320,
  deep = 0x6e1c1a,
  cream = 0xf4ede0;
const iron = 0x262c31,
  silver = 0xb5b3af,
  gold = 0xe4ab37;

function dispenser({ box }, x, z, fine) {
  box(x, 0.54, z, 3.28, 2.45, 1.94, red);
  box(x, 0.54, z, 3.45, 0.32, 2, iron);
  box(x, 2.96, z, 3.07, 2.47, 1.91, silver);
  box(x, 5.43, z, 2.74, 1.52, 0.67, iron);
  // An open surround and overhanging cap, with a hose on each end.
  for (const side of [-1, 1]) {
    const end = x + side * 1.66;
    box(end, 0.6, z, 0.24, 6.56, 1.96, iron);
    box(x, 3.56, z + side * 0.98, 2.69, 1.47, 0.12, iron);
    box(x - side * 0.53, 3.94, z + side * 1.07, 1.07, 0.71, 0.08, 0x94aca8);
    if (fine) {
      box(x + side * 0.64, 3.99, z + side * 1.09, 0.43, 0.61, 0.08, 0x545b62);
      for (let i = -1; i <= 1; i++) box(x + i * 0.61, 3.11, z + side * 1.04, 0.45, 0.31, 0.13, gold);
    }
    let last = [end, 6.66];
    const bends = [
      [0.65, 6.75],
      [1.02, 6.34],
      [1.09, 4.04],
      [0.96, 2.81],
      [0.67, 2.56],
      [0.35, 2.78],
      [0.27, 3.81],
    ];
    for (const [a, y] of bends) {
      const next = end + a * side,
        dx = next - last[0],
        dy = y - last[1];
      box(
        (last[0] + next) / 2,
        (last[1] + y) / 2 - 0.061,
        z,
        Math.hypot(dx, dy) + 0.05,
        0.122,
        0.13,
        iron,
        Math.atan2(dy, dx),
      );
      last = [next, y];
    }
    box(end + side * 0.17, 3.49, z, 0.31, 0.86, 0.36, red, side * 0.28);
  }
  box(x, 6.66, z, 4.07, 1.02, 2.36, red);
  box(x, 6.66, z, 4.09, 0.13, 2.38, cream);
}

function roadside({ box, sign }, name) {
  // Keep the whole blade within the lot. The parcel line is 38.75 ft out.
  const x = 10.45,
    z = 34.58,
    half = Math.PI / 2;
  box(x, 0.17, z, 1.72, 1.12, 1.74, 0x898783);
  box(x, 1.21, z, 0.85, 14.3, 0.86, iron);
  box(x, 9.56, z, 0.96, 6.28, 7.71, iron);
  box(x, 12.79, z, 1.05, 3.31, 7.89, red);
  box(x, 12.79, z, 1.09, 0.15, 7.98, cream);
  box(x, 16.04, z, 1.08, 0.19, 7.98, deep);
  for (const dir of [-1, 1]) {
    sign(x + dir * 0.57, 13.01, z, 7.88, 2.98, name, 0xa9261d, 0xfff2db, dir * half);
    sign(x + dir * 0.52, 9.84, z, 5.65, 2.74, "975", null, cream, dir * half);
  }
}

function doors({ box, glass, sign }, w, h) {
  const step = w * 0.24,
    head = h - 3.45;
  for (let i = 0; i < 3; i++) {
    const x = step * (i + 0.57),
      width = step - 1.51;
    box(x, 0.27, 0.19, width + 0.51, head - 0.08, 0.47, iron);
    box(x, 0.35, 0.43, width, head - 0.62, 0.14, 0xc2bfb9);
    for (let k = 1; k < 13; k++) box(x, 0.35 + (k * (head - 0.62)) / 13, 0.53, width, 0.081, 0.11, 0x847f7c);
    for (let k = 0; k < 4; k++)
      glass(x + ((k - 1.5) * width) / 4, head * 0.42, 0.64, width / 4 - 0.19, head * 0.23, 4);
  }
  const start = w * 0.76,
    span = w - start;
  box(start + span / 2, 0.32, 0.21, span - 0.96, head - 0.52, 0.48, iron);
  glass(start + span * 0.24, 0.54, 0.59, span * 0.33, head - 3.26, 3, 0.87);
  glass(start + span * 0.69, 2.42, 0.59, span * 0.47, head - 5.14, 1);
  box(start + span * 0.35, 3.65, 0.71, 0.11, 1.94, 0.16, cream);
  sign(start + span / 2, head - 2.61, 0.56, 6.39, 2.4, "975", null, cream);
  box(w / 2, head, 0.52, w + 0.15, 0.47, 1.17, iron);
  box(w / 2, head + 0.43, 0.75, w + 0.36, 2.39, 1.73, red);
  box(w / 2, h - 0.79, 0.84, w + 0.43, 0.19, 1.86, gold);
  box(w / 2, h - 0.45, 0.64, w + 0.33, 0.38, 1.58, deep);
}

export function garage(f, p, study) {
  if (f.row !== 438 || study[0] !== "493-10") return false;
  const { w, h, front, fine } = f,
    { box } = p;
  if (!front) {
    box(w / 2, h - 1.09, 0.24, w, 0.79, 0.55, deep);
    box(w / 2, 0.25, 0.15, w, 1.31, 0.42, 0x938c80);
    return true;
  }
  if (w < 54 || h < 13 || !study[4]) return false;
  doors(p, w, h);
  // Open concrete apron. The pump island follows the garage, not the road
  // centerline. Its narrow ends protect the dispensers from turning cars.
  box(9.4, 0.225, 19.25, 97.6, 0.166, 38.4, 0xb2aea4);
  if (fine) {
    for (let i = -2; i <= 3; i++) box(i * 14.7, 0.39, 19.25, 0.069, 0.012, 38.4, 0x87857f);
    for (const z of [12.5, 28.75]) box(9.4, 0.39, z, 97.6, 0.012, 0.075, 0x87857f);
  }
  const center = 8.42,
    z = 22.34;
  box(center, 0.15, z, 21.55, 0.39, 3.09, 0x959189);
  box(center, 0.41, z, 21.61, 0.16, 3.14, gold);
  box(center, 0.56, z, 21.5, 0.073, 3.04, 0xd0cabc);
  for (const side of [-1, 1]) {
    const end = center + side * 9.61;
    for (const d of [-0.79, 0.79]) box(end, 0.57, z + d, 0.29, 2.14, 0.29, gold);
    box(end, 2.66, z, 0.29, 0.24, 1.86, gold);
    dispenser(p, center + side * 5.48, z, fine);
  }
  roadside(p, study[4]);
  return true;
}
