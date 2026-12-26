// MIT's 1994 Great Dome hack. See walk/SKY.md for the contemporary account
// and photographs. Dimensions in feet, nose along -X, Killian Court at +Z.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const half = Math.PI / 2;
const white = 0xe5e9e7, ink = 0x111820, chrome = 0x9da9b2, blue = 0x124ba1;

// Draw only the lettering and insignia on the surface of the car.
function decal(width, height, paint) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext("2d");
  c.textAlign = "center";
  c.textBaseline = "middle";
  paint(c);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: texture, alphaTest: .4 });
}

function markings() {
  return decal(1024, 256, c => {
    c.fillStyle = "#124ba1";
    c.fillRect(0, 88, 1024, 77);
    c.fillRect(0, 177, 1024, 10);
    c.fillStyle = "#f8fbff";
    c.font = "bold 50px Arial";
    c.fillText("MIT CAMPUS POLICE", 512, 129, 524);
    c.font = "bold 64px Georgia";
    for (const x of [96, 928]) {
      c.fillStyle = "#f8fbff";
      c.fillText("π", x, 120);
    }
  });
}

// Bake the many fixed pieces into a handful of meshes. Keep the two
// independently lit halves of the light bar and the glass separate.
function parts(group) {
  const batches = new Map();
  const solid = new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x25272a });
  function add(g, finish, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const material = finish.isMaterial ? finish : solid;
    if (!batches.has(material)) batches.set(material, []);
    if (g.index) g = g.toNonIndexed();
    if (material === solid) {
      const color = new T.Color(finish);
      const colors = new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3);
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, color.r, color.g, color.b);
      g.setAttribute("color", colors);
    }
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    batches.get(material).push(g);
  }
  function box(color, x, y, z, w, h, d, bevel = 0, tilt = 0) {
    const g = bevel ? new RoundedBoxGeometry(w, h, d, 1, bevel) : new T.BoxGeometry(w, h, d);
    add(g, color, x, y, z, 0, 0, tilt);
  }
  function rod(color, a, b, radius) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mid = new T.Vector3(...a).lerp(new T.Vector3(...b), .5);
    const g = new T.CylinderGeometry(radius, radius, axis.length(), 10);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    add(g, color, mid.x, mid.y, mid.z);
  }
  function pane(material, corners) {
    const g = new T.PlaneGeometry();
    for (const [i, index] of [3, 2, 0, 1].entries()) g.attributes.position.setXYZ(i, ...corners[index]);
    g.computeVertexNormals();
    add(g, material);
  }
  function finish() {
    for (const [material, pieces] of batches) {
      const mesh = new T.Mesh(mergeGeometries(pieces), material);
      mesh.receiveShadow = true;
      mesh.castShadow = !material.transparent;
      group.add(mesh);
    }
  }
  return { add, box, rod, pane, finish };
}

