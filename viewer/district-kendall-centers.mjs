// Cambridge Center. Wrap the low glass frontage separately from the office
// floors. The plaza entrance at 245 is a different door on the 255 building.
import { doors } from "./district-kendall-labs.mjs";

const bronze = 0x454441,
  mullion = 0x888e8d,
  graphite = 0x313c41,
  granite = 0xbcb5a5;
const clear = 0xc2d7d6,
  bronzeGlass = 0x535b59,
  pewter = 0x959b99;

// A continuous storefront with narrow metal cover plates and transom lights.
// Limit party-wall ends and use the same number of bays at both detail levels.
function arcade(f, p, left, right, height, entry, seed, frame) {
  const { fine } = f;
  const width = right - left;
  const count = Math.max(1, Math.floor(width / 8));
  const bay = width / count;
  const mid = (right + left) / 2;
  let lobby = null;
  p.box(mid, 0.244, 0.114, width, 0.352, 0.197, granite);
  for (let j = 0; j < count; j++) {
    const x = left + bay * (j + 0.5);
    const door = j === entry;
    const interior = door || j < 6 ? seed : j < 11 ? 0.338 : 0.592;
    p.glass(x, 0.591, 0.102, bay - 0.18, 9.615, door ? 3 : 2, interior);
    p.glass(x, 10.216, 0.104, bay - 0.18, height - 10.405, 5);
    if (door) {
      doors(p, x, Math.min(7.306, bay - 0.35), fine, frame);
      lobby = x;
    } else if (fine) {
      p.box(x, 0.598, 0.168, 0.093, height - 0.875, 0.108, frame);
      p.box(x, 1.124, 0.164, bay - 0.213, 0.155, 0.129, frame);
    }
  }
  for (let i = 0; i <= count; i++) {
    const x = left + i * bay;
    p.box(x, 0.373, 0.141, 0.201, height - 0.584, 0.173, frame);
    if (fine && i % 3 === 0) p.box(x, 0.389, 0.254, 0.38, height - 0.783, 0.167, mullion);
  }
  p.box(mid, 8.339, 0.208, width, 0.202, 0.142, frame);
  p.box(mid, height - 0.412, 0.21, width, 0.317, 0.216, frame);
  return lobby;
}

// Long ribbons of dark-edged windows over a three-floor shop base.
export function five(f, p, study) {
  const { w, h, fine, mobile, front, base, bearing } = f;
  if (w < 8 || h < 12 || base > 158) return true;
  const podium = base + h < 61;
  const side = bearing > 269 && bearing < 282;
  const atGrade = !base;
  const publicSide = front || side || (bearing > 175 && bearing < 195);
  const ground = atGrade ? Math.min(15.82, h - 0.493) : 0;
  if (atGrade) {
    const entry = front ? Math.floor((w / 8) * 0.61) : side && w > 50 ? Math.floor((w / 8) * 0.58) : -1;
    const x = arcade(f, p, 0.74, w - 0.74, ground, entry, publicSide ? 0.188 : 0.816, bronze);
    if (x !== null) {
      p.box(x, 10.292, 0.819, 18.25, 0.353, 1.54, bronze);
      p.box(x, 10.55, 0.848, 18.46, 0.189, 1.55, pewter);
      if (front) p.sign(x, 10.921, 0.337, 13.66, 2.372, "355  MAIN", 0x333e40, 0xfaf4e6);
    }
    if (fine && publicSide && w > 18)
      for (let j = 0; j < 3; j++)
        p.box(w / 2, ground - 2.813 + j * 0.384, 0.274, w - 0.427, 0.146, 0.239, bronze);
  }
  if (h - ground < 6) return true;
  // The west podium ends at 55.34 ft. Match the same datum across
  // all stepped faces, with two taller bays under the office ribbons.
  const levels = study.floors - 3;
  const low = 16.4,
    high = 55.34;
  const n = Math.max(1, Math.round((w - 2.4) / (fine ? 8.13 : 15.84)));
  const bay = (w - 2.4) / n;
  const first = base > 52 ? 2 : 0,
    last = podium ? 2 : levels + 2;
  for (let k = first; k < last; k++) {
    const story = k < 2 ? (high - low) / 2 : (163.01 - high - 2.47) / levels;
    const y = (k < 2 ? low + k * story : high + (k - 2) * story) - base + story * 0.19;
    const vision = story * (k < 2 ? 0.601 : 0.677);
    if (y < 0.1 || y + vision > 0.98 * h) continue;
    p.box(w / 2, y - 0.101, 0.044, w - 2.06, vision + 0.254, 0.069, bronzeGlass);
    for (let j = 0; j < n; j++) {
      const x = 1.2 + (j + 0.5) * bay;
      p.glass(x, y, 0.103, bay - 0.204, vision, 1);
      if (fine && (!mobile || k < 3)) p.box(x, y, 0.139, 0.104, vision, 0.094, bronze);
    }
    if (fine) {
      p.box(w / 2, y - 0.192, 0.158, w - 1.953, 0.197, 0.263, bronze);
      p.box(w / 2, y + vision, 0.117, w - 2.012, 0.156, 0.174, 0x746257);
    }
  }
  p.box(w / 2, h - 0.528, 0.132, w - 0.202, 0.447, 0.217, 0x655849);
  return true;
}

