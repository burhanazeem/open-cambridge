// A destination for the person or vehicle already in motion. The planned
// commute has its own saved time, traveler and route. Nothing here borrows
// them or writes a destination to storage, a share link or a remote service.
import { approach, groundGuide, flightGuide } from "./commute-guide.mjs";
import { distanceText, exact, likely, nextOption, problemText } from "./commute-panel.mjs";

const verbs = { drive: "Drive", bike: "Bike", walk: "Walk", drone: "Fly" };
const failure = "The route is blocked. You have control.";
const stopped = (mode, me) => mode === "drone" || Math.abs(me.speed ?? 0) < .8;

export function currentTrip({ actor, load, blocked, survey, traffic, update, release }) {
  let trip = null;
  function end(message, manual = false) {
    if (!trip) return;
    trip = null;
    release(message, manual);
  }
  function available() {
    const now = actor();
    return now && trip && now.mode === trip.mode && now.vehicle === trip.vehicle ? now : null;
  }
  function open() {
    const current = actor();
    if (!current) return false;
    const { mode, vehicle } = current;
    trip = { mode, vehicle, phase: "editing" };
    update(trip);
    return true;
  }
  function retry(reason) {
    trip = { mode: trip.mode, vehicle: trip.vehicle, phase: "editing" };
    update(trip, reason);
  }
  async function choose(to) {
    if (!trip || trip.phase !== "editing" || !to) return;
    const request = trip = { ...trip, phase: "loading", to };
    update(trip);
    try {
      const tools = request.mode === "drone" ? {} : await load(request.mode);
      if (request !== trip) return;
      if (!available()) return end();
      request.tools = tools;
      request.phase = "stopping";
      request.wait = 0;
    } catch {
      if (trip === request) retry(problemText("failed", trip.mode));
    }
  }
  function plan(me) {
    const { mode, tools, to } = trip;
    if (mode === "drone") return flightGuide(me, to, survey);
    const obstacle = (x, y) => blocked(mode, x, y);
    const result = approach(tools, me, to, mode, obstacle);
    if (!result.ok) {
      retry(result.reason === "same" ? "You’re already at that location." : problemText(result.reason, mode));
      return;
    }
    const guide = groundGuide(mode, me, result.path, obstacle);
    if (!guide) retry("Can’t reach this route from here. Move closer to a street and try again.");
    return guide;
  }
  function tick(dt, manual) {
    if (!trip) return;
    const current = available();
    if (!current) return end();
    const { me, mode } = current;
    if (manual && trip.phase === "moving") return end("You have control.", true);
    if (me.failed || me.crashed || me.bumped || me.landedHard) return end(failure);
    // Do not compute the route from an earlier, still-moving position.
    // Waiting, typing and planning issue a brake (or a hover) each frame.
    if (trip.phase === "stopping") {
      trip.wait += dt;
      if (stopped(mode, me)) {
        let guide;
        try { guide = plan(me); }
        catch { retry(problemText("begin", mode)); }
        if (guide) {
          trip.guide = guide;
          trip.phase = "moving";
          trip.left = guide.length;
          trip.remaining = 0;
          update(trip);
        }
      } else if (trip.wait > 10) retry("Come to a stop first, then try again.");
    }
    if (trip.phase !== "moving") return {};
    const cmd = trip.guide.next(me, dt, mode === "drive" ? traffic() : []);
    if (cmd.problem) return end(failure);
    if (cmd.done) return end((mode === "drone" ? "Hovering over " : "Arrived near ") + trip.to.label + ".");
    trip.left = cmd.left;
    trip.remaining -= dt;
    if (trip.remaining <= 0 || trip.yielding !== cmd.yielding) {
      trip.remaining = .25;
      trip.yielding = cmd.yielding;
      update(trip);
    }
    return cmd;
  }
  return { open, choose, end, tick, get trip() { return trip; } };
}

