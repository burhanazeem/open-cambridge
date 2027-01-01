// Brick dormitories at the south end of the Radcliffe Quadrangle, now part of
// Cabot House. Roofs, dormers and chimneys stay as the City surveyed them.
import { arc, arched, offset, panel, stroke } from "./neighborhood-harvard-joinery.mjs";

const brick = 0x89534a, deepLine = 0x673a33, arch = 0x8c5145, stone = 0xcfc8b6, granite = 0xaaa396, seam = 0x857e73, white = 0xdedcd3;
const glass = 0x47545d, sash = 0xe2e0d7, gutter = 0x3b3937, slate = 0x737f7e, iron = 0x24282a, blue = 0x6f8094, membrane = 0xd5d5cf;

// Survey feet from the middle of each hall: s runs left to right as seen from
// the Quad, n runs out toward it. `lift` is the drawing's zero in the model.
export const halls = {
  9928: {
    center: [-3098.7, 1109.4], bearing: 327.8, ends: [-51.9, 52.2], inner: [-23.6, 23.8], front: 26.2, recess: 17.5, back: -26.05, rear: -23.05,
    eave: 35.6, vertices: 187, triangles: 245, title: "GRACE HOPKINSON ELIOT HALL",
    dormers: {
      front: [[-21.4, 15.2, 43.3, 44.9], [-11.6, 15.4, 43.3, 44.9], [0.3, 15.3, 43.3, 44.9], [12, 15.4, 43.3, 44.9], [21.6, 15.7, 43.3, 44.9]],
      back: [[-20.95, 20.6, 42.8, 44.9], [-11.65, 20.6, 42.8, 44.9], [0.5, 20.6, 42.8, 44.9], [12.2, 20.3, 42.8, 44.9], [21.8, 20.3, 42.8, 44.9]],
      left: [[7.05, 49.6, 43.1, 45.8], [-0.25, 49.3, 43.1, 45.8], [-7.45, 49.4, 43.1, 45.8]],
      right: [[-7.05, 49.5, 43, 45.1], [0.45, 48.6, 43, 45.1], [7.65, 49.4, 43, 45.1]],
    },
    chimneys: [[-15.4, 4.55, 3.4, 8, 53.5]], deck: [-37.8, 38.3, -8.9, 4.7, 48.4], clear: 5.6,
  },
  9823: {
    center: [-3270.6, 1001.9], bearing: 327.6, ends: [-52.1, 51.8], inner: [-24, 24.1], front: 26.2, recess: 15.5, back: -25.9, rear: -22.2,
    eave: 36.6, vertices: 232, triangles: 316, dentils: true,
    dormers: {
      front: [[-21.65, 12.95, 43.8, 46.4], [-12.05, 13.1, 43.7, 46.1], [0.45, 13.5, 43.7, 46.1], [12.6, 13.6, 43.7, 46.1], [21.4, 13.7, 43.7, 46.1]],
      back: [[-12.05, 19.7, 43.5, 45.6], [0.2, 19.7, 43.5, 45.5, true], [12.7, 19.7, 43.5, 45.6]],
      left: [[3.6, 49.8, 44.1, 46.1], [-3.5, 49.3, 44.1, 46.1]],
      right: [[4.3, 49.3, 43.5, 46.2], [-3.3, 49.2, 43.5, 46.2]],
    },
    chimneys: [[-48.8, 10.45, 3.4, 5.7, 51.3], [-48.6, -11.3, 3.4, 6.4, 51.3], [-17.25, -18.9, 3.5, 5, 51.3], [18.05, -17.5, 3.4, 4.2, 51.3], [48.5, 10.9, 3.7, 6.3, 51.3], [48.4, -9.7, 3.7, 6, 51.3]],
    deck: [-37.8, 38.1, -8.5, 1.6, 47.7], clear: 7.7,
  },
};

