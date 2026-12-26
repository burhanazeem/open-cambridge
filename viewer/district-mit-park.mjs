// University Park and Osborn Triangle. The same laboratory module takes
// several forms here, from the galleries on Sidney to the exposed fins
// on Portland and the shallow projecting window frames on Main.
const red = 0x9a5b43,
  sage = 0x91a09a,
  ash = 0xadaaa1,
  steel = 0x484e4c;
const copper = 0xa1664d,
  oxide = 0x854e37,
  shadow = 0x3c3e3b;
const lab = { use: "lab", kind: "brick", blank: true, roof: 0x85847d, upper: true };
const sidney = { ...lab, floors: 5, bearing: 309, crown: [72.5, 0x838683, "metal"] };
export const parkStudies = {
  4123: {
    ...lab,
    id: "687-5",
    name: "88 Sidney Street",
    tone: 0xa47454,
    floors: 5,
    bearing: 310,
    frontWidth: 102,
    crown: [77, 0x757372, "metal"],
  },
  4154: {
    ...lab,
    id: "687-4",
    name: "65 Landsdowne Street",
    tone: 0x9d634f,
    floors: 5,
    bearing: 149,
    crown: [71, 0x6b706c, "metal"],
  },
  4184: {
    ...lab,
    id: "695-1",
    name: "26 Landsdowne Street",
    tone: 0xc5c1b7,
    kind: "concrete",
    floors: 5,
    bearing: 218,
    frontWidth: 53.3,
    frontX: 3598,
    frontY: -6251,
  },
  4245: {
    ...lab,
    id: "687-2",
    name: "35 Landsdowne Street",
    tone: 0xb17452,
    floors: 8,
    bearing: 149,
    frontWidth: 136,
    crown: [115.5, 0x777b76, "metal"],
  },
  4313: { ...sidney, id: "687-1", name: "38 Sidney Street", tone: 0xac6142 },
  15690: { ...sidney, id: "687-3", name: "64 Sidney Street", tone: 0x94523d },
  14092: {
    ...lab,
    id: "658-3",
    name: "610 Main Street",
    kind: "concrete",
    tone: 0xb6754e,
    floors: 7,
    bearing: 6,
    frontWidth: 29,
    crown: [116.81, 0x565a59, "metal"],
  },
  16852: {
    ...lab,
    id: "658-4",
    name: "One Portland Street",
    kind: "stone",
    tone: 0xb88461,
    floors: 7,
    bearing: 96,
    frontWidth: 59,
    crown: [117.56, 0x988577, "metal"],
  },
};
const near = (f) => f.dist < (f.mobile ? 205 : 329);

function shade(f, p) {
  const { w, h } = f;
  p.box(w / 2, 0.03, 0.11, w, 0.72, 0.29, 0x8d887a);
  p.box(w / 2, h - 0.36, 0.36, w, 0.34, 0.86, steel);
}

function gallery(f, p, x, y, w, h, levels, color = steel, style = 5, gauge = 0.6) {
  if (w < 2 || h < 3) return;
  const n = Math.max(1, Math.round(w / 5.92)),
    dx = w / n,
    dy = h / levels;
  const cx = x + w / 2;
  const depth = gauge + 0.062;
  p.box(cx, y, gauge * 0.45, w, h, gauge * 1.03, 0x354045);
  for (let j = 0; j < levels; j++) {
    const bottom = y + j * dy;
    p.box(cx, bottom + 0.12, depth + 0.19, w, 0.44, 0.47, color);
    for (let i = 0; i < n; i++) {
      p.glass(x + (i + 0.5) * dx, bottom + 0.49, depth, dx - 0.24, dy - 0.64, style, 0.29);
    }
    if (f.fine) p.box(cx, bottom + dy * 0.73, depth + 0.26, w, 0.16, 0.26, color);
  }
  if (near(f))
    for (let i = 0; i <= n; i++) {
      p.box(x + i * dx, y, depth + 0.25, 0.18, h, 0.51, color);
    }
}

function pane(f, p, x, y, w, h, trim, kind = 1, pair = true) {
  p.glass(x, y, 0.21, w, h, kind);
  if (!near(f)) return;
  p.box(x, y - 0.19, 0.12, w + 0.58, h + 0.47, 0.14, shadow);
  p.box(x, y - 0.32, 0.35, w + 0.73, 0.27, 0.76, trim);
  if (pair) p.box(x, y, 0.33, 0.16, h, 0.23, trim);
  if (f.fine) {
    p.box(x, y + h * 0.79, 0.33, w, 0.173, 0.18, trim);
    for (let k of [-1, 1]) p.box(x + k * w * 0.5, y, 0.26, 0.17, h + 0.14, 0.43, trim);
  }
}

