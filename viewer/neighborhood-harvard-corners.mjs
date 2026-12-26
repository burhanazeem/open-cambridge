// Dunster, Linden and Holyoke meet the commercial streets here. Sign
// text is generated locally, never cropped from a restaurant photograph.
import {
  at,
  layout,
  grade,
  centres,
  pair,
  offset,
  panel,
  light,
  lintel,
  stair,
  lamp,
  fan,
  cornice,
  shops,
  white,
  black,
  iron,
  green,
  slate,
  limestone,
  granite,
  brass,
  bronze,
  ledge,
  doorway,
  porticoColumn,
  pediment,
  archTrim,
  arched,
  roundHead,
  disk,
  rail,
  stroke,
} from "./neighborhood-harvard-joinery.mjs";
import { archedLight } from "./district-harvard-stone.mjs";

const commercial = { kind: "brick", blank: true, roof: slate, use: "shop" };
export const corners = {
  7227: {
    ...commercial,
    id: "357-7",
    name: "11–21 Dunster · arched storefronts",
    tone: 0x9c4f37,
    bearing: 111.95,
    frontWidth: 46.23,
    floors: 4,
  },
  16979: {
    ...commercial,
    id: "376-6",
    name: "95 Mt Auburn Street",
    tone: 0xa9563a,
    bearing: 209.96,
    frontWidth: 50.27,
    floors: 2,
  },
  6751: {
    ...commercial,
    id: "405-8",
    name: "90 Mt Auburn · Library Services",
    kind: "metal",
    tone: 0xc7bda9,
    bearing: 27.63,
    frontWidth: 45.6,
    floors: 4,
    use: "office",
  },
  16705: {
    ...commercial,
    id: "405-10",
    name: "65–67 Winthrop",
    tone: 0x904a39,
    bearing: 211.39,
    frontWidth: 49.94,
    floors: 3,
    use: "academic",
  },
  16658: {
    ...commercial,
    id: "438-3",
    name: "Purcell Tenement",
    tone: 0xc6c2b4,
    kind: "wood",
    bearing: 17.91,
    frontWidth: 47.44,
    floors: 4,
  },
  6667: {
    ...commercial,
    id: "389-1",
    name: "24 Holyoke Street",
    tone: 0xb1ada1,
    kind: "concrete",
    bearing: 293.1,
    frontWidth: 34.76,
    floors: 1,
  },
  6783: {
    ...commercial,
    id: "389-13",
    name: "Apley Court",
    tone: 0x994a35,
    bearing: 293.28,
    frontWidth: 19.59,
    floors: 5,
    use: "residential",
  },
  6801: {
    ...commercial,
    id: "389-12",
    name: "Delphic Club",
    tone: 0x924835,
    bearing: 108.96,
    frontWidth: 20.64,
    floors: 2,
    use: "academic",
  },
  6871: {
    ...commercial,
    id: "389-5",
    name: "5–7 Linden Street",
    tone: 0xc7b58c,
    kind: "wood",
    bearing: 107.93,
    frontWidth: 21.13,
    floors: 4,
    use: "residential",
    upper: true,
    section: true,
    minH: 6.25,
  },
};

const ink = 0x252d31;
// Store displays set behind arches. A fan with radial glazing bars
// takes the transom. The show window extends down to a raised kickplate.
function display(f, p, x, y, w, t, ring, kind = 7, door = false) {
  const b = y + t,
    r = w * 0.5;
  panel(p, x, y, 0.129, w + 0.389, t + 0.08, ink);
  if (door) {
    for (const d of pair) {
      p.glass(x + d * r * 0.5, y + 0.41, 0.174, r - 0.36, t - 0.577, kind, 0.26);
      p.box(x + d * 0.364, y + 3.472, 0.39, 0.174, 1.463, 0.197, brass);
    }
  } else {
    for (const a of centres(3, x, w / 3)) p.glass(a, y + 0.927, 0.174, w / 3 - 0.172, t - 1.062, kind, 0.737);
    p.box(x, y + 0.063, 0.219, w, 0.833, 0.646, ink);
    if (f.fine) p.box(x, y + 0.781, 0.441, w + 0.147, 0.155, 0.42, bronze);
  }
  for (const d of pair) {
    p.box(x + d * (r + 0.285), y, 0.223, 0.558, t, 0.774, ring);
    if (f.fine) {
      p.box(x + d * (r + 0.285), b - 0.489, 0.378, 0.972, 0.58, 0.976, ring);
      p.box(x + d * (r + 0.285), y, 0.382, 0.861, 0.986, 0.956, granite);
    }
  }
  fan(p, f, x, b, r, r * 0.775, ring);
  archTrim(p, x, b, 0.303, r + 0.153, r * 0.775 + 0.188, 0.489, ring);
  if (f.fine) roundHead(p, x, b, 0.333, r + 0.674, r * 0.775 + 0.707, 0.346, ring, 0xb6aa94, 13);
}

