// Brattle Street, from Mount Auburn to the Loeb Drama Center. Each entry
// selects a single backed front. Short returns are handled individually.
import {
  pair,
  centres,
  white,
  granite,
  limestone,
  iron,
  slate,
  green,
  sash,
  ledge,
  doorway,
  steps,
  pediment,
  rail,
} from "./district-harvard-stone.mjs";
import { stroke } from "./district-stonework.mjs";
import { shopRow } from "./district-shop.mjs";

const block = (id, name, bearing, frontWidth, floors, tone, options = {}) => ({
  id,
  name,
  bearing,
  frontWidth,
  floors,
  tone,
  roof: slate,
  blank: true,
  kind: "brick",
  use: "shop",
  ...options,
});

export const brattleStudies = {
  7288: block("355-11", "One Brattle Square", 56.8, 58.8, 4, 0x934f3f),
  7386: block("355-6", "William Brattle House", 56.7, 9.3, 2, 0xe1bd7e, { kind: "wood", use: "academic" }),
  7545: block("355-4", "44 Brattle Street", 57.6, 40.1, 4, 0xbeb39e, { kind: "concrete", use: "office" }),
  7651: block("332-4", "52 Brattle Street", 56.7, 64.4, 3, 0x965142),
  7667: block("332-19", "Dexter Pratt House", 144.1, 42.1, 2, 0xd9c58d, { kind: "wood", use: "academic" }),
  7716: block("332-1", "Brattle Arms", 49.6, 15.6, 6, 0xb56549, { use: "residential" }),
  7813: block("321-3", "Loeb Drama Center", 51.7, 133.9, 2, 0x8c4839, { use: "civic" }),
};

const cream = 0xeae2cd,
  black = 0x202529,
  gold = 0xe2bd71,
  copper = 0x416054;
const pale = 0xcdc1ac,
  shadow = 0x59524b;
const near = (a, b, d = 1.8) => Math.abs(a - b) < d;

// A stone course at the base of the original brick. The three lettered bays
// follow three different tangents around the corner at Mount Auburn Street.
function cornerShop(f, p, n) {
  const { w, bearing, h } = f,
    x = w / 2;
  const corner = h < 32,
    pitch = w / n;
  p.box(x, -1.392, 0.085, w, Math.min(h, 31.472) + 1.345, 0.168, pale);
  ledge(p, x, 30.509, w, 0.851, limestone, 1.311);
  if (!corner) ledge(p, x, 31.669, w, 0.389, 0x847363);
  if (f.fine) {
    for (const y of [3.247, 7.893, 11.874, 15.182, 21.41, 26.522, 30.309])
      stroke(p, 0, y, w, y, 0.183, 0.052, 0xab9d88);
    for (const a of centres(n - 1, x, pitch)) stroke(p, a, 0.39, a, 30.36, 0.182, 0.047, 0xa69680);
  }
  for (const [i, a] of centres(n, x, pitch).entries()) {
    const wide = corner ? pitch * 0.778 : pitch * 0.683;
    const van = f.front && (i === 1 || i === 2);
    const entrance = (van && i === 1) || (corner && bearing > 115) || (!f.front && n > 2 && i === n - 2);
    const frame = van ? 0xdeaeac : 0xa59c88;
    const y = entrance ? 0.362 : 1.644;
    const shop = van ? 6 : 2,
      seed = van ? 0.611 : corner ? 0.82 : 0.943;
    for (const [j, bottom, top] of [
      [0, y, 11.178],
      [1, 16.096, 26.073],
    ]) {
      p.box(a, bottom - 0.274, 0.241, wide + 0.576, top - bottom + 0.491, 0.148, j ? shadow : frame);
      p.glass(a, bottom, 0.329, wide, top - bottom, j ? 1 : shop + Number(entrance), j ? null : seed);
      p.box(a, bottom, 0.388, 0.146, top - bottom, 0.167, cream);
      p.box(a, top - 2.681, 0.372, wide, 0.177, 0.152, cream);
      if (f.fine) {
        for (const k of pair)
          p.box(a + k * (wide / 2 + 0.077), bottom - 0.074, 0.392, 0.196, top - bottom + 0.164, 0.251, cream);
        if (!j && entrance)
          for (const k of pair) p.box(a + k * 0.254, y + 3.122, 0.55, 0.114, 1.541, 0.234, gold);
      }
    }
    if (entrance) {
      p.box(a, -1.413, 0.374, wide + 0.58, 1.774, 0.847, limestone);
      if (f.front) p.box(a, -1.413, 1.286, wide + 0.728, 1.249, 1.015, granite);
    } else p.box(a, -1.491, 0.224, wide + 0.57, 3.013, 0.412, slate);
    if (corner) {
      const word = bearing > 115 ? "ONE" : bearing < 87 ? "SQUARE" : "BRATTLE";
      p.sign(a, 26.961, 0.426, w - 0.316, 2.847, word, null, gold);
    }
  }
  if (f.front) {
    const a = centres(n, x, pitch)[1] + pitch / 2;
    p.sign(a, 11.593, 0.53, 2 * pitch - 1.136, 2.791, "VAN LEEUWEN ICE CREAM", 0xe6b7b4, black);
    if (f.fine)
      for (const b of centres(3, a, 6.657)) {
        p.box(b, 14.617, 0.668, 0.14, 0.155, 1.121, iron);
        p.column(b, 14.145, 1.153, 0.651, 0.51, iron);
      }
  }
}

