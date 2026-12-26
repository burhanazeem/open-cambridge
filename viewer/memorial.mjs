import { makeRenderer } from "./memorial-render.mjs";
import { path, end, clock, clamp, mph, sector } from "./memorial-course.mjs";

import { advance, startRide, travel } from "./memorial-mobility.mjs";
import { bikePath } from "./memorial-paths.mjs";
import { ringBell } from "./bike.mjs";

const $ = (id) => document.getElementById(id);
const coarse = matchMedia("(pointer:coarse)").matches;
const nextFrame = () => new Promise(requestAnimationFrame);
const scene = await makeRenderer($("world"), async (s) => {
  $("status").textContent = s + "…";
  await nextFrame();
});
const view = { camera: 0, look: 0, pitch: 0, preview: true, brake: false };
let vehicle = "bike",
  state = startRide(),
  mode = "home",
  lastRide = "race",
  paused = false,
  dirty = true,
  last = 0,
  hide = false;
let drag = null,
  expire = 0,
  ready = false,
  previousPause = false;
const inputs = { gas: false, brake: false, left: false, right: false };
// Keyboard aliases and fingers can hold the same control simultaneously.
const held = Object.fromEntries(Object.keys(inputs).map((name) => [name, new Set()]));
const cameras = ["Chase", "Driver", "Cambridge", "Tour"];
const miles = (d) => (travel(vehicle, d) / 5280).toFixed(2);
let bestKey, best;
const sessionBests = new Map();
function readBest() {
  const score = sessionBests.get(bestKey) || 0;
  try {
    const saved = Number(localStorage.getItem(bestKey));
    if (Number.isFinite(saved) && saved > 0 && (!score || saved < score)) return saved;
  } catch {}
  return score;
}
if (location.protocol === "file:") $("walk").href = "Walk-Cambridge.html#riverbend";
if (window.frameElement?.parentElement?.id === "course") {
  $("backLabel").textContent = "Back to city";
  $("walk").title = "Return to Walk Cambridge";
  $("walk").onclick = (e) => {
    e.preventDefault();
    window.frameElement.parentElement.close();
  };
}
function preferences() {
  document.body.dataset.vehicle = vehicle;
  bestKey = "OpenCambridge.memorial.time.2." + vehicle;
  best = readBest();
  for (const b of document.querySelectorAll("[data-ride]"))
    b.setAttribute("aria-pressed", String(b.dataset.ride === vehicle));
  cameras[1] = vehicle === "bike" ? "Rider" : "Driver";
  $("length").textContent = miles(end) + " mi";
  $("label").textContent =
    vehicle === "bike"
      ? "Charles River path  /  Westbound"
      : vehicle === "car"
        ? "Cambridge, MA  /  Westbound"
        : "Cambridge Public Works  /  Westbound";
  document.querySelector("[data-key=gas]").textContent = vehicle === "bike" ? "Pedal" : "Go";
  for (const b of $("jumps").children) b.querySelector("small").textContent = miles(+b.dataset.d) + " mi";
  trace();
}
function showBest() {
  $("best").hidden = !best;
  $("best").textContent = best ? "Personal best  ·  " + clock(best) : "";
}
function message(text, seconds = 1.7) {
  $("toast").textContent = text;
  expire = performance.now() + seconds * 1000;
  $("toast").hidden = hide || !text;
}
function release() {
  drag = null;
  view.brake = false;
  for (const name in inputs) {
    inputs[name] = false;
    held[name].clear();
  }
  document.querySelectorAll("[data-key]").forEach((b) => b.classList.remove("pressed"));
}
function centerCamera() {
  drag = null;
  view.look = view.pitch = 0;
  dirty = true;
}
function resetCamera(i) {
  centerCamera();
  view.camera = i;
  delete view.pose;
  delete view.fov;
  $("camName").textContent = cameras[i];
}
function showHUD() {
  const active = mode === "race" || mode === "cruise";
  const music = $("music");
  const controls = $(active ? "top" : "welcome").querySelector(".controls");
  if (music.parentElement !== controls) controls.prepend(music);
  music.setAttribute("mix", vehicle === "bike" ? "ride" : mode === "race" ? "race" : "city");
  music.toggleAttribute("paused", paused);
  $("welcome").hidden = $("menu").hidden = active || hide;
  $("intro").hidden = mode === "finish";
  $("summary").hidden = mode !== "finish";
  $("raceText").textContent = mode === "finish" && lastRide === "race" ? "Race again" : "Start time trial";
  $("top").hidden = $("telemetry").hidden = !active || hide;
  $("ifpaused").hidden = !active || !paused || hide || !$("panel").hidden;
  $("mode").textContent = paused ? "Paused" : mode === "race" ? "Time trial" : "Cruise";
  $("pause").innerHTML = paused
    ? '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 4L20 12 7 20Z"/></svg>'
    : '<svg viewBox="0 0 24 24"><path stroke-width="4" d="M8 5V19M16 5V19"/></svg>';
  document.body.classList.toggle("menu", !active && !hide);
  document.body.classList.toggle("racing", mode === "race" && !paused && !hide);
  $("shade").hidden = hide;
  $("hint").hidden = !ready || paused || hide;
  $("toast").hidden = true;
  showBest();
  dirty = true;
}
function updateHUD() {
  $("speed").textContent = Math.round(state.speed * mph);
  $("timer").textContent = mode === "race" ? clock(state.seconds + state.penalty) : "";
  $("distance").textContent = miles(state.d) + " / " + miles(end) + " mi";
  $("location").textContent = sector(state.d);
  $("progress").style.width = (state.d / end) * 100 + "%";
}
function home() {
  release();
  $("panel").hidden = true;
  mode = "home";
  paused = hide = ready = false;
  state = startRide(vehicle, vehicle === "bike" ? 18665 : 15385);
  state.offset = 0;
  resetCamera(0);
  view.preview = true;
  showHUD();
}
function start(next, d = 0) {
  release();
  $("panel").hidden = true;
  mode = lastRide = next;
  paused = hide = false;
  state = startRide(vehicle, d);
  resetCamera(next === "cruise" ? 3 : 0);
  view.preview = false;
  ready = next === "race";
  showHUD();
  $("music").begin?.();
  updateHUD();
  last = 0;
  if (ready) {
    $("hint").textContent = coarse
      ? vehicle === "bike"
        ? "Hold Pedal to start. Steer into curves."
        : "Hold Go to start. Steer into curves."
      : vehicle === "bike"
        ? "Hold ↑ to pedal  ·  ← → Steer  ·  B Bell  ·  C Camera"
        : "Hold ↑ to start  ·  ↓ Brake  ·  ← → Steer  ·  C Camera";
    $("hint").hidden = false;
  } else {
    state.speed = vehicle === "bike" ? 27 : vehicle === "sweeper" ? 40 : 57;
    message(
      coarse
        ? "Drag to look around · Tap the camera to switch"
        : "Cruising automatically · C changes view · Drag to look around",
      3.7,
    );
  }
}
function finish() {
  const time = state.seconds + state.penalty;
  if (mode === "race") {
    best = readBest();
    const record = !best || time < best;
    if (record) {
      best = time;
      sessionBests.set(bestKey, best);
      try {
        localStorage.setItem(bestKey, String(best));
      } catch {}
    }
    $("finishLabel").textContent = record ? "New personal best" : "Time trial complete";
    $("notice").textContent = clock(time);
    $("result").textContent =
      miles(end) +
      " miles  ·  " +
      (state.penalty ? "Includes " + state.penalty.toFixed(1) + "s in edge penalties" : "Clean run");
  } else {
    $("finishLabel").textContent = "End of the route";
    $("notice").textContent = "Gerry’s Landing";
    $("result").textContent = "You reached the western end of Memorial Drive.";
  }
  mode = "finish";
  release();
  hide = false;
  view.preview = false;
  state.speed = 0;
  resetCamera(0);
  showHUD();
}
function pause(freeze = !paused) {
  if (mode !== "race" && mode !== "cruise") return;
  paused = freeze;
  release();
  hide = false;
  last = 0;
  showHUD();
}
function cycle() {
  if (mode === "home" || mode === "finish") return;
  resetCamera((view.camera + 1) % cameras.length);
  message(cameras[view.camera]);
}
function close() {
  $("panel").hidden = true;
  pause(previousPause);
  showHUD();
}
function panel(explore = false) {
  if (!$("panel").hidden) {
    close();
    return;
  }
  previousPause = paused;
  pause(true);
  $("panel").hidden = false;
  $("routeSection").hidden = !explore;
  $("options").hidden = explore && (mode === "home" || mode === "finish");
  $("jumpLabel").textContent = mode === "race" ? "Leave this race and cruise from" : "Start a cruise here";
  $("home").hidden = mode === "home";
  $("panel").scrollTop = 0;
  showHUD();
}
for (const button of document.querySelectorAll("[data-ride]"))
  button.onclick = () => {
    vehicle = button.dataset.ride;
    preferences();
    home();
  };
