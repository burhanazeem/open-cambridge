import { RANGE, SHOULDER } from "./walker.mjs";

// A feed point can lie right in the threshold. On these approaches, look
// along the open plaza or sidewalk with room to walk forward. Each entry
// is the known door, the landing (east/north feet) and the walking yaw.
const approaches = {
  "door-knncl-nbhotel": [7019, -5518.4, 7025.6, -5510.9, 8 * Math.PI / 9],
  "door-knncl-sbmain": [7015.1, -5676.2, 7009.1, -5670.2, -5 * Math.PI / 6],
  "door-alfcl-russell": [-7475.8, 6560.1, -7469.8, 6554.1, -2 * Math.PI / 3],
};

export function subwayLanding(entrances, exits, heading, walls, surfaces) {
  const clear = ([x, y]) => !walls.inside(x, y) && !surfaces.road(x, y);
  for (const door of exits) {
    if (!clear(door)) continue;
    for (const [name, [east, north, x, y, yaw]] of Object.entries(approaches)) {
      // Only use a checked approach when the same entrance is still at
      // the checked position. Preserve the direction-specific exit set.
      if (entrances[name] !== door || east !== door[0] || north !== door[1]) continue;
      const s = Math.sin(yaw), c = Math.cos(yaw);
      if (clear([x, y]) && walls.reach(x, y, 12 * s, 12 * c) === 1 &&
          [-SHOULDER, 0, SHOULDER].every(side =>
            walls.reach(x, y, -s * RANGE + c * side, -c * RANGE - s * side) === 1))
        return { door, point: [x, y], yaw };
    }
    return { door, point: door, yaw: heading };
  }
}
