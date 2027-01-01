import { toHalfFloat } from "three/src/extras/DataUtils.js";
import { finishNow } from "./slices.mjs";
import { shapeCrown } from "./tree-records.mjs";
import { addTree, fade, toItem } from "./tree-mesh.mjs";
import { cellBox, columns, groups, kinds, rows, sheetUV } from "./leaf-shapes.mjs";
import { leafGroup, leafSpray } from "./leaf-sheet.mjs";
import { barkRelief } from "./bark-relief.mjs";
// Distances in feet. Tree caliper is the diameter at breast height, in inches.
// Foliage, bark and shadows are generated locally. No image requests at runtime.
const TAU = 2 * Math.PI;
const clamp = (x, a, b) => Math.min(Math.max(a, x), b);
function random(seed) {
  let a = seed | 0 || 12345;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return (a >>> 0) / 4294967296;
  };
}
function sheet(T, w, h, paint, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"));
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapT = t.wrapS = T.RepeatWrapping;
  t.anisotropy = 2;
  return t;
}

// Smooth wrapped noise, coarser along the length of the wood grain.
function grain(w, h, r) {
  const f = new Float32Array(w * h);
  for (let i = 0; i < f.length; i++) f[i] = r();
  return wrappedGrain(w, h, f);
}

function wrappedGrain(w, h, f) {
  return (x, y) => {
    let a = Math.floor(x),
      b = Math.floor(y);
    x -= a;
    y -= b;
    x = x * x * (3 - 2 * x);
    y = y * y * (3 - 2 * y);
    const c = (a + 1) & (w - 1),
      d = ((b + 1) & (h - 1)) * w;
    a &= w - 1;
    b = (b & (h - 1)) * w;
    return (f[b + a] * (1 - x) + f[b + c] * x) * (1 - y) + (f[d + a] * (1 - x) + f[d + c] * x) * y;
  };
}
function bark(T) {
  return sheet(
    T,
    512,
    1024,
    (ctx) => {
      // Decode the offline MapSynth furrows only when painting the shared
      // sheet. The geometry worker has no use for the material.
      const relief = wrappedGrain(128, 128, Float32Array.from(barkRelief, (c) => parseInt(c, 16) / 15));
      const r = random(82019),
        n8 = grain(8, 8, r),
        n32 = grain(32, 16, r),
        n64 = grain(64, 128, r),
        nL = grain(16, 32, r);
      const layer = ctx.createImageData(512, 1024),
        p = layer.data;
      for (let j = 0, i = 0; j < 1024; j++)
        for (let k = 0; k < 512; k++) {
          const x = k / 512,
            y = j / 1024,
            warp = n8(x * 8, y * 8),
            broad = n32(x * 32, y * 16);
          const s = x + warp * 0.047 + broad * 0.012 + n64(x * 64, y * 128) * 0.005;
          // Whole repeats preserve the seam around the trunk and along limbs.
          const plate = relief(s * 128, y * 256);
          const fibre = relief(s * 384 + 47, y * 512 + 31);
          const h = (plate - 0.5) * 102 + (fibre - 0.5) * 56 + 18 * r() + 24 * broad + 12 * warp;
          const ridge = -24 * clamp((0.36 - plate) * 5, 0, 1);
          const lichen = Math.max(0, nL(x * 16, y * 32) + 0.35 * r() + 0.15 * broad - 1.08) * 114;
          const l = 74 + h + ridge + lichen;
          p[i++] = l + 9;
          p[i++] = l - 3 + lichen * 0.2;
          p[i++] = l - 15 + lichen * 0.24;
          p[i++] = 255;
        }
      ctx.putImageData(layer, 0, 0);
    },
    true,
  );
}

// Every spray of leaves on one sheet. See leaf-shapes.mjs for what each cell holds.
function foliage(T) {
  // Phones get the same sheet at the size they had before the extra leaf shapes.
  const cell = typeof innerWidth !== "undefined" && innerWidth < 700 ? 384 : 512;
  const map = sheet(T, cell * columns, cell * rows, (g) => {
    for (let k = 0; k < kinds.length + groups.length; k++) {
      const [x, y, w] = cellBox(k);
      g.save();
      g.translate(x * cell, y * cell);
      g.scale((w * cell) / 512, (w * cell) / 512);
      if (k < kinds.length) leafSpray(g, k);
      else leafGroup(g, k);
      g.restore();
    }
  });
  map.premultiplyAlpha = true;
  return map;
}
function shade(T) {
  return sheet(T, 512, 256, (g) => {
    const a = g.createImageData(512, 256),
      p = a.data;
    const r = random(9254),
      n = grain(128, 128, r);
    for (let j = 0, k = 0; j < 256; j++)
      for (let i = 0; i < 512; i++) {
        const x = ((i % 256) - 128) / 128,
          y = (j - 128) / 128;
        const d = x * x + y * y;
        let opacity;
        if (i < 256) {
          const mass = n(x * 4, y * 4),
            leaf = n(x * 21, y * 21) * 0.64 + n(x * 52, y * 52) * 0.36;
          const s = clamp(1.07 - d * 1.6 + (mass - 0.56) * 0.85, 0, 1);
          opacity = clamp(s * (0.12 + 0.89 * clamp((leaf + mass * 0.36 - 0.42) * 3, 0, 1)), 0, 1);
        } else opacity = Math.pow(Math.max(0, 1 - Math.sqrt(d)), 1.45);
        p[k++] = 14;
        p[k++] = 21;
        p[k++] = 24;
        p[k++] = opacity * 227;
      }
    g.putImageData(a, 0, 0);
  });
}

