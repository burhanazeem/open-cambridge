// Central Square's own paint, covers, cracks and stains, drawn as shapes measured from
// Cyvl's October 2026 street photos. No photo is used here. See walk/cyvl-build/README.md.
import * as T from "three";
import earcut from "earcut";
import street from "../walk/central-street.json" with { type: "json" };
import { pavingGrain } from "./paving-grain.mjs";

const [ox, oy] = street.origin;
// Shapes are stored as steps from point to point, which download smaller. This adds them back up.
function trail(r) {
  const p = r.slice();
  for (let i = 2; i < p.length; i++) p[i] += p[i - 2];
  return p;
}
const rings = street.cover.map(trail);
const box = [Infinity, Infinity, -Infinity, -Infinity];
for (const ring of rings)
  for (let i = 0; i < ring.length; i += 2) {
    box[0] = Math.min(box[0], ring[i]); box[1] = Math.min(box[1], ring[i + 1]);
    box[2] = Math.max(box[2], ring[i]); box[3] = Math.max(box[3], ring[i + 1]);
  }

// Whether the photos show the pavement at this point, in Walk's feet.
export function measuredStreet(x, y) {
  const a = (x - ox) * 100, b = (y - oy) * 100;
  if (a < box[0] || a > box[2] || b < box[1] || b > box[3]) return false;
  for (const p of rings) {
    let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      if ((p[i + 1] > b) !== (p[j + 1] > b) && a < ((p[j] - p[i]) * (b - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
    if (inside) return true;
  }
  return false;
}

// The double yellow line on City Hall's block starts outside the photos, so it stays the City's.
export const measuredLine = (x, y) => measuredStreet(x, y) && (x - ox) * street.along[0] + (y - oy) * street.along[1] > -1056;

// The City's marking shapes this file already holds, or that the photos show are gone.
const known = new Map();
export function measuredMarking(poly) {
  let hit = known.get(poly);
  if (hit === undefined) {
    const p = poly[0];
    let x = 0, y = 0;
    for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; }
    const n = p.length * 5;
    known.set(poly, (hit = measuredStreet(x / n, y / n)));
  }
  return hit;
}

const colors = { white: "#e9e7de", yellow: "#eab02f", green: "#3f9a5b", red: "#a63f43", blue: "#4a7fae" };

function paintColor(name) {
  const c = new T.Color(colors[name] ?? name);
  return c;
}

export function streetShapes() {
  const pos = [], rgb = [], index = [];
  function shape(list, h, c, alpha) {
    const flat = [], holes = [];
    for (const r of list) {
      if (flat.length) holes.push(flat.length / 2);
      for (let i = 0; i < r.length; i += 2) flat.push(ox + r[i] / 100, oy + r[i + 1] / 100);
    }
    const base = pos.length / 3;
    for (const i of earcut(flat, holes)) index.push(base + i);
    for (let i = 0; i < flat.length; i += 2) {
      pos.push(flat[i], h, -flat[i + 1]);
      rgb.push(c.r, c.g, c.b, alpha);
    }
  }
  const tar = new T.Color("#0d0d0e"), dust = new T.Color("#b9b2a4");
  // An alpha over 1 marks paint: the part over 1 is how much of it is left.
  for (const [level, ring] of street.tone) shape([trail(ring)], 0.011, level < 0 ? tar : dust, Math.min(0.42, Math.abs(level) * (level < 0 ? 2.2 : 1.1)));
  let step = 0;
  for (const [name, list] of Object.entries(street.paint)) {
    const c = paintColor(name), h = name === "green" ? 0.017 : 0.0215 + (step++ % 4) * 0.0008;
    for (const [left, ...r] of list) shape(r.map(trail), h, c, 1 + left);
  }
  for (const [width, steps] of street.cracks) {
    const p = trail(steps);
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], l = Math.hypot(dx, dy) || 1;
      const u = (-dy / l) * width * 50, v = (dx / l) * width * 50, e = (dx / l) * 2, f = (dy / l) * 2;
      shape([[p[i-2]+u-e, p[i-1]+v-f, p[i]+u+e, p[i+1]+v+f, p[i]-u+e, p[i+1]-v+f, p[i-2]-u-e, p[i-1]-v-f]], 0.013, tar, 0.6);
    }
  }
  return { pos, rgb, index };
}

