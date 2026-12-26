// The parcel map and Walk share one board, a selected trip and its upcoming
// stops. Each surface owns its camera and the lifetime of its vehicle layers.
import { liveSession, LIVE_STALE_MS } from "./rail.js";
import { catalog, delayColors, delayStyle, isRail, localTime, predictions, predictionUrl,
  rideTarget, validId } from "./trip-data.js";

async function json(url, signal) {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw Error("Unavailable");
  return response.json();
}
function el(kind, className, text) {
  const item = document.createElement(kind);
  item.className = className;
  if (text != null) item.textContent = text;
  return item;
}
function badge(route) {
  const name = route.replace("Green-", "").replace("CR-", "");
  const b = el("span", "tp-badge", name);
  if (isRail(route)) b.dataset.line = route.split("-")[0];
  return b;
}

export function createTrips({ mode, onFollow, onLeave, onLocate, onColors, onChange, onClose }) {
  const map = mode === "map";
  let places, catalogRequest, revision = 0, board, trip, following, rows = [], routeFilter = "";
  let desired = false, reason = "", focusReturn, ready = false, timestamp = 0, expiry;
  const panel = el("section", "tp-" + mode);
  panel.id = "tripPanel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "MBTA departures and trips");
  panel.innerHTML = `
    <div class="tp-head">
      <div class="tp-tools">
        <button type="button" class="tp-back" hidden>‹ Departures</button>
        <strong class="tp-kicker">MBTA · Departures</strong>
        <button type="button" class="tp-fold" aria-label="Collapse departures" aria-expanded="true">−</button>
        <button type="button" class="tp-close" aria-label="Close departures">×</button>
      </div>
      <select class="tp-stop" aria-label="Station or bus stop"></select>
      <div class="tp-name" hidden></div>
      <div class="tp-caption"></div>
      <div class="tp-actions"></div>
    </div>
    <div class="tp-body">
      <details class="tp-vehicle" hidden></details>
      <div class="tp-filters" aria-label="Filter departures"></div>
      <div class="tp-state" role="status"></div>
      <div class="tp-list"></div>
      <div class="tp-footer">
        <button type="button" class="tp-color" aria-pressed="false">Color by delay</button>
        <div class="tp-key" hidden></div>
        <div class="tp-note"></div>
        <a href="https://api-v3.mbta.com/" target="_blank" rel="noopener">MBTA data ↗</a>
        <span class="tp-clock"></span>
      </div>
    </div>`;
  (map ? document.getElementById("side") : document.body).append(panel);
  const find = name => panel.querySelector(".tp-" + name);
  const stop = find("stop"), list = find("list"), filters = find("filters"), actions = find("actions");
  const status = find("state"), title = find("name"), back = find("back"), color = find("color");
  const fold = find("fold"), body = find("body"), vehicle = find("vehicle");
  function collapse(value) {
    body.hidden = value;
    fold.setAttribute("aria-expanded", String(!value));
    fold.setAttribute("aria-label", (value ? "Expand" : "Collapse") + " departures");
    fold.textContent = value ? "+" : "−";
    panel.classList.toggle("folded", value);
  }
  fold.onclick = () => collapse(!body.hidden);
  find("close").onclick = () => close();
  stop.onchange = () => open(stop.value);
  back.onclick = () => open(board?.id, board?.name ? board : null);
  panel.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.key === "Escape") close();
  });

  function leave() {
    clearTimeout(expiry);
    if (!following) return;
    following = null;
    onLeave?.();
  }
  function stopFollowing(message = "Following paused") {
    if (!trip) return;
    desired = false;
    reason = message;
    leave();
    updateTrip();
  }
  function close() {
    if (panel.hidden) return;
    ++revision;
    feed.stop();
    setColors(false);
    leave();
    ready = desired = false;
    panel.hidden = true;
    trip = board = null;
    rows = [];
    onClose?.();
    onChange?.();
    if (focusReturn?.isConnected && focusReturn !== document.body) focusReturn.focus({ preventScroll: true });
  }

  // Start independent, opt-in polling only while a visible panel needs it.
  const colors = liveSession((value, error) => {
    onColors?.(error ? () => delayStyle(null).color : value);
    find("note").classList.toggle("tp-error", !!error);
    find("note").textContent = error ? "Delay data unavailable. Retrying." :
      "Compared with the schedule at each vehicle’s next Cambridge departure.";
  }, async signal => delayColors(await json(predictionUrl("stop", places.stops.map(s => s.id), true), signal)), 45000);

  function setColors(active) {
    color.setAttribute("aria-pressed", String(active));
    find("key").hidden = !active;
    find("note").textContent = active ? "Checking delays…" : "";
    if (active) {
      onColors?.(() => delayStyle(null).color);
      colors.start();
    } else {
      colors.stop();
      onColors?.(null);
    }
  }
  for (const [value, text] of [[0, "Under 2 min"], [2, "2–4 min"], [5, "5+ min"], [null, "Unknown"]]) {
    const key = el("span", "", text);
    key.style.setProperty("--dot", delayStyle(value).color);
    find("key").append(key);
  }
  const byDelay = () => color.getAttribute("aria-pressed") === "true";
  color.onclick = () => {
    setColors(!byDelay());
    const link = find("ride");
    if (link) link.href = rideUrl();
    onChange?.();
  };

  async function prepare() {
    const rev = ++revision;
    feed.stop();
    leave();
    if (panel.hidden) focusReturn = document.activeElement;
    panel.hidden = false;
    collapse(false);
    ready = desired = false;
    reason = routeFilter = "";
    rows = [];
    actions.replaceChildren();
    vehicle.hidden = true;
    vehicle.open = false;
    vehicle.replaceChildren();
    title.hidden = stop.hidden = back.hidden = filters.hidden = true;
    find("kicker").hidden = false;
    find("caption").textContent = find("clock").textContent = "";
    list.replaceChildren();
    list.scrollTop = body.scrollTop = 0;
    list.classList.remove("tp-itinerary");
    status.textContent = "Loading departures…";
    color.disabled = true;
    if (!places) {
      try {
        catalogRequest ??= Promise.all([json("data/service-shapes.json"), json("data/bus-routes.json")]);
        const data = await catalogRequest;
        if (revision !== rev) return false;
        places = catalog(...data);
        for (const rail of [true, false]) {
          const group = document.createElement("optgroup");
          group.label = rail ? "Stations & nearby buses" : "Individual bus stops";
          for (const s of places.stops.filter(s => !!s.station === rail)) {
            group.append(new Option(s.station ? s.name : s.name + " · " + s.id, s.id));
          }
          stop.append(group);
        }
      } catch {
        if (revision !== rev) return false;
        catalogRequest = null;
        status.textContent = "Stop list unavailable. Close and reopen to retry.";
        return false;
      }
    }
    color.disabled = false;
    return true;
  }

  async function open(id = "place-cntsq", other) {
    if (!await prepare()) return;
    trip = null;
    board = places.index.get(id) || other || { id, name: "Stop " + id };
    stop.querySelector("[data-extra]")?.remove();
    if (!places.index.has(board.id)) {
      const option = new Option(board.name, board.id);
      option.dataset.extra = "1";
      stop.prepend(option);
    }
    stop.hidden = false;
    stop.value = board.id;
    stop.focus({ preventScroll: true });
    find("caption").textContent = board.station ? "Station + bus stops within 600 ft" :
      !board.point ? "Connections outside the local stop list" : "Stop " + board.id;
    onLocate?.(board);
    onChange?.();
    feed.start();
  }
  function showStop(row) {
    const id = row.parent || row.stopId;
    if (validId(id)) open(id, { id, name: row.name });
  }
  function select(v, card) {
    if (validId(v?.tripId)) inspect({ ...v, vehicleId: v.id }, card);
  }
  async function inspect(next, card) {
    if (!validId(next.tripId) || !await prepare()) return;
    trip = next;
    // A touch selection has no hover card. Keep the selected car's own
    // number and facts separate from the live report for the lead car.
    if (card) {
      const label = card.vehicle?.label;
      const name = isRail(trip.route) ? "Car" : "Bus";
      vehicle.append(el("summary", "", (label ? name + " " + label : name + " details") + " · at selection"),
        ...card.lines.map(line => el("p", "", line)));
      vehicle.hidden = false;
    }
    desired = true;
    back.hidden = title.hidden = false;
    find("kicker").hidden = true;
    title.replaceChildren(badge(trip.route), el("span", "", trip.headsign || "Trip details"));
    status.textContent = "Checking the next stops…";
    back.focus({ preventScroll: true });
    onChange?.();
    feed.start();
  }

  function rideUrl() {
    const params = new URLSearchParams();
    writeParams(params);
    if (document.getElementById("bikes")?.checked) params.set("bikes", "1");
    return "walk.html?" + params;
  }
  function updateTrip() {
    if (!trip || panel.hidden) return;
    const first = rows[0];
    const target = rideTarget(rows.find(r => r.vehicle), places, trip.vehicleId);
    if (!target) leave();
    if (target && desired && !following) {
      following = target;
      trip.vehicleId = target.vehicleId;
      onFollow?.(target);
    }
    if (following && target) {
      following = target;
      clearTimeout(expiry);
      expiry = setTimeout(updateTrip, Math.max(1, target.measured + LIVE_STALE_MS + 1 - Date.now()));
    }
    const lastFocus = actions.contains(document.activeElement) && document.activeElement.className;
    actions.replaceChildren();
    if (target) {
      const toggle = el("button", "tp-follow", following ? "Stop following" : "Follow vehicle");
      toggle.onclick = () => {
        if (following) return stopFollowing();
        desired = true;
        reason = "";
        updateTrip();
      };
      actions.append(toggle);
      if (map) {
        const link = el("a", "tp-ride", "Ride in 3D ↗");
        link.href = rideUrl();
        actions.append(link);
      }
    }
    if (lastFocus) actions.querySelector("." + lastFocus)?.focus({ preventScroll: true });
    const caption = following ? "Following " + (target.label || "") + " · reported " + localTime(target.measured) + " ET" :
      reason || (!ready ? "Waiting for MBTA" : !first ? "No upcoming stops" :
        rows.some(r => r.vehicle && !places.inRange(r.vehicle)) ? "Outside the Cambridge view" : "No current position for this trip");
    find("caption").textContent = caption;
    if (first) title.replaceChildren(badge(trip.route), el("span", "", first.headsign));
    onChange?.();
  }

  function render() {
    const focus = list.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const scroll = list.scrollTop;
    const shown = rows.filter(r => !routeFilter || (routeFilter === "rail") === isRail(r.route));
    const items = [];
    for (const [i, row] of shown.entries()) {
      const rowButton = el("button", "tp-row");
      rowButton.dataset.key = trip ? row.stopId + "/" + row.sequence : row.tripId;
      const minutes = Math.ceil((row.time - timestamp) / 60000);
      const style = delayStyle(row.delay);
      const info = el("span", "tp-info");
      const timing = el("span", "tp-time");
      timing.append(el("strong", "", minutes <= 0 ? "Due" : minutes + " min"), el("small", "", localTime(row.time)));
      if (trip) {
        rowButton.append(el("span", "tp-dot"));
        info.append(el("strong", "", row.name), el("small", "", (i === 0 ? "Next · " : "") +
          (row.platform ? "Track " + row.platform + " · " : "") + style.text));
        rowButton.onclick = () => showStop(row);
      } else {
        rowButton.append(badge(row.route));
        info.append(el("strong", "", row.headsign), el("small", "", row.name +
          (row.platform ? " · Track " + row.platform : "")));
        const meta = el("small", "tp-meta", style.text + (rideTarget(row, places) ? " · Ride along" : ""));
        meta.style.setProperty("--dot", style.color);
        info.append(meta);
        rowButton.onclick = () => inspect({ tripId: row.tripId, route: row.route,
          vehicleId: row.vehicle?.id, headsign: row.headsign });
      }
      rowButton.append(info, timing, el("span", "tp-arrow", "›"));
      items.push(rowButton);
    }
    list.classList.toggle("tp-itinerary", !!trip);
    list.replaceChildren(...items);
    list.scrollTop = scroll;
    if (focus) items.find(item => item.dataset.key === focus)?.focus({ preventScroll: true });
    status.textContent = !ready ? "Predictions unavailable. Retrying…" :
      !items.length ? "No upcoming predictions. Checking again in 15 seconds." :
      trip ? "Select a stop for connections" : "";
  }
  for (const [value, text] of [["", "All"], ["rail", "Rail"], ["bus", "Bus"]]) {
    const button = el("button", "", text);
    button.dataset.value = value;
    button.onclick = () => {
      routeFilter = value;
      updateFilters();
      list.scrollTop = 0;
      render();
    };
    filters.append(button);
  }
  function updateFilters() {
    filters.hidden = !!trip || !board?.station;
    for (const btn of filters.children) btn.setAttribute("aria-pressed", String(btn.dataset.value === routeFilter));
  }
  const feed = liveSession((value, error) => {
    timestamp = Date.now();
    ready = !error;
    rows = error ? [] : value;
    find("clock").textContent = ready ? "Checked " + localTime(timestamp) + " ET" : "";
    if (trip) updateTrip();
    else if (!board.point && rows.length) {
      const option = stop.querySelector("[data-extra]");
      if (option) option.textContent = board.name = rows[0].name;
    }
    updateFilters();
    render();
  }, async signal => {
    const id = trip?.tripId;
    const url = id ? predictionUrl("trip", [id]) : predictionUrl("stop", places.boardIds(board));
    const data = await json(url, signal);
    return predictions(data, { tripId: id }).filter(r => !id || r.route === trip?.route);
  });

  async function startFromUrl(params = new URLSearchParams(location.search)) {
    const id = params.get("departures"), tripId = params.get("trip"), vehicleId = params.get("vehicle");
    const route = params.get("route");
    if (validId(tripId) && validId(route) && (!vehicleId || validId(vehicleId))) {
      board = validId(id) ? { id } : null;
      await inspect({ tripId, vehicleId, route });
    } else if (validId(id)) await open(id);
    else return;
    const delay = params.get("tripColors") === "delay";
    if (places && !panel.hidden && delay !== byDelay()) {
      setColors(delay);
      onChange?.();
    }
  }
  function writeParams(params) {
    if (panel.hidden) return;
    if (byDelay()) params.set("tripColors", "delay");
    if (board) params.set("departures", board.id);
    if (trip) {
      params.set("trip", trip.tripId);
      params.set("route", trip.route);
      if (trip.vehicleId) params.set("vehicle", trip.vehicleId);
    }
  }
  return { open, close, select, stopFollowing, startFromUrl, writeParams,
    get following() { return following; }, get visible() { return !panel.hidden; },
    destroy() { close(); panel.remove(); } };
}
