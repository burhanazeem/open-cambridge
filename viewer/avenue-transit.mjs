// Illustrated only. A roof is a dated City polygon. A stop pole uses a
// separate MBTA stop reference, shifted onto the sidewalk in the builder.
import * as T from "three";
import transit from "../walk/avenue-transit.json" with { type: "json" };

const dark = 0x243337,
  steel = 0x667474,
  trim = 0xaeb9b5,
  gold = 0xffbf24;
const up = new T.Vector3(0, 1, 0),
  axis = new T.Vector3(1, 0, 0);

export function frame(x, y, yaw, solid, screens, faces, base = 0) {
  const u = Math.cos(yaw),
    v = Math.sin(yaw);
  const location = (t, h, s) => new T.Vector3(x + t * u + s * v, 0.394 + h + base, -y - t * v + s * u);
  function place(t, h, s, w, b, d, color, pitch = 0, glass = false) {
    const rotation = new T.Quaternion().setFromAxisAngle(up, yaw);
    if (pitch) rotation.multiply(new T.Quaternion().setFromAxisAngle(axis, pitch));
    const matrix = new T.Matrix4().compose(location(t, h, s), rotation, new T.Vector3(w, b, d));
    (glass ? screens : solid).push([matrix, color]);
  }
  function face(t, h, s, w, b, art, turn = 0) {
    const angle = yaw + turn;
    const center = location(t, h, s);
    faces.push({ center, angle, w, b, art });
  }
  function beam(start, end, thickness, color) {
    const a = location(...start),
      b = location(...end);
    const delta = b.clone().sub(a),
      length = delta.length();
    const r = new T.Quaternion().setFromUnitVectors(up, delta.normalize());
    solid.push([
      new T.Matrix4().compose(a.lerp(b, 0.5), r, new T.Vector3(thickness, length, thickness)),
      color,
    ]);
  }
  return { place, face, beam };
}

function shelter(plan, row, mobile) {
  const [id, , , , length, depth, top] = row;
  const { place, face } = plan;
  const mit = id === 2 || id === 4;
  const h = top || 8.6,
    l = length * 0.5,
    d = depth * 0.5;
  // Keep uprights inside the survey perimeter, including at the two
  // façades that closely abut the back of an older roof outline.
  const rear = -d + (id === 25 ? 1.54 : id === 67 ? 0.94 : 0.49);
  const width = l - 0.44;
  const n = mit ? 6 : 3,
    span = (2 * width) / n;
  const roofStart = h - (mit ? 0.43 : 0.95);
  place(0, -0.34, 0, length, 0.69, depth, 0xaca99e);
  for (let i = 0; i <= n; i++) {
    const x = i * span - width;
    place(x, roofStart * 0.5, rear, 0.15, roofStart, 0.17, dark);
    place(x, 0.14, rear, 0.36, 0.26, 0.38, steel);
    if (i < n) {
      place(
        x + span * 0.5,
        roofStart * 0.5 + 0.29,
        rear,
        span - 0.16,
        roofStart - 0.79,
        0.05,
        0x6babbf,
        0,
        true,
      );
      if (!mobile) place(x + span * 0.5, 3.09, rear + 0.05, span - 0.11, 0.064, 0.05, trim);
    }
  }
  for (const y of [0.77, roofStart - 0.18]) place(0, y, rear, 2 * width, 0.16, 0.23, steel);
  // Keep open access on the street side. A low plinth and separate slats
  // give the two longer MIT canopies a different profile.
  for (const side of mit ? [-1, 1] : [0]) {
    const mid = side * width * 0.53,
      bw = Math.min(mit ? 8.97 : 5.89, width * 1.43);
    for (const dir of [-1, 1]) place(mid + dir * bw * 0.346, 0.72, rear + 1.09, 0.24, 1.44, 1.19, dark);
    if (mit) place(mid, 0.82, rear + 1.16, bw, 1.61, 1.78, 0xd3cab5);
    else for (let j = 0; j < 4; j++) place(mid, 1.51, rear + 0.62 + j * 0.38, bw, 0.18, 0.349, 0x9a7957);
    for (const dir of [-1, 1]) place(mid + dir * bw * 0.47, 1.92, rear + 1.13, 0.1, 0.84, 0.13, steel);
    for (const dir of [-1, 1]) place(mid + dir * bw * 0.38, 1.91, rear + 0.36, 0.1, 0.99, 0.25, steel);
    place(mid, 2.37, rear + 0.26, bw, 0.58, 0.17, mit ? trim : steel);
  }
  if (mit) {
    place(0, h - 0.21, 0, length, 0.42, depth, steel);
    for (const s of [-d + 0.07, d - 0.07]) place(0, h - 0.16, s, length, 0.33, 0.15, trim);
    for (let j = 0; j <= n; j++) place(j * span - width, h - 0.58, 0, 0.19, 0.34, depth - 0.15, dark);
    for (const t of [-width, width]) place(t, roofStart * 0.5, d - 0.64, 0.24, roofStart, 0.24, dark);
  } else {
    // Shallow barrel roof supported on short ribs, with a translucent return.
    const strips = mobile ? 4 : 8;
    const curve = (s) => roofStart + 0.83 * (1 - (s * s) / (d * d));
    for (let j = 0; j < strips; j++) {
      const a = (depth * j) / strips - d,
        b = a + depth / strips;
      const rise = curve(b) - curve(a);
      const pitch = -Math.atan2(rise, b - a),
        run = Math.hypot(rise, b - a);
      place(0, (curve(a) + curve(b)) * 0.5, (a + b) * 0.5, length, 0.16, run + 0.02, 0xbac3bd, pitch);
      for (const t of [-l + 0.07, l - 0.07])
        place(t, (curve(a) + curve(b)) * 0.5, (a + b) * 0.5, 0.15, 0.24, run + 0.025, dark, pitch);
    }
    for (const s of [-d + 0.09, d - 0.09]) place(0, roofStart - 0.06, s, length, 0.32, 0.17, dark);
    const end = d - 0.47,
      sideLength = end - rear;
    for (const t of [-width, width]) {
      place(t, roofStart * 0.5, end, 0.16, roofStart, 0.17, dark);
      for (const y of [0.7, roofStart - 0.18]) place(t, y, (rear + end) / 2, 0.17, 0.17, sideLength, dark);
    }
    place(
      width,
      roofStart * 0.5 + 0.28,
      (rear + end) * 0.5,
      0.055,
      roofStart - 0.83,
      sideLength - 0.12,
      0x71aebb,
      0,
      true,
    );
    const poster = Math.min(3.29, sideLength - 0.19);
    place(-width, 3.85, (rear + end) * 0.5, 0.33, 5.72, poster, dark);
    for (const k of [-1, 1])
      face(-width + k * 0.177, 3.85, (rear + end) * 0.5, poster - 0.24, 5.38, "map", (k * Math.PI) / 2);
  }
}

