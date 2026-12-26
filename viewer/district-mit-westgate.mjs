// Hugh Stubbins' two river towers look similar at a distance but have
// different corners. W84's short spans are chamfered windows. W85's are
// solid returns where the wings of a cross meet.
const cream = 0xd9cfba,
  gray = 0xb5b0a3,
  dark = 0x303637,
  spandrel = 0x545354;
const red = 0xaa604b,
  gardenBrick = 0xaa6450,
  brick = 0xb26f54,
  edge = 0xede6d2,
  aluminum = 0xd0cec0;
const apartment = {
  blank: true,
  kind: "concrete",
  use: "residential",
  tone: cream,
  roof: 0x85847b,
};
function garden(id, side, bearing) {
  return { ...apartment, id, name: "Westgate • " + side, kind: "brick", tone: gardenBrick, roof: 0x949189, floors: 3, bearing };
}
export const westgateStudies = {
  3474: {
    ...apartment,
    id: "747-8",
    name: "Tang Hall",
    bearing: 66,
    frontWidth: 53,
    floors: 24,
    crown: [221.8, 0xcfc4ac, "concrete"],
  },
  3478: {
    ...apartment,
    id: "747-6",
    name: "Westgate • tower",
    bearing: 156,
    frontWidth: 55.9,
    floors: 16,
    crown: [150.9, brick, "brick"],
  },
  15775: garden("747-3", "east garden apartments", 65),
  15776: garden("747-2", "Vassar east", 336),
  16562: garden("747-4", "Vassar west", 336),
  16563: garden("747-5", "Audrey Street", 245),
};
const near = (f) => f.dist < (f.mobile ? 167 : 295);

// Glass wall and piers under the two tower shafts. Keep the City's
// ground-level solid and indicate the recessed sides by their deep shade.
function lobby(f, p, height, tang) {
  const { w, front } = f,
    x = w / 2,
    span = tang ? w * 0.488 : w * 0.575;
  p.box(x, -0.08, 0.09, w, height + 0.09, 0.19, 0x403e38);
  if (w < 26) return;
  p.box(x, height - 0.32, 0.59, w, 0.4, 1.3, 0xb0a590);
  p.glass(x, 0.22, 0.25, span, height - 0.63, 1, 0.29);
  for (const s of [-1, 1]) {
    const a = x + s * (span / 2 + 1.31);
    p.box(a, -0.08, 1.08, 2.84, height + 0.24, 2.31, cream);
    p.box(a, -0.08, 1.12, 2.99, 0.8, 2.44, gray);
    if (!near(f)) continue;
    p.box(x + s * (span / 2 + 0.18), height - 0.95, 1.28, 2.91, 0.45, 1.9, 0xbfb39c);
    p.box(x + s * span * 0.34, 0.24, 0.38, 0.22, height - 0.55, 0.44, dark);
    p.box(x + s * span * 0.17, 0.24, 0.38, 0.21, height - 0.55, 0.44, dark);
    p.glass(x + s * w * 0.426, 0.65, 0.25, w * 0.103, height - 1.55, 1, 0.19);
  }
  p.box(x, 7.55, 0.32, span, 0.26, 0.47, dark);
  if (front) {
    const d = span * 0.17;
    for (const s of [-1, 1]) {
      p.glass(x + s * d * 0.5, 0.39, 0.47, d - 0.23, 7.08, 3, 0.87);
      p.box(x + s * 0.39, 2.51, 0.72, 0.1, 2.31, 0.23, aluminum);
    }
    p.box(x, 0.12, 0.55, 0.22, 7.48, 0.31, dark);
    p.box(x, 0.1, 0.57, 2 * d, 0.34, 0.39, dark);
    p.box(x, 0.02, 1.52, span + 0.82, 0.22, 3.14, 0xb1a897);
  }
}