$("race").onclick = () => start("race");
$("cruise").onclick = () => start("cruise");
$("resume").onclick = () => pause(false);
$("pause").onclick = () => {
  // Play must restore keyboard control along with the timer.
  $("panel").hidden = true;
  pause();
};
$("camera").onclick = cycle;
$("exit").onclick = $("home").onclick = home;
$("explore").onclick = $("more").onclick = () => panel(true);
$("settings").onclick = () => panel(false);
$("settings").title = "Light, resolution and controls";
$("done").onclick = close;
// A second thumb tapping Pause while the first holds a pedal does not
// generate a normal click in mobile browsers.
for (const button of $("top").querySelectorAll("button")) {
  button.onpointerdown = (e) => {
    if (e.pointerType === "touch" && !e.isPrimary) {
      e.preventDefault();
      button.click();
    }
  };
}
let landscapeFov;
function fitStop() {
  if (view.pose) view.fov = innerWidth > innerHeight ? landscapeFov : 51;
}
$("quality").onchange = () => {
  scene.resize($("quality").value);
  fitStop();
  dirty = true;
};
$("light").onchange = () => {
  scene.light($("light").value);
  dirty = true;
};
window.addEventListener("resize", $("quality").onchange);
window.addEventListener("blur", () => {
  release();
  if (!paused && mode === "race" && !ready) pause(true);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause(true);
});
const keys = {
  ArrowUp: "gas",
  KeyW: "gas",
  ArrowDown: "brake",
  KeyS: "brake",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};
