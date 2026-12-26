// The long CambridgeSide footprint has three roofs. The archive describes
// its height with a common parcel value. Position the two skylight peaks
// and the raised parking deck locally in the frame facing First Street.
import { decks } from "./district-first.mjs";
import { shopRow } from "./district-shop.mjs";

const white = 0xe3dfcf,
  lead = 0x40505a,
  bay = 0x2a393e,
  zinc = 0x7e918c,
  glass = 0x587589,
  red = 0x984c37,
  slate = 0x355065,
  navy = 0x293d51;

function skylight(p) {
  const center = -327.6;
  p.box(-39.35, 57.37, -86.2, 254.95, 12.64, 169.7, red);
  p.box(-39.35, 69.75, -86.2, 255.75, 0.46, 170.52, 0x8b837a);
  // Perimeter coping and open roof deck.
  for (const z of [-1.34, -171]) p.box(-39.35, 70.09, z, 255.4, 1.02, 0.96, white);
  for (const x of [-166.4, 87.73]) p.box(x, 70.09, -86.2, 0.87, 1.02, 170.86, white);
  p.box(2, 56.9, center, 372, 9.2, 61.2, lead);
  for (const d of [-1, 1]) {
    const Z = center + 30 * d;
    p.form(
      [
        [-179, 65.8, Z],
        [184, 65.8, Z],
        [184, 82.7, center],
        [-179, 82.7, center],
      ],
      0,
      glass,
      "plan",
    );
    for (let i = 0; i <= 45; i++) {
      const x = -179 + (363 * i) / 45;
      p.form(
        [
          [x - 0.19, 66, Z],
          [x + 0.19, 66, Z],
          [x + 0.19, 82.9, center],
          [x - 0.19, 82.9, center],
        ],
        0,
        zinc,
        "plan",
      );
    }
  }
  p.box(2, 82.71, center, 364, 0.56, 0.86, white);
  for (const x of [-179, 184]) {
    const radius = 44.8;
    for (let i = 0; i < 4; i++) {
      const corner = (j, r, y) => [
        x + r * (j % 4 < 2 ? 1 : -1),
        y,
        center + r * (j === 1 || j === 2 ? 1 : -1),
      ];
      p.form(
        [corner(i, radius, 57.51), corner((i + 1) % 4, radius, 57.51), [x, 107.49, center]],
        0,
        i % 2 ? glass : 0x73969f,
        "plan",
      );
      for (let j = 1; j <= 5; j++) {
        const h = 8.61 * j,
          r = radius * (1 - h / 50);
        p.form(
          [
            corner(i, r, 57.89 + h),
            corner((i + 1) % 4, r, 57.89 + h),
            corner((i + 1) % 4, r - 0.53, 58.49 + h),
            corner(i, r - 0.53, 58.49 + h),
          ],
          0,
          zinc,
          "plan",
        );
      }
    }
  }
}

function hall(f, p, label, alongCanal) {
  const { w, h, fine } = f;
  const width = Math.min(58.71, w * 0.94);
  const n = Math.max(1, Math.round(width / 5.65));
  const bottom = alongCanal ? 0.29 : 0.49;
  const step = width / n;
  p.box(w / 2, 0, 0.145, width, 33.2, 0.35, lead);
  for (let i = 0; i < n; i++) {
    const x = w / 2 + (i - (n - 1) / 2) * step;
    const doors = Math.abs(x - w / 2) < 7 && label;
    p.glass(x, bottom, 0.38, step - 0.31, 10.76, doors ? 7 : 6, alongCanal ? 0.866 : 0.381);
    for (let j = 0; j < 2; j++) p.glass(x, 11.6 + j * 10.59, 0.38, step - 0.29, 10.22, 5);
    p.box(x - step / 2, 0, 0.51, 0.21, 33.03, 0.47, zinc);
    if (fine && doors) for (const d of [-1, 1]) p.box(x + d * 0.27, 2.43, 0.72, 0.13, 3.36, 0.19, white);
  }
  for (const y of [11.26, 21.84, 32.55]) p.box(w / 2, y, 0.53, width, 0.43, 0.48, lead);
  for (const y of [34.16, h - 3.11, h - 0.8]) p.box(w / 2, y, 0.23, w + 0.04, 0.7, 0.78, white);
  if (label) {
    p.box(w / 2, 11.92, 3.95, width + 0.22, 0.36, 8, zinc);
    p.box(w / 2, 12.24, 7.86, width + 0.21, 0.61, 0.41, lead);
    p.box(w / 2, 14.1, 0.75, width - 1.92, 4.3, 0.67, bay);
    p.sign(w / 2, 14.32, 1.19, width - 2.84, 3.91, label, null, white);
    for (let i = -1; i <= 1; i++) p.box(w / 2 + i * width * 0.42, 12.47, 4.16, 0.19, 0.21, 8, white);
  }
}

