// MIT’s west approach to the station. The wall runs stop at setbacks so
// each gallery, office band and mechanical screen can have its own section.
const aluminum = 0xa6a7a1,
  umber = 0x4a433c,
  anthracite = 0x313a3f,
  pale = 0xddd7c6;

// Double glass leaves inside an existing glazed bay. Thin pull plates and
// split rails are only worth drawing within the pedestrian detail radius.
export function doors(p, x, w, fine, frame = anthracite) {
  p.box(x, 0.362, 0.176, w + 0.3, 0.331, 0.279, frame);
  p.box(x, 8.02, 0.183, w + 0.156, 0.312, 0.169, frame);
  for (const j of [-1, 0, 1]) p.box(x + j * w * 0.5, 0.604, 0.168, 0.174, 7.578, 0.186, frame);
  if (fine) {
    for (const j of [-1, 1]) {
      p.box(x + j * 0.304, 3.005, 0.306, 0.107, 1.824, 0.082, aluminum);
      p.box(x + j * w * 0.25, 0.674, 0.222, w * 0.5 - 0.174, 0.36, 0.092, aluminum);
    }
    p.box(x, 7.93, 0.243, w - 0.089, 0.087, 0.079, aluminum);
  }
}

// Concrete piers and dark inset glazing across E19 and the lower E18 wing.
// Keep the tall service slots solid, especially at the east return.
export function industrial(f, p, study) {
  const { w, fine, mobile } = f;
  const older = f.row === 17023,
    front = older && f.front;
  const h = older ? f.h : Math.min(f.h, 74);
  if (w < 12 || h < 24 || h > 90) return true;
  // E18 meets E17 along the south of its footprint. Its mechanical level
  // starts above the sixth band, below the highest edge of the east wall.
  if (!older && (w < 15 || h < 30 || Math.abs(f.bearing - 185.5) < 1)) return true;
  const n = Math.max(1, Math.round(w / (older ? 16 : 14.63)));
  const bay = (w - 2.62) / n;
  const slab = older ? 0xc6bbac : 0xb4ab9f;
  if (front) {
    const width = (w - bay) * 0.5;
    for (const x of [width * 0.5, w - width * 0.5])
      p.box(x, 0.292, 0.135, width - 0.14, 2.22, 0.224, 0x958d83);
  } else p.box(w / 2, 0.292, 0.135, w - 0.14, 2.22, 0.224, 0x958d83);
  p.box(w / 2, h - 1.87, 0.192, w - 0.17, 0.659, 0.311, slab);
  for (let j = 0; j <= n; j++) {
    const x = 1.31 + bay * j;
    p.box(x, 0.393, 0.096, j === 0 || j === n ? 1.873 : 1.246, h - 0.802, 0.174, slab);
    if (fine && !mobile) p.box(x - 0.469, 2.47, 0.195, 0.116, h - 4.396, 0.112, 0x9e9387);
  }
  const first = 13.49,
    step = (h - first - 1.56) / (study.floors - 1);
  for (let level = 0; level < study.floors; level++) {
    const top = first + level * step;
    const low = level ? top - step + 2.138 : 2.61;
    const high = top - low - 1.24;
    p.box(w / 2, top - 0.855, 0.134, w - 0.58, 0.761, 0.221, slab);
    if (fine) p.box(w / 2, low - 0.248, 0.119, w - 0.601, 0.255, 0.227, 0x908779);
    for (let i = 0; i < n; i++) {
      const x = 1.31 + (i + 0.5) * bay;
      const width = bay - 1.834;
      if (front && level === 0 && i === Math.floor(n / 2)) {
        p.glass(x, 0.54, 0.118, width, top - 1.43, 3, 0.812);
        doors(p, x, Math.min(width - 0.16, 7.2), fine, umber);
        p.box(x, 9.284, 0.413, width + 0.75, 1.809, 0.804, 0x494a49);
        p.box(x, 11.07, 0.761, width + 1.35, 0.308, 1.487, slab);
        p.sign(x, 9.453, 0.834, Math.min(width - 0.21, 9.82), 1.46, "400  MAIN", null, 0xf4ede0);
      } else {
        p.glass(x, low, 0.102, width, high, 1);
        if (fine && (!mobile || level < 3)) {
          for (const dx of [-width * 0.244, 0, width * 0.244])
            p.box(x + dx, low, 0.155, 0.121, high, 0.119, umber);
          p.box(x, low + high * 0.69, 0.148, width, 0.107, 0.11, umber);
        }
      }
    }
  }
  return true;
}