function entrance(f, p, x, number, frame = steel, z = 0.53) {
  p.box(x, 0, z, 12.6, 10.93, 0.83, steel);
  for (let i = 0; i < 4; i++) {
    const cx = x + (i - 1.5) * 3.09;
    p.glass(cx, 0.21, z + 0.53, 2.86, 9.94, 1, 0.61);
    if (f.fine && (i === 1 || i === 2))
      p.box(x + (i === 1 ? -0.34 : 0.34), 2.59, z + 0.81, 0.147, 2.75, 0.24, 0xd2cab0);
  }
  p.box(x, 10.37, z + 1.4, 15.11, 0.51, 3.98, frame);
  if (f.fine) {
    p.box(x, 10.81, z + 1.5, 15.27, 0.11, 4.19, ash);
    if (number) p.sign(x, 11.46, z + 0.81, 4.37, 1.72, number, frame, 0xf9f6ec);
  }
}

// Five vertical courses when seen from the commons. The last course
// steps back behind the light-colored columns at the top of the wall.
function sidneyWall(f, p) {
  const { w, h, row } = f,
    courtEndsLeft = row === 15690;
  const count = courtEndsLeft ? 9 : 8,
    dx = w / count;
  const rise = h / 5;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * dx;
    const entry = i === (courtEndsLeft ? 4 : 3);
    const edge = i === (courtEndsLeft ? 0 : count - 1);
    if (entry) {
      entrance(f, p, x, courtEndsLeft ? "64" : "38", sage);
    } else gallery(f, p, x - dx * 0.39, 0.41, dx * 0.78, rise - 0.72, 1, steel, 1, 0.23);
    for (const side of [-1, 1]) {
      pane(f, p, x + side * dx * 0.196, rise + 2.23, dx * 0.31, rise * 0.6, steel, 1, false);
    }
    const width = (edge ? 0.8 : 0.69) * dx;
    gallery(f, p, x - width * 0.5, rise * 2, width, rise * 2, 2, sage, 5, edge ? 0.86 : 0.43);
    gallery(f, p, x - dx * 0.414, rise * 4, dx * 0.828, rise - 0.96, 1, sage, 1, 0.15);
    for (const s of [-1, 1]) {
      p.box(x + s * width * 0.51, rise * 2 - 0.58, 1.07, 0.88, 2 * rise + 1.51, 1.36, red);
      p.box(x + s * dx * 0.36, rise * 4, 0.96, 0.42, rise - 0.05, 0.74, sage);
    }
    if (near(f)) {
      p.box(x, rise * 4 - 0.42, 1.05, dx, 0.47, 1.32, sage);
      p.box(x, rise * 2 - 0.31, 0.81, width + 0.37, 0.22, 0.57, ash);
    }
  }
  p.box(w / 2, h - 0.54, 1.12, w + 0.3, 0.46, 2.33, sage);
}

function repetitive(f, p, x, width, levels, colored, spacing = 12.7, glass = 1) {
  if (width < 7) return;
  const { h } = f;
  const count = Math.max(1, Math.round((width - 2) / spacing));
  const dx = (width - 2) / count,
    rise = (h - 0.58) / levels;
  for (let i = 0; i < count; i++) {
    const cx = x + 1 + (i + 0.5) * dx;
    for (let j = 0; j < levels; j++) {
      const y = j * rise + rise * 0.192;
      pane(f, p, cx, y, dx * 0.58, rise * 0.592, colored, glass, dx > 10);
    }
  }
}

function blades(f, p, x, width, levels, count, trim) {
  if (width < 8) return;
  const span = (width - 2) / count,
    bot = f.h / levels;
  for (let i = 0; i < count; i++) {
    const cx = x + 1 + span * (i + 0.5);
    gallery(f, p, cx - span * 0.39, 0.47, span * 0.78, bot - 1.11, 1, steel, 1, 0.24);
    gallery(f, p, cx - span * 0.32, bot + 1.12, span * 0.64, f.h - bot - 4.91, levels - 1, trim, 5, 0.33);
    if (near(f)) {
      for (const side of [-1, 1])
        p.box(cx + side * span * 0.364, bot + 0.42, 0.84, 1.23, f.h - bot - 2.85, 1.71, copper);
    }
  }
}

