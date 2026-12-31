// The buildings surrounding the new Lechmere stop. See the Parcel I and
// Station Plaza design submissions linked from walk/DISTRICT-KENDALL.md.
import { doors } from "./district-kendall-labs.mjs";

// The City outlines two buildings without a height below the Green Line deck.
// They are the station houses, drawn whole in lechmere-station.mjs. Each
// outline becomes a floor slab here so no made-up house fills the station.
const slab = (id, name, bearing, frontWidth) => ({
  id, name, kind: "concrete", tone: 0xaeb1b2, floors: 1, use: "civic", bearing, frontWidth,
  blank: true, entry: false, sourceHeight: null, height: 0.5, minH: 0.2, roof: 0xaeb1b2,
});

export const crossing = {
  17463: slab("371-3", "Lechmere station · north entrance", 306.2, 22),
  17464: slab("378-13", "Lechmere station · south entrance", 321.2, 18.9),
  6690: {
    landing: [161.39, 13.6, 2.41],
    id: "371-1",
    name: "Glass Factory",
    kind: "brick",
    tone: 0x914e3c,
    floors: 8,
    use: "residential",
    bearing: 207.9,
    blank: true,
  },
  7303: {
    id: "358-5",
    name: "Zinc · 22 Water",
    kind: "metal",
    tone: 0x54636c,
    floors: 15,
    use: "residential",
    bearing: 124.2,
    frontWidth: 64,
    upper: true,
    section: true,
    inset: 62,
    blank: true,
    crown: [153.2, 0x687079, "metal"],
  },
  17200: {
    landing: [53.53, 15.6, 19.76],
    id: "371-2",
    name: "181 Morgan Avenue",
    kind: "metal",
    tone: 0x414746,
    floors: 2,
    use: "office",
    bearing: 127.5,
    frontWidth: 91.9,
    blank: true,
  },
  17783: {
    landing: [29.21, 13.61, 8.93],
    id: "371-4",
    name: "Park 151",
    kind: "concrete",
    tone: 0xaeaead,
    floors: 20,
    use: "residential",
    bearing: 127.6,
    frontX: 9858,
    frontY: -1929,
    upper: true,
    section: true,
    inset: 77,
    blank: true,
    crown: [227.9, 0x7d8382, "metal"],
  },
  17872: {
    landing: [41.65, 12.78, 2.56],
    id: "371-6",
    name: "124 Morgan Avenue",
    kind: "wood",
    tone: 0xbe8460,
    floors: 1,
    use: "shop",
    bearing: 217,
    frontWidth: 66.9,
    blank: true,
  },
  17873: {
    landing: [72.97, 13.9, 1.43],
    id: "371-5",
    name: "144 Morgan Avenue",
    kind: "wood",
    tone: 0xb67d54,
    floors: 1,
    use: "shop",
    bearing: 217.9,
    frontWidth: 129.9,
    blank: true,
  },
};

const aluminum = 0xbfc0ba,
  slate = 0x434e54,
  charcoal = 0x293134,
  charcoalBlue = 0x35444a;
const oak = 0xb57748,
  bark = 0x795135,
  cream = 0xe6d7be,
  warm = 0xfad697;

