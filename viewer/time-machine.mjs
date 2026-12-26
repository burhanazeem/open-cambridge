import { solarPosition } from "./live-weather.js";
import { dayBounds, firstDay, lastDay, lastInstant, instants, localFields, skyInstant, skyURL } from "./sky-clock.mjs";

const bearing = degrees => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(degrees / 45) % 8];

// Cheap solar samples color the time rail, including the shorter and longer DST days.
// The 3D sky itself uses the observer's position and the exact selected instant.
function rail(start, end) {
  const stops = Array.from({ length: 49 }, (_, i) => {
    const { elevation } = solarPosition(new Date(start + (end - start) * i / 48));
    return elevation < -10 ? "#273455" : elevation < -4 ? "#856f91" :
      elevation < 3 ? "#ef996a" : elevation < 10 ? "#f6d691" : "#86c9de";
  });
  return "linear-gradient(90deg," + stops.join(",") + ")";
}

function sight(button, name, body) {
  const { altitude, azimuth } = body;
  button.disabled = altitude < 0;
  button.querySelector("span").textContent = altitude < 0 ? "Down" : Math.round(altitude) + "° " + bearing(azimuth);
  const phase = body.fraction == null ? "" : ", " + Math.round(100 * body.fraction) + "% illuminated";
  button.title = name + " at " + altitude.toFixed(1) + "° altitude, " + azimuth.toFixed(1) + "° true bearing" + phase;
  button.setAttribute("aria-label", (altitude < 0 ? "Below horizon. " : "Look toward the ") + button.title);
}

