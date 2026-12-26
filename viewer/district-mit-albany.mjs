import { archTrim, arched, disk, roundHead, stroke } from "./district-stonework.mjs";

// Housing north of the railway. Two conversions on Albany Street and
// two later buildings with articulated courts and changes of material.
export const albanyStudies = {
  3861: {
    id: "699-18",
    name: "The Warehouse NW30",
    tone: 0x995441,
    kind: "brick",
    floors: 4,
    use: "residential",
    blank: true,
    bearing: 326,
    frontWidth: 101,
    roof: 0x837d75,
  },
  15695: {
    id: "999-4260",
    name: "Edgerton House connector",
    type: "OVHD-WALKWAY",
    tone: 0xc8cbc7,
    kind: "concrete",
    floors: 5,
    use: "residential",
    blank: true,
    bearing: 149,
    frontWidth: 16,
    roof: 0x8d9394,
  },
  17510: {
    id: "702-2",
    name: "Edgerton House",
    tone: 0x9e604a,
    kind: "brick",
    floors: 5,
    use: "residential",
    blank: true,
    bearing: 149,
    frontWidth: 30,
    frontX: 3808,
    frontY: -6483,
    roof: 0x938f83,
  },
  3906: {
    id: "714-5",
    name: "Ashdown House",
    tone: 0xbc704e,
    kind: "brick",
    floors: 5,
    use: "residential",
    blank: true,
    bearing: 146,
    frontWidth: 39,
    frontX: 2987,
    frontY: -7028,
    roof: 0x95918c,
  },
  4052: {
    id: "705-1",
    name: "Sidney-Pacific",
    tone: 0x975d49,
    kind: "brick",
    floors: 9,
    use: "residential",
    blank: true,
    bearing: 38,
    frontWidth: 35,
    frontX: 2804,
    frontY: -6612,
    roof: 0x9f9c98,
  },
};

const shadow = 0x242628,
  ivory = 0xd8caba,
  granite = 0xb2aba1;

function entry(f, p, x, width, height, tone) {
  const leaf = width / 2;
  p.box(x, 0.23, 0.11, width + 0.67, height, 0.2, shadow);
  for (const k of [-1, 1]) {
    p.glass(x + (k * leaf) / 2, 0.48, 0.25, leaf - 0.14, height - 0.42, 5, 0.48);
    p.box(x + k * leaf, 0.24, 0.36, 0.22, height, 0.45, tone);
    if (f.fine) p.box(x + k * 0.41, 2.63, 0.63, 0.12, 2.39, 0.18, 0xbaa37b);
  }
  p.box(x, 0.34, 0.34, 0.21, height, 0.32, tone);
  p.box(x, height, 0.3, width + 0.49, 0.28, 0.48, tone);
  p.box(x, 0.03, 0.54, width + 0.72, 0.47, 1.24, granite);
}

// NW30. The first visible row of lights is much shorter than the other
// three on Albany Street. Its centre pair gives way to the stone portal.
function steelSash(f, p, x, y, w, h, arch) {
  const frame = 0x303335;
  p.glass(x, y, 0.16, w, h, 0);
  if (f.dist > (f.mobile ? 270 : 388)) return;
  p.box(x, y - 0.24, 0.29, w + 0.54, 0.29, 0.75, granite);
  p.box(x, y - 0.07, 0.074, w + 0.32, h + 0.27, 0.14, shadow);
  if (arch) {
    arched(p, x, y + h, 0.12, w * 0.54, 1.62, y + h - 0.04, 0x414748);
    archTrim(p, x, y + h, 0.29, w * 0.54, 1.61, 0.42, 0x733f32);
    archTrim(p, x, y + h, 0.32, w * 0.48, 1.48, 0.16, shadow);
  }
  if (!f.fine) return;
  p.box(x, y + h * 0.475, 0.26, w, 0.28, 0.23, frame);
  if (f.mobile && f.dist > 72) return;
  // The narrow steel bars are planar inlays, leaving the reveal and
  // thicker meeting rail to cast the strongest shadows.
  for (let i = 1; i < 4; i++) {
    const px = x - w * 0.5 + i * w * 0.25;
    stroke(p, px, y, px, y + h + (arch ? 1.19 : 0), 0.25, 0.083, frame);
  }
  for (let j = 1; j < 6; j++) {
    if (j === 3) continue;
    const top = y + (j * h) / 6;
    stroke(p, x - w / 2, top, x + w / 2, top, 0.248, 0.082, frame);
  }
}