// The ground-floor gallery runs along Main. Vary pale uprights and amber
// exhibit cases behind narrow framing. No borrowed scientific artwork.
function gallery(f, p) {
  const { w, h, fine, front } = f;
  const n = Math.round(w / 9.78),
    bay = (w - 1.8) / n;
  const cases = [0x52a797, 0xf29e49, 0x6ba3cf, 0xc25482, 0xa179cc];
  const door = Math.max(1, Math.floor(n * 0.22));
  p.box(w / 2, 0.223, 0.144, w - 0.185, 0.586, 0.251, 0x948c82);
  p.box(w / 2, h - 1.12, 0.274, w - 0.225, 0.964, 0.48, pale);
  for (let i = 0; i < n; i++) {
    const x = 0.9 + (i + 0.5) * bay,
      entry = front && i === door;
    const width = bay - 0.23;
    p.glass(x, entry ? 0.573 : 0.84, 0.11, width, h - 2.16, entry ? 3 : 2, 0.788);
    p.box(x, 9.623, 0.176, width, 0.176, 0.147, aluminum);
    if (entry) {
      doors(p, x, Math.min(7, width - 0.37), fine, aluminum);
      p.box(x, 10.24, 0.695, 24.5, 0.376, 1.354, anthracite);
      p.box(x, 10.61, 0.191, 23.073, 2.393, 0.313, pale);
      p.sign(x, 10.83, 0.385, 21.97, 1.95, "KOCH INSTITUTE", null, 0x2b3132);
      p.sign(x + bay * 0.34, 5.684, 0.291, 1.75, 1.31, "76", 0x303736, 0xe9e7d9);
    } else if (i % 2 === 0 && fine) {
      p.box(x, 3.405, 0.148, 5.498, 4.631, 0.063, anthracite);
      p.box(x, 3.584, 0.193, 5.129, 4.25, 0.065, 0x202735);
      p.box(x - 0.984, 3.726, 0.23, 2.08, 0.101, 0.049, 0xe2ded7);
      // Original abstract shapes in the proportions of illuminated prints.
      const ring = (cx, cy, rx, ry, z, c) => {
        p.form(
          Array.from({ length: 12 }, (_, k) => {
            const t = (k * Math.PI) / 6;
            return [cx + Math.sin(t) * rx, cy + Math.cos(t) * ry];
          }),
          z,
          c,
        );
      };
      for (let j = 0; j < 7; j++) {
        const t = i + j * 3.74;
        const cx = x + Math.cos(t) * 1.52,
          cy = 5.97 + Math.sin(t * 2.11) * 1.02;
        const rx = 0.516 + 0.28 * Math.sin(j + i);
        const z = 0.245 + 0.012 * j;
        ring(cx, cy, rx, 0.492, z, cases[(i + j) % cases.length]);
        if (!f.mobile) ring(cx - 0.031, cy + 0.072, rx * 0.55, 0.334, z + 0.005, 0x273143);
      }
    }
    if (fine && !entry) p.box(x, 0.85, 0.162, 0.095, h - 2.27, 0.143, aluminum);
  }
  for (let i = 0; i <= n; i++) {
    const pier = i % 5 === 0 || i === n;
    p.box(0.9 + bay * i, 0.396, 0.151, pier ? 1.04 : 0.2, h - 0.856, 0.206, pier ? pale : aluminum);
  }
}

function lantern(f, p) {
  const { w, h, fine } = f,
    width = w - 1.62;
  const n = Math.min(8, Math.max(1, Math.round(h / 15.8))),
    step = (h - 1.67) / n;
  for (let i = 0; i < n; i++) {
    const y = 0.53 + i * step;
    p.glass(w / 2, y, 0.096, width, step - 0.69, 1, 0.128 + i * 0.107);
    p.box(w / 2, y + step - 0.69, 0.112, width, 0.533, 0.194, aluminum);
    if (fine && width > 8) {
      const a = Math.atan2(step * 0.425, width * 0.75),
        length = Math.hypot(step * 0.425, width * 0.75);
      for (let j = 0; j < 2; j++) {
        p.box(
          w / 2,
          y + (0.236 + j * 0.425) * step - 0.24,
          0.149,
          length,
          0.464,
          0.138,
          0x9b9f99,
          j ? a : -a,
        );
        p.box(w / 2, y + (0.336 + j * 0.425) * step, 0.14, length, 0.116, 0.11, pale, j ? a : -a);
      }
    }
  }
  for (let i = 0; i <= 4; i++)
    p.box(0.81 + i * width * 0.25, 0.375, 0.225, 0.133, h - 0.694, 0.133, aluminum);
}

