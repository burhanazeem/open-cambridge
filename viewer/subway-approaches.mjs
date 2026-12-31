// Illustrated pedestrian areas. The underlying curb, sidewalk, gate and
// wall inventories stay intact. Walk grades this batch with the pavement.
import { Color } from "three";
import { Batch } from "./ground.js";
import { gateOpenings } from "./neighborhood-gates.mjs";
import { crossing } from "./district-kendall-crossing.mjs";
import { studies } from "./district-subway.mjs";

// The former fence in front of the O’Brien Highway tower bends away
// from its sidewalk. Open just the part facing the entrance plaza.
const highway = [
  97962,-25383,98038,-25424,98000,-25517,98029,-25635,98206,-25885,98281,-25970,
  98428,-26115,98927,-26543,99328,-26870,99731,-27140,100248,-27499,101664,-28467,
  102053,-28726,102480,-29033,102528,-29045,102580,-29030,102633,-28979,
];
const cuts = [
  { row: 17464, id: 19517, path: highway, segment: 2, from: 0.32, to: 1 },
  { row: 17464, id: 19517, path: highway, segment: 3, from: 0, to: 0.95 },
];
// At Second Street the generic fence closes the open end of the stair.
// Its side walls and rails are now drawn as part of the stair surround.
for (const [kind, id, path] of [
  ["WALL", 7395, [73702,-56296,73523,-56279,73533,-56191,73705,-56207]],
  ["FENCE", 1989, [73692,-56282,73546,-56263,73556,-56188,73702,-56208,73692,-56282]],
]) {
  for (let segment = 0; segment < path.length / 2 - 1; segment++)
    cuts.push({ row: "second", kind, id, path, segment, from: 0, to: 1 });
}

export function stationApproaches(group, x, y, sites, walk, mobile = false, overlap = 0) {
  const near = (e,n) => Math.hypot(e - x, n - y) <= (mobile ? 340 : 435) + overlap;
  const active = new Set();
  let paving;
  function apron(e, n, angle, points, brick = false) {
    if (!paving) {
      paving = new Batch(walk);
      paving.alignSlabs = true;
      paving.types = [];
    }
    const u = Math.cos(angle), v = Math.sin(angle);
    const ring = points.flatMap(([t,s]) => [
      10 * (e + u * t + v * s), 10 * (n + v * t - u * s),
    ]);
    paving.kind = brick ? 2 : 0;
    // The Russell plaza reuses the paved trail beside the entrance.
    // Other plazas meet the underside of the surveyed sidewalks.
    paving.plane([ring], brick ? 0.415 : 0.363, new Color(brick ? 0xcd9986 : 0xf5f4ee), [u,v]);
  }
  if (sites.get(17463) === crossing[17463] && near(9529, -2235)) {
    // West busway, bike racks and the path to North First Street.
    apron(9529, -2234.9, 2.529, [
      [-78,-19],[-24,-19],[-24,-0.5],[23,-0.5],[23,-23],[53,-23],
      [53,14],[32,29],[-34,29],[-70,21],[-78,13],
    ]);
  }
  if (sites.get(17464) === crossing[17464] && near(9825.23, -2553.15)) {
    active.add(17464);
    apron(9828.95, -2557.35, -0.8459, [
      [-20.7,-0.4],[20.9,-0.4],[21,13],[13,25],[-11.5,27],[-19,22.1],[-20.7,16.8],
    ]);
  }
  if (sites.get(13373) === studies[13373] && near(-7479.4, 6555)) {
    apron(-7479.4, 6555, 0.0066, [
      [-104,-0.3],[0.3,-0.3],[0.3,-42],[13,-42],[22,-32],[29,-5],
      [23,19],[14,27],[-104,27],
    ], true);
  }
  if (near(7009.5,-5571.85) || near(7014.35,-5518.55)) {
    apron(7009.5, -5571.85, -0.1244, [
      [-8,-0.3],[5.8,-0.3],[4.8,-53.9],[-9,-53.9],[-9,-65],[11,-65],
      [25,-51],[25,20],[-8,17],
    ]);
  }
  if (near(7361.8,-5624.38)) active.add("second");
  paving?.mount(group, "Station approach paving");
  return gateOpenings(active, cuts);
}
