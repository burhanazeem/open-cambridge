import route from "../walk/circuit-route.json" with { type: "json" };
import { buildCourse, clock, mph, clamp, wrap } from "./circuit-course.mjs";
import { advance, newRace } from "./circuit-race.mjs";
import { createRenderer } from "./circuit-render.mjs";
import { engine } from "./circuit-sound.mjs";

const course = buildCourse(route),
  $ = (id) => document.getElementById(id);
const lengthMi = course.length / 5280,
  title = [
    "Mass Ave",
    "Memorial Drive",
    "Gerry’s Landing Road",
    "Fresh Pond Parkway",
    "Concord Avenue",
    "Garden Street",
    "Mass Ave · Harvard Square",
    "Brattle Street",
    "Mount Auburn Street",
    "Mass Ave",
  ];
let world,
  race = newRace(course),
  mode = "grid",
  view = 0,
  count = 0,
  laps = 1,
  sound = false,
  motor,
  starting = false;
const keyCode = {
  ArrowUp: "gas",
  ArrowDown: "brake",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "gas",
  KeyS: "brake",
  KeyA: "left",
  KeyD: "right",
  Space: "boost",
};
const pressed = new Map(),
  input = {};
function hold(id, action) {
  if (action) pressed.set(id, action);
  else pressed.delete(id);
  const keys = new Set(pressed.values());
  for (const k of Object.values(keyCode)) input[k] = keys.has(k);
  for (const el of $("pad").children) el.classList.toggle("down", !!input[el.dataset.key]);
}
function release() {
  pressed.clear();
  hold(null, null);
}
function updateText(id, value) {
  const el = $(id),
    s = String(value);
  if (el.textContent !== s) el.textContent = s;
}
function readRecord() {
  try {
    const v = Number(localStorage.getItem("charles-circuit-v1-" + laps));
    if (v > 0) return v;
  } catch {}
  return Infinity;
}
function best() {
  const value = readRecord();
  $("best").textContent = Number.isFinite(value) ? "Best time  ·  " + clock(value) : "";
}
function choose(n) {
  laps = n;
  best();
  $("single").setAttribute("aria-pressed", String(n === 1));
  $("triple").setAttribute("aria-pressed", String(n === 3));
}
$("single").onclick = () => choose(1);
$("triple").onclick = () => choose(3);