function portal(f, p, x) {
  const limestone = 0xc5b29a;
  arched(p, x, 16.41, 0.135, 5.14, 2.42, 0.37, shadow);
  entry(f, p, x, 8.83, 8.5, shadow);
  for (const side of [-1, 1]) {
    p.box(x + side * 5.26, 0.3, 0.58, 0.88, 16.26, 1.02, limestone);
    p.box(x + side * 5.26, 8.9, 0.58, 1.31, 0.56, 1.42, ivory);
    p.box(x + side * 5.26, 15.38, 0.58, 1.49, 0.81, 1.34, limestone);
    p.box(x + side * 5.26, 0.17, 0.54, 1.11, 1.07, 1.34, granite);
    p.glass(x + side * 2.08, 10.6, 0.28, 3.92, 5.3, 5);
    disk(p, x + side * 4.31, 22.02, 0.21, 0.78, shadow);
    disk(p, x + side * 4.31, 22.02, 0.27, 0.46, 0x624c3b);
  }
  p.box(x, 8.71, 0.61, 9.67, 1.43, 1.06, 0xb7a18a);
  if (f.fine) p.sign(x, 8.93, 1.18, 4.56, 1, "224", null, 0x584031);
  archTrim(p, x, 16.23, 0.78, 4.72, 2.24, 1.46, limestone);
  roundHead(p, x, 16.23, 0.89, 4.74, 2.31, 1.28, limestone, ivory, 9);
  p.form(
    [
      [x - 0.46, 18.49],
      [x + 0.46, 18.49],
      [x + 0.85, 20.94],
      [x - 0.85, 20.94],
    ],
    1.01,
    ivory,
  );
}

export function warehouse(f, p) {
  const { w, h, fine, front } = f;
  if (w < 3 || h < 8) return false;
  p.box(w / 2, h - 0.44, 0.24, w, 0.46, 0.81, 0x4c4038);
  p.box(w / 2, h - 1.02, 0.37, w, 0.46, 1.04, 0x743b2b);
  p.box(w / 2, 0.1, 0.19, w, 0.92, 0.49, 0x7d786b);
  if (w < 8) return true;
  const pairs = front ? 7 : Math.max(1, Math.round(w / 14.1));
  const pitch = (w - 2) / pairs;
  const tall = h > 58;
  const stories = tall ? 4 : 3;
  const span = (h - 9.55) / stories;
  for (let i = 0; i < pairs; i++) {
    const cx = 1 + (i + 0.5) * pitch;
    const main = front && i === 3;
    const paired = pitch > 8.96;
    const ww = pitch * (paired ? 0.307 : 0.54);
    if (main) portal(f, p, cx);
    for (const off of paired ? [-1, 1] : [0]) {
      const x = cx + off * pitch * 0.219;
      if (!main) steelSash(f, p, x, 1.37, ww, 4.92, false);
      for (let j = main ? 1 : 0; j < stories; j++) {
        const cap = main && j === 1;
        steelSash(f, p, x, 8.45 + span * j, ww, span * (cap ? 0.611 : 0.76), cap);
      }
    }
    if (fine && front && !main) {
      p.box(cx, 14.12, 0.44, 0.92, 0.52, 0.94, shadow);
      p.box(cx, 13.94, 0.56, 0.74, 0.19, 0.71, 0xf0d9a4);
    }
    if (!front && i % 3 === 1) p.box(1 + i * pitch, 1.1, 0.27, 0.58, h - 2.27, 0.59, 0x894635);
  }
  return true;
}

function segmentalWindow(f, p, x, y, width, height, arch, bars) {
  p.glass(x, y, 0.21, width, height, 0);
  if (f.dist > (f.mobile ? 238 : 338)) return;
  if (arch) {
    arched(p, x, y + height, 0.19, width / 2 + 0.18, 0.82, y + height - 0.2, shadow);
    archTrim(p, x, y + height, 0.27, width / 2 + 0.18, 0.82, 0.52, 0x855141);
    archTrim(p, x, y + height, 0.29, width / 2 + 0.03, 0.67, 0.16, 0x998477);
  }
  p.box(x, y - 0.25, 0.29, width + 0.54, 0.29, 0.71, 0xb3afa8);
  p.box(x, y - 0.04, 0.1, width + 0.26, height + 0.17, 0.19, shadow);
  if (!f.fine) return;
  p.box(x, y, 0.32, 0.25, height, 0.21, 0xd0ceca);
  p.box(x, y + height * 0.47, 0.28, width, 0.173, 0.27, 0xb9bbc0);
  p.box(x, y + height - 0.15, 0.27, width + 0.14, 0.21, 0.41, 0xb2b3b3);
  if (!f.mobile) {
    const divisions = bars ? 10 : 6;
    const foot = y + (bars ? 0 : height * 0.47);
    for (let i = 1; i < divisions; i++) {
      if (i === divisions / 2) continue;
      const px = x + width * (i / divisions - 0.5);
      stroke(p, px, foot, px, y + height, 0.34, bars ? 0.08 : 0.056, bars ? 0xc2c1bd : 0x777b7b);
    }
    if (!bars)
      stroke(p, x - width / 2, y + height * 0.74, x + width / 2, y + height * 0.74, 0.33, 0.057, 0x656d6e);
  }
}