export function destinationPanel($, api) {
  const dialog = $("destination"), field = $("destinationField"), list = $("destinationResults");
  const message = $("destinationMessage"), submit = $("destinationGo");
  const launch = [$("destinationOpen"), $("destinationRide")];
  let hits = [], active = -1, moving = false;
  function clearList() {
    active = -1;
    hits = [];
    field.removeAttribute("aria-activedescendant");
    field.setAttribute("aria-expanded", "false");
    list.replaceChildren();
    list.hidden = true;
  }
  function status(now) {
    const text = now ? (now.yielding ? "Waiting for traffic" : distanceText(now.left) + " left") : "";
    for (const id of ["destinationStatus", "destinationMobile"]) {
      const element = $(id);
      element.hidden = !now;
      if (moving !== !!now) {
        element.firstElementChild.textContent = now?.to.label ?? "";
        element.title = now?.to.label ?? "";
      }
      if (element.lastElementChild.textContent !== text) element.lastElementChild.textContent = text;
    }
    if (moving === !!now) return;
    moving = !!now;
    document.body.toggleAttribute("data-guided", moving);
    for (const button of launch) {
      button.textContent = moving ? "Cancel" : "Go to";
      button.title = moving ? "Cancel route (Esc)" : "Go to an address (N)";
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-keyshortcuts", moving ? "Escape" : "N");
      button.setAttribute("aria-haspopup", moving ? "false" : "dialog");
    }
  }
  function close() {
    if (dialog.open) dialog.close();
    field.value = "";
    clearList();
    api.focus();
  }
  const controller = currentTrip({
    ...api,
    release(message, manual) {
      status(null);
      close();
      api.release(message, manual);
    },
    update(trip, error) {
      if (trip.phase === "moving") {
        if (!moving) close();
        status(trip);
        return;
      }
      const waiting = trip.phase !== "editing";
      field.readOnly = waiting;
      submit.disabled = waiting;
      if (waiting) {
        clearList();
        message.textContent = "Finding a route from your current position…";
        return;
      }
      $("destinationTitle").textContent = verbs[trip.mode] + " to an address";
      submit.textContent = verbs[trip.mode] + " there";
      message.textContent = error || (trip.mode === "drone" ? "Fly from here and hover above your destination."
        : "Start here and follow a mapped route. Steer to take over.");
      if (!dialog.open) dialog.showModal();
      field.focus({ preventScroll: true });
      field.select();
    },
  });
  function take(place) {
    if (!place) {
      message.textContent = hits.length ? "Choose an address from the list." : "Type a Cambridge address or place.";
      field.focus();
      return;
    }
    field.value = place.label;
    controller.choose(place);
  }
  field.oninput = () => {
    clearList();
    const value = field.value.trim();
    if (value) hits = api.search(value);
    message.textContent = !value ? "Type a Cambridge address or place."
      : !hits.length ? "No matching address. Try another number or street."
      : likely(hits) ? "Choose a match or press Enter." : "Closest matches. Choose one to continue.";
    list.replaceChildren(...hits.map((place, i) => {
      const li = document.createElement("li");
      li.textContent = place.label;
      li.id = "destinationOption" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.onclick = () => take(place);
      return li;
    }));
    list.hidden = !hits.length;
    field.setAttribute("aria-expanded", String(!!hits.length));
  };
  field.onkeydown = e => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = nextOption(e.key, active, hits.length);
      for (const [i, item] of [...list.children].entries()) item.setAttribute("aria-selected", String(i === active));
      const row = list.children[active];
      if (row) {
        field.setAttribute("aria-activedescendant", row.id);
        row.scrollIntoView({ block: "nearest" });
      }
    }
  };
  $("destinationForm").onsubmit = e => {
    e.preventDefault();
    take(hits[active] ?? exact(hits, field.value) ?? likely(hits));
  };
  dialog.oncancel = e => { e.preventDefault(); controller.end(); };
  $("destinationClose").onclick = () => controller.end();
  $("destinationPlanner").onclick = () => { controller.end(); api.planner(); };
  function open() {
    if (controller.trip) return controller.end("Route canceled. You have control.");
    if (!api.actor()) return api.planner();
    const query = api.prepare();
    if (!controller.open()) return api.planner();
    if (query) {
      field.value = query;
      field.oninput();
    }
  }
  for (const button of launch) button.onclick = open;
  return { open, tick: controller.tick, cancel: controller.end, get active() { return !!controller.trip; } };
}
