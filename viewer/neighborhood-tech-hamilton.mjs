// A short surviving group of industrial buildings of different ages.
// The long north block is a single low garage, opposite a conversion
// with two entrances and a recessed top floor.
import { sash, faces, portal, near, iron, cement } from "./neighborhood-tech-detail.mjs";
const slate = 0x343a3d,
  cream = 0xd3cbba,
  brown = 0x844835,
  olive = 0x585344;
const hamilton = (id, name, tone, kind, bearing, frontWidth, floors, fields = {}) => ({
  id,
  name,
  tone,
  kind,
  floors,
  bearing,
  frontWidth,
  use: "office",
  roof: 0x6e6a62,
  upper: true,
  section: true,
  blank: true,
  ...fields,
});
export const works = {
  3812: hamilton("716-8", "75 Hamilton Street", 0x86513b, "brick", 218.9, 100.8, 1, { use: "shop" }),
  3825: hamilton("716-5", "85 Hamilton Street", 0x995847, "brick", 218.9, 38.4, 2),
  3792: hamilton("724-3", "90 Hamilton Street", 0xc7bfae, "brick", 38.6, 39.4, 2, {
    height: 25.2,
    sourceHeight: 31.6,
  }),
  3775: hamilton("724-5", "84 Hamilton Street", 0xd5cdbf, "stucco", 38.8, 40.5, 1),
  3763: hamilton("724-7", "66–72 Hamilton Street", 0xb8ad93, "brick", 38.6, 101.2, 3, {
    use: "residential",
    crown: [26.75, 0xaf9f88, "metal"],
  }),
  3739: hamilton("724-12", "60–62 Hamilton and 197–201 Sidney", 0x945143, "brick", 39.1, 19.9, 2, {
    frontX: 1754,
    frontY: -7302,
  }),
};

function arcedCap(p, x, y, r, high, depth, tone) {
  const edge = [];
  for (let i = 0; i <= 14; i++)
    edge.push([x + r * Math.cos((i * Math.PI) / 14), y + high * Math.sin((i * Math.PI) / 14)]);
  p.form(edge, depth, tone);
  return edge;
}
function bodyshop(f, p) {
  const { w, h } = f;
  p.box(w / 2, -0.2, 0.19, w, 1.63, 0.45, cement);
  if (!f.front) {
    for (let i = 0; i < 10; i++) {
      if (i % 5 === 4) continue;
      sash(f, p, (w * (i + 0.5)) / 10, 3.53, 6.61, 6.94, 3, 3, 0x533932, 1);
    }
    p.box(w / 2, h - 0.67, 0.36, w, 0.48, 0.87, slate);
    return true;
  }
  const x = 46.92;
  // The mesh has the high central band already. Keep the cornice level
  // over the door and let the end parapet rise to the actual crest.
  p.box(w / 2, 10.93, 0.3, w, 0.42, 0.68, 0x644334);
  p.box(w / 2, 11.38, 0.49, w, 0.61, 1.13, cement);
  p.box(w / 2, 12.02, 0.65, w, 0.25, 1.42, olive);
  p.box(w / 2, 16.82, 0.15, w - 15.65, 0.32, 0.52, 0x775443);
  for (const u of [9.1, 29.04, 37.65, 56.61, 74.97, w - 7.56]) {
    const a = u < 10 || u > w - 10 ? 0.69 : 1.11;
    p.box(u, 0.13, 0.55, a, 10.76, 1.19, 0x8c553d);
    p.box(u, 1.14, 0.68, a + 0.43, 0.76, 1.49, 0xa79884);
    if (f.fine) for (let j = 0; j < 8; j++) p.box(u, 9.32 + j * 0.2, 0.66, a + 0.14, 0.071, 1.42, 0x663e2d);
  }
  for (const [u, b] of [
    [4.32, 5.14],
    [15.11, 6.3],
    [24.34, 5.81],
    [33.14, 4.86],
    [65.42, 14.22],
    [83.63, 14.24],
    [96.32, 5.09],
  ]) {
    sash(f, p, u, 3.16, b, 7.24, b > 8 ? 5 : 3, 4, 0x683e32, 1, 0.37);
    p.box(u, 2.77, 0.48, b + 0.32, 0.35, 1.01, cream);
  }
  p.box(x, -0.1, 0.23, 17.66, 11.31, 0.58, 0x432921);
  p.box(x, 0, 0.53, 15.63, 10.51, 0.13, 0x70352d);
  if (near(f)) {
    for (let j = 0; j < 19; j++) p.box(x, 0.41 + j * 0.52, 0.61, 15.41, 0.051, 0.114, 0x502d26);
    for (const s of [-1, 1]) p.box(x + s * 8.61, 0.02, 0.64, 0.73, 11.2, 1.36, 0x67372f);
  }
  p.box(x, 12.21, 0.44, 16.43, 1.81, 0.96, 0xe1bf53);
  p.sign(x, 12.28, 0.97, 16.16, 1.63, "DELEO'S  AUTO BODY", 0x2c507d, 0xead675);
  const arch = arcedCap(p, x, 16.9, 10.42, 2.5, 0.18, brown);
  p.form(
    [
      ...arch,
      ...arch
        .slice()
        .reverse()
        .map(([u, y]) => [u, y + 0.37]),
    ],
    0.23,
    cement,
  );
  p.box(x, 14.51, 0.18, 11.36, 1.84, 0.42, 0xb49e80);
  for (const side of [-1, 1]) {
    const center = x + 31.31 * side;
    const medallion = [];
    for (let i = 0; i < 14; i++)
      medallion.push([
        center + 1.05 * Math.cos((i * Math.PI) / 7),
        14.62 + 1.05 * Math.sin((i * Math.PI) / 7),
      ]);
    p.form(medallion, 0.28, cream);
  }
  return true;
}