function routeMap() {
  const xs = route.points.map((p) => p[0]),
    ys = route.points.map((p) => p[1]);
  const min = Math.min(...xs),
    max = Math.max(...ys);
  const scale = Math.min(275 / (Math.max(...xs) - min), 198 / (max - Math.min(...ys)));
  const xy = (p) => [(p.x - min) * scale + 12, 12 + (max - p.y) * scale];
  const points = route.points
    .map(([x, y]) =>
      xy({ x, y })
        .map((a) => a.toFixed(1))
        .join(","),
    )
    .join(" ");
  const hues = ["#84ffeb", "#ff704d", "#ffd754", "#88de66"];
  const [x, y] = xy(course.sample(0));
  $("map").innerHTML =
    '<polyline stroke="#061824" stroke-width="14" fill="none" points="' +
    points +
    '"/>' +
    '<polyline stroke="#fff3d9" stroke-width="5.5" stroke-linejoin="round" fill="none" points="' +
    points +
    '"/>' +
    '<polyline id="trace" stroke="#ffd454" pathLength="100" stroke-width="6" stroke-linejoin="round" fill="none" points="' +
    points +
    '"/>' +
    '<path stroke="white" stroke-width="2" fill="#ff5c3c" d="M' +
    x +
    "," +
    y +
    'v-25h22l-5 7 5 7h-22"/>' +
    hues
      .map(
        (color, i) =>
          '<circle id="dot' +
          i +
          '" fill="' +
          color +
          '" stroke="#082031" stroke-width="3" r="' +
          (i ? 7 : 10) +
          '"/>',
      )
      .reverse()
      .join("");
  $("miles").textContent = lengthMi.toFixed(2) + " mi";
  return function () {
    const d = wrap(race.player.d, course.length);
    $("trace").setAttribute("stroke-dasharray", (100 * d) / course.length + " 100");
    race.racers.forEach((r, i) => {
      const el = $("dot" + i),
        [x, y] = xy(course.sample(r.d));
      el.setAttribute("cx", x);
      el.setAttribute("cy", y);
      el.style.display = i && mode === "grid" ? "none" : "";
    });
  };
}
const drawMap = routeMap();
function status(text) {
  updateText("start", text);
}
function show(which) {
  mode = which;
  document.body.dataset.mode = mode;
  $("music").toggleAttribute("paused", mode === "paused");
  const driving = mode === "running" || mode === "count";
  for (const id of ["back", "notes", "menu", "help"]) $(id).hidden = driving;
  for (const id of ["game", "pause", "camera", "pad"]) $(id).hidden = !driving;
  $("again").hidden = mode !== "paused";
  $("distance").hidden = mode === "paused";
  $("intro").hidden = mode === "paused";
  $("touchTip").hidden = mode === "finished";
  if (!driving) {
    release();
    motor?.(false);
    document.body.classList.remove("fast", "bump");
  }
  if (mode === "paused") {
    $("tag").textContent =
      "Lap " + Math.min(laps, race.times.length + 1) + " of " + laps + " · " + clock(race.time);
    $("heading").textContent = "Paused";
    $("best").textContent = "Brake before red turns. Braking also recharges boost.";
    status("Resume  →");
  } else if (mode === "finished") {
    const n = race.rank,
      finish = race.player.finish,
      record = readRecord();
    $("tag").textContent = clock(finish) + "  ·  " + laps + (laps === 1 ? " lap" : " laps");
    $("heading").textContent = ["", "1st place", "2nd place", "3rd place", "4th place"][n];
    $("intro").textContent =
      (finish < record ? "New best!  " : "") + "Fastest lap  ·  " + clock(Math.min(...race.times));
    if (finish < record)
      try {
        localStorage.setItem("charles-circuit-v1-" + laps, finish);
      } catch {}
    best();
    status("Race again  →");
  }
  drawMap();
}
let prev = 0;
async function start(restart = false) {
  if (!world || starting) return;
  $("music").begin?.();
  if (!restart && mode === "paused") {
    prev = performance.now();
    show(count > 0 ? "count" : "running");
    return;
  }
  starting = true;
  $("start").disabled = true;
  try {
    if (mode !== "grid") {
      show("paused");
      status("Returning to Mass Ave");
      await world.jump(0);
    }
    race = newRace(course, laps);
    count = 3;
    prev = performance.now();
    show("count");
    hud();
  } catch (e) {
    fail(e);
  } finally {
    starting = false;
    $("start").disabled = false;
  }
}
function pause() {
  if (starting) return;
  if (mode === "running" || mode === "count") show("paused");
  else if (mode === "paused") start();
}
function camera() {
  view = (view + 1) % 3;
  world.render(race, mode, view);
}
$("camera").onclick = camera;
$("pause").onclick = pause;
$("start").onclick = () => start();
$("again").onclick = () => start(true);
$("sound").onclick = () => {
  try {
    motor ??= engine();
    sound = !sound;
    motor(false);
    $("sound").textContent = sound ? "Engine on" : "Engine off";
    $("sound").setAttribute("aria-pressed", String(sound));
  } catch {
    $("sound").textContent = "No audio";
    $("sound").disabled = true;
  }
};
addEventListener("keydown", (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return;
  const k = e.code,
    action = keyCode[k];
  if ((k === "Space" || k === "Enter") && e.target.closest("a,button") && !$("menu").hidden) return;
  if (action || ["Escape", "Enter", "KeyC", "KeyR", "KeyP"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (k === "Escape" || k === "KeyP") pause();
  if (k === "Enter" && ["grid", "paused", "finished"].includes(mode)) start();
  if (k === "KeyR" && mode !== "grid") start(true);
  if (k === "KeyC" && world && $("menu").hidden) camera();
  if (action) {
    if (mode === "grid" && action === "gas") start();
    if (mode === "running" || mode === "count") hold(k, action);
  }
});
addEventListener("keyup", (e) => hold(e.code, null));
function background() {
  release();
  if (mode === "running" || mode === "count") pause();
}
addEventListener("blur", background);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) background();
});
for (const el of $("pad").children) {
  el.onpointerdown = (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    hold(e.pointerId, el.dataset.key);
  };
  el.onpointercancel = el.onlostpointercapture = el.onpointerup = (e) => hold(e.pointerId, null);
  el.oncontextmenu = (e) => e.preventDefault();
}
function fill(id, fraction) {
  $(id).firstElementChild.style.transform = "scaleX(" + clamp(fraction, 0, 1) + ")";
}
function hud() {
  const { laps } = race;
  const p = race.player,
    turn = course.nextTurn(p.d),
    index = course.leg(p.d);
  updateText("count", count > 0 ? Math.ceil(count) : race.time < 0.75 ? "GO" : "");
  updateText("rank", race.rank);
  updateText("clock", clock(race.time));
  updateText("number", Math.min(laps, race.times.length + 1));
  updateText("of", " / " + laps);
  updateText("street", title[index] || course.legs[index].name);
  updateText("remaining", Math.max(0, laps * lengthMi - p.d / 5280).toFixed(2) + " mi left");
  updateText("mph", Math.round(mph * p.speed));
  updateText("chargeLabel", race.drafting && !race.boost ? "Draft" : "Boost");
  fill("speed", p.speed / 228);
  fill("charge", race.charge);
  fill("progress", p.d / (course.length * laps));
  $("turn").hidden =
    !turn || turn.distance > Math.max(245, p.speed * 3.65) || turn.distance + p.d >= course.length * laps;
  if (!$("turn").hidden) {
    const hard = p.speed > course.sample(p.d).target - 6;
    $("turn").classList.toggle("hard", hard);
    updateText(
      "turn",
      (turn.bend > 0 ? "↱  Right" : "↰  Left") +
        "  ·  " +
        (turn.distance < 28 ? "Now" : Math.round(turn.distance / 10) * 10 + " ft") +
        (hard ? "  ·  Brake" : ""),
    );
  }
  const msg = race.flash
    ? "Outside racing line"
    : race.split
      ? "Lap " + race.times.length + "  ·  " + clock(race.times.at(-1))
      : p.speed < 1 && mode === "running" && !input.gas
        ? "Hold ↑ or Go to accelerate"
        : "";
  $("alert").hidden = !msg;
  updateText("alert", msg);
  document.body.classList.toggle("bump", !!race.flash);
  document.body.classList.toggle("fast", race.boost);
  drawMap();
}
function fail(e) {
  console.error(e);
  show("grid");
  $("intro").textContent = "Couldn’t load the course. Check that WebGL is enabled, then reload the page.";
  $("best").textContent = String(e.message).slice(0, 100);
  status("Reload");
  $("start").disabled = false;
  $("start").onclick = () => location.reload();
}
let samples = 0,
  slow = 0;
function tick(t) {
  if (mode === "running" || mode === "count") {
    const dt = clamp((t - prev) / 1000, 0, 0.125);
    if (mode === "count") {
      count -= dt;
      if (count <= 0) show("running");
    } else {
      advance(race, input, dt);
      if (race.player.finish !== null) show("finished");
    }
    const p = race.player;
    if (sound) motor(mode === "running", p.speed, input.gas, race.boost, p.hit, input.brake);
    if (mode !== "finished") hud();
    world.render(race, mode, view);
    if (dt > 0.032) slow++;
    if (++samples === 90 && slow > 42) world.quality(0.73);
  }
  prev = t;
  requestAnimationFrame(tick);
}
addEventListener("resize", () => {
  if (world) {
    world.resize();
    world.render(race, mode, view);
  }
});
async function boot() {
  choose(1);
  drawMap();
  world = await createRenderer($("view"), course, status);
  world.render(race, mode, view);
  $("start").disabled = false;
  status("Start race  →");
  requestAnimationFrame(tick);
}
boot().catch(fail);