// Handle the tall elevator atrium and the original address canopy separately.
// The center mullion at the latter is rounded to suggest the revolving door.
function entranceHall(f, p) {
  const { w, fine } = f;
  const divide = w - 54;
  const x = arcade(f, p, 0.6, divide - 0.25, 16.132, 3, 0.824, graphite);
  const atrium = arcade(f, p, divide + 0.25, w - 0.6, 16.132, 2, 0.85, mullion);
  const center = (divide + w) / 2;
  const clearWidth = w - divide;
  p.box(divide, 0.47, 0.161, 0.785, 32.771, 0.29, granite);
  p.box(divide / 2, 16.069, 0.114, divide - 0.66, 1.744, 0.182, graphite);
  for (let i = 0; i < 7; i++) {
    const x = divide + 0.5 + ((clearWidth - 1) / 7) * (i + 0.5);
    p.glass(x, 16.155, 0.088, (clearWidth - 1) / 7 - 0.127, 16.224, 5);
    if (fine) p.box(x, 16.181, 0.122, 0.089, 16.197, 0.104, mullion);
  }
  for (let i = 1; i <= 3; i++)
    p.box(center, 16.017 + 4.065 * i, 0.151, clearWidth - 0.692, 0.116, 0.136, pewter);
  p.box(center, 32.347, 0.21, clearWidth - 0.421, 0.529, 0.366, pewter);
  p.box(atrium, 9.561, 0.73, 18.871, 0.297, 1.388, mullion);
  p.sign(atrium, 10.365, 0.224, 9.48, 2.081, "245", null, 0xf3f1e7);
  for (const dx of [-12.48, -4.066, 4.066, 12.48]) p.column(x + dx, 0.504, 0.18, 0.419, 10.682, pewter);
  p.column(x, 0.513, 0.188, 0.315, 7.55, graphite);
  p.box(x, 8.021, 0.259, 8.271, 0.956, 0.287, pewter);
  p.box(x, 9.151, 0.779, 29.251, 0.339, 1.471, graphite);
  p.box(x, 9.49, 0.819, 29.46, 0.581, 1.54, clear);
  p.box(x, 10.07, 1.57, 29.438, 0.101, 0.081, mullion);
  p.box(x, 10.598, 0.127, 18.346, 3.237, 0.174, 0x303d40);
  p.sign(x, 10.781, 0.268, 17.622, 2.981, "255 MAIN", null, 0xf4f4eb);
  if (fine) {
    for (let i = -3; i <= 3; i++) p.box(x + 3.813 * i, 9.027, 0.761, 0.082, 0.117, 1.401, 0xe1ecdc);
    p.box(x, 14.196, 0.17, 24.592, 0.119, 0.117, mullion);
  }
}

export function one(f, p, study) {
  const { w, h, fine, mobile, front, base } = f;
  if (w < 7 || h < 10) return true;
  const podium = h + base < 59;
  const ground = base ? 0 : Math.min(16.63, h - 0.18);
  const upper = base ? 0 : ground + 0.94;
  if (!base) {
    if (front) entranceHall(f, p);
    else arcade(f, p, 0.551, w - 0.551, ground, -1, 0.82, graphite);
  }
  if (h - upper < 6) return true;
  const levels = podium ? Math.max(1, Math.round((h - upper) / 14.944)) : study.floors - (base ? 2 : 1);
  const pitch = (h - upper - 1.388) / levels;
  for (let k = 0; k < levels; k++) {
    const y = upper + pitch * k;
    const run = front && !k ? w - 54 : w;
    const count = Math.max(1, Math.round(run / 14.741));
    const bay = (run - 1.36) / count;
    const span = bay * (podium || !k ? 0.892 : 0.82);
    const vision = pitch * 0.689;
    const bottom = y + pitch * 0.148;
    for (let j = 0; j < count; j++) {
      const x = 0.68 + (j + 0.5) * bay;
      p.glass(x, bottom, 0.101, span, vision, 1);
      if (fine && (!mobile || k < 3)) {
        p.box(x, bottom, 0.152, 0.137, vision, 0.14, bronze);
        if (k < 4) p.box(x, bottom + vision * 0.74, 0.162, span, 0.125, 0.147, bronze);
      }
    }
    if (fine || k % 3 === 0) p.box(run / 2, bottom - 0.264, 0.133, run - 0.982, 0.26, 0.192, 0x87695b);
  }
  p.box(w / 2, h - 0.744, 0.129, w - 0.232, 0.497, 0.223, graphite);
  return true;
}
