// Massachusetts Avenue over the Charles. Positive t points to Boston, d to
// the eastern railing. Signed offsets, in feet, use the final two City nodes.
// This is an illustration, never a replacement network or a height survey.
// See walk/AVENUE-BRIDGE.md for the sections, dates and image comparisons.
import * as T from "three";
import { bridgeMaterial } from "./street-pbr.mjs";
import { greenery } from "./green.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";
import { smootSteps, smootStation } from "./smoots.mjs";
import { finishNow } from "./slices.mjs";
import { underside } from "./harvard-deck.mjs";

const start = -39,
  end = 1994;
const clamp = (x) => Math.max(0, Math.min(x, 1));
const shift = (t) => clamp((t - 640) / 135);
const mid = (t) => 0.62 + 0.00167 * t + 2.91 * clamp((t - 1320) / 540);
const divide = (t) => -5.04 + 0.00202 * t + 5.54 * shift(t);
const grade = (t) => 0.089 + 0.34 * clamp((t - 1600) / 216);
const white = 0xedeadc,
  ochre = 0xffc438,
  steel = 0x475865,
  iron = 0x35434c;
const up = new T.Vector3(0, 1, 0);

function frame(streets) {
  const a = streets.paths.find(([name]) => name === "Harvard Bridge")?.[1];
  if (!a || a.length !== 8) return;
  const x = a[4] / 10,
    y = a[5] / 10;
  const u = a[0] / 10 - x,
    v = a[1] / 10 - y,
    length = Math.hypot(u, v);
  if (length < 1950 || length > 2020) return;
  return { x, y, u: u / length, v: v / length };
}

// Compress depth only for the skyline across the river. Leave x/y in screen
// space unchanged, so buildings beyond Walk's 2,200 ft far plane keep their
// bearings as the viewer walks across the span.
function distant(material, facades) {
  material.customProgramCacheKey = () => "bridge-horizon-" + +facades;
  material.onBeforeCompile = (shader) => {
    if (facades) {
      shader.vertexShader =
        "varying vec3 brFacade;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        vec3 shape = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        float across = abs(normal.z)>.5 ? shape.x*(position.x+.5) : shape.z*(position.z+.5);
        brFacade = vec3(across*max(1.,floor(shape.z/11.5))/max(1.,shape.z),shape.y*(position.y+.5)/12.,
          shape.y>30. && abs(normal.y)<.1 && min(shape.x,shape.z)>18. ? 1. : 0.);
      `,
        );
      shader.fragmentShader =
        "varying vec3 brFacade;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        vec2 aa = min(fwidth(brFacade.xy),vec2(.38));
        vec2 f = abs(fract(brFacade.xy)-.5);
        float fine = 1.-smoothstep(.15,.58,length(aa));
        vec2 frame = 1.-smoothstep(vec2(.21,.308)-aa*.5,vec2(.25,.36)+aa*.5,f);
        float glint = fract(sin(dot(floor(brFacade.xy),vec2(11.193,72.133)))*1430.67);
        vec3 glass = mix(vec3(.018,.032,.051),vec3(.178,.230,.249),glint);
        float bay = frame.x*frame.y;
        diffuseColor.rgb = mix(diffuseColor.rgb,glass,brFacade.z*mix(.19,bay,fine));
        diffuseColor.rgb += brFacade.z*vec3(.094,.074,.056)*frame.x*smoothstep(.322,.38,f.y)*(1.-smoothstep(.38,.41,f.y))*fine;
      `,
        );
    }
    // The far bank is visible along Memorial Drive after the bridge
    // furniture has unloaded. Dissolve its outer edges using the actual
    // eye in bridge coordinates, never the current block's center.
    shader.fragmentShader = "varying float brReveal;\n" + shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>", `
        #include <clipping_planes_fragment>
        if (brReveal < 1. && brReveal <= fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard;
      `,
    );
    shader.vertexShader = "varying float brReveal;\n" + shader.vertexShader.replace(
      "#include <project_vertex>",
      `
      #include <project_vertex>
      vec3 eye = cameraPosition - modelMatrix[3].xyz;
      float station = dot(eye, modelMatrix[0].xyz);
      float acrossBank = abs(dot(eye, modelMatrix[2].xyz));
      brReveal = (1. - smoothstep(1200., 1900., acrossBank)) * smoothstep(-1100., -600., station);
      float range = max(1., length(mvPosition.xyz));
      float adjusted = min(range, 1150.+700.*(1.-exp(-max(0.,range-1150.)*.001)));
      mvPosition.xyz *= adjusted/range;
      gl_Position = projectionMatrix*mvPosition;
      mvPosition.z *= .73;
    `,
    );
  };
}

// The last trees facing the bridge have both skyline silhouettes and
// detailed leaves (1). Trees behind MIT (2) fill the far shore only
// from out on the span. Exchange coverage over the same pixels. Measure
// from the moving camera in bridge coordinates, independent of the block.
function landingTrees(material, silhouettes) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "-landing-" + +silhouettes;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader = (silhouettes ? "attribute float landing;\n" : "") +
      "varying float brLeaves;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vec3 treeEye = cameraPosition - modelMatrix[3].xyz;
        float along = dot(treeEye, modelMatrix[0].xyz);
        float side = abs(dot(treeEye, modelMatrix[2].xyz));
        float approach = (1. - smoothstep(170., 305., side));
        brLeaves = smoothstep(940., 1180., along) * approach;
        ${silhouettes ? `if (landing < .5) brLeaves = 0.;
          if (landing > 1.5) brLeaves = 1. - smoothstep(550., 765., along) * approach;` : ""}
      `);
    shader.fragmentShader = "varying float brLeaves;\n" +
      shader.fragmentShader.replace("#include <clipping_planes_fragment>", `
        #include <clipping_planes_fragment>
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
        if (brLeaves ${silhouettes ? ">" : "<="} grain) discard;
      `);
  };
}