function arcade(f, p, start, span, crown, steps) {
  const { h } = f;
  const center = start + span / 2;
  const rise = h / (steps + 1);
  gallery(f, p, start, 0.13, span, rise, 1, steel, 4, 0.3);
  gallery(f, p, start, rise, span, h - rise - 0.84, steps * 2, sage, 5, 1.17);
  p.box(center, rise - 0.52, 1.39, span + 0.11, 0.62, 2.86, ash);
  p.box(center, h - 1.21, 1.41, span + 0.91, 0.71, 3.07, crown);
  const count = Math.max(2, Math.round(span / 15));
  for (let j = 0; j <= count; j++) {
    const x = start + (span * j) / count;
    p.column(x, 0.06, 1.66, 0.92, rise - 0.03, ash);
    p.box(x, rise, 1.65, 0.33, h - rise - 0.89, 0.42, sage);
  }
}

function whiteLandsdowne(f, p) {
  const { w, h } = f;
  const rows = 5,
    dy = h / rows;
  const cols = Math.max(1, Math.round(w / 12.54)),
    dx = w / cols;
  for (let j = 0; j < rows; j++) {
    const width = dx - 0.99;
    p.box(w / 2, j * dy + 0.36, 0.51, w, 0.71, 1.08, 0xc9c5bc);
    for (let i = 0; i < cols; i++) {
      const x = dx * (i + 0.5);
      pane(f, p, x, j * dy + 2.15, width, dy * 0.654, 0x746f66, 1);
    }
  }
  for (let i = 0; i <= cols; i++) p.box(dx * i, 0, 0.63, 0.94, h, 1.32, 0xc7c3b9);
  if (f.front) entrance(f, p, w / 2, "26", 0x646461, 1.56);
}

export function university(f, p) {
  const { w, h, front, row, bearing, base } = f;
  if (w < 5 || base > 0 || h < 25) return true;
  shade(f, p);
  if (row === 4184) {
    if (w > 22) whiteLandsdowne(f, p);
    return true;
  }
  if (row === 15690 || row === 4313) {
    if (front) sidneyWall(f, p);
    else {
      repetitive(f, p, 0.55, w - 1.1, 5, steel, 15.16);
      for (let i = 1; i < 5; i++) p.box(w / 2, h * 0.2 * i, 0.28, w, 0.31, 0.67, oxide);
    }
    return true;
  }
  if (row === 4154) {
    p.box(w / 2, h - 0.66, 0.95, w + 0.44, 0.77, 2.13, steel);
    if (front) {
      const detail = 39.28,
        body = w - detail;
      repetitive(f, p, 0, body, 5, steel, 13.15);
      arcade(f, p, body, detail, steel, 4);
      entrance(f, p, body * 0.49, "65", sage, 0.95);
    } else if (bearing < 60 && w > 155) {
      arcade(f, p, 0, 23.15, steel, 4);
      repetitive(f, p, 23.15, w - 23.15, 5, steel, 13.6);
    } else repetitive(f, p, 0, w, 5, steel);
  } else if (row === 4123) {
    if (front) {
      p.box(1.63, 0, 1.13, 3.26, h + 1.68, 2.52, 0x9f765c);
      blades(f, p, 3.28, w - 3.28, 5, 7, steel);
    } else if (h > 73 && (bearing < 50 || bearing > 300)) {
      arcade(f, p, 0, w, 0x858579, 4);
    } else if (w > 110) {
      blades(f, p, 0, w, 5, Math.round(w / 17.71), steel);
    } else repetitive(f, p, 0, w, 5, steel, 12.54);
  } else if (row === 4245) {
    if (front) {
      const n = 6,
        dx = w / n;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * dx;
        gallery(f, p, x - dx * 0.38, 0.41, dx * 0.76, 15.15, 1, steel, 4, 0.31);
        gallery(f, p, x - dx * 0.32, 17.7, dx * 0.64, h - 19.7, 3, sage, 1, 0.29);
      }
      p.box(w / 2, h - 1.17, 0.74, w + 0.74, 1.21, 1.84, sage);
      for (let y = 7; y < h - 12; y += 9.4) p.box(w / 2, y, 0.09, w, 0.29, 0.18, 0xc4a884);
    } else if (bearing > 220 && bearing < 235 && w > 26) {
      arcade(f, p, 0, w, steel, 7);
      if (w > 49) {
        p.box(w / 2, h - 0.43, 2.61, w, 1.12, 5.28, steel);
        for (let x = 1; x < w - 1; x += 4.64) p.box(x, h + 0.49, 2.59, 0.23, 0.28, 5.31, sage);
      }
    } else repetitive(f, p, 0, w, h > 90 ? 8 : 4, steel, 13.7);
  }
  return true;
}