// Projecting awning and steel blue entrance on the long Mount Auburn
// elevation. This is a separate pair of bays from the curved corner.
function provisions(f, p, x, w) {
  const blue = 0x284b68,
    red = 0xb1382c,
    y = 10.811;
  p.box(x, -0.961, 0.243, w, 15.697, 0.461, blue);
  p.box(x, 10.691, 0.551, w - 0.149, 3.851, 0.426, blue);
  p.sign(x, 11.169, 0.795, w - 0.988, 2.409, "Daily Provisions", null, white);
  const n = 3,
    pitch = (w - 0.985) / n;
  for (const [i, a] of centres(n, x, pitch).entries()) {
    p.glass(a, i === 1 ? 0.02 : 1.148, 0.517, pitch - 0.231, i === 1 ? 7.615 : 6.49, i === 1 ? 7 : 6, 0.651);
    p.glass(a, 8.129, 0.526, pitch - 0.255, 2.342, 6, 0.651);
    p.box(a - pitch * 0.5, 0.091, 0.521, 0.236, 10.491, 0.329, blue);
    if (i === 1) {
      p.box(a, -1.288, 0.778, pitch + 0.257, 1.364, 1.584, granite);
      p.box(a - pitch * 0.384, 2.587, 0.721, 0.115, 1.529, 0.224, gold);
    }
  }
  p.box(x, 7.722, 1.382, w + 0.336, 0.314, 2.767, blue);
  p.box(x, 7.943, 1.424, w + 0.147, 0.217, 2.516, 0x7b989e);
  if (!f.fine) return;
  for (const a of centres(5, x, (w - 0.53) / 4)) p.box(a, 7.467, 1.479, 0.202, 0.538, 2.864, blue);
  for (const a of centres(3, x, w * 0.388)) {
    p.box(a, y + 3.421, 1.32, 0.152, 0.143, 1.276, red);
    p.column(a, y + 2.883, 1.906, 0.285, 0.612, red);
    p.column(a, y + 2.618, 1.904, 0.863, 0.364, red);
  }
}

function coffeeAwning(f, p, x, w) {
  const n = f.fine ? 19 : 11;
  const pitch = w / n;
  const blue = 0x375878;
  for (const [j, a] of centres(n, x, pitch).entries()) {
    const left = a - pitch / 2,
      right = a + pitch / 2,
      c = j % 2 ? white : blue;
    p.form(
      [
        [left, 8.225, 2.731],
        [right, 8.225, 2.731],
        [right, 10.109],
        [left, 10.109],
      ],
      0.65,
      c,
    );
    p.box(a, 7.645, 3.364, pitch, 0.601, 0.106, c);
  }
  p.box(x, 10.102, 0.471, w, 3.958, 0.34, blue);
}

