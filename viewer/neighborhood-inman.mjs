import { cafeTable, festoon } from "./neighborhood-patio.mjs";
// Inman Square, west of the commercial core. Street bearings and bay
// widths follow the individual wings of the 3D model.
import { cornice, sash } from "./district-frontage.mjs";
import { rail } from "./district-stonework.mjs";
import { shop, cloth, doorway } from "./neighborhood-market.mjs";
import { pivot } from "./neighborhood-joinery.mjs";

const red = 0x9e3c31,
  pearl = 0xe4ddce,
  pine = 0x324738,
  brass = 0xe5bb7b,
  ink = 0x262c2b,
  cream = 0xf2e1c2,
  denim = 0x1f3d5d;

function rake(p, w, left, c, top, right, tone) {
  for (const [y, z, thick] of [
    [0, 0.176, 0.43],
    [-0.52, 0.205, 0.13],
  ]) {
    rail(p, -0.43, left + y, c, top + y, z, thick, 0.75, tone);
    rail(p, c, top + y, w + 0.43, right + y, z, thick, 0.75, tone);
  }
}

function pita(f, p) {
  if (!f.front) return false;
  const w = f.w;
  shop(f, p, "PITA CAMBRIDGE", red, {
    h: 12.42,
    entry: 0.765,
    trim: 0x793627,
    ink: cream,
    awning: denim,
    mark: "PITA",
    box: denim,
  });
  for (const x of [0.22, w - 0.22]) p.box(x, 12, 0.143, 0.53, 10.12, 0.37, pearl);
  for (const x of [0.16, 0.5, 0.84]) sash(f, p, w * x, 14.34, 3.88, 6.3, pearl, pearl, 0);
  rake(p, w, 22.83, 12.32, 33.48, 22.18, pearl);
  sash(f, p, 12.32, 24.16, 4.47, 4.84, pearl, pearl, 0, 2);
  if (f.fine) {
    for (const s of [-1, 1]) {
      const x = 12.32 + s * 3.22;
      p.box(x, 25.1, 0.222, 0.94, 3.57, 0.33, denim);
      for (let i = 0; i < 9; i++) p.box(x, 25.32 + i * 0.36, 0.412, 0.83, 0.08, 0.062, 0x48556a);
    }
  }
  return true;
}

function ole(f, p) {
  if (!f.front) {
    if (f.w > 100) {
      // Low parking lot wall, small groups of windows and a service door.
      const n = Math.floor(f.w / 16);
      for (let k = 0; k < n; k++) {
        const x = ((k + 0.5) * f.w) / n;
        if (k === n - 2) doorway(f, p, x, 4, 8.25, ink);
        else sash(f, p, x, 3.56, 8.6, 5.28, cream, 0x9a6846, 3, 3);
      }
      cornice(f, p, 0x70422e);
      return true;
    }
    return false;
  }
  const w = f.w;
  shop(f, p, "OLÉ", 0x655033, {
    h: 10.57,
    full: true,
    entry: 0.49,
    sill: 2.26,
    ink: 0xf8d984,
    light: false,
    trim: 0x472f26,
    band: 0x923423,
    tile: 0x2f7064,
    style: 3,
    seed: 0.58,
    mark: "OLÉ",
    box: 0x99523a,
  });
  for (const x of [w * 0.22, w * 0.78]) {
    cloth(f, p, x, 7.83, w * 0.377, 0x963b2a, 0xe6ab56, false, 2.05);
    if (!f.fine) continue;
    for (const side of [-1, 1]) {
      const a = x + side * 0.171 * w;
      p.box(a, 2.12, 0.51, 0.23, 5.01, 0.22, 0x387679);
      for (let i = 0; i < 7; i++) p.box(a, 2.32 + i * 0.696, 0.677, 0.123, 0.173, 0.079, brass, 0.48);
    }
  }
  const side = pivot(p, w * 0.5, 0.44, -Math.PI / 2);
  for (const x of [-4.33, 4.33]) {
    p.box(w * 0.5 + x, 7.33, 1.77, 0.133, 0.187, 3.53, ink);
    p.box(w * 0.5 + x, 7.22, 3.31, 0.325, 0.48, 0.317, brass);
  }
  for (let i = 0; i < 9; i++) {
    const a = w * 0.5 - 4.3 + i * 0.957,
      y = 7.57 + (i - 4) ** 2 * 0.058;
    rail(p, a, y, a + 0.957, 7.57 + (i - 3) ** 2 * 0.058, 3.14, 0.065, 0.075, ink);
    p.column(a, y - 0.26, 3.14, 0.146, 0.254, 0xffe2a2);
  }
  side.box(1.63, 8.753, 0, 3.43, 0.139, 8.91, 0x943f2c);
  return true;
}

