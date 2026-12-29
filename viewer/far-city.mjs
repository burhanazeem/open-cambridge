// The distant city seen from the street or above it. Each building gets
// painted walls, windows and a roof. The row mask skips buildings the
// detailed block already draws, so a building never appears twice.
import * as T from "three";
import { distantTrees, crownSize, applyCrownViews } from "./distant-trees.mjs";
import earcut from "earcut";
import { fittedPeak } from "./summer-fallback.mjs";
import { shadeArchitecture } from "./architecture.js";
import { farTiles } from "./far-tiles.mjs";

const WIDE = 256;

const FLAT = [0x8d8c88, 0x9b9891, 0x7f8083, 0xa5a29a], PITCHED = [0x5f5e61, 0x6d655f, 0x55585d, 0x74695f];

// Drop points that move the outline less than a foot or so. Survey rings carry about twenty corners.
export function simplify(ring, by = 13) {
  const n = ring.length / 2;
  if (n < 5) return ring;
  let far = 0, best = 0;
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(ring[2 * i] - ring[0], ring[2 * i + 1] - ring[1]);
    if (d > best) [far, best] = [i, d];
  }
  const keep = new Uint8Array(n);
  keep[0] = keep[far] = 1;
  const stack = [[0, far], [far, n]];
  while (stack.length) {
    const [a, b] = stack.pop(), ax = ring[2 * a], ay = ring[2 * a + 1], bx = ring[2 * (b % n)] - ax, by2 = ring[2 * (b % n) + 1] - ay;
    const long = bx * bx + by2 * by2 || 1;
    let worst = by, at = -1;
    for (let i = a + 1; i < b; i++) {
      const px = ring[2 * i] - ax, py = ring[2 * i + 1] - ay, t = Math.min(1, Math.max(0, (px * bx + py * by2) / long));
      const off = Math.hypot(px - t * bx, py - t * by2);
      if (off > worst) [worst, at] = [off, i];
    }
    if (at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(ring[2 * i], ring[2 * i + 1]);
  return out.length >= 6 ? out : ring;
}

const area = (r) => {
  let sum = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sum += r[j] * r[i + 1] - r[i] * r[j + 1];
  return sum / 2;
};

// One building's triangles, in feet. emit(x, up, z, normal, "wall" | "roof", u, v)
export function shell(polygons, height, emit) {
  for (const [outer] of polygons) drawRing(simplify(outer), height, emit);
}

function drawRing(ring, height, emit, repeat) {
  const size = area(ring);
  if (!size) return;
  if (size < 0) {
    const back = [];
    for (let i = ring.length - 2; i >= 0; i -= 2) back.push(ring[i], ring[i + 1]);
    ring = back;
  }
  const n = ring.length / 2, p = (i) => [ring[2 * (i % n)] / 10, ring[2 * (i % n) + 1] / 10], sq = Math.abs(size) / 100;
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = p(i);
    cx += x / n;
    cy += y / n;
  }
  // A small house gets a hipped roof when its middle can see every corner.
  let hip = height < 48 && height > 14 && sq < 3200 && n <= 14;
  for (let i = 0; hip && i < n; i++) {
    const [ax, ay] = p(i), [bx, by] = p(i + 1);
    hip = (ax - cx) * (by - cy) - (bx - cx) * (ay - cy) > 0;
  }
  const rise = hip ? Math.min(11, Math.sqrt(sq) * 0.24) : 0, eave = height - rise;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p(i), [bx, by] = p(i + 1), span = Math.hypot(bx - ax, by - ay);
    if (span < 0.1) continue;
    const out = [(by - ay) / span, 0, (bx - ax) / span], w = Math.max(1, Math.round(span / 8.5)), h = Math.max(1, Math.round(eave / 11.6));
    // Reach below the ground, so a wall never floats on a slope.
    const low = -8, foot = (low / eave) * h;
    emit(ax, low, -ay, out, "wall", 0, foot);
    emit(bx, low, -by, out, "wall", w, foot);
    emit(bx, eave, -by, out, "wall", w, h);
    if (repeat) {
      // The two triangles share the first and third wall corners.
      repeat(3);
      repeat(1);
    } else {
      emit(ax, low, -ay, out, "wall", 0, foot);
      emit(bx, eave, -by, out, "wall", w, h);
    }
    emit(ax, eave, -ay, out, "wall", 0, h);
    if (!hip) continue;
    const e = new T.Vector3(bx - ax, 0, ay - by), f = new T.Vector3(cx - ax, rise, ay - cy), up = e.cross(f).normalize().toArray();
    emit(ax, eave, -ay, up, "hip", 0, 0);
    emit(bx, eave, -by, up, "hip", 0, 0);
    emit(cx, height, -cy, up, "hip", 0, 0);
  }
  if (hip) return;
  const ix = earcut(ring);
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [p(ix[i]), p(ix[i + 1]), p(ix[i + 2])];
    const left = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (const [x, y] of left ? [a, b, c] : [a, c, b]) emit(x, height, -y, [0, 1, 0], "roof", 0, 0);
  }
}

