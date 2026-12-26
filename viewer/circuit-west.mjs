import { poleSpans } from "./avenue-life.mjs";
// West Cambridge, illustrated circuit only. Feet east, north. Surveyed centres,
// estimated fittings and frontage studies are separated in CIRCUIT-WEST.md.
import * as T from "three";
import { drawFurniture } from "./furniture.js";
import { mount } from "./avenue-transit.mjs";
import avenue from "../walk/avenue-life.json" with { type: "json" };
import data from "../walk/circuit-west.json" with { type: "json" };

const iron = 0x283535,
  chalk = 0xe5dcc6,
  granite = 0xa89e90,
  bronze = 0x725443,
  saffron = 0xe0a942,
  brick = 0x935346,
  shell = 0xc49a79,
  steel = 0x8b9795,
  ink = 0x19232a;
const pi = Math.PI;

// A block shares one small lettering atlas. Allocate it only where a label is visible.
function lettering(group, labels, mobile) {
  if (!labels.length || typeof document === "undefined") return;
  const canvas = document.createElement("canvas"),
    w = mobile ? 256 : 512,
    h = w / 4;
  const cols = Math.min(2, labels.length),
    rows = Math.ceil(labels.length / cols);
  canvas.width = w * cols;
  canvas.height = h * rows;
  const ctx = canvas.getContext("2d");
  const vertices = [],
    uv = [],
    index = [];
  const css = (color) => "#" + color.toString(16).padStart(6, "0");
  for (const [i, { at, angle, width, height, label, bg, fg, serif }] of labels.entries()) {
    const col = i % cols,
      row = Math.floor(i / cols);
    ctx.save();
    ctx.translate((col + 0.5) * w, (row + 0.5) * h);
    ctx.fillStyle = css(bg);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.font = "bold " + h * 0.68 + "px " + (serif ? "Georgia" : "Helvetica Neue,Arial,sans-serif");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = css(fg);
    ctx.scale(Math.min((0.93 * w) / ctx.measureText(label).width, (w * height) / (h * width)), 1);
    ctx.fillText(label, 0, h * 0.032);
    ctx.restore();
    const j = vertices.length / 3;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const d = (a - 0.5) * width;
      vertices.push(at.x + d * Math.cos(angle), at.y + (b - 0.5) * height, at.z - d * Math.sin(angle));
      uv.push((col + a * 0.986 + 0.007) / cols, 1 - (row + 0.97 - b * 0.94) / rows);
    }
    index.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map }));
  mesh.name = "West circuit lettering";
  group.add(mesh);
}

function batches(group, x, y, mobile) {
  const solids = [],
    labels = [],
    rounds = [];
  const near = (e, n, r = 530) => Math.hypot(e - x, n - y) < r;
  const up = new T.Vector3(0, 1, 0);
  function front(e, n, angle) {
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const p = (t, h, d) => new T.Vector3(e + t * u + d * v, h, -n - t * v + d * u);
    // The second argument of every solid is its centre height in feet.
    const box = (t, h, d, w, b, l, color, pitch = 0, roll = 0, turn = 0) => {
      const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, angle + turn, roll, "YXZ"));
      solids.push([new T.Matrix4().compose(p(t, h, d), q, new T.Vector3(w, b, l)), color]);
    };
    const beam = (start, end, width, color, depth = width) => {
      const a = p(...start),
        b = p(...end),
        delta = b.clone().sub(a),
        len = delta.length();
      if (len < 0.01) return;
      const q = new T.Quaternion().setFromUnitVectors(up, delta.normalize());
      solids.push([new T.Matrix4().compose(a.lerp(b, 0.5), q, new T.Vector3(width, len, depth)), color]);
    };
    const disc = (t, h, d, diameter, thickness, color) => {
      const q = new T.Quaternion().setFromEuler(new T.Euler(pi / 2, angle, 0, "YXZ"));
      rounds.push([new T.Matrix4().compose(p(t, h, d), q, new T.Vector3(diameter, thickness, diameter)), color]);
    };
    const sign = (t, h, d, width, height, label, bg, fg = chalk, serif = false, turn = 0) => {
      if (!label) return;
      labels.push({ at: p(t, h, d), angle: angle + turn, width, height, label, bg, fg, serif });
    };
    return { box, beam, disc, sign, mobile };
  }
  const edge = ([a, b, c, d], render, r = 585) => {
    const length = Math.hypot(c - a, d - b);
    if (near((a + c) / 2, (b + d) / 2, r + length * 0.5)) render(front(a, b, Math.atan2(d - b, c - a)), length);
  };
  function finish() {
    mount(group, solids, false, "West circuit trim");
    if (rounds.length) {
      const geo = new T.CylinderGeometry(0.5, 0.5, 1, mobile ? 14 : 24);
      const mesh = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), rounds.length);
      const color = new T.Color();
      rounds.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.setHex(tint));
      });
      mesh.name = "West circuit arches and dials";
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    lettering(group, labels, mobile);
  }
  return { front, edge, near, finish, mobile };
}

