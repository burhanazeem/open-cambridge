// Broadway from Galileo Galilei Way to the Kendall plaza. Keep the angled
// and stepped frontages rather than filling in their recesses.
import { doors } from "./district-kendall-labs.mjs";

const ink = 0x2b363d,
  sand = 0xc6b89d,
  frost = 0xd9d5c9,
  alloy = 0x9da6a7;
const blue = 0x416279,
  glassEdge = 0x67818b,
  graphite = 0x43494a;

// Ground-floor glass over a low stone sill, with front-specific openings.
function street(f, p, top, n, entry, seed) {
  const { w, fine } = f;
  const pitch = (w - 1.18) / n;
  const head = Math.min(10.23, top * 0.763);
  for (let i = 0; i < n; i++) {
    const x = 0.59 + (i + 0.5) * pitch;
    const door = i === entry;
    p.glass(x, 0.606, 0.089, pitch - 0.157, head - 0.689, door ? 3 : 2, seed);
    p.glass(x, head + 0.13, 0.102, pitch - 0.157, top - head - 0.483, 5);
    if (door) doors(p, x, Math.min(7.68, pitch - 0.531), fine, graphite);
    else if (fine) p.box(x, 0.674, 0.135, 0.145, top - 0.943, 0.135, ink);
  }
  for (let i = 0; i <= n; i++) p.box(0.59 + i * pitch, 0.47, 0.138, 0.183, top - 0.621, 0.172, ink);
  p.box(w / 2, 0.278, 0.118, w - 0.32, 0.346, 0.201, 0x8b8581);
  p.box(w / 2, head - 0.092, 0.179, w - 0.437, 0.239, 0.154, ink);
  p.box(w / 2, top - 0.317, 0.159, w - 0.365, 0.238, 0.183, graphite);
  return 0.59 + (entry + 0.5) * pitch;
}

function hotelEntrance(f, p) {
  const { w, fine } = f;
  const n = Math.round(w / 11.976);
  const x = street(f, p, 18.761, n, Math.floor(n / 2), 0.858);
  p.box(x, 10.221, 0.747, 28.771, 0.453, 1.419, glassEdge);
  p.box(x, 10.679, 0.803, 29.124, 0.267, 1.539, 0xc2d2d3);
  p.sign(x, 11.443, 0.233, 26.231, 2.988, "RESIDENCE INN", 0x622c33, 0xfff1de);
  for (const dx of [-16.12, 16.12]) {
    p.box(x + dx, 0.427, 0.131, 1.341, 18.449, 0.251, sand);
    p.box(x + dx, 6.114, 0.287, 1.286, 3.747, 0.133, 0x812f37);
    p.box(x + dx, 7.537, 0.354, 1.221, 0.141, 0.099, 0xe8cdac);
  }
  if (fine) for (let i = -4; i <= 4; i++) p.box(x + i * 3.118, 10.089, 0.721, 0.151, 0.125, 1.414, blue);
}

// Both hotel doors communicate with a public passage between Broadway
// and the plaza. These panels suggest the entrances on the existing solid.
function marriott(f, p, n) {
  const plaza = f.bearing > 181 && f.bearing < 191;
  const door = plaza ? Math.floor(n * 0.43) : Math.floor(n / 2);
  const x = street(f, p, 17.884, n, door, 0.891);
  const width = plaza ? 31.62 : 20.736;
  p.box(x, 10.116, 0.728, width, 0.576, 1.384, graphite);
  p.box(x, 10.706, 0.781, width + 0.534, 0.218, 1.461, alloy);
  p.sign(x, 11.152, 0.217, width * 0.708, 2.353, plaza ? "MARRIOTT" : "50  BROADWAY", 0x3e3938, 0xf8ecd3);
  if (f.fine)
    for (const side of [-1, 1]) p.column(x + side * width * 0.426, 0.471, 0.174, 0.412, 9.653, alloy);
  if (plaza) {
    const pitch = (f.w - 1.18) / n;
    for (let i = 1; i < n; i += 2) {
      const px = 0.59 + i * pitch;
      p.box(px, 0.483, 0.153, 1.734, 17.141, 0.27, 0x8d4f40);
      p.box(px, 0.373, 0.232, 1.989, 1.157, 0.187, sand);
    }
  }
}