function dunster(f, p) {
  const { w, h } = f,
    x = w / 2;
  const street = at(f, 112, 2);
  const strip = street && w > 28 && h < 25;
  const north = street && w > 45.31 && w < 46.15;
  if (strip) {
    // The connector's 20 ft volume lines up with an arch in the 2014
    // application. An iron screen suggests the opening in this solid.
    f.kind = "stone";
    f.tone = 0xcfc1a7;
    const radius = 8.077;
    arched(p, x, 10.471, 0.237, radius, 7.191, -1.87, 0x322f2a);
    roundHead(p, x, 10.471, 0.304, radius, 7.191, 0.996, limestone, 0xb6a387, 17);
    for (const d of pair) {
      p.box(x + d * 8.541, -1.052, 0.216, 0.969, 11.682, 0.87, limestone);
      light(f, p, x + d * 11.79, 3.231, 2.924, 10.44, bronze, 1, 4, 1);
    }
    if (f.dist < 274)
      for (const u of centres(24, x, 0.665)) {
        const t = 0.342 + Math.abs(u - x) * 0.233;
        p.box(u, -0.83, 0.312, 0.096, 8.366 + t, 0.168, black);
        p.column(u, 7.41 + t, 0.326, 0.169, 0.423, bronze);
      }
    ledge(p, x, h - 1.093, w, 0.732, limestone, 1.683);
    return;
  }
  if (h < 24 || w < 4.981) return;
  if (f.front) {
    // Inside the filled footprint is a second, higher east wall. At the
    // unbroken ground footprint the wall detector cannot see its normal.
    // The survey corners are (48.6, -16.8) to (74.1, -16.4) in this frame.
    const bridge = offset(p, 61.36, 0, -16.51, -Math.atan2(0.4, 25.5));
    for (let j = 0; j < 3; j++) {
      const y = 21.082 + 11.306 * j;
      for (const a of centres(4, 0, 5.694)) light(f, bridge, a, y, 5.096, 9.603, 0x564e47, 2, 3, 1);
      bridge.box(0, y + 9.968, 0.23, 25.486, 1.226, 0.542, 0x706458);
    }
    ledge(bridge, 0, 55.652, 25.6, 0.639, limestone, 1.043);
  }
  const block = north || (street && w > 37);
  const start = block ? 17.425 : 2.119;
  if (block) {
    const stone = 0xc6b9a4;
    panel(p, x, -1.487, 0.082, w, start + 1.562, stone);
    const y = Math.min(1.8, grade(f, x, 0.578) + 0.1);
    const width = (w - 2.168) / 4;
    for (const [i, a] of centres(4, x, width).entries())
      display(f, p, a, y, width - 1.616, 8.238 - y, white, north ? (i > 1 ? 7 : 6) : 2, i === 1 || i === 3);
    p.box(x, 13.052, 0.278, w, 3.202, 0.648, 0xcfc5ae);
    ledge(p, x, 16.19, w, 1.117, white, 1.778);
    if (f.dist < 332) {
      for (const u of centres(26, x, w / 26)) {
        disk(p, u, 16.017, 0.733, 0.338, 0xb19d86, 12);
        disk(p, u, 16.017, 0.768, 0.232, white, 12);
      }
      if (north) {
        p.sign(x * 0.521, 13.55, 0.694, x - 0.852, 1.692, "THE HOURLY OYSTER HOUSE", null, 0x253a42);
        p.sign(x * 1.495, 13.463, 0.694, x - 1.25, 1.928, "MIKE’S PASTRY", null, 0x21507e);
      }
    }
  }
  cornice(f, p, h, limestone, 0x755e49, 1.293, 1.563);
  const n = block ? 5 : layout(w, 9.31),
    levels = block ? 3 : h > 45 ? 4 : 3;
  const pitch = (h - start - 2) / levels;
  for (let k = 0; k < levels; k++) {
    const y = start + pitch * (k + 0.18),
      t = pitch * 0.647;
    const trim = north ? 0x483e36 : 0xebe1c9;
    if (k === 2 && block) ledge(p, x, y - 0.753, w, 0.399, limestone);
    for (const a of centres(n, x, w / n)) {
      if (k === 2 && block) {
        archedLight(p, f, a, y, 4.736, t + 0.508, trim, 1);
        archTrim(p, a, y + t - 1.86, 0.21, 2.511, 2.511, 0.49, limestone);
      } else {
        const count = block ? 2 : 1,
          span = block ? 2.529 : Math.min(3.997, (w / n) * 0.528);
        for (const u of centres(count, a, span + 0.546)) light(f, p, u, y, span, t, trim, 1, 2, 1);
        lintel(f, p, a, y + t + 0.329, count * (span + 0.599), limestone, 0.624);
      }
    }
  }
}

