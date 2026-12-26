// Massachusetts Avenue over the Charles. Positive t points to Boston, d to
// the eastern railing. Signed offsets, in feet, use the final two City nodes.
// This is an illustration, never a replacement network or a height survey.
// See walk/AVENUE-BRIDGE.md for the sections, dates and image comparisons.
import * as T from "three";
import { greenery } from "./green.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";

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
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `
      #include <project_vertex>
      float range = max(1., length(mvPosition.xyz));
      float adjusted = min(range, 1150.+700.*(1.-exp(-max(0.,range-1150.)*.001)));
      mvPosition.xyz *= adjusted/range;
      gl_Position = projectionMatrix*mvPosition;
      mvPosition.z *= .73;
    `,
    );
  };
}

function parts(parent, name, geometry, far = false) {
  const items = [],
    m = new T.Matrix4(),
    q = new T.Quaternion();
  const p = new T.Vector3(),
    s = new T.Vector3();
  function add(t, d, y, length, width, height, color, angle = 0) {
    p.set(t, y, -d);
    if (typeof angle === "number") q.setFromAxisAngle(up, angle);
    else q.setFromUnitVectors(up, angle);
    items.push([m.compose(p, q, s.set(length, height, width)).clone(), color]);
  }
  function rod(t, d, h, b, e, z, width, color) {
    const w = new T.Vector3(b - t, z - h, d - e);
    const len = w.length();
    if (len > 0) add((t + b) * 0.5, (d + e) * 0.5, (h + z) * 0.5, width, width, len, color, w.normalize());
  }
  function finish() {
    if (!items.length) {
      geometry.dispose();
      return;
    }
    const mat = new T.MeshLambertMaterial();
    if (far) distant(mat, name === "Back Bay backdrop");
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
    [0.3, 0.78],
    [0.59, 0.59],
    [1.8, 0.42],
    [23.75, 0.43],
    [24.78, 0.41],
  ])
    rod(t, d, h + y - 0.23, t, d, h + y + 0.15, w, pole);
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

