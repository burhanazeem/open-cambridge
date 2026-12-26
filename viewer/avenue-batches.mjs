// Render many fronts with a single window mesh, instanced trim and a type atlas.
// All positions are in feet. Preserve row ownership even on projecting signs.
import * as T from "three";
import { avenueGlass } from "./avenue-glass.mjs";
import { shaded } from "./avenue-light.mjs";

class Panels {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.tag = [];
    this.owner = [];
    this.indices = [];
  }
  add(frame, x, y, z, w, h, tag, uv = [0, 0, 1, 1]) {
    const i = this.p.length / 3;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const { X, Y, u, v } = frame;
      const d = x + (a - 0.5) * w;
      this.p.push(X + d * u + z * v, y + b * h, -Y - d * v + z * u);
      this.n.push(v, 0, u);
      this.uv.push(uv[2 * a], uv[1 + 2 * b]);
      if (tag) this.tag.push(...tag);
    }
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    this.owner.push(frame.row, frame.row);
  }
  mount(group, material, name) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    if (this.tag.length) g.setAttribute("room", new T.Float32BufferAttribute(this.tag, 4));
    g.setIndex(this.indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.userData.rows = new Uint32Array(this.owner);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

function tint(value) {
  return "#" + value.toString(16).padStart(6, "0");
}

function signFace(ctx, idx, text, bg, fg, ratio, oval) {
  const X = (idx % 4) * 512,
    Y = (idx >> 2) * 96;
  ctx.save();
  ctx.translate(X, Y);
  if (oval) {
    // A painted hanging oval or a paper decal on the bookshop glass.
    // Leave the corners transparent so the same small sign sheet suffices.
    ctx.fillStyle = tint(bg);
    ctx.strokeStyle = tint(fg);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(256, 48, 248, 44, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tint(fg);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = text.split("\n");
    ctx.font = lines.length > 1 ? "bold 27px Georgia" : "bold 38px Georgia";
    ctx.translate(256, 48);
    ctx.scale(3.7 / ratio, 1);
    for (const [i, line] of lines.entries()) ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * 29, 107 * ratio);
    ctx.restore();
    return;
  }
  if (bg !== null) {
    ctx.fillStyle = tint(bg);
    ctx.fillRect(0, 0, 512, 96);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = tint(fg) + "72";
    ctx.strokeRect(8, 7, 496, 82);
  }
  ctx.fillStyle = tint(fg);
  const classic =
    /Leader|TAVERN|SAVINGS|Florist|HARDWARE|PHOENIX|Eastern|SEVEN STARS|CENTRAL SQUARE|HARVARD BOOK STORE|INSTITVTE|FOVNDER|THE COOP|CAMBRIDGE CITY HALL/i.test(
      text,
    );
  ctx.font = classic ? "bold 57px Georgia" : "800 60px Helvetica Neue,Arial,sans-serif";
  if (/INSTITVTE|FOVNDER|^SCHOOL OF /.test(text)) ctx.font = "54px Georgia";
  ctx.translate(256, 50);
  const max = 448;
  const width = ctx.measureText(text).width;
  ctx.scale(Math.min(max / width, 512 / (96 * ratio)), 1);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (text === "Leader Bank") {
    ctx.fillText("Leader ", -ctx.measureText("Bank").width / 2, 0);
    ctx.fillStyle = "#352d2d";
    ctx.fillText("Bank", ctx.measureText("Leader ").width / 2, 0);
  } else if (text === "BLOCK ADVISORS") {
    ctx.scale(1.12, 1);
    ctx.font = "bold 30px Helvetica Neue,Arial";
    ctx.fillStyle = "#9ebd4f";
    ctx.fillText("BLOCK", -44, -24);
    ctx.fillStyle = "#f6f5ed";
    ctx.font = "bold 58px Helvetica Neue,Arial";
    ctx.fillText("Advisors", -44, 15);
    ctx.fillStyle = "#82b946";
    ctx.fillRect(102, -27, 53, 53);
  } else ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function facadeBatches(group, sky, field, mobile, label = "Avenue") {
  const cubes = [],
    rounds = [],
    panes = new Panels(),
    type = new Panels(),
    labels = new Map();
  function writer(frame) {
    const { X, Y, u, v, row, base = 0 } = frame;
    const place = (list, x, y, z, w, h, d, color, tilt = 0, turn = 0) => {
      if (Math.min(w, h, d) <= 0.001) return;
      const pos = new T.Vector3(X + u * x + v * z, y + base + h / 2, -Y - v * x + u * z);
      const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(v, u) + turn, tilt, "YXZ"));
      list.push([new T.Matrix4().compose(pos, rotation, new T.Vector3(w, h, d)), color, row, frame.trimGrade]);
    };
    function box(x, y, z, w, h, d, color, tilt = 0, turn = 0) {
      place(cubes, x, y, z, w, h, d, color, tilt, turn);
    }
    function column(x, y, z, d, h, color) {
      place(rounds, x, y, z, d, h, d, color);
    }
    // Sign boards and angled panes turn about their own center. Rotate
    // the normal as well as the four vertices so reflections follow the
    // new plane. The frame's row still owns both triangles.
    function panel(batch, x, y, z, w, h, tag, turn, uv) {
      let face = frame;
      if (turn) {
        const a = Math.cos(turn),
          b = Math.sin(turn);
        face = { X: X + u * x + v * z, Y: Y + v * x - u * z, u: u * a - v * b, v: v * a + u * b, row };
        x = z = 0;
      }
      batch.add(face, x, y + base, z, w, h, tag, uv);
    }
    function glass(x, y, z, w, h, kind = 1, seed = null, turn = 0) {
      if (w < 0.25 || h < 0.25) return;
      const id = seed ?? Math.abs(Math.sin(row * 34.7 + x * 1.427 + y * 0.17) * 137.54) % 1;
      panel(panes, x, y, z, w, h, [w, h, id, kind], turn);
    }
    function sign(x, y, z, w, h, text, bg, fg, turn = 0, oval = false) {
      const key = text + "/" + bg + "/" + fg + "/" + oval;
      if (!labels.has(key)) {
        if (labels.size >= 64) return;
        labels.set(key, { i: labels.size, text, bg, fg, ratio: w / h, oval });
      }
      // Store pixel coordinates until the final number of signs is known.
      const { i } = labels.get(key),
        l = (i % 4) * 512,
        t = (i >> 2) * 96;
      panel(type, x, y, z, w, h, null, turn, [l + 3, t + 93, l + 509, t + 3]);
    }
    return { box, column, glass, sign };
  }
  function mount(list, shape, name) {
    const mat = shaded(new T.MeshLambertMaterial(), field, mobile, label === "District" ? "trim" : "facade");
    const mesh = new T.InstancedMesh(shape, mat, list.length);
    const rows = (mesh.userData.instances = new Uint32Array(list.length));
    const color = new T.Color();
    list.forEach(([transform, finish, row, grade], i) => {
      // A lower entrance can have a different threshold from the rest
      // of its block. Keep a sparse exception only on affected batches.
      if (grade) (mesh.userData.trimGrades ??= new Float32Array(list.length))[i] = grade;
      mesh.setMatrixAt(i, transform);
      mesh.setColorAt(i, color.setHex(finish));
      rows[i] = row;
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    if (label === "District") mesh.userData.seatTrim = true;
    group.add(mesh);
  }
  function finish() {
    if (cubes.length) mount(cubes, new T.BoxGeometry(), label + " masonry and trim");
    if (rounds.length) mount(rounds, new T.CylinderGeometry(0.5, 0.5, 1, 16), label === "Avenue" ? "Savings Bank columns" : label + " columns");
    if (panes.owner.length) panes.mount(group, avenueGlass(T, sky, field, mobile), label + " glass");
    if (type.owner.length) {
      // Each label keeps its full resolution. Avoid allocating and uploading
      // a full 64-label canvas on blocks with just a handful of signs.
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(labels.size, 4) * 512;
      canvas.height = Math.ceil(labels.size / 4) * 96;
      const ctx = canvas.getContext("2d");
      for (const { i, text, bg, fg, ratio, oval } of labels.values())
        signFace(ctx, i, text, bg, fg, ratio, oval);
      for (let i = 0; i < type.uv.length; i += 2) {
        type.uv[i] /= canvas.width;
        type.uv[i + 1] = 1 - type.uv[i + 1] / canvas.height;
      }
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      type.mount(
        group,
        new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.015, depthWrite: false }),
        label + " lettering",
      );
      return map;
    }
  }
  return { writer, finish };
}
