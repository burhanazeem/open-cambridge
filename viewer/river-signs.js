// Original vector artwork for the design panel codes on TR-1.05. Each cell
// is a square in the atlas, scaled to the physical panel on its own post.
import * as T from "three";

const cream = "#fffef3",
  green = "#07513e",
  ink = "#17232c",
  red = "#bd2425",
  yellow = "#ffcd23";
const codes = [
  "River",
  "Pleasant",
  "Kinnaird",
  "Cottage",
  "William",
  "stop",
  "oneWay",
  "oneLeft",
  "cross",
  "pointer",
  "limit",
  "enter",
  "parking",
  "permit",
  "lane",
  "busStop",
  "BUS",
  "ONLY",
  "bike",
  "right",
  "noLeft",
  "yield",
  "arrow",
  "aluminum",
  "stopBack",
];
const size = 320,
  columns = 5,
  rows = Math.ceil(codes.length / columns);
let artwork;

function draw(ctx, code) {
  const g = ctx;
  function line(points, color, w, closed = false) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    if (closed) g.closePath();
    if (!w) {
      g.fillStyle = color;
      g.fill();
    } else {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.stroke();
    }
  }
  function circle(x, y, r, color, w = 0) {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = color;
      g.stroke();
    } else {
      g.fillStyle = color;
      g.fill();
    }
  }
  function text(str, y, h, col = ink, width = 88, x = 50) {
    g.fillStyle = col;
    g.font = "bold " + h + "px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(str, x, y, width);
  }
  function panel(fill = cream, border = ink, r = 5) {
    g.beginPath();
    g.roundRect(1, 1, 98, 98, r);
    g.fillStyle = fill;
    g.fill();
    g.beginPath();
    g.roundRect(4, 4, 92, 92, r * 0.7);
    g.strokeStyle = border;
    g.lineWidth = 2;
    g.stroke();
  }
  function walker(x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.lineCap = "round";
    circle(0, -19, 5, ink);
    line(
      [
        [-2, -10],
        [-9, -1],
        [-16, 3],
      ],
      ink,
      4,
    );
    line(
      [
        [1, -11],
        [11, -6],
        [12, 3],
      ],
      ink,
      4,
    );
    line(
      [
        [0, -10],
        [1, 2],
      ],
      ink,
      9,
    );
    line(
      [
        [2, 2],
        [-4, 9],
        [-14, 18],
      ],
      ink,
      5,
    );
    line(
      [
        [2, 2],
        [9, 9],
        [12, 20],
      ],
      ink,
      5,
    );
    g.restore();
  }
  if (codes.indexOf(code) < 5) {
    panel(green, cream, 7);
    g.save();
    g.scale(1, 3.1);
    text(code, 16.7, 21, cream, 63, 39);
    text("St", 16.5, 16, cream, 16, 82);
    g.restore();
    for (const x of [6, 94]) circle(x, 50, 1.25, "#b8c7bf");
  } else if (code === "stop" || code === "stopBack") {
    for (const r of [51, 47]) {
      const pts = Array.from({ length: 8 }, (_, i) => [
        50 + Math.cos((Math.PI * (i + 0.5)) / 4) * r,
        50 + Math.sin((Math.PI * (i + 0.5)) / 4) * r,
      ]);
      line(pts, code === "stopBack" ? "#a2acac" : r === 51 ? red : cream, r === 51 ? 0 : 2.8, true);
    }
    if (code === "stop") text("STOP", 52, 32, cream, 82);
  } else if (code === "oneWay" || code === "oneLeft") {
    panel(ink, cream, 5);
    if (code === "oneLeft") {
      g.translate(100, 0);
      g.scale(-1, 1);
    }
    line(
      [
        [7, 24],
        [73, 24],
        [73, 10],
        [95, 50],
        [73, 90],
        [73, 76],
        [7, 76],
      ],
      cream,
    );
    if (code === "oneLeft") {
      g.translate(100, 0);
      g.scale(-1, 1);
    }
    g.scale(1, 2.4);
    text("ONE WAY", 21.5, 16, ink, 64, code === "oneLeft" ? 59 : 41);
  } else if (code === "cross") {
    const pts = [
      [50, 1],
      [99, 50],
      [50, 99],
      [1, 50],
    ];
    line(pts, yellow);
    line(
      [
        [50, 4],
        [96, 50],
        [50, 96],
        [4, 50],
      ],
      ink,
      2,
      true,
    );
    walker(51, 52, 1.25);
  } else if (code === "pointer") {
    panel(yellow);
    line(
      [
        [21, 16],
        [34, 12],
        [68, 60],
        [68, 33],
        [80, 33],
        [80, 87],
        [41, 87],
        [41, 71],
        [58, 71],
      ],
      ink,
    );
  } else if (code === "limit") {
    panel();
    text("SPEED", 19, 20);
    text("LIMIT", 37, 19);
    text("25", 71, 52);
  } else if (code === "enter") {
    panel();
    circle(50, 50, 45, red);
    text("DO NOT", 33, 18, cream, 77);
    g.fillStyle = cream;
    g.fillRect(12, 44, 76, 13);
    text("ENTER", 69, 17, cream, 70);
  } else if (code === "parking") {
    panel(cream, red);
    g.fillStyle = red;
    g.fillRect(4, 4, 92, 18);
    text("TOW ZONE", 14, 15, cream);
    text("NO", 37, 26, red);
    text("STOPPING", 55, 19, red);
    text("ANYTIME", 71, 14, red);
    text("↔", 85, 26, red);
  } else if (code === "permit") {
    panel(cream, green);
    text("PARKING", 19, 17, green);
    text("BY", 32, 12, green);
    text("PERMIT", 45, 20, green);
    text("ONLY", 62, 20, green);
    text("EXCEPT SUNDAYS", 77, 10, green);
    text("→", 87, 19, green);
  } else if (code === "lane") {
    panel();
    text("BEGIN", 17, 15);
    text("RIGHT TURN LANE", 34, 15);
    line(
      [
        [62, 41],
        [37, 63],
        [54, 63],
        [37, 63],
        [37, 49],
      ],
      ink,
      5,
    );
    text("YIELD TO BUSES", 82, 16);
  } else if (code === "busStop") {
    panel(cream, red);
    circle(50, 21, 14, ink);
    text("T", 22, 24, cream);
    text("BUS STOP", 48, 16);
    text("NO", 68, 21, red);
    text("STANDING", 84, 14, red);
  } else if (code === "noLeft") {
    panel();
    line(
      [
        [61, 80],
        [61, 37],
        [25, 37],
        [42, 21],
        [25, 37],
        [42, 55],
      ],
      ink,
      8,
    );
    circle(50, 50, 40, red, 8);
    line(
      [
        [22, 22],
        [78, 78],
      ],
      red,
      8,
    );
  } else if (code === "yield") {
    panel();
    line(
      [
        [12, 10],
        [60, 10],
        [36, 45],
      ],
      red,
      5,
      true,
    );
    text("HERE", 55, 14, ink, 41, 29);
    text("TO", 73, 15, ink, 31, 32);
    walker(70, 66, 0.87);
    line(
      [
        [35, 77],
        [13, 88],
        [25, 87],
        [13, 88],
        [18, 78],
      ],
      ink,
      4,
    );
  } else if (code === "BUS" || code === "ONLY") {
    g.scale(1, 2);
    text(code, 26, 52, cream, 93);
  } else if (code === "bike") {
    for (const x of [21, 78]) circle(x, 64, 17, cream, 5);
    line(
      [
        [21, 64],
        [38, 35],
        [49, 64],
        [21, 64],
        [38, 35],
        [66, 35],
        [49, 64],
        [66, 35],
        [78, 64],
        [61, 20],
        [72, 20],
      ],
      cream,
      5,
    );
    line(
      [
        [25, 32],
        [42, 32],
      ],
      cream,
      5,
    );
  } else if (code === "right") {
    g.beginPath();
    g.moveTo(25, 99);
    g.lineTo(25, 60);
    g.quadraticCurveTo(25, 29, 67, 29);
    g.lineTo(67, 6);
    g.lineTo(99, 35);
    g.lineTo(67, 67);
    g.lineTo(67, 43);
    g.quadraticCurveTo(41, 43, 41, 60);
    g.lineTo(41, 99);
    g.fillStyle = cream;
    g.fill();
  } else if (code === "arrow") {
    line(
      [
        [50, 0],
        [88, 38],
        [60, 38],
        [60, 100],
        [40, 100],
        [40, 38],
        [12, 38],
      ],
      cream,
    );
  } else panel("#adb3ae", "#8a9996");
}