function rails(box, rod, eye, mobile) {
  for (const side of [-1, 1]) {
    const step = 10;
    for (let i = 0; i < Math.ceil((end - start) / step); i++) {
      const a = start + i * step,
        b = Math.min(end, a + step),
        t = (a + b) * 0.5,
        w = b - a;
      const dist = Math.abs(t - eye),
        h = grade(t),
        c = mid(t);
      const outside = c + side * 35.65,
        inside = c + side * 26.47;
      const count = dist < (mobile ? 120 : 245) ? 18 : dist < (mobile ? 380 : 740) ? 7 : 2;
      // Outer fence has a narrow top rail, vertical pickets and broad posts.
      box(t, c + side * 31, h + 0.154, w, 10.25, 0.79, i % 4 === 2 ? 0xccbfa5 : 0xd1c5ad);
      box(t, inside, h + 0.51, w, 1.05, 1.02, 0xb3a38b);
      box(t, outside, h + 4.18, w, 0.21, 0.23, steel);
      box(t, outside, h + 1, w, 0.12, 0.13, steel);
      box(a, outside, h + 2.39, 0.25, 0.28, 3.86, iron);
      for (let k = 0; k < count; k++)
        box(
          a + ((k + 0.5) * w) / count,
          outside,
          h + 2.53,
          count === 18 ? 0.073 : count === 7 ? 0.147 : 0.34,
          0.102,
          3.13,
          steel,
        );
      // The roadside barrier is a separate round rail over a low plinth.
      rod(a, inside, h + 2.02, b, inside, h + 2.02, 0.27, 0xa4a6a3);
      for (const n of [a, a + w * 0.5]) box(n, inside, h + 1.44, 0.22, 0.31, 0.99, 0x777e7d);
      if (i % 18 === (side > 0 ? 13 : 0)) lamps(a, c + side * 27.7, side, h + 0.55, rod, box);
    }
  }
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
  canvas.height = 512;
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
  c.fillStyle = "#5ca470";
  c.textAlign = "left";
  c.font = "bold 80px sans-serif";
  c.fillRect(259, 282, 11, 60);
  c.fillText("364", 161, 404);
  c.fillStyle = "#ecdb71";
  c.fillText(".", 297, 404);
  c.fillText("SMOOTS", 383, 404);
  c.fillStyle = "#766bb5";
  c.fillText("4", 326, 404);
  c.fillText("±1 EAR", 37, 488);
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
      const a = side === 0 ? t + (u - 0.5) * dx : t + (v - 0.5) * dx * side;
      const b = side === 0 ? d + (v - 0.5) * dy : d - (u - 0.5) * dy * side;
      pos.push(a, grade(a) + (side === 0 ? 0.57 : 0.047), -b);
      uv.push(side === 0 ? u : (kind + u) * 0.25, side === 0 ? v * 0.5 : 0.5 + v * 0.5);
    }
    ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const t of [139, 361]) quad(t, divide(t) + 16, 28, 6.5, -1, 0);
  for (const t of [-35, -16, 4, 24, 44, 64]) quad(t, divide(t) + 16, 12, 6, -1, 2);
  for (const t of [32, 410, 870, 1280, 1700])
    for (const side of [-1, 1]) quad(t, mid(t) + 22.38 * side, 10, 4, -side, 1);
  quad(-32, mid(-32) + 31.4, 9, 2.7, 0, 0);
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
  if (!source?.index) return;
  const a = source.getAttribute("position"),
    indices = source.index.array,
    out = [],
    ids = [],
    seen = new Map();
  for (let j = 0; j < indices.length; j += 3) {
    if (Math.abs(a.getY(indices[j]) + 0.13) > 0.001) continue;
    for (let k = 0; k < 3; k++) {
      const n = indices[j + k];
      if (!seen.has(n)) {
        seen.set(n, out.length / 3);
        out.push(a.getX(n), -0.052, a.getZ(n));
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
    eye > 1070 && typeof document !== "undefined" ? greenery(T, parent, 0.37, { castShadows: true }) : null;
  const tower = parts(parent, "Back Bay towers", new T.CylinderGeometry(0.5, 0.5, 1, 20), true);
  const box = buildings.add;
  const brick = [0x8c675c, 0x8e786d, 0x80635c, 0x774a3f, 0x93624f];
  const foliage = [0x696236, 0x626031, 0x795737, 0x4a582b, 0x394c39];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 54; i++) {
      const d = side * (97 + i * 61),
        x = 2280 + Math.abs(d) * 0.12 + rand() * 65;
      const h = 45 + rand() * 93,
        w = 57 + rand() * 9;
      const body = brick[Math.floor(rand() * brick.length)];
      box(x, d, h * 0.5, 92, w, h, body);
      box(x - 1, d, h, 98, w + 2, 4, 0x5f554f);
      box(x + 4, d, h + 5, 75, w - 3, 9, 0x45484a);
      if (i % 2) box(x + 14, d - 12, h + 13, 17, 10, 13, body);
      if (i % 3 === 0) box(x + 1, d, h * 0.77, 94, w + 1, 1.4, 0xb9957c);
      for (let j = 0; j < 2; j++) {
        const a = x - 253 + rand() * 32,
          b = d + rand() * 54,
          r = 27 + rand() * 25;
        const tone = foliage[Math.floor(rand() * 5)];
        if (i < 2 && near) near.tree(a, -b, 32);
        else {
          box(a, b, 14, 2.1, 2.1, 28, 0x47362f);
          trees.add(a, b, r * 0.73, r * 1.4, r * 1.4, r, tone);
          if (!mobile || i < 10)
            trees.add(a - 8, b - 12, r * 0.96, r * 0.81, r * 0.95, r * 0.94, foliage[(i + 1) % 5]);
        }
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
      box(x, s * 72 + 4, h / 2, 83, 62, h, body);
      box(x, s * 72 + 4, h, 86, 64, 3, 0xbdac96);
      box(x, s * 72 + 4, h + 5, 76, 61, 10, roof);
      box(x, s * 72 + 4, h - 3, 85, 63, 2, roof);
      box(x, s * 72 + 4, 5, 85, 64, 10, 0x947d69);
      for (const k of [-1, 0, 1]) {
        box(x + k * 25, s * 41 + 4, h * 0.5, 14, 7, h - 0.3, body);
        box(x + k * 25, s * 41 + 4, h, 15, 9, 2, roof);
        box(x + k * 25, s * 41 + 4, h + 6, 10, 6, 9, body);
      }
      if (j === 0)
        for (let k = -2; k <= 2; k++) {
          const bay = s * (72 + 11 * k) + 4;
          box(x - 42, bay, h * 0.47, 10, 9, h * 0.88, k % 2 ? 0x6e897c : body);
          for (let l = 1; l <= 5; l++) {
            box(x - 47.4, bay, l * 12, 0.88, 5, 8, 0x496375);
            box(x - 47.6, bay, l * 12 + 4.3, 1, 7, 1, 0xc7baa3);
            box(x - 47.9, bay, l * 12, 0.22, 0.57, 8, 0xc0b4a5);
          }
          box(x - 40, bay, h + 6, 7, 6, 8, 0x564035);
          box(x - 44, bay, h + 6, 1, 3, 5, 0x97a9ac);
        }
    }
  near?.finish();
  for (let i = 0; i < 65; i++) {
    const d = -3950 + i * 125;

    const h = 78 + rand() ** 2 * 283;
    box(3580 + rand() * 740, d, h * 0.5, 180, 130, h, 0x847d74);
  }
  const x = 4262,
    d = 1317;
  box(x, d, 353, 162, 224, 706, 0x8b8c8d);
  box(x, d, 720, 168, 212, 26, 0xc4b7a5);
  box(x, d, 743, 104, 164, 32, 0x647077);
  box(x, d, 827, 7, 7, 143, steel);
  box(x, d, 908, 2, 2, 37, iron);
  for (let i = 1; i <= 45; i++) box(x - 82, d, i * 15.4, 2, 215, 8, 0x3d5263);
  for (let j = 0; j < 19; j++) box(x - 84, d + 11.3 * (j - 9), 349, 3, 1.7, 700, 0xb4b6b0);
  tower.add(4435, 938, 349, 146, 156, 698, 0x6e8087);
  tower.add(4435, 938, 700, 146, 156, 13, 0x9ea5a1);
  for (let j = 0; j < 25; j++) {
    const a = j * 0.25133;
    box(4435 + 73 * Math.cos(a), 938 + 78 * Math.sin(a), 351, 4, 4, 689, 0x9ea5aa);
  }
  box(4320, 3520, 384, 163, 324, 768, 0x536f86, 0.22);
  // Distant towers and riverfront trees close the two long water views.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 24; j++) {
      const t = -1200 + 163 * j,
        h = 44 + 254 * rand();
      box(t, s * (5000 + rand() * 440), h / 2, 173, 159, h, j % 2 ? 0x77848d : 0x87796f);
    }
    // Only fill the Cambridge bank from out on the bridge. Close to MIT
    // these proxies would cover the inventoried riverfront trees and ramp.
    if (eye < 600) continue;
    for (let j = 0; j < 44; j++) {
      const d = s * (97 + 64 * j);
      trees.add(-106 + 32 * rand() - 0.067 * d, d, 24, 61, 73, 43 + rand() * 29, foliage[j % 5]);
    }
  }
  buildings.finish();
  trees.finish();
  tower.finish();
}