function corridor({ near, front, edge, mobile }) {
  for (const [e, n, angle] of data.lamps) {
    const x = e * 0.1,
      y = n * 0.1;
    if (!near(x, y, 610)) continue;
    const { box, beam, disc } = front(x, y, angle);
    // Dark stepped cast posts with a short swan neck and pendant lantern.
    box(0, 1.5, 0, 0.87, 3, 0.87, iron);
    box(0, 11.5, 0, 0.44, 20, 0.44, iron);
    for (const h of [0.33, 2.97, 18.5, 20.95, 21.62]) box(0, h, 0, 0.68, 0.29, 0.68, iron);
    box(2.5, 20.4, 0, 5, 0.22, 0.24, iron);
    beam([0, 18.4, 0], [3.35, 20.4, 0], 0.13, iron);
    box(4.85, 19.85, 0, 0.17, 1.15, 0.17, iron);
    box(4.85, 19.15, 0, 0.84, 0.36, 0.84, iron);
    box(4.85, 18.75, 0, 1.32, 0.52, 1.32, iron);
    box(4.85, 18.35, 0, 1.03, 0.27, 1.03, 0xf2e5c5);
    if (!mobile) disc(0, 21.99, 0, 0.49, 0.37, iron);
  }
  for (const [, line] of data.paint) {
    for (let i = 2; i < line.length; i += 2) {
      const a = line[i - 2] * 0.1,
        b = line[i - 1] * 0.1,
        c = line[i] * 0.1,
        d = line[i + 1] * 0.1;
      edge([a, b, c, d], ({ box }, w) => box(w / 2, 0.037, 0, w + 0.09, 0.013, 0.42, saffron), 500);
    }
  }
}

const avenueIds = new Set(avenue.fixtures.map(([k, , , , id]) => k + id));
export function circuitWest(group, x, y, mobile = false, along = false) {
  const nearby = data.fixtures.filter(([kind, e, n, , id]) => {
    // This rack point is inside the illustrated Harvard busway elevator.
    // Keep the inventory unchanged and omit it only from this drawing.
    if (kind === "rack" && id === 2356) return false;
    const d = Math.hypot(e * 0.1 - x, n * 0.1 - y);
    if (along && avenueIds.has(kind + id) && d < (kind === "signal" ? (mobile ? 390 : 610) : mobile ? 260 : 420))
      return false;
    return d < (kind === "signal" ? 670 : 430);
  });
  if (nearby.length) {
    const material = new T.MeshLambertMaterial();
    const fittings = new T.Group();
    fittings.name = "West circuit City fixtures";
    drawFurniture(fittings, nearby, x, y, { solid: { mat: material } }, { avenue: true, mobile });
    for (const m of fittings.children) m.name = m.name.replace(/^Mass Ave /, "West circuit ");
    poleSpans(fittings, nearby.filter(([kind]) => kind === "pole"), "West circuit");
    group.add(fittings);
  }
  const b = batches(group, x, y, mobile);
  corridor(b);
  buildings(b);
  b.finish();
}

// The west leg draws these street walls separately (walk/CIRCUIT-WEST.md).
// Only suppress automatic shop and house trim on the circuit's own copy.
// Match the snapshot row and building ID so a reused row keeps its styling.
const westFronts = new Map([
  [10877, "168-1"], [11578, "133-6"], [8758, "290-3"], [16996, "345-16"], [16653, "439-6"],
  [10841, "169-17"], [10795, "191-1"], [17016, "191-8"], [10541, "189-1"], [16803, "209-23"],
  [10288, "216-1"], [16991, "345-13"], [16990, "345-12"], [7213, "376-1"], [16980, "376-8"],
  [7093, "357-9"], [6705, "405-9"], [6626, "389-10"], [6312, "438-4"],
]);