// W84. The two solid uprights line up with the ground-level piers.
// The wider center ribbon has paired operable lights between large panes.
function tang(f, p) {
  const { w, h } = f;
  if (h < 195 || w < 14) return true;
  const chamfer = w < 20;
  const story = (h - 14.9) / 23;
  const bands = chamfer
    ? [[0.5, 0.996, 4]]
    : [
        [0.093, 0.184, 3],
        [0.5, 0.488, 8],
        [0.907, 0.184, 3],
      ];
  lobby(f, p, 10.86, true);
  p.box(w / 2, h - 0.44, 0.34, w + 0.09, 0.47, 0.79, gray);
  if (!chamfer)
    for (const x of [w * 0.218, w * 0.782]) {
      p.box(x, 10.85, 0.19, w * 0.054, h - 11.37, 0.51, 0xded3bd);
    }
  const detail = near(f);
  for (let j = 0; j < 23; j++) {
    const y = 14.66 + j * story;
    const light = story * (chamfer ? 0.723 : 0.504);
    for (const [u, m, count] of bands) {
      const x = w * u,
        span = w * m;
      const sill = y + (chamfer ? -1.68 : 0);
      p.glass(x, sill, 0.24, span, light, 5, 0.18 + ((j * 7 + count * 37) % 23) / 34);
      p.box(x, sill + light - 0.04, 0.31, span + 0.055, 0.31, 0.64, dark);
      if (!detail) continue;
      p.box(x, sill - 0.38, 0.43, span + 0.05, 0.4, 0.95, dark);
      p.box(x, sill - 0.46, 0.61, span + 0.05, 0.14, 0.96, gray);
      if (chamfer) p.box(x, sill + light * 0.41, 0.32, span, 0.125, 0.28, dark);
      const pitch = span / count;
      for (let i = 1; i < count; i++) {
        const a = x - span / 2 + pitch * i;
        p.box(a, sill, 0.36, i % 3 ? 0.17 : 0.31, light, 0.31, dark);
      }
      if (chamfer) continue;
      for (let v = 1; v < count; v += 2) {
        const l = x - span / 2 + (span * v) / (count === 3 ? 2 : count);
        p.box(l, sill - 1.42, 0.18, 1.84, 0.94, 0.37, 0x8c8474);
        if (f.fine && j < 7) p.box(l, sill - 1.11, 0.38, 1.69, 0.11, 0.1, 0x5a5a51);
      }
    }
  }
  return true;
}

// W85. Set the concrete end walls against deep, uninterrupted window
// strips and warm brick infill. Only the two short returns at each
// inside corner are blind.
function tower(f, p) {
  const { w, h } = f;
  if (h < 132 || w < 11) return true;
  const full = w > 33;
  p.box(w * 0.5, h - 0.51, 0.24, w + 0.06, 0.54, 0.58, 0x686462);
  if (!full) {
    f.tone = 0xaaa090;
    p.box(w * 0.07, 0.04, 0.44, 0.82, h - 0.62, 1.07, 0xc7bca5);
    p.box(w * 0.93, 0.04, 0.44, 0.82, h - 0.62, 1.07, 0xc7bca5);
    if (near(f))
      for (let j = 0; j < 15; j++) {
        const y = 11.74 + (j * (h - 15.5)) / 15;
        p.box(w * 0.5, y, 0.067, w, 0.081, 0.15, 0x756e65);
      }
    return true;
  }
  f.kind = "brick";
  f.tone = 0xb1765c;
  const count = 6,
    pitch = (w - 0.77) / count,
    story = (h - 15.6) / 15;
  lobby(f, p, 11.68, false);
  for (let j = 0; j < 15; j++) {
    const base = 11.7 + story * j,
      sill = base + story * 0.378;
    const span = w - 0.6;
    p.glass(w * 0.5, sill, 0.215, span, story * 0.6, 0, 0.39 + ((j * 11) % 15) / 37);
    p.box(w * 0.5, base - 0.31, 0.48, w + 0.11, 0.55, 1.04, 0xb9b09b);
    p.box(w * 0.5, sill - 0.15, 0.37, span, 0.31, 0.86, dark);
    if (!near(f)) {
      for (const x of [w * 0.15, w * 0.5, w * 0.85]) p.box(x, sill, 0.34, 0.37, story * 0.59, 0.41, dark);
      continue;
    }
    for (let k = 0; k < count; k++) {
      const x = 0.48 + k * pitch;
      p.box(x, base + 0.15, 0.41, 0.35, story - 0.19, 0.54, spandrel);
      p.box(x + pitch * 0.28, sill, 0.31, 0.21, story * 0.59, 0.31, dark);
      if ((j * 5 + k * 3) % 13 < 3) {
        const a = x + pitch * 0.143;
        p.box(a, sill, 0.35, pitch * 0.225, 1.59, 0.91, 0xcdcac1);
        p.box(a, sill + 0.27, 0.83, pitch * 0.193, 0.97, 0.12, 0x746f66);
      }
    }
    p.box(w * 0.5, base + 0.51, 0.34, span, 0.12, 0.22, 0x80523d);
  }
  return true;
}