// The painted sheets are deterministic and shared. Geometry and lighting stay per block.
const textures = new WeakMap();

// The geometry pass needs only Vector3. A positive curb splits ground shade
// into correctly elevated sidewalk and asphalt patches.
function treeGeometry(T, curb, castShadows, canopy) {
  const starts = canopy ? [] : null;
  const pt = (x, y, z) => new T.Vector3(x, y, z);
  const batch = () => ({ pos: [], col: [], uv: [], ix: [] });
  const wood = batch(),
    leaves = batch(),
    shadows = batch();
  const vert = (b, p, u, v, r, g, bv) => {
    const i = b.pos.length / 3;
    b.pos.push(p.x, p.y, p.z);
    b.col.push(r, g, bv);
    b.uv.push(u, v);
    return i;
  };
  const quad = (b, i, j, k, l) => b.ix.push(i, j, k, i, k, l);
  function shadePatch(x, z, w, h, alpha, soft = false) {
    // The walk uses its cached directional shadow map instead of painted shade.
    if (castShadows) return;
    const lo = x - w / 2,
      hi = x + w / 2;
    function strip(a, b, y) {
      if (b <= a) return;
      const u = (t) => (soft ? 0.5 : 0) + 0.002 + 0.496 * ((t - lo) / w);
      const corner = (x, t) =>
        vert(shadows, pt(x, y, z + h * (0.5 - t)), u(x), 0.005 + 0.99 * t, alpha, alpha, alpha);
      quad(shadows, corner(a, 0), corner(b, 0), corner(b, 1), corner(a, 1));
    }
    if (curb > 0) {
      strip(lo, Math.min(hi, -curb), 0.033);
      strip(Math.max(lo, -curb), Math.min(hi, curb), -0.317);
      strip(Math.max(lo, curb), hi, 0.033);
    } else strip(lo, hi, 0.033);
  }
  // Axes are intentionally oblique so crown texture remains visible from below.
  // Signed position within the tree, independent of sprite orientation.
  const crownVectors = [], autumnColors = [];
  // How each leaf card changes with distance. Only Walk's canopy blends levels.
  const fades = canopy ? [] : null;
  let crown, level = 0;
  function card(c, w, h, az, tilt, roll, tone, variant, palette) {
    variant = crown?.spray ?? variant;
    // Past the first level a tree's cards are flat, for half the triangles.
    const flat = fades && crown && level;
    const a = pt(Math.cos(az), 0, -Math.sin(az));
    const b = pt(Math.sin(az) * Math.sin(tilt), Math.cos(tilt), Math.cos(az) * Math.sin(tilt));
    const side = a
      .clone()
      .multiplyScalar(Math.cos(roll))
      .addScaledVector(b, -Math.sin(roll))
      .multiplyScalar(w);
    const up = b.multiplyScalar(Math.cos(roll)).addScaledVector(a, Math.sin(roll)).multiplyScalar(h);
    function corner(u, v) {
      const p = c
        .clone()
        .addScaledVector(side, u - 0.5)
        .addScaledVector(up, v - 0.5);
      if (v === 0.5)
        p.addScaledVector(side.clone().cross(up).normalize(), w * (0.14 + 0.05 * Math.cos(az)));
      if (crown) crownVectors.push((p.x-crown.x)/crown.r, (p.y-crown.y)/crown.r, (p.z-crown.z)/crown.r);
      else crownVectors.push(0,0,0);
      autumnColors.push(crown?.tone ?? 1);
      const l = tone * (0.68 + v * 0.54);
      return vert(
        leaves,
        p,
        ...sheetUV(variant, u, v),
        l * palette[0],
        l * palette[1],
        l * palette[2],
      );
    }
    const a0 = corner(0, 0),
      a1 = corner(1, 0),
      a2 = corner(1, 1),
      a3 = corner(0, 1);
    if (flat) return quad(leaves, a0, a1, a2, a3);
    const m = corner(0.5, 0.5);
    leaves.ix.push(a0, a1, m, a1, a2, m, a2, a3, m, a3, a0, m);
  }
  // Join uneven rings along each limb, including a flared root collar. Bake
  // broad sky and sun gradients into the vertices to avoid per-frame lighting.
  function limb(path, radii, n, r, main = false) {
    let right,
      last,
      along = r();
    const phase = r() * TAU;
    const widths = Array.from({ length: n }, () => 0.89 + 0.19 * r());
    // Far off in Walk, a trunk and its main limbs need fewer sides, and twigs do not show.
    // The random draws above still happen, so the leaves stay where they were.
    if (fades && level === 2) {
      if (n < 7 && !main) return;
      n = main ? 5 : 3;
    }
    for (let i = 0; i < path.length; i++) {
      const p = path[i],
        radius = radii[i];
      const dir = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(i - 1, 0)])
        .normalize();
      if (i === 0) right = Math.abs(dir.x) > 0.95 ? pt(0, 0, 1) : pt(1, 0, 0);
      right.addScaledVector(dir, -dir.dot(right)).normalize();
      const forward = pt(0, 0, 0).crossVectors(right, dir);
      const start = wood.pos.length / 3;
      if (i) along += p.distanceTo(path[i - 1]) / 7;
      for (let k = 0; k <= n; k++) {
        const a = (k * TAU) / n + phase;
        const norm = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(forward, Math.sin(a));
        const base = main && p.y < 1.5;
        const v = p
          .clone()
          .addScaledVector(norm, radius * widths[k % n] * (base ? 1 + 0.11 * Math.cos(5 * a) : 1));
        const sun = Math.max(0, norm.x * 0.53 + norm.y * 0.78 + norm.z * 0.33);
        const occ = (base ? 0.65 : 1) * (p.y > 18 ? 0.65 : 1);
        const scatter = 0.9 + 0.16 * Math.sin(p.y * 1.47 + norm.x * 3.7 + phase);
        const l = (0.4 + sun * 1.23 * scatter + 0.12 * norm.y) * occ;
        vert(wood, v, (k / n) * Math.max(1, Math.round(radii[0] * 1.58)), along, l * 1.04, l, l * 0.96);
        if (i && k) quad(wood, last + k - 1, start + k - 1, start + k, last + k);
      }
      last = start;
    }
  }
  // A fitted offset moves wood and leaves together, starting from
  // the unchanged foot of the trunk. Positive north is negative scene z.
  function lean(pos, first, [east, north, rise]) {
    for (let i = first; i < pos.length; i += 3) {
      const t = clamp(pos[i+1] / rise, 0, 1);
      pos[i] += t * east;
      pos[i+2] -= t * north;
    }
  }
  // Inventory trees with a measured or estimated size grow their own crown.
  // The level sets how much of it to draw. See tree-models/README.md.
  function grown(x, z, record, shape, level) {
    const firstWood = wood.ix.length / 3, firstLeaf = leaves.ix.length / 3;
    leaves.off = crownVectors;
    leaves.tone = autumnColors;
    leaves.fade = fades;
    const item = toItem(x, z, shape);
    const stem = wood.pos.length, sprays = leaves.pos.length;
    addTree(wood, leaves, item, level);
    if (shape.lean) {
      lean(wood.pos, stem, shape.lean);
      lean(leaves.pos, sprays, shape.lean);
    }
    if (shape.facade) {
      faceClearance(wood.pos, stem, x, z, shape.facade);
      faceClearance(leaves.pos, sprays, x, z, shape.facade, fades, level);
    }
    if (record >= 0) {
      (wood.ranges ??= []).push(firstWood, wood.ix.length / 3, record);
      (leaves.ranges ??= []).push(firstLeaf, leaves.ix.length / 3, record);
    }
    if (level === 2) return;
    const height = item.size.height, reach = Math.max(...item.size.spread);
    const east = shape.lean?.[0] ?? 0, north = shape.lean?.[1] ?? 0;
    shadePatch(x + east - height * 0.2, z - north - height * 0.12, reach * 2.2, reach * 2, 0.4);
  }
  function tree(x, z, dbh = 14, distant = false, form = "", record = -1, shape = null, detail = 0, base = 0) {
    level = distant ? 2 : detail;
    if (starts) starts.push({ x, z, base, wood: wood.pos.length / 3, leaves: leaves.pos.length / 3 });
    if (shape) return grown(x, z, record, shape, level);
    if (fades) distant = false;
    const stems = wood.pos.length, spraysStart = leaves.pos.length;
    const firstWood = wood.ix.length / 3, firstLeaf = leaves.ix.length / 3;
    function finishTree() {
      if (record >= 0) {
        shapeCrown(wood, stems, x, z, bottom, size, form, false);
        shapeCrown(leaves, spraysStart, x, z, bottom, size, form, true);
      }
      // These trees have few enough sprays to keep every one at any distance.
      if (fades) fade(fades, leaves.pos, spraysStart, level ? 4 : 5);
      if (record < 0) return;
      (wood.ranges ??= []).push(firstWood, wood.ix.length / 3, record);
      (leaves.ranges ??= []).push(firstLeaf, leaves.ix.length / 3, record);
    }
    const d = clamp(Number(dbh) || 14, 4, 40);
    const r = random((Math.round(x * 131 + z * 32277) ^ Math.round(919 * d)) | 0);
    const radius = d / 28;
    const size = clamp(5 + 0.53 * d, 7.4, 17.5) * (0.89 + 0.25 * r());
    const bottom = 14.5 + Math.min(3, d * 0.09) + r() * 2;
    const center = bottom + size * 0.94;
    const sx = (r() - 0.5) * 2.6,
      sz = (r() - 0.5) * 2.6;
    crown = {x:x+sx, y:center, z:z+sz, r:size, tone:random(Math.round(x*1573-z*991))()};
    // Keep evergreen habit and separate fan-shaped gold from maple reds.
    if (form === "cone") { crown.tone = 1; crown.spray = 7; }
    if (form === "fan") { crown.tone = .54; crown.spray = 6; }
    if (form === "airy") crown.spray = 8;
    if (form === "rounded") crown.tone *= .42;
    const p0 = pt(x, 0, z);
    const palette = [
      [1.12, 1, 0.81],
      [0.83, 0.99, 0.87],
      [1.21, 1.09, 0.81],
      [0.83, 0.88, 0.77],
    ][Math.floor(r() * 4)];
    function conifer() {
      // A single leader and whorls of drooping branches, with one taper
      // shared by the near geometry and the inexpensive distant sprays.
      const base = bottom*.47, top = bottom + size*1.99;
      const leader = (y) => pt(x + sx*y/top, y, z + sz*y/top);
      limb([leader(center),leader(top)], [radius*.22,.025], 5, r, true);
      const levels = distant ? 5 : 10;
      for (let k=0; k<levels; k++) {
        const t=k/(levels-1), y=base+(top-base)*t;
        const origin=leader(y);
        const spread=size*(.67-.46*t);
        for(let j=0; j<(distant?3:6); j++){
          const a=k*2.4+j*TAU/(distant?3:6)+.14*r();
          const tip=origin.clone().add(pt(Math.sin(a)*spread, -spread*(.12+r()*.17), Math.cos(a)*spread));
          if(!distant)limb([origin,tip], [radius*(.23-.12*t),.018], 4, r);
          const at=origin.clone().lerp(tip,.61);
          card(at,spread*(distant?2.35:1.88),size*(distant?1.31:.82),a,.43+r()*.6,(r()-.5)*.46,.69+.46*t,7,palette);
        }
      }
      finishTree();
      crown = null;
      if (!distant) shadePatch(x-size*.73,z-size*.42,size*2.15,size*1.95,.5);
      return;
    }
    if (distant) {
      limb([p0, pt(x+sx, center, z+sz)], [radius, radius*.55], 5, r);
      if (form === "cone") return conifer();
      for (let n=0;n<11;n++) {
        const angle = n * 2.4;
        const shell = n < 8 ? .46*size : .21*size;
        const c = pt(x+sx+Math.sin(angle)*shell, center+size*(n/11-.42), z+sz+Math.cos(angle)*shell);
        card(c, size*1.57, size*1.43, angle, 1.02+.5*r(), r()-.5, .65+.046*n, n%4, palette);
      }
      finishTree();
      crown=null;
      return;
    }
    const trunk = [],
      widths = [];
    const heights = [
      -0.43,
      0.09,
      0.54,
      1.5,
      4.5,
      7.1,
      9.4,
      11.9,
      14,
      16.5,
      bottom + 0.7,
      center - 1,
      center + size * 0.58,
    ];
    for (let i = 0; i < heights.length; i++) {
      const y = heights[i],
        t = Math.max(0, y / center);
      const f = i <= 3 ? 0.02 : Math.min(0.6, y * 0.028);
      const j = (r() - 0.5) * f,
        k = (r() - 0.5) * f;
      trunk.push(pt(x + sx * t + j, y, z + sz * t + k));
      widths.push(
        radius * [1.48, 1.36, 1.16, 1.045, 1, 0.96, 0.9, 0.82, 0.76, 0.65, 0.52, 0.33, 0.02][i],
      );
    }
    limb(trunk, widths, 12, r, true);
    if (form === "cone") return conifer();
    const bearing = r() * TAU;
    const branchCount = d > 20 ? 8 : d > 11 ? 7 : 5;
    for (let i = 0; i < branchCount; i++) {
      const a = bearing + 2.4 * i + (r() - 0.5) * 0.7;
      const f = i / branchCount;
      const start = trunk[5 + Math.round(5 * f)];
      const fork = pt(
        x + sx * 0.45 + Math.sin(a) * size * 0.39,
        bottom - 1.9 + size * (f * 0.87 + r() * 0.24),
        z + sz * 0.45 + Math.cos(a) * size * 0.39,
      );
      const elbow = start.clone().lerp(fork, 0.44);
      elbow.y -= 0.35 + r() * 0.8;
      elbow.x += (r() - 0.5) * 1.52;
      elbow.z += (r() - 0.5) * 1.52;
      const wr = radius * (0.39 + 0.16 * r()) * (1 - f * 0.37);
      const bend = start
        .clone()
        .lerp(elbow, 0.5)
        .add(pt((r() - 0.5) * 0.58, 0, (r() - 0.5) * 0.58));
      const after = elbow
        .clone()
        .lerp(fork, 0.48)
        .add(pt(Math.cos(a) * 0.33, -0.32, Math.sin(a) * 0.35));
      limb(
        [start, bend, elbow, after, fork],
        [wr * 1.17, wr * 0.94, wr * 0.78, wr * 0.69, wr * 0.54],
        7,
        r,
      );
      const count = d > 10 ? 3 : 2;
      for (let j = 0; j < count; j++) {
        const az = a + (j - (count - 1) / 2) * 0.56 + (r() - 0.5) * 0.31;
        const outward = j === 0 ? 0.83 : j === 1 ? 0.68 : 0.49;
        const v = outward * (0.86 + 0.26 * r()) * size;
        const top = bottom + size * (0.41 + f * 0.81 + j * 0.27 + (r() - 0.5) * 0.26);
        const end = pt(x + sx + Math.sin(az) * v, top, z + sz + Math.cos(az) * v);
        const mid = fork
          .clone()
          .lerp(end, 0.55)
          .add(pt(r() - 0.5, -0.3 - 0.45 * r(), r() - 0.5));
        limb([fork, mid, end], [wr * 0.62, wr * 0.38, 0.033], 5, r);
        const sun = 0.65 + (0.39 * (end.y - bottom)) / size + 0.2 * Math.sin(az) + 0.09 * Math.cos(az);
        const sprays = d > 10 ? 4 : 5;
        for (let q = 0; q < sprays; q++) {
          const spin = az + q * 2.39 + r() * 0.94;
          const c = end
            .clone()
            .add(
              pt(
                Math.sin(spin) * size * 0.15,
                size * (r() - 0.55) * 0.26,
                Math.cos(spin) * size * 0.15,
              ),
            );
          const w = size * (0.6 + r() * 0.39);
          const h = w * (0.81 + 0.42 * r());
          const tilt = 0.32 + r() * 1.19;
          if (q === 0 || q === 2) {
            const tip = c
              .clone()
              .addScaledVector(pt(Math.sin(spin), 0.35, Math.cos(spin)), size * 0.13);
            limb(
              [
                mid,
                mid
                  .clone()
                  .lerp(tip, 0.54)
                  .add(pt(0, -0.18, 0.3 * r())),
                tip,
              ],
              [wr * 0.24, 0.052, 0.016],
              4,
              r,
            );
          }
          card(
            c,
            w,
            h,
            spin,
            tilt,
            (r() - 0.5) * 1.1,
            clamp(sun * (0.69 + 0.59 * r()), 0.31, 1.68),
            Math.floor(r() * 4),
            palette,
          );
        }
      }
    }
    // Inner crown and uppermost shoots fill the gaps without a solid shell.
    for (let k = 0; k < 14; k++) {
      const a = bearing + k * 2.4;
      const c = pt(
        x + sx + Math.sin(a) * size * 0.21,
        center + size * (r() * 0.92 - 0.1),
        z + sz + Math.cos(a) * size * 0.21,
      );
      card(
        c,
        size * 0.69,
        size * 0.77,
        a,
        0.23 + r() * 1.28,
        r() - 0.5,
        c.y < center + 0.35 * size ? 0.64 : 1.14,
        k % 4,
        palette,
      );
    }
    crown = null;
    finishTree();
    const reach = center * (0.3 + r() * 0.12);
    shadePatch(x - reach, z - reach * 0.59, size * 2.96, size * 2.74, 0.4);
    shadePatch(x - reach * 0.8, z - reach * 0.67, size * 2.2, size * 2.2, 0.16);
    for (let i = 1; i <= 6; i++)
      shadePatch(x - i * 0.72, z - i * 0.41, 2.2 + radius * 2.9, 1.15 + radius * 2.1, 0.25, true);
    shadePatch(p0.x, p0.z, 4.1 + radius * 3, 3.3 + radius * 3, 0.6, true);
    shadePatch(p0.x - 0.5, p0.z - 0.23, 3.45 + radius, 1.98 + radius, 0.44, true);
  }
  // Tall, narrow evergreens beside a path. A single tilted spray the
  // height of the hedge would extend several feet beyond its footprint.
  // Stack short whorls and narrow them towards the leader instead.
  function upright(x, z, w, h, r) {
    const count = clamp(Math.ceil(2.6 * h / w), 4, 18), step = h / (count + 1.4);
    limb([pt(x, -.08, z), pt(x, .88 * h, z)], [w * .026, .025], 5, r);
    const palette = [.79, .98, .72];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), width = w * (1 - .65 * t ** 3 - Math.max(0, .20 - t));
      for (let j = 0; j < 6; j++) {
        const a = 2.4 * i + TAU * j / 6 + .20 * r(), d = width * (.21 + .05 * r());
        const c = pt(x + d * Math.sin(a), (i + 1.16 + .08 * r()) * step, z + d * Math.cos(a));
        card(c, width * (.48 + .08 * r()), 2.13 * step, a, .19 - .15 * t, .19 * (r() - .5),
          .69 + .33 * t + .18 * Math.sin(a) + .17 * r(), 4 + j % 2, palette);
      }
    }
    shadePatch(x, z, 1.43 * w, 1.36 * w, .82, true);
  }
  function shrub(x, z, width = 4, height = 3, form) {
    const w = Math.max(0.25, width),
      h = Math.max(0.25, height);
    const r = random((Math.round(x * 1733 + z * 7451) ^ Math.round(3841 * h)) | 0);
    if (form === "upright") return upright(x, z, w, h, r);
    const palette = [
      [0.83, 0.93, 0.71],
      [1.05, 0.9, 0.49],
      [0.62, 0.82, 0.65],
      [1.28, 1.17, 0.62],
      [0.64, 0.74, 0.56],
    ][Math.floor(r() * 5)];
    const n = clamp(Math.floor((w / h) * 5), 5, 13);
    const start = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = start + (i * TAU) / n;
      const c = pt(x + Math.sin(a) * w * 0.21, h * (0.35 + r() * 0.1), z + Math.cos(a) * w * 0.21);
      card(
        c,
        w * (0.64 + 0.36 * r()),
        h * (1.03 + 0.24 * r()),
        a,
        0.1 + r() * 0.52,
        (r() - 0.5) * 0.44,
        0.63 + 0.22 * Math.sin(a) + r() * 0.27,
        4 + (i % 2),
        palette,
      );
    }
    for (let k = 0; k < 4; k++) {
      const a = start + 2.4 * k;
      const c = pt(x + Math.sin(a) * w * 0.12, h * (0.63 + r() * 0.07), z + Math.cos(a) * w * 0.12);
      card(
        c,
        w * 0.81,
        h * 0.85,
        a,
        0.38 + r() * 0.7,
        0.2 - r() * 0.4,
        0.97 + 0.38 * r(),
        4 + (k % 2),
        palette,
      );
    }
    shadePatch(x - 0.1 * h, z - 0.07 * h, w * 1.94, w * 1.62, 0.76, true);
    shadePatch(x, z, w * 1.19, w * 1.13, 0.54, true);
  }
  // WebGL 2 supports half floats even where JavaScript lacks Float16Array.
  // The renderer reads the same two-byte fields through Float16BufferAttribute.
  function channel(values) {
    if (!starts) return new Float32Array(values);
    if (typeof Float16Array !== "undefined") return new Float16Array(values);
    const packed = new Uint16Array(values.length);
    for (let i = 0; i < values.length; i++) packed[i] = toHalfFloat(values[i]);
    return packed;
  }
  function pack(b) {
    if (!b.ix.length) return null;
    // Every vertex is indexed. Three reserves index 65535 for primitive restart.
    const Index = b.pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    // Tints, UVs and leaf directions need less precision than geometry.
    const data = {
      pos: new Float32Array(b.pos),
      uv: channel(b.uv),
      ix: new Index(b.ix),
    };
    if (b.ranges?.length) {
      data.ranges = new Uint32Array(b.ranges);
      b.ranges.length = 0;
    }
    if (b === shadows) {
      data.col = new Float32Array((b.col.length / 3) * 4).fill(1);
      for (let i = 0; i < b.col.length; i += 3) data.col[(i / 3) * 4 + 3] = b.col[i];
    } else data.col = channel(b.col);
    if (b === leaves) {
      data.crownOffset = channel(crownVectors);
      data.leafTone = channel(autumnColors);
      crownVectors.length = autumnColors.length = 0;
      if (fades?.length) {
        data.leafFade = channel(fades);
        fades.length = 0;
      }
    }
    if (starts && b !== shadows) {
      // Every vertex on a tree uses the same distance to the viewer. Keep
      // the trunk position in whole local feet even for anonymous stems.
      const root = data.root = new Int16Array((b.pos.length / 3) * 2);
      const first = b === wood ? "wood" : "leaves";
      for (let i = 0; i < starts.length; i++) {
        const p = starts[i], end = starts[i + 1]?.[first] ?? b.pos.length / 3;
        const x = Math.round(p.x), z = Math.round(p.z);
        // Seat the whole tree at its root. A branch extending across a
        // slope or over a bridge must not bend to follow the pavement.
        for (let j = p[first]; j < end; j++) {
          root[2 * j] = x;
          root[2 * j + 1] = z;
          data.pos[3 * j + 1] += p.base;
        }
      }
    }
    b.ix.length = b.uv.length = b.col.length = b.pos.length = 0;
    return data;
  }
  const collect = () => ({ wood: pack(wood), leaves: pack(leaves), shadows: pack(shadows) });
  return { tree, shrub, collect };
}