export function panels() {
  const vertices = [],
    uv = [],
    indices = [],
    names = [];
  function quad(code, a, b, c, d) {
    const n = vertices.length / 3,
      cell = codes.indexOf(code);
    if (cell < 0) throw Error("Unknown sign " + code);
    names.push(code);
    const u = (cell % columns) / columns,
      v = 1 - Math.floor(cell / columns) / rows;
    vertices.push(...a, ...b, ...c, ...d);
    uv.push(u, v - 1 / rows, u + 1 / columns, v - 1 / rows, u + 1 / columns, v, u, v);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function face(code, x, z, y, angle, w, h) {
    // Face normal (-cos, -sin), reading right in the direction (-sin, cos).
    const p = (dx, dy) => [x - Math.sin(angle) * dx, y + dy, z + Math.cos(angle) * dx];
    quad(code, p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2));
  }
  function paint(code, x, z, y, w, h) {
    quad(
      code,
      [x - h / 2, y, z - w / 2],
      [x - h / 2, y, z + w / 2],
      [x + h / 2, y, z + w / 2],
      [x + h / 2, y, z - w / 2],
    );
  }
  function finish(group) {
    let map = null;
    if (typeof document !== "undefined") {
      if (!artwork) {
        const canvas = document.createElement("canvas");
        canvas.width = size * columns;
        canvas.height = size * rows;
        const ctx = canvas.getContext("2d");
        codes.forEach((code, i) => {
          ctx.save();
          ctx.translate((i % columns) * size + 4, Math.floor(i / columns) * size + 4);
          ctx.scale((size - 8) / 100, (size - 8) / 100);
          draw(ctx, code);
          ctx.restore();
        });
        artwork = canvas;
      }
      map = new T.CanvasTexture(artwork);
      map.anisotropy = 8;
      map.colorSpace = T.SRGBColorSpace;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mat = new T.MeshLambertMaterial({ map, alphaTest: 0.45, emissive: 0x333333, emissiveMap: map });
    const mesh = new T.Mesh(g, mat);
    mesh.name = "River • sign faces and lane symbols";
    mesh.userData.codes = names;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return { face, paint, finish };
}
