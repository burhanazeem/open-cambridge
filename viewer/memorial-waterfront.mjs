import * as T from "three";
import shores from "../walk/memorial-waterfront.json" with { type: "json" };

// Local feet. Axes are the city path/road alignments. The first and last
// pier stations are the corresponding Water intersections, rounded to 1 ft.
// The ornamental profiles and the two interior pier stations are estimates.
const crossings = [
  {
    name: "Weeks",
    start: [-1430.3, -3200.7],
    axis: [-0.61627703, -0.78752945],
    width: 25,
    spans: [186, 282, 384, 480],
    rises: [125, 546],
    height: 16.7,
  },
  {
    name: "Anderson",
    start: [-2809.9, -2988.4],
    axis: [-0.52409743, -0.85165832],
    width: 61,
    spans: [253, 329, 410, 486],
    rises: [114, 610],
    height: 14.9,
  },
  {
    name: "Western Avenue",
    start: [-1075, -4985.6],
    axis: [-0.99505094, -0.09936612],
    width: 57,
    spans: [82, 171, 266, 356],
    rises: [58, 406],
    height: 14.7,
    concrete: true,
  },
  {
    name: "River Street",
    start: [-1041, -6020.4],
    axis: [-0.92371349, -0.38308405],
    width: 58,
    spans: [78, 168, 266, 355],
    rises: [63, 410],
    height: 15.2,
    concrete: true,
  },
  {
    name: "Eliot",
    start: [-5434.2, -2152.6],
    axis: [-0.84968444, -0.52729152],
    width: 73,
    spans: [115, 204, 298, 387],
    rises: [5, 460],
    height: 16.3,
  },
];

// In the drive only, remove the at-grade crossing surfaces inside the
// raised bridge footprints. Clip crossing triangles to the four edges
// rather than dropping triangles shared with the approach or its curb.
// No terrain, water or source planimetry changes.
export function clipFlatDecks({ p, c, uv, ix, kind }) {
  if (kind !== 0) return;
  for (const {
    start: [x, y],
    axis: [u, v],
    width,
    spans: [a, , , b],
  } of crossings.filter(({ name }) => name !== "Eliot")) {
    const w = width / 2 + 4;
    const xmin = x + b * u - 65,
      xmax = x + a * u + 65,
      zmax = -y - b * v + 65,
      zmin = -y - a * v - 65;
    const d = (i) => (p[i * 3] - x) * u - (p[i * 3 + 2] + y) * v;
    const f = (i) => -(p[i * 3] - x) * v - (p[i * 3 + 2] + y) * u;
    function intersect(i, j, t) {
      const n = p.length / 3;
      for (const arr of [p, c, uv]) {
        const sz = arr === uv ? 2 : 3;
        for (let k = 0; k < sz; k++) arr.push((1 - t) * arr[i * sz + k] + t * arr[j * sz + k]);
      }
      return n;
    }
    const planes = [(i) => d(i) - a + 14, (i) => b + 14 - d(i), (i) => f(i) + w, (i) => w - f(i)];
    const count = ix.length;
    let write = 0;
    for (let j = 0; j < count; j += 3) {
      const l = ix[j],
        m = ix[j + 1],
        n = ix[j + 2];
      if (
        uv[l * 2] === 1 ||
        Math.max(p[l * 3], p[m * 3], p[n * 3]) < xmin ||
        Math.min(p[l * 3], p[m * 3], p[n * 3]) > xmax ||
        Math.max(p[l * 3 + 2], p[m * 3 + 2], p[n * 3 + 2]) < zmin ||
        Math.min(p[l * 3 + 2], p[m * 3 + 2], p[n * 3 + 2]) > zmax
      ) {
        ix[write++] = l;
        ix[write++] = m;
        ix[write++] = n;
        continue;
      }
      let poly = [l, m, n];
      for (const plane of planes) {
        const inside = [],
          outside = [];
        let prev = poly.at(-1),
          h = plane(prev);
        for (const i of poly) {
          const k = plane(i);
          const before = h < 0,
            after = k < 0;
          if (before !== after) {
            const q = intersect(prev, i, h / (h - k));
            inside.push(q);
            outside.push(q);
          }
          (k < 0 ? outside : inside).push(i);
          prev = i;
          h = k;
        }
        for (let j = 2; j < outside.length; j++) ix.push(outside[0], outside[j - 1], outside[j]);
        poly = inside;
        if (poly.length === 0) break;
      }
    }
    for (let i = count; i < ix.length; i++) ix[write++] = ix[i];
    ix.length = write;
  }
}