// Break up the long former industrial wall with a central stone surround,
// steel-framed curved glass shelter and a shallow base course.
function shelter(p, x, fine) {
  p.glass(x, 0.46, 0.117, 11.42, 11.62, 3, 0.878);
  doors(p, x, 7.349, fine);
  for (const s of [-1, 1]) {
    p.box(x + s * 6.041, 0.281, 0.169, 1.07, 13.532, 0.296, cream);
    p.box(x + s * 6.041, 0.29, 0.228, 1.29, 2.356, 0.319, 0x847e74);
    p.box(x + s * 6.039, 11.761, 0.293, 1.48, 0.627, 0.537, 0xb3ab96);
    p.box(x + s * 6.079, 6.856, 0.246, 0.493, 1.193, 0.25, charcoal);
    p.box(x + s * 6.079, 7.096, 0.333, 0.381, 0.717, 0.143, warm);
  }
  p.box(x, 12.519, 0.167, 11.32, 1.471, 0.289, 0xb2a893);
  p.sign(x, 8.483, 0.328, 3.69, 1.216, "169", charcoal, cream);
  const pieces = 12;
  const pos = (i) => [
    x + 6.72 * Math.cos((i * Math.PI) / pieces),
    10.129 + 2.315 * Math.sin((i * Math.PI) / pieces),
  ];
  for (let i = 0; i < pieces; i++) {
    const [a, h] = pos(i),
      [b, k] = pos(i + 1);
    const tilt = Math.atan2(h - k, a - b);
    const width = Math.hypot(a - b, h - k);
    p.box((a + b) * 0.5, (h + k - 0.136) * 0.5, 0.742, width + 0.019, 0.136, 1.428, 0x78a0a3, tilt);
    p.box((a + b) * 0.5, (h + k - 0.18) * 0.5, 1.447, width + 0.009, 0.18, 0.127, slate, tilt);
    if (fine) p.box(a, h - 0.121, 0.801, 0.089, 0.232, 1.413, charcoalBlue);
  }
}

function factory(f, p) {
  const { w, h, fine, front, mobile } = f;
  if (w < 12 || h < 90) return;
  const n = Math.max(1, Math.floor((w - 3.413) / 14.7));
  const pitch = (w - 3.413) / n;
  p.box(w / 2, h - 2.113, 0.198, w - 0.153, 0.44, 0.374, 0x733c31);
  p.box(w / 2, h - 1.475, 0.361, w - 0.122, 1.271, 0.687, 0xccbea0);
  p.box(w / 2, 13.981, 0.256, w - 0.076, 0.647, 0.481, cream);
  p.box(w / 2, 0.371, 0.171, w - 0.145, 1.19, 0.251, 0x998f83);
  for (let i = 0; i <= n; i++) {
    const x = 1.7065 + i * pitch;
    p.box(x, 0.351, 0.102, 2.644, h - 2.57, 0.198, 0xc3ad8e);
    if (fine) p.box(x - 0.89, 2.356, 0.209, 0.348, h - 4.61, 0.129, 0xa0907a);
  }
  const rise = (h - 16.643) / 7;
  for (let i = 0; i < n; i++) {
    const x = 1.7065 + (i + 0.5) * pitch;
    const width = pitch - 3.466;
    for (let k = 0; k < 8; k++) {
      if (front && !k && i === Math.floor(n / 2)) {
        shelter(p, x, fine);
        continue;
      }
      const y = k ? 16.38 + (k - 1) * rise : 2.128;
      const high = k ? rise - 3.127 : 10.332;
      p.glass(x, y, 0.102, width, high, k ? 0 : 1);
      if (!fine) continue;
      p.box(x, y - 0.29, 0.174, width + 0.568, 0.315, 0.32, 0xd5c6b1);
      if (!mobile || k < 3) {
        p.box(x, y + high * 0.69, 0.155, width, 0.179, 0.145, cream);
        for (const dx of [-0.169, 0.169]) p.box(x + dx * width, y, 0.153, 0.176, high, 0.171, cream);
      }
    }
  }
}