export function hotel(f, p) {
  const { w, h, base, fine, mobile, front } = f;
  const plaza = f.row === 15502;
  const low = plaza ? 36.268 : 19.192,
    roof = plaza ? 254.26 : 163.38;
  if (w < 7.3 || base > roof - 1) return true;
  if (!base) {
    if (front && !plaza) hotelEntrance(f, p);
    else {
      const n = front ? 3 : Math.max(1, Math.round(w / 12.128));
      if (plaza && (front || w > 150)) marriott(f, p, n);
      else street(f, p, Math.min(17.834, h - 0.693), n, -1, 0.845);
      if (plaza && h > 34) {
        p.glass(w / 2, 20.087, 0.104, w - 1.674, 12.167, 1);
        p.box(w / 2, 19.612, 0.169, w - 0.723, 0.433, 0.298, alloy);
        for (let i = 1; i < n * 2; i++)
          p.box((i * w) / (n * 2), 20.027, 0.146, 0.142, 12.189, 0.118, graphite);
      }
    }
  }
  if (plaza && base > 36 && h < 18 && w > 64) {
    const pitch = (w - 1.84) / 7;
    for (let i = 0; i < 7; i++) p.glass(0.92 + pitch * (i + 0.5), 1.03, 0.111, pitch - 0.236, h - 2.34, 5);
    p.box(w / 2, h - 1.38, 0.144, w - 0.52, 0.631, 0.273, graphite);
    return true;
  }
  const atrium = plaza && base > 52 && base < 53 && h > 220 && w > 22;
  const levels = plaza ? 22 : 14,
    story = (roof - low - 1.365) / levels;
  const n = atrium ? 3 : Math.max(1, Math.round(w / (plaza ? 13.52 : 12.26)));
  const bay = w / n,
    width = atrium ? bay - 0.183 : Math.min(bay * 0.638, 8.207);
  for (let k = 0; k < levels; k++) {
    const y = low + story * k - base;
    const bottom = y + (atrium ? 0.166 : 1.56);
    const height = story * (atrium ? 0.909 : plaza ? 0.613 : 0.651);
    if (bottom < 0.28 || bottom + height + 0.44 > h) continue;
    for (let j = 0; j < n; j++) {
      const x = bay * (j + 0.5);
      p.glass(x, bottom, 0.102, width, height, atrium ? 5 : 0);
      if (fine && (!mobile || k < 4)) {
        p.box(x, bottom - 0.226, 0.131, width + 0.152, 0.216, 0.228, atrium ? alloy : sand);
        p.box(x + (atrium ? 0 : width * 0.174), bottom, 0.144, 0.145, height, 0.126, atrium ? alloy : ink);
      }
    }
    if (!plaza && k % 5 === 0 && y > 0.8) p.box(w / 2, y - 0.522, 0.128, w - 0.377, 0.417, 0.197, sand);
  }
  if (atrium) p.sign(w / 2, h - 14.92, 0.183, w - 0.875, 3.972, "MARRIOTT", null, 0xf7e9d3);
  if (base + h > roof - 1) p.box(w / 2, h - 0.82, 0.188, w - 0.256, 0.523, 0.274, plaza ? graphite : sand);
  return true;
}

// The stone piers of Whitehead run past the floor bands. Use a broad,
// nearly unglazed end panel at each return of the deep laboratory wings.
export function whitehead(f, p) {
  const { w, h, fine, mobile, front } = f;
  if (w < 10 || h < 90 || f.base) return true;
  const n = Math.max(1, Math.round((w - 2.721) / 17.168)),
    bay = (w - 2.721) / n;
  const lobby = Math.floor(n / 2) - 1;
  const pitch = (h - 1.374) / 7;
  p.box(w / 2, 0.283, 0.119, w - 0.207, 0.468, 0.195, 0x978f86);
  for (let j = 0; j < n; j++) {
    const x = 1.361 + (j + 0.5) * bay;
    for (let k = 0; k < 7; k++) {
      const broad = !k && front;
      const y = broad ? 0.638 : k * pitch + 2.844;
      const high = broad ? pitch - 1.738 : pitch * 0.582;
      const width = bay - (broad ? 1.415 : 2.792);
      p.glass(x, y, 0.105, width, high, broad ? (j === lobby ? 3 : 2) : 1, broad ? 0.86 : null);
      if (broad && j === lobby) {
        doors(p, x, 7.267, fine, ink);
        p.box(x, 9.22, 0.201, width + 0.432, 2.17, 0.258, 0x343733);
        p.sign(x, 9.397, 0.386, width + 0.156, 1.912, "WHITEHEAD INSTITUTE", null, 0xf9f0de);
        p.sign(x, 12.011, 0.271, 5.941, 1.625, "455", null, 0xfaf5ea);
      } else if (fine && (!mobile || k < 3)) {
        p.box(x, y - 0.182, 0.121, width + 0.416, 0.23, 0.183, graphite);
        p.box(x, y, 0.152, 0.131, high, 0.131, ink);
      }
    }
  }
  for (let j = 0; j <= n; j++) {
    const x = 1.361 + bay * j;
    p.box(x, 0.429, 0.163, 1.332, h - 0.987, 0.287, frost);
    if (fine) p.box(x - 0.537, 0.848, 0.275, 0.223, h - 1.834, 0.148, 0xf1e9d6);
  }
  p.box(w / 2, h - 0.749, 0.215, w - 0.177, 0.611, 0.341, 0xae8869);
  return true;
}