const common = {
  kind: "brick", tone: brick, floors: 3, use: "residential", replacesPilot: true, blank: true, entry: false, upper: true, section: true,
  screenFinish: true, minH: 3, minW: 1.5, roof: slate, displayShape: finish,
};
export const cabot = {
  9928: {
    ...common, id: "206-17", name: "Grace Hopkinson Eliot Hall", bearing: 327.8, frontWidth: 28.3,
    sourceDate: "2010-04-14", sourcePeak: 53.478, sourceHeight: 54,
    shapeNote: "The City model's block-shaped terrace is redrawn with its parapet and steps, following a photograph.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 14 February 2010",
      url: "https://commons.wikimedia.org/wiki/File:Grace_Hopkinson_Eliot_Hall,_Radcliffe_Quadrangle,_51_Shepard_Street,_Cambridge,_MA_-_IMG_4449.JPG",
    },
    exteriorNote: "A photograph guides the side facing the Quad. The Shepard Street side follows its twin, Bertram Hall, and the ends are estimated.",
  },
  9823: {
    ...common, id: "206-18", name: "Bertram Hall", bearing: 327.6, frontWidth: 27.7,
    sourceDate: "2010-04-14", sourcePeak: 51.338, sourceHeight: 51.6,
    shapeNote: "The City model's block-shaped terrace and porch are redrawn, following photographs of the hall and its twin.",
    exteriorSource: {
      label: "Wikimedia Commons · Daderot, 14 February 2010",
      url: "https://commons.wikimedia.org/wiki/File:Bertram_Hall,_Radcliffe_Quadrangle,_53_Shepard_Street,_Cambridge,_MA_-_pano.jpg",
    },
    exteriorNote: "A photograph guides the Shepard Street side. The side facing the Quad follows its twin, Eliot Hall, and the ends are estimated.",
  },
};

const frameOf = (hall) => {
  const t = ((hall.bearing - 90) * Math.PI) / 180, S = [Math.sin(t), Math.cos(t)];
  return { S, E: [S[1], -S[0]] };
};
// Drop the model's plain terrace and porch, which are drawn below. Other surveys pass through.
function finish(shape, { base }) {
  const count = shape.vertices.length / 3, hall = Object.values(halls).find((h) => h.vertices === count && h.triangles === shape.index.length / 3);
  if (!hall) return shape;
  const index = [];
  for (let i = 0; i < shape.index.length; i += 3) {
    const at = [0, 1, 2].map((k) => shape.index[i + k]);
    if (Math.max(...at.map((k) => shape.vertices[3 * k + 2] - base)) < hall.clear) continue;
    index.push(...at);
  }
  return { ...shape, index: Uint32Array.from(index), triangles: index.length / 3 };
}

const far = (f) => f.dist > (f.mobile ? 180 : 330);
const near = (f) => f.dist < (f.mobile ? 80 : 170);
function wall(f, p, hall, from, to) {
  const { S, E } = frameOf(hall), spot = ([s, n]) => {
    const x = hall.center[0] + s * S[0] + n * E[0] - f.X, y = hall.center[1] + s * S[1] + n * E[1] - f.Y;
    return [x * f.u + y * f.v, x * f.v - y * f.u];
  };
  const [x, z] = spot(from), [X, Z] = spot(to), pen = offset(p, x, 0, z, Math.atan2(z - Z, X - x));
  pen.w = Math.hypot(X - x, Z - z);
  return pen;
}

const floors = [{ y: 6.8, h: 7.4 }, { y: 19.6, h: 5.1 }, { y: 29.3, h: 3.9 }];

// Double-hung sash, six panes over six, between stone sill and lintel.
function sashes(f, pen, x, y, w, h) {
  if (!near(f)) return panel(pen, x, y, 0.1, w, h, far(f) ? glass : 0x5c6870);
  panel(pen, x, y, 0.08, w, h, sash);
  pen.glass(x, y + 0.2, 0.12, w - 0.45, h - 0.4);
  panel(pen, x, y + h / 2 - 0.1, 0.18, w - 0.3, 0.2, sash);
  if (f.mobile) return;
  for (const s of w > 2.4 ? [-1, 1] : [0]) panel(pen, x + (s * w) / 6.6, y + 0.2, 0.16, 0.08, h - 0.4, sash);
  for (const k of [0.25, 0.75]) panel(pen, x, y + h * k, 0.16, w - 0.45, 0.08, sash);
}

function stones(f, pen, x, y, w, h, top) {
  if (far(f)) return;
  pen.box(x, y - 0.65, 0.12, w + 1, 0.65, 0.35, stone);
  // Splayed lintel with a stepped key, plain on the top floor.
  pen.form([[x - w / 2 - 0.1, y + h], [x + w / 2 + 0.1, y + h], [x + w / 2 + 0.75, y + h + 1.05], [x - w / 2 - 0.75, y + h + 1.05]], 0.09, stone);
  if (!top) pen.box(x, y + h, 0.1, 1, 1.5, 0.3, stone);
  if (!top && near(f)) pen.box(x, y + h + 1, 0.08, 2.2, 0.25, 0.22, stone);
}

