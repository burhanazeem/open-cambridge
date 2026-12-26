// One Kendall Square, the former Boston Woven Hose works. Keep the different
// ages of the brick offices, early concrete lofts and modern infill legible.
// The City's wall planes and existing roofs set the limits of each drawing.
import { doors } from "./district-kendall-labs.mjs";

export const mills = {
  14414: {
    id: "999-3814",
    name: "One Kendall Square · plaza lift",
    tone: 0x72807e,
    kind: "metal",
    floors: 2,
    use: "civic",
    bearing: 228.2,
    frontWidth: 11.3,
    blank: true,
  },
  14503: {
    id: "557-6",
    name: "One Kendall Square · 100",
    tone: 0xa44b32,
    kind: "brick",
    floors: 3,
    use: "office",
    bearing: 227.3,
    frontWidth: 56.3,
    groundInset: 14,
    upper: true,
    inset: 64,
    seams: true,
    blank: true,
  },
  17037: {
    id: "557-18",
    name: "One Kendall Square · 200",
    tone: 0x914333,
    kind: "brick",
    floors: 4,
    use: "lab",
    bearing: 200.8,
    frontWidth: 30.1,
    upper: true,
    inset: 64,
    seams: true,
    blank: true,
  },
  14456: {
    id: "557-8",
    landing: [23.68, 14, 3.72],
    name: "One Kendall Square · 300",
    tone: 0xc5bba5,
    kind: "concrete",
    floors: 5,
    use: "lab",
    bearing: 227.8,
    frontWidth: 62.6,
    section: true,
    upper: true,
    inset: 64,
    blank: true,
  },
  17155: {
    id: "557-19",
    name: "One Kendall Square · 400–500",
    tone: 0x9a9f9c,
    kind: "metal",
    floors: 4,
    use: "lab",
    bearing: 292.1,
    frontWidth: 38.6,
    blank: true,
  },
  14665: {
    id: "557-1",
    name: "One Kendall Square · 600",
    tone: 0xb2aa97,
    kind: "concrete",
    floors: 5,
    use: "lab",
    bearing: 292.3,
    frontWidth: 59.5,
    blank: true,
  },
  17036: {
    id: "557-17",
    name: "One Kendall Square · 650–700",
    tone: 0xc3b8a6,
    kind: "concrete",
    floors: 5,
    use: "lab",
    bearing: 292.3,
    frontWidth: 66.4,
    blank: true,
  },
  16899: {
    id: "557-16",
    name: "One Kendall Square · 1400",
    tone: 0xcfc6b7,
    kind: "concrete",
    floors: 5,
    use: "lab",
    bearing: 22.7,
    frontWidth: 257.1,
    blank: true,
  },
  14546: {
    id: "557-5",
    name: "360 Binney Street",
    tone: 0xd7ccb8,
    kind: "stone",
    floors: 8,
    use: "lab",
    bearing: 21.9,
    frontWidth: 36.7,
    blank: true,
    crown: [122.8, 0xa09d97, "metal"],
  },
};

const slate = 0x324347,
  patina = 0x426d65,
  stone = 0xd4c3a4,
  iron = 0x313537;
const shadow = 0x482e23,
  russet = 0x863b2c;

