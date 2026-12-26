// Third Square’s projecting apartment bays and the very different ribbon
// windows at the river end of Main. In each case the City wall plane fixes
// the glazing. The entrance recesses are represented by layered surrounds.
import { doors } from "./district-kendall-labs.mjs";

const black = 0x242e31,
  slate = 0x485253,
  aluminum = 0xbcbeb6,
  light = 0xebddc7;
const baked = 0xa64d37,
  tile = 0xac5e42,
  buff = 0xd4c6ab,
  steel = 0x879599;

export const third = {
  14252: {
    id: "614-7",
    name: "Third Square · south",
    tone: 0xc9c3b5,
    kind: "stucco",
    floors: 8,
    use: "residential",
    bearing: 113.3,
    frontX: 7775.5,
    frontY: -4919.7,
    upper: true,
    blank: true,
    crown: [93.4, 0x8f9899, "metal"],
  },
  14297: {
    id: "614-8",
    name: "Third Square · north",
    tone: 0xcec3ac,
    kind: "stucco",
    floors: 8,
    use: "residential",
    bearing: 112.5,
    frontX: 7814.5,
    frontY: -4825.9,
    upper: true,
    blank: true,
    crown: [93.8, 0x929a9a, "metal"],
  },
  16849: {
    id: "620-5",
    name: "Riverfront Office Park · 101 Main",
    tone: 0x934834,
    kind: "brick",
    floors: 18,
    use: "office",
    bearing: 185.4,
    frontWidth: 28.9,
    frontX: 8239.6,
    frontY: -5720.7,
    upper: true,
    groundInset: 17,
    inset: 30,
    blank: true,
  },
};

// Steel, granite and maple at the lobby of 101 Main. Strip glazing resumes
// above and behind it where the tower steps in to form a shallow court.
function maple(p, w, fine) {
  const x = w / 2;
  p.glass(x, 0.524, 0.112, w - 1.53, 14.84, 3, 0.914);
  p.box(x, 0.352, 0.166, w - 0.58, 0.311, 0.304, 0x887f74);
  for (const i of [-3, -2, -1, 1, 2, 3]) {
    const dx = (i * (w - 1.53)) / 6;
    p.box(x + dx, 0.545, 0.169, 0.218, 14.971, 0.186, aluminum);
    if (Math.abs(i) === 2) {
      p.box(x + dx, 1.197, 0.193, 1.689, 12.71, 0.261, 0xb38955);
      if (fine)
        for (let s = -2; s <= 2; s++) p.box(x + dx + 0.321 * s, 1.24, 0.321, 0.219, 12.559, 0.093, 0xca9c66);
    }
  }
  doors(p, x, 7.873, fine, aluminum);
  p.box(x, 8.906, 0.339, w - 0.947, 0.418, 0.634, black);
  p.box(x, 9.319, 0.714, 16.183, 0.273, 1.362, aluminum);
  p.box(x, 9.591, 0.623, 15.927, 2.231, 1.208, black);
  p.sign(x, 9.693, 1.249, 14.926, 2.028, "101  MAIN", null, 0xffefd3);
  p.box(x, 14.95, 0.235, w - 0.4, 0.528, 0.433, aluminum);
  if (fine)
    for (const offset of [-5.7, -3.14, 0, 3.14, 5.7])
      p.box(x + offset, 9.218, 0.987, 0.474, 0.089, 0.323, 0xffe1a4);
}