function bay(f, pen, x, { w = 3.8, door = false, grille = false, plain = false } = {}) {
  const { y, h } = floors[0], r = w / 2 + 0.55, spring = y + h + 0.6;
  // Shallow brick arch around the ground-floor opening.
  if (!far(f) && !plain) {
    arched(pen, x, spring, 0.03, r, 1.85, y - 0.6, deepLine);
    for (let i = 0, n = near(f) ? 11 : 1; i < n; i++) {
      const a = (Math.PI * i) / n + (n > 1 ? 0.015 : 0), b = (Math.PI * (i + 1)) / n - (n > 1 ? 0.015 : 0), k = n > 1 ? 2 : 14;
      pen.form([...arc(x, spring, r + 0.65, 2.5, k, a, b), ...arc(x, spring, r, 1.85, k, b, a)], 0.05, arch);
    }
    pen.box(x, spring + 1.75, 0.1, 0.75, 1.3, 0.3, stone);
  }
  if (door) {
    pen.box(x, 4.4, 0.05, w, y + h - 4.4, 0.16, blue);
    panel(pen, x, 11.6, 0.15, w - 0.9, 2.1, glass);
    for (const s of [-1, 1]) panel(pen, x + s * 0.55, 8, 0.15, 0.95, 2.9, glass);
    if (near(f)) { panel(pen, x, 5, 0.15, w - 1.1, 2, 0x5d6d80); pen.box(x + 1, 7.6, 0.3, 0.14, 0.6, 0.3, 0xb8b6aa); }
    if (!far(f)) pen.form([[x - w / 2 - 0.1, y + h], [x + w / 2 + 0.1, y + h], [x + w / 2 + 0.75, y + h + 1.05], [x - w / 2 - 0.75, y + h + 1.05]], 0.09, stone);
  } else {
    sashes(f, pen, x, y, w, h);
    stones(f, pen, x, y, w, h, false);
    if (grille && near(f)) for (let i = -4; i <= 4; i++) pen.box(x + i * 0.4, y + 0.1, 0.32, 0.07, 4.4 + (i % 2 ? 0 : 0.5), 0.07, white);
  }
}
const upper = (f, pen, x, w = 3.8) => { for (const i of [1, 2]) { sashes(f, pen, x, floors[i].y, w, floors[i].h); stones(f, pen, x, floors[i].y, w, floors[i].h, i === 2); } };

// Granite basement, frieze, cornice and gutter along one wall.
function dress(f, pen, hall, { base = true, trim = 0 } = {}) {
  const x = pen.w / 2, w = pen.w + trim;
  if (base) {
    pen.box(x, -1.5, 0.14, w + 0.3, 5.9, 0.36, granite);
    pen.box(x, 4.4, 0.18, w + 0.4, 0.5, 0.5, stone);
    if (near(f)) {
      for (const y of [0.5, 1.9, 3.2]) panel(pen, x, y, 0.33, w + 0.3, 0.08, seam);
      for (let i = 0, n = Math.floor(pen.w / 2.9); i < n; i++) for (const k of [0, 1]) panel(pen, (pen.w * (i + (k ? 0.5 : 0.98))) / n, k ? 0.58 : 1.98, 0.33, 0.08, k ? 1.32 : 1.22, seam);
    }
  }
  pen.box(x, hall.eave - 2, 0.1, w + 0.2, 1.25, 0.32, white);
  pen.box(x, hall.eave - 0.8, 0.4, w + 0.8, 0.45, 0.95, white);
  pen.box(x, hall.eave - 0.35, 0.65, w + 1.3, 0.5, 1.45, gutter);
  if (hall.dentils && near(f)) for (let i = 0, n = Math.round(pen.w / 1.25); i < n; i++) pen.box((pen.w * (i + 0.5)) / n, hall.eave - 1.15, 0.4, 0.5, 0.4, 0.6, white);
}

