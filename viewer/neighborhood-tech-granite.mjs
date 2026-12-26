// West of the MIT campus. The 1950s pavilions at Morse, the Institute
// warehouse and two much older houses all sit on different street grids.
import { near, faces, sash, portal, iron, cement } from "./neighborhood-tech-detail.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

export const granite = {
  3496: {
    id: "749-1",
    name: "MIT warehouse WW15",
    kind: "concrete",
    tone: 0xc3b49b,
    roof: 0x68655e,
    bearing: 308.2,
    frontWidth: 168.9,
    use: "office",
    floors: 1,
    blank: true,
  },
  3555: {
    id: "743-1",
    name: "308 Brookline at Chestnut",
    kind: "wood",
    tone: 0x8c8174,
    roof: 0x37393e,
    bearing: 307.7,
    frontWidth: 11.94,
    use: "residential",
    floors: 2,
    blank: true,
  },
  3565: {
    id: "740-1",
    name: "Morse School",
    kind: "brick",
    tone: 0xa35d3e,
    bearing: 38.87,
    frontWidth: 19.23,
    groundInset: 22,
    roof: 0x978e83,
    blank: true,
    use: "academic",
    floors: 1,
    upper: true,
    section: true,
  },
  3702: {
    id: "730-10",
    name: "154–158 Magazine",
    kind: "stucco",
    tone: 0xe1d5c9,
    bearing: 166.7,
    frontWidth: 10.75,
    groundInset: 16,
    roof: 0x7f756b,
    blank: true,
    use: "residential",
    floors: 3,
  },
};
const porcelain = 0xe4dcc8,
  bronze = 0x54473c,
  gray = 0x99948a,
  pink = 0xd0a38f;

// Street grade and survey floor diverge by nearly eight feet along the
// rear dock. Anchor each door at its own landing while keeping one roof.
function station(f, p, x, draw) {
  const saved = f.trimGrade;
  const grade = f.rise?.(x, 2) ?? 0;
  f.trimGrade = grade;
  try {
    draw(pivot(p, 0, 0, 0, grade), grade);
  } finally {
    f.trimGrade = saved;
  }
}

function exchange(f, p) {
  const { w, h } = f;
  f.tone = 0xb8ab96;
  station(f, p, 15, (p, grade) => {
    p.box(12, 0, 0.14, 23.92, 12.55 - grade, 0.37, pink);
    p.box(9.55, 3.32, 0.33, 4.65, 7.84, 0.47, 0x802329);
    p.glass(9.55, 6.74, 0.65, 3.41, 3.7, 3, 0.82);
    p.box(9.55, 3.76, 0.67, 3.45, 1.52, 0.16, 0x952629);
    p.box(7.98, 6.05, 0.85, 0.11, 0.86, 0.19, gray);
    p.box(13.08, 7.07, 0.39, 1.89, 1.47, 0.35, 0x555d60);
    p.box(10.24, 0.15, 3.36, 20.45, 3.28, 6.87, cement);
    p.box(10.24, 3.09, 3.51, 20.45, 0.49, 7.16, 0xa39e95);
    p.box(6.61, 4.19, 7.1, 6.22, 3.42, 0.27, 0x852127);
    p.sign(6.61, 4.46, 7.29, 5.81, 2.86, "MIT FX", 0x252a2b, 0xdebe69);
    for (let i = 0; i < 6; i++) {
      p.box(20.99 + i * 0.88, 0.06, 3.51, 0.92, 2.94 - 0.49 * i, 5.8, cement);
      p.column(20.99 + i * 0.88, 2.94 - 0.49 * i, 6.38, 0.11, 3, iron);
    }
    for (const x of [2.16, 17.84]) p.column(x, 3.44, 6.32, 0.24, 9.16 - grade / 2, gray);
    p.box(10.15, 6.73, 6.78, 20.23, 0.16, 0.22, porcelain);
    if (f.fine) for (let x = 0.33; x < 20.1; x += 0.77) p.column(x, 3.43, 6.77, 0.11, 3.39, porcelain);
  });
  const band = 12.48 + (f.rise?.(15, 2) ?? 0) / 2;
  p.apron?.(
    [
      [25, 2],
      [39, 2],
      [39, 24],
      [25, 24],
    ],
    0xb4aea6,
  );
  p.box(w / 2, band, 3.87, w, 0.47, 8.16, iron);
  p.box(w / 2, band + 0.35, 3.85, w, 0.15, 8.42, porcelain);
  for (let j = 0; j < 8; j++) {
    const x = 34.42 + 18.24 * j;
    station(f, p, x, (p, grade) => {
      const rise = Math.max(0, band - 12.48 - grade);
      p.box(x, 2.06, 0.42, 12.13, 9.49 + rise, 0.94, 0x453e39);
      p.box(x, 2.38, 0.96, 11.46, 8.94 + rise, 0.19, 0x9b9991);
      sash(f, p, x, 8.42 + rise * 0.55, 9.51, 1.68, 4, 1, iron, 4, 1.14);
      p.box(x, -0.3, 1.05, 13.63, 2.61, 2.23, cement);
      if (f.fine) {
        for (const side of [-1, 1]) p.box(x + side * 5.45, 1.18, 2.38, 0.83, 1.36, 0.67, iron);
        for (let i = 0; i < 5; i++) p.box(x, 3.1 + i * 1.07, 1.08, 11.41, 0.076, 0.08, gray);
      }
    });
  }
  for (let i = 0; i < 8; i++)
    sash(
      f,
      p,
      ((i + 0.5) * w) / 8,
      band + 1.08,
      w / 8 - 3.16,
      Math.min(7.14, h - band - 1.77),
      6,
      3,
      gray,
      1,
    );
}

