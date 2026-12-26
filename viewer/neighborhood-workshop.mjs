// Oversized industrial windows with separate glass at each major mullion.
// The lights at the top of each pane are smaller than the working sash.
import { cornice, sash } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

const iron = 0x33393b,
  coal = 0x282725,
  concrete = 0xb2ab9f,
  limestone = 0xd8ccb0;

export function millWindow(f, p, x, y, w, h, n, paint = iron, trim = concrete, room = 1) {
  if (w < 1.3 || h < 1.4) return;
  const major = Math.max(1, Math.min(Math.floor(w / 2.21), n)),
    dx = w / major;
  p.box(x, y - 0.074, 0.082, w + 0.34, h + 0.29, 0.221, coal);
  if (!f.fine) {
    p.glass(x, y, 0.239, w, h, room);
    if (f.dist < 310) {
      for (let j = 1; j < major; j++) p.box(x + (j - major / 2) * dx, y, 0.29, 0.167, h, 0.183, paint);
      p.box(x, y + h * 0.69, 0.29, w, 0.182, 0.226, paint);
    }
    return;
  }
  for (let k = 0; k < major; k++) {
    const a = x + (k + 0.5 - major * 0.5) * dx;
    p.glass(a, y, 0.246, dx - 0.134, h, room);
    if (dx > 3.07 && f.dist < 128) p.box(a, y, 0.312, 0.064, h, 0.107, paint);
  }
  for (let k = 0; k <= major; k++)
    p.box(x + (k - major * 0.5) * dx, y - 0.12, 0.328, 0.189, h + 0.23, 0.251, paint);
  p.box(x, y - 0.42, 0.27, w + 0.77, 0.43, 0.897, trim);
  p.box(x, y + h + 0.078, 0.25, w + 0.76, 0.37, 0.69, trim);
  p.box(x, y + h - 0.114, 0.315, w + 0.24, 0.21, 0.364, paint);
  p.box(x, y + h * 0.69, 0.345, w, 0.183, 0.242, paint);
  if (h > 6.25) p.box(x, y + 0.36 * h, 0.319, w, 0.073, 0.135, paint);
  if (h > 10.8 && f.dist < 127) {
    p.box(x, y + h * 0.847, 0.324, w, 0.073, 0.161, paint);
    p.box(x, y + h * 0.183, 0.324, w, 0.082, 0.163, paint);
  }
}

// The four full-height bays and lower, one-bay south annex are
// separate wall sections on the Inman elevation. See CDASH 27289.
function microfilm(f, p) {
  const { w, bearing: b, base, h } = f;
  const sand = 0xceb081,
    pale = 0xd5bf99,
    dark = 0x4f4031;
  if (f.front || (!base && Math.abs(b - 298) < 2 && w < 20)) {
    const n = f.front ? 4 : 1,
      pitch = w / n;
    f.tone = 0xd2b17d;
    p.box(w / 2, 0.1, 0.144, w, 2.19, 0.61, concrete);
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * pitch,
        span = pitch - 5.82;
      if (k === 0 && f.front) {
        p.box(x, 0.05, 0.31, span, 16.98, 0.68, coal);
        const port = pivot(p, x, 0.63, 0);
        doorway(f, port, 0, 6.17, 9.03, 0x363a35, limestone, 1);
        for (const side of [-1, 1]) {
          p.glass(x + side * 4.85, 0.96, 0.743, 2.67, 7.85, 1);
          p.box(x + side * 3.42, 0.24, 0.884, 0.251, 9.31, 0.41, iron);
        }
        for (let j = 0; j < 3; j++) p.glass(x + (j - 1) * 4.36, 9.66, 0.724, 4.15, 6.88, 1);
        p.box(x, 8.95, 1.36, span + 0.39, 0.88, 2.8, dark);
        p.sign(x, 9.01, 2.79, 3.18, 0.756, "100", null, limestone);
        p.box(x, 0, 0.591, span + 0.16, 0.25, 1.65, concrete);
      } else if (f.front) millWindow(f, p, x, 2.44, span, 14, 3, iron, pale);
      else {
        p.box(x, 0.106, 0.23, span, 15.66, 0.54, iron);
        for (let y = 1; y < 15; y++) p.box(x, y, 0.539, span - 0.37, 0.78, 0.201, 0x5a5c59);
        for (const s of [-1, 0, 1]) p.glass(x + 4.24 * s, 9.1, 0.711, 3.94, 1.49, 1);
      }
      millWindow(f, p, x, 21.11, span, 7.64, 3, iron, pale);
      if (f.front) millWindow(f, p, x, 33.89, span, 8.24, 3, iron, pale);
      p.box(x, 17.24, 0.244, span + 0.33, 2.98, 0.49, 0x967248);
      p.box(x, 17.58, 0.46, span - 0.55, 2.34, 0.34, 0xc5a671);
      if (f.fine)
        for (let j = 0; j < 4; j++) p.box(x + (j - 1.5) * 2.84, 17.81, 0.643, 2.49, 1.81, 0.089, 0xb99661);
    }
    for (let i = 0; i <= n; i++) {
      const side = i === 0 ? 1 : i === n ? -1 : 0,
        x = i * pitch + side * 1.11;
      p.box(x, 1.04, 0.509, side ? 1.92 : 3.33, h - 1.04, 1.29, sand);
      p.box(x, 0.14, 0.58, side ? 2.16 : 3.59, 1.81, 1.44, 0xaaa597);
      p.box(x, h - 0.47, 0.73, side ? 2.16 : 3.61, 0.47, 1.49, pale);
      if (f.fine) {
        p.box(x, 2.31, 1.16, side ? 1.46 : 2.69, h - 3.26, 0.092, 0xc5a773);
        for (let y = 4; y < h - 2; y += 1.84) p.box(x, y, 1.21, side ? 1.36 : 2.67, 0.048, 0.07, 0x9e7d58);
      }
    }
    p.box(w * 0.5, h - 0.61, 0.211, w, 0.42, 1.01, dark);
    p.box(w * 0.5, h - 0.22, 0.382, w, 0.24, 1.16, pale);
    return true;
  }
  if (base && h < 10) {
    f.kind = "metal";
    f.tone = 0x83756c;
    if (w > 12)
      for (let k = 0; k < 6; k++) p.box(w / 2, 1.95 + k * 0.55, 0.173, w - 0.88, 0.27, 0.442, 0x504f50);
    return true;
  }
  if (w > 7) {
    f.tone = 0x915846;
    const n = Math.max(1, Math.round(w / 16.23)),
      rows = h > 32 ? 3 : h > 20 ? 2 : 1;
    for (let a = 0; a < n; a++)
      for (let j = 0; j < rows; j++) {
        const pitch = h / rows;
        millWindow(f, p, (w * (a + 0.5)) / n, pitch * (j + 0.225), (w / n) * 0.71, pitch * 0.56, 3);
      }
    cornice(f, p, concrete, 0.8);
  }
  return true;
}

