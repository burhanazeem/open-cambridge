// A common kit for secondary walls and the additional high-traffic blocks.
// Match the storey spacing to the available eaves. Keep a return's material
// and mullion spacing when a campus or commercial building steps down.
import { shopRow } from "./district-shop.mjs";
import { archTrim, arched } from "./district-stonework.mjs";

const iron = 0x373e40,
  graphite = 0x262d31,
  stone = 0xc4baa9,
  ivory = 0xded5c1;
const metals = [0x737e7e, 0x535e62, 0x5e5750, 0x48545a];
const paints = [0x294a48, 0x463638, 0x304353, 0x572e25, 0x2b3437, 0x66594a];
const sashes = [0xddcfb3, 0xe0d7c5, 0x353e43, 0x524f49];

export function cornice(f, p, tone = stone, size = 1) {
  const { w, h } = f;
  p.box(w / 2, h - 0.49 * size, 0.27, w, 0.45 * size, 0.86 * size, tone);
  p.box(w / 2, h - 0.77 * size, 0.18, w, 0.28 * size, 0.53 * size, iron);
  if (f.fine) {
    p.box(w / 2, h - 1.08 * size, 0.21, w, 0.34 * size, 0.63 * size, tone);
    if (w > 18 && size > 1.2) {
      const n = Math.floor(w / 1.85);
      for (let i = 0; i < n; i++) p.box((w * (i + 0.5)) / n, h - 1.29 * size, 0.25, 0.59, 0.45, 0.72, tone);
    }
  }
}

export function sash(f, p, x, y, width, height, frame, lintel, room = 1, panes = 1) {
  const { box, glass } = p;
  const fine = f.fine;
  const t = Math.min(width / 9, 0.19);
  const n = Math.max(1, Math.min(panes, Math.floor(width / 1.8)));
  const bay = width / n;
  if (!fine && (f.dist > 295 || f.mobile)) {
    glass(x, y, 0.125, width, height, room);
    return;
  }
  // A dark inner return, outer painted reveal and narrower projecting sill
  // put the surface of the glass behind both faces of the surround.
  box(x, y - 0.1, 0.058, width + 0.36, height + 0.33, 0.144, graphite);
  for (let i = 0; i < n; i++) {
    const X = x + (i + 0.5 - n / 2) * bay;
    glass(X, y, 0.155, bay - t, height, room);
    if (fine && n > 1 && i) box(X - bay / 2, y, 0.191, t, height, 0.166, frame);
  }
  box(x, y - 0.32, 0.182, width + 0.87, 0.32, 0.76, lintel);
  if (!fine) return;
  for (const s of [-1, 1]) box(x + (s * width) / 2, y, 0.166, t, height, 0.32, frame);
  box(x, y + height * 0.48, 0.223, width, 0.153, 0.256, frame);
  box(x, y + height - 0.08, 0.17, width + 0.34, 0.198, 0.32, frame);
  box(x, y + height + 0.16, 0.128, width + 0.83, 0.43, 0.43, lintel);
}

function lobby(f, p, x, width, height, finish, brass) {
  const w = Math.min(9, width * 0.82),
    h = Math.min(9.3, height - 0.69);
  p.box(x, 0, 0.124, w, h, 0.27, finish);
  p.box(x, 0.07, 0.37, w + 0.24, 0.26, 1.26, stone);
  for (const s of [-1, 1]) {
    p.glass(x + s * w * 0.234, 0.79, 0.269, w * 0.42, h - 1.24, 3, 0.91);
    if (!f.fine) continue;
    p.box(x + s * 0.32, 2.81, 0.51, 0.1, 2.14, 0.13, brass);
    p.box(x + s * w * 0.5, 0.11, 0.28, 0.32, h, 0.64, finish);
  }
  if (h > 7.68) p.box(x, 7.47, 0.37, w, 0.2, 0.26, finish);
  const d = f.front ? 2.41 : 0.85;
  p.box(x, h, d * 0.46, Math.min(width, w + 1.28), 0.38, d, finish);
  if (f.fine) p.box(x, h + 0.38, d * 0.49, Math.min(width, w + 1.27), 0.11, d, brass);
}

