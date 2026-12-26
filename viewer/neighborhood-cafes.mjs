// Prospect on both sides of Broadway. The restaurant turns a chamfer.
// The smaller dining room and the grocery present different faces to
// pedestrians on the sidewalk and people approaching across the lots.
import { arc, archTrim } from "./district-stonework.mjs";
import { cornice } from "./district-frontage.mjs";
import { doorway } from "./neighborhood-market.mjs";
import { onGround, planter } from "./neighborhood-joinery.mjs";
import { cafeTable } from "./neighborhood-patio.mjs";

const soot = 0x21201e,
  cream = 0xebe4d8,
  brass = 0xc9a156,
  sandstone = 0xc0b19c;

function dining(f, p) {
  const { w, h, front, bearing } = f,
    m = w / 2;
  const cap = 0xa89885;
  cornice(f, p, cap, 1.08);
  const clipped = bearing > 340,
    end = bearing < 32;
  if (!clipped && !front && !end) return;
  p.box(m, 12.63, 0.12, w, 0.29, 0.46, cap);
  p.box(m, 12.44, 0.21, w, 0.14, 0.64, sandstone);
  const n = front ? 5 : end ? 2 : 1;
  const start = end ? 12.2 : 0,
    pitch = (w - start) / n;
  for (let j = 0; j < n; j++) {
    const x = start + pitch * (j + 0.5),
      width = pitch - 1.69;
    const door = front && j === 1;
    const s = x - pitch / 2;
    p.box(s + 0.045, 0.09, 0.169, 1.62, 12.71, 0.47, sandstone);
    p.box(s + 0.045, 12.14, 0.34, 1.93, 0.53, 0.61, cap);
    if (f.fine) {
      p.box(s + 0.045, 14.13, 0.25, 1.31, 0.65, 0.52, cap);
      p.box(s + 0.045, 12.51, 0.29, 2.11, 0.15, 0.89, sandstone);
      for (const a of [-1, 1]) {
        if (door) continue;
        const pos = x + a * width * 0.241;
        p.box(pos, 10.57, 0.216, 0.44, 0.921, 0.51, soot);
        p.column(pos, 10.61, 0.586, 0.459, 0.75, 0xffdb92);
        p.column(pos, 11.34, 0.586, 0.537, 0.122, brass);
        p.column(pos, 10.44, 0.586, 0.511, 0.174, brass);
      }
    }
    const head = 9.07;
    if (door) {
      doorway(f, p, x, 6.36, head, soot, brass);
      archTrim(p, x, 8.94, 0.517, width * 0.49, 2.76, 0.49, cap);
      archTrim(p, x, 8.94, 0.54, width * 0.49 - 0.51, 2.34, 0.195, sandstone);
      p.form(arc(x, 10.58, 3.51, 1.25, 27, 0, Math.PI * 2).slice(1), 0.492, soot);
      p.form(arc(x, 10.58, 3.34, 1.101, 27, 0, Math.PI * 2).slice(1), 0.504, cream);
      p.sign(x, 9.89, 0.531, 5.49, 1.31, "KOREANA", null, soot);
      for (const a of [-1, 1]) {
        p.glass(x + a * 4.83, 0.67, 0.312, 2.51, 8.31, 6, 0.862);
        if (f.fine) onGround(f, p, x + a * 4.91, 1.54, (q) => planter(q, 0, 0, 0, 1.83, 0x583d33));
      }
    } else {
      p.box(x, 0.02, 0.108, width + 0.09, 2.91, 0.263, 0x8a4f3d);
      p.box(x, 2.83, 0.229, width + 0.09, 0.192, 0.57, 0x563b34);
      p.glass(x, 2.98, 0.137, width, head - 2.98, 6, 0.862);
      p.box(x, head, 0.14, width + 0.05, 0.241, 0.469, soot);
      if (f.fine) {
        p.box(x, 7.92, 0.174, width, 0.114, 0.187, soot);
        p.box(x, 2.96, 0.174, 0.14, 6.02, 0.22, soot);
        // A few recessed courses in the brick apron.
        for (let k = 0; k < 7; k++) p.box(x, 0.58 + k * 0.332, 0.251, width, 0.029, 0.059, 0xc69478);
      }
    }
  }
  if (front) {
    p.apron(
      [
        [-0.12, 0.01],
        [w, 0.01],
        [w, 10.7],
        [-0.12, 10.7],
      ],
      0xe4dbce,
    );
    if (f.dist < 169) for (const x of [34.5, 44, 53.5]) cafeTable(f, p, x, 3.81, soot);
  } else if (clipped)
    p.apron(
      [
        [-0.05, 0],
        [w, 0],
        [w + 7, 7],
        [-7, 7],
      ],
      0xe4dbce,
    );
}