function parts(parent, name, geometry, far = false) {
  const items = [],
    m = new T.Matrix4(),
    q = new T.Quaternion();
  const p = new T.Vector3(),
    s = new T.Vector3();
  function add(t, d, y, length, width, height, color, angle = 0, landing = 0) {
    p.set(t, y, -d);
    if (typeof angle === "number") q.setFromAxisAngle(up, angle);
    else q.setFromUnitVectors(up, angle);
    items.push([m.compose(p, q, s.set(length, height, width)).clone(), color, landing]);
  }
  function rod(t, d, h, b, e, z, width, color) {
    const w = new T.Vector3(b - t, z - h, d - e);
    const len = w.length();
    if (len > 0) add((t + b) * 0.5, (d + e) * 0.5, (h + z) * 0.5, width, width, len, color, w.normalize());
  }
  function finish(surface) {
    if (!items.length) {
      geometry.dispose();
      return;
    }
    const mat = bridgeMaterial(geometry, items, geometry.type === "CylinderGeometry" ? "post" : "box", surface);
    if (far) distant(mat, name === "Back Bay backdrop");
    if (items.some(item => item[2])) {
      const flags = Uint8Array.from(items, item => item[2]);
      geometry.setAttribute("landing", new T.InstancedBufferAttribute(flags, 1));
      landingTrees(mat, true);
    }
    const mesh = new T.InstancedMesh(geometry, mat, items.length);
    const c = new T.Color();
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, c.setHex(color));
    });
    mesh.name = name;
    mesh.frustumCulled = !far;
    mesh.receiveShadow = mesh.castShadow = !far;
    parent.add(mesh);
  }
  return { add, rod, finish };
}

// Sloped strips share vertices along station lines. The original street map
// supplies the aggregate. Surface color, seam width and wear are approximate.
function ribbons(parent, name, map) {
  const positions = [],
    colors = [],
    uvs = [],
    index = [];
  function run(a, b, left, right, y, color) {
    const val = (f, t) => (typeof f === "function" ? f(t) : f);
    const steps = Math.max(1, Math.ceil((b - a) / 12));
    const c = new T.Color(color);
    for (let i = 0; i <= steps; i++) {
      const t = a + ((b - a) * i) / steps;
      for (const side of [left, right]) {
        const d = val(side, t);
        positions.push(t, grade(t) + y, -d);
        uvs.push(t / 18, d / 18);
        colors.push(c.r, c.g, c.b);
      }
      if (i) {
        const n = positions.length / 3 - 4;
        index.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
      }
    }
  }
  function finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map: map || null });
    if (map) mat.userData.sharedMap = true;
    const mesh = new T.Mesh(geometry, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  return { run, finish };
}

function lamps(t, d, side, h, rod, box) {
  const pole = 0x3c464d;
  rod(t, d, h, t, d, h + 25, 0.34, pole);
  for (const [y, w] of [
    [23.75, 0.43],
    [24.78, 0.41],
  ])
    rod(t, d, h + y - 0.23, t, d, h + y + 0.15, w, pole);
  // The old cast bases have rusted through their paint.
  for (const [y, w] of [
    [0.25, 1.5],
    [0.62, 1.22],
    [1.5, 0.92],
    [2.5, 0.74],
    [3.05, 0.95],
    [3.5, 0.55],
  ])
    rod(t, d, h + y - 0.45, t, d, h + y, w, y > 3 ? 0x54382c : 0x6d4430);
  const b = d - side * 9;
  rod(t, d, h + 23.4, t, b, h + 23.4, 0.18, pole);
  let a = d,
    z = h + 20.2;
  for (let i = 1; i <= 5; i++) {
    const phi = (Math.PI * i) / 10;
    const e = d - 3.4 * (1 - Math.cos(phi)) * side,
      y = h + 20.2 + 3.2 * Math.sin(phi);
    rod(t, a, z, t, e, y, 0.112, pole);
    a = e;
    z = y;
  }
  rod(t, d, h + 22, t, d - side * 1.4, h + 23.4, 0.09, pole);
  box(t, b, h + 23.41, 1.06, 2.72, 0.32, steel);
  box(t, b, h + 23.21, 0.9, 2.42, 0.106, 0xfff4cc);
}

// December 2026 photographs of the upstream sidewalk: a post about every three
// Smoots with a pale strap over its top, joints about every third of a panel,
// some with white sealant, two steel plates and a few tread-plate hatches.
const PANEL = 16.75;
const sealant = [350, 337.5, 331.7, 319.3, 306, 301.7, 288, 279, 249.9, 231.5, 219.3, 213.7, 198, 180.1, 106.1, 89.8, 85];
const plates = [196, 138.5];
const hatches = [351.2, 288.6, 171, 121.3, 88];