function dormer(f, pen, x, y, peak, eave, round = false) {
  const w = 6.3;
  // Slate cheeks, seen from both sides.
  if (!far(f)) for (const s of [-1, 1]) {
    const at = x + s * 3.42, cheek = [[at, y, 0], [at, eave, 0], [at, eave, -5.6], [at, y + 0.4, -0.4]];
    pen.form(s > 0 ? cheek.toReversed() : cheek, 0, 0x5f6b6a, "side");
    pen.form(s > 0 ? cheek : cheek.toReversed(), 0, 0x5f6b6a, "side");
  }
  panel(pen, x, y, 0.06, w, eave - y, white);
  if (near(f)) sashes(f, offset(pen, 0, 0, 0.06), x, y + 0.7, 2.9, eave - y - 1.1);
  else panel(pen, x, y + 0.7, 0.12, 2.9, eave - y - 1.1, glass);
  const gable = round ? arc(x, eave, w / 2 + 0.35, peak - eave + 0.25, 10) : [[x + w / 2 + 0.35, eave], [x, peak + 0.25], [x - w / 2 - 0.35, eave]];
  pen.form(gable, 0.08, white);
  if (far(f)) return;
  for (const s of [-1, 1]) {
    if (!round) stroke(pen, x + s * (w / 2 + 0.45), eave + 0.05, x, peak + 0.4, 0.3, 0.38, sash);
    pen.box(x + s * (w / 2 - 0.45), y, 0.12, 0.8, eave - y, 0.25, sash);
  }
  pen.box(x, eave - 0.2, 0.2, w + 0.9, 0.35, 0.5, sash);
  if (round) pen.form([...arc(x, eave, w / 2 + 0.6, peak - eave + 0.6, 12), ...arc(x, eave, w / 2 + 0.2, peak - eave + 0.2, 12).reverse()], 0.3, sash);
}

function quad(f, p, hall) {
  const { ends: [l, r], inner: [a, b], front, recess } = hall;
  for (const [from, to] of [[l, a], [b, r]]) {
    const pen = wall(f, p, hall, [from, front], [to, front]);
    dress(f, pen, hall, { trim: 0.4 });
    for (const s of [-1, 1]) {
      const x = pen.w / 2 + s * 6.2;
      bay(f, pen, x, { w: 4 });
      upper(f, pen, x);
      if (near(f)) { panel(pen, x, 1.6, 0.36, 4.2, 1.9, stone); panel(pen, x, 1.85, 0.38, 3.6, 1.4, 0x2c3337); }
    }
  }
  // The wings' short returns beside the terrace.
  for (const [from, to] of [[[a, front], [a, recess]], [[b, recess], [b, front]]]) {
    const pen = wall(f, p, hall, from, to);
    dress(f, pen, hall, { base: false });
    bay(f, pen, pen.w / 2, { w: 2.9 });
    upper(f, pen, pen.w / 2, 2.9);
  }
  const pen = wall(f, p, hall, [a, recess], [b, recess]), mid = pen.w / 2;
  dress(f, pen, hall, { base: false });
  for (const s of [-1, 1]) {
    bay(f, pen, mid + s * 19, { w: 3.5, door: true });
    bay(f, pen, mid + s * 10.8, { grille: true });
    for (const x of [19, 10.8]) upper(f, pen, mid + s * x, 3.5);
  }
  // French doors, triple windows and the name between them.
  arched(pen, mid, 14.8, 0.03, 3.1, 2.6, 4.4, deepLine);
  if (!far(f)) for (let i = 0; i < 13; i++) {
    const s = (Math.PI * i) / 13 + 0.012, e = (Math.PI * (i + 1)) / 13 - 0.012;
    pen.form([...arc(mid, 14.8, 3.8, 3.3, 2, s, e), ...arc(mid, 14.8, 3.1, 2.6, 2, e, s)], 0.05, arch);
  }
  panel(pen, mid, 4.6, 0.1, 4.7, 9.6, sash);
  for (const s of [-1, 1]) {
    if (near(f)) pen.glass(mid + s * 1.12, 5.4, 0.14, 1.6, 8.3); else panel(pen, mid + s * 1.12, 5.4, 0.14, 1.6, 8.3, glass);
    if (near(f)) for (const y of [7.1, 8.8, 10.5, 12.1]) panel(pen, mid + s * 1.12, y, 0.19, 1.6, 0.1, sash);
  }
  if (!far(f)) {
    pen.form([[mid - 2.5, 14.2], [mid + 2.5, 14.2], [mid + 3.2, 15.3], [mid - 3.2, 15.3]], 0.12, stone);
    pen.box(mid, 14.2, 0.12, 1.1, 1.7, 0.3, stone);
    pen.box(mid, 17.3, 0.1, 0.8, 1.35, 0.3, stone);
  }
  for (const i of [1, 2]) for (const [d, w] of [[-3.75, 1.7], [0, 3.1], [3.75, 1.7]]) {
    const { y, h } = floors[i];
    sashes(f, pen, mid + d, y, w, h);
    stones(f, pen, mid + d, y, w - (d ? 0.4 : 0), h, i === 2);
  }
  if (!far(f)) for (const i of [1, 2]) pen.box(mid, floors[i].y - 0.65, 0.14, 10.6, 0.65, 0.4, stone);
  pen.box(mid, 26.55, 0.1, 11.2, 1.75, 0.35, stone);
  if (near(f) && hall.title) pen.sign(mid, 26.85, 0.31, 10.3, 1.1, hall.title, null, 0x4d483d, 0, 0, 0);
  for (const s of near(f) ? [-1, 1] : []) {
    const x = mid + s * 5.6;
    pen.box(x, 12.2, 0.7, 1, 1.9, 1, 0x3a4144);
    pen.box(x, 12.45, 0.7, 1.05, 1.3, 1.05, 0x9a937c);
    for (const [y, k] of [[14.1, 1.25], [14.35, 0.7], [11.95, 0.7]]) pen.box(x, y, 0.7, k, 0.25, k, iron);
    pen.box(x, 13, 0.15, 0.3, 0.5, 0.7, iron);
  }
  if (!far(f)) for (const x of [0.7, pen.w - 0.7]) { pen.box(x, 5, 0.3, 0.4, hall.eave - 7.2, 0.4, 0x54584f); pen.box(x, hall.eave - 3.2, 0.35, 0.9, 1, 0.65, 0x54584f); }
}