// Offices on either side of Broadway. The City model of 150 has a pair
// of curved glass ends. 90 has much taller rectangular steps. 105 is the
// existing lower office building shown in the 2025 planning documents.
export function offices(f, p, study) {
  const { w, h, front, fine, mobile, bearing, row } = f;
  const four = row === 15503,
    eight = row === 14238;
  if (w < 5.8 || h < 42 || f.base) return true;
  const round = eight && w < 14;
  const terrace = four && bearing < 7;
  const n = Math.max(1, Math.round(w / (round ? 11 : 14.213)));
  const bay = (w - 0.64) / n;
  const curtain = round || terrace;
  const top = four ? 17.781 : eight ? 15.63 : 14.738;
  const m = front && row === 16869 ? 17 : Math.max(1, Math.round(w / 9.982));
  const entry = front ? Math.floor(m * 0.5) : -1;
  const x = street(f, p, top, m, entry, four ? 0.848 : 0.786);
  if (front) {
    if (four) {
      p.sign(x, 10.741, 0.26, 16.94, 1.747, "90 BROADWAY", 0x333837, 0xf0eadb);
      for (const side of [-1, 1]) {
        const a = x + side * 10.467;
        p.box(a, 7.876, 0.261, 1.762, 6.461, 0.111, 0x125578);
        p.box(a, 14.269, 0.287, 2.043, 0.156, 0.174, alloy);
      }
    } else if (eight) {
      p.box(x, 9.433, 0.676, 22.693, 0.574, 1.278, alloy);
      p.sign(x, 10.528, 0.232, 17.276, 2.116, "150 BROADWAY", null, 0xeee8d9);
      p.column(x, 0.471, 0.219, 0.349, 7.623, alloy);
    } else p.sign(x, 10.628, 0.216, 15.451, 2.153, "105 BROADWAY", 0x384c52, 0xeff5f3);
  }
  const levels = four ? Math.max(1, Math.round((h - top - 1.4) / 13.083)) : study.floors - 1;
  const story = (h - top - 1.391) / levels;
  for (let i = 0; i < levels; i++) {
    const y = top + i * story;
    for (let j = 0; j < n; j++) {
      const x = 0.32 + (j + 0.5) * bay;
      const wrap = curtain || (!four && !eight && (j === 0 || j === n - 1));
      const width = bay - (wrap ? 0.195 : four ? 0.423 : 2.143);
      const height = story * (wrap ? 0.815 : 0.641);
      const sill = y + story * (wrap ? 0.026 : 0.192);
      p.glass(x, sill, 0.094, width, height, wrap ? 5 : 1);
      if (wrap) p.box(x, sill + height + 0.082, 0.122, width, story - height - 0.546, 0.188, glassEdge);
      if (fine && (!mobile || i < 3)) {
        p.box(x, sill, 0.145, 0.126, height, 0.13, ink);
        p.box(x, sill + height * 0.731, 0.134, width, 0.11, 0.113, graphite);
      }
    }
    if (fine || curtain) p.box(w / 2, y + 0.032, 0.145, w - 0.277, 0.23, 0.224, curtain ? ink : alloy);
  }
  if (curtain)
    for (let j = 0; j <= n; j++) p.box(0.32 + j * bay, top, 0.154, 0.157, h - top - 0.393, 0.227, ink);
  if (!four && !eight)
    for (let j = 1; j < n; j++) p.box(0.32 + j * bay, 0.367, 0.161, 0.871, top - 0.453, 0.292, sand);
  p.box(w / 2, h - 0.606, 0.114, w - 0.231, 0.483, 0.187, eight ? frost : graphite);
  return true;
}
