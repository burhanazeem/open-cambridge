import { DAY, INTERVAL, actorsAt, clock, parseTime, peak, scheduleDay } from "./central-playback.mjs";
import { replayCamera } from "./central-camera.js";
import { planView } from "./central-plan.mjs";
import { dataFile } from "./context.js";
import { findSite, study, describeLegs } from "./traffic-sites.mjs";
import { geometry } from "./traffic-paths.mjs";
import { intersectionPicker } from "./traffic-picker.js";

const $ = id => document.getElementById(id);
const count = n => n.toLocaleString("en-US");
const buttons = new Map();
const bin = () => Math.floor(time / INTERVAL);
const missing = i => !site.bins[i].movements.length;
const params = () => new URLSearchParams(location.hash.slice(1));
let site, view, route, time, running, draw, camera, diagram = false;
let rows, bars, selected = -1, lastSecond = -1, lastFrame, dirty = true;
let loading = false, queued;

function remember() {
  if (loading || !site) return;
  const state = new URLSearchParams({ at: clock(time, true), view });
  if (site.slug !== "central") state.set("site", site.slug);
  if (route) state.set("route", route);
  if (!running) state.set("paused", "1");
  history.replaceState(null, "", "#" + state);
}

function refresh() {
  dirty = true;
  const i = bin(), gap = missing(i);
  if (i !== selected) {
    if (selected >= 0) bars[selected].classList.remove("active");
    selected = i;
    bars[i].classList.add("active");
    $("interval").textContent = site.bins[i].time + "–" + clock((i + 1) * INTERVAL);
    $("status").textContent = gap ? "Missing" : "Counted";
    $("gap").hidden = !gap;
    $("total").textContent = gap ? "—" : rows[i].all;
    $("unit").textContent = gap ? "No report" : rows[i].all === 1 ? "movement" : "movements";
    $("unclassified").hidden = !rows[i].other;
    for (const key of ["car", "bus", "truck", "bike", "other"])
      $(key).textContent = gap ? "—" : rows[i][key] || 0;
    for (const [key, button] of buttons) {
      const n = site.routes.get(key).rows[i].all;
      button.lastChild.textContent = gap ? "—" : n;
      button.style.setProperty("--share", (100 * n / (site.totals[i].all || 1)) + "%");
      button.setAttribute("aria-pressed", key === route);
    }
  }
  if (Math.floor(time) === lastSecond) return;
  lastSecond = Math.floor(time);
  $("clock").textContent = clock(time, true);
  $("seek").value = lastSecond;
  $("seek").setAttribute("aria-valuetext", clock(time, true) + ", " +
    (gap ? "no report" : rows[i].all + " " + $("unit").textContent) + " in this interval");
  $("cursor").style.left = (time / DAY * 100) + "%";
  $("prev").disabled = i === 0;
  $("next").disabled = i === site.bins.length - 1;
}

function showDirections(open) {
  $("turns").setAttribute("aria-expanded", open);
  $("turns").textContent = open ? "Close" : "Directions";
}

function filter(key) {
  const entry = site.routes.get(key);
  route = entry?.key || "";
  rows = entry?.rows || site.totals;
  selected = lastSecond = -1;
  $("sum").textContent = count(rows.reduce((n, row) => n + row.all, 0));
  const max = rows[peak(rows, "all")].all;
  bars = rows.map(({all}, i) => {
    const bar = document.createElement("div");
    if (missing(i)) bar.className = "missing";
    else bar.style.height = (100 * all / (max || 1)) + "%";
    return bar;
  });
  $("bars").replaceChildren(...bars);
  $("clear").hidden = !entry;
  $("all").disabled = !entry;
  $("clear").textContent = entry ? entry.label + " ×" : "";
  $("bikes").disabled = !rows.some(row => row.bike);
  showDirections(false);
  refresh();
  remember();
}

function describe() {
  const central = site.slug === "central";
  document.title = site.title + " · Traffic replay · Open Cambridge";
  $("location").textContent = site.title;
  $("walk").href = "walk.html#" + (central ? "place=central" : "point=" + site.center.map(Math.round).join(","));
  $("day-counts").textContent = site.title + " recorded " + count(site.motor) +
    " motor vehicle movements and " + count(site.bicycle) + " bicycle movements in " +
    (96 - site.missing.length) + " of 96 intervals.";
  $("coverage").hidden = !site.missing.length;
  $("coverage").textContent = (96 - site.missing.length) + "/96 intervals · Gaps at " + site.missing.join(", ");
  const note = {
    "garden-mass": "The north exit is drawn via the Garden Street turnaround toward Peabody. This routing is uncertain.",
    "mass-somerville": "* The west arm is drawn at Porter Road, offset from Somerville Avenue. Its assignment is approximate.",
    "homer-mount-auburn": "The City’s sensor pin is about 260 feet from this junction. The replay uses the named intersection.",
    "cambridge-springfield": "The replay follows the offset between Springfield and Hampshire streets.",
    "binney-fulkerson": "The replay follows the offset between Fulkerson Street and Galilei Way.",
  }[site.slug] || "";
  $("leg-note").textContent = note;
  $("leg-note").hidden = !note;
  $("interpretation").textContent = "Street labels and turn paths interpret the sensor’s directional codes. " + note;
  $("pedestrians").textContent = central
    ? "The separate pedestrian series reports 12,297 counts for the date, without quarter-hour directions. Pedestrians are excluded."
    : "Pedestrians are excluded. The directional feed lacks consistent pedestrian coverage across sites.";
  $("download").href = central ? "sources/Central-Square-turns-2026-12-16.csv" : site.file;
  $("download").textContent = central ? "Download City rows (CSV)" : "Download counts (JSON)";
  $("source").href = site.source.url;
  buttons.clear();
  $("routes").replaceChildren();
  for (const r of site.entries) {
    const button = document.createElement("button");
    buttons.set(r.key, button);
    button.className = "columns";
    button.title = r.description;
    for (const label of [r.origin, "→", r.destination, ""]) {
      const span = document.createElement("span");
      span.textContent = label;
      button.append(span);
    }
    button.onclick = () => filter(route === r.key ? "" : r.key);
    $("routes").append(button);
  }
  document.querySelector("aside").scrollTop = $("directions").scrollTop = 0;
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
  $("tip").textContent = site.bins[i].time + " · " + (missing(i) ? "No report" : rows[i].all);
  $("tip").style.left = Math.max(55, Math.min(box.width - 55, x)) + "px";
};
$("seek").onpointerleave = () => $("tip").hidden = true;
$("about").onclick = () => $("notes").showModal();
$("notes").onclose = () => lastFrame = performance.now();
addEventListener("keydown", e => {
  if ($("loading").hidden && e.code === "Space" && !e.repeat && !e.target.matches("button,select,input") && !loading && !$("picker").open && !$("notes").open) {
    e.preventDefault();
    $("play").click();
  }
});
document.addEventListener("visibilitychange", () => lastFrame = performance.now());
new ResizeObserver(() => {
  $("stage").parentNode.style.setProperty("--stage-height", $("stage").offsetHeight + "px");
  dirty = true;
}).observe($("stage"));