// Generic perimeter fences conflict with the measured bridge rails on both
// sides. Keep every other segment including the runs along Memorial Drive.
// Only compact this block's disposable illustration instances, never the GIS.
function replaceFences(ground, axis) {
  const mesh = ground?.children.find((m) => m.name === "Mapped fences, hedges and walls");
  if (!mesh?.isInstancedMesh) return;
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

function passers(parent, eye, mobile) {
  const all = [];
  for (let n = 0; n < 42; n++) {
    const t = 19 + n * 47 + 22 * Math.sin(n * 7);
    if (Math.abs(t - eye) > (mobile ? 200 : 360)) continue;
    const bike = n % 3 === 2,
      s = n % 2 === 0 ? 1 : -1;
    const actor = createActor(bike ? "bike" : "ped", 245 + n);
    poseActor(
      actor,
      {
        x: t,
        y: mid(t) + s * (bike ? 22.1 : 31.7 + 0.7 * Math.cos(n)),
        elevation: grade(t) + (bike ? 0 : 0.55),
        dx: bike ? -s : n % 5 > 1 ? 1 : -1,
        dy: 0,
      },
      (n * 0.317) % 1,
    );
    actor.updateMatrix();
    all.push(actor.children[0].geometry.clone().applyMatrix4(actor.matrix));
    disposeActor(actor);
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
    const actor = createActor("car", t);
    poseActor(actor, { x: t, y: d, elevation: grade(t), dx: d < 5 ? 1 : -1, dy: 0 });
    actor.updateMatrix();
    all.push(actor.children[0].geometry.clone().applyMatrix4(actor.matrix));
    disposeActor(actor);
  }
  if (!all.length) return;
  const mesh = new T.Mesh(
    mergeGeometries(all),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  for (const g of all) g.dispose();
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "Bridge walkers and cyclists";
  parent.add(mesh);
}

export function avenueBridge(group, streets, x, y, mats, mobile, ground) {
  const axis = frame(streets);
  if (!axis) return;
  const { u, v } = axis;
  const t = (x - axis.x) * u + (y - axis.y) * v,
    d = -(x - axis.x) * v + (y - axis.y) * u;
  if (t < -1070 || t > 2340 || Math.abs(d) > 560) return;
  const parent = new T.Group();
  parent.name = "Harvard Bridge";
  parent.position.set(axis.x, 0, -axis.y);
  parent.rotation.y = Math.atan2(v, u);
  group.add(parent);
  const boxes = parts(parent, "Bridge rails and posts", new T.BoxGeometry());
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
  paint(boxes.add, markings.run);
  markings.finish();
  rails(boxes.add, rods.rod, t, mobile);
  boxes.finish();
  rods.finish();
  decals(parent);
  passers(parent, t, mobile);
  river(group, ground);
  replaceFences(ground, axis);
  southBank(parent, mobile, t);
  return parent;
}