function oneBrattle(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 6 || h < 16) return;
  const curve = bearing > 71 && bearing < 133 && h < 45;
  const wing = w > 24 && h > 45 && h < 47;
  const avenue = near(bearing, 146.8) && w > 126;
  if (curve && h < 32) return cornerShop(f, p, 1);
  if (curve) {
    f.kind = "metal";
    f.tone = 0xccc8bc;
    p.glass(x, 33.991, 0.117, w - 2.72, 6.621, 1);
    p.box(x, 38.656, 0.17, w - 2.664, 0.146, 0.168, granite);
    ledge(p, x, h - 0.626, w, 0.67, pale);
    return;
  }
  const retail = wing && bearing < 180;
  const n = Math.max(1, Math.round(w / (avenue ? 10.83 : 11.77))),
    pitch = w / n;
  if (retail) cornerShop(f, p, n);
  const westCorner = h > 46.6 && h < 47.5 && bearing > 157 && bearing < 225;
  if (westCorner) {
    p.box(x, -1.639, 0.164, w, 18.058, 0.298, pale);
    p.box(x, 0.416, 0.386, w - 1.311, 11.496, 0.337, black);
    p.glass(x, 1.91, 0.589, w - 1.667, 9.781, 6, 0.63);
    p.box(x, 1.822, 0.669, 0.163, 9.886, 0.24, black);
    p.box(x, 8.227, 0.667, w - 1.651, 0.199, 0.24, black);
    ledge(p, x, 15.713, w, 0.784, limestone, 0.908);
  }
  if (avenue) {
    p.box(x, -1.12, 0.113, w, 16.571, 0.21, limestone);
    for (const [i, a] of centres(n, x, pitch).entries()) {
      if (i === 4) continue;
      const door = i === 0 || i === 7;
      const color = i === 2 ? 0x274968 : pale;
      p.box(a, 0.286, 0.324, pitch - 1.356, 12.917, 0.389, color);
      for (const b of centres(2, a, (pitch - 1.675) / 2))
        p.glass(
          b,
          door ? 0.461 : 1.436,
          0.559,
          (pitch - 1.982) / 2,
          door ? 9.82 : 8.861,
          door ? 7 : 6,
          i < 3 ? 0.653 : 0.351,
        );
      p.glass(a, 10.536, 0.561, pitch - 1.729, 2.438, 4);
      if (door) p.box(a, -1.413, 0.476, pitch - 1.392, 1.916, 1.023, granite);
    }
    ledge(p, x, 14.897, w, 1.107, pale, 1.375);
    provisions(f, p, pitch * 4.5, pitch * 1.424);
    coffeeAwning(f, p, pitch * 2.49, pitch * 1.338);
    p.sign(pitch, 10.736, 0.71, pitch * 1.717, 3.047, "ABOUT THYME", 0xe2adac, 0x9d352d);
    if (f.fine)
      for (const a of [pitch * 1.527, pitch * 2.415, pitch * 3.418]) {
        p.box(a, -1.773, 1.393, 2.193, 3.157, 1.866, 0x47423f);
        for (const [i, b] of centres(5, a, 0.422).entries())
          p.box(
            b,
            1.356,
            1.393,
            0.458,
            0.683 + 0.428 * Math.cos(i * 2.034) ** 2,
            0.924,
            i % 2 ? 0x738449 : 0x4c6735,
            0.48 * Math.sin(i),
          );
      }
  }
  const begin = retail ? 33.834 : avenue || westCorner ? 18.179 : 4.08;
  const floors = Math.max(1, Math.floor((h - begin) / 11.119));
  for (let j = 0; j < floors; j++) {
    const y = begin + ((h - begin) / floors) * j;
    for (const a of centres(n, x, pitch)) {
      const width = Math.min(6.718, pitch * 0.634);
      p.glass(a, y, 0.11, width, 8.19, 1);
      p.box(a, y, 0.175, 0.211, 8.237, 0.206, pale);
      ledge(p, a, y + 8.214, width + 0.724, 0.947, limestone);
      if (f.fine) p.box(a, y + 6.366, 0.168, width, 0.161, 0.189, pale);
    }
  }
  ledge(p, x, h - 0.708, w, 0.722, granite, 1.291);
}

