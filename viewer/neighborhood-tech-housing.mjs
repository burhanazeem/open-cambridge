// Four-storey courts and the tall and low wings along Erie Street.
import { faces, near, sash, portal, iron, cement } from "./neighborhood-tech-detail.mjs";
const ash = 0xcfcfc6,
  gold = 0xb1a079,
  stone = 0xc0b09a,
  clay = 0x85493e,
  white = 0xe0d9c6;
export const housing = {
  3951: {
    id: "710-9",
    name: "Lyndon B. Johnson Apartments",
    kind: "metal",
    tone: 0xbcbdb6,
    floors: 12,
    use: "residential",
    bearing: 38.87,
    frontWidth: 88,
    upper: true,
    inset: 18,
    section: true,
    roof: 0x777977,
    blank: true,
  },
  4011: {
    id: "700-35",
    name: "151–163 Erie",
    kind: "wood",
    tone: 0x929c91,
    floors: 2,
    use: "residential",
    bearing: 218.6,
    frontWidth: 38.4,
    roof: 0x6a6057,
    blank: true,
  },
  4236: {
    id: "682-27",
    name: "Woodrow Wilson Court 5–8",
    kind: "brick",
    tone: 0x935144,
    floors: 4,
    use: "residential",
    bearing: 38.6,
    frontWidth: 111.4,
    roof: 0x695957,
    blank: true,
  },
  4197: {
    id: "682-28",
    name: "Woodrow Wilson Court 9",
    kind: "brick",
    tone: 0x874939,
    floors: 4,
    use: "residential",
    bearing: 38.8,
    frontWidth: 36.8,
    roof: 0x695957,
    blank: true,
  },
  4254: {
    id: "682-23",
    name: "Woodrow Wilson Court 1–4",
    kind: "brick",
    tone: 0x905244,
    floors: 4,
    use: "residential",
    bearing: 218.8,
    frontWidth: 85.9,
    roof: 0x695957,
    blank: true,
  },
};

function balcony(f, p, x, y, pitch, rise, flip) {
  const width = pitch * 0.414;
  const left = x + (width - pitch) * 0.5 * flip;
  const glazing = pitch - width - 0.44;
  p.box(left, y, 0.09, width, rise - 0.69, 0.23, 0x443e37);
  p.glass(left, y + 0.24, 0.208, width - 0.72, rise - 1.32, 4);
  sash(f, p, x + (flip * width) / 2, y + 0.24, glazing, rise - 1.31, 3, 1, gold, 1, 0.28);
  if (!near(f)) return;
  p.box(left, y - 0.32, 0.56, width + 0.32, 0.49, 1.25, ash);
  p.box(left, y + 0.14, 0.81, width - 0.31, 2.59, 0.14, 0x635f58);
  p.box(left, y + 2.68, 0.89, width, 0.19, 0.19, 0xc6b895);
  p.box(left + (width * flip) / 2, y, 0.49, 0.28, rise - 0.43, 1.11, iron);
  if (f.fine)
    for (let i = -1; i <= 1; i++)
      p.box(left + i * (width / 2 - 0.17), y + 0.21, 0.96, 0.09, 2.61, 0.106, 0xd2c4a3);
}