function rails(box, rod, eye, mobile) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < Math.ceil((end - start) / PANEL); i++) {
      const a = start + i * PANEL,
        b = Math.min(end, a + PANEL),
        t = (a + b) * 0.5,
        w = b - a;
      const dist = Math.abs(t - eye),
        h = grade(t),
        c = mid(t);
      const outside = c + side * 35.65,
        inside = c + side * 26.47;
      // Preserve the picket spacing in front of a walker at the edge of a block.
      const near = dist < (mobile ? 365 : 440);
      const count = near ? 30 : dist < (mobile ? 535 : 740) ? 11 : 3;
      box(t, c + side * 31, h + 0.154, w, 10.25, 0.79, 0xb9b6ad);
      if (dist < 740)
        for (let k = 0; k < 3; k++) box(a + (k * w) / 3, c + side * 31, h + 0.551, 0.07, 9.1, 0.012, 0x6f6a60);
      box(t, inside, h + 0.51, w, 1.05, 1.02, 0xb3a38b);
      // A thick round top rail, a flat bottom rail and square pickets.
      rod(a, outside, h + 4.2, b, outside, h + 4.2, 0.36, steel);
      box(t, outside, h + 3.78, w, 0.13, 0.13, iron);
      box(t, outside, h + 1, w, 0.2, 0.16, iron);
      for (let k = 0; k < count; k++)
        box(a + ((k + 0.5) * w) / count, outside, h + 2.4, count === 30 ? 0.073 : count === 11 ? 0.15 : 0.34, 0.09, 2.7, iron);
      box(a, outside, h + 2.35, 0.42, 0.34, 3.6, iron);
      box(a, outside, h + 0.58, 0.82, 0.86, 0.06, 0x7d5038);
      // The strap runs up the inner face of the post and over the rail.
      if (dist < 740) {
        box(a, outside - side * 0.25, h + 2.45, 0.4, 0.05, 3.7, 0xc9cfd3);
        box(a, outside, h + 4.42, 0.4, 0.55, 0.06, 0xd3d8db);
      }
      // The roadside barrier is a separate round rail over a low plinth.
      rod(a, inside, h + 2.02, b, inside, h + 2.02, 0.33, 0xa4a6a3);
      for (const n of [a, a + w * 0.5]) {
        box(n, inside, h + 1.44, 0.24, 0.34, 0.99, 0x5d6464);
        if (near) box(n, inside + side * 0.2, h + 1.2, 0.24, 0.4, 0.42, 0x5d6464);
      }
    }
    for (let i = 0, a = start + (side > 0 ? 130 : 0); a < end; i++, a += 180)
      lamps(a, mid(a) + side * 27.7, side, grade(a) + 0.55, rod, box);
  }
  const walk = (n) => {
    const t = smootStation(n);
    return [t, mid(t) - 31, grade(t) + 0.553];
  };
  for (const n of sealant) {
    const [near, d, h] = walk(n),
      t = start + Math.round((near - start) / (PANEL / 3)) * (PANEL / 3);
    box(t, d, h, 0.16, 9.1, 0.02, 0xe6e6e0);
  }
  for (const n of plates) {
    const [t, d, h] = walk(n);
    box(t, d, h + 0.02, 1.5, 9.1, 0.07, 0xa7acae);
    for (const s of [-1, 1]) box(t + s * 0.7, d, h + 0.03, 0.09, 9.1, 0.08, 0x7f8587);
  }
  for (const n of hatches) {
    const [t, d, h] = walk(n);
    box(t, d + 2.9, h, 2.2, 1.6, 0.03, 0x7b7f80);
  }
  // The concrete marker that holds the Smoot plaque.
  const t = -40.2,
    d = mid(t) - 37.6,
    h = grade(t);
  box(t, d, h + 1.7, 1.55, 2.6, 3.4, 0xa9a59b);
  for (const [y, w] of [
    [3.42, 2.42],
    [3.47, 2.1],
    [3.52, 1.65],
    [3.56, 1.05],
  ])
    box(t, d, h + y, 1.55, w, 0.07, 0xa9a59b);
}

function paint(box, run) {
  const band = (a, b, axis, w, color = white) =>
    run(
      a,
      b,
      (t) => axis(t) - w / 2,
      (t) => axis(t) + w / 2,
      0.026,
      color,
    );
  for (const s of [-1, 1]) {
    band(start, 2250, (t) => divide(t) + s * 0.56, 0.38, ochre);
    band(start, end, (t) => mid(t) + s * 19.1, 0.34);
    const lane = (t) => divide(t) + (s < 0 ? -10.6 : 10.9 + 10.35 * (1 - shift(t)));
    band(start, end, lane, 0.34);
    for (let a = -21; a < end; a += 22) {
      const lo = lane(a),
        hi = mid(a) + s * 19.1;
      const d = (lo + hi) / 2,
        w = Math.abs(hi - lo),
        h = grade(a);
      if (w < 1.7) continue;
      if (w > 4)
        for (const j of [-1, 1]) {
          const width = w * 0.49,
            length = width * 0.65;
          box(
            a,
            d + j * width * 0.5,
            h + 0.026,
            Math.hypot(length, width),
            0.43,
            0.015,
            white,
            Math.atan2(width, j * s * length),
          );
        }
      box(a + 6, d, h + 0.07, 0.64, 0.63, 0.13, 0x343638);
      box(a + 6, d, h + 1.49, 0.22, 0.22, 2.9, 0xf0efe6);
      for (const y of [2.19, 2.62]) box(a + 6, d, h + y, 0.23, 0.23, 0.22, 0xadb3b6);
    }
  }
  // The 2026 City aerial and February 2023 ground photo both show white
  // lettering on dark asphalt. The earlier concept drawing used red fill.
  const bus = (t) => divide(t) + 10.9;
  band(start, 17, bus, 0.35);
  for (let t = 20; t < 64; t += 5.5) band(t, t + 2.4, bus, 0.42);
  band(64, 636, bus, 0.35);
  for (let t = 52; t < end; t += 165) box(t, mid(t), grade(t) + 0.017, 0.18, 51.76, 0.017, 0x3d4546);
}

