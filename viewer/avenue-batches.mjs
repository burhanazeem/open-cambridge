// Render many fronts with a single window mesh, instanced trim and a type atlas.
// All positions are in feet. Preserve row ownership even on projecting signs.
import * as T from "three";
import { smokedBlinds, screenedGlass } from "./screened-glass.mjs";
import { glassBlock } from "./glass-blocks.mjs";
import { avenueGlass } from "./avenue-glass.mjs";
import { shaded } from "./avenue-light.mjs";
import { finishNow } from "./slices.mjs";
import { fadeTrim } from "./window-mask.mjs";
import { trimCells, trimShapes } from "./trim-cells.mjs";
import { artSheets } from "./sign-art.mjs";

// Record a quad once, then write its four corners directly to the final
// GPU buffers. Otherwise the large glass batch grows six temporary JS
// arrays and copies each one again before it can be uploaded.
const fullUV = [0, 0, 1, 1];
class Panels {
  constructor() {
    this.quads = [];
  }
  add({ X, Y, u, v, row }, x, y, z, w, h, tag, uv = fullUV, roll = 0) {
    this.quads.push({ X, Y, u, v, row, x, y, z, w, h, tag, uv, roll });
  }
  mount(group, material, name) {
    const count = this.quads.length;
    const position = new Float32Array(count * 12), normal = new Float32Array(count * 12);
    const tex = new Float32Array(count * 8), owner = new Uint32Array(count * 2);
    const indices = count * 4 > 65535 ? new Uint32Array(count * 6) : new Uint16Array(count * 6);
    // Glass has a room tag. Lettering uses separate batches and UVs.
    const room = this.quads[0].tag ? new Float32Array(count * 16) : null;
    for (let i = 0; i < count; i++) {
      const { X, Y, u, v, row, x, y, z, w, h, tag, uv, roll } = this.quads[i];
      const c = Math.cos(roll), s = Math.sin(roll);
      // Most windows are vertical. On a raked pane the offset is measured
      // out from the sill, in the local frame after any plan rotation.
      const lean = tag?.[4] ?? 0;
      const length = lean ? Math.hypot(h, lean) : h;
      const horizontal = lean ? h / length : 1;
      const first = i * 4;
      for (let j = 0; j < 4; j++) {
        const right = j === 1 || j === 2, top = j >= 2;
        const across = right ? w / 2 : -w / 2;
        let d = x + across, e = top ? y + h : y;
        if (roll) {
          // Letters on an arched sign turn about their own center.
          const up = top ? h / 2 : -h / 2;
          d = x + across * c - up * s;
          e = y + h / 2 + across * s + up * c;
        }
        const k = first + j;
        const depth = top ? z + lean : z;
        position[3 * k] = X + d * u + depth * v;
        position[3 * k + 1] = e;
        position[3 * k + 2] = -Y - d * v + depth * u;
        normal[3 * k] = v * horizontal;
        if (lean) normal[3 * k + 1] = -lean / length;
        normal[3 * k + 2] = u * horizontal;
        tex[2 * k] = uv[right ? 2 : 0];
        tex[2 * k + 1] = uv[top ? 3 : 1];
        if (room) {
          room[4 * k] = tag[0];
          room[4 * k + 1] = length;
          room[4 * k + 2] = tag[2];
          room[4 * k + 3] = tag[3];
        }
      }
      const k = i * 6;
      indices[k] = indices[k + 3] = first;
      indices[k + 1] = first + 1;
      indices[k + 2] = indices[k + 4] = first + 2;
      indices[k + 5] = first + 3;
      owner[2 * i] = owner[2 * i + 1] = row;
    }
    this.quads.length = 0;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 3));
    g.setAttribute("uv", new T.BufferAttribute(tex, 2));
    if (room) g.setAttribute("room", new T.BufferAttribute(room, 4));
    g.setIndex(new T.BufferAttribute(indices, 1));
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.userData.rows = owner;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

function tint(value) {
  return "#" + value.toString(16).padStart(6, "0");
}