export function fitWestBuilding(b, height = westHeight(b)) {
  const front = westFronts.has(b[4]) && westFronts.get(b[4]) === b[0];
  if (!height && !front) return b;
  const copy = Object.assign(b.slice(), b);
  if (height) copy[1] = height;
  if (front) {
    copy.business = undefined;
    copy.housing = false;
  }
  return copy;
}

// Retail wing at Cardullo’s has three floors in the façade photographs.
// Never override a detailed mesh or a different snapshot using the same row.
export function westHeight(b) {
  if (b[4] === 16996 && b[0] === "345-16" && !b[6]) return 43;
  if (!b[6] && b[1] === 162.7) {
    if (b[4] === 16652 && b[0] === "999-4978") return 25;
    if (b[4] === 16953 && b[0] === "439-1") return 43;
    if (b[4] === 16954 && b[0] === "439-5") return 47;
  }
  return null;
}

// Glazing, horizontal highlights, display clutter, transom and handles.
// The recess is painted behind projecting mullions so no geometry cuts the City wall.
function shop(f, w, label, paint, trim = iron, awning = false, top = 12, offset = 0) {
  const { box, sign, mobile } = f;
  const mid = offset + w / 2;
  const count = Math.max(2, Math.round(w / 5.9));
  const d = w / count,
    door = Math.floor((count - 1) * 0.5);
  box(mid, top / 2, 0.31, w, top, 0.58, trim);
  box(mid, 0.73, 0.68, w, 1.47, 0.29, paint);
  box(mid, top - 0.2, 0.76, w + 0.2, 0.39, 0.62, granite);
  for (let i = 0; i < count; i++) {
    const t = offset + (i + 0.5) * d,
      entry = i === door;
    const l = entry ? 0.47 : 1.64,
      h = top - 3.3 - l;
    box(t, l + h * 0.5, 0.63, d - 0.34, h, 0.07, entry ? 0x18272b : [0x27434b, 0x405257, 0x344c50][i % 3]);
    box(t, l + h * 0.77, 0.69, d - 0.34, h * 0.4, 0.05, [0x657d82, 0x567076, 0x455d64][i % 3]);
    box(t + 0.06, l + h * 0.72, 0.75, d - 0.43, 0.095, 0.09, 0xb6ad9b);
    if (entry) {
      box(t, 0.38, 1.18, d, 0.22, 1.95, granite);
      box(t + 0.3 * d, 3.5, 0.88, 0.13, 1.55, 0.24, bronze);
      box(t, 6.7, 0.74, 1.7, 0.56, 0.08, 0xdec89f);
    } else if (!mobile) {
      for (let j = -1; j < 2; j++) {
        const h = 0.65 + 0.41 * ((i + j + 4) % 3);
        box(
          t + j * d * 0.25,
          l + h * 0.5,
          0.71,
          d * 0.2,
          h,
          0.12,
          [0x72573d, 0xb79365, 0x354b43, 0x826653][(j + i + 4) % 4],
        );
      }
      box(t, l, 0.86, d - 0.1, 0.18, 0.5, granite);
    }
    box(t - d * 0.5 + 0.09, (top - 2.8) * 0.5, 0.81, 0.2, top - 2.8, 0.38, trim);
  }
  box(mid, top - 1.6, 0.86, w - 0.2, 2.35, 0.45, paint);
  sign(mid, top - 1.56, 1.12, w - 1, 2.09, label, paint, chalk, true);
  if (awning) {
    box(mid, top - 3.3, 2.12, w - 0.35, 0.13, 3.56, paint, 0.45);
    box(mid, top - 4.32, 3.71, w - 0.33, 0.53, 0.13, trim);
    if (!mobile)
      for (const i of [-1, 1])
        f.beam(
          [mid + i * (w / 2 - 0.32), top - 5.2, 0.82],
          [mid + i * (w / 2 - 0.32), top - 4.12, 3.74],
          0.09,
          iron,
        );
  }
}