// Covered storefront rhythm below the office windows. The glass lies on
// the original envelope. The arcade depth is suggested above head height.
function arcade(f, p, shop) {
  const { w, fine, mobile } = f;
  const n = Math.max(1, Math.round(w / 20.6));
  const pitch = (w - 2.32) / n,
    lit = pitch - 2.486;
  const trim = 0x593a30;
  for (let i = 0; i <= n; i++) {
    const x = 1.16 + i * pitch;
    p.box(x, 0.304, 0.126, 2.241, 14.484, 0.224, baked);
    p.box(x, 0.36, 0.198, 2.303, 1.32, 0.268, 0x87837c);
    p.box(x, 13.23, 0.367, 2.316, 1.66, 0.628, trim);
    if (fine && !mobile)
      for (let k = 1; k < 9; k++) p.box(x, 1.537 + 1.211 * k, 0.21, 2.209, 0.097, 0.104, 0x7d4633);
  }
  p.box(w / 2, 14.52, 0.561, w - 0.158, 0.591, 1.119, trim);
  p.box(w / 2, 15.13, 0.328, w - 0.091, 0.284, 0.643, 0xb48268);
  for (let i = 0; i < n; i++) {
    const x = 1.16 + (i + 0.5) * pitch;
    const door = shop && i === 0;
    p.glass(x, 0.623, 0.103, lit, 12.991, shop ? (door ? 7 : 6) : 2, shop ? 0.649 : 0.903);
    p.box(x, 8.9, 0.157, lit + 0.17, 0.215, 0.191, black);
    p.box(x, 13.4, 0.194, lit + 0.21, 0.32, 0.253, black);
    p.box(x, 0.422, 0.125, lit + 0.28, 0.407, 0.21, slate);
    if (door) doors(p, x, 6.82, fine);
    if (fine) {
      for (const s of [-1, 1]) {
        p.box(x + s * lit * 0.25, 0.581, 0.162, 0.166, 13.04, 0.19, black);
        p.box(x + s * lit * 0.493, 0.573, 0.126, 0.236, 12.779, 0.182, black);
        p.box(x + s * lit * 0.391, 11.31, 0.197, 0.283, 0.591, 0.221, light);
        p.box(x + s * lit * 0.391, 11.902, 0.164, 0.056, 1.512, 0.107, black);
      }
      if (!door) p.box(x, 0.652, 0.144, 0.175, 12.778, 0.182, black);
    }
    if (door) {
      p.box(x, 9.284, 0.651, 16.17, 2.29, 1.238, light);
      p.sign(x, 9.425, 1.309, 15.92, 2.01, "Tatte  Bakery & Café", null, black);
    }
  }
}

export function riverfront(f, p) {
  const { w, h, base, bearing, front, fine, mobile } = f;
  if (w < 8 || h < 11) return true;
  if (front) {
    maple(p, w, fine);
    return true;
  }
  const south = Math.abs(bearing - 185.4) < 1;
  const east = Math.abs(bearing - 95.4) < 1;
  const low = east ? 49 : 0;
  if (!base && !east && w > 22) arcade(f, p, south && w > 60 && w < 65);
  const n = Math.max(1, Math.round(w / (w > 110 ? 20.71 : 11.61)));
  const pitch = (w - 0.974) / n;
  const edge = h + base > 230;
  if (edge) {
    p.box(w / 2, h - 15.411, 0.088, w - 0.112, 14.818, 0.151, 0x7a4839);
    if (fine)
      for (let i = 0; i < n; i++)
        p.box(0.487 + (i + 0.5) * pitch, h - 11.644, 0.171, pitch * 0.74, 5.127, 0.16, slate);
  }
  p.box(w / 2, h - 0.53, 0.164, w - 0.116, 0.477, 0.332, 0xa6806e);
  for (let k = 0; k < 17; k++) {
    const y = 20.731 + k * 12.017 - base;
    if (y < low || y < 0 || y > h - 8.618) continue;
    const high = 7.676;
    // Keep the full dark bands at the corners in the distant pass.
    if (!fine) p.glass(w / 2, y, 0.118, w - 0.471, high, 4);
    else
      for (let i = 0; i < n; i++) {
        const x = 0.487 + (i + 0.5) * pitch;
        p.glass(x, y, 0.118, pitch - 0.053, high, 4);
        p.box(x - pitch / 2, y, 0.148, 0.147, high, 0.147, black);
        if (!mobile || k < 4) p.box(x, y, 0.139, 0.113, high, 0.135, slate);
      }
    p.box(w / 2, y - 0.247, 0.178, w - 0.196, 0.22, 0.269, black);
    if (fine) {
      p.box(w / 2, y + high, 0.132, w - 0.206, 0.256, 0.194, 0x5a3732);
      if (!mobile) p.box(w / 2, y + high + 0.248, 0.141, w - 0.206, 0.148, 0.268, 0xbb7250);
    }
  }
  return true;
}

