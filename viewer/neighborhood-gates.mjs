import { gates as harvard } from "./neighborhood-harvard-gates.mjs";

export const gates = [
  ...harvard,
  // Right-hand entrance of St. Augustine’s. See NEIGHBORHOOD-TECH.md.
  {
    row: 3819,
    id: 12962,
    path: [
      12680, -70352, 12738, -70430, 13024, -70636, 13028, -70625, 13088, -70685, 12525, -71410, 12454, -71507,
      12105, -71236,
    ],
    segment: 6,
    from: 0.236,
    to: 0.451,
  },
  // Roofed approach at 2240 Mass Ave. See NEIGHBORHOOD-WEST.md.
  {
    row: 12942,
    id: 7835,
    path: [-39654, 58001, -39648, 58006, -39356, 57658],
    segment: 1,
    from: 0.784,
    to: 0.94,
  },
  // Amigos entrance from Upton. See NEIGHBORHOOD-TECH.md.
  {
    row: 4531,
    id: 3427,
    path: [10606, -55583, 10204, -55261, 9481, -54695, 9308, -54554],
    segment: 1,
    from: 0.518,
    to: 0.615,
  },
  // Short front-yard breaks on Prospect where the survey joins
  // the gate to the rest of the railing. See NEIGHBORHOOD-MID.md.
  { row: 14632, id: 2256, path: [26572, -38220, 26780, -37833], segment: 0, from: 0.427, to: 0.587 },
];

// Match each cut against an entire survey run. Adjacent lengths retain
// the source type, width, timber/iron choice and the original endpoints.
// Fractions run from vertex "segment" to the next vertex on that run.
export function gateOpenings(sites, gates) {
  if (!sites?.size) return;
  const cuts = new Map();
  for (const gate of gates) {
    if (!sites.has(gate.row)) continue;
    if (!cuts.has(gate.id)) cuts.set(gate.id, []);
    cuts.get(gate.id).push(gate);
  }
  if (!cuts.size) return;
  return (id, kind, path) => {
    if (kind !== "FENCE" || !cuts.has(id)) return;
    const matched = cuts
      .get(id)
      .filter((gate) => gate.path.length === path.length && gate.path.every((a, i) => a === path[i]));
    if (!matched.length) return;
    const parts = [];
    let run = path.slice(0, 2);
    for (let i = 2; i < path.length; i += 2) {
      const gaps = matched.filter((g) => g.segment === i / 2 - 1).sort((a, b) => a.from - b.from);
      const at = (t) => [
        path[i - 2] + t * (path[i] - path[i - 2]),
        path[i - 1] + t * (path[i + 1] - path[i - 1]),
      ];
      let end = 0;
      for (const { from, to } of gaps) {
        // Decline overlapping cuts instead of producing a backward segment.
        if (!(end <= from && from < to && to <= 1)) return;
        if (from > end) run.push(...at(from));
        if (run.length > 2) parts.push(run);
        run = at(to);
        end = to;
      }
      if (end < 1) run.push(path[i], path[i + 1]);
    }
    if (run.length > 2) parts.push(run);
    return parts;
  };
}