function wallGrid(f, p, study, start, floors, n, inset, lobbyAt, style) {
  const { w, h, fine, dist } = f;
  const { finish, trim, sill, room, modern, arches, paired, factory } = style;
  const pitch = (w - 2 * inset) / n,
    rise = (h - start - 1.18) / floors;
  const glassW = Math.min(pitch - 0.54, pitch * (modern ? 0.943 : factory ? 0.748 : paired ? 0.656 : 0.483));
  const head = Math.min(rise * 0.662, 10.75);
  if (modern) {
    for (let k = 0; k < floors; k++) {
      const y = start + k * rise;
      p.box(w / 2, y + 0.16, 0.132, w - 0.26, 0.32, 0.43, finish);
      if (dist < 300) p.box(w / 2, y + 0.48, 0.093, w - 0.31, rise * 0.213, 0.22, trim);
    }
    if (dist < 300) {
      for (let i = 0; i <= n; i++)
        p.box(
          inset + i * pitch,
          start,
          0.26,
          i % 3 ? 0.19 : 0.35,
          h - start - 0.7,
          i % 3 ? 0.48 : 0.83,
          finish,
        );
    }
  }
  for (let i = 0; i < n; i++) {
    const x = inset + (i + 0.5) * pitch;
    for (let k = 0; k < floors; k++) {
      const y = start + k * rise;
      if (k === 0 && i === lobbyAt && rise > 7.25) {
        lobby(f, p, x, pitch - 0.47, rise, finish, sill);
        continue;
      }
      if (modern) {
        p.glass(x, y + 0.275 * rise, 0.184, glassW, rise * 0.696, room);
        if (fine && k < 6) p.box(x, y + 0.78 * rise, 0.26, glassW, 0.14, 0.21, finish);
      } else {
        const bottom = y + (k || start || f.base ? 0.163 : 0.215) * rise;
        const high = Math.min(head, rise * (factory ? 0.686 : 0.618));
        const arch = arches && k === floors - 1 && rise > 8.35 && glassW > 2.4;
        const wh = arch ? high * 0.77 : high;
        sash(f, p, x, bottom, glassW, wh, finish, sill, room, factory ? 3 : paired ? 2 : 1);
        if (arch) {
          arched(p, x, bottom + wh + 0.08, 0.374, glassW * 0.5, high * 0.23, bottom + wh, graphite);
          archTrim(p, x, bottom + wh + 0.08, 0.416, glassW * 0.5, high * 0.23, 0.42, sill);
        }
        if (fine && factory) p.box(x, bottom + wh * 0.8, 0.23, glassW, 0.083, 0.16, finish);
      }
    }
  }
}

export function frontage(f, p, study) {
  const { w, h, row, front, base } = f;
  if (w < 6.5 || h < 8 || study.blank) return true;
  const modern = study.kind === "glass" || study.kind === "metal";
  const home = study.use === "residential" || study.use === "hotel";
  const shop = !base && front && (study.shops || study.use === "shop");
  const factory = study.pattern === "mill" || study.pattern === "factory";
  const paired = study.pattern === "pairs" || (!factory && (home || study.use === "lab"));
  const arches = study.pattern === "arch" || study.pattern === "mill";
  const trim = study.trim ?? (modern ? 0x667174 : study.kind === "stone" ? 0xa09688 : stone);
  const finish = study.frame ?? (modern ? metals[row % 4] : factory ? iron : sashes[row % 4]);
  const sill = study.sill ?? (study.kind === "wood" ? ivory : trim);
  const room = study.glass ?? (home ? 0 : modern ? 5 : 1);
  let count = Math.max(1, Math.min(study.floors, Math.floor(h / 7.6)));
  if (count < h / 18) count = Math.ceil(h / 17.4);
  let start = 0;
  if (shop) {
    const height = count === 1 ? h : Math.min(16.9, h - 7.88 * (count - 1), (h / count) * 1.22);
    const bays =
      study.shops ??
      Array.from({ length: Math.min(6, Math.max(1, Math.round(w / 27))) }, (_, i) => [
        1,
        "",
        paints[(row + i) % paints.length],
      ]);
    if (shopRow(f, p, height, bays)) {
      start = height;
      if (--count === 0) return true;
    }
  }
  cornice(f, p, modern ? finish : trim, study.cornice ?? (modern ? 0.89 : arches ? 1.32 : 1));
  const inset = modern ? 0.45 : Math.min(w * 0.11, 1.62);
  const module = study.bay ?? (modern ? 6.15 : factory ? 13.8 : paired ? 11.5 : 8.68);
  const n = Math.max(1, Math.min(54, Math.round((w - 2 * inset) / module)));
  const lobbyAt = !start && !base && front && w > 11 && study.entry !== false ? Math.floor(n / 2) : -1;
  if (!modern) {
    p.box(w * 0.5, start + 0.01, 0.13, w, 0.69, 0.42, trim);
    if (count >= 3 && !start) p.box(w * 0.5, (h - 1.18) / count - 0.34, 0.24, w, 0.53, 0.71, trim);
  }
  wallGrid(f, p, study, start, count, n, inset, lobbyAt, {
    finish,
    trim,
    sill,
    room,
    modern,
    arches,
    paired,
    factory,
  });
  return true;
}