function screen(f, p) {
  const { w, h, fine } = f;
  p.box(w / 2, 0.23, 0.067, w - 0.33, h - 0.47, 0.106, 0x626b6d);
  const n = Math.floor(w / 7.7);
  for (let i = 1; i < n; i++) p.box((w * i) / n, 0.32, 0.143, 0.152, h - 0.58, 0.151, aluminum);
  if (fine)
    for (let y = 0.59; y < h - 0.39; y += 0.85) p.box(w / 2, y, 0.183, w - 0.42, 0.135, 0.128, 0xa3a7a6);
}

export function koch(f, p) {
  const { w, h, base, fine, mobile, bearing } = f;
  if (w < 6) return true;
  if (base > 90) {
    if (w > 12) screen(f, p);
  } else if (!base && h < 16 && w > 45 && bearing < 7) gallery(f, p);
  else if (h > 88 && w < 26) lantern(f, p);
  else if (h > 52) {
    const north = bearing < 7;
    const ground = base ? 0 : 14.48;
    const end = Math.min(h - 1.22, north ? 106 : 114);
    const n = Math.max(1, Math.round(w / (north ? 10.2 : 14.8)));
    const pitch = (end - ground) / 6,
      bay = (w - 1.36) / n;
    const span = bay - (north ? 0.347 : 1.416);
    const panels = north ? 0x61747c : 0xb8b4a8;
    for (let k = 0; k < 6; k++) {
      const y = ground + pitch * k;
      const vision = pitch * (north ? 0.731 : 0.667);
      p.box(w / 2, y + vision + 0.12, 0.056, w - 0.28, pitch - vision - 0.18, 0.1, panels);
      p.box(w / 2, y + vision, 0.143, w - 0.229, 0.197, 0.262, aluminum);
      for (let i = 0; i < n; i++) {
        const x = 0.68 + bay * (i + 0.5);
        p.glass(x, y + 0.164, 0.129, span, vision - 0.18, north ? 5 : 1);
        if (fine && (!mobile || k < 3)) p.box(x, y + 0.171, 0.17, span, 0.129, 0.09, 0x909a9b);
      }
    }
    for (let i = 0; i <= n; i++) {
      const x = 0.68 + i * bay;
      const fin = i % 3 === 0 || i === n;
      p.box(x, ground + 0.136, 0.189, fin ? 0.584 : 0.203, end - ground, 0.228, fin ? pale : aluminum);
      if (fine && fin && ground + base >= 8)
        p.box(x, ground + 0.233, 0.53, 0.177, end - ground - 0.494, 0.572, pale);
      if (fine && i < n)
        p.box(x + bay * 0.5, ground + 0.163, 0.177, 0.118, end - ground - 0.276, 0.114, aluminum);
    }
    if (!base) {
      const door = Math.floor(n / 2);
      for (let i = 0; i < n; i++) {
        const x = 0.68 + (i + 0.5) * bay;
        p.glass(x, 0.732, 0.09, span, ground - 1.288, 2, 0.812);
        if (i === door && n > 4) doors(p, x, 6.67, fine);
      }
    }
    if (h > end + 4) {
      p.box(w / 2, end + 0.244, 0.075, w - 0.518, h - end - 0.416, 0.131, 0x808888);
      for (let y = end + 0.67; y < h - 0.55; y += 1.27)
        p.box(w / 2, y, 0.151, w - 0.665, 0.181, 0.142, aluminum);
    }
  }
  return true;
}

