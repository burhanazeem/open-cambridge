// Four street corners outside the historic One Kendall mills. Measurements,
// address/parcel differences and references are in walk/DISTRICT-KENDALL.md.
import { doors } from "./district-kendall-labs.mjs";

const frame = 0x333d40,
  steel = 0x879198,
  cream = 0xf3eedd,
  granite = 0xbcb7ae,
  concrete = 0xd3cbb6,
  green = 0x3a706d;

export const corners = {
  14502: {
    id: "568-3",
    name: "201 Broadway",
    kind: "brick",
    tone: 0x914732,
    floors: 8,
    use: "office",
    bearing: 207.84,
    frontWidth: 25.05,
    upper: true,
    section: true,
    blank: true,
    crown: [110.46, 0x808283, "metal"],
  },
  14384: {
    id: "557-13",
    name: "Hill Building · One Hampshire",
    kind: "metal",
    tone: 0x587875,
    floors: 7,
    use: "lab",
    bearing: 190.96,
    frontWidth: 57.76,
    upper: true,
    section: true,
    inset: 65,
    groundInset: 24,
    blank: true,
    crown: [111.92, 0x7b8584, "metal"],
    landing: [28.88, 14.84, 19.77],
  },
  15504: {
    id: "999-4108",
    name: "Hill Building · Broadway pedestrian link",
    type: "OVHD-WALKWAY",
    kind: "metal",
    tone: 0x8f9591,
    roof: 0x859293,
    floors: 1,
    use: "lab",
    bearing: 138,
    upper: true,
    minW: 1,
    section: true,
    seams: true,
    canopy: true,
    sourceHeight: 37.2,
    soffit: 26.2,
    blank: true,
  },
  17891: {
    id: "568-7",
    name: "Kendall Square Life Science Center · 30 Hampshire",
    kind: "metal",
    tone: 0x768584,
    floors: 4,
    use: "lab",
    bearing: 46.11,
    frontWidth: 69.1,
    blank: true,
    sourceHeight: null,
    height: 60,
    roof: 0x868b8b,
    landing: [34.55, 13.72, 3.16],
  },
  16857: {
    id: "620-83",
    name: "Watermark Kendall West",
    kind: "concrete",
    tone: 0xd6cfba,
    floors: 23,
    use: "residential",
    bearing: 291.59,
    frontWidth: 75.46,
    upper: true,
    section: true,
    inset: 69,
    blank: true,
    crown: [232.9, 0x8c9697, "metal"],
  },
};

// First-floor glazed bays, either full-height or below a stone lintel.
// Reserve enough space for the outer jambs even on short return walls.
function ground(f, p, h, n, entry = -1, seed = 0.8, material = frame) {
  const { w, fine } = f;
  const span = (w - 1.82) / n;
  for (let i = 0; i < n; i++) {
    const x = 0.91 + span * (i + 0.5),
      door = i === entry;
    p.glass(x, 0.58, 0.104, span - 0.174, h - 0.88, door ? 3 : 2, seed);
    if (door) doors(p, x, Math.min(7.28, span - 0.48), fine, material);
    else if (fine) {
      p.box(x, 0.74, 0.164, 0.115, h - 1.2, 0.109, material);
      p.box(x, 1.14, 0.166, span - 0.21, 0.14, 0.141, material);
    }
  }
  for (let i = 0; i <= n; i++) {
    const large = i === 0 || i === n;
    p.box(
      0.91 + span * i,
      0.36,
      0.14,
      large ? 1.36 : 0.21,
      h - 0.62,
      large ? 0.262 : 0.158,
      large ? granite : material,
    );
  }
  p.box(w / 2, 0.32, 0.152, w - 0.34, 0.33, 0.246, granite);
  p.box(w / 2, 8.29, 0.18, w - 1.74, 0.204, 0.133, material);
  p.box(w / 2, h - 0.48, 0.178, w - 0.2, 0.475, 0.305, granite);
}