function shutters(p, a, y, w, h) {
  for (const k of pair) p.box(a + k * w * 0.796, y - 0.151, 0.103, w * 0.423, h + 0.302, 0.16, 0x27312e);
}

// Local frame on the projecting porch. The three dormers are on the wall
// behind it, set back 5.3 ft with a slight shift from the centreline.
function brattlePorch(f, p) {
  const x = f.w / 2;
  steps(p, f, x, 2.393, 8.351, 1.211);
  doorway(p, f, x, 2.393, 3.491, 6.61, green, cream);
  for (const k of pair) {
    p.box(x + k * 3.473, 2.391, 0.401, 0.822, 7.933, 0.822, cream);
    ledge(p, x + k * 3.473, 9.613, 1.47, 0.41, white, 1.283);
    p.glass(x + k * 2.315, 2.611, 0.228, 0.716, 6.361, 1);
    rail(p, x + k * 4.046, 10.144, x, 12.838, 0.506, 0.371, 0.481, cream);
  }
  pediment(p, f, x, 10.174, 9.681, 2.644, 0.477, white, 0xdfd6c6);
  p.box(x, 18.888, -4.426, 9.46, 0.779, 0.874, cream);
  for (const k of pair) {
    p.box(x + k * 2.551, 13.149, -4.443, 1.188, 5.058, 0.397, 0x27312e);
    p.box(x + k * 3.688, 10.195, -2.136, 0.237, 0.543, 4.642, white);
  }
  p.box(x, 12.933, -4.467, 3.521, 5.115, 0.155, white);
  p.glass(x, 13.122, -4.363, 3.165, 4.708, 0);
  p.box(x, 13.122, -4.268, 0.096, 4.708, 0.114, white);
  p.box(x, 15.478, -4.264, 3.14, 0.125, 0.127, white);
  for (const a of [-13.046, -0.47, 12.461]) {
    const u = x + a;
    p.box(u, 20.972, -5.251, 4.089, 6.766, 0.247, white);
    p.glass(u, 21.327, -5.051, 3.28, 6.036, 0);
    if (f.fine) {
      p.box(u, 24.215, -4.997, 3.31, 0.114, 0.106, cream);
      for (const k of pair) p.box(u + k * 0.549, 21.301, -4.979, 0.078, 6.076, 0.102, cream);
    }
    for (const k of pair) rail(p, u + k * 2.352, 27.32, u, 28.959, -5.111, 0.311, 0.395, white);
  }
  p.apron(
    [
      [x - 3.953, 2.383],
      [x + 3.953, 2.383],
      [x + 3.953, 32.711],
      [x - 3.953, 32.711],
    ],
    0xedcfc1,
  );
}