function lbj(f, p) {
  const { w, h, base } = f;
  p.box(w / 2, h - 0.47, 0.16, w, 0.48, 0.54, ash);
  if (h < 15 || w < 10.23 || base > 100) return true;
  const high = h > 100 || base > 40,
    count = high ? 12 : 5;
  const start = high ? 0.95 : 0.44;
  const span = high ? 8.76 : 9.36;
  const block = high && w > 20 && w < 29 && (faces(f, 129) || faces(f, 309)) && w > 22.91;
  const panel = high && w < 20;
  // Corners are nearly blank in two directions. A charcoal ribbed insert
  // wraps the outer face to the edge of the long horizontal runs.
  if (panel || block) {
    const extended = base !== 0;
    p.box(w / 2, extended ? 0.46 : 4.14, 0.21, w - 2.07, h - (extended ? 0.89 : 4.91), 0.54, 0x68655c);
    if (near(f))
      for (let x = 1.44; x < w - 1.2; x += f.fine ? 0.357 : 0.721)
        p.box(x, extended ? 0.46 : 4.14, 0.58, 0.134, h - (extended ? 0.89 : 4.91), 0.23, 0x938d7f);
    return true;
  }
  const n = Math.max(1, Math.round((w - 1.31) / 21.62));
  const pitch = (w - 1.31) / n;
  for (let j = 0; j < count; j++) {
    const y = start + span * j - base;
    if (y < 0 || y + span > h + 0.1) continue;
    p.box(w / 2, y + span - 1.07, 0.17, w, 1.05, 0.46, ash);
    for (let i = 0; i < n; i++) {
      const x = 0.655 + (i + 0.5) * pitch;
      if (f.front && !j && i === 0) {
        portal(f, p, 14.69, 11.8, 9.12, iron, "150", 0.81);
        sash(f, p, 4.46, 1.21, 6.58, 6.18, 2, 1, iron, 5);
        p.box(14.69, 9.31, 4.74, 15.59, 0.57, 9.89, ash);
        p.box(14.69, 9.18, 4.74, 15.03, 0.13, 9.73, iron);
        for (const s of [-1, 1]) p.column(14.69 + s * 6.41, -0.47, 8.48, 0.46, 9.73, iron);
        p.apron([
          [7.32, 0.11],
          [21.83, 0.11],
          [21.83, 20.95],
          [7.32, 20.95],
        ]);
      } else if (pitch > 13 && j > 0 && (i % 3 !== 1 || n === 1)) {
        balcony(f, p, x, y, pitch, span, i % 2 === 0 ? 1 : -1);
      } else {
        sash(f, p, x, y + 0.24, pitch - 0.51, span - 1.34, 4, 1, gold, 1, 0.32);
      }
      if (!i) continue;
      if (near(f)) p.box(x - pitch / 2, y - 0.16, 0.33, 0.28, span, 0.58, ash);
    }
  }
  for (const s of [-1, 1]) p.box(w / 2 + s * (w / 2 - 0.48), 0, 0.18, 0.79, h - 0.24, 0.62, ash);
  return true;
}

function erie(f, p) {
  const { w, h } = f;
  const short = h < 22;
  const south = faces(f, 219);
  f.tone = short ? 0xa1aa8e : (f.X - 1395) % 29 > 14 ? 0x7d8978 : 0x7e8c98;
  p.box(w / 2, h - 0.6, 0.63, w + 0.48, 0.64, 1.65, white);
  p.box(w / 2, -0.89, 0.28, w, 1.67, 0.63, cement);
  for (const s of [-1, 1]) p.box(w / 2 + s * (w / 2 - 0.15), 0, 0.21, 0.35, h - 0.55, 0.44, white);
  const n = Math.max(1, Math.round(w / 9.43));
  const pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = pitch * (i + 0.5);
    const entry = south && w >= 9.3 && (i === 0 || (w > 35 && i === 2));
    if (entry) {
      p.box(x, -0.42, 0.17, 4.18, 8.42, 0.46, 0x766144);
      p.box(x, 0.41, 0.46, 3.22, 7.12, 0.14, 0x48392b);
      p.glass(x, 3.77, 0.56, 2.27, 3.23, 3, 0.87);
      p.box(x, 8.17, 1.42, 5.42, 0.32, 3.21, white);
      p.box(x + 1.38, 3.31, 0.72, 0.14, 0.93, 0.21, gold);
    }
    for (let j = entry ? 1 : 0; j < (short ? 2 : 3); j++) {
      const y = 2.28 + j * 9.18;
      if (y + 5.31 > h - 0.43) continue;
      const paired = (!short && w >= 14 && j === 2) || pitch >= 10.8;
      const width = Math.min(pitch - 1.11, paired ? 6.7 : 3.44);
      if (width <= 0.37) continue;
      sash(f, p, x, y, width, 5.24, paired ? 2 : 1, 2, white, 0);
      if (f.fine) p.box(x, y - 0.25, 0.26, width + 0.51, 0.19, 0.57, white);
    }
  }
  return true;
}

