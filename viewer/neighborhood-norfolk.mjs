// Three different four-storey frames on Norfolk and two low neighbors.
// The projecting bays and turret caps are already part of the source.
import { cornice } from "./district-frontage.mjs";
import { arched, archTrim, rail } from "./district-stonework.mjs";
import { brackets } from "./neighborhood-bays.mjs";
import { doubleHung, panelDoor, portico, watertable, chalk, bone, iron } from "./neighborhood-porch.mjs";

const walnut = 0x48362f,
  gray = 0x635651,
  cream = 0xe9dfcc;

function walkup(f, p) {
  const { w, h, row, front } = f,
    x = w * 0.5;
  const canopy = row === 14338,
    turret = row === 14356;
  const trim = canopy ? chalk : turret ? gray : cream;
  const frame = canopy ? 0x272627 : turret ? walnut : 0xd2ccb8;
  const step = (h - 3.31) / 4;
  const n = front && canopy ? 7 : Math.max(1, Math.round(w / 8.85));
  const span = w / n;
  watertable(f, p, canopy ? 1.55 : 2.37, trim);
  if (canopy && w < 9.5) {
    f.tone = 0xece2cf;
    for (const t of [0, w]) p.box(t, 1.67, 0.172, 0.36, h - 3.19, 0.451, cream);
  }
  cornice(f, p, trim, canopy ? 1.79 : 1.13);
  if (canopy) brackets(f, p, x, h - 1.19, w - 0.46, Math.ceil(w / 1.78), bone);
  for (let k = 0; k < 4; k++) {
    const y = 3.88 + k * step;
    if (k > 0 && (canopy || (k === 2 && turret))) {
      p.box(x, y - 2.04, 0.178, w, 0.56, 0.49, trim);
      p.box(x, y - 1.56, 0.206, w, 0.21, 0.699, trim);
    }
    for (let j = 0; j < n; j++) {
      if (!k && front && (canopy ? j === 3 : turret || j === 0)) continue;
      const a = (j + 0.5) * span;
      if (turret && w >= 8 && w < 9 && Math.abs(f.bearing - 297) < 1) {
        if (!k) continue;
        for (const s of [-1, 1]) doubleHung(f, p, a + s * 1.72, y, 2.53, 6.73, gray, chalk);
      } else doubleHung(f, p, a, y, Math.min(span - 1.01, 3.14), 6.58, trim, frame);
    }
  }
  if (!front) return;
  if (canopy) {
    panelDoor(f, p, x, 0.53, 4.14, 8.33, walnut, chalk);
    for (const s of [-1, 1]) {
      rail(p, x, 12.54, x + s * 4.09, 9.67, 0.49, 0.44, 1.33, trim);
      p.box(x + s * 3.14, 0.19, 0.442, 1.08, 9.19, 0.934, trim);
      p.box(x + s * 3.14, 9.02, 0.63, 1.34, 0.54, 1.16, bone);
    }
    p.form(
      [
        [x - 4.12, 9.53],
        [x, 12.54],
        [x + 4.12, 9.53],
      ],
      0.59,
      bone,
    );
    p.box(x, 9.29, 0.439, 8.11, 0.389, 1.28, chalk);
    p.apron(
      [
        [x - 3.8, 0],
        [x + 3.8, 0],
        [x + 3.8, 3.34],
        [x - 3.8, 3.34],
      ],
      0xa5a19c,
    );
  } else if (turret) {
    portico(f, p, x, {
      height: 2.02,
      width: 8.82,
      depth: 1.19,
      run: 1.82,
      top: 9.91,
      round: true,
      trim: walnut,
      door: 0x4f3829,
      stairs: gray,
    });
    brackets(f, p, x, 11.27, w, 4, walnut, 1.41);
  } else {
    panelDoor(f, p, w * 0.245, 0.59, 3.66, 7.95, walnut, cream);
    p.box(w * 0.245, 8.89, 0.324, 5.84, 0.51, 1.01, bone);
    p.box(w * 0.245, 0.086, 0.611, 4.54, 0.47, 1.23, gray);
  }
}

function peaked(f, p) {
  if (!f.front) return false;
  const x = f.w / 2,
    pink = 0xa96c5c;
  watertable(f, p, 1.92, cream);
  for (const s of [-1, 1]) {
    rail(p, x, 29.89, x + s * 12.61, 18.08, 0.17, 0.742, 1.178, walnut);
    rail(p, x, 29.16, x + s * 12.41, 17.48, 0.21, 0.318, 0.921, chalk);
    doubleHung(f, p, x + s * 3.48, 17.84, 2.83, 4.96, cream, gray);
    const a = x + s * 8.6;
    arched(p, a, 9.11, 0.138, 1.69, 1.91, 3.46, iron);
    archTrim(p, a, 9.13, 0.207, 1.69, 1.87, 0.34, pink);
    p.glass(a, 3.61, 0.186, 3.15, 5.34, 0);
    for (const t of [-1, 1]) {
      p.box(a + t * 1.82, 3.32, 0.141, 0.34, 5.86, 0.421, cream);
      if (f.fine) p.box(a + t * 0.58, 3.57, 0.206, 0.113, 7.1, 0.128, cream);
    }
    p.box(a, 6.49, 0.253, 3.54, 0.134, 0.24, cream);
    p.box(a, 3.27, 0.218, 4.34, 0.35, 0.742, pink);
    p.box(x + s * 4.64, 0.09, 2.271, 0.422, 11.87, 4.73, cream);
  }
  portico(f, p, x, {
    height: 1.68,
    width: 9.34,
    depth: 4.54,
    run: 2.98,
    top: 9.01,
    trim: 0xe3d8cb,
    peak: 5.68,
    cap: 0x80504b,
    door: pink,
    walk: 9.94,
  });
  return true;
}

function office(f, p) {
  const { h, w, base } = f,
    x = w / 2,
    trim = 0xf0e9d8,
    green = 0x344c44;
  if (f.front) {
    portico(f, p, x, {
      height: 5.54,
      depth: 1.64,
      width: 8.15,
      run: 4.98,
      top: 8.47,
      trim,
      door: green,
      peak: 2.7,
      walk: 7.37,
    });
    return true;
  }
  if (base) {
    if (w > 6 && h > 7) {
      for (const s of [-1, 1]) doubleHung(f, p, x + s * 1.36, 1.13, 2.07, 5.32, trim, green);
    }
    return true;
  }
  if (h < 20) return false;
  watertable(f, p, 4.51, trim, 0x7f776c);
  const n = Math.max(1, Math.floor(w / 9.9));
  for (let j = 0; j < n; j++)
    for (const y of [7.07, 16.87]) {
      const a = (w * (j + 0.5)) / n;
      if (w > 13 && w < 16) {
        for (const s of [-1, 1]) doubleHung(f, p, a + s * 1.68, y, 2.76, 5.35, trim, green);
        for (const d of [-4.31, 4.31]) p.box(a + d, y - 0.03, 0.23, 1.81, 5.46, 0.36, green);
      } else doubleHung(f, p, a, y, Math.min(w - 1.36, 3.13), 5.29, trim, gray);
    }
  cornice(f, p, trim, 1.21);
  return true;
}

export function norfolk(f, p) {
  switch (f.row) {
    case 14338:
    case 14356:
    case 14448:
      walkup(f, p);
      return true;
    case 14392:
      return peaked(f, p);
    case 14623:
      return office(f, p);
    default:
      return false;
  }
}