function retailDeck(f, p) {
  const { w, fine } = f;
  if (w > 10) {
    const n = Math.max(1, Math.round(w / 31));
    shopRow(
      f,
      p,
      13.96,
      Array.from({ length: n }, () => [1, "", navy, slate]),
    );
    decks(f, p, 14.1, true);
    if (fine && w > 41) {
      p.box(w / 2, f.h - 2.13, 0.43, w, 1.39, 0.73, zinc);
      for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, f.h - 2.14, 0.62, 0.31, 1.39, 0.57, white);
    }
  }
}

export function cambridgeSide(f, p) {
  const { w, h, bearing, X, Y, front } = f;
  if (front && f.row === 15187) skylight(p);
  if (f.row === 16921 || (bearing > 260 && bearing < 300 && X < 9400)) {
    if (f.row === 15187) {
      // The small glazed entry is at the north end of the deck, just
      // past 60 First. Reserve the rest for retail below open parking.
      const high = { ...f, h: 69.99 };
      if (w > 50 && Y > -3480) {
        hall(high, p, "CAMBRIDGESIDE", false);
        for (let k = 0; k < 3; k++) {
          p.box(w / 2, 37.16 + 10.2 * k, 0.19, w - 3.8, 5.96, 0.43, bay);
          for (let j = 1; j < 6; j++) p.box((w * j) / 6, 36.93 + 10.2 * k, 0.52, 0.79, 6.41, 0.65, red);
        }
      } else retailDeck(high, p);
    } else retailDeck(f, p);
    return true;
  }
  if (X > 9598 && X < 9765 && Y > -3369 && bearing < 71) {
    hall(f, p, w > 30 ? "CANALSIDE" : null, true);
    return true;
  }
  // Public and service edges have different rhythms. Skip walls abutting
  // the adjoining solids at either end of the garage.
  if (w < 9 || (X < 9570 && Y > -3830)) return true;
  const n = Math.max(1, Math.round(w / 22)),
    pitch = w / n;
  const hotel = X > 9850;
  for (const y of [0.43, 16.69, 35.96, h - 3.53, h - 0.87]) p.box(w / 2, y, 0.19, w, 0.66, 0.79, white);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    p.box(x - pitch / 2, 0.61, 0.36, 1.52, h - 1, 0.87, red);
    if (!hotel && bearing > 170 && bearing < 205) continue;
    for (let k = 0; k < 3; k++)
      for (let j = -1; j <= 1; j++)
        p.glass(
          x + (j * (pitch - 3.3)) / 3,
          1.74 + 17.33 * k,
          0.13,
          (pitch - 3.3) / 3 - 0.23,
          12.66,
          k ? 5 : 4,
        );
  }
  return true;
}