function designOffice(f, p) {
  const { w, h, base, bearing: b } = f;
  const pale = 0xe2dac6,
    hardware = 0x465052;
  if (base) return false;
  if (!f.front && b > 229) return false;
  const n = Math.max(1, Math.round(w / 17.76)),
    dx = w / n;
  p.box(w / 2, 0.21, 0.16, w, 1.47, 0.41, 0x857969);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * dx;
    if (i === 0 && f.front) {
      doorway(f, p, x, 7.17, 9.81, hardware, limestone, 1);
      p.box(x, 10.01, 1.27, dx - 0.95, 0.54, 3.09, hardware);
      p.sign(x, 10.71, 0.659, 6.17, 1.48, "1280", hardware, pale);
      p.apron([
        [x - 4.61, 0],
        [x + 4.61, 0],
        [x + 4.61, 4.57],
        [x - 4.61, 4.57],
      ]);
    } else if (w > 12) {
      millWindow(f, p, x, 1.82, dx - 1.82, Math.min(10.96, h - 3.53), 4, hardware, stoneTone);
    }
    if (h > 20) millWindow(f, p, x, 17.63, dx - 2.14, 8.69, 3, hardware, stoneTone);
    for (const s of [-1, 1]) {
      const a = x + s * (dx / 2 - 0.35);
      p.box(a, 1.17, 0.299, 0.666, h - 1.56, 0.799, pale);
    }
  }
  if (h > 19) {
    p.box(w / 2, 13.39, 0.34, w, 2.41, 0.8, 0xcbbfa9);
    p.box(w / 2, 15.73, 0.384, w, 0.22, 0.91, hardware);
  }
  cornice(f, p, pale, 0.93);
  return true;
}
const stoneTone = 0xc2b6a8;

// A low warehouse front with grouped doors rather than a multi-floor
// office grid. Only the first bank has the tall entrance returns.
function utility(f, p) {
  const { w, h, front } = f;
  const n = Math.max(1, Math.round(w / 19.66));
  p.box(w / 2, 0.04, 0.04, w, 1.42, 0.83, 0x827f79);
  for (let k = 0; k < n; k++) {
    const x = (w * (k + 0.5)) / n,
      dx = w / n;
    p.box(x, 1.31, 0.178, dx - 0.86, h - 2.77, 0.422, 0xb7a799);
    p.box(x, h - 11.21, 0.396, dx - 4.73, 7, 0.33, 0x686866);
    if (f.fine)
      for (let j = 0; j < 12; j++) p.box(x, h - 10.88 + 0.511 * j, 0.61, dx - 4.54, 0.28, 0.34, 0x777971);
    if (!front) continue;
    if (k === 0) {
      doorway(f, pivot(p, 0, 0.397, 0), x, 6.61, 8.23, iron);
      p.sign(x, 9.13, 0.59, 3.45, 1.11, "259", iron, limestone);
    }
    if (k > 1) {
      p.box(x, 0.12, 0.39, dx - 3.49, 15.22, 0.44, 0x55595a);
      for (let j = 0; j < 12; j++) p.box(x, 0.31 + j * 1.22, 0.604, dx - 3.98, 1.14, 0.22, 0x888480);
      p.box(x, 15.23, 0.79, dx - 3, 0.67, 1.36, concrete);
    }
  }
  cornice(f, p, concrete, 0.73);
  return true;
}

const sites = { 6524: microfilm, 7267: designOffice, 6569: utility };
export function workshop(f, p, study) {
  return sites[f.row]?.(f, p, study) ?? false;
}