function decals(parent) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "#eee9d5";
  c.lineWidth = 9;
  c.lineCap = "round";
  c.font = "bold 100px sans-serif";
  c.textAlign = "center";
  c.fillText("ONLY", 130, 108, 234);
  c.fillText("BUS", 130, 233, 220);
  c.strokeStyle = c.fillStyle;
  for (const x of [335, 453]) {
    c.beginPath();
    c.arc(x, 172, 44, 0, Math.PI * 2);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(335, 172);
  c.lineTo(364, 104);
  c.lineTo(402, 172);
  c.closePath();
  c.lineTo(426, 103);
  c.moveTo(364, 104);
  c.lineTo(425, 104);
  c.lineTo(453, 172);
  c.stroke();
  c.fill(new Path2D("M380 84 L380 39 L351 39 L389 4 L430 39 L399 39 L399 84Z"));
  c.fill(new Path2D("M571 236 V141 Q571 60 677 60 V20 L750 76 L677 132 V92 Q608 92 608 141 V236 Z"));
  // Only one texture and one transparent batch for all stencils.
  const pos = [],
    uv = [],
    ix = [];
  function quad(t, d, dx, dy, side, kind) {
    const i = pos.length / 3;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const a = t + (v - 0.5) * dx * side;
      const b = d - (u - 0.5) * dy * side;
      pos.push(a, grade(a) + 0.047, -b);
      uv.push((kind + u) * 0.25, v);
    }
    ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const t of [139, 361]) quad(t, divide(t) + 16, 28, 6.5, -1, 0);
  for (const t of [-35, -16, 4, 24, 44, 64]) quad(t, divide(t) + 16, 12, 6, -1, 2);
  for (const t of [32, 410, 870, 1280, 1700])
    for (const side of [-1, 1]) quad(t, mid(t) + 22.38 * side, 10, 4, -side, 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(ix);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide, map, alphaTest: 0.32 }));
  m.name = "Bridge paint";
  parent.add(m);
}