// Raised terrace between the wings, its brick parapet and the steps.
function terrace(f, p, hall) {
  const { inner: [a, b], front, recess } = hall, pen = wall(f, p, hall, [a, front], [b, front]), mid = pen.w / 2, reach = front - recess;
  pen.box(mid, -1.5, -reach / 2, pen.w - 0.1, 5.9, reach, granite);
  for (const s of [-1, 1]) {
    const w = mid - 6, x = mid + s * (6 + w / 2);
    pen.box(x, -1.5, 0.05, w, 5.6, 0.7, granite);
    pen.box(x, 4.1, 0.05, w + 0.1, 0.45, 0.95, stone);
    pen.box(x, 4.5, 0, w - 0.1, 1.45, 0.7, brick);
    pen.box(x, 5.95, 0, w + 0.1, 0.45, 1, stone);
    if (far(f)) continue;
    for (const d of [-w / 2 + 0.5, 0, w / 2 - 0.5]) pen.box(x + d, 4.5, 0.05, 1, 1.45, 0.85, brick);
    if (!near(f)) continue;
    for (const y of [0.5, 1.9, 3.2]) panel(pen, x, y, 0.42, w, 0.08, seam);
    for (let i = 0; i < 6; i++) for (const k of [0, 1]) panel(pen, x - w / 2 + (w * (i + (k ? 0.5 : 0.96))) / 6, k ? 0.58 : 1.98, 0.42, 0.08, k ? 1.32 : 1.22, seam);
  }
  for (let i = 0; i < 9; i++) pen.box(mid, -1, 0.7 + i * 1.02, 11.8, 5.4 - (i + 1) * 0.52, 1.06, i % 2 ? granite : 0xb5aea1);
  if (!near(f)) return;
  for (const x of [mid - 5.4, mid + 5.4]) {
    for (const [z, y] of [[0.2, 4.4], [4.8, 1.9], [9.4, -0.4]]) pen.box(x, y, z, 0.13, 3.1, 0.13, iron);
    for (const d of [-0.06, 0.06]) pen.form([[x + d, 7.3, 0.2], [x + d, 2.55, 9.4], [x + d, 2.7, 9.4], [x + d, 7.45, 0.2]], 0, iron, "side");
  }
}