export function edgerton(f, p) {
  const { h, w, fine } = f;
  if (w < 3 || h < 8) return false;
  // The 2D connector projects forward of this former factory wall.
  // Put its glazed entry on the separate 15695 source row below.
  if (h < 47 && w < 33) return true;
  const arched = h > 52;
  const levels = arched ? 5 : 4;
  const rise = (h - 2.47) / levels;
  const count = Math.max(1, Math.round(w / (arched ? 12.6 : 13.65)));
  const pitch = w / count;
  p.box(w / 2, h - 0.79, 0.32, w, 0.82, 1.01, 0x83817a);
  p.box(w / 2, h - 1.09, 0.24, w, 0.28, 0.47, shadow);
  p.box(w / 2, 0.22, 0.22, w, 0.91, 0.52, granite);
  for (let i = 0; i < count; i++) {
    if (i && arched && fine) p.box(i * pitch, 1.07, 0.29, pitch * 0.148, h - 2.14, 0.67, 0x97583f);
    for (let j = 0; j < levels; j++) {
      const x = (i + 0.5) * pitch;
      const width = pitch * (arched ? 0.66 : 0.52);
      segmentalWindow(f, p, x, j * rise + 1.84, width, rise * 0.708, arched, j === 0);
    }
  }
  return true;
}

export function connector(f, p) {
  const { h, w, fine, bearing } = f;
  if (w < 3 || h < 8) return false;
  if (bearing < 143 || bearing > 154) return true;
  const pitch = (w - 0.74) / 3,
    rise = (h - 12.18) / 4;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      const y = 11.69 + j * rise,
        x = 0.37 + (i + 0.5) * pitch;
      p.glass(x, y, 0.17, pitch - 0.13, rise - 0.16, 5, 0.13);
      if (fine) p.box(x, y + 5.22, 0.23, pitch, 0.12, 0.19, ivory);
    }
  if (f.front) {
    entry(f, p, w * 0.5, 8.4, 8.12, 0x747675);
    // Segmented barrel hood over the pair of glazed doors.
    for (let i = -5; i <= 5; i++) {
      const angle = i * 0.082;
      p.box(
        w / 2 + 15 * Math.sin(angle),
        9.2 - 15 * (1 - Math.cos(angle)),
        1.91,
        1.27,
        0.16,
        3.92,
        0x868987,
        -angle,
      );
    }
    p.sign(w / 2, 9.57, 0.22, 5.1, 1.37, "143", null, 0x414d50);
  } else {
    p.box(w / 2, 0.11, 0.22, w, 0.72, 0.46, granite);
    p.box(w / 2, 9.52, 0.17, w, 0.22, 0.49, granite);
  }
  return true;
}

const frost = 0xcacccd;
function glassBase(f, p, door, high) {
  const { w } = f;
  const n = Math.max(2, Math.round(w / 4.13)),
    pitch = w / n;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch;
    const open = door && Math.abs(x - w / 2) < 5.5;
    p.glass(x, 0.8, 0.21, pitch - 0.13, high - 0.85, open ? 5 : 1, 0.48);
    p.box(x - pitch / 2, 0.41, 0.32, 0.14, high - 0.41, 0.32, frost);
    if (open && f.fine) p.box(x, 3.09, 0.56, 0.13, 2.14, 0.14, 0xe0ddd3);
  }
  p.box(w / 2, 8.11, 0.31, w, 0.18, 0.31, frost);
  p.box(w / 2, high - 0.11, 0.27, w, 0.28, 0.44, frost);
}

