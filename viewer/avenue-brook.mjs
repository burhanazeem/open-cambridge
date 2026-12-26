// Alewife Brook Parkway at Mass Ave. Local t increases toward Cambridge,
// d toward the reservation on the north side. See walk/AVENUE-BROOK.md.
import * as T from "three";
import earcut from "earcut";
import { greenery } from "./green.js";

const axis = Math.hypot(0.849, 0.528),
  east = 0.849 / axis,
  south = 0.528 / axis;
const xy = (t, d) => [-6518 + east * t + south * d, 8341.8 - south * t + east * d];
const wear = 0xe1dcc9;
const yellow = 0xf2c458;

// Approximate crowns read from the orthophoto, beyond the sparse municipal
// street-tree inventory. Entries are station, offset and illustrative caliper.
const canopy = [
  [-207, 60, 19],
  [-176, 56, 14],
  [-151, 54, 10],
  [-123, 51, 12],
  [-92, 51, 9],
  [-58, 50, 8],
  [-92, 59, 26],
  [-123, 76, 19],
  [-144, 66, 20],
  [-173, 76, 16],
  [-108, 119, 23],
  [-139, 164, 28],
  [-151, 125, 18],
  [-125, 177, 18],
  [-103, 219, 25],
  [-132, 226, 22],
  [-117, 266, 20],
  [-66, 147, 24],
  [-132, 304, 15],
  [-95, 295, 22],
  [-57, 93, 20],
  [44, 219, 21],
  [75, 226, 23],
  [44, 119, 16],
  [-208, -46, 17],
  [-190, -32, 22],
  [-154, -51, 19],
  [-124, -53, 24],
  [-94, -50, 17],
  [-140, -72, 27],
  [-180, -99, 20],
  [-200, -71, 30],
  [-221, -94, 25],
  [-241, -126, 14],
  [-223, -153, 26],
  [-195, -169, 23],
  [-161, -144, 21],
  [-132, -123, 16],
  [-81, -105, 24],
  [-56, -135, 15],
  [-76, -158, 17],
  [-103, -177, 21],
  [-142, -210, 23],
  [-205, -216, 16],
  [-208, -253, 25],
  [-252, -255, 24],
  [-275, -227, 21],
  [-173, -273, 22],
  [-197, -332, 17],
  [-248, -356, 18],
  [-126, -275, 22],
  [-97, -215, 17],
  [-75, -252, 16],
  [-53, 67, 17],
  [-67, -65, 24],
  [-109, -77, 22],
  [-66, 114, 17],
  [-96, 175, 22],
  [-95, 211, 18],
  [-120, 96, 21],
];
function grove(group, x, y, mobile) {
  const trees = new T.Group();
  const flora = greenery(T, trees, 0.31, { castShadows: true });
  const near = canopy
    .map(([t, d, k]) => {
      const [u, v] = xy(t, d);
      return [u, v, k, Math.hypot(u - x, v - y)];
    })
    .sort((a, b) => a[3] - b[3]);
  for (const [u, v, k, l] of near.slice(0, mobile ? 22 : 52)) {
    if (l > (mobile ? 355 : 485)) break;
    flora.tree(u, -v, k);
    if (l < 315 && Math.abs(Math.sin(u)) > 0.32) {
      flora.shrub(u - 1, -v + 1, 6 + k * 0.14, 2 + k * 0.064);
      if (!mobile) flora.shrub(u + 5, -v + 3, 5, 2.4);
    }
  }
  // Thin planted island between the bridge and the pedestrian crossing.
  for (let i = 0; i < 20; i++) {
    const [u, v] = xy(-182 + i * 6.45, 4.35 + (19 - i) * 0.115 + 0.62 * Math.sin(3 * i));
    flora.shrub(u, -v, 3.7 + 1.2 * Math.sin(i), 1.65 + 0.3 * Math.cos(2 * i));
  }
  for (const t of [-163, -119, -86]) {
    const [u, v] = xy(t, 4.42 + (-53 - t) * 0.018);
    flora.tree(u, -v, t === -119 ? 12 : 9);
  }
  for (let i = 0; i < 17; i++) {
    const [u, v] = xy(52 + i * 5.45, 0.55 - i * 0.055);
    if (i !== 11) flora.shrub(u, -v, 2.6, 1.42 + 0.23 * Math.sin(i));
  }
  flora.finish();
  trees.position.y = 0.34;
  group.add(trees);
  return trees;
}