function tick(now) {
  if (running && !scrubbing && !loading && !$("picker").open && !$("notes").open && !document.hidden) {
    time += Math.max(0, now - lastFrame) / 1000 * Number($("speed").value);
    if (time >= DAY) {
      time = DAY - 1;
      play(false);
    }
    refresh();
  }
  lastFrame = now;
  if ($("loading").hidden && dirty && draw) {
    draw(actorsAt(site.day, time, route), route);
    dirty = false;
  }
  requestAnimationFrame(tick);
}

const browse = intersectionPicker(slug => {
  if ($("loading").hidden) remember();
  const state = params();
  state.set("site", slug);
  state.delete("route");
  history.pushState(null, "", "#" + state);
  loadLocation(state, running);
});
$("choose").onclick = $("browse").onclick = () => browse($("loading").hidden ? findSite(site.slug) : null, camera);
$("picker").onclose = () => lastFrame = performance.now();

async function scene(next, preset) {
  if (!diagram) {
    try {
      let missing;
      if (camera) missing = await camera.move(next, preset);
      else {
        camera = await replayCamera($("view"), next, preset, mode => {
          if (mode) { view = mode; remember(); }
          dirty = true;
        });
        missing = camera.missing;
      }
      $("simulation").textContent = "Simulated movement" + (missing ? " · Some buildings simplified" : "");
      return camera.draw;
    } catch (error) {
      console.warn("3D unavailable, using the street diagram.", error);
      diagram = true;
      const canvas = $("view").cloneNode();
      $("view").replaceWith(canvas);
      document.querySelectorAll("#stage .street").forEach(el => el.remove());
      canvas.setAttribute("aria-label", "Illustrated traffic diagram");
      canvas.style.cursor = "default";
      document.querySelector(".cameras").hidden = $("zoom").hidden = true;
      $("simulation").textContent = "2D diagram · Simulated movement";
    }
  }
  return planView($("view"),next);
}

// A back/forward gesture can arrive while tiles for another site are loading.
// Serialize scene changes and apply only the latest pending navigation.
async function loadLocation(state, playAfter) {
  if (loading) { queued = [state, playAfter]; return; }
  $("picker").close();
  $("notes").close();
  loading = true;
  const meta = findSite(state.get("site"));
  $("loading").hidden = false;
  $("loading").textContent = "Loading " + meta.title + "…";
  $("tip").hidden = true;
  const controls = document.querySelectorAll("header, #about, #walk, aside, footer, .cameras, #zoom, #view, #clear");
  for (const el of controls) el.inert = true;
  try {
    const data = await dataFile(meta.file);
    const next = {...meta, ...geometry(meta.slug), ...study(meta,data), bins: data.bins, source: data.source};
    next.axes = describeLegs(next);
    next.day = scheduleDay(next.bins,next);
    const preset = ["curb","plan"].includes(state.get("view")) ? state.get("view") : "aerial";
    draw = await scene(next,preset);
    site = next;
    view = preset;
    time = parseTime(state.get("at"), peak(site.totals,"all") * INTERVAL + 17);
    describe();
    filter(state.get("route"));
    play(playAfter ?? (!matchMedia("(prefers-reduced-motion: reduce)").matches && !state.has("paused")));
    $("loading").hidden = true;
    for (const el of controls) el.inert = false;
  } catch (error) {
    console.error(error);
    running = false;
    const retry = document.createElement("button");
    retry.textContent = "Try again";
    retry.onclick = () => loadLocation(state,playAfter);
    $("loading").replaceChildren("Couldn’t load " + meta.title + ".", retry);
    document.querySelector("header").inert = false;
    $("about").inert = $("walk").inert = true;
  } finally {
    loading = false;
    if (queued) {
      const args = queued;
      queued = null;
      loadLocation(...args);
    } else if ($("loading").hidden) remember();
  }
}

addEventListener("hashchange", () => loadLocation(params()));
loadLocation(params());
requestAnimationFrame(tick);