function others(f, p, hall) {
  const { ends: [l, r], inner: [a, b], front, back, rear } = hall;
  for (const [from, to] of [[[l, back], [l, front]], [[r, front], [r, back]]]) {
    const pen = wall(f, p, hall, from, to);
    dress(f, pen, hall, { trim: 0.4 });
    for (const x of [6.5, 16.3, pen.w - 16.3, pen.w - 6.5]) { bay(f, pen, x); upper(f, pen, x); }
    upper(f, pen, pen.w / 2, 3);
    bay(f, pen, pen.w / 2, { w: 3 });
  }
  for (const [from, to] of [[r, b], [a, l]]) {
    const pen = wall(f, p, hall, [from, back], [to, back]);
    dress(f, pen, hall, { trim: 0.4 });
    for (const s of [-1, 1]) { bay(f, pen, pen.w / 2 + s * 6.2, { w: 4 }); upper(f, pen, pen.w / 2 + s * 6.2); }
  }
  for (const [from, to] of [[[b, back], [b, rear]], [[a, rear], [a, back]]]) dress(f, wall(f, p, hall, from, to), hall);
  const pen = wall(f, p, hall, [b, rear], [a, rear]), mid = pen.w / 2;
  dress(f, pen, hall);
  for (const s of [-1, 1]) for (const x of [19.4, 11.6]) { bay(f, pen, mid + s * x, { plain: true }); upper(f, pen, mid + s * x); }
  street(f, pen, mid);
}

// Shepard Street entrance: a columned porch, its balcony, and an arched window
// between two small lights under one wide brick arch.
function street(f, pen, mid) {
  const deep = 6.2, floor = 3.6, top = 15.2;
  pen.box(mid, -1.5, deep / 2, 14.4, floor + 1.5, deep, granite);
  for (let i = 0; i < 6; i++) pen.box(mid, -1, deep + 0.5 + i, 6.2, floor + 0.98 - (i + 1) * 0.56, 1.04, i % 2 ? granite : 0xb5aea1);
  for (const s of [-1, 1]) pen.box(mid + s * 5.2, -1.5, deep + 0.7, 4.1, floor + 1.5, 1.7, granite);
  pen.box(mid, 13.1, deep / 2, 14, 1.35, deep, white);
  pen.box(mid, 14.45, deep / 2 + 0.3, 15.4, 0.75, deep + 0.7, white);
  if (!far(f)) pen.box(mid, 14.95, deep / 2 + 0.35, 15.8, 0.25, deep + 0.9, 0x5a5650);
  for (const s of [-1, 1]) for (const [x, z] of [[6.4, deep - 0.7], [3.6, deep - 0.7], [6.4, 0.8]]) {
    if (far(f)) { pen.box(mid + s * x, floor, z, 0.95, 13.1 - floor, 0.95, white); continue; }
    pen.box(mid + s * x, floor, z, 1.35, 0.3, 1.35, white);
    pen.column(mid + s * x, floor + 0.3, z, 1.02, 13.1 - floor - 0.75, white);
    pen.box(mid + s * x, 12.65, z, 1.35, 0.45, 1.35, white);
  }
  pen.box(mid, floor, 0.1, 5, 8.2, 0.25, white);
  pen.box(mid, floor, 0.18, 3.7, 7.2, 0.25, blue);
  for (const s of [-1, 1]) panel(pen, mid + s * 4.7, 6.2, 0.1, 1.5, 6, glass);
  if (near(f)) for (const s of [-1, 1]) for (const [y, h] of [[4, 2.1], [6.6, 2.2], [9.2, 1.1]]) panel(pen, mid + s * 0.85, y, 0.32, 1.3, h, 0x62738a);
  // Balcony.
  for (const x of [-6.6, -3.5, 3.5, 6.6]) pen.box(mid + x, top, deep - 0.5, 0.65, 3.1, 0.65, white);
  pen.box(mid, top + 2.7, deep - 0.5, 13.8, 0.35, 0.55, white);
  pen.box(mid, top + 0.25, deep - 0.5, 13.4, 0.3, 0.45, white);
  for (const s of [-1, 1]) { pen.box(mid + s * 6.6, top + 2.7, deep / 2, 0.55, 0.35, deep, white); pen.box(mid + s * 6.6, top + 0.25, deep / 2, 0.45, 0.3, deep, white); }
  if (near(f)) {
    for (let i = 0; i < 25; i++) pen.box(mid - 6.2 + (12.4 * i) / 24, top + 0.5, deep - 0.5, 0.2, 2.25, 0.2, white);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pen.box(mid + s * 6.6, top + 0.5, 0.5 + i * 0.6, 0.2, 2.25, 0.2, white);
  }
  // Upper windows.
  for (const [d, w] of [[-3.75, 1.7], [0, 3.6], [3.75, 1.7]]) { sashes(f, pen, mid + d, floors[2].y, w, floors[2].h); stones(f, pen, mid + d, floors[2].y, w - (d ? 0.4 : 0), floors[2].h, true); }
  arched(pen, mid, 22.6, 0.12, 2.1, 2.3, 16.2, sash);
  arched(pen, mid, 22.6, 0.16, 1.75, 1.95, 16.4, glass);
  for (const s of [-1, 1]) { panel(pen, mid + s * 4.4, 16.2, 0.1, 2, 5.7, sash); panel(pen, mid + s * 4.4, 16.4, 0.14, 1.5, 5.2, glass); }
  if (far(f)) return;
  pen.box(mid, floors[2].y - 0.65, 0.14, 11.4, 0.65, 0.4, stone);
  for (const s of [-1, 1]) pen.box(mid + s * 4.35, 21.95, 0.1, 4.4, 0.8, 0.32, stone);
  pen.box(mid, 25, 0.12, 1.1, 1.6, 0.35, stone);
  const n = near(f) ? 21 : 1;
  for (let i = 0; i < n; i++) {
    const g = n > 1 ? 0.01 : 0, a = (Math.PI * i) / n + g, b = (Math.PI * (i + 1)) / n - g, k = n > 1 ? 2 : 16;
    pen.form([...arc(mid, 25.3, 7.4, 3.5, k, a, b), ...arc(mid, 25.3, 6.6, 2.75, k, b, a)], 0.06, arch);
  }
  for (const s of [-1, 1]) panel(pen, mid + s * 6.6, 16, 0.05, 0.2, 9.3, deepLine);
  if (!near(f)) return;
  for (const [x, w] of [[-0.6, 0.09], [0.6, 0.09]]) panel(pen, mid + x, 16.4, 0.2, w, 6.6, sash);
  for (const y of [18.3, 20.2, 22.3]) panel(pen, mid, y, 0.2, 3.5, 0.12, sash);
  for (const a of [0.3, 0.5, 0.7]) stroke(pen, mid, 22.5, mid + 1.75 * Math.cos(a * Math.PI), 22.6 + 1.95 * Math.sin(a * Math.PI), 0.2, 0.1, sash);
  for (const s of [-1, 1]) for (const y of [18.2, 20]) panel(pen, mid + s * 4.4, y, 0.18, 1.5, 0.1, sash);
}