function ww15(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.46, 0.34, w, 0.45, 0.85, iron);
  if (w < 25) return true;
  if (faces(f, 128)) exchange(f, p);
  else if (f.front) {
    const pitch = 23.76;
    for (let j = 0; j < 7; j++) {
      const x = 10.11 + pitch * j;
      p.box(x, 10.98, 0.14, 20.31, 5.46, 0.34, gray);
      sash(f, p, x, 11.31, 19.86, 4.69, 6, 3, iron, 4, 0.39);
    }
    station(f, p, 43.55, (p) => {
      p.box(43.55, 0.09, 0.18, 7.86, 9.02, 0.39, bronze);
      sash(f, p, 43.55, 2.62, 6.35, 5.38, 2, 1, iron, 3, 0.43);
      p.sign(43.55, 9.23, 0.52, 5.98, 1.34, "350", iron, porcelain);
      p.box(43.55, 10.64, 1.84, 10.31, 0.33, 3.88, iron);
      p.apron?.([
        [39.55, 0],
        [47.69, 0],
        [47.69, 12.3],
        [39.55, 12.2],
      ]);
    });
    station(f, p, w - 8.46, (p) => p.box(w - 8.46, 0.1, 0.25, 3.89, 8.91, 0.53, 0x7a6e61));
    for (let x = 16; x < w; x += 32) {
      if (Math.abs(x - 43.55) < 7) continue;
      p.box(x, 4.51, 0.19, 1.17, 1.34, 0.58, 0x78665c);
    }
  } else {
    const n = Math.round(w / 28);
    for (let i = 0; i < n; i++) {
      if (!i && faces(f, 197)) continue;
      sash(f, p, ((i + 0.5) * w) / n, 12.23, 14.23, 5.12, 5, 3, iron, 4);
    }
    if (faces(f, 197) && w > 170) {
      station(f, p, 7.26, (p) => {
        p.box(7.26, 0.05, 0.21, 11.55, 13.85, 0.45, 0x53443a);
        p.box(7.26, 13.8, 0.39, 12.41, 0.7, 0.89, bronze);
      });
    }
  }
  return true;
}