// The address is on the lintel of the inset bay. The City mesh steps back
// just three feet here. Fill the fan with narrow chords stopping on the arc.
function frontArch(f, p) {
  const x = f.w / 2,
    r = 9.65,
    spring = 11.79;
  p.glass(x, 0.58, 0.109, 2 * r, spring - 0.56, 3, 0.902);
  doors(p, x, 7.23, f.fine);
  p.box(x, 8.28, 0.143, 2 * r, 0.225, 0.161, frame);
  p.box(x, spring - 0.253, 0.159, 2 * r, 0.337, 0.184, frame);
  const n = f.fine ? 22 : 12;
  const arc = (j, radius) => [
    x - radius * Math.cos((Math.PI * j) / n),
    spring + radius * Math.sin((Math.PI * j) / n),
  ];
  for (let j = 0; j < n; j++) {
    const a = arc(j, r),
      b = arc(j + 1, r),
      left = arc(j + 0.03, r),
      right = arc(j + 0.97, r);
    p.form([[x, spring], a, b], 0.116, j % 2 ? 0x445866 : 0x455565);
    p.form(
      [left, right, arc(j + 0.97, r + 1.74), arc(j + 0.03, r + 1.74)],
      0.284,
      j % 2 ? 0xc2b7a3 : 0xb4aa9a,
    );
  }
  for (const [dx, base] of [
    [0, 8.38],
    [3.61, 0.52],
    [7.04, 0.56],
  ])
    for (const side of dx ? [-1, 1] : [1]) {
      const h = Math.sqrt(r * r - dx * dx);
      p.box(x + dx * side, base, 0.193, 0.184, spring + h - base, 0.161, frame);
    }
  for (const s of [-1, 1]) {
    p.box(x + s * (r + 0.86), 0.312, 0.151, 1.72, spring - 0.31, 0.284, granite);
    p.box(x + s * (r + 0.86), spring - 0.49, 0.214, 2.355, 0.611, 0.42, 0xd4c5a8);
    p.box(x + s * (r + 0.86), 0.226, 0.178, 2.09, 2.4, 0.314, 0x9f998d);
  }
  // The horizontal framing follows only the chord inside the arch.
  for (const y of [3.46, 6.96]) {
    p.box(x, spring + y, 0.21, 2 * Math.sqrt(r * r - y * y), 0.167, 0.13, frame);
  }
  p.box(x, 23.56, 0.154, 20.5, 2.89, 0.282, 0xbdb19d);
  p.sign(x, 23.67, 0.31, 16.39, 2.56, "201  BROADWAY", null, 0x2e3336);
  p.box(x, 26.41, 0.253, 20.93, 0.432, 0.481, granite);
}

// The Broadway wings and Portland corner are substantial brickwork.
// The low rear volumes have a different floor rhythm below the offices.
function broadway(f, p) {
  const { w, h, front, fine, mobile, base, bearing } = f;
  if (w < 8 || base >= 109.9) return;
  const short = base + h < 60;
  if (short) {
    if (base) return;
    p.box(w / 2, h - 1.5, 0.16, w - 0.16, 1.4, 0.304, granite);
    for (let j = 0; j < 3; j++) {
      const low = ((h - 2.21) * j) / 3,
        n = Math.ceil(w / 22);
      for (let i = 0; i < n; i++) {
        const x = (w * (i + 0.5)) / n;
        p.glass(x, low + 4.35, 0.086, w / n - 2.6, 4.65, 4);
        if (fine)
          for (let k = 1; k < 5; k++)
            p.box(x, low + 4.37 + k * 0.945, 0.124, w / n - 2.3, 0.142, 0.15, steel);
      }
    }
    return;
  }
  const broad = !base && bearing > 110 && bearing < 215;
  if (!base) {
    if (front) frontArch(f, p);
    else {
      ground(f, p, 13.66, Math.max(1, Math.round(w / (broad ? 9.52 : 14))), -1, broad ? 0.687 : 0.927);
      p.box(w / 2, 14.31, 0.18, w - 0.18, 1.443, 0.311, granite);
    }
  }
  const pitch = 12.86,
    top = Math.min(110.46, h + base);
  const n = Math.max(1, Math.round(w / 12.02)),
    step = (w - 1.14) / n;
  for (let j = front ? 1 : 0; j < 7; j++) {
    const low = 17.38 + j * pitch;
    if (low + 8.59 > top || low < base + 0.92) continue;
    const y = low - base;
    for (let i = 0; i < n; i++) {
      const x = 0.57 + (i + 0.5) * step,
        span = step * 0.782;
      p.box(x, y - 0.102, 0.081, span + 0.345, 8.72, 0.141, frame);
      p.glass(x, y, 0.169, span, 8.38, 1);
      p.box(x, y - 0.355, 0.193, span + 0.81, 0.423, 0.312, granite);
      if (fine && (!mobile || j < 4)) {
        p.box(x, y, 0.216, 0.151, 8.38, 0.107, frame);
        p.box(x, y + 5.69, 0.217, span, 0.118, 0.103, frame);
      }
    }
    if (j === 5 || j === 6) p.box(w / 2, y + 8.66, 0.171, w - 0.154, 0.49, 0.281, granite);
  }
  if (top > 109) {
    p.box(w / 2, top - base - 2.37, 0.161, w - 0.16, 1.32, 0.299, 0xa59b8c);
    p.box(w / 2, top - base - 0.82, 0.322, w - 0.16, 0.456, 0.591, 0xcfc4ad);
  }
}