// The two brick towers have different widths and different spring lines.
// Do the upper louvres at the same absolute height on each face, including
// those that start above a lower roof.
function tower(f, p, square) {
  const { w, h, fine, mobile, base } = f,
    x = w / 2;
  const n = square ? 2 : 3,
    bay = (w - 1.6) / n;
  p.box(x, h - 0.94, 0.315, w, 0.8, 0.91, patina);
  p.box(x, h - 1.6, 0.29, w - 0.12, 0.59, 0.66, shadow);
  p.box(x, h - 2.23, 0.23, w - 0.16, 0.59, 0.48, stone);
  const count = Math.floor(w / 1.35);
  if (fine)
    for (let i = 0; i < count; i++) p.box(((i + 0.5) * w) / count, h - 2.67, 0.306, 0.56, 0.93, 0.41, russet);
  for (let i = 0; i < n; i++) {
    const px = 0.8 + (i + 0.5) * bay,
      width = bay - 1.05;
    p.box(px, h - 13.92, 0.064, width + 0.54, 9.78, 0.113, shadow);
    p.box(px, h - 13.7, 0.117, width, 9.37, 0.102, iron);
    if (fine && !mobile)
      for (let k = 0; k < 13; k++) p.box(px, h - 13.42 + k * 0.703, 0.201, width - 0.09, 0.23, 0.146, patina);
    p.box(px, h - 14.32, 0.185, bay - 0.28, 0.435, 0.338, stone);
    p.box(px, h - 4.12, 0.208, bay - 0.22, 0.39, 0.374, stone);
  }
  for (const side of [-1, 1]) {
    p.box(x + side * (x - 0.59), 0.12, 0.086, 1.095, h - 2.72, 0.167, russet);
    if (fine) p.box(x + side * (x - 0.66), h - 12.95, 0.158, 0.587, 8, 0.213, 0xa74c32);
  }
  for (let head = h - 18.36; head > 8; head -= 12.77) {
    if (head + base < 16.7) break;
    for (const s of [-1, 1]) {
      const width = Math.min(w * 0.199, 3.78),
        px = x + s * width * 0.738;
      p.glass(px, head - 7.35, 0.093, width, 7.35, 4);
      p.box(px, head - 7.74, 0.144, width + 0.62, 0.39, 0.285, stone);
      if (fine) {
        p.box(px, head - 3.75, 0.117, width, 0.148, 0.152, patina);
        p.box(px, head, 0.122, width + 0.56, 0.346, 0.241, shadow);
      }
    }
  }
}

// Low brick segmental arches, sash bars and a projecting, folded light
// shade above each street-level bay of Building 100.
function officeBay(f, p, x, y, w, h, shade, detail) {
  const sill = detail || f.dist < 270;
  if (detail) p.box(x, y - 0.1, 0.05, w + 0.344, h + 0.24, 0.093, shadow);
  p.glass(x, y, 0.11, w, h, 1);
  if (sill) p.box(x, y - 0.329, 0.165, w + 0.64, 0.339, 0.304, stone);
  if (detail) {
    const arc = (r) => {
      const pts = [];
      for (let i = -3; i <= 3; i++)
        pts.push([x + (i * (w * 0.5 + r * 0.55)) / 3, y + h + 0.08 + r * (1 - (i * i) / 9)]);
      return pts;
    };
    const lower = arc(0.475),
      upper = arc(1.073);
    p.form(lower, 0.118, 0x445152);
    p.form([...lower, ...upper.reverse()], 0.165, russet);
    p.box(x, y + h - 0.028, 0.155, w + 0.134, 0.121, 0.131, 0x614432);
    p.box(x, y + h * 0.57, 0.182, w, 0.162, 0.126, patina);
    p.box(x, y, 0.174, 0.116, h, 0.152, patina);
    if (!f.mobile) {
      for (const dx of [-0.493, 0.493]) p.box(x + dx * w, y, 0.139, 0.157, h, 0.18, stone);
      p.box(x, y + h * 0.77, 0.146, w, 0.092, 0.125, stone);
    }
  }
  if (!shade) return;
  const top = y + h + 0.65;
  p.box(x, top, 0.546, w + 0.76, 0.597, 1.092, 0xe6d3ae);
  p.box(x, top - 0.287, 1.071, w + 0.757, 0.32, 0.14, 0xc6ac89);
  if (detail) p.box(x, top + 0.589, 0.19, w + 0.88, 0.18, 0.4, patina);
}

// Trace the four sloping facets of each City tower cap. The dark folded
// seams run from eave to apex and remain on those same triangles.
function copper(f, p) {
  const eave = f.row === 14503 ? 64.7 : 79.9;
  const facets = f.roof.filter((tri) => tri.every((pt) => pt[2] > eave - 0.12));
  if (facets.length !== 4) return;
  for (const tri of facets) {
    const path = tri.map(([x, y, h]) => [
      (x - f.X) * f.u + (y - f.Y) * f.v,
      h + 0.052,
      (x - f.X) * f.v - (y - f.Y) * f.u,
    ]);
    p.form(path, 0, patina, "plan");
    if (!f.fine) continue;
    const [a, b, apex] = path.sort((l, r) => l[1] - r[1]);
    const n = f.row === 14503 ? 5 : 9;
    const at = (t) => a.map((v, j) => v + (b[j] - v) * t + (j === 1 ? 0.036 : 0));
    const top = [apex[0], apex[1] + 0.036, apex[2]];
    for (let i = 0; i < n; i++) p.form([at(i / n), at((i + 0.061) / n), top], 0, 0x2d4d4a, "plan");
  }
}