// Row 10877. Two corner showroom faces and the curved blue pier.
// Inventory cars are illustrative blocks, set behind the mapped sidewalk.
function showroom({ edge }) {
  // Service island roofs are GIS outbuildings 2057 and 2305. Under
  // each mapped roof we suggest the dispensers and the coloured fascia.
  for (const [a, c, e, n, h, d, color] of [
    [-8227, 1882.7, -8243.6, 1854.8, 17.6, 22, 0xb44a2c],
    [-7858.6, 2668.6, -7862.2, 2632.5, 18.5, 55, 0x154e87],
  ]) {
    edge([a, c, e, n], ({ box }, w) => {
      box(w / 2, h - 0.91, -d / 2, w + 0.41, 2.1, d + 0.51, chalk);
      box(w / 2, h - 0.41, -d / 2, w + 0.47, 0.58, d + 0.6, color);
      for (const depth of d > 40 ? [-13, -42] : [-11]) {
        for (const i of [-1, 1]) {
          const t = w * 0.5 + i * w * 0.33;
          box(t, 0.36, depth, 5, 0.52, 5.7, granite);
          box(t, 3.18, depth, 3.3, 5.48, 3.8, chalk);
          box(t, 3.92, depth, 3.41, 2.2, 3.92, iron);
          box(t, 1.74, depth, 3.43, 1.88, 3.92, color);
          box(t, 6.05, depth, 3.74, 0.67, 4.18, color);
          for (const s of [-1, 1]) box(t + s * 2.74, 1.92, depth, 0.31, 3.52, 0.31, saffron);
        }
      }
    });
  }
  const blue = 0x1951a2;
  function face({ box, sign }, w) {
    box(w / 2, 8.5, 0.24, w, 17, 0.4, 0xe7e4da);
    box(w / 2, 5.3, 0.51, w - 0.5, 10.6, 0.23, blue);
    box(w / 2, 5.1, 0.69, w - 1.5, 9.55, 0.13, 0x294957);
    box(w / 2, 7.69, 0.79, w - 1.5, 4, 0.08, 0x68858e);
    for (let i = 1; i < 8; i++) box((w * i) / 8, 5.2, 0.83, 0.18, 10, 0.19, ink);
    box(w / 2, 10.9, 1, w, 0.7, 1.48, blue);
    sign(w / 2, 14.05, 0.54, w * 0.71, 4.55, "H O N D A", 0xe7e4da, blue);
  }
  edge([-8079.95, 2018.59, -8115.09, 2009.31], face);
  edge([-8091.75, 2063.27, -8079.95, 2018.59], (f, w) => {
    face(f, w);
    const { box, sign } = f;
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.36;
      box(2 + 4.7 * Math.sin(a), 10.8, -0.55 + 4.7 * Math.cos(a), 1.95, 21.6, 0.44, blue, 0, 0, a);
    }
    box(2, 16.42, 4.7, 4.72, 4.32, 0.7, chalk);
    sign(2, 16.44, 5.1, 4.4, 4.02, "H", blue);
    for (let i = 0; i < 5; i++) {
      const t = 5 + i * 8.35;
      const paint = [0x5e6c74, 0x802f27, 0xd0c9bd, 0x434447, 0xaaa9a1][i];
      box(t, 1.8, 21, 6, 2.4, 14, paint);
      box(t, 3.82, 21, 5.45, 1.95, 8.45, ink);
      box(t, 4.79, 21, 5.65, 0.27, 8.51, paint);
      box(t, 1.81, 28.13, 3.25, 0.87, 0.27, iron);
      for (const s of [-1, 1]) {
        box(t + s * 2.11, 2.13, 28.08, 1.52, 0.46, 0.17, 0xe5e1c6);
        for (const z of [16.13, 25.88]) box(t + s * 2.61, 1, z, 0.95, 1.79, 2.12, 0x191e20);
      }
    }
  });
  edge([-7825.03, 2979.32, -7836.37, 2868.95], (f, w) => {
    const { box } = f;
    for (let i = 0; i < 3; i++) shop(f, w / 3, "", 0x454741, 0x655548, false, 14, (i * w) / 3);
    box(w / 2, 14.65, 0.71, w + 0.6, 0.46, 1.7, chalk);
  });
}