function pole(plan, routes) {
  const { place, face } = plan;
  place(0, 4.76, 0, 0.166, 9.52, 0.166, steel);
  place(0, 0.16, 0, 0.35, 0.32, 0.35, dark);
  for (const y of [2.17, 4.35, 6.62]) place(0, y, 0, 0.19, 0.21, 0.19, gold);
  for (const sign of [-1, 1]) face(0, 8.96, sign * 0.112, 1.535, 3.07, routes.join(" "));
}

// Locally drawn route plates and a schematic panel, with no destinations,
// arrival predictions or geographic claims about the printed diagram.
function roundel(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  for (const [radius, color] of [
    [1, "#101517"],
    [0.895, "#eee9d8"],
  ]) {
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  }
  c.fillStyle = "#101517";
  c.fillRect(-0.612, -0.545, 1.224, 0.285);
  c.fillRect(-0.144, -0.27, 0.288, 0.89);
  c.restore();
}
function artwork(c, key) {
  if (key === "kiosk") {
    c.save();
    c.scale(0.5, 4);
    c.fillStyle = "#252d2a";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#f3e4be";
    c.font = "bold 47px Georgia";
    c.textAlign = "center";
    c.fillText("HARVARD SQUARE", 256, 82, 482);
    c.restore();
    return;
  }
  if (key === "T") {
    c.save();
    c.scale(1, 2);
    roundel(c, 128, 128, 123);
    c.restore();
    return;
  }
  if (key.includes("|")) {
    const [title, detail, line] = key.split("|");
    c.save();
    // Each painted wayfinding panel occupies one cell of the common atlas.
    c.scale(0.5, 4);
    c.fillStyle = line === "GREEN" ? "#08754e" : title === "COMMUTER RAIL" ? "#774367" : "#b82432";
    c.fillRect(0, 0, 512, 64);
    c.fillStyle = "#e7e3d6";
    c.fillRect(0, 64, 512, 64);
    c.textAlign = "center";
    c.font = "bold 55px Helvetica Neue, Arial";
    c.fillStyle = "#fff8e8";
    c.fillText(title, 256, 52, 478);
    c.fillStyle = "#191c1f";
    c.font = "bold 44px Helvetica Neue, Arial";
    c.fillText(detail, 256, 112, 483);
    c.restore();
    return;
  }
  c.fillStyle = "#fff9eb";
  if (key === "map") {
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = "#254b55";
    c.fillRect(0, 0, 256, 68);
    c.fillStyle = "#fff8de";
    c.font = "bold 27px Arial";
    c.textAlign = "center";
    c.fillText("MASS AVE", 128, 44);
    for (let k = 0; k < 17; k++) {
      c.fillStyle = k % 3 ? "#dfd9ca" : "#d3d5c6";
      c.fillRect(12, 81 + k * 20, 232, 13);
    }
    for (const [k, color] of ["#b95c3c", "#308b88", "#26394c"].entries()) {
      c.fillStyle = color;
      c.fillRect(34 + 85 * k, 90, 7, 318);
      for (let j = 0; j < 5; j++) c.fillRect(28 + 85 * k, 100 + 68 * j, 19, 19);
    }
    c.fillStyle = "#f5b726";
    c.fillRect(0, 438, 256, 74);
    return;
  }
  c.beginPath();
  c.arc(128, 122, 121, Math.PI, Math.PI * 2);
  c.lineTo(249, 502);
  c.lineTo(7, 502);
  c.closePath();
  c.fillStyle = "#ffbd21";
  c.fill();
  roundel(c, 128, 103, 83);
  c.fillStyle = "#202629";
  c.fillRect(8, 201, 240, 53);
  c.fillStyle = "#fffbec";
  c.font = "bold 37px Arial";
  c.textAlign = "center";
  c.fillText("BUS STOP", 128, 241);
  const lines = key.split(" ");
  c.fillStyle = "#f6f7f5";
  c.fillRect(7, 263, 242, 216);
  c.fillStyle = "#192933";
  c.font = lines.length > 1 ? "bold 66px Arial" : "bold 127px Arial";
  lines.forEach((route, i) =>
    c.fillText(route, 128, lines.length === 1 ? 414 : 389 + (i - (lines.length - 1) / 2) * 66),
  );
}