// One compact storefront within each wing flanking the central walk.
// No unverified branch or tenant labels on the adjacent bays.
function streetShop(f, p, label) {
  const { w, fine } = f,
    x = w / 2;
  const bakery = label === "PRB  BOULANGERIE";
  const lobby = label === "THIRD SQUARE";
  const metal = bakery ? 0x354038 : lobby ? slate : 0x1f2937;
  const paint = bakery ? 0x204572 : lobby ? 0x373e40 : 0x1c3456;
  const lit = w - 3.06;
  const door = lobby ? 3 : label ? 7 : 2;
  p.glass(
    x,
    0.48,
    0.113,
    lit,
    12.57,
    door,
    lobby ? 0.917 : bakery ? 0.554 : label ? 0.849 : w > 25 ? 0.281 : 0.908,
  );
  p.box(x, 0.383, 0.147, lit + 0.257, 0.46, 0.236, slate);
  p.box(x, 12.7, 0.142, lit + 0.412, 0.397, 0.248, metal);
  for (const s of [-1, 1]) {
    const dx = s * (x - 0.797);
    p.box(x + dx, 0.385, 0.141, 1.321, 13.648, 0.271, lobby ? steel : buff);
    p.box(x + dx, 0.411, 0.188, 1.463, 1.52, 0.323, 0x938472);
    p.box(x + dx, 12.99, 0.278, 1.587, 1.16, 0.484, 0xc6b8a5);
  }
  const n = Math.max(1, Math.round(lit / 4.329));
  const pitch = lit / n;
  for (let i = 0; i <= n; i++) {
    const dx = (i - n / 2) * pitch;
    if (!label || Math.abs(dx) > 3.86) p.box(x + dx, 0.539, 0.158, 0.157, 12.307, 0.168, metal);
    else p.box(x + dx, 8.23, 0.156, 0.157, 4.56, 0.168, metal);
  }
  p.box(x, 8.273, 0.176, lit - 0.09, 0.204, 0.21, metal);
  if (!label) return;
  doors(p, x, 6.805, fine, metal);
  const width = Math.min(lit - 0.137, lobby ? 26.05 : 23.47);
  if (lobby) {
    p.box(x, 9.075, 0.691, width + 0.318, 0.364, 1.338, steel);
    p.box(x, 9.421, 0.562, width, 2.364, 1.071, paint);
    p.sign(x, 9.61, 1.139, width - 0.314, 2.02, label, null, 0xf7ead4);
    p.sign(x, 8.459, 0.302, 3.511, 0.784, "285", null, light);
  } else {
    p.box(x, 9.159, 0.637, width, 1.626, 1.247, paint);
    const l = x - width * 0.5,
      r = x + width * 0.5;
    p.form(
      [
        [l, 10.771, 1.213],
        [r, 10.771, 1.213],
        [r, 11.651],
        [l, 11.651],
      ],
      0.045,
      paint,
    );
    if (fine && !bakery) {
      // Small warm drops tracing a shallow curve under the navy cloth.
      for (let i = 0; i <= 14; i++) {
        const shift = (i - 7) / 7,
          y = 8.59 + 0.444 * shift * shift,
          at = x + shift * (width * 0.5 - 0.3);
        const tint = i % 3 === 0 ? 0xf7db97 : 0xffe8c8;
        p.box(at, y, 1.278, 0.066, 9.123 - y, 0.075, black);
        p.box(at, y - 0.151, 1.278, 0.152, 0.16, 0.126, tint);
      }
    }
    p.box(x, 9.046, 0.927, width - 0.049, 0.16, 0.859, metal);
    p.sign(x, 9.247, 1.292, bakery ? 16.81 : 12.41, 1.49, label, null, light);
    if (fine)
      for (const s of [-1, 1]) {
        const edge = x + s * (width / 2 - 1.27);
        p.box(edge, 6.454, 0.178, 0.486, 1.436, 0.249, metal);
        p.box(edge, 6.54, 0.278, 0.368, 1.142, 0.166, 0xffda92);
        p.box(edge, 7.591, 0.214, 0.699, 0.182, 0.246, metal);
        p.box(x + s * (width / 2 - 3.36), 0.879, 0.146, width * 0.278, 0.65, 0.19, metal);
      }
  }
}

