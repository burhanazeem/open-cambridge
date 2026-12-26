import * as T from "three";
import { proposedMarkings } from "./rollplan.js";
import { buildIntersection } from "./intersection-scene.js";
import { clamp } from "./finishes.js";
import { atH } from "./intersection.js";
import { createActor, poseActor } from "./vehicles.js";
import { createPlayback, southboundLeftPath } from "./playback.mjs";
import { compare, peopleRows } from "./scenario.mjs";
import counts from "../walk/counts.json";

const $ = (id) => document.getElementById(id);
const canvas = $("view"),
  city = new T.Scene(),
  camera = new T.PerspectiveCamera(50, 1, 0.48, 1300),
  ray = new T.Raycaster();
const [x, y] = atH(0, 0),
  heading = Math.atan2(0.674, -0.739),
  rad = Math.PI / 180;
const lowMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let running = !lowMotion,
  mode = "aerial",
  yaw = heading + 0.45,
  pitch = 43 * rad,
  range = 174,
  flip = 1,
  parklet = false,
  focus = 0;
let design,
  turnOverlay,
  simulation,
  renderer,
  frameTime = 0,
  lights,
  trees,
  skybox,
  blocks,
  lot,
  proposal,
  displayAgents,
  clearAgents,
  P,
  byRow,
  pausedForDialog = false;
const fmt = (v) => Math.round(v).toLocaleString("en-US"),
  portable = () => innerWidth <= 780;
