// Two twenty-first century towers at the east and west ends of this block.
// Both are City footprint extrusions. Keep any relief close to those walls.
import { doors } from "./district-kendall-labs.mjs";

const steel = 0xb5b9b6,
  graphite = 0x313b42,
  zinc = 0x828989,
  warm = 0xeed6a8;

function shopfront(f, p, bays, head, portal, warmFrame) {
  const { w, fine } = f;
  const width = (w - 1.13) / bays,
    matte = warmFrame ? 0x674738 : graphite;
  let door;
  for (let j = 0; j < bays; j++) {
    const x = 0.565 + width * (j + 0.5),
      entry = f.front && j === portal;
    const seed = Math.abs(j - portal) <= 1 ? 0.906 : j < 4 ? 0.403 : 0.618;
    p.glass(x, 0.58, 0.101, width - 0.189, 10.23, entry ? 3 : 2, seed);
    p.glass(x, 11.03, 0.101, width - 0.189, head - 11.39, 5);
    if (entry) {
      door = x;
      doors(p, x, Math.min(7.56, width - 0.56), fine);
    } else if (fine) p.box(x, 0.492, 0.143, 0.154, head - 0.853, 0.104, matte);
    if (fine) p.box(x, 10.825, 0.162, width - 0.121, 0.197, 0.171, steel);
  }
  for (let j = 0; j <= bays; j++) {
    const x = 0.565 + j * width;
    const heavy = j % 3 === 0 || j === bays;
    p.box(x, 0.27, 0.163, heavy ? 0.852 : 0.198, head - 0.398, 0.212, heavy ? matte : zinc);
    if (fine && heavy) p.box(x - 0.302, 0.53, 0.244, 0.088, head - 0.717, 0.155, steel);
  }
  p.box(w / 2, 0.274, 0.129, w - 0.135, 0.327, 0.22, zinc);
  p.box(w / 2, head - 0.397, 0.156, w - 0.153, 0.308, 0.236, graphite);
  return door;
}

function woodPortal(p, x, fine) {
  // Satin metal trim, dark projecting hood and a warm panelled soffit.
  for (const side of [-1, 1]) {
    const a = x + side * 8.37;
    p.box(a, 0.473, 0.183, 3.971, 20.114, 0.298, 0x805035);
    if (fine)
      for (let i = 0; i < 8; i++)
        p.box(a - 1.738 + i * 0.49, 0.498, 0.337, 0.389, 19.94, 0.073, i % 3 === 0 ? 0x98643e : 0xad7753);
    p.box(a + side * 1.726, 0.53, 0.316, 0.289, 20.178, 0.157, steel);
  }
  p.box(x, 10.42, 0.773, 20.837, 0.884, 1.47, 0x22282a);
  p.box(x, 11.308, 0.805, 21.117, 0.132, 1.525, zinc);
  p.box(x, 10.307, 0.77, 20.236, 0.111, 1.362, 0xb58756);
  p.sign(x, 8.617, 0.256, 9.452, 1.354, "88  AMES", null, 0xf6efdd);
  if (fine) {
    for (let i = -3; i <= 3; i++) p.box(x + i * 2.715, 10.256, 1.207, 0.482, 0.047, 0.294, warm);
    p.box(x, 17.474, 0.114, 12.76, 3.016, 0.145, 0x744535);
    for (let i = 0; i < 4; i++)
      p.box(x, 17.62 + i * 0.726, 0.196, 12.57, 0.615, 0.11, i % 2 ? 0xa5744f : 0x9c6847);
  }
}

export function proto(f, p, study) {
  const { w, h, fine, mobile } = f;
  if (w < 8) return true;
  const podium = 21.1;
  const n = Math.max(1, Math.round(w / 11.04)),
    bay = (w - 1.13) / n;
  const x = shopfront(f, p, n, podium, Math.floor(n * 0.462), true);
  if (x != null) woodPortal(p, x, fine);
  // Twenty apartment bands above the base, narrow hopper lights and
  // irregular groups of white vertical fins. The tower screen is separate.
  const levels = study.floors - 2,
    story = (238 - podium) / levels;
  const large = w > 48;
  const pair = (j) => large && j % 4 === 0;
  for (let k = 0; k < levels; k++) {
    const y = podium + story * k;
    const height = story * 0.741;
    for (let j = 0; j < n; j++) {
      const x = 0.565 + (j + 0.5) * bay;
      const span = bay - (pair(j) ? 1.627 : 0.354);
      p.glass(x, y + 0.62, 0.096, span, height, j % 4 === 3 ? 5 : 0);
      if (fine && k < (mobile ? 3 : 8)) {
        p.box(x - span * 0.194, y + 0.61, 0.132, 0.109, height, 0.105, graphite);
        p.box(x - span * 0.348, y + height * 0.258, 0.136, span * 0.305, 0.11, 0.103, graphite);
      }
    }
    p.box(w / 2, y + height + 0.735, 0.123, w - 0.307, story - height - 0.783, 0.197, 0x8e9696);
    if (fine) p.box(w / 2, y + 0.02, 0.157, w - 0.195, 0.422, 0.24, 0xcdcdca);
  }
  for (let j = 0; j <= n; j++) {
    const x = 0.565 + bay * j;
    const rib = pair(j) && j > 0 && j < n;
    p.box(x, podium, 0.17, rib ? 1.61 : 0.242, 238 - podium, 0.288, rib ? 0xdbdad1 : steel);
    if (rib && fine)
      for (const d of [-0.494, 0, 0.494]) p.box(x + d, podium, 0.364, 0.231, 238 - podium, 0.166, 0xe0ded8);
  }
  p.box(w / 2, 238.1, 0.103, w - 0.458, h - 238.719, 0.161, 0x9b9e9d);
  for (let j = 0; j <= n; j++) p.box(0.565 + j * bay, 238.19, 0.171, 0.187, h - 238.932, 0.173, zinc);
  p.box(w / 2, h - 0.602, 0.185, w - 0.146, 0.436, 0.216, steel);
  return true;
}