export function createTimeMachine(root, { change, live, aim, view }) {
  const get = id => root.querySelector("#" + id);
  const day = get("skyDate"), time = get("skyTime"), slider = get("skyRail");
  const play = get("skyPlay"), speed = get("skySpeed"), fold = get("skyFold");
  const copy = get("skyCopy"), repeat = get("skyRepeat"), error = get("skyError");
  const restore = get("skyRestore"), sun = get("skySun"), moon = get("skyMoon");
  let ms = skyInstant(new URLSearchParams(location.search));
  let start, end, playing = false, lastFrame, lastURL = 0, messageTimer, copyVersion = 0;
  day.min = firstDay;
  day.max = lastDay;

  function save(force = true) {
    const now = performance.now();
    if (root.hidden || (!force && now - lastURL < 300)) return;
    const url = skyURL(location.href, "time", ms);
    if (url.href !== location.href) history.replaceState(null, "", url);
    lastURL = now;
  }
  function clearCopy() {
    copyVersion++;
    clearTimeout(messageTimer);
    if (copy.textContent !== "Copy link") copy.textContent = "Copy link";
  }
  function validation(message = "") {
    const invalid = !!message, invalidDay = !day.validity.valid;
    play.disabled = copy.disabled = slider.disabled = invalid;
    day.setAttribute("aria-invalid", String(invalid && invalidDay));
    time.setAttribute("aria-invalid", String(invalid && (!invalidDay || !time.validity.valid)));
    error.hidden = restore.hidden = !invalid;
    if (error.textContent !== message) error.textContent = message;
    if (invalid) {
      const local = localFields(ms);
      restore.textContent = "Restore " + local.day + " · " + local.time + " " + local.zone;
      repeat.hidden = true;
      sun.disabled = moon.disabled = true;
      get("skyZone").textContent = "—";
      get("skySummary").textContent = "Check date and time";
    }
  }
  function showFields() {
    const local = localFields(ms);
    if (!(ms >= start && ms < end)) {
      [start, end] = dayBounds(local.day);
      slider.max = (end - start) / 1000 - 1;
      slider.style.setProperty("--rail", rail(start, end));
    }
    if (day.value !== local.day) day.value = local.day;
    if (time.value !== local.time) time.value = local.time;
    slider.value = Math.floor((ms - start) / 1000);
    slider.setAttribute("aria-valuetext", local.time + " " + local.zone);
    get("skyZone").textContent = local.zone;
    get("skySummary").textContent = local.day + " · " + local.time + " " + local.zone;
    repeat.hidden = instants(local.day, local.time).length < 2;
    if (!error.hidden) validation();
  }
  function setTime(value, force = true) {
    if (!playing) clearCopy();
    ms = Math.min(value, lastInstant);
    showFields();
    save(force);
    change();
  }
  function setPlaying(on) {
    if (on) clearCopy();
    playing = on;
    lastFrame = performance.now();
    play.textContent = on ? "Ⅱ  Pause" : "▶  Play";
    play.setAttribute("aria-label", on ? "Pause sky" : "Play sky");
    if (!on) save();
  }
  function edit() {
    if (playing) setPlaying(false);
    // Check native constraints first. A partial year is not a Cambridge wall time.
    const times = day.validity.valid && time.validity.valid ? instants(day.value, time.value) : [];
    if (!times.length) {
      clearCopy();
      validation(!day.validity.valid ? "Choose a date from 1600 to 2200." :
        !time.validity.valid ? "Enter a complete time." : "That time is skipped in Cambridge. Choose another time.");
      return;
    }
    // Prefer the same UTC offset when editing within the repeated hour.
    const zone = localFields(ms).zone;
    const value = times.find(t => localFields(t).zone === zone) ?? times[0];
    if (value !== ms || !error.hidden) setTime(value);
  }
  for (const field of [day, time]) {
    field.onfocus = () => setPlaying(false);
    field.oninput = field.onchange = edit;
  }
  function restoreLast() {
    const field = day.validity.valid ? time : day;
    setTime(ms);
    field.focus();
  }
  restore.onclick = restoreLast;
  repeat.onclick = () => {
    setPlaying(false);
    const times = instants(day.value, time.value);
    if (times.length === 2) setTime(times.find(t => t !== Math.floor(ms / 1000) * 1000));
  };
  slider.oninput = () => {
    if (playing) setPlaying(false);
    setTime(start + slider.valueAsNumber * 1000, false);
  };
  slider.onchange = () => save();
  play.onclick = () => {
    if (play.disabled || root.hidden) return;
    if (ms >= lastInstant) setTime(start);
    setPlaying(!playing);
  };
  get("skyLive").onclick = live;
  const about = get("skyAbout"), notes = get("skyNotes");
  about.onclick = () => {
    notes.hidden = !notes.hidden;
    about.setAttribute("aria-expanded", String(!notes.hidden));
    if (!notes.hidden) notes.scrollIntoView({ block: "nearest" });
  };
  function pointAt(which) {
    clearCopy();
    aim(which);
    const box = root.getBoundingClientRect();
    if (box.left < innerWidth / 2 && box.top < innerHeight / 2 && box.bottom > innerHeight / 2) {
      expand(false);
      fold.focus();
    }
  }
  sun.onclick = () => pointAt("sun");
  moon.onclick = () => pointAt("moon");
  function expand(on) {
    fold.setAttribute("aria-expanded", String(on));
    fold.setAttribute("aria-label", on ? "Collapse time controls" : "Expand time controls");
    fold.setAttribute("aria-describedby", on ? "skyZone" : "skySummary");
    get("skyFields").hidden = !on;
  }
  fold.onclick = () => expand(get("skyFields").hidden);
  root.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      if (!error.hidden && !get("skyFields").hidden) return restoreLast();
      expand(false);
      fold.focus();
    }
  });
  copy.onclick = async () => {
    if (copy.disabled || root.hidden) return;
    setPlaying(false);
    const request = ++copyVersion;
    const url = new URL(location.href);
    const camera = view();
    if (camera) url.searchParams.set("skyView", camera.map(deg => deg.toFixed(3)).join(","));
    else url.searchParams.delete("skyView");
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(location.href);
      if (request !== copyVersion) return;
      copy.textContent = "Copied";
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => { copy.textContent = "Copy link"; }, 1800);
    } catch {
      if (request === copyVersion) window.prompt("Copy this sky link", url.href);
    }
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden && playing) setPlaying(false); });
  return {
    get instant() { return ms; },
    get active() { return !root.hidden; },
    collapse() { expand(false); },
    restore(params) {
      root.hidden = true;
      clearCopy();
      setPlaying(false);
      ms = skyInstant(params);
    },
    show(on) {
      if (on === !root.hidden) return;
      root.hidden = !on;
      clearCopy();
      setPlaying(false);
      if (on) {
        expand(true);
        showFields();
      }
    },
    tick() {
      if (!playing) return;
      const now = performance.now();
      if (now - lastFrame < 60) return;
      const next = ms + (now - lastFrame) * Number(speed.value);
      lastFrame = now;
      if (Math.floor(ms / 1000) === Math.floor(next / 1000)) ms = next;
      else setTime(next, false);
      if (ms >= lastInstant) setPlaying(false);
    },
    report(sky) {
      sight(sun, "Sun", sky.sun);
      sight(moon, "Moon", sky.moon);
      if (!error.hidden) sun.disabled = moon.disabled = true;
      const { fraction, limb } = sky.moon;
      get("skyLit").textContent = Math.round(100 * fraction) + "%";
      // The projected terminator is half an ellipse. Rotate it from the
      // right edge of the icon to the bright limb in the observer's sky.
      const width = Math.abs(2 * fraction - 1) * 8;
      const arc = "A" + width + " 8 0 0 " + Number(fraction > .5) + " 10 2";
      get("skyPhase").setAttribute("d", "M10 2 A8 8 0 0 1 10 18 " + arc + "Z");
      get("skyPhase").setAttribute("transform", "rotate(" + limb + " 10 10)");
    },
  };
}