// The elevated glazed link over Broadway is part of the Hill mesh. Its
// seam lines should never run down to the roadway or into the tower above.
function bridge(f, p) {
  const { w, h, fine } = f,
    n = Math.round(w / 6.8),
    dx = w / n;
  p.box(w / 2, 0.08, 0.117, w - 0.08, 2.65, 0.206, 0x747d7a);
  p.box(w / 2, h - 1.26, 0.15, w - 0.08, 1.19, 0.269, steel);
  for (let i = 0; i < n; i++) {
    p.glass(dx * (i + 0.5), 2.84, 0.091, dx - 0.145, h - 4.15, 5);
    p.box(dx * i + 0.092, 2.64, 0.187, 0.175, h - 3.8, 0.29, frame);
  }
  if (fine) p.box(w / 2, 7.26, 0.147, w - 0.182, 0.173, 0.218, steel);
}

function hill(f, p) {
  const { w, h, base, fine, mobile, front, bearing } = f;
  if (w < 8.04) return;
  if (base >= 102) {
    if (w < 18) return;
    p.box(w / 2, 0.46, 0.073, w - 0.22, h - 0.94, 0.139, 0x657172);
    const n = Math.floor(w / 8.6);
    for (let i = 0; i < n; i++) p.box(((i + 0.5) * w) / n, 0.43, 0.134, 0.31, h - 0.85, 0.226, steel);
    return;
  }
  if (base > 25 && base < 27 && w > 100) {
    bridge(f, p);
    return;
  }
  const wing = !base && h < 27;
  if (wing) {
    ground(f, p, 16.26, Math.max(1, Math.round(w / 9.62)), -1, 0.918, steel);
    p.box(w / 2, 16.31, 0.154, w - 0.194, 3.69, 0.254, green);
    p.box(w / 2, h - 0.65, 0.236, w - 0.12, 0.52, 0.432, steel);
    if (w > 45) for (let i = 1; i < 4; i++) p.box((w * i) / 4, 16.38, 0.261, 0.27, 3.47, 0.129, steel);
    return;
  }
  const top = Math.min(base + h, 112);
  // The long face starts behind the low wing, even though the triangle
  // extends to grade. Keep all glazing and horizontal bands above that wing.
  const deep = !base && Math.abs(bearing - 227.6) < 0.2 && w > 180;
  // Broadway faces the crossing below the enclosed link. The central
  // doorway and threshold sit west of the fence break in the City linework.
  if (front) {
    ground(f, p, 14.61, 7, 3, 0.916, frame);
    p.box(w / 2, 9.03, 0.744, 22.38, 0.27, 1.46, 0x8cacaf);
    p.box(w / 2, 9.33, 1.464, 22.38, 0.16, 0.18, steel);
    p.box(w / 2, 9.58, 0.235, 22.1, 2.49, 0.38, 0x344d4e);
    p.sign(w / 2, 9.74, 0.45, 18.86, 2.21, "1  HAMPSHIRE", null, cream);
    for (const q of [-1, 1]) {
      p.box(w / 2 + q * 8.18, 9.61, 0.84, 0.109, 3.61, 0.117, steel, 0.346, -Math.PI / 2);
      p.box(w / 2 + q * 11.34, 0.26, 0.153, 1.28, 14.61, 0.249, granite);
    }
  }
  const low = front ? 14.66 : deep ? 20.96 : base + 0.45,
    high = top - 0.82;
  if (high - low < 8) return;
  const floors = Math.max(1, Math.round((high - low) / 14.96)),
    pitch = (high - low) / floors;
  const n = Math.max(1, Math.round(w / 6.49)),
    bay = (w - 0.43) / n;
  for (let j = 0; j < floors; j++) {
    const y = low - base + j * pitch;
    for (let i = 0; i < n; i++)
      p.glass(
        0.215 + bay * (i + 0.5),
        y + 0.2,
        0.11,
        bay - 0.138,
        pitch - 3.44,
        i % 12 === 1 || i % 12 === 10 ? 4 : 5,
      );
    p.box(w / 2, y + pitch - 3.15, 0.129, w - 0.21, 2.24, 0.231, green);
    if (j === 0 || j === floors - 1) p.box(w / 2, y + pitch - 2.54, 0.211, w - 0.18, 1.42, 0.263, 0xaebeba);
    p.box(w / 2, y + pitch - 0.882, 0.223, w - 0.19, 0.83, 0.384, 0x92afa5);
    if (fine && (!mobile || j < 3)) {
      p.box(w / 2, y + pitch - 3.26, 0.184, w - 0.2, 0.209, 0.312, steel);
      p.box(w / 2, y + pitch * 0.236, 0.176, w - 0.24, 0.161, 0.194, frame);
    }
  }
  for (let i = 0; i <= n; i++) {
    const large = i % 4 === 0 || i === n;
    p.box(
      0.215 + bay * i,
      low - base,
      large ? 0.257 : 0.159,
      large ? 0.395 : 0.141,
      high - low,
      large ? 0.317 : 0.183,
      large ? 0xacbdb9 : 0x738989,
    );
  }
  p.box(w / 2, high - base, 0.22, w - 0.08, 0.79, 0.386, steel);
}