function brickWorks(f, p) {
  const { w, h, base, bearing, fine, mobile, front } = f;
  const office = f.row === 14503,
    roof = h + base;
  if (f.front && f.roof) copper(f, p);
  if (roof > 60 && h > 16 && w > 8 && w < 28) {
    tower(f, p, office);
    return;
  }
  // The small hipped addition on the courtyard side has lower bays.
  if (office && h < 10 && h > 9 && w > 11) {
    const n = Math.max(1, Math.round(w / 9.75)),
      pitch = (w - 1.16) / n;
    p.box(w / 2, h - 0.39, 0.171, w - 0.06, 0.341, 0.341, patina);
    p.box(w / 2, 0.29, 0.124, w - 0.17, 0.9, 0.223, 0x91857c);
    for (let i = 0; i < n; i++) {
      const x = 0.58 + (i + 0.5) * pitch,
        width = pitch - 1.58;
      p.glass(x, 1.34, 0.102, width, h - 2.2, 2, 0.423);
      p.box(x, 1.172, 0.157, width + 0.41, 0.203, 0.288, stone);
      if (fine) {
        p.box(x, h - 2.353, 0.149, width, 0.174, 0.148, patina);
        for (const s of [-1, 1]) p.box(x + s * 0.171 * width, 1.29, 0.162, 0.18, h - 2.18, 0.18, patina);
      }
    }
    return;
  }
  if (w < 10 || h < 11) return;
  // Party walls with the adjacent sheds. Above their roof, 200 has
  // one remaining band of factory lights visible from higher viewpoints.
  const shared = !office && bearing < 32 && w > 120;
  if (office && bearing < 35 && w > 34) return;
  const short = roof < 20,
    rise = short ? h : office ? 12.5 : roof < 40 ? 11.14 : 12.74;
  const n = Math.max(1, Math.round((w - 2.61) / (office ? 7.79 : 8.37)));
  const pitch = (w - 2.61) / n;
  p.box(w / 2, h - 0.67, 0.279, w - 0.1, 0.647, 0.692, patina);
  p.box(w / 2, h - 1.08, 0.205, w - 0.16, 0.41, 0.46, shadow);
  if (fine) {
    p.box(w / 2, h - 1.57, 0.186, w - 0.22, 0.47, 0.386, russet);
    if (!mobile)
      for (let i = 0; i < n * 3; i++)
        p.box(((i + 0.5) * w) / (n * 3), h - 2.02, 0.194, 0.615, 0.465, 0.391, 0x783729);
  }
  if (!shared && !base && !(front && office)) p.box(w / 2, 0.29, 0.127, w - 0.1, 1.04, 0.251, 0x857e73);
  for (let i = 0; i < n; i++) {
    const x = 1.305 + (i + 0.5) * pitch;
    if (fine && !mobile && w > 36 && i && i % 3 === 0)
      p.box(x - pitch / 2, 0.431, 0.078, 0.67, h - 2.557, 0.151, russet);
    for (let level = 0; level < (short ? 1 : office ? 3 : 4); level++) {
      const y = 2.397 + level * rise - base;
      if (y < 0.79 || y > h - 7.7 || (shared && y < 34)) continue;
      const high = Math.min(rise - 4, h - y - 2.95);
      if (front && !level && i === Math.floor(n / 2)) {
        const width = pitch - 0.81;
        p.glass(x, 0.55, 0.11, width, 10.32, 3, 0.77);
        doors(p, x, width - 0.24, fine, patina);
        p.box(x, 11.1, 0.609, width + 0.95, 0.6, 1.22, patina);
        if (office) p.sign(x, 8.68, 0.189, width - 0.5, 1.54, "100", null, 0xffedae);
        continue;
      }
      const detail = fine && (!mobile || level < 2);
      officeBay(
        f,
        p,
        x,
        y,
        Math.min(5.73, pitch - 0.98, pitch * 0.662),
        high,
        office && !base && !level && w > 34,
        detail,
      );
    }
  }
  if (front && !office) {
    // The City lawn fills the plaza. Meet walk polygon 736 square to
    // Hampshire Street after passing the old office ell and fence 302.
    // The two slabs share the diagonal joint and the walk covers the toe.
    p.apron([
      [7, 0],
      [23, 0],
      [23, 11],
      [21, 17],
      [21, 46.4],
      [9, 43.6],
      [9, 17],
      [7, 11],
    ]);
    p.apron([
      [9, 43.6],
      [21, 46.4],
      [-14.52, 116.52],
      [-25.27, 111.07],
    ]);
    p.box(w / 2, 9, 0.235, 6.243, 2.037, 0.426, patina);
    p.sign(w / 2, 9.16, 0.47, 5.41, 1.724, "200", null, 0xf1e2bd);
  }
}