// At Third Street the alternating 28-foot walls step out almost three
// feet from the 20-foot sections in both models. Their windows follow
// that change in plane all the way up to the eighth floor.
export function apartments(f, p, study) {
  const { X, u, w, h, base, bearing, front, fine, mobile, row } = f;
  const east = X + (u * w) / 2;
  if (base >= 93 || w < 6.9 || h < 10) return true;
  const along = bearing > 109 && bearing < 117 && east > 7700 && !base;
  const bay = along && w > 26.6 && w < 30 && h > 90;
  const infill = along && w >= 18 && w <= 23.65 && h > 90;
  const short = along && h < 77 && w > 32;
  const retail = along && w > 16;
  const label = front
    ? row === 14252
      ? "PRB  BOULANGERIE"
      : "BATIFOL"
    : short && row === 14297
      ? "THIRD SQUARE"
      : "";
  if (retail) streetShop(f, p, label);
  if (bay || short) {
    f.kind = "metal";
    f.tone = 0x778994;
    p.box(w / 2, 14.18, 0.183, w - 0.143, 0.473, 0.359, aluminum);
    if (fine)
      for (const s of [-1, 1])
        p.box(w / 2 + s * (w / 2 - 0.239), 14.46, 0.153, 0.371, h - 15.098, 0.301, aluminum);
  } else if (infill || along) {
    f.kind = "brick";
    f.tone = baked;
    if (fine)
      for (const side of [-1, 1])
        p.box(w / 2 + side * (w / 2 - 0.432), 14.529, 0.127, 0.571, h - 15.248, 0.22, tile);
  }
  const floors =
    h + base > 85 ? study.floors : h + base > 65 ? 6 : Math.max(1, Math.round((h + base) / 11.48));
  const rise = (h + base - 15.621) / (floors - 1 || 1);
  const n = bay ? 4 : infill ? 2 : Math.max(1, Math.round(w / (short ? 6.34 : 12.7)));
  const pitch = (w - 0.986) / n;
  const lit = pitch * (bay || short ? 0.963 : infill ? 0.648 : 0.615);
  const trim = infill ? black : slate;
  const details = fine && along;
  if (!base && !retail) p.box(w / 2, 0.328, 0.126, w - 0.09, 1.342, 0.239, 0x938983);
  p.box(w / 2, h - 0.496, 0.17, w - 0.148, 0.458, 0.317, steel);
  for (let k = retail ? 1 : 0; k < floors; k++) {
    const y = (k ? 14.671 + (k - 1) * rise : 1.872) - base;
    const high = (k ? rise : 11.524) - (bay || short ? 1.81 : 3.068);
    if (y < 0.3 || y + high > h - 0.32) continue;
    if (bay || short) {
      p.box(w / 2, y - 0.17, 0.147, w - 0.462, 0.174, 0.282, aluminum);
      p.box(w / 2, y + high, 0.119, w - 0.429, 1.326, 0.201, 0x637989);
    }
    for (let i = 0; i < n; i++) {
      const x = 0.493 + pitch * (i + 0.5);
      if ((i % 4 === 0 || i % 4 === 3) && !along && w > 75 && k === 0)
        p.box(x, 0.569, 0.078, pitch - 0.07, h - 1.249, 0.131, tile);
      p.glass(x, y, 0.161, lit, high, 0);
      if (!fine || (!along && mobile && k > 2)) continue;
      if (details || !mobile) p.box(x, y + high * 0.678, 0.206, lit, 0.124, 0.149, trim);
      if (!bay && !short) p.box(x, y - 0.295, 0.189, lit + 0.413, 0.313, 0.254, steel);
      if (details) {
        p.box(x - lit * 0.494, y, 0.186, 0.173, high, 0.171, trim);
        if (!mobile || k < 3) p.box(x + lit * 0.138, y, 0.192, 0.121, high, 0.142, trim);
        if (!mobile && infill) p.box(x, y + high, 0.151, lit + 0.47, 0.507, 0.213, 0x733529);
      }
    }
  }
  return true;
}
