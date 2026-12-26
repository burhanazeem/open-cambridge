// A corner seen at several dates on Brookline. The earlier mesh has
// both workshops. The former ice company, on the later consolidated
// lot, has its own outline and a very different roof elevation.
import { sash, portal, near, faces, iron, cement } from "./neighborhood-tech-detail.mjs";
const brown = 0x905546,
  zinc = 0x66696a,
  slate = 0x303639,
  gray = 0x707a7d;
const common = { kind: "brick", bearing: 308.1, roof: 0x817e7b, blank: true };
export const motors = {
  4169: {
    ...common,
    id: "694-2",
    name: "EMF Building",
    tone: brown,
    floors: 2,
    use: "office",
    upper: true,
    section: true,
    inset: 39,
    frontWidth: 16,
    frontX: 2200,
    frontY: -6187,
  },
  16578: {
    ...common,
    id: "694-1",
    name: "Metropolitan Ice Company building",
    tone: 0x945548,
    floors: 1,
    use: "office",
    height: 12.2,
    sourceHeight: 54.2,
    frontWidth: 24.1,
  },
  3813: {
    ...common,
    id: "716-7",
    name: "179 Sidney Street",
    tone: 0xdeddd4,
    bearing: 129.2,
    frontWidth: 49.2,
    use: "office",
    floors: 3,
  },
  3859: {
    ...common,
    id: "716-1",
    name: "98–100 Erie Street",
    tone: 0xb9a585,
    bearing: 38.7,
    frontWidth: 129.8,
    use: "residential",
    floors: 2,
    upper: true,
    section: true,
    inset: 34,
  },
};

function ice(f, p) {
  const { w, h } = f;
  if (w < 8) return true;
  p.box(w / 2, h - 0.42, 0.37, w, 0.41, 0.82, slate);
  p.box(w / 2, h - 1.67, 0.13, w, 0.56, 0.32, 0x7c453b);
  if (f.front) {
    const x = 0.61 * w;
    p.box(x, 0.01, 0.17, 15.42, 9.29, 0.39, 0x482c25);
    sash(f, p, x, 0.48, 14.58, 8.41, 7, 4, slate, 1, 0.62);
    sash(f, p, 3.88, 4.42, 1.75, 3.72, 1, 1, slate, 4);
    p.box(3.88, 8.95, 0.52, 1.22, 0.67, 1.07, slate);
    p.box(x, h - 2.43, 0.26, 16.96, 0.37, 0.53, 0x7c453b);
    // Across to the original yard behind the Brookline fence.
    p.apron?.(
      [
        [-9, -9.72],
        [0.08, -9.72],
        [0.08, 0.04],
        [w, 0.04],
        [w, 41.9],
        [-9, 41.9],
      ],
      0xe4dfdb,
    );
    return true;
  }
  if (faces(f, 218)) return true;
  if (faces(f, 38) && w > 20) {
    const n = w > 40 ? 3 : 1;
    for (let i = 0; i < n; i++) sash(f, p, ((i + 0.5) * w) / n, 0.63, w / n - 2.31, 8.18, 4, 3, slate, 1);
  } else if (faces(f, 308) && w > 12) {
    portal(f, p, w / 2, 7.43, 9.03, iron);
  }
  return true;
}