function body({ add, box, rod }) {
  // Extrude the actual fender cutouts so the tires sit inside the body.
  const outline = new T.Shape();
  outline.moveTo(-7.12, .67);
  for (const x of [-4.24, 4.24]) {
    outline.lineTo(x - 1.18, .67);
    outline.absarc(x, .99, 1.18, Math.PI, 0, true);
    outline.lineTo(x + 1.18, .67);
  }
  for (const p of [[7.15,.67],[7.1,2.35],[6.85,2.53],[4.55,2.68],[-3.72,2.57],[-6.94,2.28],[-7.12,2.06]])
    outline.lineTo(...p);
  outline.closePath();
  const shell = new T.ExtrudeGeometry(outline, {
    depth: 5.23, bevelThickness: .14, bevelSize: .09, bevelSegments: 3, curveSegments: 16,
  });
  add(shell, white, 0, 0, -5.23 / 2);
  box(ink, 0, .65, 0, 12.85, .34, 4.08, .1);
  const stripe = markings();
  for (const s of [-1, 1]) {
    if (stripe) add(new T.PlaneGeometry(6.1, 1.52), stripe, 0, 1.68, s*2.766, 0, s < 0 ? Math.PI : 0);
    for (const end of [-1, 1]) {
      for (const [center, width] of [[3.075, .14], [5.995, 1.29]]) {
        box(blue, end*center, 1.68, s*2.762, width, .45, .018);
        box(blue, end*center, 1.36, s*2.762, width, .06, .018);
      }
      const arch = new T.RingGeometry(1.08, 1.225, 48, 1, 0, Math.PI);
      add(arch, white, end*4.24, .99, s*2.782, 0, s < 0 ? Math.PI : 0);
      box(ink, end*6.95, 1.07, s*2.61, .72, .35, .27, .065);
    }
    box(ink, 0, .8, s*2.76, 5.94, .15, .07, .02);
    box(chrome, 0, .91, s*2.76, 6, .048, .038);
    for (const x of [-2.9, .4, 2.91]) box(0x555e62, x, 1.7, s*2.784, .031, 1.73, .016);
    for (const x of [-.04, 2.51]) {
      box(ink, x, 2.27, s*2.8, .47, .121, .072, .03);
      box(chrome, x, 2.3, s*2.842, .41, .04, .03);
    }
    rod(ink, [-2.28, 2.71, s*2.59], [-2.3, 2.83, s*3.03], .068);
    box(ink, -2.31, 2.91, s*3.03, .33, .31, .48, .085);
    box(0x99b5c4, -2.145, 2.93, s*3.03, .02, .21, .35);
  }
  // Recessed grille, bumper moldings, inset headlamps and wraparound markers.
  for (const s of [-1, 1]) {
    box(chrome, s*7.12, 1.05, 0, .55, .49, 5.44, .125);
    box(ink, s*7.31, 1.07, 0, .23, .28, 5.36, .075);
    box(0x26303a, s*7.22, .69, 0, .25, .24, 5.07, .06);
    box(ink, s*7.17, 1.79, 0, .17, .78, 5.28, .08);
    box(chrome, -7.24, 1.81, s*1.8, .13, .64, 1.42, .05);
    for (const z of [1.48, 2.12]) {
      box(0xfff4d9, -7.32, 1.81, s*z, .09, .505, .59, .04);
      for (let i = -2; i <= 2; i++) box(0xbac5c9, -7.37, 1.81, s*z+i*.095, .01, .42, .014);
    }
    box(0xf69722, -6.95, 1.83, s*2.62, .6, .48, .23, .06);
    box(0x9f1a17, 7.26, 1.79, s*1.78, .16, .64, 1.62, .07);
    box(0xffb83f, 7.33, 1.9, s*2.27, .07, .29, .49);
    box(0xe9ebe6, 7.33, 1.68, s*1.19, .07, .28, .31);
    box(0xb4b8b1, -5.32, 2.502, s*2.19, 3.18, .023, .025, 0, .09);
  }
  for (let i = -2; i <= 2; i++) box(0x616971, -7.27, 1.78 + .133*i, 0, .057, .045, 2.05);
  box(0xd8ad52, -7.32, 1.8, 0, .075, .135, .37);
  box(0xd8ad52, -7.32, 1.8, 0, .08, .235, .18);
}

function wheels({ add, box }) {
  for (const x of [-4.24, 4.24]) for (const s of [-1, 1]) {
    const disc = (radius, z, depth, color) =>
      add(new T.CylinderGeometry(radius, radius, depth, 40), color, x, .99, s*z, half);
    disc(.99, 1.94, .21, 0x080c10);
    disc(.99, 2.36, .47, 0x14191e);
    for (const z of [2.13, 2.59]) add(new T.TorusGeometry(.824, .166, 12, 48), 0x1d2228, x, .99, s*z);
    disc(.679, 2.639, .129, chrome);
    disc(.596, 2.713, .048, ink);
    disc(.432, 2.756, .068, 0xc0c8ca);
    disc(.297, 2.797, .047, 0x7b868e);
    disc(.154, 2.833, .059, chrome);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI/6;
      box(chrome, x+.513*Math.cos(a), .99+.513*Math.sin(a), s*2.753, .215, .081, .056, .012, a);
    }
  }
}

