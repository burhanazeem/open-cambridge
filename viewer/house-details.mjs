// Houses whose windows, doors and porches were measured from photographs.
// Up close, Illustrated draws the finished model from building-models/
// instead of placing its own openings. See building-models/walk_details.py.
import index from "../walk/house-details/index.json" with { type: "json" };
import { finishNow } from "./slices.mjs";
import { wallTone } from "./building-geometry.mjs";
import { residentialRoofUV } from "./residential-roofs.mjs";
import { current } from "./homes/identity.mjs";
import { pathHeight } from "./homes/grade.mjs";

const loaded = new Map(), waiting = new Map();
// The building ID must still match, as for the plain shapes.
const entryFor = (b) => {
  const entry = index.rows[b[4]];
  return entry?.id === b[0] ? entry : undefined;
};
export const isMeasured = (b) => !!entryFor(b);
export const detailFor = (b) => entryFor(b) && loaded.get(b[4]);

// Centre of the foot of each measured flight in Walk feet, and the grade
// there in the model's local Z. The laser and Walk's smoother terrain can
// disagree by several feet. Tie both levels of detail to the same stair,
// including when the detailed mesh has not streamed in yet.
// The four approaches on Corporal Burns Road share one brick walk on
// the mapped lawn (+.31 ft in ground.js).
const court = [18199, "66a67e887d38", [[-7014.684, 2928.611, 2.090], [-7022.906, 2933.547, 2.090],
  [-7016.673, 2942.180, 2.090], [-7011.676, 2950.505, 2.090]], .31];
const courtCurrent = () => current && index.rows[court[0]]?.file === court[0] + ".bin?v=" + court[1];
// The four Porter Road gables meet above the footprint divisions. Use
// the same point at the edge of 56's door stone, .094 ft above the walk,
// expressed in each survey frame. Independent seats split the valleys.
const porter = [
  [18100, "1e64851d0b99", [[-2650.72, 4118.96, .5600]], .45],
  [18102, "2aa30b221ec0", [[-2650.72, 4118.96, 1.8723]], .45],
  [18101, "8d074f709807", [[-2650.72, 4118.96, 3.1847]], .45],
  [18099, "3e1cb2095763", [[-2650.72, 4118.96, 4.8251]], .45],
];
// The two Pemberton buildings meet along a stepped party wall. Use the
// bottoms of the two flights at 203-5 in each model's survey frame.
const pemberton = [
  [18078, "7365c6b677de", [[-5481.043, 4642.806, .18], [-5503.208, 4634.130, .01]], pathHeight],
  [18079, "6479eb9c36fc", [[-5481.043, 4642.806, -.14808], [-5503.208, 4634.130, -.31808]], pathHeight],
];
const stairGrades = [
  [18042, "4151b946fb90", [[-4159.751, 6682.592, .490]]],
  ...porter,
  ...pemberton,
  [18107, "8f671bff9d4f", [[-3531.289, 3582.245, .427]]],
  [18112, "0fff20fd57b4", [[-4107.530, 3566.909, -.758]]],
  [18185, "b0aeec4bd8a0", [[-3498.787, 3502.433, .010], [-3494.254, 3490.955, .316]]],
  court,
  [18226, "5383611de116", [[-5147.908, 353.336, 4.560]]],
];

// The pale runs in the 2021 and 2026 flights cross the mapped lawn
// from the shared lane to the two metal hoods. The shorter walk at
// 56 and the hedge below its sill are clearest in 2023 and the photo.
// Estimate the last few feet in shade. Leave the hidden end entry open.
const lane = [-26941, 40582, -26690, 40856];
// The October 2024 plan shows pavers at 203-5. The adjacent north
// gable photo shows brick at the meter wall and shrubs below the
// first two side windows. Estimate the limits in shade. Leave the rest
// of the parking court alone. See BZA 1140111, pp. 22 and 25.
function onPembertonCourt(streets) {
  const edge = [-54848,46324, -54797,46569, -54788,46568, -54756,46760, -54909,46792];
  const ring = streets.parking?.[920]?.[0];
  return ring && edge.every((v, i) => v === ring[30 + i]);
}
const approaches = new Map([
  [18078, { onCourt: onPembertonCourt, view: [-5463.49, 4673.55, -5484.20, 4642.29, -5458.72, 4759.27],
    axis: [-.20207, -.97937], pavers: [
    [[-5510.151,4639.004], [-5496.773,4636.244], [-5497.612,4632.179], [-5510.990,4634.940]],
    [[-5484.131,4645.408], [-5480.380,4644.634], [-5481.166,4640.824], [-5484.917,4641.598]],
  ] }],
  [18079, { onCourt: onPembertonCourt, view: [-5461.24, 4684.32, -5479.03, 4676.18, -5462.08, 4760.00],
    axis: [-.20049, -.97970], pavers: [
    [[-5493.176,4678.887], [-5477.501,4675.679], [-5475.702,4675.239], [-5474.912,4673.965],
      [-5473.932,4673.764], [-5471.809,4684.139], [-5491.285,4688.125]],
  ] }],
  [18100, { landingEdge: [-26721, 40901, -26288, 41358],
    landing: [[-2646.461,4117.182], [-2648.710,4114.809], [-2651.872,4117.845], [-2649.607,4120.204]] }],
  [18102, { landingEdge: lane,
    landing: [[-2670.757,4083.705], [-2675.472,4078.557], [-2683.721,4086.417], [-2678.906,4091.470]] }],
  [18101, { landingEdge: lane,
    landing: [[-2690.522,4062.128], [-2694.022,4058.307], [-2701.279,4065.187], [-2697.715,4068.946]] }],
]);