function key(name, source, down) {
  if (down && name === "gas" && mode === "home") start("race");
  if (down) held[name].add(source);
  else held[name].delete(source);
  inputs[name] = held[name].size > 0;
  if (down && name === "gas" && ready && !paused) {
    ready = false;
    last = 0;
    $("hint").hidden = true;
  }
}
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || (e.target.tagName === "SELECT" && e.code !== "Escape")) return;
  if (!$("panel").hidden) {
    if (e.code === "Escape") close();
    return;
  }
  if (keys[e.code]) {
    e.preventDefault();
    if (!e.repeat) key(keys[e.code], e.code, true);
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyB" && vehicle === "bike" && ringBell()) $("music").duck?.();
  if (e.code === "KeyC") cycle();
  if (e.code === "KeyR" && mode !== "home") start(lastRide);
  if (e.code === "KeyH") {
    hide = !hide;
    showHUD();
  }
  if (e.code === "Escape" && hide) {
    hide = false;
    showHUD();
    return;
  }
  if (e.code === "Space" || e.code === "Escape") {
    if (mode === "home" && e.code === "Space") return;
    e.preventDefault();
    pause();
  }
});
window.addEventListener("keyup", (e) => {
  if (keys[e.code]) key(keys[e.code], e.code, false);
});
for (const button of document.querySelectorAll("[data-key]")) {
  const name = button.dataset.key;
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    key(name, e.pointerId, true);
    button.classList.add("pressed");
  };
  button.onlostpointercapture = (e) => {
    key(name, e.pointerId, false);
    button.classList.toggle("pressed", [...held[name]].some((id) => typeof id === "number"));
  };
}
$("world").onpointerdown = (e) => {
  if (!$("panel").hidden) {
    close();
    return;
  }
  if (hide && coarse) {
    hide = false;
    showHUD();
    return;
  }
  if (mode === "home" || mode === "finish" || drag) return;
  $("world").setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, look: view.look, pitch: view.pitch };
};
$("world").onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  view.look = drag.look + (drag.x - e.clientX) * 0.005;
  view.pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.55, 1.14);
  dirty = true;
};
$("world").onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
$("world").ondblclick = centerCamera;
const stops = [
  [0, "Longfellow Bridge"],
  [1600, "Kendall Square"],
  [3845, "Great Dome & Killian Court", [5727, -7285, 335.49, 4.2, 6.5]],
  [5180, "Baker House"],
  [3450, "Charles River sails", [6078, -7103, 155.5, 1.5, 6.5]],
  [7970, "MIT riverfront"],
  [9130, "Reid Overpass"],
  [11710, "Cambridgeport"],
  [13600, "Western Avenue"],
  [15300, "Dunster House", [-1216, -3530, 49.1, 16, 8]],
  [15580, "Weeks Footbridge", [-1260, -3505, 267, 2, 5.5], 35],
  [16980, "Weld Boathouse & Eliot House", [-2790, -3419, 13, 6, 5.5], 36],
  [17135, "Anderson Bridge", [-3228, -3120, 139, 1, 5.5], 30],
  [17630, "Riverbend & Anderson Bridge", [-3495, -2798, 114, -2, 26], 34],
  [17950, "Riverbend paths", [-3317, -2541, 180.54, -2.2, 5.32], 34],
  [18665, "Riverbend Park"],
  [19000, "Cambridge from the Charles", [-3740, -2140, 12, -3, 30], 37],
  [21045, "Eliot Bridge", [-5825, -1955, 149, 2, 5.5], 38],
];
for (const [d, title, pose, fov] of stops.sort((a, b) => a[0] - b[0])) {
  const b = document.createElement("button");
  b.dataset.d = d;
  b.innerHTML = title + "<small></small>";
  $("jumps").append(b);
  b.onclick = () => {
    start("cruise", d);
    pause(true);
    // A viewpoint can look at a landmark outside this stretch of road.
    $("location").textContent = title;
    if (pose) {
      resetCamera(d === 17950 && vehicle === "bike" ? 0 : 2);
      view.pose = pose;
      landscapeFov = fov ?? (d === 15300 ? 41 : d === 3450 ? 24 : 29);
      fitStop();
    } else if (d === 5180) resetCamera(2);
    else resetCamera(0);
    message("Drag to look around · Resume to cruise", 2.7);
  };
}
function trace() {
  $("track").setAttribute(
    "d",
    (vehicle === "bike" ? bikePath : path)
      .filter((v, i) => i % 8 === 0)
      .map(
        ([x, y], i) =>
          (i ? "L" : "M") +
          (16 + ((x + 6052.7) * 185) / 15033).toFixed(1) +
          "," +
          (27 + (-y - 1879) * 0.0123).toFixed(1),
      )
      .join(""),
  );
}
function animate(now) {
  const dt = last ? clamp((now - last) * 0.001, 0, 0.24) : 0;
  last = now;
  const playing = (mode === "race" || mode === "cruise") && !paused && !ready;
  if (playing) {
    if (view.pose) {
      resetCamera(3);
    }
    const before = state.penalty;
    for (let remaining = dt; remaining > 0; remaining -= 1 / 120) {
      advance(state, inputs, Math.min(remaining, 1 / 120), mode === "cruise");
    }
    if (before < state.penalty) message((vehicle === "bike" ? "Path" : "Road") + " edge  +1.5 s", 1.1);
    if (!drag) {
      view.look *= Math.exp(-dt * 3.6);
      view.pitch *= Math.exp(-dt * 3.6);
    }
    view.brake = inputs.brake;
    updateHUD();
    if (state.finished) finish();
  }
  if (expire && now > expire) {
    $("toast").hidden = true;
    expire = 0;
  }
  if (playing || dirty) {
    scene.render(state, view, now / 1000);
    dirty = false;
  }
  requestAnimationFrame(animate);
}
preferences();
home();
scene.light($("light").value);
$("status").textContent = "Preparing the first view…";
await nextFrame();
scene.render(state, view, 0);
await nextFrame();
$("loading").hidden = true;
window.frameElement?.dispatchEvent(new Event("rideready"));
requestAnimationFrame(animate);