// Cast-iron covers and drains, with their rims, handles and treads, and the
// "no bikes" stencils on the sidewalk.
export function streetCovers() {
  const pos = [], rgb = [], index = [];
  const [ux, uy] = street.along;
  function put(x, y, h, c, points, faces) {
    const base = pos.length / 3;
    for (const [a, b, up = 0] of points) { pos.push(x + a * ux - b * uy, h + up, -(y + a * uy + b * ux)); rgb.push(c.r, c.g, c.b, 1); }
    for (const i of faces) index.push(base + i);
  }
  function ring(x, y, h, c, inner, outer, drop = 0, n = 28) {
    const p = [], f = [];
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2, a = Math.cos(t), b = Math.sin(t);
      p.push([a * inner, b * inner], [a * outer, b * outer, -drop]);
      if (i < n) f.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    }
    put(x, y, h, c, p, f);
  }
  const bar = (x, y, h, c, a, b, d, e) => put(x, y, h, c, [[a, b], [d, b], [d, e], [a, e]], [0, 1, 2, 0, 2, 3]);
  function line(x, y, h, c, a, b, d, e, w) {
    const l = Math.hypot(d - a, e - b), u = (-(e - b) / l) * w / 2, v = ((d - a) / l) * w / 2;
    put(x, y, h, c, [[a - u, b - v], [d - u, e - v], [d + u, e + v], [a + u, b + v]], [0, 1, 2, 0, 2, 3]);
  }
  const gap = new T.Color("#121213"), white = new T.Color("#dad8d0");
  for (const [kind, x, y, r, tone, road] of street.covers) {
    const h = road ? 0.026 : 0.408, iron = new T.Color(tone).multiplyScalar(0.62), rim = iron.clone().multiplyScalar(1.45);
    if (kind === "bikes") {
      const w = r * 0.09, k = r * 0.27;
      ring(x, y, h, white, r - w * 1.6, r);
      for (const s of [-1, 1]) ring(x + s * r * 0.42 * ux, y + s * r * 0.42 * uy, h, white, k - w, k, 0, 16);
      const q = r * 0.42;
      for (const [a, b, d, e] of [[-q, 0, -q * .35, q * .8], [-q * .35, q * .8, q * .6, q * .8], [q * .6, q * .8, 0, 0], [0, 0, -q, 0], [0, 0, -q * .35, q * .8], [q, 0, q * .6, q * 1.05]])
        line(x, y, h, white, a, b, d, e, w);
      line(x, y, h + 0.001, white, -r * .67, r * .67, r * .67, -r * .67, w * 1.5);
    } else if (kind === "grate") {
      const s = r * 0.95;
      bar(x, y, h, rim, -s, -s, s, s);
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
        const a = -s * .88 + i * s * .26, b = -s * .88 + j * s * .26;
        bar(x, y, h + 0.003, gap, a, b, a + s * .17, b + s * .17);
      }
    } else {
      ring(x, y, h - 0.004, gap, 0, r * 1.09);
      ring(x, y, h, rim, r * .9, r * 1.02, 0.004);
      ring(x, y, h - 0.001, iron, 0, r * .87);
      if (kind === "slot") bar(x, y, h + 0.002, gap, -r * .07, -r * .62, r * .07, r * .62);
      else {
        ring(x, y, h + 0.001, rim, r * .58, r * .62);
        for (const s of [-1, 1]) bar(x, y, h + 0.002, gap, s * r * .74 - r * .05, -r * .05, s * r * .74 + r * .05, r * .05);
      }
      if (kind === "tread") for (let q = 1; q < 6; q++) for (let i = 0; i < q * 7; i++) {
        const t = (i / (q * 7)) * Math.PI * 2, a = Math.cos(t) * r * .145 * q, b = Math.sin(t) * r * .145 * q, s = r * .036;
        bar(x, y, h + 0.003, rim, a - s, b - s, a + s, b + s);
      }
    }
  }
  return { pos, rgb, index };
}

const wear = `
  vec3 csPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec4 csFine = texture2D(csBed, csPoint.xz*.31), csWide = texture2D(csBed, csPoint.xz*.047);
  if (vColor.a > 1.001) {
    // Paint goes from the high stones first, then in larger worn patches.
    float left = vColor.a - 1.;
    float hold = .5 + .9*(csFine.r-.47) + .55*(csFine.b-.5) + .8*(csWide.b-.5);
    float px = clamp(length(fwidth(csPoint.xz))*.8, .05, .6);
    diffuseColor.a = mix(smoothstep(hold-px, hold+px, left*1.12), left, smoothstep(.12,.5,px)*.8);
    diffuseColor.rgb *= .93 + .3*(csFine.r-.47) + .2*(csWide.b-.5);
  } else if (vColor.a < .99) {
    diffuseColor.a = vColor.a * clamp(.8 + 1.2*(csFine.b-.5) + .9*(csWide.b-.5), 0., 1.);
  }`;

// One mesh for the whole street, to keep Walk's draw calls down. Triangles draw in order,
// so the covers go last, over the paint.
function streetMesh() {
  const { pos, rgb, index } = streetShapes(), covers = streetCovers(), base = pos.length / 3;
  for (const v of covers.pos) pos.push(v);
  for (const v of covers.rgb) rgb.push(v);
  for (const i of covers.index) index.push(base + i);
  const uv = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 2]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 4));
  g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.csBed = { value: pavingGrain() };
    shader.fragmentShader = "uniform sampler2D csBed;\n" + shader.fragmentShader.replace("#include <color_fragment>",
      "diffuseColor.rgb *= vColor.rgb;\n" + wear);
  };
  const out = new T.Mesh(g, m);
  out.name = "Central Square · measured paint, cracks, stains and covers";
  out.receiveShadow = true;
  return out;
}

export function centralStreet(group, x, y, reach) {
  const a = ox + box[0] / 100, b = oy + box[1] / 100, c = ox + box[2] / 100, d = oy + box[3] / 100;
  if (Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) > reach) return;
  group.add(streetMesh());
}