function approachFor(b) {
  const row = b[4], study = approaches.get(row);
  if (!study || !current || b[2] !== "BLDG") return;
  const [, version] = stairGrades.find(([n]) => n === row);
  if (entryFor(b)?.file === row + ".bin?v=" + version) return study;
}

// Pemberton Street faces the garages. A direct link to either of the
// two rear homes can look back from the same mapped parking court. Each
// view gives the eye, the target and a street point clear of the houses.
export function houseCourt(b, streets) {
  const study = approachFor(b);
  if (study?.onCourt?.(streets)) return study.view;
}

export function measuredApproach(b, homes) {
  const row = b[4], study = approachFor(b);
  if (!study) return;
  if (homes.paving.add(b, null, null, study) === false) return;
  if (row === 18079) homes.shrubs.push(
    [-5476.318,-4672.732,2.12,3.82], [-5477.405,-4670.862,1.24,1.1], [-5477.888,-4669.246,1.1,.88]);
  if (row === 18100) homes.shrubs.push(
    [-2651.79,-4115.40,1.76,1.35], [-2652.79,-4114.32,1.91,1.56], [-2653.89,-4113.17,1.81,1.37],
    [-2654.99,-4111.93,1.93,1.79], [-2655.98,-4111.01,1.77,1.61]);
}

export function houseSeats(byRow, active, terrain, site, seats) {
  for (const [row, version, grades, surface = 0] of stairGrades) {
    const b = byRow.get(row);
    if (!b || b[2] !== "BLDG" || seats?.has(b) || entryFor(b)?.file !== row + ".bin?v=" + version || !active(b)) continue;
    // A shared landing stays level. Split the small residual across the flights.
    const base = surface + grades.reduce((sum, [x, y, z]) => sum + terrain.elevationAt(x, y) - z, 0) / grades.length;
    const ordinary = site(b);
    (seats ??= new Map()).set(b, { ...ordinary, base, bottom: Math.min(ordinary.bottom, base) });
  }
  return seats;
}

// Four supplemental trees at the Porter lofts. The end wall, two
// rear roofs and the front hood are respectively 5.0, 17.8, 24.8
// and 10.2 ft from their points. Limit the sprays towards the houses
// in half feet, starting east and turning north. Keep the roots,
// heights and source rows. Check both the close wood and the far cards.
function porterTrees(inventory, shape) {
  if (!porter.every(([row, version]) => index.rows[row]?.file === row + ".bin?v=" + version)) return shape;
  const trees = new Map();
  function fit(i, x, y, profile, limits, lean) {
    const record = inventory?.records?.[i], source = shape(i);
    if (!record?.[6]?.yard || record[0] !== x || record[1] !== y || record[5] !== -i - 1 ||
        source?.near || source?.lean || source?.row?.join() !== profile) return;
    const fitted = { ...source, variant: "porter", near: limits.concat(Array(8).fill(0)) };
    if (lean) fitted.lean = lean;
    trees.set(i, fitted);
    return fitted;
  }
  // Most low returns beside 50 are south of the estimate. Give the
  // crown a slight lean away from the wall, leaving the foot in place.
  fit(48119, -27322, 40470, "47,18,5,16,17,10,13,17,13,15,14,20,18,17,16,15,13",
    [14,8,7,9,17,13,15,14], [0,-1.45,6]);
  const back = fit(48125, -27648, 41152, "312,69,11,82,49,14,44,74,53,50,52,19,20,19,17,18,20",
    [55,49,14,44,74,53,34,30]);
  if (back) {
    // Within 9 ft of the point, 4 vegetation returns at 8–20 ft
    // above the Walk grade, 28 at 20–35 ft. Estimate a clear stem
    // and narrower first band over the lower rear roof.
    back.row = back.row.slice();
    back.row[2] = 20;
    back.row[11] = 13;
  }
  fit(48126, -27297, 41490, "269,71,12,52,45,43,32,51,50,30,46,20,20,18,19,16,15",
    [42,45,43,32,51,50,30,37]);
  // At the two approaches, the lowest class 4 returns are about
  // 7 ft and 9 ft above grade. Keep the clear space over the paving.
  fit(48524, -26874, 40723, "65,19,6,22,32,19,17,20,30,22,15,20,15,0,14,11,13",
    [22,19,17,15,18,16,20,15]);
  return trees.size ? i => trees.get(i) ?? shape(i) : shape;
}