export function ashdown(f, p) {
  const { w, h, fine, bearing } = f;
  if (w < 3 || h < 8) return false;
  const floors = h < 38 ? 3 : 5;
  // The two courtyards have curved aluminium ends opening onto the
  // brick runs. Keep the original chord breaks at both entrances.
  const curved =
    (((bearing > 157 && bearing < 224) || bearing > 248 || bearing < 45) && w < 63) ||
    (floors === 3 && w < 56);
  if (curved) {
    f.tone = 0xcbcacc;
    f.kind = "concrete";
  }
  const base = f.front || (curved && bearing > 48 && bearing < 228);
  const pitch = (h - 0.95) / floors;
  const cols = Math.max(1, Math.round(w / 12.73)),
    bay = w / cols;
  if (w < 6) return true;
  p.box(w / 2, 0.02, 0.13, w, 0.87, 0.53, 0x9d988c);
  p.box(w / 2, h - 0.18, 0.16, w, 0.21, 0.42, curved ? frost : 0xb57151);
  if (base) glassBase(f, p, f.front, pitch);
  for (let j = base ? 1 : 0; j < floors; j++) {
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * bay;
      const y = j * pitch + pitch * 0.17,
        high = pitch * 0.652,
        width = bay * 0.57;
      p.glass(x, y, 0.16, width, high, 0);
      if (fine || f.dist < (f.mobile ? 198 : 253)) {
        p.box(x, y - 0.13, 0.11, width + 0.41, high + 0.28, 0.085, frost);
        p.box(x - width * 0.144, y, 0.22, 0.22, high, 0.22, 0xdee1e1);
      }
      if (fine) p.box(x + width * 0.18, y + high * 0.208, 0.21, width * 0.636, 0.17, 0.19, frost);
    }
    if (!curved) p.box(w / 2, j * pitch + 0.83, 0.071, w, 0.094, 0.17, 0x96573b);
  }
  if (f.front) {
    p.box(w / 2, 8.74, 2.13, w * 0.79, 0.25, 4.4, 0xb0ada8);
    p.box(w / 2, 8.63, 4.26, w * 0.79, 0.13, 0.23, 0x545c5d);
    p.sign(w / 2, 9.4, 0.34, 4.59, 1.41, "235", null, 0x393d40);
  }
  return true;
}

export function sidneyPacific(f, p) {
  const { w, h, bearing, fine } = f;
  if (w < 3 || h < 8) return false;
  const levels = h > 86 ? 9 : h > 58 ? 6 : 5;
  const rise = (h - 1.3) / levels;
  const tall = levels > 6;
  const face = bearing > 32 && bearing < 46;
  const cols = Math.max(1, Math.round(w / 12.84)),
    pitch = w / cols;
  const crown = rise * (levels - 2);
  const metal = 0xc2c2c1;
  p.box(w / 2, 0.03, 0.16, w, 0.87, 0.58, granite);
  p.box(w / 2, h - 0.23, 0.21, w, 0.3, 0.61, 0x7e8385);
  if (w < 7) return true;
  if (f.front) {
    // Glazed link on Pacific Street. Two tall bays and paired doors.
    for (let j = 1; j < 5; j++) {
      p.box(w / 2, rise * j, 0.34, w, 0.57, 0.56, metal);
      for (let i = 0; i < 6; i++)
        p.glass(((i + 0.5) * w) / 6, rise * j + 0.53, 0.24, w / 6 - 0.11, rise - 0.51, 5, 0.37);
    }
    glassBase(f, p, true, rise);
    p.box(w / 2, 8.51, 1.43, w, 0.41, 3.05, metal);
    p.sign(w / 2, 9.36, 0.37, 5.12, 1.32, "70", 0x45515a, 0xeee6d7);
  }
  if (tall || face) p.box(w / 2, crown, 0.12, w, h - crown - 0.22, 0.21, metal);
  for (let i = 0; i < cols; i++) {
    const x = (i + 0.5) * pitch;
    const vertical = !f.front && ((face && i % 5 === 1) || (i === 0 && pitch > 11 && cols > 3));
    const width = pitch * (vertical ? 0.75 : 0.54);
    if (vertical) p.box(x, 0.94, 0.33, width + 0.59, h - 1.82, 0.41, 0x7e8688);
    const z = vertical ? 0.58 : 0.26;
    const start = f.front ? 5 : 0;
    for (let j = start; j < levels; j++) {
      const y = j * rise;
      const top = j >= levels - 2 && (tall || face);
      const glazing = vertical || top;
      const wy = y + (glazing ? 0.32 : 1.8),
        high = rise - (glazing ? 0.6 : 3.61);
      p.glass(x, wy, z, width, high, 0);
      if (f.dist > (f.mobile ? 205 : 340)) continue;
      p.box(x, wy - 0.14, z + 0.15, width + 0.21, 0.19, 0.43, 0xbcbdb7);
      if (fine || glazing) {
        p.box(x, wy, z + 0.073, 0.128, high, 0.179, top ? metal : 0x9e9d94);
        p.box(x, wy + high * 0.34, z + 0.095, width, 0.13, 0.16, 0xb4b7b5);
      }
    }
    if (face || tall) p.box(x, h - 0.34, 0.74, width + 0.86, 0.41, 1.78, 0xb0b0ab);
  }
  if (!f.front)
    for (let j = 1; j < levels - 1; j++) {
      p.box(w / 2, j * rise, 0.22, w, j === 2 ? 0.38 : 0.159, 0.51, j === 2 ? granite : 0x6f4436);
    }
  return true;
}
