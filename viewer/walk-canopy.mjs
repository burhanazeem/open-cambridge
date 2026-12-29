// A building block is much wider than the distance from the walker to a
// street tree. Keep the measured crowns in their own moving window. Only
// the small cells entering it need new geometry (and new GPU buffers).
import * as T from "three";
import { greenery, generateTreeSteps } from "./green.js";
import { aerialCoverage, summerCanopy } from "./summer-canopy.mjs";
import { canopyLight } from "./avenue-verge.mjs";
import { dispose, disposeMaterials } from "./dispose.js";
import { runSlices, resumeSoon } from "./slices.mjs";
import { geometryJobs } from "./geometry-jobs.mjs";
import { uploadSteps } from "./walk-upload.mjs";

// Keep three 28 ft steps ready while a busy worker finishes its refill.
// Leave room for rounded tree roots at the edge of the blend and a
// fractional foot on a step calculated from a diagonal heading.
const margin = 88;
const refresh = 21;
// Each grid is a whole number of the smallest cells. Finer middle
// patches limit how many trees enter together in a dense street.
export const canopySizes = [32, 64, 320];
// The first worker request covers all three levels. If the worker
// is unavailable, grow the nearest trees first and fill in the rest.
const full = { levels: 3 };
const middle = { levels: 2, next: full };
const nearby = { levels: 2, limit: 120, next: middle };
const grids = new WeakMap();
function grid(points) {
  if (grids.has(points)) return grids.get(points);
  const cells = new Map();
  for (const p of points) {
    const key = Math.floor(p[0] / (10 * canopySizes[0])) * 65536 + Math.floor(p[1] / (10 * canopySizes[0]));
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(p);
  }
  grids.set(points, cells);
  return cells;
}

// A cell can touch the window before it contains a tree we can use.
// Keep the whole patch once its first real root enters the buffer.
function within(rows, x, y, radius) {
  const r2 = radius * radius;
  for (const p of rows) {
    if ((p[0] / 10 - x) ** 2 + (p[1] / 10 - y) ** 2 <= r2) return true;
  }
  return false;
}

export function canopyWindow(points, x, y, ranges, live, limit = Infinity) {
  const cells = grid(points), result = new Map(), center = new T.Vector2(x, y);
  for (let level = 0; level < ranges.length; level++) {
    const radius = Math.min(ranges[level][1] + margin, limit), edge = canopySizes[level], step = edge / canopySizes[0];
    for (let i = Math.floor((x - radius) / edge); i <= (x + radius) / edge; i++)
      for (let j = Math.floor((y - radius) / edge); j <= (y + radius) / edge; j++) {
        const dx = Math.max(0, i * edge - x, x - (i + 1) * edge);
        const dy = Math.max(0, j * edge - y, y - (j + 1) * edge);
        if (dx * dx + dy * dy > radius * radius) continue;
        const key = level + ":" + i + ":" + j;
        const existing = live?.get(key);
        if (existing) {
          if (existing.bounds.distanceToPoint(center) <= radius &&
              within(existing.rows, x, y, radius)) result.set(key, existing);
          continue;
        }
        const rows = [];
        for (let a = i * step; a < (i + 1) * step; a++)
          for (let b = j * step; b < (j + 1) * step; b++) {
            const list = cells.get(a * 65536 + b);
            if (list) rows.push(...list);
          }
        if (rows.length && within(rows, x, y, radius)) {
          const bounds = new T.Box2(), point = new T.Vector2();
          for (const p of rows) bounds.expandByPoint(point.set(p[0] / 10, p[1] / 10));
          if (bounds.distanceToPoint(center) <= radius) result.set(key, { level, rows, bounds });
        }
      }
  }
  return result;
}

const generate = geometryJobs(
  () => new Worker("walk/tree-worker.js?v=@@WORKER@@"),
  (result, input) => result.patches?.length === input.patches.length &&
    result.patches.every(p => p.wood && p.leaves),
  // A fast move can request an entire crown layer. Give the worker time
  // to finish before falling back to rebuilding that layer on the UI thread.
  5000,
);
export const warmCanopy = generate.warm;
let serial = 0;