function vine(f, p, w, h) {
  // Vary the length of each pendant above the transom. The gaps leave
  // room for the yellow door and the visible panes on the right.
  const n = f.fine ? 35 : 12,
    step = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * step;
    const span = (1 - x / w) * 2.41 + 1.05 + Math.max(0, Math.cos(x * 2.55) * 1.71);
    const count = f.fine ? Math.ceil(span / 0.488) : 1;
    for (let k = 0; k < count; k++) {
      const y = h - (span * k) / count;
      const dye = [0x526334, 0x374f2a, 0x5e6d3c, 0x394525, 0x667049, 0x66362e][(j * 13 + k * 23) % 6];
      const z = 0.79 + 0.22 * Math.sin(16 * j + 21 * k);
      const a = x + 0.13 * Math.cos(j * 7 + k * 3);
      const r = step * 0.91,
        b = y - span / count;
      p.form(
        [
          [a - r, b + 0.18],
          [a - 0.82 * r, y + 0.36, 0.17],
          [a + 0.24 * r, y + 0.43, 0.28],
          [a + r, y - 0.04, 0.13],
          [a + 0.44 * r, b, 0.24],
          [a - 0.33 * r, b - 0.32, 0.12],
        ],
        z,
        dye,
      );
      if (f.fine) {
        const t = a + 0.21 * Math.sin(5 * k + 3 * j);
        p.form(
          [
            [t, b + 0.14],
            [t - 0.24, b + 0.47, 0.15],
            [t, b + 0.66, 0.19],
            [t + 0.18, b + 0.41],
          ],
          z + 0.23,
          (k + j) % 3 ? 0x657741 : 0x4d532a,
        );
      }
    }
  }
}
function cicada(f, p) {
  const { w, h } = f,
    x = w * 0.44,
    yellow = 0xca933f;
  if (!f.front) {
    if (f.bearing > 200 && f.bearing < 215 && f.fine) {
      // Suggest the planting motif on the dark siding without
      // reproducing the painted wall.
      for (let i = 0; i < 8; i++) {
        const k = 1.36 + i * 1.88,
          tall = 2.81 + 2.09 * (i % 3);
        p.box(k, 0.07, 0.121, 0.08, tall, 0.083, 0x406449);
        for (const a of [-1, 1])
          p.box(k + a * 0.44, tall * 0.55, 0.159, 0.55, 1.44, 0.08, 0x36553c, -a * 0.63);
        p.form(arc(k, tall, 0.54, 0.831, 9, 0, 2 * Math.PI).slice(1), 0.23, i % 2 ? 0xa46d74 : 0x834b43);
      }
    }
    return;
  }
  p.box(w / 2, 0, 0.018, w, h, 0.147, soot);
  onGround(f, p, x, 0, (q) => {
    doorway(f, q, 0, 3.7, 7.33, yellow, soot, 6, 0.651);
    q.box(0, 7.23, 0.175, 3.95, 3.13, 0.39, yellow);
    q.sign(0, 8.08, 0.391, 3.5, 1.22, "CICADA", null, soot);
  });
  for (const [a, b] of [
    [0.34, x - 2.11],
    [x + 2.11, w - 0.32],
  ]) {
    p.glass((a + b) / 2, 1.16, 0.137, b - a, 10.69, 6, 0.651);
    p.box((a + b) / 2, 0.03, 0.158, b - a, 1.13, 0.397, 0x333632);
  }
  p.box(w / 2, 11.64, 0.176, w, 0.83, 0.56, soot);
  p.box(0.68, 0.27, 0.51, 0.29, h - 0.21, 0.28, 0x3c4d2b);
  if (f.fine)
    for (let i = 0; i < 19; i++)
      p.box(
        1.02 + 0.19 * Math.cos(i * 4),
        1.18 + i * 0.53,
        0.82,
        0.71,
        1.13,
        0.539,
        i % 2 ? 0x495d36 : 0x384b2c,
        Math.sin(i) * 0.53,
      );
  vine(f, p, w, h);
  p.apron(
    [
      [0, 0],
      [w, 0],
      [w, 1.34],
      [0, 1.34],
    ],
    0xb5afa6,
  );
}

export function cafes(f, p) {
  switch (f.row) {
    case 15160:
      dining(f, p);
      return true;
    case 14673:
      cicada(f, p);
      return true;
    default:
      return false;
  }
}