function canopy(f, p, x, y, w, c) {
  const n = layout(w, 0.939);
  for (const [i, a] of centres(n, x, w / n).entries()) {
    const l = a - w / (2 * n),
      r = l + w / n,
      paint = i % 2 ? 0xebe3cc : c;
    p.form(
      [
        [l, y, 3.417],
        [r, y, 3.417],
        [r, y + 2.11, 0.36],
        [l, y + 2.11, 0.36],
      ],
      0,
      paint,
    );
    p.form(
      [
        [l, y],
        [r, y],
        [r, y - 0.341],
        [a + (w / n) * 0.29, y - 0.513],
        [a, y - 0.612],
        [a - (w / n) * 0.29, y - 0.513],
        [l, y - 0.341],
      ],
      3.427,
      paint,
    );
  }
  for (const d of pair) {
    const q = offset(p, x + d * w * 0.461, y, 0, -Math.PI / 2);
    rail(q, 0.5, 1.322, 3.397, -0.116, 0, 0.112, 0.122, ink);
  }
}

function planter(f, p, a) {
  const y = grade(f, a, 1.894);
  p.column(a, y - 0.283, 1.894, 2.194, 2.316, 0xb39775);
  p.column(a, y + 1.948, 1.894, 2.288, 0.359, 0xc8b18b);
  p.column(a, y + 2.266, 1.894, 2.038, 0.082, 0x574437);
  for (let i = 0; i < (f.fine ? 16 : 7); i++) {
    const t = i * 2.399;
    const q = offset(p, a, y + 2.29, 1.894, t);
    const x = 0.73 + Math.cos(i * 5) ** 2 * 0.646,
      h = 2.323 + 0.714 * Math.sin(i * 3);
    q.form(
      [
        [0.09, 0],
        [0.256, h * 0.611],
        [x * 0.65, h],
        [x, h * 0.679],
        [x * 0.413, h * 0.706],
      ],
      0.067,
      [0x536039, 0x33492b, 0x617440][i % 3],
    );
  }
}
function ninetyFive(f, p) {
  const { w, h } = f,
    x = w / 2;
  cornice(f, p, h, 0x694438, 0x422f27, 0.97);
  if (w < 4.712 || h < 19) return;
  const skin = 0x2e3031;
  const n = f.front ? 2 : layout(w, 15.914),
    pitch = w / n;
  const windows = (y, l) => {
    for (const a of centres(n, x, pitch)) {
      const opening = pitch * 0.832;
      light(f, p, a, y, opening, l, skin, Math.max(2, layout(opening, 4.378)), 3, 1);
      p.box(a, y - 0.51, 0.247, opening + 0.711, 0.287, 0.944, 0x8f6854);
      p.box(a, y + l + 0.41, 0.132, opening + 0.75, 0.522, 0.453, 0x793a2d);
    }
  };
  if (f.front) {
    for (const [j, a] of centres(2, x, pitch).entries()) {
      const span = pitch - 2.27,
        y = grade(f, a, 0.412);
      const c = 0xcab897;
      panel(p, a, y, 0.089, span, 11.917 - y, skin);
      const n = 5;
      for (const [i, b] of centres(n, a, span / n).entries()) {
        const door = i === 2 && j === 1;
        const lo = door ? 0.224 : 1.314;
        p.glass(b, y + lo, 0.184, span / n - 0.245, 10.762 - lo - y, 7, 0.58);
        if (door) {
          for (const d of pair) p.box(b + d * 0.251, y + 2.593, 0.351, 0.088, 3.631, 0.164, brass);
          p.box(b, y + 0.124, 0.206, span / n, 0.269, 0.914, granite);
        } else {
          p.box(b, y + 0.091, 0.282, span / n - 0.251, 0.987, 0.437, skin);
        }
      }
      canopy(f, p, a, 10.27, span + 0.49, c);
    }
    if (f.dist < 264) for (const d of pair) planter(f, p, x * 1.501 + d * 6.683);
    p.sign(x * 1.497, 13.311, 0.194, 18.943, 1.501, "PURA VIDA MIAMI", null, black);
    ledge(p, x, 16.428, w, 0.514, 0x864535);
    windows(19.84, 10.797);
    return;
  }
  const levels = h > 39 ? 3 : 2;
  const tall = (h - 4) / levels;
  for (let k = 0; k < levels; k++) windows(3.571 + tall * k, tall * 0.695);
}