// Three calls getVertexPosition when raycasting. Match the vertex shader below
// so that a collapsed core or a spray that has drawn in cannot take a tap
// from the next tree. The source buffers stay unchanged for the shadow pass.
function leafVertex(i, target) {
  const { treeRoot, leafFade, position } = this.geometry.attributes;
  const { level, from, to, eye } = this.userData.canopy;
  const dx = treeRoot.getX(i) - eye.x, dz = treeRoot.getY(i) - eye.y;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d >= to[1] || d < (level === 1 ? from[1] : from[0])) return target.set(0, 0, 0);
  const [lo, hi] = level === 2 ? from : to;
  const t = T.MathUtils.clamp((d - lo) / (hi - lo), 0, 1);
  const code = leafFade.getW(i);
  let shift;
  if (level === 0) {
    shift = code < 0 ? 1 - T.MathUtils.smoothstep(t, .25, .8)
      : code > 0 ? T.MathUtils.smoothstep(t, .65, 1) : t;
  } else {
    // Trees without a measured shape keep the same flat cards throughout.
    if (!code) return target.fromBufferAttribute(position, i);
    const start = .5 * code + (level === 1 ? .25 : 0);
    const done = T.MathUtils.smoothstep(t, start, start + .25);
    shift = level === 1 ? done : 1 - done;
  }
  if (shift === 1) return target.set(0, 0, 0);
  target.fromBufferAttribute(position, i);
  if (shift) {
    target.x -= leafFade.getX(i) * shift;
    target.y -= leafFade.getY(i) * shift;
    target.z -= leafFade.getZ(i) * shift;
  }
  return target;
}