// Trace the river pattern on a plane visually below the deck. Only use
// triangles from the existing water draw, without editing the source buffers.
// Geometry and the rooftop view retain their original, level convention.
function river(group, ground) {
  const source = ground?.children.find((m) => m.name === "Curbs, paint and water")?.geometry;
  // The riverside paths bring their own water surface.
  if (!source?.index || ground.children.some((m) => m.name === "Charles River")) return;
  const a = source.getAttribute("position"),
    indices = source.index.array,
    out = [],
    ids = [],
    seen = new Map();
  for (let j = 0; j < indices.length; j += 3) {
    const h = a.getY(indices[j]);
    if (Math.abs(h + 0.13) > 0.001 && Math.abs(h + 4.5) > 0.001) continue;
    for (let k = 0; k < 3; k++) {
      const n = indices[j + k];
      if (!seen.has(n)) {
        seen.set(n, out.length / 3);
        out.push(a.getX(n), h + 0.078, a.getZ(n));
      }
      ids.push(seen.get(n));
    }
  }
  if (!ids.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(out, 3));
  g.setIndex(ids);
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  mat.customProgramCacheKey = () => "bridge-water-1";
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 brPoint;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nbrPoint = position;");
    shader.fragmentShader =
      "varying vec3 brPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec3 ray = normalize(brPoint-cameraPosition);
      vec2 r = brPoint.xz + ray.xz * 14. / max(.065,-ray.y);
      float gap = length(brPoint.xz-cameraPosition.xz);
      vec2 axis = vec2(.3448,.93868);
      float d = dot(brPoint.xz-vec2(5322.9,7665.),vec2(axis.y,-axis.x));
      float wave = sin(r.x*1.21+r.y*.6+sin(r.y*1.74))*.24
         + sin(r.x*.61-r.y*1.35+2.*sin(r.x*.38))*.38 + .4*sin(r.y*3.26+sin(r.x*2.5));
      float detail = 1.-smoothstep(.4,5.,length(fwidth(r)));
      float skyline = pow(1.-abs(ray.y),4.);
      vec3 base = mix(vec3(.025,.105,.133),vec3(.19,.32,.415),skyline);
      float sun = max(0.,dot(normalize(ray.xz),vec2(-.72,.694)));
      diffuseColor.rgb = base * (1.+wave*.38*detail) +
        vec3(.86,.82,.63)*smoothstep(.64,.97,wave)*sun*detail;
      diffuseColor.rgb *= .68+.32*smoothstep(32.,61.,abs(d));
    `,
      );
  };
  const m = new T.Mesh(g, mat);
  m.name = "Charles River";
  group.add(m);
}

// A distant, simplified Back Bay skyline, not parcel or building data.
// Paired stepped office tower and rounded shaft follow the 2021 river view.
function southBank(parent, mobile, eye) {
  let state = 754;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const buildings = parts(parent, "Back Bay backdrop", new T.BoxGeometry(), true);
  const trees = parts(parent, "Esplanade canopy", new T.IcosahedronGeometry(0.5, 1), true);
  const near =
    eye > 700 && typeof document !== "undefined" ? greenery(T, parent, 0.37, { castShadows: true }) : null;
  const tower = parts(parent, "Back Bay towers", new T.CylinderGeometry(0.5, 0.5, 1, 20), true);
  const box = buildings.add;
  // Made-up blocks and towers. Walk hides them once Boston's own buildings load (boston.mjs).
  const made = parts(parent, "Back Bay stand-in", new T.BoxGeometry(), true), block = made.add;
  const grove = parts(parent, "Back Bay stand-in trees", new T.IcosahedronGeometry(0.5, 1), true);
  const brick = [0x8c675c, 0x8e786d, 0x80635c, 0x774a3f, 0x93624f];
  const foliage = [0x696236, 0x626031, 0x795737, 0x4a582b, 0x394c39];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const d = side * (97 + i * 61),
        x = 2280 + Math.abs(d) * 0.12 + rand() * 65;
      const h = 45 + rand() * 93,
        w = 57 + rand() * 9;
      const body = brick[Math.floor(rand() * brick.length)];
      block(x, d, h * 0.5, 92, w, h, body);
      block(x - 1, d, h, 98, w + 2, 4, 0x5f554f);
      block(x + 4, d, h + 5, 75, w - 3, 9, 0x45484a);
      if (i % 2) block(x + 14, d - 12, h + 13, 17, 10, 13, body);
      if (i % 3 === 0) block(x + 1, d, h * 0.77, 94, w + 1, 1.4, 0xb9957c);
      for (let j = 0; j < 2; j++) {
        const a = x - 253 + rand() * 32,
          b = d + rand() * 54,
          r = 27 + rand() * 25;
        const tone = foliage[Math.floor(rand() * 5)];
        const landing = i < 2 && near ? 1 : 0;
        if (landing) near.tree(a, -b, 32);
        box(a, b, 14, 2.1, 2.1, 28, 0x47362f, 0, landing);
        grove.add(a, b, r * 0.73, r * 1.4, r * 1.4, r, tone, 0, landing);
        if (!mobile || i < 10)
          grove.add(a - 8, b - 12, r * 0.96, r * 0.81, r * 0.95, r * 0.94, foliage[(i + 1) % 5], 0, landing);
      }
    }
    box(1920, side * 1270, 2, 26, 2440, 7, 0x71756a);
    for (let i = 0; i < 4; i++) {
      const e = 1999 + i * 36;
      if (near) near.tree(e, -side * (33 + i * 0.6), 32 - i);
      else trees.add(e, side * 43, 24, 44, 42, 48, foliage[i]);
    }
    for (let e = 2050; e < 2700; e += 138) {
      box(e, side * 27 + 4, 11.6, 0.51, 0.51, 23, iron);
      box(e, side * 24 + 4, 22.6, 0.21, 6, 0.26, iron);
      box(e, side * 20 + 4, 22.6, 1.2, 2.8, 0.43, steel);
    }
    box(2117, side * 33 + 4, 0.416, 244, 14, 1.28, 0xc0b29e);
    box(2430, side * 34 + 4, 0.39, 459, 18, 1.27, 0xbaae9e);
    box(2131, side * 26 + 4, 0.64, 273, 0.51, 1, 0x9e8f7e);
    box(2470, side * 24 + 4, 0.64, 525, 0.51, 1, 0x9e8f7e);
    box(2162, side * 27 + 4, 11, 0.69, 0.69, 22, iron);
    box(2162, side * 19 + 4, 21, 0.33, 17, 0.33, iron);
    box(2162, side * 14 + 4, 18, 1.3, 2, 5.1, iron);
    for (const k of [-1, 0, 1])
      box(2161.26, side * 14 + 4, 18 + 1.45 * k, 0.5, 1, 1, k === 1 ? 0xe83822 : 0x202428);
    box(2160, side * 100, 0.39, 43, 188, 0.04, 0x575457);
    for (let i = 1; i <= 5; i++) box(2150, side * (i * 4) + 4, 0.47, 12, 1.79, 0.035, white);
    box(2138, side * 13 + 4, 0.47, 1.5, 24, 0.035, white);
    box(2095, side * 19 + 4, 0.47, 200, 0.34, 0.035, white);
  }
  // Blocks flank the route extension, leaving the street visibly open.
  for (let j = 0; j < 6; j++)
    for (const s of [-1, 1]) {
      const x = 2230 + j * 84,
        h = 59 + 27 * rand();
      const roof = 0x4c5256,
        body = brick[j % 5];
      block(x, s * 72 + 4, h / 2, 83, 62, h, body);
      block(x, s * 72 + 4, h, 86, 64, 3, 0xbdac96);
      block(x, s * 72 + 4, h + 5, 76, 61, 10, roof);
      block(x, s * 72 + 4, h - 3, 85, 63, 2, roof);
      block(x, s * 72 + 4, 5, 85, 64, 10, 0x947d69);
      for (const k of [-1, 0, 1]) {
        block(x + k * 25, s * 41 + 4, h * 0.5, 14, 7, h - 0.3, body);
        block(x + k * 25, s * 41 + 4, h, 15, 9, 2, roof);
        block(x + k * 25, s * 41 + 4, h + 6, 10, 6, 9, body);
      }
      if (j === 0)
        for (let k = -2; k <= 2; k++) {
          const bay = s * (72 + 11 * k) + 4;
          block(x - 42, bay, h * 0.47, 10, 9, h * 0.88, k % 2 ? 0x6e897c : body);
          for (let l = 1; l <= 5; l++) {
            block(x - 47.4, bay, l * 12, 0.88, 5, 8, 0x496375);
            block(x - 47.6, bay, l * 12 + 4.3, 1, 7, 1, 0xc7baa3);
            block(x - 47.9, bay, l * 12, 0.22, 0.57, 8, 0xc0b4a5);
          }
          block(x - 40, bay, h + 6, 7, 6, 8, 0x564035);
          block(x - 44, bay, h + 6, 1, 3, 5, 0x97a9ac);
        }
    }
  if (near) {
    const offset = parent.children.length;
    near.finish();
    for (const tree of parent.children.slice(offset)) landingTrees(tree.material, false);
  }
  for (let i = 0; i < 65; i++) {
    const d = -3950 + i * 125;

    const h = 78 + rand() ** 2 * 283;
    block(3580 + rand() * 740, d, h * 0.5, 180, 130, h, 0x847d74);
  }
  const x = 4262,
    d = 1317;
  block(x, d, 353, 162, 224, 706, 0x8b8c8d);
  block(x, d, 720, 168, 212, 26, 0xc4b7a5);
  block(x, d, 743, 104, 164, 32, 0x647077);
  block(x, d, 827, 7, 7, 143, steel);
  block(x, d, 908, 2, 2, 37, iron);
  for (let i = 1; i <= 45; i++) block(x - 82, d, i * 15.4, 2, 215, 8, 0x3d5263);
  for (let j = 0; j < 19; j++) block(x - 84, d + 11.3 * (j - 9), 349, 3, 1.7, 700, 0xb4b6b0);
  tower.add(4435, 938, 349, 146, 156, 698, 0x6e8087);
  tower.add(4435, 938, 700, 146, 156, 13, 0x9ea5a1);
  for (let j = 0; j < 25; j++) {
    const a = j * 0.25133;
    block(4435 + 73 * Math.cos(a), 938 + 78 * Math.sin(a), 351, 4, 4, 689, 0x9ea5aa);
  }
  block(4320, 3520, 384, 163, 324, 768, 0x536f86, 0.22);
  // Distant towers and riverfront trees close the two long water views.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      const t = -1200 + 163 * j,
        h = 44 + 254 * rand();
      block(t, s * (5000 + rand() * 440), h / 2, 173, 159, h, j % 2 ? 0x77848d : 0x87796f);
    }
  }
  // Sample both sides of the skyline before optional tree geometry so the
  // sequence of tower heights never depends on the current block.
  if (eye > 330) for (const s of [-1, 1]) {
    for (let j = 0; j < 44; j++) {
      const d = s * (97 + 64 * j);
      trees.add(-106 + 32 * rand() - 0.067 * d, d, 24, 61, 73, 43 + rand() * 29, foliage[j % 5], 0, 2);
    }
  }
  buildings.finish();
  made.finish();
  grove.finish();
  trees.finish();
  tower.finish();
}

// Generic perimeter fences conflict with the measured bridge rails on both
// sides. Keep every other segment including the runs along Memorial Drive.
// Only compact this block's disposable illustration instances, never the GIS.
// The green railing on the upstream river wall, from the Smoot marker west. The
// City's wall line places it. It takes the place of the generic wall and fence.
const wallLine = [
  [-36.8, -39.3],
  [-21.5, -238],
  // Match the end of the basin railing at (5025, -7757.7) ft.
  [-15.7, -311.595],
];
const BENCH = 24;
function onWall(t, d) {
  if (d > -36 || d < wallLine.at(-1)[1]) return false;
  const [a, b] = d > -238 ? wallLine : wallLine.slice(1);
  return Math.abs(t - a[0] - ((d - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) < 4;
}
function riverRailing(parent, box, rod, eye, mobile) {
  const rings = parts(parent, "River railing rings", new T.TorusGeometry(0.5, 0.08, 3, 8));
  const green = 0x2f7f6d,
    h = 0.089;
  for (let i = 1; i < wallLine.length; i++) {
    const [a, b] = wallLine.slice(i - 1),
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = (b[0] - a[0]) / len,
      v = (b[1] - a[1]) / len,
      angle = Math.atan2(v, u);
    box(a[0] + u * len * 0.5, a[1] + v * len * 0.5, h + 0.06, len, 2.3, 0.3, 0x9b968b, angle);
    const count = Math.round(len / 8.2),
      step = len / count;
    for (let k = 0; k <= count; k++) {
      const at = (s) => [a[0] + u * s, a[1] + v * s],
        s = k * step,
        [t, d] = at(s);
      rod(t, d, h, t, d, h + 4.05, 0.42, green);
      rod(t, d, h + 0.1, t, d, h + 0.75, 0.54, green);
      rod(t, d, h + 3.62, t, d, h + 4.1, 0.54, green);
      box(t, d, h + 0.17, 0.85, 0.85, 0.07, green, angle);
      if (k === count) continue;
      const [e, f] = at(s + step),
        near = Math.hypot(t - eye[0], d - eye[1]) < (mobile ? 60 : 130);
      rod(t, d, h + 3.86, e, f, h + 3.86, 0.3, green);
      rod(t, d, h + 0.55, e, f, h + 0.55, 0.22, green);
      box((t + e) / 2, (d + f) / 2, h + 3.3, step, 0.1, 0.08, green, angle);
      // A small foot holds up the middle of each panel.
      const [m, n] = [(t + e) / 2, (d + f) / 2];
      rod(m, n, h + 0.14, m, n, h + 0.5, 0.16, green);
      rod(m, n, h + 0.14, m, n, h + 0.27, 0.34, green);
      // Light granite lengths between the railing and the path.
      box(m - 1.9 * v * Math.sign(-v), n + 1.9 * u * Math.sign(-v), h + 0.22, step - 0.05, 2.5, 0.3, k % 3 ? 0xaeaca4 : 0xa09e97, angle);
      const pickets = near ? 20 : 8;
      for (let j = 1; j < pickets; j++) {
        const [q, r] = at(s + (j * step) / pickets);
        box(q, r, h + 1.9, 0.075, 0.075, 2.75, green, angle);
      }
      if (near)
        for (let j = 0; j < 20; j++) {
          const [q, r] = at(s + ((j + 0.5) * step) / 20);
          rings.add(q, r, h + 3.52, 0.34, 0.34, 0.34, green, angle);
        }
    }
  }
  rings.finish();
  bench(box, rod);
}

// The slatted bench west of the bridge faces the river from a pad with a
// granite border. Its form follows a photograph. Its place along the wall is
// estimated by eye from that same view.
function bench(box, rod) {
  const [a, b] = [wallLine[1], wallLine[2]],
    len = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = (b[0] - a[0]) / len,
    v = (b[1] - a[1]) / len,
    angle = Math.atan2(v, u),
    green = 0x2c5f4c;
  // Along the wall, then inland from it.
  const at = (s, i) => [a[0] + u * (BENCH + s) + v * i, a[1] + v * (BENCH + s) - u * i];
  const put = (s, i, h, l, w, z, color) => box(...at(s, i), h, l, w, z, color, angle);
  const bar = (s, i, h, j, z, w) => rod(...at(s, i), h, ...at(s, j), z, w, green);
  put(0, 17, 0.36, 9, 6, 0.1, 0x9d968a);
  for (const s of [-5.1, 5.1]) put(s, 17, 0.38, 1.3, 8.6, 0.14, 0xb3b3b0);
  put(0, 20.6, 0.38, 9, 1.4, 0.14, 0xb3b3b0);
  put(0, 13.4, 0.38, 9, 1.4, 0.14, 0xb3b3b0);
  for (let k = 0; k < 5; k++) put(0, 16 + k * 0.36, 1.86 - k * 0.03, 6.2, 0.29, 0.13, green);
  for (let k = 0; k < 4; k++) put(0, 17.75 + k * 0.13, 2.18 + k * 0.38, 6.2, 0.12, 0.3, green);
  for (const s of [-2.8, 2.8]) {
    bar(s, 15.9, 1.76, 15.6, 0.44, 0.2);
    bar(s, 15.9, 1.76, 17.6, 1.64, 0.18);
    bar(s, 17.6, 1.64, 18, 0.44, 0.2);
    bar(s, 17.6, 1.64, 18.3, 3.55, 0.18);
    // Scrolled ends at the feet and the top of the back.
    for (const [i, h] of [[15.55, 0.52], [18.05, 0.52], [18.4, 3.6]])
      rod(...at(s - 0.11, i), h, ...at(s + 0.11, i), h, 0.36, green);
  }
}

function replaceFences(ground, axis) {
  for (const mesh of ground?.children ?? [])
    if (mesh.name === "Mapped fences, hedges and walls" && mesh.isInstancedMesh) trimFences(mesh, axis);
}

function trimFences(mesh, axis) {
  const copy = new T.Matrix4(),
    color = new T.Color();
  let count = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, copy);
    const x = copy.elements[12] - axis.x,
      y = -copy.elements[14] - axis.y;
    const t = axis.u * x + axis.v * y,
      d = axis.u * y - axis.v * x - mid(t);
    if (t >= start - 2 && t < end && Math.abs(Math.abs(d) - 31) < 8) continue;
    if (onWall(t, d + mid(t))) continue;
    if (i !== count) {
      mesh.setMatrixAt(count, copy);
      if (mesh.instanceColor) {
        mesh.getColorAt(i, color);
        mesh.setColorAt(count, color);
      }
    }
    count++;
  }
  mesh.count = count;
}

// Keep CPU geometry only for the current stretch of the bridge. The merged
// mesh below owns a separate copy, so draping or disposing it cannot affect
// another block. Each figure has a fixed pose and ID along the span.
let figures = new Map();
function passers(parent, eye, mobile) {
  const next = new Map(), all = [];
  function add(kind, id, pose, phase) {
    let shape = figures.get(id);
    if (!shape) {
      // Keep the compact portrait on the entire span, including overlapping blocks.
      const actor = createActor(kind, id, false);
      poseActor(actor, pose, phase);
      actor.updateMatrix();
      shape = actor.children[0].geometry.clone().applyMatrix4(actor.matrix);
      disposeActor(actor);
    }
    next.set(id, shape);
    all.push(shape);
  }
  const range = mobile ? 240 : 360;
  for (let n = 0; n < 42; n++) {
    const t = 19 + n * 47 + 22 * Math.sin(n * 7);
    if (Math.abs(t - eye) > range + 210) continue;
    const bike = n % 3 === 2,
      s = n % 2 === 0 ? 1 : -1;
    add(
      bike ? "bike" : "ped", 245 + n,
      {
        x: t,
        y: mid(t) + s * (bike ? 22.1 : 31.7 + 0.7 * Math.cos(n)),
        elevation: grade(t) + (bike ? 0 : 0.55),
        dx: bike ? -s : n % 5 > 1 ? 1 : -1,
        dy: 0,
      },
      (n * 0.317) % 1,
    );
  }
  for (const [t, d] of [
    [2082, -10],
    [2168, 12],
    [2193, -4],
    [2260, 11],
    [2282, 0],
    [2401, 10],
  ]) {
    if (t - eye > 1050) continue;
    add("car", t, { x: t, y: d, elevation: grade(t), dx: d < 5 ? 1 : -1, dy: 0 });
  }
  figures = next;
  if (!all.length) return;
  const mesh = new T.Mesh(
    mergeGeometries(all),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  // Load an extra block but reveal people by camera distance. The cars
  // beyond the last pier are visible farther down the avenue.
  mesh.material.customProgramCacheKey = () => "bridge-walkers-" + range;
  mesh.material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying float bridgeRange;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", `
        #include <begin_vertex>
        bridgeRange = position.x > 2040. ? 815. : ${range}.;
      `);
    shader.fragmentShader = "varying float bridgeRange;\n" + shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>", `
        #include <clipping_planes_fragment>
        float lost = smoothstep(bridgeRange - 85., bridgeRange, length(vViewPosition));
        if (lost > fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))))) discard;
      `);
  };
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "Bridge walkers and cyclists";
  parent.add(mesh);
}

function bridgeView(group, streets, x, y, backdrop) {
  const axis = frame(streets);
  if (!axis) return;
  const { u, v } = axis;
  const t = (x - axis.x) * u + (y - axis.y) * v,
    d = -(x - axis.x) * v + (y - axis.y) * u;
  if (t > 2340 || (backdrop ? t < -1350 || Math.abs(d) > 2150 : t < -1070 || Math.abs(d) > 560)) return;
  const parent = new T.Group();
  parent.name = backdrop ? "Across the Charles" : "Harvard Bridge";
  parent.position.set(axis.x, 0, -axis.y);
  parent.rotation.y = Math.atan2(v, u);
  group.add(parent);
  return { axis, parent, t, d };
}

// Keep the far shore and bridge supports together. The neighboring
// blocks do not need a second set of pavement, crowds or railings.
export function bridgeBackdrop(group, streets, x, y, mobile) {
  const view = bridgeView(group, streets, x, y, true);
  if (!view) return;
  southBank(view.parent, mobile, Math.min(0, view.t));
  return underside(view.parent, { mid, grade, eye: view.t, mobile, backdrop: true });
}

export function avenueBridge(...args) {
  return finishNow(avenueBridgeSteps(...args));
}

export function* avenueBridgeSteps(group, streets, x, y, mats, mobile, ground) {
  const view = bridgeView(group, streets, x, y, false);
  if (!view) return;
  const { axis, parent, t, d } = view;
  // A single batch of railings spans the river, so every view used to
  // draw thousands of pickets behind the camera. Bound the two ends
  // separately and keep the nearby panels in one central batch.
  const panels = [0, 1, 2].map(() => parts(parent, "Bridge rails and posts", new T.BoxGeometry()));
  const post = (x, ...args) => panels[x < t - 165 ? 0 : x > t + 165 ? 2 : 1].add(x, ...args);
  const rods = parts(parent, "Bridge lamps and guardrails", new T.CylinderGeometry(0.5, 0.5, 1, 7));
  const deck = ribbons(parent, "Bridge deck", mats.pave.mat.map);
  const markings = ribbons(parent, "Bridge lanes");
  deck.run(
    start,
    2890,
    (t) => mid(t) - 26.2,
    (t) => mid(t) + 26.2,
    0,
    0xd8dbdb,
  );
  deck.finish();
  paint(post, markings.run);
  markings.finish();
  rails(post, rods.rod, t, mobile);
  riverRailing(parent, post, rods.rod, [t, d], mobile);
  yield;
  underside(parent, { mid, grade, eye: t, mobile });
  // Plates, hatches and post straps expose more metal than painted pickets.
  const hardware = new Set([0xc9cfd3, 0xd3d8db, 0xa7acae, 0x7f8587, 0x7b7f80]);
  const painted = new Set([iron, steel, 0x2f7f6d, 0x5d6464]);
  for (const panel of panels) panel.finish(color => hardware.has(color) ? 2 : painted.has(color) ? 1 : 0);
  rods.finish("iron");
  decals(parent);
  yield;
  yield* smootSteps(parent, { mid, grade, mobile });
  yield;
  passers(parent, t, mobile);
  river(group, ground);
  replaceFences(ground, axis);
  southBank(parent, mobile, t);
  return parent;
}