// Ordered [x, z, caliper, distant?] tuples use exactly the same units and
// defaults as tree(). All transferable arrays own their entire buffers.
export function generateTrees(...args) {
  return finishNow(generateTreeSteps(...args));
}

// A blocked worker must not put a whole block of trees on one frame.
export function* generateTreeSteps(T, points, curb = 0, castShadows = false, canopy = false) {
  // Shrubs share the tree worker and batches. A string tag distinguishes
  // their width/height arguments from the normal numeric tree records.
  const { tree, shrub, collect } = treeGeometry(T, curb, castShadows, canopy);
  let count = 0;
  for (const point of points) {
    // Grown trees cost a few milliseconds each. Keep fallback frames short.
    if (++count % 8 === 0 || (point[6] && !point[3])) yield;
    if (point[0] === "shrub") shrub(point[1], point[2], point[3], point[4], point[5]);
    else tree(...point);
  }
  yield;
  return collect();
}

export function treeTransfers(buffers) {
  return Object.values(buffers).flatMap((batch) =>
    batch ? Object.values(batch).map((array) => array.buffer) : [],
  );
}

// Ease a branch toward a measured facade without moving its root.
// For excess d beyond the start of the bend, keep reach*d/(reach+d).
// The slope starts at one and stays positive. This avoids stacking all
// the tips in one plane. Release the limit gradually above the eave.
function faceClearance(pos, first, x, z, walls, fades, level) {
  for (const [east, north, gap, height] of walls) {
    const width = Math.min(7, gap * .5 + 2);
    function inset(dx, y, dz) {
      const reach = Math.min(width, .3 * y);
      const d = dx * east - dz * north - gap + reach - Math.max(0, y - height) * .55;
      return reach > 0 && d > 0 ? d * d / (reach + d) : 0;
    }
    for (let i = first, j = first / 3 * 4; i < pos.length; i += 3, j += 4) {
      const dx = pos[i] - x, y = pos[i + 1], dz = pos[i + 2] - z;
      const start = inset(dx, y, dz);
      pos[i] -= east * start;
      pos[i + 2] += north * start;
      if (!fades) continue;
      if (fades[j + 3]) {
        // The shader and hit test subtract the fade vector. Keep all
        // corners of a shrinking card aimed at the same fitted point.
        const end = inset(dx - fades[j], y - fades[j + 1], dz - fades[j + 2]);
        fades[j] -= east * (start - end);
        fades[j + 2] += north * (start - end);
      } else if (level === 0 && (pos.length - i) % 15 === 3) {
        // The fifth vertex settles onto the four corners. Count from
        // the end because the optional core precedes all close sprays.
        for (const k of [0, 2]) {
          const p = i + k;
          fades[j + k] = pos[p] - (pos[p - 12] + pos[p - 9] + pos[p - 6] + pos[p - 3]) / 4;
        }
      }
    }
  }
}