function library(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (w < 4.1 || h < 32) return;
  const frame = 0x54514c,
    fin = 0xbcb4a7,
    panelColor = 0xcfc3aa;
  const n = layout(w, 7.54),
    pitch = w / n;
  const ground = 12.714;
  const sun = at(f, 28, 5) || at(f, 302, 5);
  const span = (h - 1.38 - ground) / 3;
  for (let i = 0; i <= n; i++) p.box(i * pitch, -0.732, 0.213, 0.22, h + 0.772, 0.611, fin);
  for (let j = 0; j < 3; j++) {
    const y = ground + j * span;
    p.box(x, y, 0.083, w, 0.263, 0.174, frame);
    for (const [i, a] of centres(n, x, pitch).entries()) {
      for (let k = 0; k < 2; k++) panel(p, a, y + 0.327 + k * 1.112, 0.113, pitch - 0.235, 1.049, panelColor);
      p.glass(a, y + 2.743, 0.142, pitch - 0.251, span - 3.037, 1);
      p.box(a, y + 2.596, 0.267, pitch - 0.167, 0.212, 0.681, frame);
      if (f.fine) {
        p.box(a, y + span - 1.793, 0.211, pitch - 0.16, 0.133, 0.254, fin);
        p.box(a + pitch * 0.195, y + 2.715, 0.198, 0.105, span - 2.986, 0.247, frame);
      }
      if (!sun) continue;
      p.box(a, y + span - 0.703, 0.883, pitch - 0.37, 0.166, 1.952, fin);
      if (f.fine) {
        for (const d of pair)
          p.box(a + d * pitch * 0.355, y + span - 0.912, 0.839, 0.105, 0.283, 1.945, frame);
        for (let k = 0; k < 4; k++)
          panel(p, a, y + span - 0.512 - k * 0.13, 0.266, pitch - 0.276, 0.073, fin);
      }
    }
  }
  if (!sun) {
    for (const a of centres(n, x, pitch)) light(f, p, a, 2.152, pitch - 0.806, 8.336, frame, 2, 1, 1);
  } else {
    const y = grade(f, x, 0.8) + 0.117;
    panel(p, x, -1.971, 0.04, w, ground + 1.823, frame);
    for (const [i, a] of centres(n, x, pitch).entries()) {
      const door = f.front && i === Math.floor(n / 2);
      const low = door ? y : y + 1.028;
      p.glass(a, low, 0.168, pitch - 0.387, 9.612 - low, door ? 3 : 2, 0.44);
      p.glass(a, 9.804, 0.184, pitch - 0.387, 2.11, 4);
      if (door) {
        p.box(a, y, 0.312, 0.137, 9.71 - y, 0.322, fin);
        for (const d of pair) p.box(a + d * 0.426, y + 2.216, 0.413, 0.118, 3.648, 0.231, fin);
        p.box(a, 10.521, 1.829, pitch + 1, 0.276, 4.235, frame);
        p.box(a, 10.765, 1.919, pitch + 1.16, 0.174, 4.322, fin);
        if (f.fine) {
          p.box(a, 9.754, 3.845, 2.21, 0.811, 0.461, frame);
          p.sign(a, 9.881, 4.116, 1.537, 0.659, "90", null, white);
        }
      }
    }
  }
  p.box(x, h - 1.264, 0.218, w, 1.384, 0.684, fin);
}