// A white and red deli panel inside the concrete frame. The entrance and
// window lettering are original type, placed on the Hampshire Street end.
function deli(f, p, x, width, index) {
  const red = 0xba3e28,
    enamel = 0xefe6d4;
  const entry = index === 1;
  p.glass(x, entry ? 0.48 : 1.34, 0.119, width, entry ? 10.41 : 9.55, entry ? 7 : 6, 0.597);
  p.box(x, 0.413, 0.168, width + 0.17, entry ? 0.25 : 0.927, 0.302, slate);
  p.box(x, 8.31, 0.158, width + 0.13, 0.221, 0.219, slate);
  p.box(x, 10.77, 0.182, width + 0.14, 0.232, 0.236, slate);
  if (entry) doors(p, x, 6.61, f.fine, slate);
  else p.box(x, 1.23, 0.168, 0.206, 9.511, 0.199, slate);
  if (index < 3) {
    p.box(x, 11.1, 0.292, width + 0.28, 2.13, 0.593, enamel);
    p.box(x, 13.22, 0.333, width + 0.42, 0.143, 0.681, red);
    p.box(x, 11.07, 0.378, width + 0.33, 0.108, 0.794, red);
    if (index === 1) p.sign(x, 11.261, 0.613, width - 0.11, 1.84, "MAMALEH’S", null, red);
    if (index === 0 || index === 2)
      p.sign(x, 5.884, 0.214, width * 0.696, 1.25, index ? "DELICATESSEN" : "MAMALEH’S", null, 0xf15f3d);
  }
  if (f.fine) {
    for (const dx of [-0.473, 0.473]) p.box(x + dx * width, 1.27, 0.155, 0.11, 9.51, 0.187, slate);
    for (let i = -1; i <= 1; i++) p.box(x + (i * width) / 4, 8.53, 0.18, 0.158, 2.21, 0.177, slate);
    if (!entry) p.box(x, 1.34, 0.25, width + 0.15, 0.233, 0.32, enamel);
  }
}

