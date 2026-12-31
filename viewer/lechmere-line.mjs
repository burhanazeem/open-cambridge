// The Green Line viaduct through Lechmere, opened in 2022. The deck edges and
// heights come from the 2021 laser survey. See walk/DISTRICT-KENDALL.md.
// Local feet east and north, heights in NAVD88 feet. Each row crosses the
// viaduct: the southwest edge of the deck, then the northeast edge.
export const edges = [
  [8688.3, -1689.5, 8711.9, -1653.6], [8726.1, -1723.3, 8747, -1690.4], [8765.6, -1754.3, 8786, -1722.3],
  [8802.6, -1789.5, 8823.4, -1756.8], [8844.6, -1816, 8862.9, -1787.3], [8884.4, -1846.9, 8902.3, -1819],
  [8923, -1880, 8940.8, -1851.6], [8963.1, -1909.7, 8982.9, -1878.4], [9004.2, -1938.2, 9024.5, -1906],
  [9045.8, -1965.9, 9067.3, -1932.1], [9085.9, -1996.1, 9108.9, -1959.8], [9127.5, -2023.8, 9152.2, -1985],
  [9169.1, -2051.5, 9195.5, -2010.1], [9211.3, -2078.3, 9238.7, -2035.3], [9256.2, -2109.4, 9281.7, -2059.5],
  [9301.6, -2139.6, 9324.6, -2085.2], [9342.2, -2169, 9369.1, -2108.4], [9386.3, -2196, 9412.8, -2133.4],
  [9426.8, -2222.9, 9456.5, -2157.3], [9463.6, -2245.2, 9498.5, -2182.2], [9494.5, -2266, 9537.4, -2207.9],
  [9527.1, -2290.4, 9577.5, -2236.3], [9560.7, -2315.8, 9617, -2266.2], [9591.8, -2341.4, 9656.9, -2298.5],
  [9627.9, -2374.5, 9694.8, -2334.4], [9665.4, -2409.8, 9731, -2371.4], [9699.4, -2446.3, 9765.6, -2411.1],
  [9734, -2485.9, 9797, -2447.1], [9770.1, -2525.3, 9822.2, -2477], [9803.4, -2562.6, 9853.2, -2516.4],
  [9837.4, -2599.3, 9885, -2555.1], [9872.9, -2634.6, 9917.6, -2593.1], [9912.1, -2670.1, 9945.6, -2621.5],
  [9952, -2702.1, 9980.6, -2656.3], [9992.8, -2731.1, 10018.2, -2690.4], [10034.1, -2759.3, 10056.9, -2722.8],
  [10075.8, -2786.5, 10097.3, -2752.8], [10117, -2813.7, 10138.7, -2781.2], [10159.2, -2840.6, 10180.8, -2808.2],
  [10201.3, -2867.5, 10223, -2835.1], [10243.4, -2894.5, 10265.7, -2861.2], [10285.6, -2921.4, 10307.2, -2889],
  [10327.7, -2948.4, 10349.4, -2915.9], [10369.8, -2975.3, 10391.5, -2942.9], [10411.2, -3003.1, 10433.1, -2970.9],
  [10452.3, -3031.4, 10473.9, -3000], [10494.6, -3058.1, 10515, -3028.4], [10536.3, -3085.6, 10557.3, -3055.2],
  [10577.5, -3114, 10597.4, -3085.2], [10618.7, -3142.3, 10638.5, -3113.5],
];
// Track-bed height above sea level by row. It falls to 40 feet past Water Street.
const bed = [45.6, 45, 44.2, 43.3, 42.6, 42, 41.4, 41, 40.8, 40.5, 40.3, 40.2];
export const level = (s) => {
  const k = Math.max(0, Math.min(edges.length - 1, s)), i = Math.min(edges.length - 2, Math.floor(k));
  const at = (j) => bed[j] ?? 40.1;
  return at(i) + (at(i + 1) - at(i)) * (k - i);
};
export const RAIL = 0.6;

// `s` counts rows, so one step is about 50 feet. `o` runs in feet from the
// southwest edge, or from the northeast edge when it is negative.
export function place(s, o) {
  const k = Math.max(0, Math.min(edges.length - 1, s)), i = Math.min(edges.length - 2, Math.floor(k)), t = k - i;
  const [a, b, c, d] = edges[i].map((v, j) => v + (edges[i + 1][j] - v) * t), w = Math.hypot(c - a, d - b), u = [(c - a) / w, (d - b) / w];
  return o < 0 || Object.is(o, -0) ? [c + u[0] * o, d + u[1] * o] : [a + u[0] * o, b + u[1] * o];
}
export const width = (s) => Math.hypot(place(s, -0)[0] - place(s, 0)[0], place(s, -0)[1] - place(s, 0)[1]);
// Unit vector along the viaduct toward Boston.
export function heading(s, o = 0) {
  const a = place(Math.max(0, s - 0.3), o), b = place(Math.min(edges.length - 1, s + 0.3), o), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
}
export const TRACK = 11.6, platform = [21.6, 28.7];

// The published line runs down the middle for both directions. Put each on its
// own track, keeping right, with rails at the measured height. `level` holds
// sea-level heights and is null where the published line continues as before.
export function seatLechmere(line) {
  const last = edges.length - 1;
  const middle = (s) => { const a = place(s, 0), b = place(s, -0); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const hit = line.map(([x, y]) => {
    let best = [Infinity, 0];
    for (let s = 0; s <= last; s += 0.1) { const [X, Y] = middle(s), d = Math.hypot(X - x, Y - y); if (d < best[0]) best = [d, s]; }
    return best[0] < 60 && best[1] > 0.4 && best[1] < last - 0.4 ? best[1] : null;
  });
  const first = hit.findIndex((s) => s !== null), end = hit.findLastIndex((s) => s !== null);
  if (first < 0 || first === end) return null;
  const inbound = hit[end] > hit[first], steps = [];
  for (let s = 0.5; s <= last - 1; s += 0.5) steps.push(s);
  if (!inbound) steps.reverse();
  const side = inbound ? TRACK : -TRACK;
  return {
    line: [...line.slice(0, first), ...steps.map((s) => place(s, side)), ...line.slice(end + 1)],
    level: [...line.slice(0, first).map(() => null), ...steps.map((s) => level(s) + RAIL), ...line.slice(end + 1).map(() => null)],
    from: first, to: end + 1,
  };
}