function factory(f, p) {
  const { w, h, base } = f;
  if (w < 9) return true;
  p.box(w / 2, h - 0.56, 0.35, w, 0.54, 0.78, slate);
  const n = f.front ? 3 : Math.max(1, Math.round(w / 13.56)),
    pitch = w / n;
  if (!base) p.box(w / 2, -0.37, 0.16, w, 2.93, 0.42, 0xab9d88);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch,
      d = pitch - 2.77;
    if (!base) {
      if (f.front && i === 1) {
        p.box(x, 0.36, 0.29, 6.19, 9.52, 0.65, cream);
        p.box(x, 0.54, 0.66, 4.18, 8.22, 0.26, 0xbdb5a4);
        sash(f, p, x, 3.36, 3.37, 5.21, 2, 3, cream, 1, 1.01);
        p.sign(x, 8.85, 0.74, 2.33, 0.81, "85", cream, slate);
        p.box(x, 9.93, 1.57, 8.09, 0.48, 3.28, 0x83482d);
        if (f.fine) for (const d of [-1, 1]) p.box(x + 2.94 * d, 9, 0.71, 0.29, 0.99, 1.62, olive);
        for (let j = 0; j < 3; j++) p.box(x, -0.18, 1.58 + j * 0.83, 6.49, 0.87 - 0.23 * j, 0.93, cement);
        p.apron?.([
          [x - 3.4, 0.15],
          [x + 3.4, 0.15],
          [x + 3.4, 4.62],
          [x - 3.4, 4.62],
        ]);
      } else sash(f, p, x, 2.63, d, Math.min(9.21, h - 3.37), 4, 4, slate, 1, 0.28);
    }
    if (h + base < 26) continue;
    sash(f, p, x, 16.89 - base, d, 9.18, 5, 4, slate, 1, 0.26);
    if (!base) {
      p.box(x, 12.26, 0.24, d, 3.68, 0.54, 0x844534);
      if (near(f))
        for (let k = 0; k < 7; k++)
          p.box(x + ((k - 3) * d) / 7.38, 12.43, 0.34, d / 10.52, 3.27, 0.59, 0x9d5947);
    }
  }
  return true;
}