function oldHouses(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const pratt = f.row === 7667;
  if (f.front && !pratt) return brattlePorch(f, p);
  ledge(p, x, -0.581, w, 1.982, granite);
  ledge(p, x, h - 0.767, w, 0.749, cream, 1.192);
  for (const k of pair) p.box(x + k * (x - 0.203), 1.351, 0.081, 0.406, h - 1.559, 0.166, white);
  if (w < 7) return;
  const frontWing = !pratt && near(bearing, 56.7) && w > 18;
  const n = frontWing ? 2 : f.front ? 5 : Math.max(1, Math.floor(w / 8.407));
  for (const [i, a] of centres(n, x, w / (n + 0.162)).entries()) {
    for (let floor = 0; floor < (h >= 17 ? 2 : 1); floor++) {
      if (f.front && i === 2 && !floor) {
        steps(p, f, a, 1.073, 5.316, 1.221);
        doorway(p, f, a, 1.073, 3.631, 7.711, 0x543a2c, white);
        p.box(a, 9.14, 1.312, 7.019, 0.586, 3.181, cream);
        for (const k of pair)
          p.box(a + k * 2.429, 7.844, 1.147, 2.958, 0.192, 0.228, cream, 0.762, -Math.PI / 2);
        continue;
      }
      const y = floor ? h - 6.862 : 2.58;
      const width = Math.min(3.43, (w / n) * 0.406);
      sash(p, f, a, y, width, 5.09, white, 1);
      if (frontWing || pratt) shutters(p, a, y, width, 5.09);
    }
  }
}

// Broad glass panes make the reinforced slab edges visible around the corner.
// The glass on the return branches away from Brattle to the passage.
function passage(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (h < 15 || w < 8) return;
  const main = f.front || near(bearing, 97.7) || (near(bearing, 147.1) && w > 29 && w < 31);
  if (!main && w < 14) return;
  const n = Math.max(1, Math.round(w / (main ? 6.69 : 9.51)));
  const pitch = w / n,
    levels = h > 47 ? 4 : 1;
  for (let j = 0; j < levels; j++) {
    const y = 12.66 * j + 0.673;
    for (const [i, a] of centres(n, x, pitch).entries()) {
      const door = !j && f.front && i === 2;
      const shop = !j && main;
      const size = pitch - (main ? 0.27 : 1.747);
      p.glass(a, y, 0.196, size, 10.967, shop ? (door ? 7 : 6) : 1, shop ? 0.38 : null);
      p.box(a + pitch / 2 - 0.078, y, 0.229, 0.198, 11.144, 0.224, shadow);
      if (main && i % 2 === 0) {
        p.column(a - pitch / 2 + 0.424, y, 0.385, 0.682, 11.082, j === 2 ? 0x708e8b : pale);
        if (f.fine) p.box(a, 10.487 + y, 0.269, size, 0.102, 0.127, grayMetal);
      }
    }
    p.box(x, y + 10.998, 0.536, w, 1.523, 1.42, pale);
    p.box(x, y + 10.865, 0.463, w, 0.146, 1.37, 0x847866);
  }
  if (h > 60) {
    ledge(p, x, h - 0.721, w, 0.742, granite);
    if (f.fine) for (const a of centres(n, x, pitch)) p.box(a, 51.436, 0.121, 0.126, 9.372, 0.231, granite);
  }
  if (f.front) {
    p.sign(x, 12.21, 1.316, 21.751, 1.552, "LOVESTRUCK BOOKS", 0xe4c4bc, 0x382928);
    p.box(w - 1.4, 8.779, 3.018, 0.372, 1.927, 5.911, black);
    for (const k of pair)
      p.sign(w - 1.4 + k * 0.212, 8.824, 3.041, 5.614, 1.767, "Harvest", null, cream, (k * Math.PI) / 2);
  }
}
const grayMetal = 0x898b87;