// The supplemental crown beside 15 fills the entry and the gable.
// Within 16 ft of the trunk, the 64 vegetation returns 8–14 ft above
// the model datum in 2021 have a median offset of 4.2 ft east and .9 ft south.
// Keep the trunk, total height and survey. The lean, clear stem and
// limits on the sprays are an illustration of that open approach.
export function courtTree(inventory, yards, surveyed) {
  if (!current || yards?.sha256 !== "2d68e102b99acd794d4cb5a285e85762b402e0dcb2945a878fc9001f4a3b3123") return surveyed;
  const shape = porterTrees(inventory, surveyed);
  const i = 39981, record = inventory?.records?.[i];
  if (!courtCurrent() || !record?.[6]?.yard || record[0] !== -69991 || record[1] !== 29679 || record[5] !== -39982) return shape;
  const source = shape(i);
  if (source?.near || source?.lean || source?.row?.join() !== "215,44,7,58,50,63,54,33,56,60,65,20,16,13,12,10,10") return shape;
  const row = source.row.slice();
  row[2] = 13; // illustrated base height, feet
  row[11] = 13; // lowest band, twentieths of the full width
  const fitted = { ...source, variant: "burns", row, lean: [4.2, -.9, 12], near: [52,50,52,44,17,24,52,52,0,0,0,0,0,0,0,0] };
  return j => j === i ? fitted : shape(j);
}

export function readDetail(data, entry, scale = index.scale) {
  if (data.byteLength !== entry.bytes) throw Error("Incomplete house detail");
  const shape = new Int16Array(data, 0, entry.vertices * 3);
  let at = Math.ceil(shape.byteLength / 4) * 4;
  const triangles = entry.groups.reduce((n, g) => n + g[2], 0);
  const corners = new Uint32Array(data, at, triangles * 3);
  at += corners.byteLength;
  const glass = new Float32Array(data, at, entry.panes * 7);
  if (at + glass.byteLength !== data.byteLength) throw Error("Bad house detail");
  const [X, Y] = entry.origin;
  // Keep the indexed source. On a block of measured houses hundreds of
  // thousands of triangles used to retain three separate JS points each.
  for (let i = 0; i < corners.length; i++)
    if (corners[i] >= entry.vertices) throw Error("Bad house detail index");
  const point = i => [X + shape[i * 3] / scale, Y + shape[i * 3 + 1] / scale, shape[i * 3 + 2] / scale];
  let n = 0;
  const groups = entry.groups.map(([kind, paint, count]) => {
    const indices = corners.subarray(n, n + count * 3);
    n += count * 3;
    return {
      kind, paint, indices,
      get faces() {
        return Array.from({ length: count }, (_, i) =>
          [point(indices[3 * i]), point(indices[3 * i + 1]), point(indices[3 * i + 2])]);
      },
    };
  });
  const panes = [];
  for (let i = 0; i < glass.length; i += 7) {
    const [x, y, low, u, v, width, height] = glass.subarray(i, i + 7);
    panes.push({ X: X + x, Y: Y + y, u, v, low, width, height });
  }
  return { groups, panes, footing: entry.footing, siding: entry.siding, X, Y, shape, scale, triangles };
}

async function load(row, entry) {
  const res = await fetch("walk/house-details/" + entry.file, { signal: AbortSignal.timeout?.(8000) });
  if (!res.ok) throw Error("House detail " + row + " is unavailable");
  loaded.set(row, readDetail(await res.arrayBuffer(), entry));
}
// A failed request leaves the plain shape with Walk's own openings, and is
// tried again with the next block.
export function detailsNear(x, y, reach = 480) {
  return Object.entries(index.rows)
    .filter(([, { bbox: [a, b, c, d] }]) => a <= x + reach && b <= y + reach && c >= x - reach && d >= y - reach)
    .map(([key, entry]) => {
      const row = +key;
      if (!waiting.has(row)) waiting.set(row, load(row, entry).catch((error) => {
        waiting.delete(row);
        throw error;
      }));
      return waiting.get(row);
    });
}