function moona(f, p) {
  const { w, h, bearing: b, base } = f;
  const street = b > 189 && b < 267 && h > 26;
  if (!street) return false;
  cornice(f, p, 0x554335, 1.1);
  p.box(w / 2, 11.81, 0.17, w, 0.46, 0.58, 0xb3977b);
  if (w > 12) {
    shop(f, p, "moona", 0x35525a, {
      h: 11.91,
      ink: cream,
      entry: 0.8,
      style: 3,
      seed: 0.77,
      box: 0x835943,
      mark: "moona",
    });
  } else if (w > 4.8) {
    doorway(f, p, w / 2, 3.73, 8.47, 0x33555b);
    p.glass(w / 2, 8.77, 0.216, 3.74, 1.77, 4);
  } else {
    p.box(w / 2, 0.23, 0.11, w - 0.01, 11.15, 0.29, 0x345362);
    p.glass(w / 2, 1.89, 0.271, w - 0.39, 7.77, 3, 0.77);
  }
  for (const k of [0, 1]) {
    const y = 13.95 + 10.1 * k;
    if (w > 12) for (const dx of [-1, 1]) sash(f, p, w / 2 + dx * 3.76, y, 3.57, 6.36, 0x554135, 0xb9ac91, 0);
    else sash(f, p, w / 2, y, Math.min(w - 0.98, 3.02), 6.36, 0x554135, 0xb9ac91, 0);
  }
  if (!base) p.box(w / 2, 10.98, 0.244, w, 0.43, 0.61, ink);
  return true;
}

