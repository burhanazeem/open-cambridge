// Eight homes reached from one short drive off Mass Ave. Widths, party
// walls and direction of the stepped entrance change partway down the run.
// Keep each upper wall with its own lower polygon and picking ID.
import { pivot } from "./neighborhood-joinery.mjs";
import { doubleHung, panelDoor } from "./neighborhood-porch.mjs";
import { rail } from "./district-stonework.mjs";

const siding = 0xcac3af,
  fascia = 0x665c4d,
  pale = 0xdcd6c7,
  slate = 0x474745;
// Left and right upstairs edges, first upper wall plane, back wall, ridge.
const upper = {
  18058: [-0.57, 19.48, -7.19, -34.86, -17.33],
  18056: [-0.52, 19.23, -7.19, -34.62, -17.25],
  18057: [-0.23, 19.66, -7.23, -34.84, -17.19],
  18063: [0.14, 18.19, -7.04, -34.01, -17.36],
  18062: [-5.31, 12.93, -7.09, -34.21, -17.25],
  18060: [-0.47, 16.82, -7.12, -34.29, -17.26],
  18061: [-5.64, 11.93, -7.14, -34.25, -17.41],
  18059: [0.032, 17.92, -8.54, -34.21, -18.4],
};

function massing(f, p, study) {
  const [l, r, z, back, ridge] = upper[f.row];
  const peak = study.peak,
    w = r - l,
    x = (l + r) / 2,
    top = 35.84,
    y = f.h - 0.12;
  p.box(x, y, (z + back) / 2, w, top - y, z - back, siding);
  for (const d of [z, back]) {
    p.form(
      [
        [l - 0.07, top, d],
        [r + 0.07, top, d],
        [r + 0.07, peak, ridge],
        [l - 0.07, peak, ridge],
      ],
      0,
      slate,
      "plan",
    );
    const face = pivot(p, x, d, d === back ? Math.PI : 0);
    face.box(0, top - 0.48, 0.084, w + 0.19, 0.512, 0.32, fascia);
    for (const a of [-w * 0.224, w * 0.224])
      for (const b of [-1.45, 1.45]) {
        doubleHung(f, face, a + b, 30.71, 2.43, 3.97, fascia, pale);
        doubleHung(f, face, a + b, 21.07, 2.28, 4.43, fascia, pale);
      }
  }
  for (const a of [l, r]) {
    p.form(
      [
        [a, top, z],
        [a, top, back],
        [a, peak, ridge],
      ],
      0,
      siding,
      "side",
    );
    const q = pivot(p, a, 0, a === r ? Math.PI * 0.5 : -Math.PI * 0.5);
    const t = a === r ? -1 : 1;
    for (const d of [z, back]) rail(q, d * t, top, ridge * t, peak, 0.031, 0.449, 0.247, fascia);
    if ((f.row === 18059 && a === r) || (f.row === 18058 && a === l)) {
      q.box(t * ridge, y, 0.07, 0.169, peak - y - 0.5, 0.31, fascia);
      doubleHung(f, q, t * (ridge + 3.65), 26.31, 2.38, 3.71, fascia, pale);
      doubleHung(f, q, t * (back + 3.92), 23.53, 2.62, 4.96, fascia, pale);
    }
  }
}

function garage(f, p, x, w) {
  const width = Math.min(w - 1.41, 10.25);
  p.box(x, 0.147, 0.042, width + 0.79, 8.74, 0.19, fascia);
  p.box(x, 0.24, 0.143, width, 8.18, 0.111, 0x605951);
  if (f.fine) for (let j = 0; j < 6; j++) p.box(x, 0.48 + j * 1.32, 0.218, width, 0.08, 0.084, slate);
  p.box(x, 8.61, 0.183, width + 0.87, 0.462, 0.41, 0x867968);
  for (const s of [-1, 1]) doubleHung(f, p, x + s * 1.67, 12.23, 2.47, 3.71, fascia, pale);
}

function entry(f, p, x, w) {
  panelDoor(f, p, x, 0.53, 3.19, 7.19, 0x625a4c, fascia);
  p.box(x, 0.076, 0.63, w - 0.14, 0.48, 1.52, 0x887f71);
  p.box(x, 8.721, 0.945, w + 0.19, 0.34, 1.95, fascia);
  if (f.fine) {
    p.box(x - 1.64, 7.15, 0.61, 0.459, 0.632, 0.32, 0xeadaad);
    p.box(x, 8.97, 0.932, w + 0.247, 0.193, 2.09, slate);
  }
  doubleHung(f, p, x, 11.49, 2.34, 4.04, fascia, pale);
}

export function mews(f, p, study) {
  if (!upper[f.row]) return false;
  const { w, h, bearing, front } = f;
  const driveway = bearing > 313 && bearing < 325;
  if (front) massing(f, p, study);
  if (driveway) {
    if (front && f.row === 18059) {
      garage(f, p, 5.74, 11.38);
      entry(f, p, 14.06, 5.72);
    } else if (front) garage(f, p, w / 2, w);
    else if (w > 5) entry(f, p, w / 2, w);
    p.apron(
      [
        [0, 0],
        [w, 0],
        [w, 16.84],
        [0, 16.84],
      ],
      0xd6cebc,
    );
    p.box(w / 2, h - 0.43, 0.136, w, 0.46, 0.58, fascia);
  } else if (Math.abs(bearing - 140) < 5 && w > 6) {
    for (const y of [4.33, 12.11]) doubleHung(f, p, w * 0.5, y, 3.37, 4.42, fascia, pale);
  } else if (
    (f.row === 18059 && Math.abs(bearing - 230) < 3) ||
    (f.row === 18058 && Math.abs(bearing - 51) < 3)
  ) {
    if (w > 9.5) doubleHung(f, p, w * 0.57, 8.32, 2.51, 4.19, fascia, pale);
    p.box(0.11, 0.27, 0.139, 0.29, h - 0.258, 0.345, fascia);
  }
  return true;
}