// Distance costs triangles, not leaves. The first two levels hold the same sprays, and the
// raised middle of each settles flat before the lighter level takes over. By then a solid,
// dark core fills a deep crown, and only the sprays buried in it are left out. Farther out,
// each group of sprays shares one card. It grows into place before its sprays draw in, so
// that part of the crown is always covered. Wood follows the same lines at each level, so
// complementary screen-door masks are enough there. They also fade whole trees at the far
// edge. The middle level supplies stable shadows, even while walking through a transition.
function blend(mesh, level, ranges, eye, summer) {
  const material = mesh.material, compile = material.onBeforeCompile, leaves = !!mesh.geometry.attributes.leafFade;
  // Leaves change over a long stretch. Wood keeps its dotted mask to a short one.
  const band = (k) => ranges[k] && [ranges[k][leaves ? 0 : 2] ?? ranges[k][0], ranges[k][1]];
  const from = band(level - 1) ?? [-2, -1], to = band(level);
  mesh.castShadow = level === 1;
  const key = material.customProgramCacheKey() + "-walk" + (leaves ? "-" + level : "");
  material.customProgramCacheKey = () => key;
  mesh.userData.canopy = { from, to, eye, level };
  if (leaves) mesh.getVertexPosition = leafVertex;
  // The first two levels meet at one distance, where both are drawn the same.
  const cover = !leaves ? "treeCoverage = smoothstep(treeBand.xz, treeBand.yw, vec2(treeDistance));"
    : level === 0 ? "treeCoverage = vec2(1., step(treeBand.w, treeDistance));"
    : level === 1 ? "treeCoverage = step(treeBand.yw, vec2(treeDistance));"
    : "treeCoverage = vec2(step(treeBand.x, treeDistance), smoothstep(treeBand.z, treeBand.w, treeDistance));";
  const turn = (a, b) => `clamp((treeDistance - treeBand.${a}) / (treeBand.${b} - treeBand.${a}), 0., 1.)`;
  const change = !leaves ? "" : level === 0 ? `
        float treeTurn = ${turn("z", "w")};
        // The core fills out, then the sprays inside it draw in. Other cards settle flat.
        transformed -= leafFade.xyz * (leafFade.w < 0. ? 1. - smoothstep(.25, .8, treeTurn) : leafFade.w > 0. ? smoothstep(.65, 1., treeTurn) : treeTurn);`
    : `
        float treeStart = .5 * leafFade.w${level === 1 ? " + .25" : ""};
        float treeDone = smoothstep(treeStart, treeStart + .25, ${level === 1 ? turn("z", "w") : turn("x", "y")});
        transformed -= leafFade.xyz * ${level === 1 ? "treeDone" : "(1. - treeDone)"};`;
  material.onBeforeCompile = (shader) => {
    compile(shader);
    shader.uniforms.treeEye = { value: eye };
    shader.uniforms.treeBand = { value: new T.Vector4(...from, ...to) };
    const vary = "varying vec2 treeCoverage;\n";
    shader.vertexShader = vary + (leaves ? "attribute vec4 leafFade;\n" : "") + "attribute vec2 treeRoot; uniform vec2 treeEye; uniform vec4 treeBand;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float treeDistance = distance(treeRoot, treeEye);
        ${cover}${change}
        ${summer ? `treeCoverage.y = max(treeCoverage.y, ${aerialCoverage});` : ""}`)
      .replace("#include <project_vertex>", `
        #include <project_vertex>
        // Reject entire invisible crowns before paying for leaf fragments.
        if (treeCoverage.x <= treeCoverage.y) gl_Position = vec4(2., 2., 2., 1.);`);
    shader.fragmentShader = vary + shader.fragmentShader.replace("#include <clipping_planes_fragment>", `
      #include <clipping_planes_fragment>
      float screen = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      if (screen >= treeCoverage.x || screen < treeCoverage.y) discard;`);
  };
}

// Each level, in feet: where its leaves start to change, where the level ends, and
// where its wood starts to fade.
export function streetCanopy(points, describe, compact, summer = false) {
  const ranges = compact ? [[14, 58, 32], [130, 210, 158], [555, 730]] : [[18, 78, 48], [190, 300, 235], [720, 1050]];
  const eye = new T.Vector2(), here = new T.Vector2(), last = new T.Vector2();
  let live = new Map(), center, pending = false, jump = false;
  let behind = false, settling = false, stage = full;
  // Stay inside the prepared window while the next one is in flight.
  const reach = ({ limit = Infinity }) => Math.min(margin, limit - ranges[0][1]) - 3;
  let openingJob;
  function plan(x, y, terrain, pass) {
    const { levels, limit } = pass;
    const wanted = canopyWindow(points, x, y, ranges.slice(0, levels), live, limit);
    const fresh = [...wanted].filter(([key]) => !live.has(key));
    const patches = fresh.map(([, { rows, level }]) => rows.map(p => {
      const tree = describe(p, level);
      if (terrain.enabled) tree[8] = terrain.elevationAt(tree[0], -tree[1]);
      return tree;
    }));
    return { wanted, fresh, patches };
  }
  // Start the tree worker alongside the first block. It does not touch
  // the published scene and can safely finish after a new location wins.
  function prime(x, y, terrain) {
    if (!warmCanopy()) return false;
    const job = plan(x, y, terrain, full);
    if (!job.fresh.length) return false;
    const result = generate(++serial, { patches: job.patches });
    if (!result) return false;
    openingJob = result.then(data => data && { ...job, data });
    return true;
  }
  function* prepare(group, x, y, terrain, renderer, pass, ready) {
    const { wanted, fresh, patches } = ready ?? plan(x, y, terrain, pass);
    const request = !ready && renderer && fresh.length && generate(++serial, { patches });
    const data = request ? yield request : ready?.data;
    const next = new Map();
    for (const [key] of wanted) if (live.has(key)) next.set(key, live.get(key));
    for (const [i, [key, cell]] of fresh.entries()) {
      const buffers = data?.patches[i] ?? (yield* generateTreeSteps(T, patches[i], 0, true, true));
      const n = group.children.length;
      greenery(T, group, 0, { castShadows: true }).finish(buffers);
      next.set(key, { ...cell, meshes: group.children.slice(n) });
      yield;
    }
    canopyLight(group);
    if (summer) summerCanopy(group);
    for (const [key] of fresh) {
      const { level, meshes } = next.get(key);
      for (const mesh of meshes) {
        blend(mesh, level, ranges, eye, summer);
        mesh.geometry.computeBoundingSphere();
      }
      yield;
    }
    return next;
  }
  // Patches at one level can share both uniforms and a shader binding.
  // Only share at publication. An unfinished patch must remain safe to
  // dispose independently when a different location wins the race.
  function adopt(next) {
    const retired = new Set(), retained = new Map();
    for (const [key, cell] of live)
      if (!next.has(key)) for (const mesh of cell.meshes) dispose(mesh, retired);
    for (const { level, meshes } of next.values()) for (const mesh of meshes) {
      const key = 2 * level + Number(!!mesh.material.userData.crownSun);
      const shared = retained.get(key);
      if (!shared) retained.set(key, mesh.material);
      else if (shared !== mesh.material) {
        retired.add(mesh.material);
        mesh.material = shared;
      }
    }
    for (const material of retained.values()) retired.delete(material);
    disposeMaterials(retired);
    live = next;
  }
  function attach(group) {
    for (const { meshes } of live.values()) for (const mesh of meshes) group.add(mesh);
  }
  function* initial(group, x, y, terrain, renderer, opening = false) {
    const temp = new T.Group();
    try {
      // Collect the same job we started before the survey. The worker
      // timeout, a superseded request or an error releases this wait and
      // leaves us on the ordinary near-first fallback.
      const ready = openingJob ? yield openingJob : null;
      openingJob = null;
      stage = opening && !ready ? nearby : full;
      adopt(yield* prepare(temp, x, y, terrain, renderer, stage, ready));
      attach(group);
      center = [x, y];
      eye.set(x, -y);
      last.set(x, y);
    } finally {
      dispose(temp);
    }
  }
  async function extend(x, y, terrain, renderer, current, publish) {
    pending = true;
    const pass = stage.next ?? full;
    const temp = new T.Group();
    try {
      function* refill() {
        const patches = yield* prepare(temp, x, y, terrain, renderer, pass);
        if (renderer) yield* uploadSteps(renderer, [temp]);
        return patches;
      }
      const next = await runSlices(refill(), current, resumeSoon, 3);
      if (!next || !current()) return;
      // A U-turn while the worker was busy can put the current blend
      // outside this refill. Keep the last complete window in that case.
      if (jump || Math.hypot(x - eye.x, y + eye.y) <= reach(pass)) {
        const group = publish(temp);
        adopt(next);
        stage = pass;
        center = [x, y];
        if (temp.children.length) group.add(...temp.children.slice());
        return;
      }
    } finally {
      pending = false;
      dispose(temp);
    }
    return refillAtEye(terrain, renderer, current, publish);
  }
  function refillAtEye(terrain, renderer, current, publish) {
    // After a long delay, a refill at the camera can drop trees that are
    // still fading. Advance by covered steps until the camera is in range.
    const dx = last.x - eye.x, dy = last.y + eye.y;
    const gap = Math.hypot(dx, dy);
    const step = reach(stage) - 1;
    const t = !jump && gap > step ? step / gap : 1;
    const x = eye.x + t * dx, y = -eye.y + t * dy;
    if (stage.next || Math.hypot(x - center[0], y - center[1]) >= refresh)
      return extend(x, y, terrain, renderer, current, publish);
  }
  // Several 28 ft taps may arrive before the previous refill finishes.
  // Check the last complete window, not the length of the last tap.
  function stepTo(x, y) {
    behind = settling = false;
    jump = Math.hypot(x - center[0], y - center[1]) > reach(stage);
  }
  function move(x, y, terrain, renderer, current, publish) {
    const dx = x - center[0], dy = y - center[1], d = Math.hypot(dx, dy);
    // A jump, fast vehicle or a slow worker must not outrun the detail
    // already available. Keep drawing the previous crowns until ready.
    // On a discontinuous location fix, don't flash the wrong neighborhood
    // for one frame. Ordinary steps and rides keep drawing during refill.
    const travel = Math.hypot(x - last.x, y - last.y);
    if (travel > 112) jump = true;
    last.set(x, y);
    const radius = reach(stage);
    if (d <= radius) jump = false;
    const k = d > radius ? radius / d : 1;
    const tx = center[0] + k * dx, tz = -center[1] - k * dy;
    // A late refill can free a whole block of held detail on a single
    // frame. Catch up a foot at a time, on top of normal camera travel.
    // Only interpolate inside the loaded disk. Jumps go there directly.
    settling = false;
    if (behind && !jump && Math.hypot(eye.x - center[0], eye.y + center[1]) <= radius) {
      const gap = Math.hypot(tx - eye.x, tz - eye.y);
      if (gap > travel + 1) {
        const t = (travel + 1) / gap;
        eye.set(eye.x + (tx - eye.x) * t, eye.y + (tz - eye.y) * t);
        settling = true;
      }
    }
    if (!settling) eye.set(tx, tz);
    behind = !jump && (settling || d > radius);
    if ((stage.next || d >= refresh) && !pending) return refillAtEye(terrain, renderer, current, publish);
  }
  // The middle level still casts shadows beyond the last visible leaves.
  // Restore those cells when the cached shadow map needs a new draw.
  function cull(shadows) {
    here.set(eye.x, -eye.y);
    for (const { level, bounds, rows, meshes } of live.values()) {
      // Roots in the shader are rounded to the nearest foot.
      const radius = ranges[level][1] + 1;
      const visible = (shadows && level === 1) ||
        (bounds.distanceToPoint(here) < radius && within(rows, here.x, here.y, radius));
      for (const mesh of meshes) mesh.visible = visible;
    }
  }
  return {
    points, prime, initial, attach, move, stepTo, cull,
    get filling() { return !!stage.next; },
    get center() { return center; },
    get jumping() { return jump; },
    get settling() { return settling; },
  };
}