// 229–241 Hampshire is not a continuous two-storey curtain. The model
// separates four projecting rooms from the band of windows over them.
function clinic(f, p) {
  const { w, h, bearing: b, base } = f;
  const chalk = 0xe0d8c4,
    steel = 0x3f4b4e,
    plum = 0x854141;
  if (Math.abs(b - 227.4) > 1.9) {
    if (h > 18) {
      cornice(f, p, chalk, 0.8);
      return false;
    }
    return true;
  }
  if (base) {
    // Recesses behind the lower bays.
    p.box(w * 0.5, h - 0.37, 0.29, w + 0.12, 0.35, 0.73, chalk);
    p.box(w * 0.5, 0.34, 0.25, w, 0.23, 0.76, 0x9b5143);
    sash(f, p, w / 2, 1.58, w - 0.83, 7.96, steel, chalk, 1, Math.round(w / 2.9));
    if (f.fine) p.box(w / 2, 7.17, 0.277, w - 0.81, 0.117, 0.164, steel);
  } else if (h < 12) {
    // Render the existing shallow display windows with painted kick panels.
    p.box(w / 2, 0.14, 0.129, w, h - 0.32, 0.27, steel);
    const n = Math.max(1, Math.round(w / 3.17)),
      pitch = (w - 0.52) / n;
    for (let k = 0; k < n; k++)
      p.glass(0.26 + pitch * (k + 0.5), 2.25, 0.291, pitch - 0.16, h - 2.74, 1, 0.58);
    p.box(w / 2, 1.91, 0.23, w, 0.34, 0.78, chalk);
    p.box(w / 2, h - 0.31, 0.32, w + 0.18, 0.36, 0.81, steel);
    cloth(f, p, w / 2, h - 0.78, w - 0.2, plum, chalk, false, 1.55);
  } else {
    p.box(w * 0.5, h - 1.28, 0.18, w, 0.304, 0.52, 0xaa947b);
    p.box(w * 0.5, h - 0.39, 0.233, w, 0.395, 0.789, chalk);
    p.box(w / 2, 0.15, 0.13, w, 1.91, 0.39, 0xccc2ac);
    if (f.front || w > 9) {
      doorway(f, p, w * 0.5, 6.21, 8.43, steel);
      p.box(w / 2, 8.7, 0.52, w - 0.37, 1.68, 0.27, steel);
      p.sign(w / 2, 8.93, 0.679, 4.09, 1.11, "237", null, pearl);
      if (f.fine) {
        p.box(w / 2, 10.43, 1.62, w - 0.08, 0.31, 3.51, steel);
        for (const s of [-1, 1]) p.box(w * 0.5 + 3.71 * s, 0.13, 0.473, 0.37, 10.2, 0.528, chalk);
      }
      sash(f, p, w / 2, 12.49, w - 2, 8.28, steel, chalk, 1, 3);
    } else if (w > 6) sash(f, p, w / 2, 13.91, w - 2.63, 6.73, steel, chalk, 1, 1);
    for (const x of [0.29, w - 0.29]) p.box(x, 1.91, 0.09, 0.578, h - 2.44, 0.289, chalk);
  }
  return true;
}

function petals(f, p) {
  const { w, h, bearing: b } = f;
  const sage = 0x64705c;
  if (f.front) {
    shop(f, p, "ZUZU’S PETALS", 0x373c37, {
      h: 11.52,
      entry: 0.15,
      ink: 0xf7dbac,
      mark: "ZUZU’S",
      box: 0x385749,
      style: 3,
      seed: 0.86,
    });
    for (const a of [0.241, 0.759]) sash(f, p, a * w, 14.02, 4.91, 6.73, 0xf5ecd4, sage, 0, 2);
  } else if (Math.abs(b - 47) < 6 && w > 4.3) {
    p.box(w / 2, 0.28, 0.11, w - 0.15, 11.18, 0.29, 0x373c37);
    p.glass(w / 2, 2.23, 0.28, w - 0.57, 7.36, 3, 0.86);
    p.box(w / 2, 2.04, 0.43, w, 0.265, 0.58, cream);
    sash(f, p, w / 2, 14.12, w - 1.23, 6.5, cream, sage, 0, 2);
  } else return false;
  p.box(w * 0.5, h - 1.14, 0.26, w, 0.36, 0.59, 0xece3ce);
  p.box(w * 0.5, h - 0.41, 0.25, w, 0.43, 0.77, sage);
  return true;
}

function oak(f, p) {
  const { w, h, bearing: b, base } = f;
  if (Math.abs(b - 190) > 28) return false;
  const green = 0x254338,
    wall = 0x9d8a72;
  if (h < 16 && !base) {
    if (f.front) {
      shop(f, p, "OAK BISTRO", green, {
        h: h - 0.26,
        entry: 0.76,
        ink: cream,
        full: true,
        awning: 0x2d3932,
        mark: "OAK",
        tile: 0xb9a071,
        box: 0x945034,
        style: 3,
        seed: 0.476,
      });
    } else if (w > 10) {
      shop(f, p, "", green, {
        entry: false,
        h: h - 0.2,
        awning: 0x313c38,
        style: 3,
        seed: 0.476,
        light: false,
      });
    }
    return true;
  }
  if (h < 12) return true;
  const start = base ? 0 : 14.221;
  if (!base) {
    if (w > 6.8) doorway(f, p, w / 2, 3.72, 8.63, ink);
    else {
      p.box(w / 2, 0.11, 0.136, w, 12.19, 0.36, green);
      p.glass(w / 2, 1.88, 0.39, w - 0.62, 7.15, 3, 0.476);
    }
    p.box(w / 2, 12.64, 0.19, w, 0.64, 0.55, green);
    p.box(w / 2, 13.31, 0.19, w, 0.2, 0.63, brass);
  }
  const n = w > 10 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    for (let j = 0; j < 2; j++)
      sash(f, p, x, start + 2.11 + j * 9.96, Math.min(w - 0.91, 3.73), 5.93, pearl, cream, 0);
  }
  p.box(w * 0.5, h - 0.84, 0.22, w, 0.249, 0.61, wall);
  p.box(w * 0.5, h - 0.46, 0.19, w + 0.09, 0.43, 0.87, cream);
  return true;
}