// A new color study for the mural site. Long bands, facets and irregular
// offsets use the extent of the wall without tracing the painting or type.
function mural(f, p) {
  const span = f.w - 9;
  const pool = [0x5a9bc2, 0x40b2b2, 0xceb875, 0x709ee4, 0xc47764, 0x50a468, 0x6ea8ba, 0x9db579];
  const step = span / 14,
    delta = (f.h - 14.55) / 4;
  if (!near(f)) {
    p.box(span / 2, 13.6, 0.06, span, f.h - 14.3, 0.16, 0x829891);
    return;
  }
  p.box(span / 2, 12.29, 0.12, span, 1.39, 0.38, zinc);
  for (let i = 0; i < 14; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * step,
        y = 13.64 + j * delta;
      const k = (i * 17 + j * 13 + (i + 1) * (j + 4)) % pool.length;
      const r = x + step,
        top = y + delta;
      const cut = (0.16 + 0.29 * Math.sin(i + j * 2)) * delta;
      p.form(
        [
          [x, y],
          [r, y],
          [r, y + delta / 2 + cut],
          [x, y + delta / 2 - cut],
        ],
        0.19,
        pool[k],
      );
      p.form(
        [
          [x, y + delta / 2 - cut],
          [r, y + delta / 2 + cut],
          [r, top],
          [x, top],
        ],
        0.19,
        pool[(k + i + j) % pool.length],
      );
    }
  }
  if (f.fine)
    for (let i = 2; i < 12; i += 3) {
      p.box(i * step, 21.65, 0.23, 0.34, 5.16, 0.13, 0xb37853);
      p.box(i * step + 0.84, 26.27, 0.23, 1.95, 0.53, 0.13, 0xb37853);
    }
  p.box(span / 2, f.h - 0.59, 0.29, span, 0.44, 0.69, slate);
}

function paintedSign(p, x, y, w, h, line) {
  p.box(x, y - 0.16, 0.19, w + 0.4, h + 0.31, 0.51, 0x473933);
  p.box(x, y, 0.42, w, h, 0.13, 0xb1562e);
  p.sign(x, y + 0.21, 0.54, w - 0.39, h - 0.41, line, null, 0x343d41);
}

function emf(f, p) {
  const { w, h, base } = f;
  if (w < 6.5) return true;
  const front = faces(f, 308, 3);
  if (f.front) {
    portal(f, p, w / 2, 11.62, 10.08, slate);
    p.box(w / 2, 10.13, 0.42, 11.95, 0.54, 0.98, 0x64392f);
    p.box(w / 2, 11.22, 0.22, 7.24, 2.07, 0.51, 0x803627);
    p.sign(w / 2, 11.27, 0.51, 6.85, 1.95, "EMF", null, 0xb04b36);
    sash(f, p, w / 2, 15.42, 5.92, 14.96, 2, 6, slate, 1, 0.22);
    p.box(w / 2, h - 2.47, 2.12, 7.23, 0.23, 4.42, blackSteel);
    p.apron?.(
      [
        [-0.63, 0],
        [w, 0],
        [w, 33.6],
        [-0.7, 33.6],
      ],
      0xe4dfdb,
    );
    return true;
  }
  if (base >= 32) return true;
  if (faces(f, 38) && h > 32 && w > 60) {
    mural(f, p);
    return true;
  }
  if (base) {
    if (w > 45) {
      f.tone = 0x777a76;
      f.kind = "metal";
      p.box(w / 2, h - 0.27, 0.33, w, 0.26, 0.72, gray);
      if (f.fine) for (let x = 1.18; x < w; x += 1.42) p.box(x, 0.08, 0.17, 0.14, h - 0.42, 0.38, gray);
    }
    return true;
  }
  p.box(w / 2, h - 0.48, 0.34, w, 0.49, 0.74, slate);
  if (front && w > 70) {
    // Restored bands of glass above the former painted wall.
    const pitch = w / 5;
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * pitch;
      sash(f, p, x, 13.73, pitch - 0.99, 6.08, 5, 3, slate, 1, 0.29);
      if (i === 1) portal(f, p, x, 12.51, 9.72, slate);
      else sash(f, p, x, 1.56, pitch - 0.42, 8.39, 3, 1, slate, 5, 0.43);
    }
    p.box(w / 2, 1.11, 0.62, w, 0.47, 1.32, 0x834432);
    p.box(w / 2, 9.89, 0.48, w, 0.47, 1.16, slate);
    p.box(w / 2, 10.43, 0.46, w, 2.73, 0.96, 0x873f34);
    return true;
  }
  if (faces(f, 40) && w > 25 && w < 35) {
    const pitch = w / 2;
    for (let i = 0; i < 2; i++) {
      const x = pitch * (i + 0.5);
      sash(f, p, x, 12.58, pitch - 2.42, 6.97, 5, 3, slate, 1, 0.23);
      p.box(i * pitch, 0.18, 0.26, 0.7, 20.41, 0.71, 0x885044);
      if (!i) paintedSign(p, x, 8.64, pitch - 2.42, 3.24, "EMF");
      else {
        p.box(x, 8.37, 0.23, pitch - 1.87, 3.55, 0.49, slate);
        p.box(x, 8.58, 0.52, pitch - 2.23, 3.1, 0.18, 0xb1562e);
        p.sign(x, 10.06, 0.65, 11.67, 1.49, "SALES ROOMS", null, blackSteel);
        p.sign(x, 8.63, 0.65, 10.41, 1.3, "ENTRANCE", null, blackSteel);
      }
    }
    return true;
  }
  const side = faces(f, 218) && h < 27;
  if (!side) {
    f.tone = 0x858886;
    f.kind = "metal";
  }
  if (w < 12) return true;
  const n = Math.max(1, Math.round(w / 15.4));
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    sash(f, p, x, 2.13, side ? w / n - 0.72 : w / n - 3.18, 8.76, side ? 4 : 3, 2, slate, 1, 0.31);
    sash(f, p, x, 13.53, w / n - 3.18, side ? 5.95 : h - 17.42, side ? 4 : 3, side ? 2 : 4, slate, 1, 0.31);
  }
  return true;
}
const blackSteel = 0x293236;