// Row 11578. Low armory with a clerestory, recessed entry and flagstaffs.
function armory({ edge }) {
  edge([-7446.79, 2895.61, -7600.52, 2986.13], ({ box, beam, sign }, w) => {
    const c = w / 2;
    box(c, 7.56, 0.2, w, 15.12, 0.5, 0x834737);
    box(c, 15.19, 0.67, w + 0.8, 0.48, 1.85, steel);
    box(c, 0.86, 0.39, w, 1.73, 0.4, granite);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const a = c + s * (21.6 + 11.8 * i);
        box(a, 7.5, 0.59, 8, 4.57, 0.36, 0xaca694);
        box(a, 7.5, 0.8, 7.1, 3.92, 0.12, 0x57727b);
        box(a, 7.52, 0.95, 0.19, 4.03, 0.15, 0xdce1d7);
      }
      beam([c + s * 12, 8, 1.1], [c + s * 16, 22, 10], 0.21, steel);
      box(c + s * 10.6, 6.7, 1.2, 3.4, 13.4, 2.2, brick);
    }
    box(c, 6.5, 0.54, 19, 13, 0.3, ink);
    box(c, 13.41, 2.33, 23, 0.52, 5, steel);
    for (let j = -1.5; j <= 1.5; j++) {
      box(c + j * 3.77, 5.12, 0.81, 3.61, 9.04, 0.37, 0xb3b8b6);
      box(c + j * 3.77, 6.09, 1.06, 0.69, 3, 0.13, 0x42535a);
    }
    sign(c, 11.16, 0.83, 17, 1.87, "MASSACHUSETTS NATIONAL GUARD", ink, chalk, true);
    for (let i = 0; i < 5; i++) box(c, 0.28 + i * 0.3, 6.27 - i, 20, 0.3, 8, granite);
  });
}

// Row 8758. Paired seven-bay wings. The left wing carries seven blue canopies.
function commander({ edge }) {
  const blue = 0x194976,
    granite = 0xa9a093;
  edge([-2976.59, -233.18, -2982.46, -224.26], ({ box, disc, sign }, w) => {
    box(w / 2, 5.71, 0.37, w, 11.9, 1.43, iron);
    box(w / 2, 4.62, 1.15, 8.67, 8.57, 0.18, 0x151a1d);
    box(w / 2, 4.55, 1.38, 3.95, 7.98, 0.22, 0x384147);
    box(w / 2, 4.56, 1.61, 0.17, 8, 0.13, bronze);
    disc(w / 2, 9.35, 0.79, w + 0.4, 1.54, 0x283141);
    sign(w / 2, 11.96, 1.69, 8.99, 1.34, "SHERATON", 0x283141);
    sign(w / 2, 10.37, 1.72, 10.17, 1.56, "16 GARDEN ST", 0x283141);
  });
  function wing(left) {
    return (f, w) => {
      const { box, disc, sign, mobile } = f;
      box(w / 2, 37, 0.14, w, 74, 0.29, 0x89443c);
      box(w / 2, 7.58, 0.34, w, 15.15, 0.53, granite);
      for (const h of [1.15, 15, 25.5, 63.3, 71.8, 74])
        box(
          w / 2,
          h,
          0.71,
          w + 0.33,
          h === 71.8 ? 0.73 : 0.38,
          h === 71.8 ? 2.55 : 1.25,
          h === 25.5 ? bronze : chalk,
        );
      if (!mobile) for (let t = 0.8; t < w; t += 1.76) box(t, 71.1, 0.74, 0.75, 0.8, 1.38, 0xc9b49a);
      for (const [i, fraction] of [0.093, 0.27, 0.386, 0.5, 0.614, 0.73, 0.907].entries()) {
        const t = w * fraction;
        box(t, 6.21, 0.78, 3.76, 7.8, 0.36, 0x3a3934);
        disc(t, 10.11, 0.78, 3.76, 0.33, 0x3a3934);
        for (const dx of [-0.66, 0.66]) box(t + dx, 6.82, 1.03, 0.11, 8.88, 0.14, granite);
        for (const h of [5.3, 7.9, 10]) box(t, h, 1.02, 3.7, 0.13, 0.13, granite);
        if (left) {
          box(t, 11.37, 2.2, 5.13, 0.26, 4.43, 0x253b50, 0.82);
          box(t, 9.4, 3.66, 5.15, 0.88, 0.21, blue);
        }
        for (let floor = 0; floor < 6; floor++) {
          const h = 19.9 + floor * 9.49;
          box(t, h, 0.38, 3.73, 6.43, 0.29, 0xbdb2a2);
          box(t, h, 0.6, 3.2, 5.87, 0.2, (i + floor) % 4 === 2 ? 0x647d89 : 0x40515c);
          box(t, h, 0.77, 3.22, 0.17, 0.17, chalk);
          if (!mobile) {
            box(t, h, 0.75, 0.09, 5.85, 0.11, 0xafa996);
            box(t, h - 3.26, 0.54, 4, 0.22, 0.85, 0xc9b69e);
          }
          if ((i === 0 || i === 6) && (floor === 2 || floor === 4)) {
            box(t, h - 3.2, 1.96, 5.1, 0.26, 3.53, iron);
            box(t, h - 0.4, 3.62, 5.15, 0.14, 0.19, iron);
            for (let j = -3; j <= 3; j++) box(t + j * 0.8, h - 1.77, 3.62, 0.1, 2.85, 0.11, iron);
          }
        }
      }
      if (left) {
        box(w / 2, 23.74, 0.9, 26.43, 2.5, 0.64, chalk);
        sign(w / 2, 23.74, 1.25, 26.1, 2.16, "Sheraton Commander Hotel", blue, 0xfff6dc, true);
      } else {
        for (let i = -4; i <= 4; i++) {
          const a = i * 0.34;
          box(w / 2 + 4.5 * Math.sin(a), 8.8 + 3.7 * Math.cos(a), 5.6, 1.73, 0.3, 10.2, 0x27313c, 0, -a);
        }
        for (const s of [-1, 1]) box(w / 2 + s * 4.44, 4.77, 10.5, 0.21, 9, 0.21, iron);
      }
    };
  }
  edge([-2943.63, -295.78, -2975.62, -247.18], wing(true));
  edge([-2994.24, -217.89, -3025.71, -168.4], wing(false));
  edge([-3001.85, -263.82, -3020.12, -234.53], ({ box, sign }, w) => {
    box(w / 2, 8.8, 1, 16, 1.82, 17, 0x2f3842);
    for (const s of [-1, 1]) box(w / 2 + s * 7.65, 4.37, 8.95, 0.3, 8.66, 0.3, iron);
    sign(w / 2, 8.88, 9.55, 15.9, 1.56, "16 GARDEN ST", 0x2f3842);
  });
}