// The laboratory pair meets at the corner of Main and Ames. Explicit
// front widths keep the 415 and 75 entrances on their respective streets.
function broadLobby(f, p, stanley) {
  const { w, fine, front } = f;
  const height = 21.04,
    frame = stanley ? 0x464950 : aluminum;
  const n = Math.max(1, Math.round(w / 10.52));
  const bay = (w - 1.22) / n,
    door = Math.floor(n * 0.5);
  const center = 0.61 + (door + 0.5) * bay;
  p.box(w / 2, 0.274, 0.134, w - 0.19, 0.395, 0.223, 0xaba99d);
  for (let j = 0; j < n; j++) {
    const x = 0.61 + (j + 0.5) * bay;
    const entry = front && j === door;
    const lobby = front && Math.abs(j - door) <= 1;
    p.glass(x, 0.608, 0.096, bay - 0.19, 9.837, entry ? 3 : 2, lobby ? 0.889 : stanley ? 0.563 : 0.813);
    p.glass(x, 10.481, 0.097, bay - 0.19, height - 10.873, 5);
    p.box(x, 10.36, 0.142, bay, 0.182, 0.113, frame);
    if (!entry && fine) p.box(x, 0.686, 0.136, 0.124, height - 0.925, 0.101, frame);
    if (entry) doors(p, x, Math.min(7.69, bay - 0.27), fine, aluminum);
  }
  for (let j = 0; j <= n; j++) {
    const x = 0.61 + bay * j;
    p.box(x, 0.473, 0.146, 0.204, height - 0.486, 0.213, frame);
    if (j % 2 === 0) {
      if (stanley) p.box(x, 0.463, 0.246, 0.591, height - 0.519, 0.226, 0xa19384);
      else p.column(x, 0.499, 0.117, 0.565, height - 0.539, aluminum);
    }
  }
  p.box(w / 2, height - 0.526, 0.133, w - 0.31, 0.496, 0.21, frame);
  if (!front) return;
  if (stanley) {
    p.box(center, 10.982, 0.773, 22.764, 0.731, 1.493, 0x164365);
    p.box(center, 11.688, 0.803, 22.956, 0.193, 1.532, 0x276392);
    p.sign(center, 12.128, 0.217, 16.526, 2.115, "75  AMES", null, 0xeff5ee);
  } else {
    p.box(center, 10.157, 0.464, 34.482, 1.917, 0.822, 0x424e53);
    p.box(center, 12.073, 0.727, 34.87, 0.321, 1.367, aluminum);
    p.sign(center, 10.316, 0.915, 32.979, 1.728, "RICHARD N. MERKIN BUILDING", null, 0xf3eee5);
    p.sign(center, 8.548, 0.241, 7.735, 1.302, "415 MAIN", null, 0xf3eee5);
    if (fine)
      for (let i = 0; i < 6; i++) p.box(center, 13.515 + i * 0.721, 0.277, 33.702, 0.172, 0.348, aluminum);
  }
}

function garage(f, p) {
  const { w, h } = f;
  const level = (h - 2.6) / 5;
  for (let i = 0; i < 5; i++) {
    p.glass(w / 2, 1.424 + i * level, 0.076, w - 1.37, level * 0.511, 4);
    p.box(w / 2, level * (i + 0.68), 0.131, w - 0.26, 0.761, 0.256, aluminum);
  }
  const n = Math.max(1, Math.round(w / 19));
  for (let j = 0; j <= n; j++)
    p.box(0.654 + ((w - 1.308) * j) / n, 0.34, 0.17, 1.17, h - 0.923, 0.266, 0xc3c1b9);
}