function erieCorner(f, p) {
  const { w, h } = f;
  if (w < 9) return true;
  const n = f.front ? 7 : Math.max(1, Math.round(w / 8.12));
  const step = w / n;
  p.box(w / 2, -0.23, 0.16, w, 4.54, 0.38, 0xa29d94);
  p.box(w / 2, h - 0.88, 0.43, w, 0.62, 0.99, 0xc4bfb5);
  p.box(w / 2, h - 0.29, 0.54, w, 0.26, 1.21, 0x90968e);
  if (f.front) {
    p.apron?.(
      [
        [0, 0],
        [w, 0],
        [w, 17.63],
        [0, 17.63],
      ],
      0xdad5c8,
    );
    // The steel and glass canopy at the south end turns down to meet
    // the raised steps in front of the doors.
    const x = step;
    p.box(x, -0.32, 0.74, 12.97, 4.66, 1.83, cement);
    portal({ ...f, rise: () => 4.23 }, p, x, 11.66, 14.5, gray, "179");
    sash(f, p, x, 14.62, 11.16, 5.13, 3, 1, iron, 5, 0.39);
    p.box(x, 20.1, 4.18, 13.33, 0.71, 8.91, zinc);
    p.box(x, 19.89, 4.26, 12.96, 0.22, 8.83, 0x84999d);
    for (const side of [-1, 1]) {
      p.column(x + side * 5.16, 3.19, 4.34, 0.42, 17.12, 0x9b9d98);
      const rail = x + side * 5.12;
      p.box(rail, 0.28, 8.61, 0.15, 9.76, 0.16, slate, -1.212, Math.PI / 2);
      for (let i = 0; i <= 3; i++) p.box(rail, 3.96 - i * 1.14, 4.07 + i * 3.04, 0.13, 3.01, 0.13, slate);
    }
    for (let i = 0; i < 8; i++) {
      const high = 4.43 - i * 0.57;
      p.box(x, -0.27, 2.52 + i * 1.52, 11.96, high + 0.32, 1.63, cement);
      p.box(x, high, 2.54 + i * 1.52, 12.14, 0.12, 1.61, 0x8d8a80);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    if (!f.front || i > 1) sash(f, p, x, 0.71, 3.24, 2.84, 1, 1, iron, 4, 0.39);
    for (let j = 0; j < 3; j++) {
      if (f.front && i < 2 && j < 2) continue;
      const y = 5.75 + j * 9.81;
      if (f.front && i === 3 && j === 2) {
        p.box(x, y - 0.35, 0.75, 6.37, 7.91, 1.67, blackSteel);
        sash(f, p, x, y, 5.87, 6.81, 3, 2, slate, 1, 1.85);
        p.box(x, y + 7.14, 1, 7, 0.3, 2.17, blackSteel);
        p.box(x, y - 0.51, 0.91, 6.92, 0.32, 1.98, blackSteel);
        continue;
      }
      sash(f, p, x, y, Math.min(3.8, step - 1.21), 6.61, 1, 2, slate, 1);
      if (near(f)) p.box(x, y - 0.31, 0.32, 4.24, 0.28, 0.76, 0xafa791);
    }
  }
  return true;
}

function lofts(f, p) {
  const { w, h, base } = f;
  if (w < 7) return true;
  const center = w / 2;
  p.box(center, h - 0.53, 0.33, w, 0.42, 0.73, smokeTrim);
  if (base) {
    f.tone = 0xa9937f;
    if (w > 18 && near(f)) {
      const n = Math.max(1, Math.round(w / 13.78));
      for (let i = 0; i < n; i++)
        sash(f, p, ((i + 0.5) * w) / n, 0.88, w / n - 4.2, Math.min(6.27, h - 1.97), 3, 1, iron, 1);
    }
    return true;
  }
  if (f.front) {
    const bay = (x, b, brick, door) => {
      if (brick) p.box(x, 0.09, 0.22, b, h - 0.68, 0.53, 0x875042);
      sash(f, p, x, 13.62, b - 2.53, 7.48, 5, 3, slate, 1, 0.72);
      if (door) {
        portal(f, p, x, b - 2.18, 10.35, slate, door, 0.97);
        p.box(x, 10.45, 1.24, b, 0.44, 2.61, slate);
      } else sash(f, p, x, 2.31, b - 1.49, 8.05, 5, 3, slate, 1, 0.82);
      for (const s of [-1, 1]) p.box(x + s * b * 0.5, 0, 0.66, 0.88, h - 0.8, 1.37, brown);
    };
    const widths = [14, 15.6, 11.73, 15, 14.9, 13.6, 16, 12.51, w - 113.34];
    let left = 0;
    for (let i = 0; i < widths.length; i++) {
      const b = widths[i];
      bay(left + b / 2, b, [1, 2, 3, 6, 7].includes(i), i === 2 ? "98" : i === 7 ? "100" : null);
      left += b;
    }
    return true;
  }
  const low = faces(f, 39) && h < 19;
  if (low) {
    p.box(center, h - 1.51, 0.46, w, 1.17, 1.12, brown);
    for (let i = 0; i < 2; i++) {
      sash(f, p, (i + 0.5) * center, 1.04, center - 1.04, h - 3.26, 4, 3, iron, 1, 0.31);
      p.box(i * center, 0.11, 0.56, 1.42, h - 0.33, 1.21, brown);
    }
    p.box(center, h + 2.93, 0.42, w, 0.14, 0.14, iron);
    const n = f.fine ? 40 : 9;
    for (let i = 0; i <= n; i++) p.box((i * w) / n, h - 0.08, 0.41, 0.09, 3.04, 0.11, iron);
    return true;
  }
  const n = Math.max(1, Math.round(w / 14.6)),
    step = w / n;
  for (let j = 0; j < (h > 21 ? 2 : 1); j++) {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step;
      sash(f, p, x, j * 10.33 + 2.36, step - 2.13, 8.33, 4, 3, slate, 1);
    }
  }
  return true;
}
const smokeTrim = 0x695e50;
export function onMotors(f, p) {
  if (f.row === 16578) return ice(f, p);
  if (f.row === 4169) return emf(f, p);
  if (f.row === 3813) return erieCorner(f, p);
  return lofts(f, p);
}