function winthrop(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  if (w < 4.289 || h < 15) return;
  const rim = 0x8d674d;
  cornice(f, p, h, rim, 0x463228, 0.827);
  ledge(p, x, 1.697, w, 0.491, granite);
  const n = f.front ? 6 : layout(w, 9.489);
  for (const [i, a] of centres(n, x, w / n).entries()) {
    for (let k = 0; k < 3; k++) {
      const y = 3.693 + k * 10.273,
        t = 6.7 - k * 0.327;
      if (y + t > h - 1.28) continue;
      if (f.front && !k && (i === 2 || i === 3)) {
        stair(f, p, a, 2.39, 6.17, 3.662, true);
        doorway(p, f, a, 2.39, 3.963, 7.697, green, limestone);
        fan(p, f, a, 10.204, 2.14, 1.043, limestone);
        continue;
      }
      light(f, p, a, y, 3.347, t, white, 2, 4);
      ledge(p, a, y - 0.667, 4.172, 0.346, limestone);
      lintel(f, p, a, y + t + 0.282, 4.07, rim, 0.643);
    }
  }
}

function purcell(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  if (w < 4.93 || h < 32) return;
  const trim = 0x3d4140;
  cornice(f, p, h, trim, 0x252625, 1.274, 1.617);
  const shop = f.front || at(f, 113, 3);
  if (shop) {
    panel(p, x, -1.64, 0.042, w, 16.157, trim);
    const n = f.front ? 4 : 3;
    for (const [i, a] of centres(n, x, w / n).entries()) {
      const b = grade(f, a, 0.62);
      const l = w / n - 2.188,
        t = 10.022 - b;
      if (t < 5.23) continue;
      if (f.front && i === 3) display(f, p, a, b, l - 1.046, 7.62 - b, trim, 7, true);
      else light(f, p, a, b + 1.422, l, t - 0.512, trim, 3, 1, 7, 0.665);
    }
    p.box(x, 11.071, 0.415, w, 1.737, 0.414, trim);
    if (f.front) p.sign(x + 2.66, 11.136, 0.666, 16.386, 1.442, "BLUE BOTTLE COFFEE", null, white);
    ledge(p, x, 13.244, w, 0.719, black, 1.545);
  } else {
    const n = layout(w, 10.763);
    for (const a of centres(n, x, w / n)) light(f, p, a, 4.321, 3.286, 6.537, trim, 2, 2);
  }
  p.box(x, 14.088, 0.237, w, 0.387, 0.769, trim);
  const n = layout(w, 8.83);
  for (const a of centres(n, x, w / n))
    for (let k = 0; k < 3; k++) {
      const y = 16.402 + k * 9.721;
      light(f, p, a, y, 3.31, 6.227, trim, 1, 2);
      p.box(a, y + 6.495, 0.237, 4.262, 0.447, 0.587, trim);
      if (f.fine) {
        for (const d of pair) p.box(a + d * 1.948, y - 0.381, 0.13, 0.298, 6.912, 0.239, trim);
        p.box(a, y + 6.946, 0.343, 4.562, 0.148, 0.734, limestone);
      }
    }
  if (f.fine) for (const a of centres(12, x, w / 12)) p.box(a, h - 2.251, 0.58, 0.723, 1.293, 0.897, trim);
}