function concreteWorks(f, p, study) {
  const { w, h, base, bearing, fine, mobile, row, front } = f;
  const street = row === 14456,
    binney = row === 16899,
    shed = row === 17155;
  const infill = (row === 17036 && h > 92) || (shed && h > 44);
  const service = street && h + base > 107;
  if (infill) {
    f.kind = "metal";
    f.tone = 0x9babb1;
  }
  if (shed && !infill) {
    f.kind = "concrete";
    f.tone = 0xc4bcb0;
  }
  if (w < 10 || h < 11 || base > 70) return;
  // 400–700 touch along the long seams on both sides. Where a shorter
  // shed meets the high concrete frame, only the upper bays are exposed.
  let from = 0;
  if (shed && w > 165) return;
  if (row === 14665 && w > 180) {
    if (bearing < 40) return;
    from = 34;
  }
  if (row === 17036 && w > 240 && bearing > 180) return;
  if (binney && bearing > 194 && w > 285) from = 41;
  const floors = service ? 7 : h + base < 38 ? 1 : h + base < 54 ? 4 : study.floors;
  const eave = Math.min(service ? 109 : street ? 73.5 : binney ? 64 : 78.5, h + base);
  const rise = (eave - 1.54) / floors;
  const n = Math.max(1, Math.round((w - 1.6) / (street ? 15.32 : binney ? 16 : 14.59)));
  const pitch = (w - 1.6) / n,
    width = pitch - (infill ? 0.79 : 1.68);
  const piers = street ? 0xd4c9ad : infill ? 0x76878c : 0xc8c0b3;
  const trim = street ? 0x435954 : infill ? 0x343f4a : 0x4a5051;
  const low = Math.max(0.39, from - base);
  p.box(w / 2, h - 0.727, 0.232, w - 0.09, 0.65, 0.485, trim);
  if (h > eave - base + 3) {
    p.box(w / 2, eave - base, 0.071, w - 0.121, h + base - eave - 0.756, 0.132, 0x888986);
    if (fine)
      for (let i = 0; i < n; i++)
        p.box(
          0.8 + (i + 0.5) * pitch,
          eave - base + 0.74,
          0.14,
          pitch - 1.49,
          h + base - eave - 2.31,
          0.112,
          0x5b6365,
        );
  }
  for (let i = 0; i <= n; i++) {
    const x = 0.8 + i * pitch;
    p.box(x, low, 0.127, infill ? 0.439 : 1.279, eave - base - low - 0.28, 0.227, piers);
    if (fine && !mobile && !infill)
      p.box(x - 0.443, low, 0.195, 0.124, eave - base - low - 0.3, 0.17, 0x938e84);
  }
  for (let level = 0; level < floors; level++) {
    const bottom = rise * level - base,
      end = bottom + rise;
    if (bottom < from - 0.1 || bottom < -0.1) continue;
    const y = bottom + (level ? 2.239 : 1.732),
      high = end - y - (infill ? 0.808 : 1.953);
    if (end > h + 0.01) continue;
    p.box(w / 2, end - 0.404, 0.146, w - 0.121, 0.352, 0.281, piers);
    if (fine) p.box(w / 2, end - 0.712, 0.135, w - 0.258, 0.173, 0.193, 0x706c64);
    for (let i = 0; i < n; i++) {
      const x = 0.8 + (i + 0.5) * pitch;
      if (street && front && !level) {
        deli(f, p, x, width, i);
        continue;
      }
      if (infill) p.box(x, bottom + 0.188, 0.075, width, 1.37, 0.129, 0x465a68);
      p.glass(x, y, 0.108, width, high, infill ? 5 : 1);
      if (!fine && (mobile || f.dist > 267)) continue;
      p.box(x, y - 0.26, 0.191, width + 0.45, 0.279, 0.368, trim);
      if (fine && (!mobile || level < 2)) {
        p.box(x, y + high * 0.697, 0.161, width, 0.155, 0.178, trim);
        const divisions = infill ? 3 : street ? 5 : 4;
        for (let j = 1; j < divisions; j++)
          p.box(x + width * (j / divisions - 0.5), y, 0.173, 0.138, high, 0.158, trim);
        if (street && !mobile) p.box(x, y + high * 0.854, 0.173, width, 0.086, 0.145, trim);
      }
    }
  }
}