export function signs(group, faces, name = "Avenue bus signs") {
  if (!faces.length || typeof document === "undefined") return;
  const keys = [...new Set(faces.map((f) => f.art))];
  const canvas = document.createElement("canvas");
  const landscape = keys.some((k) => k.includes("|"));
  canvas.width = (landscape ? 512 : 256) * keys.length;
  canvas.height = landscape ? 128 : 512;
  const ctx = canvas.getContext("2d");
  if (landscape) ctx.scale(2, 0.25);
  for (const key of keys) {
    artwork(ctx, key);
    ctx.translate(256, 0);
  }
  const p = [],
    uv = [],
    idx = [];
  for (const { center, angle, w, b, art } of faces) {
    const i = p.length / 3,
      k = keys.indexOf(art);
    for (const [s, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const u = (s - 0.5) * w;
      p.push(center.x + u * Math.cos(angle), center.y + (t - 0.5) * b, center.z - u * Math.sin(angle));
      uv.push((k + 0.012 + s * 0.976) / keys.length, t);
    }
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geom.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(idx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(geom, new T.MeshBasicMaterial({ map, alphaTest: 0.4 }));
  mesh.name = name;
  group.add(mesh);
}

export function mount(group, list, glass, name) {
  if (!list.length) return;
  const material = glass
    ? new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.28 })
    : new T.MeshLambertMaterial();
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, list.length);
  const color = new T.Color();
  list.forEach(([m, c], i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, color.setHex(c));
  });
  mesh.name = name || (glass ? "Avenue shelter glass" : "Avenue shelter frames and bus poles");
  mesh.castShadow = mesh.receiveShadow = !glass;
  group.add(mesh);
}

export function avenueTransit(life, streets, x, y, mats, mobile = false, overlap = 0) {
  const solid = [],
    screens = [],
    faces = [];
  const nearby = ([, a, b]) => Math.hypot(a - x, b - y) < (mobile ? 510 : 625) + overlap;
  life.userData.avenueRoofs = transit.roofs.filter(nearby);
  for (const row of life.userData.avenueRoofs)
    shelter(frame(row[1], row[2], row[3], solid, screens, faces), row, mobile);
  for (const row of transit.poles)
    if (nearby(row)) pole(frame(row[1], row[2], row[3] + Math.PI * 0.36, solid, screens, faces), row[4]);
  mount(life, solid, false);
  mount(life, screens, true);
  signs(life, faces);
}