function roofline(f, p, hall) {
  const { dormers } = hall;
  for (const [s, n, eave, peak] of dormers.front) dormer(f, wall(f, p, hall, [s, n], [s + 1, n]), 0, 37.9, peak, eave);
  for (const [s, n, eave, peak, round] of dormers.back) dormer(f, wall(f, p, hall, [s, -n], [s - 1, -n]), 0, 37.9, peak, eave, round);
  for (const [n, s, eave, peak] of dormers.left) dormer(f, wall(f, p, hall, [-s, n], [-s, n + 1]), 0, 37.9, peak, eave);
  for (const [n, s, eave, peak] of dormers.right) dormer(f, wall(f, p, hall, [s, n], [s, n - 1]), 0, 37.9, peak, eave);
  for (const [s, n, w, d, top] of hall.chimneys) {
    const pen = wall(f, p, hall, [s, n], [s + 1, n]);
    pen.box(0, top - 1.4, 0, w + 0.5, 0.5, d + 0.5, deepLine);
    pen.box(0, top - 0.9, 0, w + 0.9, 0.9, d + 0.9, brick);
    pen.box(0, top, 0, w - 0.8, 0.12, d - 0.8, 0x302b29);
  }
  const [a, b, c, d, y] = hall.deck, pen = wall(f, p, hall, [a, (c + d) / 2], [b, (c + d) / 2]);
  pen.box(pen.w / 2, y - 0.1, 0, pen.w - 0.4, 0.28, d - c - 0.4, membrane);
}

export function drawCabot(f, p) {
  const hall = halls[f.row];
  if (!hall) return false;
  if (!f.front) return true;
  quad(f, p, hall);
  terrace(f, p, hall);
  others(f, p, hall);
  roofline(f, p, hall);
  return true;
}