function pair(f, p) {
  const { w, h } = f,
    two = f.row === 3792;
  if (w < 7.3) return true;
  p.box(w / 2, h - 0.48, 0.32, w, 0.39, 0.69, slate);
  if (f.front) {
    p.box(w / 2, h - 0.48, 0.21, w * 0.57, 1.39, 0.53, two ? 0xbaa996 : 0xcdc4b7);
    p.box(w / 2, h + 0.91, 0.33, w * 0.57, 0.33, 0.79, slate);
    if (two) {
      // The upper sash pairs flank a narrow stair, with a recessed
      // right-hand entrance below an isolated large window.
      for (const x of [4.88, 14.11, 20.38, 33.92]) {
        sash(f, p, x, 13.68, 4.74, 7.26, 1, 2, iron, 1);
        p.box(x, 13.29, 0.29, 5.34, 0.39, 0.67, cement);
      }
      for (const x of [14.11, 20.38]) sash(f, p, x, 6.14, 4.54, 5.42, 1, 2, iron, 1);
    } else {
      sash(f, p, 5.76, 4.36, 2.97, 6.64, 1, 2, slate, 1);
      p.box(16.54, -0.19, 0.18, 10.61, 11.43, 0.41, slate);
      sash(f, p, 16.54, 1.52, 9.74, 7.81, 4, 4, slate, 4, 0.45);
      p.box(16.54, 10.23, 0.44, 10.22, 0.77, 0.42, cement);
      p.box(16.54, 11.62, 0.74, 1.63, 0.51, 1.69, lead);
      p.box(37.69, 1, 0.56, 0.29, h - 1, 0.51, cement);
    }
    const x = two ? 33.97 : 29.64;
    p.box(x, -0.16, 0.18, 6.52, 9.58, 0.45, 0x40392f);
    p.box(x, 0.19, 0.51, 3.69, 8.12, 0.21, 0x594e42);
    p.sign(x, 8.45, 0.51, 2.47, 0.76, two ? "90" : "84", null, cream);
    return true;
  }
  const n = Math.max(1, Math.round(w / (two ? 11.4 : 13.57))),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (two) {
      const b = Math.min(5.56, pitch * 0.62);
      for (let k = 0; k < 2; k++) sash(f, p, x, 3.26 + k * 11.49, b, 7.4, 2, 2, slate, 1, 0.19);
      if (i % 2 === 1 && i < n - 1) p.box(x + pitch / 2, 0.01, 0.29, 0.98, h - 0.41, 0.68, 0xb9ae9e);
    } else {
      const top = Math.min(10.45, h - 1.87);
      sash(f, p, x, 3.54, 3.54, top - 3.58, 1, 2, slate, 1, 0.14);
      arcedCap(p, x, top - 0.12, 1.88, 0.52, 0.24, slate);
    }
  }
  return true;
}
const lead = 0x454648;