function ramen(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  const pale = 0xd7ccb9,
    wood = 0x6d4f33;
  if (h < 8.2 || w < 3) return;
  ledge(p, x, h - 0.418, w, 0.417, black, 0.98);
  if (f.front) {
    shops(f, p, 9.654, [[1, "BOSSO RAMEN TAVERN", 0x232a2a, null, pale]]);
    const j = f.fine ? 8 : 4;
    for (let i = 0; i < j; i++)
      panel(p, x - 3.221 + ((i + 0.5) * 6.441) / j, 5.376, 0.778, 6.441 / j - 0.078, 1.41, 0x293743);
    for (const d of pair) {
      const a = x + d * 4.478;
      p.box(a, 5.357, 0.612, 0.942, 1.558, 0.982, 0xdac085);
      for (let k = 0; k < 7; k++) panel(p, a, 5.53 + 0.197 * k, 1.126, 0.953, 0.027, bronze);
      if (f.fine)
        for (let i = 0; i < 7; i++)
          p.box(x + d * (x - 0.99 - 0.286 * i), 0.651, 0.827, 0.138, 6.753, 0.224, wood);
    }
  } else if (at(f, 199) && w > 19) {
    panel(p, x, -1.82, 0.092, w, 11.01, black);
    const n = layout(w, 5.152);
    for (const a of centres(n, x, w / n)) light(f, p, a, 2.42, w / n - 0.577, 5.438, wood, 1, 1, 6, 0.737);
  }
}

function apley(f, p) {
  const { w, h } = f,
    x = w / 2;
  if (h < 45 || w < 4.736) return;
  panel(p, x, -2.153, 0.042, w, 6.139, 0xb0a394);
  for (const t of [3.561, 15.582, 38.624, 60.762]) ledge(p, x, t, w, 0.587, limestone, 0.917);
  cornice(f, p, h, 0xdecbb4, 0x926041, 1.361, 1.783);
  const projecting = at(f, 294.28, 0.82) && w > 17 && w < 18;
  const n = projecting ? 2 : f.front ? 2 : layout(w, 9.712);
  const pitch = w / n;
  for (let j = f.front ? 1 : 0; j < 5; j++) {
    const y = 6.089 + 11.35 * j,
      t = 7.39 - 0.134 * j;
    for (const a of centres(n, x, pitch)) {
      const span = projecting ? 5.16 : Math.min(4.076, pitch * 0.559);
      light(f, p, a, y, span, t, white, projecting ? 2 : 1, 2, 1);
      if (f.fine || projecting) {
        lintel(f, p, a, y + t + 0.274, span + 0.741, limestone, 0.861);
        ledge(p, a, y - 0.776, span + 1.179, 0.416, limestone);
        if (projecting && f.fine) {
          for (const d of pair)
            p.box(a + d * (span * 0.5 + 0.539), y - 0.319, 0.163, 0.401, t + 0.469, 0.282, limestone);
        }
      }
    }
  }
  if (!f.front) return;
  const y = 3.834;
  stair(f, p, x, y, 9.777, 6.235, true);
  p.apron?.([
    [x - 4.613, 6.152],
    [x + 4.613, 6.152],
    [x + 4.613, 13.241],
    [x - 4.613, 13.241],
  ]);
  doorway(p, f, x, y, 6.411, 8.513, 0x613725, limestone, 2);
  for (const d of pair) {
    const u = x + d * 4.162;
    p.box(u, y, 0.49, 1.578, 8.786, 1.058, limestone);
    if (f.fine) for (const b of centres(5, u, 0.237)) panel(p, b, y + 1.105, 1.078, 0.093, 6.619, 0x96836c);
    for (const t of [3.62, 11.477]) p.box(u, t, 0.592, 2.073, 1.357, 1.398, limestone);
    lamp(f, p, x + d * 6.962, 8.14, 0.782, 0.715);
  }
  p.box(x, 12.699, 0.876, 11.713, 1.98, 1.938, limestone);
  ledge(p, x, 14.591, 12.378, 0.648, white, 3.997);
  if (f.fine) p.sign(x, 13.086, 1.875, 8.987, 0.974, "APLEY COURT", null, bronze);
}

