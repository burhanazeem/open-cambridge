// East Campus parallels. The 2010 mesh has three successive house faces
// on each long side. The lobby is in the middle house facing the court.
const east = { kind: "brick", tone: 0xb8aa99, roof: 0x777772, use: "residential", floors: 5, blank: true };
export const eastStudies = {
  4119: {
    ...east,
    id: "668-62",
    name: "East Campus • West Parallel",
    bearing: 65,
    frontX: 6349,
    frontY: -6429,
  },
  4148: {
    ...east,
    id: "668-64",
    name: "East Campus • East Parallel",
    bearing: 245,
    frontX: 6464,
    frontY: -6378,
  },
};
const limestone = 0xcec4b1,
  cap = 0xe0d7c4,
  steel = 0x383833;

function vestibule(f, p) {
  const c = f.w / 2;
  p.box(c, 0.23, 0.43, 13.6, 10.21, 0.89, limestone);
  p.box(c, 0.34, 0.91, 11.63, 9.32, 0.33, steel);
  for (let j = 0; j < 4; j++) {
    const x = c + (j - 1.5) * 2.8;
    p.glass(x, 0.49, 1.14, 2.61, 7.37, 1, 0.22);
    p.glass(x, 8.13, 1.14, 2.61, 1.19, 1, 0.24);
    if (f.fine && (j === 1 || j === 2))
      p.box(c + (j === 1 ? -0.4 : 0.4), 2.55, 1.28, 0.12, 2.38, 0.15, 0xafa99b);
  }
  p.box(c, 9.81, 1.06, 14.38, 0.32, 2.35, 0x837c6a);
  p.box(c, 10.1, 1.19, 14.61, 0.58, 2.52, cap);
  if (f.fine)
    for (const side of [-1, 1]) {
      p.box(c + 7.42 * side, 5.54, 0.36, 0.43, 1.86, 0.8, steel);
      p.box(c + 7.42 * side, 5.71, 0.73, 0.28, 1.31, 0.21, 0xe1d7b6);
    }
}

export function parallels(f, p) {
  const { w, h, fine } = f;
  if (h < 45 || w < 32) return false;
  const deck = (h - 2.06) / 5;
  const n = w > 70 ? 12 : 4;
  const module = w / n;
  const cornice = 4 * deck + 0.41;
  const close = f.dist < (f.mobile ? 213 : 327);
  p.box(w / 2, 0.01, 0.17, w, 2.91, 0.39, limestone);
  p.box(w / 2, 2.89, 0.29, w, 0.16, 0.64, 0xa69b89);
  p.box(w / 2, cornice - 0.69, 0.38, w, 0.45, 0.83, 0x8c8375);
  p.box(w / 2, cornice - 0.28, 0.41, w, 0.89, 0.98, limestone);
  p.box(w / 2, cornice + 0.53, 0.71, w, 0.35, 1.55, cap);
  p.box(w / 2, h - 0.53, 0.28, w, 0.56, 0.68, limestone);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * module;
    const pier = n === 12 && (i === 2 || i === 9);
    const vent = n === 12 && (i === 3 || i === 8);
    if (pier) {
      p.box(x, 1.92, 0.57, 7.12, cornice - 2, 1.23, limestone);
      p.box(x, 11.26, 1.19, 6.62, 0.68, 0.73, cap);
      p.box(x, 11.87, 1.13, 6.04, 0.36, 0.61, 0xa59884);
      if (fine)
        for (const side of [-1, 1]) p.box(x + side * 2.71, 12.3, 1.18, 0.18, cornice - 13.03, 0.27, cap);
    }
    for (let k = 0; k < 5; k++) {
      if (f.front && k === 0 && (i === 5 || i === 6)) continue;
      const depth = pier && k < 4 ? 1.2 : 0.07;
      const y = k * deck + (k === 0 ? 3.18 : 2.34);
      const width = vent && k < 4 ? 2.9 : 3.27,
        height = deck - (k === 0 ? 4.14 : 4.41);
      if (close) {
        p.box(x, y - 0.12, depth + 0.062, width + 0.51, height + 0.44, 0.18, steel);
        p.box(x, y - 0.43, depth + 0.29, width + 0.78, 0.41, 0.62, limestone);
      }
      if (vent && k === 2) {
        if (!close) p.box(x, y, depth + 0.05, width, height, 0.16, steel);
        if (fine)
          for (let dy = 0.29; dy < height; dy += 0.57)
            p.box(x, y + dy, depth + 0.32, width, 0.12, 0.24, 0x6f716e);
        continue;
      }
      p.glass(x, y, depth + 0.22, width, height, 0);
      if (fine) {
        p.box(x, y + height * 0.56, depth + 0.33, width + 0.22, 0.19, 0.23, steel);
        if (pier && k < 3) {
          p.box(x, y + height + 0.34, depth + 0.17, width + 1, 0.31, 0.39, cap);
          for (const sign of [-1, 1])
            p.box(x + sign * (width / 2 + 0.36), y - 0.25, depth + 0.2, 0.27, height + 0.67, 0.44, cap);
        }
      }
    }
  }
  if (f.front) vestibule(f, p);
  return true;
}