function terracotta(f, p, w, n, bay, high, low) {
  const height = high - low;
  const faces = [0x95503b, 0x9c533a, 0xb06445, 0x86432f];
  for (let j = 0; j < n; j++) {
    if (j % 3 === 1) continue;
    const x = 0.675 + (j + 0.276) * bay;
    const span = bay * 0.464;
    p.box(x, low, 0.231, span, height, 0.239, faces[j % 4]);
    if (f.fine) {
      for (let y = low + 2.948; y < high; y += 3.061) p.box(x, y, 0.36, span, 0.074, 0.078, 0x603324);
      p.box(x + span * 0.471, low, 0.317, 0.147, height, 0.259, 0xc2774e);
    }
  }
  for (let j = 0; j < 2; j++) {
    const y = low + ((j + 1) * height) / 2 - 2.78;
    p.box(w / 2, y, 0.24, w - 0.429, 2.748, 0.302, j ? 0x995035 : 0xa95a3c);
    if (f.fine) p.box(w / 2, y + 1.363, 0.411, w - 0.418, 0.083, 0.093, 0x674236);
  }
}

// Pickard Chilton's five interlocking bars. Vary the edge, depth and
// surface finish at the changes of volume without inventing cantilevers.
export function akamai(f, p, study) {
  const { w, h, fine, mobile, front, bearing } = f;
  if (w < 7) return true;
  const ground = 19.761;
  const n = Math.max(1, Math.round(w / 10.64)),
    bay = (w - 1.35) / n;
  const x = shopfront(f, p, n, ground, Math.floor(n / 2), false);
  const pitch = 12 + 8 / 12;
  const side = bearing > 194 && bearing < 218;
  const mechanical = bearing > 270 && w > 96;
  const levelCount = study.floors - 1;
  for (let i = 0; i < levelCount; i++) {
    const y = ground + pitch * i,
      band = i < 2 || i === 5 || i === 9 || i === 13;
    const face = (Math.floor((i + 2) / 4) + (side ? 1 : 0)) % 2;
    const vision = pitch - (band ? 3.19 : 2.16);
    for (let j = 0; j < n; j++) {
      const x = 0.675 + bay * (j + 0.5);
      p.glass(x, y + 0.148, 0.117, bay - 0.144, vision, face ? 5 : 1);
      if (fine && (!mobile || i < 3)) p.box(x, y + 0.113, 0.168, 0.089, vision, 0.131, graphite);
    }
    const color = face ? 0x485863 : 0x637482;
    p.box(w / 2, y + vision + 0.137, 0.082, w - 0.279, pitch - vision - 0.22, 0.141, color);
    if (band || fine) p.box(w / 2, y + vision, 0.14, w - 0.175, 0.186, 0.222, steel);
  }
  for (let j = 0; j <= n; j++) {
    const x = 0.675 + j * bay;
    p.box(x, ground, 0.179, 0.18, h - ground - 0.317, 0.177, zinc);
  }
  for (const k of [2, 6, 10, 14, 18]) {
    const y = ground + pitch * k;
    const depth = (k === 6 || k === 14) === side ? 0.782 : 1.107;
    p.box(w / 2, y - 1.04, depth * 0.51, w - 0.226, 0.963, depth, 0x647079);
    p.box(w / 2, y - 1.099, depth * 0.995, w - 0.276, 0.131, 0.084, warm);
  }
  if (f.front || side || (bearing > 109 && bearing < 143) || mechanical)
    terracotta(f, p, w, n, bay, ground + 2 * pitch - 0.113, ground);
  if (front) {
    p.box(x, 10.477, 0.828, 23.87, 0.691, 1.561, 0x3b4247);
    p.box(x, 10.378, 1.557, 23.643, 0.109, 0.117, warm);
    p.sign(x, 11.906, 0.257, 18.762, 2.589, "145 BROADWAY", null, 0xf5efdf);
  }
  return true;
}