function door(f, p, x, n) {
  const { h } = f;
  // Short landings only. At 4 the first fence turns across the
  // courtyard 4.8 feet out from the wall. Keep the fence intact.
  const d = n === 4 ? 4.28 : n === 3 ? 7.11 : 8.63;
  p.apron(
    [
      [x - 4.29, 0.13],
      [x + 4.29, 0.13],
      [x + 4.29, d],
      [x - 4.29, d],
    ],
    0xe8b6a4,
  );
  p.box(x, 0.08, 0.19, 9.27, h - 2.36, 0.54, clay);
  for (const s of [-1, 1]) p.box(x + s * 4.31, 0, 0.45, 0.87, h - 1.94, 0.63, stone);
  p.box(x, h - 2.91, 0.36, 9.22, 0.77, 0.72, stone);
  p.box(x, -0.34, 0.58, 7.64, 9.93, 0.52, white);
  p.box(x, 0.1, 0.93, 4.78, 8.76, 0.32, 0x252c28);
  p.glass(x, 2.28, 1.14, 3.02, 5.31, 3, 0.83);
  for (const s of [-1, 1]) {
    p.box(x + s * 3.11, -0.39, 0.97, 0.68, 9.35, 0.67, white);
    p.box(x + s * 3.09, 8.76, 1.19, 1.11, 0.56, 0.95, stone);
  }
  p.box(x, 9.5, 1.39, 9.16, 0.49, 3.03, 0x514738);
  p.sign(x, 8.04, 1.18, 1.27, 0.62, String(n), null, white);
  for (let i = 0; i < 3; i++) {
    const y = 12.06 + i * 9.71;
    sash(f, p, x, y, 3.47, 4.99, 1, 2, white, 0, 0.51);
    if (i === 0 && near(f)) {
      for (let j = 0; j <= 10; j++) {
        const a = (j * Math.PI) / 10;
        p.box(x + 2.09 * Math.cos(a), 16.93 + 2.02 * Math.sin(a), 0.49, 0.58, 0.43, 0.52, stone, a);
      }
    }
  }
}

function wilson(f, p) {
  const { w, h, row } = f;
  if (h < 13) {
    p.box(w * 0.5, h - 0.52, 0.53, w + 0.37, 0.53, 1.34, stone);
    if (w > 14) {
      const n = Math.ceil(w / 13);
      for (let i = 0; i < n; i++) sash(f, p, (w / n) * (i + 0.5), 5.65, w / n - 1.47, 2.81, 3, 1, white, 4);
    }
    return true;
  }
  if (h < 38 || w < 11) return true;
  let doors = [];
  if (row === 4236) {
    if (f.front)
      doors = [
        [11.94, 8],
        [70.55, 7],
      ];
    else if (faces(f, 129) && w > 46)
      doors = [
        [10.11, 6],
        [42.21, 5],
      ];
  } else if (row === 4254) {
    if (f.front)
      doors = [
        [55.65, 2],
        [80.03, 1],
      ];
    else if (faces(f, 129) && w > 50)
      doors = [
        [19.38, 4],
        [46.11, 3],
      ];
  } else if (f.front) doors = [[6.44, 9]];
  p.box(w / 2, -0.83, 0.13, w, 3.71, 0.46, stone);
  p.box(w * 0.5, h - 0.32, 0.23, w, 0.42, 0.81, 0x674838);
  p.box(w * 0.5, 32.05, 0.09, w, 0.23, 0.37, white);
  for (const [x, label] of doors) door(f, p, x, label);
  let i = 0,
    from = 0.62;
  for (const [next] of [...doors, [w + 4.83]]) {
    const stop = next - 5.44,
      len = stop - from;
    if (len > 3.74) {
      const n = Math.max(1, Math.round(len / (doors.length ? 12.07 : 8.96)));
      const pitch = len / n;
      for (let j = 0; j < n; j++) {
        const x = from + pitch * (j + 0.5);
        const count = pitch > 10 && doors.length ? 3 : pitch > 8.51 && i % 3 ? 2 : 1;
        const width = Math.min(pitch - 0.83, 3.15 * count);
        for (let k = 0; k < 4; k++) {
          const y = 4.36 + 9.67 * k;
          sash(f, p, x, y, width, 5.83, count, 2, white, 0, 0.18);
          if (near(f)) p.box(x, y - 0.27, 0.19, width + 0.41, 0.26, 0.56, stone);
        }
        if (f.fine && count > 1) p.box(x, 0.65, 0.45, 2.08, 1.26, 0.47, iron);
        i++;
      }
    }
    from = next + 5.47;
  }
  return true;
}

export function onHousing(f, p) {
  if (f.row === 3951) return lbj(f, p);
  if (f.row === 4011) return erie(f, p);
  return wilson(f, p);
}