// Retain the City's surveyed hatch shapes, including interior rings. Their
// undifferentiated cream paint is overprinted in ochre on the two islands.
function islandPaint(streets, add) {
  for (const poly of streets.markings || []) {
    const p = poly[0];
    if (p[0] < -68000 || p[0] > -65000 || p[1] < 83100 || p[1] > 85800) continue;
    const west = p[0] < -67100;
    const inside = ([t, d]) =>
      west ? t >= -306 && t <= -275 && d >= 15 && d <= 28 : t >= -223 && t <= -67 && d >= -2.7 && d <= 17.5;
    const points = [],
      holes = [];
    for (const ring of poly) {
      if (points.length) holes.push(points.length);
      for (let i = 0; i < ring.length; i += 2) {
        const a = ring[i] / 10 + 6518,
          b = ring[i + 1] / 10 - 8341.8;
        points.push([east * a - south * b, south * a + east * b]);
      }
    }
    if (!points.every(inside)) continue;
    const indices = earcut(points.flat(), holes);
    for (let k = 0; k < indices.length; k += 3)
      add(
        indices.slice(k, k + 3).map((i) => points[i]),
        yellow,
        0.044,
      );
  }
}
export function avenueBrook(group, streets, x, y, mats, mobile) {
  if (Math.hypot(x + 6518, y - 8342) > 680) return null;
  if (!streets.paths.some(([name, , , a, b]) => name === "Massachusetts Ave" && (a === 1009 || b === 1009)))
    return null;
  const pos = [],
    rgb = [],
    ix = [];
  function add(points, color, h = 0.016) {
    const idx = pos.length / 3;
    const c = new T.Color(color);
    for (const p of points) {
      const [u, v] = xy(...p);
      pos.push(u, h, -v);
      rgb.push(c.r, c.g, c.b);
    }
    for (let i = 1; i + 1 < points.length; i++) ix.push(idx, idx + i, idx + i + 1);
  }
  function ribbon(a, b, l, r, m, n, color, h) {
    add(
      [
        [a, l],
        [b, m],
        [b, n],
        [a, r],
      ],
      color,
      h,
    );
  }
  function stroke(t, d, u, v, width, color = wear, h = 0.043) {
    const length = Math.hypot(u - t, v - d);
    if (length < 0.01) return;
    const f = (0.5 * width) / length,
      a = (v - d) * f,
      b = (t - u) * f;
    add(
      [
        [t + a, d + b],
        [u + a, v + b],
        [u - a, v - b],
        [t - a, d - b],
      ],
      color,
      h,
    );
  }
  // Red bus/bike pavement. Leave through lanes, turning gaps, crosswalks,
  // and the middle of the signalized intersection bare.
  const bus = 0xab5345,
    faded = 0x97564d;
  ribbon(-224, -149, 28.3, 42.1, 21.6, 35.2, bus);
  ribbon(-149, -88, 21.6, 35.2, 20.4, 33, bus);
  ribbon(-88, -46, 20.4, 33, 20.2, 32.5, bus);
  stroke(-224, 28.3, -149, 21.6, 0.53);
  stroke(-149, 21.6, -46, 20.2, 0.53);
  for (let i = 0; i < 6; i++) {
    const a = -260 + i * 6;
    const d = 28.3 + (-224 - a) * 0.165;
    ribbon(a, a + 2, d, d + 11, d - 0.3, d + 10.7, 0xb26553);
  }
  for (let a = -292; a < -150; a += 18) {
    const d = a < -211 ? -25.8 + (-211 - a) * 0.154 : -25.8 + (-211 - a) * 0.081;
    const b = a + 9;
    ribbon(a, b, d + 0.7, d + 10.4, d - 0.3, d + 9.4, bus);
    stroke(a, d + 10.4, b, d + 9.4, 0.46);
  }
  for (let a = -143; a < -55; a += 16.5) {
    const d = -31.2 - (a + 143) * 0.026;
    ribbon(a, a + 8, d, d + 10.5, d - 0.23, d + 10.27, bus);
  }
  for (let i = 0; i < 6; i++) {
    const a = 51 + i * 16,
      d = 24.1 - 0.009 * (a - 51);
    ribbon(a, a + 8, d, d + 10.1, d - 0.08, d + 10, faded);
  }
  ribbon(147, 175, 23.25, 33.8, 22.9, 33.4, faded);
  ribbon(177, 213, -34.9, -25.5, -35.6, -25.8, faded);
  stroke(177, -25.5, 213, -25.8, 0.53);
  for (let i = 0; i < 9; i++) {
    const a = 122 + i * 6,
      d = -29.3 + 0.1 * (a - 122);
    stroke(a, d, a + 2.3, d + 0.23, 0.36);
    if (i > 0) stroke(a, d - 5.4, a + 2.3, d - 5.17, 0.36);
  }
  islandPaint(streets, add);
  stroke(-107, 10.3, -49, 9.4, 0.49, yellow);
  stroke(-187, 4.1, -150, 1.5, 0.52, yellow);
  stroke(-150, 1.5, -48, -1.2, 0.52, yellow);
  stroke(49, 3.92, 147, 3.13, 0.46, yellow);
  stroke(46, -2.9, 147, -4.45, 0.46, yellow);
  stroke(192, 2.06, 196, 2, 0.46, yellow);
  stroke(192, -4.55, 200, -4.63, 0.46, yellow);
  // Parkway divider at the turn pockets.
  stroke(-0.63, 57, -3.29, 161, 0.52, yellow);
  stroke(-1.37, 57, -4.03, 161, 0.38, yellow);
  stroke(-9.26, -78, -22.1, -188, 0.46, yellow);
  stroke(-12.8, -78, -25.2, -188, 0.46, yellow);
  // Soil within curbs, plus light stone edging.
  ribbon(-188, -152, 5, 8.9, 3.64, 9.1, 0x6c5542, 0.406);
  ribbon(-152, -51, 3.64, 9.1, 1.12, 7.58, 0x6c5542, 0.406);
  ribbon(48, 144, -1.08, 2.41, -1.74, 1.31, 0x705941, 0.406);
  stroke(-184, 4.93, -53, 0.91, 0.52, 0xc2b39a, 0.417);
  stroke(-178, 9.42, -53, 7.76, 0.52, 0xc2b39a, 0.417);
  // Stretched road lettering, with the top of each word pointed in the
  // direction of travel. Vector stencils share a draw with the pavement.
  function lettering(t, d, dir, word, turn = false) {
    // Each digit pair is a pen position on a four by six grid.
    const letters = {
      B: "06003041423344453606 0333",
      U: "000516364540",
      S: "40100102133344453606",
      I: "0040 2026 0646",
      K: "0006 400346",
      E: "40000646 0333",
      O: "100105163645413010",
      N: "06004640",
      L: "000646",
      Y: "002340 2326",
    };
    const width = word.length === 4 ? 1.6 : 1.88;
    const project = (a, b) => {
      const u = dir * (3.48 - b * 1.16),
        v = dir * width * (word.length / 2 - (a + 1) / 6);
      return turn ? [t - v, d + u] : [t + u, d + v];
    };
    for (let i = 0; i < word.length; i++) {
      for (const path of letters[word[i]].split(" ")) {
        for (let j = 2; j < path.length; j += 2) {
          const p = (j) => project(i * 6 + Number(path[j]), Number(path[j + 1]));
          stroke(...p(j - 2), ...p(j), 0.38);
        }
      }
    }
  }
  lettering(-52, 26, -1, "BUS");
  lettering(-63, 26.5, -1, "BIKE");
  lettering(-74, 27, -1, "ONLY");
  lettering(115, 29, -1, "BUS");
  lettering(164, 28.3, -1, "BUS");
  for (const d of [-5, -15.8]) lettering(-113, d, 1, "ONLY");
  lettering(3.3, 120, -1, "ONLY", true);
  lettering(-9.3, -120, 1, "ONLY", true);
  // Bicycle stencils near Columbus and the line near Arlington.
  function bicycle(t, d, dir = 1) {
    for (const u of [-1.62, 1.62]) {
      for (let i = 0; i < 12; i++) {
        const wheel = (k) => [
          t + u + 0.91 * Math.cos((k * Math.PI) / 6),
          d + 0.59 * Math.sin((k * Math.PI) / 6),
        ];
        stroke(...wheel(i), ...wheel(i + 1), 0.16);
      }
    }
    stroke(t - 1.6, d, t + 0.16, d + 0.62, 0.16);
    stroke(t + 0.16, d + 0.62, t + 1.6, d, 0.16);
    stroke(t + 0.16, d + 0.62, t - 0.43, d - 0.46, 0.22);
    stroke(t - 0.43, d - 0.46, t + 1.06, d - 0.54, 0.2);
    for (const k of [-1, 1]) stroke(t + dir * 3, d + 1.3 * k, t + dir * 4.34, d, 0.38);
  }
  bicycle(138.4, -30.3);
  bicycle(141, 29, -1);
  bicycle(-302, -1.2);

  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetUnits: -1,
  });
  // Scuffed thermoplastic and granular soil use one world-space detail pass.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
 #include <color_fragment>
 vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix);
 vec3 grain = fract(floor(p.xzx*vec3(6.,7.,9.5))*.107);
 grain += dot(grain,grain.yzx+31.41);
 float grit = fract((grain.z+grain.x)*grain.y);
 float local = 1.-smoothstep(20.,100.,length(vViewPosition));
 diffuseColor.rgb *= .91 + local * (.36*(grit-.5)-.41*smoothstep(.89,.98,grit));
 `,
    );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = "Alewife Brook • lane paint and planting beds";
  group.add(mesh);
  return typeof document === "undefined" ? null : grove(group, x, y, mobile);
}