// Build one indexed, vertex-coloured mesh per structure. s is distance
// down the alignment, w is transverse distance, h is above the datum.
function builder(scene, name, [x, y] = [0, 0], [u, v] = [1, 0]) {
  const p = [],
    c = [],
    ix = [],
    colors = new Map();
  const vertex = ([s, w, h], color) => {
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    const rgb = colors.get(color);
    p.push(x + u * s - v * w, h, -y - v * s - u * w);
    c.push(rgb.r, rgb.g, rgb.b);
  };
  function face(a, b, d, e, color) {
    const i = p.length / 3;
    vertex(a, color);
    vertex(b, color);
    vertex(d, color);
    ix.push(i, i + 1, i + 2);
    if (e) {
      vertex(e, color);
      ix.push(i, i + 2, i + 3);
    }
  }
  function box(s, w, h, l, t, r, color) {
    const pt = (a, b, z) => [s + a * l * 0.5, w + b * t * 0.5, h + r * z];
    for (const sign of [-1, 1]) {
      face(pt(sign, -1, 0), pt(sign, 1, 0), pt(sign, 1, 1), pt(sign, -1, 1), color);
      face(pt(-1, sign, 0), pt(1, sign, 0), pt(1, sign, 1), pt(-1, sign, 1), color);
    }
    face(pt(-1, -1, 1), pt(-1, 1, 1), pt(1, 1, 1), pt(1, -1, 1), color);
  }
  function finish() {
    if (!ix.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    if (name.endsWith(" bridge")) {
      // A faint masonry grain at a constant scale in world feet.
      mesh.material.onBeforeCompile = (shader) => {
        shader.vertexShader =
          "varying vec3 stonePosition;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\n stonePosition=position;",
          );
        shader.fragmentShader =
          "varying vec3 stonePosition;\n" +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
             vec2 tile=vec2(dot(vec2(.86,.51),stonePosition.xz),stonePosition.y);
             float coarse=diffuseColor.r>.22 && diffuseColor.r>diffuseColor.b*1.7 ? 1. : 0.;
             tile*=mix(vec2(.32,.71),vec2(1.,3.8),coarse);
             tile.x += .5 * mod(floor(tile.y),2.);
             vec3 id = fract(vec3(floor(tile).xyx)*vec3(.1031,.103,.0973));
             id+=dot(id,id.yzx+33.33);
             float tone=fract((id.x+id.y)*id.z);
             float distanceFade=1.-smoothstep(.19,.87,length(fwidth(tile)));
             vec2 edge=abs(fract(tile)-.5);
             float seam=smoothstep(.435,.5,max(edge.x,edge.y));
             diffuseColor.rgb*=1.+distanceFade*(.14*(tone-.5)-.22*seam);
          `,
          );
      };
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
  }
  return { face, box, finish };
}

const limestone = 0xe3d2b2,
  granite = 0xa69581,
  darkStone = 0x826f5f,
  bronze = 0x3d4440;
function bridge(scene, b) {
  const {
    name,
    start,
    axis,
    width,
    spans,
    rises: [first, last],
    height,
  } = b;
  const { face, box, finish } = builder(scene, name + " bridge", start, axis);
  const weeks = name === "Weeks",
    eliot = name === "Eliot",
    concrete = b.concrete,
    brick = concrete ? 0xb1a291 : weeks ? 0x974f38 : eliot ? 0x984631 : 0x885345;
  const center = (spans[1] + spans[2]) / 2,
    w = width / 2;
  const grade = (s) => {
    const t = Math.abs(s - center) / (s < center ? center - first : last - center);
    return 0.4 + height * (1 - t * t);
  };
  // Running surface and string courses parallel to its gentle crown.
  for (let s = first; s < last; s += 5) {
    const end = Math.min(s + 5, last),
      h = grade(s),
      k = grade(end);
    const band = (x, y, u, v, c) => face([s, x, h + y], [s, u, h + v], [end, u, k + v], [end, x, k + y], c);
    band(-w, 0, w, 0, weeks ? 0xa29387 : 0x5e6063);
    for (const sign of [-1, 1]) {
      const strip = (x, y, u, v, c) => band(sign * x, y, sign * u, v, c);
      if (!weeks) {
        strip(w - 10, 0.36, w, 0.36, 0xccc0ac);
        strip(w - 10, 0, w - 10, 0.36, 0x968b7b);
        strip(0.2, 0.04, 0.52, 0.04, 0xedbb66);
        strip(w - 15.5, 0.04, w - 15.1, 0.04, 0xe8e5dc);
        if ((s - first) % 40 < 10) strip(10, 0.04, 10.4, 0.04, 0xe8e5dc);
      }
      if (s < spans[0] || end > spans[3]) {
        // Hold the foot of sloping abutments below the water line.
        face(
          [s, w * sign, -6],
          [s, w * sign, h - 0.51],
          [end, w * sign, k - 0.51],
          [end, w * sign, -6],
          brick,
        );
      }
      strip(w + 0.17, -0.6, w + 0.17, 0, limestone);
      strip(w + 0.06, 0, w + 0.06, 0.98, weeks ? limestone : brick);
      const cap = weeks ? limestone : eliot ? 0xd8c8b3 : 0xaa9483;
      if (!weeks) {
        strip(w, 0.85, w, 3.7, brick);
        strip(w - 1.38, 0.34, w - 1.38, 3.67, brick);
        strip(w + 0.28, 0.57, w + 0.28, 0.84, darkStone);
      } else {
        strip(w - 1.16, 0, w - 1.16, 0.98, limestone);
        strip(w - 1.16, 0.98, w + 0.06, 0.98, limestone);
      }
      strip(w + 0.31, 3.5, w + 0.31, 4.06, cap);
      strip(w + 0.31, 4.06, w - 1.62, 4.06, cap);
      strip(w - 1.62, 4.06, w - 1.62, 3.5, cap);
      strip(w + 0.31, 3.5, w - 1.62, 3.5, darkStone);
    }
  }
  for (const sign of [-1, 1]) {
    if (weeks)
      for (let s = first; s < last; s += 1.62) {
        box(s, sign * (w - 0.55), grade(s) + 0.91, 0.59, 0.7, 2.71, limestone);
      }
    for (let s = first; s <= last; s += weeks ? 21 : 32) {
      box(s, sign * (w - 0.6), grade(s) + 0.4, weeks ? 2.6 : 1.4, 1.8, 3.68, weeks ? limestone : brick);
    }
  }
  // Three masonry barrel vaults. The deep underside and submerged feet
  // are visible from a bicycle at water level on the adjacent bank.
  for (let j = 1; j <= 3; j++) {
    const a = spans[j - 1],
      d = spans[j],
      m = (a + d) / 2;
    const radius = (d - a) / 2 - (weeks ? 5.25 : 6);
    const arch = (angle, dr) => {
      const t = Math.sin(angle),
        q = Math.cos(angle);
      return [
        m + (radius + dr) * t,
        -1.24 + (grade(m) - 2.3 + dr) * q * (1 - (eliot || concrete ? 0.07 : 0.24) * Math.abs(t)),
      ];
    };
    const steps = 40;
    for (let i = 0; i < steps; i++) {
      const t = (i / steps - 0.5) * Math.PI,
        k = ((i + 1) / steps - 0.5) * Math.PI;
      const [s, h] = arch(t, 0),
        [e, g] = arch(k, 0),
        [s1, h1] = arch(t, 2.15),
        [e1, g1] = arch(k, 2.15);
      const inside = eliot ? 0x434242 : 0x473a36;
      face([s, -w, h], [s, w, h], [e, w, g], [e, -w, g], inside);
      for (const sign of [-1, 1]) {
        const z = w * sign,
          front = (w + 0.14) * sign;
        face([s1, z, h1], [s1, z, grade(s1) - 0.53], [e1, z, grade(e1) - 0.53], [e1, z, g1], brick);
        face(
          [s, front, h],
          [s1, front, h1],
          [e1, front, g1],
          [e, front, g],
          concrete
            ? 0xc0b19c
            : weeks || eliot
              ? i % 4 === 0
                ? 0xd0bca2
                : limestone
              : i % 4 === 0
                ? 0x896657
                : 0x9b7763,
        );
        face(
          [s, front, h],
          [s, sign * (w - 1.8), h - 0.07],
          [e, sign * (w - 1.8), g - 0.07],
          [e, front, g],
          granite,
        );
        if (!weeks) {
          const [s2, h2] = arch(t, 2.82),
            [e2, g2] = arch(k, 2.82);
          face(
            [s1, front, h1],
            [s2, front, h2],
            [e2, front, g2],
            [e1, front, g1],
            concrete ? 0x8d7f72 : i % 2 ? 0x643d33 : 0x754236,
          );
        }
      }
      if (eliot)
        for (let z = -w + 8; z < w - 2; z += 8) {
          face([s, z, h], [s, z, h - 0.8], [e, z, g - 0.8], [e, z, g], 0x4b4541);
          face([s, z, h - 0.8], [s, z + 1.1, h - 0.8], [e, z + 1.1, g - 0.8], [e, z, g - 0.8], 0x2b2726);
        }
    }
  }
  for (const s of spans) {
    const H = grade(s),
      t = weeks ? 10.5 : 12;
    box(s, 0, -5.3, t, width + 6, 3.7, 0x786859);
    box(s, 0, -3.2, t + 0.56, width + 7, 2.15, granite);
    box(s, 0, -1.4, t - 4, width, H + 0.7, brick);
    for (const sign of [-1, 1]) {
      const pier = (dx, dz, h, a, z, b, c) => box(s + dx, sign * (w + dz), h, a, z, b, c);
      pier(0, 0.3, H - 0.56, t, 2.58, 4.63, weeks ? limestone : brick);
      pier(0, 0.3, H + 4, t + 0.4, 2.96, 0.53, limestone);
      if (weeks) {
        const mid = (H - 1.1) * 0.5;
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12,
            b = ((i + 1) * Math.PI) / 12;
          const pt = (q, r, z) => [s + r * Math.cos(q), sign * (w + z), mid + r * Math.sin(q)];
          face(pt(a, 4, 0.3), pt(b, 4, 0.3), pt(b, 3.5, 0.51), pt(a, 3.5, 0.51), limestone);
          face(pt(a, 3.5, 0.51), pt(b, 3.5, 0.51), pt(b, 3.2, 0.42), pt(a, 3.2, 0.42), granite);
          face(pt(a, 3.2, 0.42), pt(b, 3.2, 0.42), pt(b, 0.01, 0.9), pt(a, 0.01, 0.9), 0xd6c1a3);
        }
      } else if (concrete) {
        if (name === "Western Avenue") {
          for (let i = 0; i < 7; i++) {
            const h = H - 2 - ((H - 2) * i) / 7;
            pier(0, 0.6, h, 7 + (1 - i / 7) * Math.min(31, H * 2), 1.4, 0.39, darkStone);
            pier(0, 0.52, h + 0.32, 7 + (1 - i / 7) * Math.min(31, H * 2), 1.4, 0.37, limestone);
          }
        } else {
          pier(0, 1.1, -1.8, 8, 2.8, H * 0.67, 0x9c9185);
          pier(0, 1.12, H * 0.67 - 2.1, 10, 3.3, 0.96, limestone);
          pier(0, 0.91, H * 0.67 - 1.14, 7, 3.2, 2.1, 0xc2b29d);
        }
      } else if (eliot) {
        pier(0, 0.6, -1.1, 7.9, 1.65, H + 2.15, brick);
        pier(0, 0.6, -1.2, 8, 1.8, 3.8, limestone);
        pier(0, 1.5, H - 9, 2.95, 0.25, 6.8, darkStone);
        pier(0, 1.67, H - 8.75, 2.57, 0.26, 6.29, limestone);
      } else {
        for (const dx of [-2.3, 2.3])
          for (let i = 0; i < 9; i++)
            pier(
              dx,
              1.2,
              -1.32 + (i * (H + 1)) / 9,
              2.48,
              2 + (i % 2) * 0.35,
              (H + 1) / 9,
              i % 2 ? 0x9b796b : 0xbb9986,
            );
        pier(0, 1.23, H - 0.6, 8.4, 2.9, 1, limestone);
      }
      if (!weeks) {
        pier(0, -1.45, H + 0.4, 1.32, 1.32, 3, bronze);
        pier(0, -1.45, H + 2.8, 0.48, 0.48, 17.6, bronze);
        for (const dir of eliot ? [-1, 1] : [1]) {
          pier(4 * dir, -1.45, H + 20, 8, 0.36, 0.36, bronze);
          pier(7.7 * dir, -1.45, H + 19.7, 2, 1, 0.54, bronze);
          pier(7.7 * dir, -1.45, H + 19.29, 1.71, 0.94, 0.42, 0xe7d9ba);
        }
      }
    }
  }
  finish();
}

function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}

// A small procedurally painted atlas for the distant bank. A separate
// seed keeps canopy spacing independent of context/device availability.
function foliage() {
  if (typeof document === "undefined") return null;
  const rand = rng(86787),
    canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  function blob(x, y, r, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(i * 256, 0);
    for (let j = 0; j < 11; j++) {
      ctx.strokeStyle = j % 2 ? "#433c30" : "#615644";
      ctx.beginPath();
      ctx.moveTo(128, 255);
      ctx.quadraticCurveTo(128 + rand() * 6, 171, 38 + rand() * 172, 74 + rand() * 65);
      ctx.lineWidth = 1.4 + rand() * 2;
      ctx.stroke();
    }
    const hue = 75 + rand() * 29;
    for (let j = 0; j < 126; j++) {
      const a = rand() * Math.PI * 2,
        f = Math.sqrt(rand()),
        x = 128 + Math.sin(a) * f * 88,
        y = 111 + Math.cos(a) * f * 75,
        r = 12 + rand() * 18;
      const tone = 19 + (145 - y) * 0.08 + rand() * 7;
      blob(x, y, r * 0.9, "hsl(" + hue + ",33%," + tone + "%)");
      for (let k = 0; k < 83; k++) {
        const t = rand() * Math.PI * 2,
          d = Math.sqrt(rand()) * r,
          dy = Math.sin(t) * d;
        blob(
          x + Math.cos(t) * d,
          y + dy,
          1 + rand() * 4,
          "hsl(" + (hue + rand() * 14 - 8) + ",36%," + (tone + rand() * 12 - dy * 0.39) + "%)",
        );
      }
    }
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// Keep the road approaches free of ground cover in both renderers.
function inLanding(x, y, r) {
  if (Math.abs(x - 390) < 45 + r && y < -9130) return true;
  if (Math.abs(x - 5960 + (y + 9394) * 0.366) < 55 + r && y < -9180) return true;
  return crossings.some(
    ({ start: [a, b], axis: [p, q], width }) =>
      Math.hypot(x - a, y - b) < 745 + r && Math.abs((x - a) * q - (y - b) * p) < width / 2 + r,
  );
}

function distantShore(scene) {
  const bank = [...shores.east.slice(0, -1), ...shores.bank];
  const rand = rng(28454),
    map = foliage();
  const { face, finish } = builder(scene, "Riverbend bank");
  const points = [],
    uv = [],
    colors = [],
    ix = [];
  for (let i = 1; i < bank.length; i++) {
    const [x, y] = bank[i - 1],
      [a, b] = bank[i],
      l = Math.hypot(a - x, b - y),
      u = (a - x) / l,
      v = (b - y) / l;
    const landing = inLanding((x + a) / 2, (y + b) / 2, l / 2 + 10);
    const lip = landing ? -0.15 : 1.1;
    face([x, y, -6.2], [a, b, -6.2], [a, b, lip], [x, y, lip], 0x635947);
    // Low ground cover behind the edge closes the bright sliver where
    // the distant terrain runs past the limit of rendered ground.
    if (!landing)
      face(
        [x - 7 * v, y + 7 * u, 0],
        [a - 7 * v, b + 7 * u, 0],
        [a - 7 * v, b + 7 * u, 5],
        [x - 7 * v, y + 7 * u, 5],
        0x425936,
      );
    face([x, y, lip], [a, b, lip], [a - 9 * v, b + 9 * u, -0.45], [x - 9 * v, y + 9 * u, -0.45], 0x63733f);
    // Looser second and third rows provide parallax as the river bends.
    for (const [inset, spacing, scale] of [
      [68, 17, 1.4],
      [22, 15, 1],
      [4, 7, 0.42],
    ]) {
      for (let s = rand() * spacing; s < l; s += spacing * (0.6 + rand() * 0.8)) {
        const r = inset + rand() * inset * 0.42;
        const px = x + u * s - v * r,
          py = y + v * s + u * r;
        const h = (rand() * 37 + 28) * scale,
          w = h * (0.4 + rand() * 0.29);
        if (inLanding(px, py, w * 0.9)) continue;
        // Turn the foliage a little away from the local tangent to avoid
        // obvious rows viewed obliquely. Only visible from across the river.
        const t = Math.atan2(v, u) + (rand() - 0.5) * 1.9,
          dx = w * Math.cos(t),
          dy = w * Math.sin(t);
        const tex = Math.floor(rand() * 8),
          j = points.length / 3,
          dim = 0.58 + rand() * 0.45;
        for (const [east, north, up] of [
          [px - dx, py - dy, -1],
          [px + dx, py + dy, -1],
          [px + dx, py + dy, h],
          [px - dx, py - dy, h],
        ]) {
          points.push(east, up, -north);
          const tone = dim * (up < 0 ? 0.42 : 1);
          colors.push(tone, tone, tone);
        }
        uv.push(tex / 8, 0, (tex + 1) / 8, 0, (tex + 1) / 8, 1, tex / 8, 1);
        ix.push(j, j + 1, j + 2, j, j + 2, j + 3);
      }
    }
  }
  finish();
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  const trees = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.31 }),
  );
  // At MIT the river is over 2,000 ft wide. Let the far tree line
  // fade to the active sky tint at the far plane of the river view.
  trees.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <fog_vertex>",
      "#ifdef USE_FOG\n vFogDepth=length(mvPosition.xyz);\n#endif",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <fog_fragment>",
      "#ifdef USE_FOG\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(225.,2820.,vFogDepth));\n#endif",
    );
  };
  trees.name = "Riverbend canopy";
  trees.matrixAutoUpdate = false;
  scene.add(trees);
}

export function addWaterfront(scene, route, { flat = false } = {}) {
  if (!flat) eliotClock(scene);
  if (!flat) for (const crossing of crossings) bridge(scene, crossing);
  distantShore(scene);
  nearShore(scene);
  launches(scene, true);
  launches(scene, false);
}

// Low, patchy growth along the Cambridge edge. Keep a clear apron at
// each abutment and boat launch. Bank runs with land to the left.
function nearShore(scene) {
  const rand = rng(28451);
  const line = shores.near;
  let group, sector;
  const sphere = new T.IcosahedronGeometry(1, 0).attributes.position;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      [a, b] = line[i],
      l = Math.hypot(a - x, b - y),
      u = (a - x) / l,
      v = (b - y) / l;
    const key = Math.floor(i / 40);
    if (key !== sector) {
      group?.finish();
      sector = key;
      group = builder(scene, "Cambridge riparian edge");
    }
    const { face } = group;
    const q = (s, r, h) => [x + s * u - v * r, y + s * v + u * r, h];
    function stone(s, r, h, w, t, c) {
      const pt = (j) => q(s + sphere.getX(j) * w, r + sphere.getY(j) * w * 0.79, h + sphere.getZ(j) * t);
      for (let j = 0; j < sphere.count; j += 3) face(pt(j), pt(j + 1), pt(j + 2), null, c);
    }
    if (inLanding((x + a) / 2, (y + b) / 2, l / 2 + 4)) continue;
    if ((x < -5750 && y < -1990) || (x > -2830 && x < -2600) || y < -3780) continue;
    // An irregular earthen slope over the vertical retaining edge.
    face(q(0, 1.6, 0.31), q(l, 1.6, 0.31), q(l, -0.73, 0.22), q(0, -0.73, 0.22), 0x697e3d);
    // Band the topsoil and darken stone at the waterline. The slope
    // projects below the field so that neither surface moves a GIS path.
    const slices = Math.ceil(l / 4);
    function profile(s) {
      const rough = Math.sin((x + u * s) * 0.19) + 0.65 * Math.cos((y + v * s) * 0.36);
      return [
        q(s, -0.73, 0.24),
        q(s, -1.82, -0.87 + 0.21 * rough),
        q(s, -3.28, -2.62 + 0.38 * rough),
        q(s, -4.6, -3.83 + 0.09 * rough),
        q(s, -5.56, -4.85),
      ];
    }
    let prev = profile(0);
    for (let j = 1; j <= slices; j++) {
      const curr = profile((l * j) / slices);
      const tones = [0x728142, 0x575a34, 0x716a54, 0x3f4436];
      for (let k = 0; k < 4; k++) face(prev[k], curr[k], curr[k + 1], prev[k + 1], tones[k]);
      prev = curr;
    }
    for (let s = rand(); s < l; s += 0.7 + rand() * 1.15) {
      const mood = Math.sin((x + u * s) * 0.061) + Math.cos((y + v * s) * 0.084);
      const r = rand() * 1.9 - 0.7;
      if (mood > 1 && rand() < 0.24)
        for (let j = 0; j < 4; j++) {
          const size = 1.2 + rand() * 1.9;
          stone(
            s + rand() * 3,
            r + rand(),
            0.33 + rand() * 0.9,
            size,
            0.64 * size,
            [0x677634, 0x546e2c, 0x668443, 0x415f2a][j],
          );
        }
      if (rand() < 0.16)
        stone(
          s,
          -3.92 - rand() * 1.9,
          -3.62,
          1.6 + rand(),
          1.5,
          [0x8e806d, 0x837f76, 0x9b896f][Math.floor(rand() * 3)],
        );
      const h = 0.32 + (mood + 2.3) * (0.14 + rand() * 0.44);
      for (let j = 0; j < 5; j++) {
        const m = s + rand() * 0.85,
          d = rand() * 0.94 - 0.47,
          k = h * (0.4 + rand() * 0.75);
        face(
          q(m, r, -0.03),
          q(m + 0.23, r, -0.03),
          q(m + d + 0.04, r - 0.45, k),
          q(m + d, r - 0.45, k),
          [0x97a64d, 0x8f9c45, 0x5a7535, 0x6a8536, 0x929442][j],
        );
        if (j === 0 && k > 1.36)
          face(
            q(m + d, r - 0.45, k),
            q(m + d + 0.08, r - 0.45, k),
            q(m + d + 0.13, r - 0.49, k + 0.37),
            q(m + d + 0.07, r - 0.49, k + 0.37),
            0xd3ba7d,
          );
      }
    }
  }
  group?.finish();
}

// Both boathouse envelopes remain the city meshes. These faces and the
// two launches use the direction of their corresponding waterside walls.
function launches(scene, weld) {
  const { box, face, finish } = weld
    ? builder(scene, "Weld boat bays and slips", [-2711.3, -3171.5], [0.9877, 0.1564])
    : builder(scene, "Cambridge Boat Club launch", [-5887.6, -2114.5], [0.12, 0.99277]);
  const chalk = 0xf3efe2,
    shadow = 0x302d30,
    timber = 0xb8a995;
  const ramp = (x, w, z, h, b, k) => {
    const pt = (f, d) => [x + (f * w) / 2, z + (b - z) * d, h + (k - h) * d];
    const n = Math.ceil(Math.abs(z - b) / 1.03);
    for (let j = 0; j < n; j++) {
      const a = j / n,
        b = (j + 1) / n;
      face(pt(-1, a), pt(1, a), pt(1, b), pt(-1, b), j % 4 === 0 ? 0xa29480 : timber);
    }
    for (const f of [-1, 1]) {
      const [i, u, v] = pt(f, 0),
        [, s, t] = pt(f, 1);
      face([i, u, v], [i, u, v - 0.83], [i, s, t - 0.83], [i, s, t], darkStone);
      for (let j = 0; j < 5; j++)
        box(i, u + ((s - u) * j) / 5, -5, 1.1, 1.1, 4.88 + v + ((t - v) * j) / 5, 0x695742);
    }
  };
  if (weld) {
    for (const sign of [-1, 1]) {
      ramp(sign * 48, 60, -1, 1.1, -53, -3.28);
      box(sign * 48, 0, -4.7, 62, 5, 18.4, 0xcfb488);
      for (const x of [18, 35, 78])
        for (let j = 0; j < 8; j++) box(x * sign, -2.58, j * 1.7, 2 + (j % 2) * 1.4, 0.6, 1.59, 0x985939);
    }
    box(0, 3, -4.7, 36, 11, 19.5, 0xcda980);
    for (let j = -4; j <= 4; j++) {
      const x = j * 16.9,
        mid = Math.abs(j) <= 1,
        z = mid ? -2.83 : -2.84;
      box(x, z, 0.47, 10.7, 0.37, 6.5, 0x6c302a);
      box(x, z - 0.24, 0.56, 9.36, 0.35, 6.22, shadow);
      box(x, z - 0.48, 6.38, 10.3, 0.3, 0.58, 0x8a4132);
      for (let i = 0; i < 12; i++) {
        const pt = (q, r, d) => [
          x + r * Math.cos((q * Math.PI) / 12),
          z - 0.3 - d,
          6.9 + r * Math.sin((q * Math.PI) / 12),
        ];
        face(pt(i, 0, 0), pt(i, 5.32, 0), pt(i + 1, 5.32, 0), pt(i + 1, 0, 0), 0x431f1e);
        face(pt(i, 4.7, 0.11), pt(i, 5.38, 0.11), pt(i + 1, 5.38, 0.11), pt(i + 1, 4.7, 0.11), 0x8b4a35);
      }
      box(x, z - 0.31, 12.03, 1, 0.64, 1.62, chalk);
    }
    box(0, -0.6, -3.84, 36, 5, 6.45, 0xb8976e);
    box(0, -0.6, 2.59, 37, 5.2, 0.37, limestone);
    box(0, -3.54, 13.22, 46, 5, 0.64, shadow);
    box(0, -5.8, 16.87, 46, 0.41, 0.36, shadow);
    for (let j = -22; j <= 22; j++) box(j, -5.8, 13.82, 0.17, 0.27, 3.12, shadow);
  } else {
    box(0, -7, -1, 104, 6, 13, 0xd4d1c8);
    for (let j = -3; j <= 3; j++) {
      box(j * 14, -10.34, 0.28, 11, 0.86, 10.54, 0xe9dfcd);
      box(j * 14, -10.99, 0.33, 10.12, 0.61, 9.85, j % 2 ? 0x234469 : 0x27353d);
    }
    for (const h of [11.5, 21.42]) {
      box(0, -13.7, h, 106, 10.4, 0.81, chalk);
      box(0, -18.6, h + 3.09, 106, 0.37, 0.23, chalk);
      for (let j = -6; j <= 6; j++) {
        const x = j * 8.72;
        box(x, -18.65, h + 0.8, 0.55, 0.6, h < 21 ? 9.23 : 2.68, chalk);
        if (j !== 6)
          for (const sign of [-1, 1]) {
            const pt = (m, t) => [x + 4.35 + m * 4.35, -18.7, h + 1.95 + m * sign * 1.05 + t];
            face(pt(-1, 0), pt(1, 0), pt(1, 0.24), pt(-1, 0.24), chalk);
          }
      }
    }
    for (let x = -52; x <= 52; x += 13) box(x, -18.6, 0.25, 0.76, 0.76, 11.26, chalk);
    box(7, -10, 23, 0.27, 0.27, 23, chalk);
    for (let j = 0; j < 13; j++) box(3, -9.98, 40 + j * 0.34, 8, 0.17, 0.34, j % 2 ? chalk : 0xa13939);
    box(5.3, -10.1, 42.17, 3.42, 0.21, 2.24, 0x193662);
    ramp(0, 106, -11, 0.68, -26, 0.49);
    ramp(0, 106, -26, 0.49, -33, -3.12);
  }
  const front = weld ? -58 : -38;
  box(0, front, -4.65, weld ? 161 : 132, 11, 1.39, timber);
  box(0, front - 5.56, -4.56, weld ? 161 : 132, 0.56, 0.63, darkStone);
  for (const sign of [-1, 1]) {
    // Narrow racing shells alongside the float.
    for (let j = -12; j < 12; j++) {
      const pt = (i, r, t) => [sign * 31 + i * 1.32, front - 8.2 + r * (1 - Math.pow(i / 12, 2)), -4.1 + t];
      const color = sign > 0 ? 0xe6af36 : chalk;
      face(
        pt(j, -0.75, 0),
        pt(j, 0.75, 0),
        pt(j + 1, 0.75, 0),
        pt(j + 1, -0.75, 0),
        Math.abs(j) < 3 ? shadow : color,
      );
      for (const r of [-1, 1])
        face(
          pt(j, r * 0.75, 0),
          pt(j, r * 0.25, -0.53),
          pt(j + 1, r * 0.25, -0.53),
          pt(j + 1, r * 0.75, 0),
          color,
        );
    }
  }
  finish();
}

// Decorative upper stage missed by E-3's level top at 85.86 feet.
function eliotClock(scene) {
  const { face, box, finish } = builder(scene, "Eliot House belfry", [-2425.41, -2785.52], [0.8463, 0.5327]);
  const white = 0xf5f1e4,
    gold = 0xdcb050;
  for (const [y, w, h] of [
    [84.35, 32.4, 1.2],
    [85.55, 34.5, 1.5],
    [87.05, 31.6, 2.1],
    [89.15, 33.4, 1.0],
    [90.15, 19.8, 7],
    [97.15, 21.1, 1.47],
    [118, 21.1, 2.15],
    [120.15, 22.65, 1.6],
    [121.75, 20.2, 4.6],
  ])
    box(0, 0, y, w, w, h, white);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      box(14 * a, 14 * b, 64, 3.51, 3.51, 21.1, white);
      box(9 * a, 9 * b, 98, 2.6, 2.6, 20.3, white);
      box(9 * a, 9 * b, 116.8, 3.9, 3.9, 1.65, white);
      box(14.4 * a, 14.4 * b, 90, 1.2, 1.2, 3.59, white);
    }
  for (let f = 0; f < 4; f++) {
    const q = (x, z, y) =>
      [
        [x, z, y],
        [-z, x, y],
        [-x, -z, y],
        [z, -x, y],
      ][f];
    const disk = (t, r, d) => q(r * Math.cos(t), 15.95 + d, 73.9 + r * Math.sin(t));
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18,
        b = ((i + 1) * Math.PI) / 18;
      face(disk(a, 0.01, 0), disk(b, 0.01, 0), disk(b, 5.26, 0), disk(a, 5.26, 0), white);
      face(disk(a, 5, 0.05), disk(b, 5, 0.05), disk(b, 5.73, 0.05), disk(a, 5.73, 0.05), gold);
      if (i % 3 === 0)
        face(
          disk(a, 3.89, 0.12),
          disk(a + 0.07, 3.89, 0.12),
          disk(a + 0.07, 4.87, 0.12),
          disk(a, 4.87, 0.12),
          bronze,
        );
    }
    for (const a of [0.57, 2.71])
      face(
        disk(a - 1.57, 0.21, 0.16),
        disk(a + 1.57, 0.21, 0.16),
        disk(a + 0.04, 3.95, 0.16),
        disk(a - 0.04, 3.95, 0.16),
        bronze,
      );
    for (const sign of [-1, 1]) {
      face(
        q(7.98 * sign, 9.72, 98),
        q(4.44 * sign, 9.72, 98),
        q(4.44 * sign, 9.72, 118.25),
        q(7.98 * sign, 9.72, 118.25),
        white,
      );
      for (let i = 0; i < 10; i++) {
        const pt = (t, r) => q(r * sign * Math.cos(t * 0.15708), 9.8, 109.71 + r * Math.sin(t * 0.15708));
        face(
          pt(i, 4.5),
          pt(i + 1, 4.5),
          q(4.5 * sign * Math.cos((i + 1) * 0.15708), 9.8, 118.1),
          q(4.5 * sign * Math.cos(i * 0.15708), 9.8, 118.1),
          white,
        );
      }
    }
    face(q(-8, 7, 98), q(8, 7, 98), q(8, 7, 118.08), q(-8, 7, 118.08), 0x28282a);
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 9; j++) {
      const p = (k, l) => {
        const a = (k * Math.PI) / 12,
          b = (l * Math.PI) / 18,
          r = 10.05 * Math.cos(b);
        return [r * Math.cos(a), r * Math.sin(a), 126.32 + 8.2 * Math.sin(b)];
      };
      face(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), 0x5b8e7b);
    }
  box(0, 0, 134.44, 0.61, 0.61, 8.7, gold);
  box(0, 0, 141.8, 6.78, 0.71, 0.84, gold);
  finish();
}