// The tower is on DeWolfe, west of the nave. The rose-window entrance is
// on Bow Street, so it must not be pasted on the Mt Auburn apse.
function paul({ edge }) {
  const clay = 0x984e36,
    sandstone = 0xc08964;
  const drum = [
    [-1047.36, -2446.59],
    [-1044.42, -2454.25],
    [-1036.71, -2457.92],
    [-1029, -2454.89],
    [-1025.5, -2447.51],
    [-1028.63, -2439.74],
    [-1035.95, -2436.26],
    [-1043.75, -2439],
  ];
  for (const [i, a] of drum.entries()) {
    edge([...a, ...drum[(i + 1) % 8]], ({ box, disc }, w) => {
      box(w / 2, 143, 0.22, w, 25, 0.53, clay);
      box(w / 2, 132, 0.58, w + 0.67, 1.13, 1.13, sandstone);
      box(w / 2, 154.86, 0.58, w + 0.67, 1.27, 1.35, sandstone);
      for (const t of [w * 0.29, w * 0.71]) {
        box(t, 142.6, 0.65, 2.64, 12.4, 0.43, ink);
        disc(t, 148.8, 0.65, 2.64, 0.43, ink);
      }
    });
  }
  const belfry = ({ box, disc, mobile }, w) => {
    const c = w / 2;
    box(c, 64, 0.14, w, 128, 0.34, clay);
    for (const s of [-1, 1]) box(c + s * (c - 0.82), 64, 0.45, 1.48, 128, 0.4, 0x874435);
    for (const h of [26, 65, 93.5, 119.2, 124.3, 127.9])
      box(c, h, 0.77, w + 1, 0.82, 1.66, h === 65 ? bronze : sandstone);
    for (const h of [10, 35, 50]) {
      box(c, h, 0.47, 1.4, 4.1, 0.26, 0x3d3530);
      box(c, h - 2.2, 0.7, 1.93, 0.34, 0.58, sandstone);
    }
    for (const [diam, d, col] of [
      [10, 0.55, 0x6c4836],
      [9.23, 0.76, sandstone],
      [8.1, 0.9, 0x323631],
    ])
      disc(c, 83, d, diam, 0.36, col);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      box(c + 3.42 * Math.sin(a), 83 + 3.42 * Math.cos(a), 1.13, 0.22, 0.69, 0.08, 0xebd190, 0, -a);
    }
    box(c + 0.6, 83.97, 1.31, 0.28, 2.41, 0.1, chalk, 0, -0.56);
    box(c - 1.12, 83.98, 1.4, 0.24, 3.03, 0.1, chalk, 0, 0.86);
    for (let i = -1; i <= 1; i++) {
      const a = c + 3.73 * i;
      for (const [diam, d, color] of [
        [3.8, 0.71, sandstone],
        [3.03, 0.96, ink],
      ]) {
        box(a, 104.6, d, diam, 16.8, 0.27, color);
        disc(a, 113, d, diam, 0.32, color);
      }
    }
    if (!mobile) for (let t = 0.53; t < w; t += 1.23) box(t, 122, 1.02, 0.55, 3.25, 1.33, sandstone);
  };
  edge([-1047.86, -2450.97, -1032.75, -2458.14], belfry);
  edge([-1040.44, -2435.36, -1047.86, -2450.97], belfry);
  edge([-1032.75, -2458.14, -1025.34, -2442.53], belfry);
  edge([-975.52, -2378.27, -1041.25, -2517.36], ({ box, disc }, w) => {
    box(w / 2, 12.52, 0.2, w, 25, 0.47, clay);
    box(w / 2, 1.77, 0.57, w, 3.54, 0.66, shell);
    box(w / 2, 24.81, 0.57, w, 0.86, 0.92, sandstone);
    for (let i = 0; i < 11; i++) {
      const a = (w * (i + 0.5)) / 11;
      if (a > 66 && a < 97) continue;
      for (const [width, depth, color] of [
        [5.88, 0.77, sandstone],
        [4.8, 0.96, 0x392f2d],
      ]) {
        box(a, 13, depth, width, 9, 0.17, color);
        disc(a, 17.5, depth, width, 0.17, color);
      }
      box(a, 13.4, 1.1, 0.23, 10, 0.14, sandstone);
    }
  });
  edge([-983.31, -2379.08, -1041.5, -2501.65], ({ box, disc }, w) => {
    box(w / 2, 47.2, 0.48, w, 36, 0.42, clay);
    box(w / 2, 64.44, 0.9, w, 0.84, 1.7, shell);
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 1]) {
        const t = (w * (i + 0.5)) / 8 + s * 1.86;
        box(t, 49.1, 0.88, 3, 10.9, 0.43, ink);
        disc(t, 54.55, 0.88, 3, 0.4, ink);
      }
  });
  for (const wall of [
    [-1070.97, -2503.25, -1041.25, -2517.36],
    [-1006.13, -2533.73, -977.59, -2547.28],
  ]) {
    edge(wall, ({ box, disc }, w) => {
      box(w / 2, 10, 0.28, w, 20, 0.57, clay);
      box(w / 2, 1.21, 0.71, w, 2.4, 0.68, shell);
      for (const t of [w * 0.31, w * 0.69]) {
        box(t, 11, 0.65, 2.72, 5, 0.41, 0x3e312b);
        disc(t, 13.5, 0.65, 2.72, 0.41, 0x3e312b);
      }
      box(w / 2, 20, 0.72, w, 0.74, 1.02, sandstone);
    });
  }
}