function broadOffice(f, p, stanley) {
  const { w, h, base, fine, mobile, front, bearing } = f;
  const limit = stanley ? 214.68 : 115.51,
    pitch = (limit - 21.04) / (stanley ? 11 : 6);
  // The broad masonry frame faces Ames. Toward Broadway the return
  // continues in glass. Merkin's white precast is also used in the court.
  const corner = stanley && bearing > 114 && bearing < 125 && !front;
  const wrap = corner || front || (!stanley && bearing > 86 && bearing < 101);
  const n = Math.max(1, Math.round(w / (wrap ? 10.937 : 15.82)));
  const bay = (w - 1.18) / n;
  const terra = [0x8e503a, 0x9d5941, 0x884732, 0xa25a41];
  for (let k = 0; k < (stanley ? 11 : 6); k++) {
    const y = 21.04 - base + k * pitch;
    if (y < -0.1 || y + pitch > h + 0.12) continue;
    const screen = front && stanley && k < 8;
    const glassPart = wrap && !screen;
    const height = pitch * (screen ? 0.7 : glassPart ? 0.804 : 0.633);
    const inset = screen ? 1.521 : glassPart ? 0.23 : 1.049;
    const top = y + pitch - 0.132;
    const color = screen ? terra[(k + 1) % 4] : glassPart ? 0x657a80 : 0xabadab;
    p.box(w / 2, y, 0.052, w - 0.193, pitch - height - 0.119, 0.098, color);
    for (let j = 0; j < n; j++) {
      const x = 0.59 + (j + 0.5) * bay;
      p.glass(x, top - height, 0.109, bay - inset, height, glassPart ? 5 : 1);
      if (screen && j > 0) {
        p.box(x - bay / 2, y, 0.19, 1.432, pitch, 0.367, terra[j % 4]);
        if (fine) p.box(x - bay / 2 + 0.535, y, 0.37, 0.183, pitch, 0.104, 0xc47753);
      }
      if (fine && (!mobile || k < 3))
        p.box(x, top - height, 0.15, 0.122, height, 0.143, glassPart ? aluminum : anthracite);
    }
    if (screen) {
      p.box(w / 2, y + 0.272, 0.193, w - 0.318, pitch - height - 0.641, 0.307, terra[k % 4]);
      if (fine) p.box(w / 2, top - height - 0.339, 0.287, w - 0.471, 0.281, 0.269, 0x7c4231);
    } else p.box(w / 2, top - height - 0.252, 0.161, w - 0.213, 0.276, 0.297, glassPart ? aluminum : pale);
  }
  if (wrap && fine)
    for (let j = 0; j <= n; j++) {
      const x = 0.59 + j * bay;
      const low = (front && stanley ? 21.04 + pitch * 8 : 21.04) - base;
      const height = Math.min(h, limit - base) - low;
      if (height > 0.25) p.box(x, low, 0.19, 0.162, height, 0.18, aluminum);
    }
  // A vented band at the top of the occupied research levels.
  const low = limit - base;
  if (h - low > 4 && low >= 0) {
    p.box(w / 2, low + 0.218, 0.069, w - 0.639, h - low - 0.581, 0.128, 0x828c8f);
    for (let y = low + 0.76; y < h - 0.37; y += fine ? 1.19 : 2.729)
      p.box(w / 2, y, 0.147, w - 0.681, 0.187, 0.138, aluminum);
  }
}

export function broad(f, p) {
  const stanley = f.row === 14180;
  if (f.w < 8.5 || f.base > 212) return true;
  if (stanley && f.h < 89 && !f.base) garage(f, p);
  else if (f.h > 52) {
    if (!f.base) broadLobby(f, p, stanley);
    broadOffice(f, p, stanley);
  }
  return true;
}

// At Whitaker the main glass bay meets a vertical stack of three round
// windows. The source here is an extrusion. Keep the apex within its wall.
function roundLight(p, cx, cy, fine) {
  const disk = (r, z, color) => {
    const sides = fine ? 32 : 16;
    p.form(
      Array.from({ length: sides }, (_, i) => {
        const a = (2 * Math.PI * i) / sides;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      }),
      z,
      color,
    );
  };
  disk(3.864, 0.117, 0x773c2c);
  disk(3.627, 0.141, 0xd5cbb5);
  disk(3.311, 0.175, 0x41494a);
  disk(3.057, 0.198, 0x55717c);
  if (fine) {
    const curve = Array.from({ length: 13 }, (_, j) => {
      const a = 0.672 + (1.91 * j) / 12;
      return [cx + 2.964 * Math.cos(a), cy + 2.964 * Math.sin(a)];
    });
    p.form(curve, 0.217, 0x819ba4);
    p.box(cx, cy - 3.089, 0.241, 0.111, 6.178, 0.089, ironwork);
    p.box(cx, cy - 0.052, 0.233, 6.117, 0.112, 0.075, ironwork);
  }
}
const ironwork = 0x3d4546;