// The West tower has a low projecting row of shops with a second,
// taller face behind. Number 350 is on the recessed face near that corner.
function watermark(f, p) {
  const { w, h, fine, mobile, base, bearing, front } = f;
  if (w < 7.89 || base > 234) return;
  const west = Math.abs(bearing - 287.9) < 1;
  const lobby = !base && west && Math.abs(w - 54.5) < 1;
  const shared = !base && bearing > 181 && bearing < 201 && w > 92;

  if (!base && !shared) {
    if (w < 9.3) return;
    const n = Math.max(1, Math.round(w / 9.17)),
      entry = lobby ? n - 2 : front ? 4 : -1;
    ground(f, p, 15.6, n, entry, front ? 0.874 : 0.928);
    p.box(w / 2, 15.63, 0.129, w - 0.12, 2.33, 0.224, 0xa39987);
    p.box(w / 2, 18.06, 0.246, w - 0.1, 0.53, 0.46, 0x817f76);
    if (lobby) {
      const x = 0.91 + ((entry + 0.5) * (w - 1.82)) / n;
      p.box(x, 9.473, 0.744, 16.72, 0.29, 1.45, 0xa2bbbc);
      p.box(x, 9.61, 1.48, 16.81, 0.22, 0.161, steel);
      p.box(x, 10.1, 0.14, 10.37, 3.6, 0.243, concrete);
      p.sign(x, 10.29, 0.295, 6.9, 3.19, "350", null, frame);
      for (const q of [-1, 1]) {
        p.box(x + q * 6.94, 0, 0.23, 1.72, 2.67, 0.39, 0x903e32);
        p.box(x + q * 6.94, 2.58, 0.234, 1.87, 0.23, 0.405, 0xb35540);
        p.box(x + q * 6.94, 2.81, 0.207, 1.63, 1.6, 0.327, 0x516636);
      }
    }
    if (front) {
      const width = (w - 1.82) / n;
      const blue = 0x224867;
      for (let j = 0; j < 4; j++) {
        const x = 0.91 + width * (1 + 2 * j),
          a = x - width + 0.31,
          b = x + width - 0.31;
        p.form(
          [
            [a, 11.31, 0.09],
            [a, 10.08, 1.52],
            [b, 10.08, 1.52],
            [b, 11.31, 0.09],
          ],
          0,
          blue,
        );
        p.box(x, 9.44, 1.486, b - a, 0.68, 0.14, blue);
        p.box(x, 9.48, 1.562, b - a - 0.024, 0.078, 0.064, cream);
      }
      p.box(w * 0.56, 11.81, 0.138, 22.2, 2.81, 0.244, blue);
      p.sign(w * 0.56, 11.88, 0.292, 20.84, 2.65, "CAFE  LUNA", null, cream);
    }
  }
  const top = Math.min(232.8, base + h) - 0.48,
    low = Math.max(shared ? 26.2 : 18.81, base);
  if (top <= low + 7) {
    if (base >= 232 && w > 80) p.glass(w / 2, 0.27, 0.082, w - 0.43, h - 0.55, 5);
    return;
  }
  const sheet = (bearing < 25 && w > 85) || lobby || (west && w > 69);
  const bottom = low - base,
    height = top - low,
    count = Math.max(1, Math.round(height / 9.76));
  const dy = height / count,
    n = Math.max(1, Math.round(w / (sheet ? 7.1 : 9.54))),
    dx = (w - 0.57) / n;
  for (let j = 0; j < count; j++) {
    const y = bottom + j * dy;
    const vision = sheet ? dy * 0.8 : dy * 0.732;
    for (let i = 0; i < n; i++) {
      const x = 0.285 + (i + 0.5) * dx;
      p.glass(x, y + 0.23, 0.105, dx - (sheet ? 0.19 : 1.24), vision, sheet && i % 4 === 0 ? 5 : 0);
      if (fine && ((!mobile && j < 8) || j < 3))
        p.box(x + dx * 0.148, y + 0.23, 0.162, 0.124, vision, 0.121, steel);
    }
    if (sheet)
      p.box(
        w / 2,
        y + vision + 0.281,
        0.106,
        w - 0.26,
        dy - vision - 0.351,
        0.166,
        j % 2 ? 0x658186 : 0x64797c,
      );
    p.box(w / 2, y + vision + 0.197, 0.156, w - 0.157, 0.247, 0.28, sheet ? steel : 0xb5ab9b);
  }
  for (let j = 0; j <= n; j++) {
    const major = sheet && (j === 0 || j === n || j % 4 === 0);
    if (sheet || (j > 0 && j < n))
      p.box(
        0.285 + j * dx,
        bottom,
        0.182,
        sheet ? (major ? 0.52 : 0.149) : 0.936,
        height,
        0.301,
        sheet ? (major ? concrete : steel) : concrete,
      );
  }
  if (lobby) {
    const x = w - 2.48,
      y = 19.09;
    p.box(x, y, 0.265, 4.19, 27.21, 0.494, 0x385261);
    const label = "WATERMARK";
    for (let i = 0; i < label.length; i++)
      p.sign(x, y + 23.85 - i * 2.846, 0.534, 3.55, 2.803, label[i], null, cream);
  }
}