function signFace(ctx, idx, text, bg, fg, ratio, oval, serif) {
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
    serif ||
    /Leader|TAVERN|SAVINGS|Florist|HARDWARE|PHOENIX|Eastern|SEVEN STARS|CENTRAL SQUARE|HARVARD BOOK STORE|INSTITVTE|FOVNDER|THE COOP|CAMBRIDGE CITY HALL|^RIVERSIDE$|^BOAT CLUB$/i.test(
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

// Adjacent blocks often have identical pages. Share their pixels while
// both blocks exist. The last owner retires the texture, including when
// a staged move is cancelled before the next block is drawn.
const liveSigns = new Map();
function signSheet(page, reuse) {
  const keys = page.map(item => item.key);
  const key = reuse && JSON.stringify(keys);
  let sheet = reuse && liveSigns.get(key);
  if (!sheet) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(page.length, 4) * 512;
    canvas.height = Math.ceil(page.length / 4) * 96;
    const ctx = canvas.getContext("2d");
    for (const [i, { text, bg, fg, ratio, oval, serif }] of page.entries())
      signFace(ctx, i, text, bg, fg, ratio, oval, serif);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    sheet = { keys, map, users: 0 };
    if (reuse) liveSigns.set(key, sheet);
  }
  const material = new T.MeshBasicMaterial({ map: sheet.map, transparent: true, alphaTest: 0.015, depthWrite: false });
  if (reuse) {
    sheet.users++;
    material.userData.sharedMap = true;
    material.addEventListener("dispose", function release() {
      material.removeEventListener("dispose", release);
      if (--sheet.users === 0) {
        liveSigns.delete(key);
        sheet.map.dispose();
      }
    });
  }
  return material;
}

export function facadeBatches(group, sky, field, mobile, label = "Avenue", trimCell, trimEnd = 0) {
  const cells = trimCells(trimCell),
    rounds = [],
    panes = new Panels(),
    // A single 2048 × 1536 sign sheet can block a WebKit frame while it
    // uploads. Keep full-resolution type and let a phone submit one row
    // per checkpoint. Desktop can batch up to 64 signs per draw.
    perSheet = mobile ? 4 : 64,
    faces = [],
    labels = new Map(),
    arts = artSheets(mobile);
  // A street contains thousands of repeated courses, piers and rails.
  // Reuse the wall rotation and compose directly into the final buffers.
  const euler = new T.Euler(0, 0, 0, "YXZ");
  const matrix = new T.Matrix4();
  const pos = new T.Vector3(), scale = new T.Vector3(), colors = new Map();
  const finishes = {};
  let atrium;
  function writer(frame) {
    const { X, Y, u, v, row, base = 0 } = frame;
    const yaw = Math.atan2(v, u);
    const aligned = new T.Quaternion().setFromEuler(euler.set(0, yaw, 0));
    const cubes = cells.at(X + u * (frame.w ?? 0) / 2, Y + v * (frame.w ?? 0) / 2);
    const place = (list, x, y, z, w, h, d, color, tilt = 0, turn = 0, detail = false) => {
      if (Math.min(w, h, d) <= 0.001) return;
      const q = tilt || turn ? new T.Quaternion().setFromEuler(euler.set(0, yaw + turn, tilt)) : aligned;
      list.push([X + u * x + v * z, y + base + h / 2, -Y - v * x + u * z,
        w, h, d, q, color, row, frame.trimGrade, detail]);
    };
    function box(x, y, z, w, h, d, color, tilt = 0, turn = 0) {
      place(cubes, x, y, z, w, h, d, color, tilt, turn);
    }
    function detailBox(x, y, z, w, h, d, color, tilt = 0, turn = 0) {
      place(cubes, x, y, z, w, h, d, color, tilt, turn, true);
    }
    // A flat piece that leans toward the street, such as awning cloth. y is its center.
    function slope(x, y, z, w, h, d, color, pitch) {
      const q = new T.Quaternion().setFromEuler(euler.set(pitch, yaw, 0));
      cubes.push([X + u * x + v * z, y + base, -Y - v * x + u * z, w, h, d, q, color, row, frame.trimGrade, false]);
    }
    // Measured lettering, drawn as shapes. See measured-fronts.mjs.
    function art(x, y, z, w, h, steps, turn = 0) {
      arts.add(steps, w, h, (batch, uv) => panel(batch, x, y, z, w, h, null, turn, uv, 0));
    }
    function column(x, y, z, d, h, color) {
      place(rounds, x, y, z, d, h, d, color);
    }
    // Sign boards and angled panes turn about their own center. Rotate
    // the normal as well as the four vertices so reflections follow the
    // new plane. The frame's row still owns both triangles.
    function panel(batch, x, y, z, w, h, tag, turn, uv, roll) {
      let face = frame;
      if (turn) {
        const a = Math.cos(turn),
          b = Math.sin(turn);
        face = { X: X + u * x + v * z, Y: Y + v * x - u * z, u: u * a - v * b, v: v * a + u * b, row };
        x = z = 0;
      }
      batch.add(face, x, y + base, z, w, h, tag, uv, roll);
    }
    function glass(x, y, z, w, h, kind = 1, seed = null, turn = 0, lean = 0) {
      if (w < 0.25 || h < 0.25) return;
      const id = seed ?? Math.abs(Math.sin(row * 34.7 + x * 1.427 + y * 0.17) * 137.54) % 1;
      if (kind === glassBlock) finishes.BLOCK_GLASS = 1;
      if (kind === screenedGlass || kind === smokedBlinds) finishes.SCREENED_GLASS = 1;
      if (lean) finishes.RAKED_GLASS = 1;
      panel(panes, x, y, z, w, h, lean ? [w, h, id, kind, lean] : [w, h, id, kind], turn);
    }
    // Passing a roll, even zero, selects the serif face.
    function sign(x, y, z, w, h, text, bg, fg, turn = 0, oval = false, roll = null) {
      const serif = roll !== null;
      // The capacity belongs to one sheet. A dense block can exceed
      // 64 labels and the next one may be directly beside the camera.
      // Include proportions so a second face cannot resize the first.
      const ratio = w / h;
      const key = JSON.stringify([text, bg, fg, ratio, oval, serif]);
      if (!labels.has(key))
        labels.set(key, { key, text, bg, fg, ratio, oval, serif });
      const item = labels.get(key);
      faces.push(sheets => {
        const sheet = Math.floor(item.index / perSheet);
        const type = sheets[sheet] ??= new Panels();
        const i = item.index % perSheet, l = (i % 4) * 512, t = (i >> 2) * 96;
        panel(type, x, y, z, w, h, null, turn, [l + 3, t + 93, l + 509, t + 3], roll ?? 0);
      });
    }
    // Keep transparency off the ordinary, opaque window batch. One
    // optional draw holds all the clear panes with their picking rows.
    function clearGlass(x, y, z, w, h, turn = 0) {
      if (w < 0.25 || h < 0.25) return;
      atrium ??= new Panels();
      panel(atrium, x, y, z, w, h, [w, h, Math.abs(Math.sin(x * 4.83)), 5], turn);
    }
    return { box, column, glass, sign, art, slope, clearGlass, detailBox: trimEnd ? detailBox : box };
  }
  let mat;
  function mount(list, shape, name) {
    mat ??= shaded(new T.MeshLambertMaterial(), field, mobile, label === "District" ? "trim" : "facade");
    const mesh = new T.InstancedMesh(shape, mat, list.length);
    const rows = (mesh.userData.instances = new Uint32Array(list.length));
    let fading;
    for (let i = 0; i < list.length; i++) {
      const [x, y, z, w, h, d, q, finish, row, grade, detail] = list[i];
      mesh.setMatrixAt(i, matrix.compose(pos.set(x, y, z), q, scale.set(w, h, d)));
      if (detail) (fading ??= new Uint8Array(list.length))[i] = 1;
      // A lower entrance can have a different threshold from the rest
      // of its block. Keep a sparse exception only on affected batches.
      if (grade) (mesh.userData.trimGrades ??= new Float32Array(list.length))[i] = grade;
      let paint = colors.get(finish);
      if (!paint) {
        // Measured fronts mark brick and stone above the color. Red carries the mark to the wall shader.
        paint = new T.Color().setHex(finish & 0xffffff);
        if (label !== "District") paint.r += (finish >> 24) * 2;
        colors.set(finish, paint);
      }
      mesh.setColorAt(i, paint);
      rows[i] = row;
    }
    list.length = 0;
    if (fading) fadeTrim(mesh, fading, trimEnd);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    if (label === "District") mesh.userData.seatTrim = true;
    group.add(mesh);
  }
  // Mount the same buffers in the same order. Walk can yield between
  // cells and lettering sheets instead of finishing the whole street at once.
  function* finishSteps() {
    const shape = trimShapes();
    for (const cubes of cells.lists()) {
      if (!cubes.length) continue;
      mount(cubes, shape("box", () => new T.BoxGeometry()), label + " masonry and trim");
      yield;
    }
    if (rounds.length) mount(rounds, new T.CylinderGeometry(0.5, 0.5, 1, 16), label === "Avenue" ? "Savings Bank columns" : label + " columns");
    if (panes.quads.length) panes.mount(group, avenueGlass(T, sky, field, mobile, false, finishes), label + " glass");
    if (atrium) atrium.mount(group, avenueGlass(T, sky, field, mobile, true), label + " atrium glass");
    // An extra sign at one end of the block needn't shift every
    // other page. Keep complete live pages together, then pack the
    // remaining labels tightly. Geometry still follows the new rows.
    const entries = [], sheets = [], maps = [];
    function place(item) {
      item.index = entries.length;
      entries.push(item);
    }
    if (trimCell && labels.size) for (const { keys } of liveSigns.values()) {
      if (keys.length !== perSheet || !keys.every(k => labels.has(k) && labels.get(k).index === undefined)) continue;
      for (const k of keys) place(labels.get(k));
    }
    for (const item of labels.values()) if (item.index === undefined) place(item);
    for (const face of faces) face(sheets);
    for (const [index, type] of sheets.entries()) {
      yield;
      const page = entries.slice(index * perSheet, (index + 1) * perSheet);
      const material = signSheet(page, !!trimCell);
      const { map } = material;
      for (const { uv } of type.quads) {
        uv[0] /= map.image.width;
        uv[2] /= map.image.width;
        uv[1] = 1 - uv[1] / map.image.height;
        uv[3] = 1 - uv[3] / map.image.height;
      }
      type.mount(group, material, label + " lettering");
      maps.push(map);
    }
    faces.length = 0;
    labels.clear();
    maps.push(...yield* arts.mount(group, Panels, label + " lettering", !!trimCell));
    colors.clear();
    return maps;
  }
  return { writer, finishSteps, finish: () => finishNow(finishSteps()) };
}