export function greenery(T, scene, curb = 0, { castShadows = false } = {}) {
  const { tree, shrub, collect } = treeGeometry(T, curb, castShadows);
  function finish(buffers) {
    const { wood, leaves, shadows } = buffers ?? collect();
    function mount(name, b, paint, params, alpha = false) {
      if (!textures.has(T)) textures.set(T, new Map());
      const maps = textures.get(T);
      if (!maps.has(paint)) maps.set(paint, paint(T));
      const map = maps.get(paint);
      const g = new T.BufferGeometry();
      // Wrap the exact-size buffers without copying the transferred arrays.
      g.setAttribute("position", new T.Float32BufferAttribute(b.pos.buffer, 3));
      const Attribute = b.col.BYTES_PER_ELEMENT === 2 ? T.Float16BufferAttribute : T.Float32BufferAttribute;
      if (b.root) g.setAttribute("treeRoot", new T.Int16BufferAttribute(b.root.buffer, 2));
      g.setAttribute("uv", new Attribute(b.uv.buffer, 2));
      g.setAttribute("color", new Attribute(b.col.buffer, alpha ? 4 : 3));
      const Index = b.ix instanceof Uint32Array ? T.Uint32BufferAttribute : T.Uint16BufferAttribute;
      g.setIndex(new Index(b.ix.buffer, 1));
      const m = new T.MeshBasicMaterial({ map, vertexColors: true, ...params });
      m.userData.sharedMap = true;
      if (b === leaves) {
        g.setAttribute("crownOffset", new Attribute(b.crownOffset.buffer, 3));
        g.setAttribute("leafTone", new Attribute(b.leafTone.buffer, 1));
        if (b.leafFade) g.setAttribute("leafFade", new Attribute(b.leafFade.buffer, 4));
        const light = new T.Vector3(205,150,90).normalize();
        const autumn = m.userData.autumn = {value: false};
        m.userData.crownSun = light;
        const dim = (m.userData.crownDim = { value: 0 });
        m.onBeforeCompile = (shader) => {
          shader.uniforms.crownSun = {value:light};
          shader.uniforms.crownDim = dim;
          shader.uniforms.autumn = autumn;
          shader.fragmentShader = "uniform bool autumn; varying float season;\n" +
            shader.fragmentShader.replace("#include <map_fragment>", `
              #include <map_fragment>
              // The sheet is premultiplied, so distant leaves keep their color instead of
              // blending with the empty pixels around them.
              diffuseColor.rgb /= max(diffuseColor.a, .02);
              // Smaller mip levels blur leaves below the alpha cutoff. Make up for it, or
              // crowns would thin out with distance.
              vec2 texel = vMapUv * vec2(textureSize(map, 0));
              vec2 across = dFdx(texel), down = dFdy(texel);
              float mip = max(0., .5 * log2(max(dot(across,across), dot(down,down))));
              diffuseColor.a *= 1. + min(mip, 3.) * .2;`)
            .replace("#include <color_fragment>", `
              #include <color_fragment>
              if (autumn && season < .87) {
                float l = dot(diffuseColor.rgb,vec3(.27,.64,.09));
                vec3 rust = mix(vec3(2.35,.255,.04), vec3(1.96,.105,.038), min(1.,season * 3.));
                vec3 gold = mix(vec3(2.49,.79,.054),vec3(1.9,1.27,.083),season);
                vec3 amber = mix(rust,gold,smoothstep(.18,.38,season));
                diffuseColor.rgb = mix(l*amber, diffuseColor.rgb*.72,smoothstep(.68,.87,season));
              }`);
          shader.vertexShader = "attribute float leafTone; varying float season; attribute vec3 crownOffset; uniform vec3 crownSun; uniform float crownDim;\n" +
            shader.vertexShader.replace("#include <color_vertex>", `
              #include <color_vertex>
              season = leafTone;
              float radius = length(crownOffset);
              if (radius > .001) {
                vec3 outward = crownOffset / radius;
                float edge = smoothstep(.24,1.05,radius);
                float sunward = max(dot(outward,crownSun),0.);
                vec3 sight = normalize(cameraPosition - (modelMatrix * vec4(position,1.)).xyz);
                // The sheet and spray already shade the lower leaves. Keep the crown
                // gradient gentle and leave daytime transmission to summerCanopy.
                float height = smoothstep(-.62,.95,crownOffset.y + .23*sunward);
                vec3 body = mix(vec3(.47,.59,.54),vec3(1.,.98,.84),height);
                vec3 lit = body*(.75+edge*(.19+sunward*.21));
                // After dark the crowns flatten, or their undersides would close up to black.
                float through = pow(clamp(dot(-sight,crownSun),0.,1.),3.);
                vec3 dark = vec3(.59+edge*(.30+sunward*.51)) + vec3(.52,.42,.12)*edge*(through+.23*sunward);
                vColor.rgb *= mix(lit,dark,crownDim);
              }`);
        };
      }
      const mesh = new T.Mesh(g, m);
      mesh.castShadow = castShadows;
      mesh.name = name;
      if (b.ranges) mesh.userData.treeRanges = b.ranges;
      scene.add(mesh);
    }
    if (wood) mount("Street trees • bark", wood, bark, {});
    if (leaves)
      mount("Street trees and hedges • foliage", leaves, foliage, {
        side: T.DoubleSide,
        alphaTest: 0.38,
      });
    if (shadows)
      mount(
        "Ground shade",
        shadows,
        shade,
        {
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        },
        true,
      );
  }
  return { tree, shrub, finish };
}