function pizza(f, p) {
  if (!f.front) return false;
  const { w } = f;
  shop(f, p, "BEAUTY’S PIZZA", 0x2f3336, {
    h: 12.73,
    entry: 0.71,
    full: true,
    ink: cream,
    style: 3,
    seed: 0.51,
    box: 0x934832,
  });
  // A striped valance over the front windows. The patio sits between
  // two structures sharing a lot and address. Keep clear of both returns.
  const stripe = [0xb4977c, 0x4e6c4d, 0xa2482e, 0xddb876, 0x526781, 0xdaaf7f, 0x933c25];
  const n = f.fine ? 37 : 15,
    dx = (w - 1.21) / n;
  for (let i = 0; i < n; i++) {
    const x = 0.55 + dx * i,
      c = stripe[i % stripe.length];
    p.form(
      [
        [x, 8.25, 3.73],
        [x + dx, 8.25, 3.73],
        [x + dx, 10.13, 0.62],
        [x, 10.13, 0.62],
      ],
      0,
      c,
    );
    p.box(x + dx * 0.5, 7.8, 3.74, dx, 0.48, 0.091, c);
  }
  p.box(w * 0.5, 7.76, 3.739, w - 0.89, 0.079, 0.159, ink);
  for (const x of [1, 14, 25, w - 1]) {
    const arm = pivot(p, x, 0.36, -Math.PI / 2);
    rail(arm, 0, 6.72, 3.4, 7.81, 0, 0.079, 0.086, ink);
  }
  p.apron(
    [
      [1, 0],
      [35.5, 0],
      [35.5, 24],
      [6, 24],
      [1, 16],
    ],
    0xe4d6c2,
  );
  for (const [x, z] of [
    [8, 9.7],
    [21, 9.6],
    [16, 19],
    [30, 18.1],
  ])
    cafeTable(f, p, x, z, 0x7aa749, 0x355c86);
  festoon(f, p, 5, 13.86, 29.7, 11.34);
  return true;
}

const inman = {
  7541: pita,
  7548: clinic,
  7561: ole,
  7643: moona,
  7172: petals,
  7410: oak,
  17101: pizza,
  7645(f, p) {
    if (Math.abs(f.bearing - 228) > 2) return false;
    return shop(f, p, "", pine, {
      h: f.h - 0.2,
      entry: f.front ? 0.24 : false,
      trim: 0x463937,
      box: 0x513a2c,
      ink: cream,
    });
  },
  6985(f, p) {
    if (f.front) return shop(f, p, "", 0x463f34, { entry: 0.18, light: false, sill: 3.33, trim: ink });
    if (f.w > 30) {
      for (const x of [0.26, 0.51, 0.76]) sash(f, p, f.w * x, 3.61, 4.43, 5.28, ink, 0x78685b, 1, 2);
      p.box(f.w / 2, 10.97, 0.164, f.w, 0.43, 0.66, 0x433729);
      return true;
    }
    return false;
  },
};

export function inmanStreet(f, p, s) {
  return inman[f.row]?.(f, p, s) ?? false;
}