export function canal(f, p, study) {
  const { w, h, front, fine, base } = f;
  const tall = f.row === 16920;
  if (base) {
    if (w > 8 && h > 8) {
      p.box(w / 2, 0.15, 0.1, w, h - 0.17, 0.26, 0x787e81);
      const n = Math.round(h / 1.65);
      for (let j = 1; j < n; j++) p.box(w / 2, (j * h) / n, 0.27, w, 0.37, 0.21, lead);
    }
    return true;
  }
  if (w < 5.7) return true;
  const height = tall ? 18.25 : 14.23;
  const stories = tall ? 5 : 3;
  const pitch = (h - height - 0.71) / stories;
  if (front) {
    const shops = tall
      ? [
          [58, "", slate],
          [25, "", slate],
          [46, "POKEWORKS", slate],
          [57, "", slate],
          [60, "", slate],
        ]
      : [
          [45, "", bay],
          [39, "BOM DOUGH", bay],
          [34, "LOVE ART SUSHI", lead],
          [38, "BLAZE PIZZA", bay],
        ];
    shopRow(f, p, height - 0.46, shops);
    p.apron([
      [0, 0],
      [w, 0],
      [w, 7],
      [0, 7],
    ]);
  } else {
    const n = Math.max(1, Math.round(w / 6.79)),
      span = w / n;
    for (let i = 0; i < n; i++) p.glass((i + 0.5) * span, 1.34, 0.17, span - 0.51, height - 3.14, 4);
    p.box(w / 2, 0.16, 0.14, w, 1, 0.59, lead);
  }
  const n = Math.max(1, Math.round(w / (tall ? 11 : 14.31))),
    step = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step;
    const trim = tall && i % 3 ? 0xa75d46 : study.tone;
    for (let j = 0; j < stories; j++) {
      const span = (step - (tall ? 1.31 : 2.71)) / 2,
        y = height + j * pitch;
      for (const side of [-1, 1])
        p.glass(
          x + (side * span) / 2,
          y + (tall ? 2.12 : 2.81),
          0.125,
          span - 0.15,
          pitch - (tall ? 2.86 : 4.03),
          5,
        );
      if (fine) p.box(x, y + 2, 0.28, 0.17, pitch - 2.67, 0.27, bay);
      if (tall) p.box(x, y + 0.31, 0.2, step - 0.51, 1.61, 0.46, lead);
    }
    p.box(i * step + 0.31, height, 0.52, tall ? 1.03 : 1.86, h - height - 0.03, tall ? 1.42 : 0.81, trim);
    if (tall) p.box(i * step + 0.33, height, 1.26, 0.57, h - height - 0.06, 0.13, 0xb86a50);
    if (front && i % 3 === 0) p.box(i * step, 0, 0.71, 1.16, height, 1.5, study.tone);
  }
  p.box(w / 2, height - 0.29, 0.23, w, 0.54, 1.1, tall ? bay : white);
  p.box(w / 2, h - 0.64, 0.35, w, 0.74, 1.03, lead);
  return true;
}

export function pharmacy(f, p) {
  if (!f.front) {
    // Stockroom walls are predominantly brick.
    p.box(f.w / 2, 0.17, 0.23, f.w, 1.67, 0.64, 0x998777);
    p.box(f.w / 2, f.h - 0.73, 0.26, f.w, 0.73, 0.88, bay);
    return true;
  }
  const { w } = f;
  const n = 7,
    step = (w - 7) / n;
  for (let i = 0; i < n; i++) {
    const x = 3.5 + (i + 0.5) * step;
    const doors = i === 5;
    p.box(x, 0.2, 0.19, step - 1.78, 14.18, 0.42, bay);
    for (let j = -1; j <= 1; j++) {
      p.glass(
        x + (j * (step - 2.3)) / 3,
        doors ? 0.54 : 1.68,
        0.43,
        (step - 2.3) / 3 - 0.22,
        doors ? 9.34 : 8.2,
        doors ? 3 : 2,
        0.064,
      );
      p.glass(x + (j * (step - 2.3)) / 3, 10.21, 0.43, (step - 2.3) / 3 - 0.22, 3.67, 4);
    }
    if (doors) {
      p.box(x, 10.84, 2.27, step, 1, 4.79, bay);
      p.sign(x, 16.41, 0.46, 31, 3.79, "CVS pharmacy", null, white);
    }
  }
  for (const y of [14.56, 22.77, 26.17]) p.box(w / 2, y, 0.31, w, 0.57, 1.03, white);
  return true;
}