// 360 Binney. Two almost continuous side walls flank the slightly taller,
// stepped glass entrance. Align the last band below the mechanical roof.
function binneyLab(f, p) {
  const { w, h, bearing, fine, mobile, front } = f;
  if (w < 12 || h < 110) return;
  const pivot = h > 145,
    lengthwise = w > 160;
  const n = lengthwise ? 14 : Math.max(1, Math.round(w / 15.9));
  const pitch = (w - 1.32) / n,
    lit = pitch - (pivot ? 0.434 : 1.29);
  const end = 122.1;
  for (let i = 0; i <= n; i++) {
    const x = 0.66 + i * pitch;
    p.box(x, 0.34, 0.116, pivot ? 0.322 : 1.213, end - 0.67, 0.217, pivot ? 0x526572 : 0xe1d8c5);
    if (fine && !mobile && !pivot) p.box(x - 0.47, 1.36, 0.124, 0.154, end - 1.483, 0.23, 0xb5aea3);
  }
  for (let level = 0; level < 8; level++) {
    const y = level ? 17.33 + (level - 1) * 14.87 : 0.509;
    const top = level ? y + 14.87 : 17.33;
    const sill = pivot ? 0.62 : level ? 2.53 : 1.382;
    const height = top - y - sill - (pivot ? 0.657 : 2.059);
    p.box(w / 2, top - 1.08, 0.14, w - 0.016, 0.873, 0.259, pivot ? 0x4a5863 : 0xc3baa8);
    if (fine) p.box(w / 2, top - 1.275, 0.137, w - 0.119, 0.187, 0.254, 0x8a8f91);
    for (let i = 0; i < n; i++) {
      const x = 0.66 + (i + 0.5) * pitch;
      p.glass(x, y + sill, 0.119, lit, height, 5);
      if (fine || pivot) {
        const bays = pivot ? 3 : 4;
        for (let j = 1; j < bays; j++)
          p.box(x + (j / bays - 0.5) * lit, y + sill, 0.159, 0.137, height, 0.152, slate);
        if (!mobile) p.box(x, y + sill + height * 0.762, 0.161, lit, 0.135, 0.168, slate);
      }
    }
  }
  p.box(w / 2, end, 0.105, w - 0.084, h - end - 0.129, 0.204, pivot ? 0x71818c : 0xccc4b6);
  if (fine && !mobile)
    for (let i = 0; i < n; i++)
      p.box(0.66 + i * pitch, end + 0.5, 0.198, 0.172, h - end - 1.286, 0.17, 0x8c9496);
  if (lengthwise && bearing < 180) p.sign(w - 27, end + 3.45, 0.291, 37, 8.504, "AMGEN", null, 0x095d9b);
  if (front) p.sign(w / 2, 10.6, 0.315, 17, 2.288, "360  BINNEY", 0x39617a, 0xe7efef);
}

// The only small mapped structure beside the deli. Keep the surveyed
// footprint in place and the access path west of the existing low wall.
function lift(f, p) {
  const { w, h, front } = f,
    x = w / 2;
  p.box(x, h - 0.68, 0.195, w - 0.05, 0.617, 0.395, slate);
  p.box(x, 0.29, 0.164, w - 0.05, 0.672, 0.298, 0x77746c);
  if (w < 7) return;
  if (front) {
    p.apron([
      [x - 4.5, 0],
      [x + 4.5, 0],
      [x + 4.5, 41.8],
      [x - 4.5, 41.8],
    ]);
    p.box(x, 0.319, 0.127, 6.81, 8.48, 0.233, iron);
    for (const s of [-1, 1]) p.box(x + s * 1.436, 0.47, 0.188, 2.836, 7.83, 0.158, 0xa7b2b0);
    p.box(x, 9, 0.54, 8.41, 0.388, 1.042, slate);
    p.box(x + 3.77, 3.49, 0.169, 0.449, 1.26, 0.163, iron);
    p.box(x + 3.77, 4.13, 0.238, 0.254, 0.24, 0.11, 0xf6d995);
  }
  const low = front ? 10.55 : 1.63,
    high = h - 2.65 - low;
  p.glass(x, low, 0.104, w - 1.73, high, 4);
  p.box(x, low, 0.149, 0.284, high, 0.161, slate);
  for (const dx of [-1, 1])
    p.box(x + dx * (x - 0.78), low - 0.29, 0.191, 0.43, high + 0.652, 0.243, 0xb6b9b2);
  for (let y = h - 5.87; y > low; y -= 4.25) p.box(x, y, 0.183, w - 1.62, 0.207, 0.21, slate);
}

export function works(f, p, study) {
  if (f.row === 14414) {
    lift(f, p);
    return true;
  }
  if (f.row === 14503 || f.row === 17037) brickWorks(f, p);
  else if (f.row === 14546) binneyLab(f, p);
  else concreteWorks(f, p, study);
  return true;
}