function balcony(f, p, x, y) {
  const width = 6.35;
  p.box(x, y - 0.43, 1.95, width, 0.5, 4.1, 0xa39788);
  p.box(x, y + 2.98, 3.98, width, 0.18, 0.22, edge);
  p.box(x, y + 0.18, 3.98, width, 0.12, 0.21, aluminum);
  for (const s of [-1, 1]) {
    p.box(x + s * 3.08, y, 3.98, 0.17, 3.11, 0.19, edge);
    p.box(x + s * 3.08, y + 2.98, 2.14, 0.15, 0.18, 3.76, edge);
  }
  if (!f.fine) return;
  for (let i = -5; i <= 5; i++) p.box(x + i * 0.52, y + 0.26, 3.98, 0.078, 2.81, 0.079, aluminum);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) p.box(x + s * 3.08, y + 0.1, 0.8 + i * 0.5, 0.078, 2.92, 0.078, aluminum);
}

// One stair serves two apartments on each landing. On the long wings
// three stair groups fill the wall. The Vassar wings have room for two.
function gardenWall(f, p) {
  const { w, h, front } = f;
  if (h < 25) return true;
  p.box(w / 2, h - 1.1, 0.86, w + 2.94, 1.14, 3.25, gray);
  p.box(w / 2, h - 0.27, 0.96, w + 3.1, 0.27, 3.29, 0x71675e);
  p.box(w / 2, 0.01, 0.16, w, 1.79, 0.49, 0x70665d);
  if (w < 44) {
    f.kind = "brick";
    f.tone = red;
    for (const x of [0.44, w - 0.44]) p.box(x, 0, 0.25, 0.88, h - 1, 0.68, gray);
    return true;
  }
  f.kind = "brick";
  f.tone = gardenBrick;
  const stairs = w > 144 ? 3 : 2,
    pitch = w / stairs,
    story = (h - 3.55) / 3;
  for (let i = 0; i < stairs; i++) {
    const core = (i + 0.5) * pitch;
    p.box(core, 1.76, 0.163, 9.72, h - 2.71, 0.36, gray);
    for (let j = 0; j < 3; j++) {
      const level = 2.13 + story * j;
      for (const s of [-1, 1]) {
        const x = core + s * pitch * 0.282,
          span = pitch * 0.397;
        for (const side of [-1, 1])
          p.box(x + side * span * 0.421, level, 0.17, span * 0.157, story, 0.38, spandrel);
        p.glass(x, level + 0.41 * story, 0.5, span - 0.42, story * 0.505, 0);
        p.box(x, level + 0.94 * story, 0.51, span + 0.08, 0.29, 0.32, dark);
        if (!near(f)) continue;
        for (const offset of [-0.397, -0.292, 0, 0.292, 0.397]) {
          p.box(
            x + span * offset,
            level + 0.411 * story,
            0.57,
            0.16,
            story * 0.531,
            0.23,
            Math.abs(offset) > 0.1 ? edge : dark,
          );
        }
        p.box(x, level + 0.37 * story, 0.54, span + 0.06, 0.23, 0.57, dark);
        p.box(x, level + 0.15, 0.36, span * 0.69, 0.2, 0.91, 0xc3b8a5);
      }
      if (j || !front) {
        p.glass(core, level + 0.22, 0.42, 7.27, story * 0.48, 0, 0.46);
        p.box(core, level + 0.22, 0.54, 0.3, story * 0.51, 0.35, edge);
      } else {
        p.box(core, 0, 0.29, 8.53, 8.35, 0.69, dark);
        p.glass(core, 0.43, 0.73, 7.54, 7.58, 3, 0.87);
        p.box(core, 0, 0.93, 0.18, 8.21, 0.43, dark);
        p.box(core, 8.08, 1.45, 8.7, 0.35, 3.01, edge);
        p.box(core, 0.02, 1.08, 8.41, 0.39, 2.35, 0xbfb6a5);
        for (const s of [-1, 1]) p.box(core + s * 0.41, 2.7, 1.01, 0.117, 2, 0.42, edge);
      }
      if (i) {
        const center = i * pitch;
        p.box(center, level, 0.36, 6.29, story, 0.75, dark);
        p.glass(center, level + 0.18, 0.78, 5.55, story * 0.79, 0, 0.46);
        if (j) balcony(f, p, center, level);
      }
    }
  }
  return true;
}

export function westgate(f, p) {
  if (f.row === 3474) return tang(f, p);
  if (f.row === 3478) return tower(f, p);
  return gardenWall(f, p);
}