function shops(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const corner = bearing > 80 && bearing < 120;
  if (w < 7) return;
  ledge(p, x, h - 0.863, w, 0.874, 0x655849, 1.293);
  if (f.front) {
    // Tint each room independently, preserving a shared scene on both
    // sides of each door and a lighter café interior near the striped awning.
    const shopsPen = {
      ...p,
      glass(a, y, z, width, height, kind, seed) {
        if (kind !== 4 && a < w * 0.349) {
          kind = kind === 3 ? 7 : 6;
          seed = 0.884;
        }
        p.glass(a, y, z, width, height, kind, seed ?? null);
      },
    };
    shopRow(f, shopsPen, 13.582, [
      [1.15, "TOSCANO", 0x3e362e],
      [1, "BRATTLE SQUARE FLORIST", 0x575b58],
      [1, "", 0x3a312a, 0x423124, 0xf3d997, true],
    ]);
    const a = w - 0.16 - (w - 0.32) / 6.3;
    p.sign(a, 8.299, 3.416, 17.572, 0.908, "C H O C O L A T E", 0x493421, 0xecd294);
    if (f.fine) {
      // Raised boxes of loose flowers at pavement level.
      for (const [j, b] of centres(4, x + 3.213, 3.048).entries()) {
        p.box(b, -0.468, 1.448, 2.935, 1.764, 1.21, 0x77523e);
        p.box(b, 1.026, 1.43, 3.021, 0.356, 1.324, 0x956f4e);
        for (const [i, u] of centres(5, b, 0.479).entries()) {
          const ht = 0.562 + 0.55 * Math.sin(i * 2 + j) ** 2;
          p.column(u, 1.267, 1.354, 0.429, ht, i % 2 ? 0x30603c : 0x536d42);
          p.column(u, 1.267 + ht, 1.365, 0.493, 0.391, [0xce7057, 0xf1debc, 0xa4425d, 0xe3b64b][(i + j) % 4]);
        }
      }
    }
  } else if (near(bearing, 147) || corner) {
    const n = Math.max(1, Math.round(w / 7.138));
    const pitch = w / n;
    p.box(x, 0.51, 0.111, w, 11.763, 0.214, 0x453f36);
    for (const a of centres(n, x, pitch)) p.glass(a, 1.65, 0.244, pitch - 0.336, 8.84, 6, 0.93);
    p.box(x, 10.765, 0.381, w, 1.469, 0.927, 0x544634);
  } else ledge(p, x, 11.915, w, 0.723, limestone);
  const n = corner ? 1 : Math.round(w / 13.06);
  const pitch = w / n;
  for (const y of [16.693, 27.712])
    for (const a of centres(n, x, pitch)) {
      const width = Math.min(8.226, pitch * 0.736);
      p.glass(a, y, 0.105, width, 6.757, 1);
      for (const k of pair) p.box(a + k * width * 0.502, y - 0.155, 0.126, 0.291, 7.021, 0.243, limestone);
      p.box(a, y, 0.171, 0.223, 6.77, 0.242, limestone);
      p.box(a, y + 2.341, 0.175, width, 0.189, 0.252, limestone);
      ledge(p, a, y - 0.343, width + 0.704, 0.322, limestone);
    }
}

function apartments(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  if (w < 7) return;
  const north = near(bearing, 49),
    n = f.front ? 1 : Math.max(1, Math.round(w / 11.31));
  const pitch = w / n;
  ledge(p, x, h - 0.386, w, 0.389, limestone);
  ledge(p, x, -0.283, w, 1.786, pale);
  for (let j = 0; j < 6; j++) {
    if (f.front && !j) continue;
    for (const [i, a] of centres(n, x, pitch).entries()) {
      const large = north && !f.front && i === 1;
      const width = Math.min(pitch - 0.842, large ? 8.69 : 4.117);
      const y = 4.697 + 9.961 * j;
      p.box(a, y - 0.21, 0.063, width + 0.454, 6.651, 0.105, black);
      p.glass(a, y, 0.158, width, 6.287, 0);
      p.box(a, y + 2.96, 0.209, width, 0.142, 0.122, black);
      if (large || f.fine) p.box(a, y, 0.198, 0.135, 6.249, 0.118, black);
      ledge(p, a, y - 0.505, width + 0.813, 0.322, 0xba9581);
    }
  }
  if (!f.front) return;
  p.box(x, 0.188, 0.143, 6.249, 9.236, 0.27, 0x76402c);
  for (const k of pair) p.glass(x + k * 1.362, 1.38, 0.304, 2.546, 7.515, 3, 0.89);
  p.box(x, 9.626, 1.141, 8.2, 0.633, 2.871, pale);
  p.sign(x, 10.413, 0.206, 10.884, 1.517, "BRATTLE ARMS", null, cream);
}