function update() {
  const [start, len] = $("range").value.split(",");
  const changes = {
    motorPct: +$("traffic").value,
    shiftPct: +$("shift").value,
    turnPct: +$("turn").value,
  };
  const ban = $("noLeft").checked;
  const { base, scenario, unassigned } = compare(counts, start, Number(len) || 60, {
    ...changes,
    noLeft: ban,
  });
  turnOverlay.visible = ban;
  design.visible = $("design").checked;
  $("designNote").hidden = !design.visible;
  renderer.shadowMap.needsUpdate = true;
  $("affected").hidden = !ban;
  $("affected").textContent =
    fmt(unassigned) +
    " motor vehicle trips need another route. The red dashes show the removed turn. Detours are unknown.";
  for (const id of ["shift", "traffic", "turn"]) {
    let n = +$(id).value;
    $("n" + id[0].toUpperCase() + id.slice(1)).textContent =
      (n > 0 && id !== "shift" ? "+" : "") + n + "%";
  }
  $("totals").innerHTML = peopleRows(base, scenario)
    .map(({name, color, counted, whatIf, people}) =>
      `<tr><td><i style="background:${color}"></i>${name}</td><td>${fmt(counted)}</td>` +
      `<td>${fmt(whatIf)}</td><td>${fmt(people)}</td></tr>`)
    .join("");
  $("legs").innerHTML = ["N", "S", "E", "W"]
    .map(
      (d, i) =>
        "<tr><td>" +
        ["Prospect N", "Prospect S", "Hampshire E", "Hampshire W"][i] +
        "</td>" +
        [2, 1, 0].map((j) => "<td>" + fmt(scenario.legs[d].motor[j]) + "</td>").join("") +
        "</tr>",
    )
    .join("");
  simulation = createPlayback(scenario, { speed: +$("speed").value });
  // Keep a meaningful, populated view at the start of each comparison.
  simulation.advance(6 / Number($("speed").value));
  clearAgents();
  frameTime = performance.now();
  const u = new URLSearchParams({
    at: $("range").value,
    ...changes,
    ...(ban ? { noLeft: 1 } : {}),
    ...(design.visible ? { design: 1 } : {}),
    park: parklet ? 1 : 0,
    view: mode,
  });
  history.replaceState(null, "", "#" + u);
}
function removedTurn() {
  const group = new T.Group(),
    points = southboundLeftPath().map(([u, v]) => new T.Vector3(u, 0.35, -v));
  const ink = new T.MeshBasicMaterial({ color: 0xc74122 }),
    dash = new T.BoxGeometry(1.55, 0.067, 1);
  function marker(a, b) {
    const m = new T.Mesh(dash, ink);
    m.position.lerpVectors(a, b, 0.5);
    m.lookAt(b);
    m.scale.z = a.distanceTo(b);
    group.add(m);
  }
  for (let i = 0; i < 60; i += 4) marker(points[i], points[i + 3]);
  const tip = points[64],
    tail = points[59],
    dir = tip.clone().sub(tail).normalize();
  for (const j of [1, -1])
    marker(tip, tail.clone().add(new T.Vector3(dir.z * 3.5 * j, 0, -dir.x * 3.5 * j)));
  city.add(group);
  return group;
}
function placeParklet() {
  const g = new T.Group();
  const start = -191;
  const [px, py] = atH(start, -10.2);
  g.position.set(px, 0, -py);
  g.rotation.y = Math.atan2(-0.739, 0.674);
  // Group the deck and café furniture by shape to keep draw calls low on phones.
  const boxes = [], rounds = [];
  const make = (...part) => boxes.push(part);
  const round = (s, t, z, diameter, h, color) => rounds.push([s, t, z, diameter, h, diameter, color]);
  function batch(geometry, parts) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(), parts.length);
    parts.forEach(([s, t, z, w, h, d, color], i) => {
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(w, h, d).setPosition(s, z, -t));
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  make(0, 0, 0.31, 39, 0.52, 6.8, 0x72594c);
  for (let i = -19; i <= 19; i++) make(i, 0, 0.59, 0.97, 0.09, 6.6, 0xc59d72);
  for (let i = -18; i <= 18; i += 3) make(i, 3, 1.96, 0.16, 2.9, 0.17, 0x233934);
  for (let i = 1; i <= 3; i++) make(0, 3, 0.65 + i * 0.92, 36.6, 0.13, 0.15, 0x344943);
  for (const pos of [-17, -5, 5, 17]) {
    make(pos, 1.65, 1.55, 3.8, 1.85, 2.15, 0x97442c);
    for (let a = 0; a < 5; a++) {
      const leaf = new T.Mesh(
        new T.DodecahedronGeometry(1.05),
        new T.MeshLambertMaterial({ color: [0x627938, 0x586535, 0x31553a][a % 3] }),
      );
      leaf.position.set(
        pos + (a - 2) * 0.67,
        2.55 + Math.sin(a * 3) * 0.52,
        -1.65 + 0.4 * Math.cos(a * 5),
      );
      leaf.scale.y = 1.45;
      leaf.castShadow = true;
      g.add(leaf);
    }
  }
  // A pair of chairs faces each café table. Leave the middle table open to the sky.
  const frame = 0x21454a, teal = 0x137676, cream = 0xffefc9;
  for (const pos of [-11, 0, 11]) {
    round(pos, 0, 0.72, 1.52, 0.17, frame);
    round(pos, 0, 1.92, 0.2, 2.28, frame);
    round(pos, 0, 3.1, 2.85, 0.16, 0xab673e);
    round(pos, 0, 3.2, 2.76, 0.05, cream);
    for (const side of [-1, 1]) {
      const seat = pos + side * 2.18;
      make(seat, 0, 2.14, 1.42, 0.15, 1.56, teal);
      for (const t of [-0.65, 0.65]) {
        make(seat - side * 0.59, t, 1.37, 0.1, 1.48, 0.1, frame);
        make(seat + side * 0.61, t, 2.01, 0.1, 2.76, 0.1, frame);
      }
      for (const z of [2.88, 3.29]) make(seat + side * 0.61, 0, z, 0.14, 0.31, 1.56, teal);
      round(pos + side * 0.87, 0, 3.26, 0.75, 0.07, 0xffffff);
    }
    if (!pos) {
      round(pos, 0, 3.47, 0.46, 0.5, 0xb75230);
      round(pos, 0, 3.82, 0.63, 0.33, 0x597e3f);
      continue;
    }
    round(pos, 0, 6.18, 0.14, 6.0, frame);
    // Each open cone has one triangle per panel, with the hem inside the deck edge.
    const canopy = new T.ConeGeometry(2.92, 1.38, 12, 1, true).toNonIndexed();
    const colors = [];
    for (let panel = 0; panel < 12; panel++) {
      const tint = new T.Color(panel % 2 ? cream : 0xdd5534);
      for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    }
    canopy.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const shade = new T.Mesh(canopy, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    shade.position.set(pos, 8.34, 0);
    shade.castShadow = shade.receiveShadow = true;
    g.add(shade);
  }
  batch(new T.BoxGeometry(), boxes);
  batch(new T.CylinderGeometry(0.5, 0.5, 1, 20), rounds);
  city.add(g);
  g.visible = false;
  return g;
}
function setParking(value, move = true) {
  parklet = value;
  lot.visible = !value;
  proposal.visible = value;
  $("park").setAttribute("aria-pressed", value);
  $("park").textContent = value ? "Restore curb parking" : "Try outdoor dining";
  if (move) {
    focus = -191;
    mode = "aerial";
    pitch = 39 * rad;
    range = 59;
    yaw = heading + 0.58;
    views();
  }
  renderer.shadowMap.needsUpdate = true;
  update();
}
function layout() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = portable() ? 64 : 49;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    !portable() && !$("body").hidden ? 171 : 0,
    portable() ? 0.038 * innerHeight : 0,
    innerWidth,
    innerHeight,
  );
  camera.updateProjectionMatrix();
}
function views() {
  for (const v of ["aerial", "curb", "plan"]) $(v).setAttribute("aria-pressed", mode === v);
  trees.visible = mode !== "plan";
  $("info").hidden = true;
  const params = new URLSearchParams(location.hash.slice(1));
  params.set("view", mode);
  history.replaceState(null, "", "#" + params);
}
function setCam(v) {
  mode = v;
  focus = 0;
  yaw = v === "plan" ? heading - Math.PI * 0.5 : heading + (v === "aerial" ? 0.56 : -0.285);
  flip = 1;
  pitch = v === "curb" ? 4 * rad : v === "plan" ? 89.95 * rad : 40 * rad;
  range = v === "curb" ? 1 : v === "plan" ? 187 : 151;
  views();
}
function position() {
  const dx = Math.sin(yaw),
    dy = Math.cos(yaw);
  if (mode === "curb") {
    const [u, v] = atH(-87 * flip, -24.38 * flip);
    camera.position.set(u, 6.2, -v);
    camera.lookAt(u + dx, 6.2 + Math.tan(pitch), -v - dy);
    city.fog.density = 0.0038;
  } else {
    const [u, v] = atH(focus, focus ? -10 : 0),
      d = Math.cos(pitch) * range;
    camera.position.set(u - dx * d, Math.sin(pitch) * range, -v + dy * d);
    camera.lookAt(u, 0, -v);
    city.fog.density = mode === "plan" ? 0.00075 : 0.00195;
  }
  skybox.position.copy(camera.position);
}
function display(frame) {
  const { agents, phase, remaining } = frame;
  const aspect = remaining < 3.5 ? "yellow" : "green";
  lights(phase === "EW" ? aspect : "red", phase === "NS" ? aspect : "red");
  const label =
    { EW: "Hampshire", NS: "Prospect", walk: "Walk phase", clear: "All red" }[phase] +
    "  ·  " +
    Math.ceil(remaining) +
    " s";
  if ($("phase").textContent !== label) $("phase").textContent = label;
  displayAgents(agents);
}
function draw(t) {
  const dt = Math.min(0.2, Math.max(0, (t - frameTime) / 1000));
  frameTime = t;
  display(simulation.advance(running ? dt : 0));
  position();
  renderer.render(city, camera);
  requestAnimationFrame(draw);
}
function pick(e) {
  ray.setFromCamera(
    new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
    camera,
  );
  for (const hit of ray.intersectObject(blocks, true)) {
    const data = hit.object.userData,
      b = byRow.get(data.instances?.[hit.instanceId] ?? data.rows?.[hit.faceIndex]);
    const p = P[b?.[5]?.[0]?.[0]];
    if (!p) continue;
    const panel = $("building");
    panel.replaceChildren();
    function item(tag, text, href) {
      const z = document.createElement(tag);
      z.textContent = text;
      if (href) z.href = href;
      panel.append(z);
      return z;
    }
    item("h2", p[0] || "Address unavailable");
    item("a", "Parcel atlas →", "Cambridge.html#" + p[2]);
    item("a", "Street view →", "walk.html#" + p[2]);
    $("info").hidden = false;
    return;
  }
  $("info").hidden = true;
}
function controls() {
  const params = new URLSearchParams(location.hash.slice(1));
  if ([...$("range").options].some((o) => o.value === params.get("at")))
    $("range").value = params.get("at");
  for (const [el, k] of [
    ["shift", "shiftPct"],
    ["traffic", "motorPct"],
    ["turn", "turnPct"],
  ]) {
    if (params.has(k) && Number.isFinite(Number(params.get(k)))) $(el).value = Number(params.get(k));
    $(el).oninput = update;
  }
  const fold = (v) => {
    $("body").hidden = v;
    $("fold").textContent = portable() ? (v ? "Adjust" : "Close") : v ? "+" : "−";
    $("fold").setAttribute("aria-expanded", !v);
    layout();
  };
  fold(portable());
  $("fold").onclick = () => fold(!$("body").hidden);
  const play = () => {
    $("play").textContent = running ? "Ⅱ Pause" : "▶ Play";
  };
  play();
  $("play").onclick = () => {
    running = !running;
    play();
  };
  $("speed").onchange = () => simulation.setSpeed(+$("speed").value);
  $("resetTime").onclick = update;
  $("range").onchange = update;
  $("design").checked = params.get("design") === "1";
  $("design").onchange = () => {
    if (focus) setCam("plan");
    update();
  };
  $("noLeft").checked = params.get("noLeft") === "1";
  $("noLeft").onchange = () => {
    if (focus) setCam("aerial");
    update();
  };
  $("reset").onclick = () => {
    $("design").checked = $("noLeft").checked = false;
    for (const id of ["traffic", "shift", "turn"]) $(id).value = 0;
    setCam("aerial");
    setParking(false, false);
  };
  for (const v of ["aerial", "curb", "plan"]) $(v).onclick = () => setCam(v);
  $("reverse").onclick = () => {
    flip *= -1;
    yaw += Math.PI;
  };
  $("park").onclick = () => {
    setParking(!parklet);
    if (portable()) fold(true);
  };
  $("how").onclick = () => {
    pausedForDialog = running;
    running = false;
    play();
    $("about").showModal();
  };
  $("about").onclose = () => {
    running = pausedForDialog;
    play();
  };
  document.querySelector(".close").onclick = () => ($("info").hidden = true);
  let drag = null;
  canvas.onpointerdown = (e) => {
    if (portable()) fold(true);
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, yaw, pitch];
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    yaw = drag[2] - (e.clientX - drag[0]) * 0.005;
    if (mode !== "plan")
      pitch = clamp(drag[3] + (e.clientY - drag[1]) * 0.005, mode === "curb" ? -0.95 : 0.26, 1.49);
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 5) pick(e);
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (mode === "curb") {
      camera.fov = clamp(camera.fov + e.deltaY * 0.05, 32, 90);
      camera.updateProjectionMatrix();
    } else range = clamp(range * Math.exp(0.00165 * e.deltaY), 53, 395);
  };
  addEventListener("resize", layout);
  addEventListener("keydown", (e) => {
    if (/^(INPUT|BUTTON|SELECT)$/.test(e.target.tagName) || $("about").open) return;
    if (e.key === " ") {
      e.preventDefault();
      $("play").click();
    }
    if (e.key === "ArrowLeft") yaw -= 0.15;
    if (e.key === "ArrowRight") yaw += 0.15;
    if (e.key === "ArrowUp") range = Math.max(53, range - 15);
    if (e.key === "ArrowDown") range = Math.min(395, range + 15);
  });
  setCam(["curb", "plan"].includes(params.get("view")) ? params.get("view") : "aerial");
  setParking(params.get("park") === "1", params.get("park") === "1" && mode === "aerial");
}
async function start() {
  let missing;
  ({ renderer, skybox, trees, blocks, lights, missing, P, byRow, displayAgents, clearAgents } =
    await buildIntersection(canvas, city, x, y));
  lot = new T.Group();
  city.add(lot);
  for (const s of [-201, -181]) {
    const o = createActor("car", Math.abs(s) + 72);
    lot.add(o);
    poseActor(o, ...atH(s, -10.2), heading, 0);
  }
  design = proposedMarkings();
  city.add(design);
  turnOverlay = removedTurn();
  proposal = placeParklet();
  controls();
  layout();
  draw(performance.now());
  $("loading").hidden = true;
  if (missing) $("smallprint").textContent += " Some unavailable models use footprint shapes.";
}
start().catch((e) => {
  console.error(e);
  $("message").textContent = "The street could not load. " + e.message;
});
