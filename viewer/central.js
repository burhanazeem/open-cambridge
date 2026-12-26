import data from "../walk/central-counts.json";
import { DAY, INTERVAL, actorsAt, clock, parseTime, peak, scheduleDay, summarize } from "./central-playback.mjs";
import { legNames } from "./central-paths.mjs";
import { centralCamera } from "./central-camera.js";
import { planView } from "./central-plan.mjs";

const $ = (id) => document.getElementById(id);
const directions = ["WE", "WS", "EW", "EN", "NS", "NW", "SN", "SE"];
const names = { W: "Mass Ave W", E: "Mass Ave E", N: "Prospect", S: "Square" };
const name = (pair) => names[pair[0]] + " → " + names[pair[1]];
const params = new URLSearchParams(location.hash.slice(1));
let view = ["curb", "plan"].includes(params.get("view")) ? params.get("view") : "aerial";
let route = directions.includes(params.get("route")) ? params.get("route") : "";
let running = !matchMedia("(prefers-reduced-motion: reduce)").matches && !params.has("paused");
const { bins } = data;
const day = scheduleDay(bins);
const counts = (filter) => bins.map(({ movements }) =>
  summarize(movements.filter(([a,b]) => !filter || filter === a + b)));
const totals = counts("");
const byRoute = new Map(directions.map(key => [key, counts(key)]));
let rows, bars, selected = -1, lastSecond = -1, draw, lastFrame, dirty = true;
let time = parseTime(params.get("at"), peak(totals, "all") * INTERVAL + 17);
const bin = () => Math.floor(time / INTERVAL);
const buttons = new Map();

function remember() {
  const state = new URLSearchParams({ at: clock(time, true), view });
  if (route) state.set("route", route);
  if (!running) state.set("paused", "1");
  history.replaceState(null, "", "#" + state);
}

function refresh() {
  dirty = true;
  const i = bin();
  if (i !== selected) {
    if (selected >= 0) bars[selected].classList.remove("active");
    selected = i;
    bars[i].classList.add("active");
    $("interval").textContent = bins[i].time + "–" + clock((i + 1) * INTERVAL);
    $("total").textContent = rows[i].all;
    $("unit").textContent = rows[i].all === 1 ? "movement" : "movements";
    for (const key of ["car", "bus", "truck", "bike"]) $(key).textContent = rows[i][key];
    for (const [key, button] of buttons) {
      const n = byRoute.get(key)[i].all;
      button.lastChild.textContent = n;
      button.style.setProperty("--share", (100 * n / totals[i].all) + "%");
      button.setAttribute("aria-pressed", key === route);
    }
  }
  if (Math.floor(time) === lastSecond) return;
  lastSecond = Math.floor(time);
  $("clock").textContent = clock(time, true);
  $("seek").value = lastSecond;
  $("seek").setAttribute("aria-valuetext", clock(time, true) + ", " + rows[i].all + " " + $("unit").textContent + " in this interval");
  $("cursor").style.left = (time / DAY * 100) + "%";
  $("prev").disabled = i === 0;
  $("next").disabled = i === bins.length - 1;
}

function showDirections(open) {
  $("turns").setAttribute("aria-expanded", open);
  $("turns").textContent = open ? "Close" : "Directions";
}
function filter(key) {
  route = key;
  rows = byRoute.get(key) || totals;
  selected = lastSecond = -1;
  $("sum").textContent = rows.reduce((n, row) => n + row.all, 0).toLocaleString("en-US");
  const max = rows[peak(rows, "all")].all;
  bars = rows.map(({ all }) => {
    const bar = document.createElement("div");
    bar.style.height = (100 * all / max) + "%";
    return bar;
  });
  $("bars").replaceChildren(...bars);
  $("clear").hidden = !key;
  $("all").disabled = !key;
  $("clear").textContent = key ? name(key) + " ×" : "";
  $("bikes").disabled = !rows.some(row => row.bike);
  showDirections(false);
  refresh();
  remember();
}