// Red canvas and the limestone surrounds of the three-storey Brattle wing.
function cardullos({ edge }) {
  function upper({ box }, w) {
    box(w / 2, 28.13, 0.48, w, 29.54, 0.62, 0x804639);
    for (const h of [14.9, 41.82, 42.77]) box(w / 2, h, 1.24, w + 0.2, h === 14.9 ? 1.86 : 0.58, 1.64, chalk);
    const count = Math.round(w / 8.2);
    for (let i = 0; i < count; i++)
      for (const h of [21.91, 34.12]) {
        const t = ((i + 0.5) * w) / count;
        box(t, h, 1, 5.44, 8.8, 0.42, 0xe0d5be);
        box(t, h, 1.31, 4.92, 8.06, 0.25, 0x40505a);
        box(t, h, 1.53, 4.97, 0.22, 0.17, 0xafa999);
        box(t, h + 4.5, 1.26, 6.05, 0.86, 0.84, chalk);
        box(t, h - 4.42, 1.26, 5.7, 0.48, 0.87, chalk);
      }
  }
  edge([-2076.6, -1639, -1991.5, -1620.2], (f, w) => {
    upper(f, w);
    shop(f, 27, "", 0xc4b298, iron, false, 14);
    shop(f, 37, "", 0x313636, iron, false, 14, 27);
    shop(f, w - 64, "", 0x974737, iron, false, 14, 64);
    for (const i of [-1, 1]) f.box(23 + 4 * i, 16.78, 1.58, 9.23, 0.85, 2.2, chalk, 0, -i * 0.42);
  });
  edge([-2104.5, -1649, -2075.8, -1642.7], (f, w) => {
    upper(f, w);
    shop(f, w, "Cardullo’s Gourmet Shoppe", 0xa32a40, iron, true, 14);
    f.sign(w / 2, 9.66, 3.86, w - 0.7, 0.85, "Food     Beer     Wine     Cheese     Gifts     Deli", ink);
  });
  edge([-2121.6, -1648.8, -2105.3, -1645.3], (f, w) => {
    upper(f, w);
    shop(f, w, "", 0xcbc0ad, bronze, false, 14);
  });
}