function apartments(f, p) {
  const { w, h, base } = f;
  if (w < 5.52) return true;
  p.box(w / 2, h - 0.86, 0.89, w + 1.14, 0.77, 2.12, h > 25 ? 0x675e53 : 0x514942);
  p.box(w / 2, h - 0.18, 1.01, w + 1.23, 0.21, 2.34, cream);
  if (!base) p.box(w / 2, -0.18, 0.16, w, 2.47, 0.46, 0xb3a98d);
  const n = f.front ? 14 : Math.max(1, Math.round(w / 8.24)),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    if (base) {
      if (base < 24 || h < 8) continue;
      sash(f, p, x, 0.91, Math.min(3.62, pitch - 0.74), h - 2.34, 2, 2, iron, 1);
      continue;
    }
    const b = Math.min(3.29, pitch - 1.34);
    if (f.front && (i === 4 || i === 10)) {
      p.box(x, 1.32, 0.21, 4.62, 9.89, 0.54, 0x594e40);
      p.box(x, 2.14, 0.53, 3.76, 8, 0.24, 0x68543d);
      sash(f, p, x, 5.14, 3, 4.01, 3, 2, slate, 1, 0.88);
      p.sign(x, 10.14, 0.63, 2.31, 0.82, i === 4 ? "66" : "72", null, cream);
      for (let j = 0; j < 4; j++) p.box(x, -0.24, 0.71 + j * 0.79, 4.24, 2.35 - 0.51 * j, 0.86, cement);
      for (const s of [-1, 1]) {
        p.box(x + s * 2.04, 2.31, 2.14, 0.13, 3.33, 0.13, iron, -0.99, Math.PI / 2);
        for (let j = 0; j < 2; j++)
          p.box(x + s * 2.04, 2.02 - j * 1.55, 0.73 + j * 2.72, 0.13, 3.12, 0.13, iron);
      }
    } else {
      sash(f, p, x, 4.86, b, 6.25, 3, 4, slate, 0, 0.28);
      p.box(x, 4.53, 0.46, b + 0.41, 0.33, 1.02, 0x9b896d);
      if (f.front) {
        for (const s of [-1, 1]) {
          const a = x + s * (b / 2 + 0.77);
          p.box(a, 4.56, 0.27, 1.29, 6.74, 0.36, iron);
          if (f.fine && f.dist < 104)
            for (let j = 0; j < 18; j++) p.box(a, 4.91 + j * 0.33, 0.47, 1.21, 0.072, 0.12, 0x525557);
        }
      }
    }
    if (h > 23) {
      sash(f, p, x, 16.35, b, 6.67, 2, 3, iron, 1, 0.22);
      p.box(x, 15.97, 0.34, b + 0.24, 0.33, 0.72, 0x9c886b);
    }
    if (h > 34) sash(f, p, x, 27.54, b, 6.73, 2, 2, iron, 1);
  }
  return true;
}

function composite(f, p) {
  const { w, h, base } = f;
  if (w < 7.08) return true;
  const white = (faces(f, 39) && w < 28 && h > 20) || (faces(f, 129) && w < 26 && w > 23);
  if (white) {
    f.tone = 0xc5bcaa;
    f.kind = "stucco";
    p.box(w / 2, 0.04, 0.18, w, 12.86, 0.42, 0x9e9384);
    if (near(f)) for (let i = 0; i < 16; i++) p.box(w / 2, 0.53 + i * 0.76, 0.45, w, 0.09, 0.09, 0x756e66);
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 5.99;
      if (faces(f, 129) && s < 0) portal(f, p, x, 7.13, 10.72, brown, "197", 0.83);
      else sash(f, p, x, 2.76, 7.77, 8.71, 2, 2, slate, 1, 0.78);
      sash(f, p, x, 15.68, 6.86, 7.17, 1, 1, slate, 5, 0.24);
      p.box(w / 2 + s * (w / 2 - 0.86), 12.75, 0.42, 0.84, h - 12.64, 0.91, 0xb7ac95);
    }
    return true;
  }
  p.box(w / 2, h - 0.82, 0.48, w, 0.75, 1.06, lead);
  const n = Math.max(1, Math.round(w / 10.03)),
    step = w / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    if (!base) {
      const door =
        f.front && i === 0
          ? "60"
          : faces(f, 39) && w > 48 && i === 2
            ? "62"
            : faces(f, 129) && w < 15
              ? "201"
              : null;
      if (door) {
        portal(f, p, x, Math.min(step - 0.49, 7.73), 10.12, iron, door);
        arcedCap(p, x, 10.06, 3.81, 0.63, 0.81, lead);
      } else sash(f, p, x, 3.48, Math.min(6.57, step - 2.49), 8.32, 1, 2, lead, 1);
    }
    if (h + base > 24) {
      const y = base ? 1.16 : 16.89;
      sash(f, p, x, y, Math.min(5.92, step - 2.04), Math.min(7.73, h - y - 1.47), 2, 2, slate, 1);
    }
  }
  return true;
}

export function onHamilton(f, p) {
  switch (f.row) {
    case 3812:
      return bodyshop(f, p);
    case 3825:
      return factory(f, p);
    case 3792:
    case 3775:
      return pair(f, p);
    case 3763:
      return apartments(f, p);
    default:
      return composite(f, p);
  }
}