function mansard(f, p) {
  const { w, h } = f;
  if (w < 3.6) return true;
  p.box(w / 2, -0.4, 0.19, w, 4.68, 0.47, 0x814736);
  p.box(w / 2, 3.94, 0.42, w, 0.64, 0.89, porcelain);
  p.box(w / 2, h - 1.08, 0.55, w + 0.7, 0.56, 1.34, porcelain);
  p.box(w / 2, h - 0.52, 0.73, w + 0.94, 0.44, 1.69, porcelain);
  if (f.fine) {
    const count = Math.ceil(w / 2.37);
    for (let i = 0; i < count; i++) p.box(((i + 0.5) * w) / count, h - 1.92, 0.5, 0.44, 0.87, 0.93, 0xb9a990);
  }
  const small = w < 6,
    n = Math.max(1, Math.round(w / 9.44));
  const bay = faces(f, 308) && w > 8 && w < 11;
  if (bay || small) p.box(w / 2, 15.43, 0.21, w, 0.42, 0.69, porcelain);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    const width = bay ? 6.71 : small ? Math.min(2.74, w - 1.11) : Math.min(w / n - 1.53, 3.61);
    if (!f.front && w > 6.42) sash(f, p, x, 1.23, width * 0.87, 2.04, 2, 1, porcelain, 4, 0.65);
    for (let j = 0; j < 2; j++) {
      if (!j && f.front) continue;
      const y = 5.75 + j * 11.72;
      if (y + 7.15 > h - 0.91) continue;
      p.box(x, y - 0.39, 0.23, width + 0.71, 7.97, 0.41, porcelain);
      sash(f, p, x, y, width, 7.18, bay || f.front ? 2 : 1, 2, porcelain, 0, 0.54);
      if (f.fine) p.box(x, y - 0.41, 0.58, width + 0.91, 0.34, 1.21, porcelain);
    }
  }
  if (!f.front) return true;
  const x = w / 2;
  // Tall dark pair below the shallow arch. Fanlights cut into the
  // timber head with a light cornice over both returns.
  p.box(x, 3.65, 0.23, 8.44, 10.26, 0.55, 0x493a2e);
  for (const d of [-1, 1]) {
    p.box(x + d * 4.52, 3.87, 0.64, 0.98, 10.94, 1.41, porcelain);
    p.box(x + d * 4.52, 3.87, 0.85, 1.16, 1.33, 1.77, 0xb2a18b);
    sash(f, p, x + d * 1.56, 6.39, 2.72, 5.18, 1, 1, bronze, 3, 0.67);
    p.box(x + d * 0.48, 7.11, 0.86, 0.19, 0.62, 0.21, 0xaa8a59);
  }
  const rim = [];
  for (let i = 0; i <= 16; i++)
    rim.push([x + 3.61 * Math.cos((i * Math.PI) / 16), 12.06 + 2.48 * Math.sin((i * Math.PI) / 16)]);
  p.form(rim, 0.86, 0x342c24);
  rim.forEach(([a, b], i) => {
    if (!i) return;
    const [u, v] = rim[i - 1];
    p.box(
      (a + u) / 2,
      (b + v) / 2 - 0.26,
      0.93,
      Math.hypot(a - u, b - v) + 0.08,
      0.55,
      0.84,
      porcelain,
      Math.atan2(b - v, a - u),
    );
  });
  p.box(x, 15.22, 0.78, w + 0.61, 0.63, 1.78, porcelain);
  for (let i = 0; i < 7; i++)
    p.box(x, -0.26, 2.12 + i * 1.26, 9.25, 4.15 - i * 0.56, i ? 1.27 : 4.24, cement);
  for (const side of [-1, 1]) {
    const a = x + side * 4.21;
    for (let i = 1; i < 7; i++) {
      const y = 3.82 - i * 0.56,
        z = 2.12 + i * 1.26;
      p.column(a, y, z, 0.12, 2.84, iron);
      p.form(
        [
          [a, y + 3.25, z - 0.75],
          [a, y + 2.62, z + 0.65],
          [a, y + 2.45, z + 0.65],
          [a, y + 3.08, z - 0.75],
        ],
        0,
        iron,
        "side",
      );
    }
    p.box(a, 6.73, 1.61, 0.18, 0.17, 3.63, iron);
  }
  p.apron?.([
    [1.77, 9.31],
    [10.28, 9.31],
    [10.28, 13.78],
    [1.77, 13.78],
  ]);
  // The scanned roof starts at 30 feet and slopes back to z -3.7.
  // Keep two dormers over the bow centers clear of the survey returns.
  for (const a of [-7.51, 19.58]) {
    p.box(a, 30.13, -2.31, 6.67, 7.18, 4.51, 0xada293);
    p.box(a, 30.17, 0.18, 6.9, 6.87, 0.38, porcelain);
    p.box(a, 30.58, 0.43, 5.81, 5.81, 0.22, 0x3e4547);
    p.box(a, 30.51, 0.61, 0.27, 5.93, 0.27, porcelain);
    p.box(a, 33.46, 0.62, 5.97, 0.19, 0.18, porcelain);
    p.box(a, 37.1, -1.76, 7.92, 0.62, 5.55, porcelain);
  }
  return true;
}