// Between the dark fascia and the original sidewalk, use one pane per
// module. Apply type only on the documented street, never the service return.
function storefront(f, p, label, top, frame = charcoal, seed = 0.853) {
  const { w, fine } = f;
  const n = Math.max(1, Math.floor(w / 15));
  const pitch = (w - 1.21) / n;
  const door = label ? Math.floor(n * 0.5) : -1;
  const display = label === "TAP 151" || label === "THE SCOOP N SCOOTERY" || label === "CASA BIKES";
  p.box(w / 2, top - 0.751, 0.224, w - 0.153, 0.638, 0.437, frame);
  for (let i = 0; i <= n; i++) {
    const x = 0.605 + i * pitch;
    p.box(x, 0.369, 0.146, 0.827, top - 1.14, 0.272, frame);
    if (fine) {
      p.box(x - 0.204, 0.394, 0.211, 0.123, top - 1.17, 0.152, aluminum);
      p.box(x, 0.439, 0.223, 0.871, 0.487, 0.31, slate);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = 0.605 + (i + 0.5) * pitch,
      lit = pitch - 0.83;
    const entrance = door === i;
    p.glass(x, 0.528, 0.107, lit, top - 1.301, (display ? 6 : 2) + (entrance ? 1 : 0), seed);
    p.box(x, 0.329, 0.159, lit, 0.268, 0.236, frame);
    p.box(x, 8.447, 0.158, lit, 0.198, 0.204, frame);
    if (entrance) doors(p, x, Math.min(7.696, lit - 1), fine, frame);
    if (fine) {
      const divisions = Math.max(1, Math.ceil(lit / 5.07));
      for (let j = 1; j < divisions; j++) {
        const dx = lit * (j / divisions - 0.5);
        const low = entrance && Math.abs(dx) < 4 ? 8.57 : 0.575;
        p.box(x + dx, low, 0.172, 0.151, top - low - 0.849, 0.139, frame);
      }
    }
    if (!entrance) continue;
    const width = Math.min(w - 1.651, label.length > 12 ? 20.82 : 15.63);
    p.box(x, 9.252, 0.59, width + 0.193, 0.271, 1.161, aluminum);
    p.box(x, 9.531, 0.547, width, 1.965, 1.071, frame);
    p.sign(x, 9.616, 1.104, width - 0.41, 1.79, label, null, lightInk(label));
  }
}

function lightInk(label) {
  return label === "TAP 151" ? warm : 0xfff0d9;
}

// Horizontal timber planks across the ends and narrow fins alternating
// with glazed pavilions, following the two individual pitched footprints.
function pavilions(f, p) {
  const { w, h, bearing, front, fine } = f;
  if (w < 11 || h < 12) return;
  const side = (bearing > 115 && bearing < 148) || (bearing > 294 && bearing < 320);
  if (side) {
    const n = Math.floor(h / 0.73);
    for (let k = 0; k < n; k++)
      p.box(
        w / 2,
        0.45 + (k * (h - 0.82)) / n,
        0.067,
        w - 0.106,
        0.541,
        0.123,
        [0xb47b4e, 0xc48b5c, 0xb67a50][k % 3],
      );
    p.box(w / 2, 0.35, 0.119, w - 0.208, 0.78, 0.217, slate);
    if (fine) {
      const count = Math.round(w / 1.77);
      for (let i = 0; i < count; i++)
        p.box(((i + 0.5) * w) / count, 0.43, 0.184, 0.119, h - 1.24, 0.168, bark);
    }
  } else {
    storefront(
      f,
      p,
      front ? (f.row === 17872 ? "124" : "144") : "",
      h - 0.56,
      slate,
      f.row === 17872 ? 0.412 : 0.839,
    );
    const fins = front ? Math.round(w / 2.34) : 0;
    for (let i = 0; i < fins; i++) p.box(((i + 0.5) * w) / fins, h - 1.29, 0.689, 0.174, 0.76, 1.341, oak);
  }
  p.box(w / 2, h - 0.491, 0.498, w - 0.131, 0.452, 0.984, charcoal);
}

function morgan(f, p) {
  const { w, h, front, fine } = f;
  if (w < 10 || h < 19) return;
  storefront(f, p, front ? "CASA BIKES" : "", 16.313, slate, 0.121);
  const glazing = h > 40 ? 16.93 : 14.22;
  const n = Math.max(1, Math.round(w / 6.7));
  const pitch = (w - 0.911) / n;
  p.box(w / 2, 15.769, 0.364, w - 0.097, 2.234, 0.716, bark);
  p.box(w / 2, 17.81, 0.294, w - 0.211, 0.312, 0.581, oak);
  p.box(w / 2, 18.112, 0.158, w - 0.195, 0.411, 0.295, charcoal);
  p.box(w / 2, h - 0.86, 0.323, w - 0.096, 0.702, 0.638, charcoal);
  for (let i = 0; i < n; i++) {
    const x = 0.4555 + (i + 0.5) * pitch;
    const opaque = i % 7 === 3 || i === n - 1;
    if (!opaque) {
      p.glass(x, 18.58, 0.11, pitch - 0.178, glazing, 5);
      if (fine) p.box(x, 29.544, 0.173, pitch - 0.082, 0.15, 0.147, charcoalBlue);
    } else p.box(x, 18.58, 0.144, pitch - 0.153, glazing, 0.263, oak);
    p.box(x - pitch * 0.5, 18.49, 0.235, 0.218, glazing + 0.132, 0.415, slate);
    if (fine && opaque)
      for (let j = 0; j < 15; j++)
        p.box(x, 18.63 + (j * (glazing - 0.134)) / 15, 0.194, pitch - 0.244, 0.142, 0.29, 0xc58a57);
  }
  if (fine) for (let k = 0; k < 4; k++) p.box(w / 2, 15.835 + 0.476 * k, 0.659, w - 0.15, 0.299, 0.205, oak);
}

// Gray precast bays alternate with darker strips of metal and projecting
// mullion caps. Keep the retail podium and two upper bands independent of
// the towers, which begin over 38 feet above the street.
function park(f, p) {
  const { w, h, base, bearing, front, fine, mobile } = f;
  const peak = h + base;
  if (w < 6.2 || base > 226.8) return;
  if (!base) {
    const east = bearing > 123 && bearing < 133;
    const label = front ? "PARK 151" : east && w > 66 && w < 71 ? "TAP 151" : "";
    storefront(f, p, label, 15.85, slate, label === "TAP 151" ? 0.845 : 0.899);
    p.box(w / 2, 15.493, 0.308, w - 0.134, 1.812, 0.597, oak);
    if (fine)
      for (let k = 0; k < 3; k++) p.box(w / 2, 15.691 + k * 0.547, 0.591, w - 0.343, 0.134, 0.151, bark);
    const n = Math.max(1, Math.round(w / 14.4)),
      bay = (w - 0.614) / n;
    for (let i = 0; i < n; i++) {
      const x = 0.307 + bay * (i + 0.5);
      for (let k = 0; k < 2; k++) {
        const y = 17.523 + k * 10.383;
        p.glass(x, y, 0.109, bay - 1.09, 8.533, 0);
        if (fine) p.box(x, y, 0.184, 0.15, 8.581, 0.198, slate);
        p.box(x, y + 8.487, 0.149, bay - 0.77, 1.128, 0.268, bark);
      }
      p.box(x - bay * 0.5, 17.15, 0.153, 0.587, 21.371, 0.256, oak);
    }
    p.box(w / 2, 38.26, 0.304, w - 0.219, 0.44, 0.591, aluminum);
  }
  if (peak < 60) return;
  const cap = Math.min(peak, 228.051);
  const n = Math.max(1, Math.round(w / 10.413)),
    pitch = (w - 0.692) / n;
  // A pale precast lintel gathers two stories across each stack of rooms.
  for (let k = 0; k < 18; k += 2) {
    const y = 38.79 + 11.05 * k - base;
    if (y >= 0 && y + 1.056 < cap - base) p.box(w / 2, y, 0.233, w - 0.391, 0.949, 0.449, 0xc6c5b8);
  }
  for (let i = 0; i < n; i++) {
    const x = 0.346 + pitch * (i + 0.5),
      lit = pitch - 0.859;
    const low = Math.max(0.129, 38.81 - base);
    const rail = i % 4 === 1 && lit > 6.42;
    const length = cap - base - low;
    if (length > 1) {
      p.box(x, low, 0.078, lit + 0.191, length, 0.129, i % 3 === 1 ? 0x60696e : 0x737d80);
      p.box(x - pitch * 0.5, low, 0.221, 0.591, length, 0.397, 0xd8d5c9);
    }
    for (let k = 0; k < 17; k++) {
      const y = 39.45 + k * 11.05 - base;
      if (y < 0 || y + 9.687 > cap - base) continue;
      p.glass(x, y, 0.162, lit, 8.919, (i + Math.floor(f.bearing)) % 5 === 0 ? 5 : 0);
      if (fine) {
        p.box(x + 0.128 * lit, y, 0.226, 0.141, 8.964, 0.141, charcoal);
        if (!mobile) p.box(x, y + 6.486, 0.211, lit, 0.14, 0.149, slate);
        if (rail && k % 3 !== 2 && !mobile) {
          p.box(x, y - 0.19, 0.641, lit + 0.549, 0.236, 1.248, aluminum);
          p.box(x, y + 3.012, 1.223, lit + 0.185, 0.123, 0.132, charcoal);
          for (const s of [-1, 1]) p.box(x + s * (lit / 2), y, 1.222, 0.097, 3.046, 0.116, charcoal);
        }
      }
    }
  }
  if (peak > 230 && base < 120) {
    const low = 228.052 - base;
    p.box(w / 2, low, 0.063, w - 0.25, h - low - 0.306, 0.112, 0x798083);
    for (let i = 0; i < n; i++)
      p.box(0.346 + (i + 0.5) * pitch, low + 4.03, 0.123, pitch - 0.933, 8.24, 0.113, slate);
  }
}

function zinc(f, p) {
  const { w, h, base, front, fine, mobile } = f;
  if (w < 12 || h < 11 || base > 115) return;
  if (!base) storefront(f, p, front ? "THE SCOOP N SCOOTERY" : "", 15.91, slate, front ? 0.615 : 0.905);
  if (h + base < 30) return;
  const levels = Math.max(1, Math.round((h + base - 17.9) / 9.689));
  const pitch = (h + base - 18.26) / levels;
  const count = Math.max(1, Math.round(w / 12.531)),
    bay = (w - 1.347) / count;
  const low = Math.max(0, 16.91 - base);
  p.box(w / 2, h - 0.676, 0.318, w - 0.119, 0.558, 0.587, 0xe6ded1);
  for (let i = 0; i < count; i++) {
    const x = 0.6735 + (i + 0.5) * bay,
      right = i % 3 === 1;
    const off = right ? 0.14 : -0.091;
    const lit = bay * (right ? 0.661 : 0.795);
    p.box(x + off * bay, low, 0.052, lit + 0.526, h - low - 0.794, 0.096, right ? 0x33424a : 0x85949a);
    p.box(x - bay * 0.5, low, 0.173, 0.439, h - low - 0.876, 0.332, slate);
    for (let k = 0; k < levels; k++) {
      const y = low + k * pitch + 0.236;
      if (y + pitch - 0.6 > h) continue;
      p.glass(x + off * bay, y, 0.132, lit, pitch - 1.783, right ? 5 : 0);
      if (fine && (!mobile || k < 4)) {
        p.box(x + off * bay, y, 0.172, 0.172, pitch - 1.73, 0.19, slate);
        p.box(x + off * bay, y + pitch - 1.821, 0.193, lit + 0.212, 0.277, 0.286, aluminum);
      }
    }
  }
}

export function drawCrossing(f, p) {
  if (f.row === 17463 || f.row === 17464) p.box(f.w / 2, 0.1, 0.06, f.w - 0.1, 0.3, 0.12, 0x9a9d9e);
  else if (f.row === 6690) factory(f, p);
  else if (f.row === 7303) zinc(f, p);
  else if (f.row === 17200) morgan(f, p);
  else if (f.row === 17783) park(f, p);
  else pavilions(f, p);
  return true;
}