function play(value) {
  running = value;
  lastFrame = performance.now();
  $("play").setAttribute("aria-label", value ? "Pause" : "Play");
  remember();
}
function seek(value) {
  time = Math.min(DAY - 1, Math.max(0, value));
  lastFrame = performance.now();
  refresh();
}
function jump(i) {
  seek(i * INTERVAL);
  remember();
}

for (const key of directions) {
  const button = document.createElement("button");
  buttons.set(key, button);
  button.className = "columns";
  button.title = legNames[key[0]] + " → " + legNames[key[1]];
  for (const label of [names[key[0]], "→", names[key[1]], ""]) {
    const span = document.createElement("span");
    span.textContent = label;
    button.append(span);
  }
  button.onclick = () => filter(route === key ? "" : key);
  $("routes").append(button);
}
$("clear").onclick = $("all").onclick = () => filter("");
$("turns").onclick = () => showDirections($("turns").getAttribute("aria-expanded") !== "true");
$("play").onclick = () => {
  if (!running && time >= DAY - 1) seek(0);
  play(!running);
};
$("prev").onclick = () => jump(bin() - 1);
$("next").onclick = () => jump(bin() + 1);
$("peak").onclick = () => jump(peak(rows, "all"));
$("bikes").onclick = () => jump(peak(rows, "bike"));
$("seek").oninput = () => seek(Number($("seek").value));
$("seek").onchange = remember;
$("seek").onkeydown = e => {
  if (e.key !== "PageUp" && e.key !== "PageDown") return;
  e.preventDefault();
  jump(Math.min(95, Math.max(0, bin() + (e.key === "PageUp" ? 1 : -1))));
};
let scrubbing = false;
$("seek").onpointerdown = e => {
  $("seek").setPointerCapture(e.pointerId);
  scrubbing = true;
};
$("seek").onlostpointercapture = () => { scrubbing = false; lastFrame = performance.now(); };
$("seek").onpointermove = e => {
  const box = $("chart").getBoundingClientRect(), x = e.clientX - box.left;
  const i = Math.max(0, Math.min(95, Math.floor(96 * x / box.width)));
  $("tip").hidden = false;
  $("tip").textContent = bins[i].time + " · " + rows[i].all;
  $("tip").style.left = Math.max(55, Math.min(box.width - 55, x)) + "px";
};
$("seek").onpointerleave = () => $("tip").hidden = true;
$("about").onclick = () => $("notes").showModal();
$("notes").onclose = () => lastFrame = performance.now();
addEventListener("keydown", e => {
  if (e.code === "Space" && !e.repeat && !e.target.matches("button,select,input") && !$("notes").open) {
    e.preventDefault();
    $("play").click();
  }
});
document.addEventListener("visibilitychange", () => lastFrame = performance.now());
new ResizeObserver(() => dirty = true).observe($("stage"));

function tick(now) {
  if (running && !scrubbing && !$("notes").open && !document.hidden) {
    time += Math.max(0, now - lastFrame) / 1000 * Number($("speed").value);
    if (time >= DAY) {
      time = DAY - 1;
      play(false);
    }
    refresh();
  }
  lastFrame = now;
  if (dirty) {
    draw(actorsAt(day, time, route), route);
    dirty = false;
  }
  requestAnimationFrame(tick);
}

async function start() {
  filter(route);
  play(running);
  try {
    const camera = await centralCamera($("view"), view, (mode) => {
      if (mode) { view = mode; remember(); }
      dirty = true;
    });
    draw = camera.draw;
    if (camera.missing) $("simulation").textContent += " · Some buildings simplified";
  } catch (error) {
    console.warn("3D unavailable, using the street diagram.", error);
    const canvas = $("view").cloneNode();
    $("view").replaceWith(canvas);
    canvas.setAttribute("aria-label", "Illustrated traffic diagram");
    canvas.style.cursor = "default";
    document.querySelector(".cameras").hidden = $("zoom").hidden = true;
    $("simulation").textContent = "2D diagram · Simulated movement";
    draw = planView(canvas);
  }
  $("loading").hidden = true;
  lastFrame = performance.now();
  tick(lastFrame);
}
start().catch(error => {
  console.error(error);
  $("loading").hidden = false;
  $("loading").textContent = "Unable to start the replay. Reload to try again.";
});