function buildings(b) {
  showroom(b);
  armory(b);
  commander(b);
  paul(b);
  cardullos(b);
  // Supplemental details for permit-matched storefronts. These positions
  // identify street walls, not measured lease lines. See the contemporary
  // inventory and limitations in walk/CIRCUIT-WEST.md.
  for (const [wall, label, finish, trim, canvas, h] of [
    [[-6020.5, 2102.48, -6063.32, 2131.57], "T A L U L L A", 0x263e42, iron, false, 11.5],
    [[-5923.71, 2050.63, -5964.04, 2075.4], "CONCORD AVENUE CAFE", 0x32564e, bronze, true, 13.4],
    [[-5854.3, 2009, -5870, 2020], "HOUSE OF CHANG", 0x792e26, bronze],
    [[-5337.92, 1746.97, -5296.61, 1721.1], "LA ROYAL", 0x4b423d, iron, false, 12.5],
    [[-5203.24, 1611.29, -5264.28, 1648.99], "HI-RISE BREAD COMPANY", 0x35423d, 0x45504b, true, 13.3],
    [[-5063.24, 1506.28, -5122.84, 1555.09], "SARAH’S MARKET & CAFE", 0x265448, iron, false, 14],
    [[-2201.8, -1664, -2187.7, -1663.4], "LOU’S", 0x343635, bronze],
    [[-2274.4, -1662.7, -2257.9, -1664.4], "FELIPE’S", 0x9e4029, bronze, true, 14.6],
    [[-2326, -1655, -2298, -1661.8], "BLUESTONE LANE", 0x2d4a5f, steel],
    [[-2194.28, -1722.32, -2242.73, -1732.86], "CAVA", 0x535045, iron, false, 13.8],
    [[-2132.16, -1707.58, -2189.13, -1719.78], "EL JEFE’S TAQUERIA", 0x88432b, iron, true, 14.1],
    [[-2076.51, -1693.81, -2126.93, -1705.6], "", 0x38362f, bronze, false, 14.3],
    [[-2290.75, -1748.04, -2307.95, -1753.1], "", 0x374c50, bronze],
    [[-2362.49, -1807.33, -2340.53, -1846.74], "", 0x1f5247, iron, true, 14],
    [[-2325.7, -1869.6, -2309.3, -1885.1], "99 MT AUBURN", 0x1d443f, iron],
    [[-2248.9, -1920.61, -2212.47, -1942.42], "sweetgreen", 0x23473a, bronze, false, 13.2],
    [[-2087.58, -2064.44, -2127.98, -2043.29], "", 0x683123, iron, true, 12.53],
    [[-2034.25, -2087.51, -2052.69, -2077.93], "DIG", 0x3a3831, bronze],
    [[-1651.21, -2194.22, -1605.88, -2208.83], "INSOMNIA COOKIES", 0x392e4f, iron],
    [[-1216, -2434, -1187, -2449], "DAEDALUS", 0x343b34, iron, true, 13.6],
  ])
    b.edge(wall, (f, w) => shop(f, w, label, finish, trim, canvas, h), 395);
  b.edge([-2150.95, -1971, -1979.51, -2059.76], (f, w) => {
    for (let i = 0; i < 5; i++)
      shop(
        f,
        w / 5,
        ["TASTY BURGER", "", "", "TENOCH", ""][i],
        i === 0 ? 0x9c3024 : 0x394448,
        iron,
        i === 0,
        13.78,
        (i * w) / 5,
      );
  });
  b.edge([-1281, -2404, -1216, -2434], (f, w) => {
    shop(f, w * 0.62, "THE SEA HAG", 0x2a4657, bronze, true, 13.8);
    shop(f, w * 0.38, "TOMMY’S", 0x823a30, iron, false, 12.52, w * 0.62);
  });
}

// Thin the parkland canopy well beyond normal street viewing distance.
export function westCanopy(flora, x, y, mobile = false) {
  for (const [e, n, d] of data.canopy) {
    const range = Math.hypot(e - x, n - y);
    if (range < (mobile ? 495 : 660)) flora.tree(e, -n, d, range > (mobile ? 135 : 234));
  }
}