function drama(f, p) {
  const { w, h, bearing } = f,
    x = w / 2;
  const metal = 0x323532;
  const side = (near(bearing, 141.7) || near(bearing, 321.7)) && w > 100;
  ledge(p, x, h - 0.998, w, 0.972, 0xbfb5a2, 1.62);
  if (!f.front && !side) {
    if (w > 33) {
      const n = Math.round(w / 22.78);
      for (const a of centres(n, x, w / n)) p.glass(a, 7.82, 0.101, 5.79, 4.776, 1);
    }
    return;
  }
  // Return the suspended screen across each side of the foyer only.
  const n = f.front ? 5 : 1,
    pitch = f.front ? w / n : 26.817;
  const mid = f.front ? x : bearing > 300 ? w - pitch / 2 : pitch / 2;
  for (const [i, a] of centres(n, mid, pitch).entries()) {
    const door = f.front && i === 4;
    p.box(a, 0.452, 0.14, pitch, 25.162, 0.223, metal);
    for (const u of centres(5, a, pitch / 5)) {
      p.glass(
        u,
        door ? 0.96 : 1.795,
        0.285,
        pitch / 5 - 0.213,
        door ? 10.146 : 9.335,
        door ? 3 : 1,
        door ? 0.894 : null,
      );
      p.box(u - pitch / 10, 0.511, 0.291, 0.217, 10.71, 0.197, grayMetal);
      if (door && f.fine) p.box(u, 7.769, 0.352, pitch / 5, 0.192, 0.224, metal);
    }
    p.box(a, 11.039, 0.477, pitch, 0.962, 1.197, granite);
    if (!i) p.box(a - pitch / 2 + 0.412, -0.516, 0.784, 1.078, h - 0.151, 1.786, granite);
    p.box(a + pitch / 2 - 0.416, -0.516, 0.784, 1.078, h - 0.151, 1.786, granite);
    if (door) {
      p.sign(a, 12.678, 0.44, pitch - 2.619, 8.623, "A.R.T.", 0x303335, white);
      p.sign(a, 21.303, 0.453, pitch - 2.619, 3.218, "LOEB DRAMA CENTER", 0x303335, white);
      p.box(a, 11.272, 1.471, pitch, 0.694, 3.186, limestone);
      continue;
    }
    if (f.dist < 350) {
      const m = f.fine && !f.mobile ? 18 : 11;
      for (const u of centres(m, a, (pitch - 1.41) / m))
        p.box(u, 12.076, 0.676, 0.25, 13.624, 0.511, 0x585b55);
      for (let j = 0; j < 9; j++) p.box(a, 12.311 + j * 1.517, 0.667, pitch - 1.401, 0.173, 0.392, iron);
    }
    if (f.front && (i === 0 || i === 3)) {
      p.box(a, 8.841, 1.112, 4.67, 16.75, 0.191, 0x581a2a);
      p.sign(a, 9.768, 1.255, 4.262, 1.651, "A.R.T.", null, cream);
    }
  }
  if (f.front) {
    p.box(x - 9.561, -0.413, 3.861, w - 42.83, 5.632, 0.878, 0x804338);
    p.box(x - 9.561, 5.214, 3.833, w - 42.427, 0.376, 1.033, limestone);
    p.sign(w - 48.763, 2.842, 4.372, 24.265, 2.267, "Loeb Drama Center", null, white);
    p.apron(
      [
        [w - 27.1, 0],
        [w, 0],
        [w, 14],
        [w - 27.1, 17.681],
      ],
      0xe8c3ab,
    );
  }
}

export function drawBrattle(f, p) {
  switch (f.row) {
    case 7288:
      oneBrattle(f, p);
      return true;
    case 7386:
    case 7667:
      oldHouses(f, p);
      return true;
    case 7545:
      passage(f, p);
      return true;
    case 7651:
      shops(f, p);
      return true;
    case 7716:
      apartments(f, p);
      return true;
    case 7813:
      drama(f, p);
      return true;
    default:
      return false;
  }
}