function normal([p, q, r]) {
  const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1;
  return n.map((v) => v / len);
}
// Siding courses follow height, so clapboards line up around a corner.
function wallUV(tri, [nx, ny]) {
  const len = Math.hypot(nx, ny) || 1;
  return tri.map(([x, y, z]) => [(x * ny - y * nx) / len / 8.3, (z - .52) / 9]);
}
const flatUV = (tri) => tri.map(([x, y]) => [x / 8, y / 8]);

// Keep the expanded arrays with the block. A walk past more houses
// should leave only their compact source in the download cache.
const prepared = new WeakMap();
// On this version the only brick is the curved path. Reuse its triangles
// to mask the lawn, and only in blocks that actually draw this detail.
export function courtPaving(group) {
  if (!courtCurrent()) return;
  return prepared.get(group)?.get(loaded.get(court[0]))?.lists.get("brick")?.xyz;
}

function* prepare(detail, { surfaces, linear, group = detail, previous }) {
  const key = Object.values(surfaces).map(({ batch, tint }) => batch.mat.uuid + (tint ?? "")).join();
  if (!prepared.has(group)) prepared.set(group, new Map());
  const here = prepared.get(group);
  const kept = here.get(detail) ?? prepared.get(previous)?.get(detail);
  if (kept?.key === key) {
    here.set(detail, kept);
    return kept.lists;
  }
  const lists = new Map();
  // Painted joinery accounts for most triangles. It uses flat UVs, no
  // slope test and no wall texture. Write it directly into GPU arrays.
  // A wall cap or steep roof can also use paint, so allow every face.
  const { shape, scale, X, Y, triangles } = detail;
  const xyz = new Float32Array(9 * triangles), cols = new Float32Array(xyz.length);
  const uv = new Float32Array(6 * triangles);
  let count = 0;
  function painted(x, y, z, color) {
    const p = count * 3, q = count * 2, tint = wallTone(z);
    xyz[p] = x;      cols[p] = color[0] * tint;     uv[q] = x / 8;
    xyz[p+1] = z;    cols[p+1] = color[1] * tint;   uv[q+1] = y / 8;
    xyz[p+2] = -y;   cols[p+2] = color[2] * tint;
    count++;
  }
  function put(name, tri, colors, uv) {
    if (!lists.has(name)) lists.set(name, { xyz: [], cols: [], uv: [] });
    const list = lists.get(name);
    for (let i = 0; i < 3; i++) {
      list.xyz.push(tri[i][0], tri[i][2], -tri[i][1]);
      list.cols.push(...colors[i]);
      list.uv.push(...uv[i]);
    }
  }
  for (const group of detail.groups) {
    const { kind, paint, indices } = group;
    const tint = surfaces[kind].tint, color = linear(paint);
    if (kind === "paint") {
      for (let i = 0; i < indices.length; i++) {
        const p = 3 * indices[i];
        painted(X + shape[p] / scale, Y + shape[p+1] / scale, shape[p+2] / scale, color);
        if (count % (2048 * 3) === 0) yield;
      }
      continue;
    }
    for (const tri of group.faces) {
      const n = normal(tri), level = Math.abs(n[2]);
      if (kind === "roof" && level > .23) {
        const shade = tint.map((v) => v * (level > .988 ? .53 : .33));
        put("roof", tri, [shade, shade, shade], residentialRoofUV(tri));
      } else if (kind === "wall" && level < .5) {
        put("wall", tri, tri.map((p) => tint.map((v) => v * wallTone(p[2]))), wallUV(tri, n));
      } else if (kind === "brick") {
        put("brick", tri, [tint, tint, tint], level < .5 ? wallUV(tri, n) : flatUV(tri));
      } else {
        for (const [x, y, z] of tri) painted(x, y, z, color);
      }
    }
  }
  if (count) lists.set("paint", {
    xyz: xyz.subarray(0, 3 * count), cols: cols.subarray(0, 3 * count), uv: uv.subarray(0, 2 * count),
  });
  here.set(detail, { key, lists });
  return lists;
}

// `surfaces` holds the batch and material tint of each kind. `pane` receives
// one upright rectangle of glass.
export function drawDetail(...args) {
  return finishNow(drawDetailSteps(...args));
}
export function* drawDetailSteps(detail, row, options) {
  const { surfaces, pane, paintMesh } = options;
  const lists = yield* prepare(detail, options);
  for (const [kind, list] of lists) {
    if (kind === "paint" && paintMesh) paintMesh(list, row);
    else surfaces[kind].batch.extend(list, row);
  }
  for (const glass of detail.panes) pane(glass);
  return detail.panes.length;
}