function cabin({ add, box, rod, pane }) {
  const glass = new T.MeshPhongMaterial({
    color: 0x335363, specular: 0x7194ae, shininess: 28, side: T.DoubleSide,
    transparent: true, opacity: .43, depthWrite: false,
  });
  box(ink, .46, 2.674, 0, 8.17, .11, 5.18, .05);
  box(ink, .44, 4.256, 0, 4.97, .135, 4.55, .06);
  box(white, .44, 4.36, 0, 5.09, .215, 4.72, .105);
  for (const s of [-1,1]) {
    const a = [-3.61,2.64,s*2.6], b = [-2.02,4.31,s*2.29];
    const c = [2.9,4.31,s*2.29], d = [4.52,2.74,s*2.6];
    pane(glass, [a,d,c,b]);
    rod(white,a,b,.123);
    rod(white,c,d,.22);
    rod(ink, a,d,.074);
    rod(ink, b,c,.07);
    rod(ink,[.43,2.66,s*2.64],[.43,4.31,s*2.32],.135);
    rod(white,[.43,2.66,s*2.685],[.43,4.31,s*2.37],.112);
    rod(ink,[3.14,2.74,s*2.62],[2.69,4.3,s*2.33],.052);
    rod(ink,[-2.51,2.68,s*2.61],[-2.11,4.2,s*2.315],.038);
    // Seats, headrests, dashboard and rear shelf inside the tinted windows.
    for (const x of [-.07, 2.49]) {
      box(0x162739,x,3.04,s*1.18,.43,.93,1.76,.1,-.14);
      box(0x1c3042,x+.13,3.64,s*1.18,.38,.43,.86,.12);
    }
    rod(ink, [-3.69,2.69,s*.19], [-3.45,2.92,s*2.1], .031);
  }
  pane(glass,[[-3.61,2.64,-2.6],[-3.61,2.64,2.6],[-2.02,4.31,2.29],[-2.02,4.31,-2.29]]);
  pane(glass,[[4.52,2.74,2.6],[4.52,2.74,-2.6],[2.9,4.31,-2.29],[2.9,4.31,2.29]]);
  box(ink,-2.86,2.83,0,1.07,.32,4.94,.1);
  box(ink,3.46,2.84,0,1.5,.19,4.95,.055);
  box(0x9e1a18,3.89,3.01,0,.25,.18,1.26);
  add(new T.TorusGeometry(.52,.055,8,28),ink,-1.92,3.08,1.2,0,1.15);
  rod(ink,[-2.57,2.8,1.2],[-1.92,3.08,1.2],.088);
  rod(ink,[-1.92,3.08,.7],[-1.92,3.08,1.7],.042);
  // Uniformed dummy, cap, ticket, dice and open box of doughnuts.
  box(0x203253,-.66,3.04,1.18,.73,.78,1.29,.22);
  add(new T.SphereGeometry(.335,20,14).scale(.91,1.21,.88),0xc69368,-.75,3.64,1.18);
  box(0x11213a,-.77,3.98,1.18,.77,.24,.72,.11);
  box(ink,-1.04,3.9,1.18,.63,.06,.64,.027);
  box(0xf6c357,-1.16,3.99,1.18,.04,.115,.115);
  box(0xffed9a,-3.37,3.02,1.59,.018,.48,.36,0,-.76);
  box(ink,-2.37,3.99,0,.12,.21,.65,.05);
  for (const s of [-1,1]) {
    const y = 3.51 + s*.08;
    rod(ink,[-2.37,3.96,0],[-2.37,y,s*.11],.011);
    box(0xf5ead5,-2.37,y,s*.11,.173,.173,.173,.024);
    for (const n of [-1,0,1]) box(ink,-2.459,y+.047*n,s*.11+.045*n,.012,.027,.027);
  }
  box(0xe8d8bb,-.68,2.86,-1.22,1.28,.18,.88,.035);
  box(0xf8e9d9,-.04,3.22,-1.22,.05,.75,.89,0,-.16);
  for (let i=0;i<6;i++) add(new T.TorusGeometry(.125,.063,8,16),
    [0xd49249,0x753624,0xe99785][i%3], -1.08+.4*(i%3),2.98,-1.41+.38*Math.floor(i/3),half);
  const sign = decal(256,256,c => {
    c.fillStyle = "#ffc93d";
    c.beginPath();
    c.moveTo(128,0); c.lineTo(256,128); c.lineTo(128,256); c.lineTo(0,128);
    c.fill();
    c.fillStyle = "#191d21";
    c.font = "bold 30px Arial";
    ["I BREAK","FOR","DONUTS"].forEach((line,i) => c.fillText(line,128,95+34*i));
  });
  if (sign) add(new T.PlaneGeometry(1.06,1.06),sign,3.78,3.51,-1.25,0,half,.8);
}

export function createCruiser() {
  const group = new T.Group();
  group.name = "MIT campus police replica · May 9, 1994";
  const kit = parts(group);
  body(kit);
  wheels(kit);
  cabin(kit);
  const { box, rod } = kit;
  const lamps = [-1,1].map(s => {
    box(ink,.03,4.55,s*1.61,.64,.2,.33,.04);
    const lens = new T.MeshPhongMaterial({ color: 0x153fc9, emissive: 0x258bff, shininess: 68 });
    box(lens,.03,4.86,1.36*s,.704,.355,1.65,.112);
    for (const z of [.8,1.88]) box(0x9bcaff,.03,4.848,z*s,.713,.036,.32);
    return lens;
  });
  box(ink,.03,4.677,0,.79,.133,4.43,.054);
  box(chrome,.03,4.86,0,.68,.33,1.04,.07);
  for (let i=-3;i<=3;i++) box(ink,-.317,4.86,i*.11,.021,.185,.049);
  rod(ink,[5.89,2.7,-1.81],[6.34,5.3,-1.81],.017);
  kit.finish();
  function flash(left) {
    lamps[0].emissiveIntensity = left ? 2.8 : .09;
    lamps[1].emissiveIntensity = left ? .09 : 2.8;
  }
  flash(true);
  return { group, flash };
}