function finish(drawn) {
  const material = shadeArchitecture(new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
  material.defines = { USE_UV: "" };
  const shade = material.onBeforeCompile;
  material.customProgramCacheKey = () => "oc-far-city";
  material.onBeforeCompile = (shader) => {
    shade(shader);
    shader.uniforms.drawn = { value: drawn };
    shader.vertexShader = "attribute float row; uniform sampler2D drawn;\n" + shader.vertexShader.replace("#include <fog_vertex>", `
      #include <fog_vertex>
      if (texelFetch(drawn, ivec2(int(row) % ${WIDE}, int(row) / ${WIDE}), 0).r > .5) gl_Position = vec4(2., 2., 2., 1.);`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      vec2 coord = abs(fract(vUv) - .5);
      float window = 1. - smoothstep(.21, .37, max(coord.x, coord.y));
      float blur = smoothstep(.34, .94, length(fwidth(vUv)));
      float tone = fract(sin(dot(floor(vUv), vec2(3.071, 1.13))) * 37.);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.056, .082, .107) * (.61 + .77 * tone), mix(window, .3, blur) * step(.001, vUv.x + abs(vUv.y)));`);
  };
  return material;
}

// One shared set of materials per city, with an independent mesh for each tile.
export function* farCitySteps({
  buildings, trees = [], from, heightOf, colorOf, terrain, compact = false, summer = false, describeTree, group,
  range = Infinity, settings = () => 0, onChange = () => {},
}) {
  // Leave at least one row for a view with only trees.
  let last = 0;
  for (const b of buildings) last = Math.max(last, b[4]);
  const table = new Uint8Array(WIDE * Math.ceil((last + 1) / WIDE)), drawn = new T.DataTexture(table, WIDE, table.length / WIDE, T.RedFormat);
  drawn.needsUpdate = true;
  const material = finish(drawn), grow = { eye: { value: new T.Vector2() }, reach: { value: new T.Vector2(...(compact ? [540, 720] : [720, 1000])) } };
  const { crown, leaf, atlas } = summer ? distantTrees() : {
    crown: new T.IcosahedronGeometry(1, compact ? 0 : 1),
    leaf: new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
  };
  leaf.customProgramCacheKey = () => summer ? "oc-summer-far-trees" : "oc-far-trees";
  leaf.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, grow);
    if (summer) return applyCrownViews(shader, atlas);
    // Grow in where the street's own trees fade out.
    shader.vertexShader = "uniform vec2 eye, reach;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      transformed *= smoothstep(reach.x, reach.y, distance(instanceMatrix[3].xz, eye));`);
  };
  if (summer) grow.reach.value.set(...(compact ? [555,730] : [720,1050]));
  let count = 0;
  const matrix = new T.Matrix4(), color = new T.Color(), spin = new T.Quaternion(), up = new T.Vector3(0, 1, 0), spot = new T.Vector3(), size = new T.Vector3();
  const flats = FLAT.map(hex => new T.Color(hex)), pitches = PITCHED.map(hex => new T.Color(hex));
  function* draw(tile, meshes) {
    // Simplify each outline once to size the buffers for this tile.
    const parts = [];
    let edges = 0;
    for (const b of tile.buildings) {
      for (const [outer] of b[3]) {
        const ring = simplify(outer);
        edges += ring.length / 2;
        parts.push({ b, ring });
      }
      if (++count % 96 === 0) yield;
    }
    // Four wall corners and up to three roof vertices per edge.
    // Wall vertices are shared only within a face. Keep hard corners,
    // UV seams and every original triangle in the same order.
    const capacity = 7 * edges;
    const indices = capacity > 65535 ? new Uint32Array(9 * edges) : new Uint16Array(9 * edges);
    const points = new Float32Array(3 * capacity), normals = new Int8Array(4 * capacity);
    const tints = new Uint8Array(4 * capacity), panes = new Float32Array(2 * capacity), rows = new Float32Array(capacity);
    let used = 0, countIndex = 0;
    const repeat = (offset) => { indices[countIndex++] = used - offset; };
    for (const { b, ring } of parts) {
      if (++count % 24 === 0) yield;
      const height = heightOf(b) || (summer && fittedPeak(b)) || 12, wall = color.set(colorOf(b, height)), row = b[4];
      const flat = flats[row % 4], pitched = pitches[row % 4];
      const ground = terrain.elevationAt((b.box[0] + b.box[2]) / 2, (b.box[1] + b.box[3]) / 2);
      drawRing(ring, height, (x, y, z, normal, part, u, v) => {
        const i = used++, j = 4 * i;
        indices[countIndex++] = i;
        points[3 * i] = x;
        points[3 * i + 1] = ground + y;
        points[3 * i + 2] = z;
        for (let k = 0; k < 3; k++) normals[j + k] = Math.round(normal[k] * 127);
        // Ground shade matches the distant avenue.
        const c = part === "wall" ? wall : part === "hip" ? pitched : flat;
        const light = part === "wall" && y <= 0 ? .72 : 1;
        tints[j] = Math.round(Math.min(1, c.r * light) * 255);
        tints[j + 1] = Math.round(Math.min(1, c.g * light) * 255);
        tints[j + 2] = Math.round(Math.min(1, c.b * light) * 255);
        tints[j + 3] = 255;
        panes[2 * i] = u;
        panes[2 * i + 1] = v;
        rows[i] = row;
      }, repeat);
    }
    if (used) {
      const g = new T.BufferGeometry();
      g.setIndex(new T.BufferAttribute(indices.subarray(0, countIndex), 1));
      g.setAttribute("position", new T.BufferAttribute(points.subarray(0, 3 * used), 3));
      g.setAttribute("normal", new T.BufferAttribute(normals.subarray(0, 4 * used), 4, true));
      g.setAttribute("color", new T.BufferAttribute(tints.subarray(0, 4 * used), 4, true));
      g.setAttribute("uv", new T.BufferAttribute(panes.subarray(0, 2 * used), 2));
      g.setAttribute("row", new T.BufferAttribute(rows.subarray(0, used), 1));
      g.computeBoundingSphere();
      meshes.push(new T.Mesh(g, material));
    }
    yield;
    if (tile.trees.length) {
      const mesh = new T.InstancedMesh(summer ? crown.clone() : crown, leaf, tile.trees.length);
      const roots = summer && new T.InstancedBufferAttribute(new Float32Array(tile.trees.length), 1);
      const kinds = summer && new T.InstancedBufferAttribute(new Uint8Array(tile.trees.length), 1);
      if (roots) mesh.geometry.setAttribute("crownRoot", roots).setAttribute("crownType", kinds);
      for (const [i, [a, b, r]] of tile.trees.entries()) {
        if (++count % 400 === 0) yield;
        // A few records give a whole grove as one tree.
        const wide = Math.min(24, Math.max(5, r || 11)), tall = wide * 1.05, x = a / 10, y = b / 10, shade = 0.82 + 0.36 * (((a * 31 + b * 17) % 97 + 97) % 97) / 97;
        if (summer) {
          const tree = crownSize(tile.trees[i],describeTree,wide);
          roots.setX(i,-tree.center/tree.tall);
          kinds.setX(i,tree.kind);
          spot.set(x,terrain.elevationAt(x,y)+tree.center,-y);
          size.set(tree.radius,tree.tall,tree.radius*(.85+.25*tree.hue));
          mesh.setMatrixAt(i,matrix.compose(spot,spin.setFromAxisAngle(up,tree.hue*6.283),size));
          mesh.setColorAt(i,color.setRGB(...tree.tint).multiplyScalar(shade));
          continue;
        }
        spot.set(x, terrain.elevationAt(x, y) + 6 + tall, -y);
        mesh.setMatrixAt(i, matrix.compose(spot, spin.setFromAxisAngle(up, i), size.set(wide, tall, wide)));
        mesh.setColorAt(i, color.setRGB(0.09 * shade, 0.17 * shade, 0.045 * shade));
      }
      mesh.computeBoundingSphere();
      meshes.push(mesh);
    }
    for (const mesh of meshes) {
      mesh.updateMatrixWorld();
      mesh.matrixAutoUpdate = false;
    }
  }

  return yield* farTiles({
    group, buildings, trees, from, range, settings, draw, onChange,
    eye: grow.eye.value,
    tint: hex => leaf.color.setHex(hex),
    hide(rows) {
      table.fill(0);
      for (const row of rows) if (row >= 0 && row < table.length) table[row] = 255;
      drawn.needsUpdate = true;
    },
  });
}