function terrace(f, p) {
  const { w, h } = f;
  p.box(w / 2, h - 0.74, 0.47, w, 0.69, 1.01, steel);
  if (!near(f) || w < 18 || h < 9) return;
  const n = Math.round(w / 18.17),
    dx = w / n;
  for (let i = 0; i < n; i++) {
    p.box((i + 0.5) * dx, h * 0.17, 0.12, dx - 0.67, h * 0.59, 0.39, 0x64655f);
    if (f.fine)
      for (let j = 1; j < 10; j++) {
        p.box((i + 0.5) * dx, h * (0.17 + j * 0.059), 0.46, dx - 0.65, 0.19, 0.34, 0x808583);
      }
  }
}

function mainStreet(f, p) {
  const { w, h, bearing } = f;
  if (f.front) {
    gallery(f, p, 0, 0, w, h, 3, steel, 5, 0.75);
    entrance(f, p, w / 2, null, steel, 1.51);
    return;
  }
  const east = bearing > 92 && bearing < 99;
  const cols = Math.max(1, Math.round(w / (east ? 15.28 : 14.71))),
    dx = w / cols;
  for (let i = 0; i < cols; i++) {
    const x = dx * (i + 0.5);
    gallery(f, p, x - dx * 0.442, 0.52, dx * 0.884, 15.29, 1, steel, i % 4 === 1 ? 4 : 1, 0.28);
    p.box(x, 10.37, 0.71, dx * 0.874, 0.44, 0.83, steel);
    for (const y of [19.33, 35.55]) {
      pane(f, p, x, y, dx * 0.59, 12.41, steel, 1);
      p.box(x, y - 0.49, 0.57, dx * 0.61, 0.53, 1.31, steel);
      if (near(f))
        for (const k of [-1, 1]) p.box(x + k * dx * 0.304, y - 0.48, 0.49, 0.22, 12.77, 1.13, steel);
    }
  }
  if (f.fine) for (let y = 2; y < h - 1; y += 3.82) p.box(w / 2, y, 0.037, w, 0.059, 0.083, 0x885535);
}

export function osborn(f, p) {
  const { w, h, bearing, base, row } = f;
  if (w < 5 || h < 5) return true;
  if (base > 90) {
    terrace(f, p);
    return true;
  }
  if (base > 0 || h < 33) return true;
  shade(f, p);
  if (row === 14092 && h < 60 && w > 21 && bearing < 105) {
    mainStreet(f, p);
  } else if (row === 14092 && bearing > 92 && bearing < 123 && h > 110 && (w > 80 || w < 22)) {
    // The steel screen curves around the corner at the end of Portland.
    gallery(f, p, 0, 0.1, w, h - 0.72, 7, steel, 1, 0.67);
    const nx = Math.max(2, Math.round(w / 4.65));
    for (let j = 0; j <= nx; j++) p.box((w * j) / nx, 0.25, 1.39, 0.38, h - 0.53, 1.13, shadow);
    if (f.fine) for (let i = 1; i < 22; i++) p.box(w * 0.5, (h * i) / 22, 1.64, w, 0.125, 0.45, steel);
  } else if (row === 16852 && f.front) {
    const dx = w / 5;
    for (let j = 0; j < 5; j++) {
      const x = dx * (j + 0.5);
      for (let k = 2; k < 7; k++) pane(f, p, x, k * 16.42 + 3.64, dx * 0.66, 10.35, steel, 1);
      gallery(f, p, x - dx * 0.32, 0.4, dx * 0.64, 30.93, 3, steel, 1, 0.19);
    }
    entrance(f, p, w / 2, null);
  } else if (row === 16852 && bearing > 141 && bearing < 155 && w > 115) {
    gallery(f, p, 1, 5.13, w - 2, h - 25.29, 6, 0x835f48, 1, 0.61);
    for (let i = 0; i <= 13; i++) p.box(1 + (i * (w - 2)) / 13, 5.06, 1.33, 0.59, h - 25.26, 0.97, 0xad7955);
    p.box(w * 0.5, h - 18.83, 0.46, w, 1.07, 0.91, 0x855c45);
  } else if (w > 12) {
    repetitive(f, p, 0, w, h > 95 ? 7 : h > 60 ? 4 : 3, steel, row === 14092 ? 14 : 12.2);
    if (f.fine) for (let y = 15.8; y < h - 3; y += 16.41) p.box(w * 0.5, y, 0.061, w, 0.13, 0.121, 0x8c5f43);
  }
  return true;
}