function entrancePrism(f, p) {
  const { fine } = f;
  const cx = 34.6,
    width = 18.4;
  const edge = 90.3;
  p.box(cx, 0.329, 0.034, width + 1.21, edge - 0.329, 0.062, anthracite);
  // A metal-edged triangular transom against the last courses of brick.
  p.form(
    [
      [24.617, edge],
      [44.583, edge],
      [cx, 99.844],
    ],
    0.116,
    aluminum,
  );
  p.form(
    [
      [25.405, edge],
      [43.795, edge],
      [cx, 99.132],
    ],
    0.13,
    0x6e8992,
  );
  p.box(cx, edge, 0.21, 0.184, 8.917, 0.133, aluminum);
  for (let j = 0; j < 4; j++) {
    const x = cx + width * ((j + 0.5) / 4 - 0.5);
    for (let i = 0; i < 6; i++) p.glass(x, 15.664 + i * 12.391, 0.101, width / 4 - 0.146, 12.194, 5);
    p.box(x + width * 0.125, 15.237, 0.204, 0.178, 74.84, 0.21, aluminum);
  }
  for (const sign of [-1, 1]) p.box(cx + sign * width * 0.5, 0.323, 0.159, 0.623, 89.871, 0.264, aluminum);
  for (let j = 0; j < 7; j++) p.box(cx, 15.211 + 12.453 * j, 0.177, width + 0.534, 0.347, 0.227, aluminum);
  p.glass(cx, 0.667, 0.104, width - 0.67, 14.425, 3, 0.813);
  doors(p, cx, 8.228, fine, aluminum);
  p.box(cx, 10.085, 0.77, width + 0.893, 0.456, 1.432, aluminum);
  p.box(cx, 10.544, 0.812, width + 0.985, 0.263, 1.519, 0x73959e);
  if (fine) for (let i = -2; i <= 2; i++) p.box(cx + i * 4.087, 9.916, 0.771, 0.157, 0.171, 1.441, 0x465861);
  for (const y of [31.23, 45.95, 60.67]) roundLight(p, 15.519, y, fine);
}

export function whitaker(f, p) {
  const { w, h, fine, mobile, bearing, front } = f;
  if (front && Math.abs(w - 59.1) < 0.28 && h > 100) {
    entrancePrism(f, p);
    return true;
  }
  // The diagonal south-east wall coincides with the adjoining E23 solid.
  if (w < 24 || Math.abs(bearing - 157.7) < 2) return true;
  const n = Math.max(1, Math.round(w / 13.27)),
    bay = (w - 1.518) / n;
  const rowHeight = 14.117;
  const gallery = w > 182 && bearing > 175;
  const curb = 0x9e937e;
  for (let j = 0; j < n; j++) {
    const x = 0.759 + (j + 0.5) * bay;
    for (let k = 0; k < 6; k++) {
      const base = gallery && k === 0;
      const y = base ? 0.761 : k * rowHeight + 2.675;
      const width = bay * (base ? 0.969 : 0.676);
      const high = base ? 11.625 : 8.516;
      p.glass(x, y, 0.108, width, high, base ? 2 : 1, base ? 0.869 : null);
      if (fine && (!mobile || k < 3)) {
        p.box(x, y + high, 0.143, width + 0.333, 0.334, 0.229, pale);
        p.box(x, y, 0.174, 0.148, high, 0.137, ironwork);
      }
    }
  }
  if (gallery) for (let j = 0; j <= n; j++) p.column(0.759 + j * bay, 0.354, 0.079, 0.685, 12.894, 0xbcb5a5);
  p.box(w / 2, 12.92, 0.222, w - 0.381, 0.491, 0.386, curb);
  p.box(w / 2, 84.7, 0.194, w - 0.215, 0.786, 0.331, 0x753628);
  p.box(w / 2, 86.32, 0.134, w - 0.222, h - 87.655, 0.214, 0x906251);
  p.box(w / 2, h - 0.587, 0.152, w - 0.428, 0.464, 0.261, curb);
  if (fine) {
    const opening = Math.min(10.57, bay - 0.722);
    for (let j = 0; j < n; j++)
      p.box(0.759 + (j + 0.5) * bay, 90.132, 0.224, opening, 5.866, 0.129, 0x4d5151);
    for (let i = 0; i < 6; i++) p.box(w / 2, 90.31 + i * 1.072, 0.293, w - 0.898, 0.246, 0.159, 0x937162);
  }
  return true;
}
