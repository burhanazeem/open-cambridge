// Walk and Circuit flatten the upper roadway onto the rotary. The generic
// lawn fill otherwise runs between the decks and alongside the parapets.
// All distances are in local feet from the inner edge of the south deck.
// The standalone drive has its own raised model and markings.
import * as T from "three";

const cream = new T.Color(0xedeadc),
  yellow = new T.Color(0xffc656);
const rock = new T.Color(0xa8a091),
  edge = new T.Color(0x847d70);
const strips = [
  [-24.35, -21.67, rock],
  [-0.14, 3.25, rock],
  [24.66, 27.35, rock],
  [-21.25, -20.87, cream],
  [-1.43, -1.05, yellow],
  [4.05, 4.43, yellow],
  [23.75, 24.13, cream],
  [-11.11, -10.75, cream, true],
  [13.84, 14.2, cream, true],
];

export function reidDeck(streets, x, y) {
  if (Math.abs(x - 334) > 1150 || Math.abs(y + 8588) > 1030) return;
  const a = streets.roads?.[49]?.[0],
    b = streets.roads?.[50]?.[0];
  // Skip a nonmatching snapshot instead of drawing over another street.
  if (
    !(
      a?.[0] === -375 &&
      a[1] === -83430 &&
      a[10] === 3290 &&
      a[11] === -86144 &&
      b?.[0] === 3290 &&
      b[1] === -86144 &&
      b[16] === 7083 &&
      b[17] === -88428
    )
  )
    return;
  return [...a.slice(0, 12), ...b.slice(2, 18)];
}

export function reidFinish(line, walk, solid) {
  const old = walk.axis;
  walk.axis = [0.803, -0.596];
  let run = 0;
  function normal(i) {
    const a = Math.max(0, i - 2),
      b = Math.min(i + 2, line.length - 2);
    const dx = line[b] - line[a],
      dy = line[b + 1] - line[a + 1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  }
  for (let i = 2; i < line.length; i += 2) {
    const a = line[i - 2] / 10,
      b = line[i - 1] / 10;
    const dx = line[i] / 10 - a,
      dy = line[i + 1] / 10 - b;
    const length = Math.hypot(dx, dy);
    if (!length) continue;
    const u = normal(i - 2),
      v = normal(i);
    const pt = (s, k, h) => [
      a + k * u[0] + ((dx + k * (v[0] - u[0])) * s) / length,
      b + k * u[1] + ((dy + k * (v[1] - u[1])) * s) / length,
      h,
    ];
    for (const [l, r, tint, dash] of strips) {
      if (tint === rock) {
        walk.quad(pt(0, l, 0.334), pt(length, l, 0.334), pt(length, r, 0.334), pt(0, r, 0.334), tint);
        for (const side of [l, r])
          solid.quad(
            pt(0, side, 0),
            pt(length, side, 0),
            pt(length, side, 0.334),
            pt(0, side, 0.334),
            edge,
            run,
            run + length,
          );
        continue;
      }
      // Preserve the survey strips on the approaches. The middle 600 ft
      // use the same illustrative ten-foot dashes as the raised drive.
      const start = Math.max(0, 205 - run),
        end = Math.min(length, 807 - run);
      const ink = (s, t) => {
        if (t > s) solid.quad(pt(s, l, 0.032), pt(t, l, 0.032), pt(t, r, 0.032), pt(s, r, 0.032), tint);
      };
      if (!dash) ink(start, end);
      else
        for (let d = Math.floor(run / 40) * 40 - run; d < end; d += 40)
          ink(Math.max(d, start), Math.min(end, d + 10));
    }
    run += length;
  }
  walk.axis = old;
}

// Only the two lower rotary curb lines crossing the upper carriageways
// need clipping. Keep both outside tails and all the original source data.
export function reidCurbs(line) {
  const inner = line.length === 120 && line[0] === 4727 && line[1] === -87500 && line[119] === -87500;
  const outer = line.length === 104 && line[0] === -505 && line[1] === -83606 && line[103] === -83225;
  if (!inner && !outer) return [line];
  return outsideDeck(line);
}

// One ring of lower rotary paint also crosses the road. The start of
// each rotated ring is under the upper road, leaving exactly two visible
// arcs. Stitch inner to outer on the corresponding side of the bridge.
export function reidMarkings(poly) {
  const [outer, inner] = poly;
  if (
    !(
      outer[0] === 4711 &&
      outer[1] === -87539 &&
      outer.length === 124 &&
      inner?.[0] === 4767 &&
      inner[1] === -87432 &&
      inner.length === 124
    )
  )
    return [poly];
  const arcs = (a, i) => outsideDeck([...a.slice(i), ...a.slice(0, i + 2)]);
  const a = arcs(outer, 56),
    b = arcs(inner, 0);
  if (a.length !== 2 || b.length !== 2) return [poly];
  const [north, south] = a,
    [northIn, southIn] = b;
  return [[[...north, ...northIn]], [[...south, ...southIn]]];
}

function outsideDeck(line) {
  const runs = [];
  let part = [];
  for (let i = 2; i < line.length; i += 2) {
    const x = line[i - 2],
      y = line[i - 1],
      dx = line[i] - x,
      dy = line[i + 1] - y;
    let lo = 0,
      hi = 1;
    // Liang-Barsky clipping in the local deck axes, in tenths of feet.
    for (const [u, v, left, right] of [
      [0.803, -0.595, -1460, 2200],
      [0.595, 0.803, -244, 276],
    ]) {
      const a = (x - 3290) * u + (y + 86144) * v,
        d = dx * u + dy * v;
      if (!d) {
        if (a < left || a > right) hi = -1;
        continue;
      }
      const t = (left - a) / d,
        s = (right - a) / d;
      lo = Math.max(lo, Math.min(s, t));
      hi = Math.min(hi, Math.max(s, t));
    }
    if (!part.length) part.push(x, y);
    if (hi <= lo) part.push(line[i], line[i + 1]);
    else {
      if (lo > 0) part.push(x + dx * lo, y + dy * lo);
      if (part.length >= 4) runs.push(part);
      part = hi < 1 ? [x + dx * hi, y + dy * hi, line[i], line[i + 1]] : [];
    }
  }
  if (part.length >= 4) runs.push(part);
  return runs;
}