// The survey records the outline but no height here. Balance Architects
// gives four floors at a 15-foot pitch. Fit the original corner turn and
// leave the party walls against 201 Broadway without glazing.
function thirty(f, p) {
  const { front, w, h, fine, bearing } = f;
  if (w < 42 || (!front && Math.abs(bearing - 114.3) > 1)) return;
  const n = front ? 13 : 9,
    step = (w - 0.66) / n;
  const ivory = 0xe5e1d9,
    charcoal = 0x283234;
  for (let j = 0; j < 4; j++) {
    const y = j * 15;
    for (let i = 0; i < n; i++) {
      const x = 0.33 + step * (i + 0.5);
      if (!j && front) continue;
      const kind = j && i % 4 !== 1 ? 5 : 1;
      p.glass(x, y + 0.65, 0.103, step - 0.217, 12.87, kind);
    }
    p.box(w / 2, y + 13.59, 0.124, w - 0.12, 0.916, 0.213, 0x597372);
    p.box(w / 2, y + 14.5, 0.207, w - 0.106, 0.498, 0.398, steel);
    if (fine) p.box(w / 2, y + 10.86, 0.17, w - 0.2, 0.136, 0.134, 0x9facac);
  }
  for (let j = 0; j <= n; j++) {
    const major = j === 0 || j === n || Math.abs(j - n / 2) === 1.5;
    const y = front ? 15.12 : 0.4;
    p.box(
      0.33 + j * step,
      y,
      major ? 0.213 : 0.123,
      major ? 0.53 : 0.193,
      h - y - 0.12,
      major ? 0.389 : 0.205,
      major ? steel : frame,
    );
  }
  if (!front) {
    for (let j = 0; j < 2; j++) p.box(w * (0.25 + 0.5 * j), 0.22, 0.15, w / 2 - 0.42, 3.41, 0.234, ivory);
    return;
  }
  // Lower left marble screen, recessed glass vestibule and tall number.
  const x = w / 2,
    a = 0.33 + step * 5;
  p.box(a / 2, 0.13, 0.168, a - 0.1, 13.65, 0.294, ivory);
  p.box(a / 2, 0.12, 0.177, a - 0.08, 1.341, 0.37, 0xb3b6b0);
  p.sign(a / 2, 6.714, 0.329, a - 3.16, 1.96, "KENDALL SQUARE", null, charcoal);
  p.sign(a / 2, 5.093, 0.329, a - 3.45, 1.74, "LIFE SCIENCE CENTER", null, charcoal);
  for (let i = 0; i < 3; i++) p.box((a * (1 + 2 * i)) / 6, 9.09, 0.326, a / 3 - 0.112, 4.49, 0.042, 0xdedcd6);
  for (const d of [-1, 1]) {
    p.box(x + d * step * 1.5, 0.21, 0.15, 0.83, 14.87, 0.267, ivory);
    p.box(x + d * 6.07, 0.376, 0.177, 0.174, 12.75, 0.207, steel);
  }
  p.glass(x, 0.44, 0.113, 14.67, 13.26, 3, 0.9);
  doors(p, x, 7.22, fine);
  p.box(x, 8.85, 0.753, 14.65, 0.312, 1.416, 0x9faeae);
  p.box(x, 9.29, 0.323, 7.27, 11.67, 0.536, charcoal);
  p.sign(x, 10.53, 0.631, 6.23, 6.17, "30", null, cream);
  for (let i = 8; i < n; i++) {
    const x = 0.33 + step * (i + 0.5);
    p.glass(x, 1.19, 0.122, step - 0.26, 11.97, 1);
    p.box(x, 2.23, 0.185, 0.147, 10.56, 0.173, frame);
    p.box(x, 0, 0.128, step - 0.043, 2.25, 0.196, ivory);
  }
}

// The separate walkway footprint coincides with the elevated span in
// the Hill Building model. Draw only its soffit and edge channel below
// that glazing. Preserve the walkway roof, display owner and City peak.
function underside(f, p) {
  const { w, front } = f;
  if (front && !f.roof?.length) return false;
  if (front)
    for (const tri of f.roof) {
      const outline = tri.map(([x, y]) => [
        (x - f.X) * f.u + (y - f.Y) * f.v,
        0,
        (x - f.X) * f.v - (y - f.Y) * f.u,
      ]);
      p.form(outline, 0, 0x939998, "plan");
    }
  p.box(w / 2, 0, 0, w, 1.1, 0.39, 0x697877);
  p.box(w / 2, 1.066, 0.025, w, 0.22, 0.492, 0x9caca6);
  return true;
}

export function corner(f, p) {
  if (f.row === 15504) return underside(f, p);
  if (f.row === 14502) broadway(f, p);
  if (f.row === 14384) hill(f, p);
  if (f.row === 17891) thirty(f, p);
  if (f.row === 16857) watermark(f, p);
  return true;
}