function delphic(f, p) {
  const { w, h } = f,
    x = w * 0.5;
  if (h < 15 || w < 4.631) return;
  const wing = at(f, 109, 1) && w > 19.92 && w < 20.43;
  if (wing) {
    pediment(p, f, x, h - 0.16, w + 0.751, 4.546, 0.857, white, 0xa2533c);
    disk(p, x, h + 1.638, 1.012, 1.291, white);
    disk(p, x, h + 1.638, 1.077, 0.95, iron);
    stroke(p, x - 0.974, h + 1.638, x + 0.974, h + 1.638, 1.106, 0.132, white);
    stroke(p, x, h + 0.65, x, h + 2.632, 1.106, 0.126, white);
  }
  cornice(f, p, h, white, 0xaa9175, 0.958);
  ledge(p, x, 1.381, w, 0.594, granite);
  const n = wing ? 2 : layout(w, 9.927);
  if (f.front) {
    const y = 2.512;
    stair(f, p, x, y, 8.191, 4.423, true);
    doorway(p, f, x, y, 5.408, 7.738, 0x243c32, white, 2);
    fan(p, f, x, 10.361, 2.763, 1.524);
    for (const d of pair) {
      porticoColumn(p, f, x + d * 3.902, 2.353, 1.521, 0.918, 9.624, white);
      lamp(f, p, x + d * 5.548, 8.633, 0.848, 0.739);
    }
    p.box(x, 11.996, 0.961, 9.804, 0.821, 2.191, white);
    pediment(p, f, x, 12.908, 10.382, 2.043, 2.186, white, white);
    light(f, p, x, 15.561, 4.581, 6.611, white, 4, 4);
    return;
  }
  for (const a of centres(n, x, w / n))
    for (const y of [4.201, 15.318])
      if (y + 7.372 < h) {
        light(f, p, a, y, 3.426, 6.839, white, 3, 4);
        lintel(f, p, a, y + 7.072, 3.998, limestone, 0.737);
      }
}

function boarding(f, p) {
  const { w, h, base } = f,
    x = w * 0.5;
  const trim = 0x3f5147,
    b = 0x864c36;
  if (f.front) {
    panel(p, x, -1.64, 0.098, w, 14.731, 0x9c845f);
    for (const a of centres(2, x, 7.922)) {
      stair(f, p, a, 2.261, 5.405, 3.972, true);
      doorway(p, f, a, 2.261, 3.55, 7.637, 0x6d3827, white);
      light(f, p, a, 10.259, 3.467, 1.537, trim, 3, 1);
    }
    for (const a of centres(3, x, 9.147)) porticoColumn(p, f, a, 1.796, 1.131, 0.822, 10.516, white);
    p.box(x, 12.101, 0.777, w + 0.44, 1.231, 2.063, trim);
    return;
  }
  if (base > 30) {
    if (!at(f, 108, 4) || w < 6 || h < 5.88 || h > 7.05) return;
    f.tone = 0x4e544e;
    light(f, p, x, 0.316, Math.min(3.158, w * 0.552), 4.965, white, 2, 2);
    p.box(x, h - 0.36, 0.198, w, 0.347, 0.777, trim);
    return;
  }
  if (w < 3.216) return;
  const n = layout(w, 8.722);
  const levels = h > 28 ? 3 : h > 15 ? 2 : 1;
  const pitch = (h - 1.736) / levels;
  cornice(f, p, h, trim, b, 0.952);
  for (let k = 0; k < levels; k++) {
    const y = k * pitch + (base ? 1.201 : 2.502);
    const t = Math.min(5.736, pitch * 0.61);
    for (const a of centres(n, x, w / n)) {
      const span = Math.min(w / n - 1.25, 3.576);
      light(f, p, a, y, span, t, white, 2, 2);
      p.box(a, y + t + 0.354, 0.199, span + 0.862, 0.346, 0.427, trim);
    }
    if (k) p.box(x, k * pitch, 0.189, w, 0.468, 0.547, b);
  }
}
export function drawCorners(f, p, s) {
  switch (f.row) {
    case 7227:
      dunster(f, p);
      break;
    case 16979:
      ninetyFive(f, p);
      break;
    case 6751:
      library(f, p);
      break;
    case 16705:
      winthrop(f, p);
      break;
    case 16658:
      purcell(f, p);
      break;
    case 6667:
      ramen(f, p);
      break;
    case 6783:
      apley(f, p);
      break;
    case 6801:
      delphic(f, p);
      break;
    case 6871:
      boarding(f, p);
      break;
    default:
      return false;
  }
  return true;
}