function morse(f, p) {
  const { w, h, base } = f;
  if (w < 4.12) return true;
  const sage = 0x526a69,
    salmon = 0xc89e89;
  p.box(w / 2, h - 0.61, 0.64, w + 0.61, 0.66, 1.44, porcelain);
  if (base > 0) {
    if (w >= 25) sash(f, p, w / 2, 2.46, w - 3.66, 4.32, Math.round(w / 5), 1, sage, 5);
    return true;
  }
  if (f.front) {
    portal(f, p, 10.2, 14.63, 10.41, sage);
    p.box(w / 2, 10.46, 6.92, w + 1.02, 0.88, 14.2, 0xf1e9db);
    p.box(w / 2, 11.26, 7.07, w + 1.12, 0.16, 14.29, sage);
    p.sign(w / 2, 10.55, 14.13, 9.43, 0.74, "MORSE SCHOOL", null, iron);
    for (const x of [1.52, w - 1.25]) p.column(x, 0.11, 11.31, 0.52, 10.4, sage);
    p.apron?.([
      [0.14, 0.08],
      [w, 0.08],
      [w, 11.36],
      [0.14, 11.36],
    ]);
    p.apron?.([
      [3.38, 11.36],
      [w - 4.16, 11.36],
      [w - 4.16, 34.04],
      [3.38, 34.04],
    ]);
    return true;
  }
  if (faces(f, 130) && w > 54 && h < 10) {
    p.box(w / 2, h - 0.68, 2.33, w, 0.7, 4.8, porcelain);
  }
  if (h > 17 && w > 20) {
    if (w > 65) {
      for (const side of [1, w - 12.23]) sash(f, p, side + 5.46, 7.92, 10.37, 7.98, 3, 2, sage, 1);
    }
    return true;
  }
  const n = Math.max(1, Math.round(w / 21)),
    step = w / n;
  for (let i = 0; i < n; i++) {
    if (w < 12 || (i === 0 && w > 90 && !faces(f, 39))) continue;
    const x = (i + 0.5) * step;
    const width = step - 3.12,
      y = h < 11 ? 2.24 : 3.16,
      top = h - 1.22;
    const height = top - y - 1.79;
    p.box(x, y - 0.22, 0.19, width, top - y + 0.31, 0.36, sage);
    sash(f, p, x, y, width - 0.61, height, 3, 2, sage, 1, 0.47);
    p.box(x, top - 1.58, 0.39, width - 0.47, 1.27, 0.12, (i + 1) % 3 ? salmon : 0x97aab2);
    if (near(f)) {
      for (let j = 1; j <= 2; j++)
        p.box(x + (j / 3 - 0.5) * width, y - 0.18, 0.54, 0.22, top - y + 0.29, 0.24, sage);
      p.box(x, y - 0.39, 0.49, width + 0.64, 0.4, 0.93, porcelain);
    }
  }
  return true;
}

function magazine(f, p) {
  const { w, h } = f,
    a = w / 2;
  const door = f.front || (faces(f, 255, 1.5) && w > 13) || (faces(f, 346, 1.5) && w > 15);
  const red = 0x904035;
  p.box(a, -0.5, 0.19, w, 5.82, 0.47, 0x855440);
  p.box(a, 5.27, 0.33, w, 0.31, 0.77, gray);
  p.box(a, h - 1.01, 0.16, w + 0.32, 0.74, 0.57, red);
  p.box(a, h - 0.39, 0.31, w + 0.42, 0.36, 0.72, 0x753229);
  p.box(a, h - 5.52, 0.16, w, 0.26, 0.52, 0xb2a18d);
  if (w < 4.1) return true;
  const n = Math.max(1, Math.round(w / 14.86)),
    step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    const large = step > 9.2 && i % 3 !== 1;
    const width = large ? Math.min(step - 3.37, 8.76) : Math.min(step - 1.4, 3.24);
    if (door) {
      p.box(x, 0.28, 0.36, 4.47, 12.38, 0.76, 0x77543a);
      sash(f, p, x, 3.21, 3.48, 6.17, 2, 2, porcelain, 3, 0.82);
      p.box(x, 10.15, 0.64, 6.7, 0.7, 1.51, porcelain);
      p.box(x, 0.04, 0.89, 5.88, 0.45, 1.86, cement);
    } else if (step > 6) sash(f, p, x, 1.45, 3.2, 2.91, 2, 2, porcelain, 0, 0.47);
    for (let j = 0; j < 3; j++) {
      if (!j && door) continue;
      const y = 7.43 + j * 10.91;
      sash(f, p, x, y, width, 6.1, large ? 3 : 1, 2, porcelain, 0, 0.24);
      if (f.fine) {
        p.box(x, y - 0.27, 0.3, width + 0.71, 0.27, 0.72, porcelain);
        p.box(x, y + 6.21, 0.23, width + 0.67, 0.43, 0.54, porcelain);
      }
    }
  }
  if (w > 10.7 && w < 17) {
    p.form(
      [
        [a - 3.6, h - 1],
        [a, h + 1.21],
        [a + 3.6, h - 1],
      ],
      0.51,
      red,
    );
    p.form(
      [
        [a - 2.9, h - 1.37],
        [a, h + 0.41],
        [a + 2.9, h - 1.37],
      ],
      0.54,
      0xddd4c7,
    );
    p.box(a, h + 0.77, 0.28, 0.51, 0.74, 0.46, red);
  }
  return true;
}

export function onGranite(f, p) {
  switch (f.row) {
    case 3496:
      return ww15(f, p);
    case 3555:
      return mansard(f, p);
    case 3565:
      return morse(f, p);
    case 3702:
      return magazine(f, p);
  }
}
