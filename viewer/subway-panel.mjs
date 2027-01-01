import { departures, destinations, nearestStation, serviceEpoch } from "./subway-timetable.mjs";
import { instants, localFields } from "./sky-clock.mjs";

const clock = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric" });
const lineName = route => route === "Red" ? "Red" : "Green " + route.slice(-1);
const two = n => String(n).padStart(2, "0");
const countdown = seconds => Math.floor(seconds / 60) + ":" + two(seconds % 60);
const label = (run, ms) => localFields(ms).day === localFields(run.departure).day ?
  clock.format(ms) : date.format(ms) + " · " + clock.format(ms);

export function subwayPanel($, data, board) {
  const from = $("subwayFrom"), to = $("subwayTo"), input = $("subwayWhen");
  const choices = $("subwayOptions"), status = $("subwayStatus"), wait = $("subwayWait");
  let selected, current, last;
  const final = data.calendar[data.feed.end].flatMap(key => data.services[key]);
  const lastCall = serviceEpoch(data.feed.end) + 1000 * Math.max(0,
    ...final.map(([, , first, timing]) => first + data.offsets[timing].at(-1)));
  const change = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  function addStations(select, ids, prefer) {
    select.replaceChildren(...ids.map(id => new Option(data.stations[id].name, id)));
    if (ids.includes(prefer)) select.value = prefer;
  }
  function setDestination(prefer) {
    const origin = from.value;
    const ids = destinations(data, origin);
    const usual = origin === "place-chmnl" ? "place-knncl" : origin === "place-lech" ? "place-spmnl" :
      ids.includes("place-chmnl") ? "place-chmnl" : "place-lech";
    addStations(to, ids, ids.includes(prefer) ? prefer : usual);
  }
  function choose(run) {
    selected = run;
    $("subwayBoard").disabled = !run;
    wait.disabled = !run || !current || run.departure <= Date.now();
    if (!run) return;
    const mins = Math.round((run.arrival - run.departure) / 60000);
    const span = run.calls.length - 1;
    const bridge = run.calls.some(c => c.station === "place-chmnl");
    status.textContent = date.format(run.departure) + " · " + mins + " min · " + span +
      (span === 1 ? " stop" : " stops") + (bridge ? " · Via Longfellow Bridge" : "");
  }
  function refresh() {
    choices.replaceChildren();
    choose(null);
    const [day, time] = input.value.split("T");
    const when = current ? Date.now() : instants(day, time)[0];
    if (!Number.isFinite(when)) {
      status.textContent = "Choose a valid Cambridge date and time.";
      return;
    }
    const runs = departures(data, from.value, to.value, when, 4);
    if (!runs.length) {
      status.textContent = "No scheduled trains in the next 24 hours. Try another date in this timetable.";
      return;
    }
    for (const run of runs) {
      const row = document.createElement("label"), select = document.createElement("input");
      select.type = "radio";
      select.name = "departure";
      select.checked = run === runs[0];
      select.onchange = () => choose(run);
      row.append(select);
      const add = (tag, text) => {
        const part = document.createElement(tag);
        part.textContent = text;
        row.append(part);
      };
      row.dataset.line = run.route === "Red" ? "red" : "green";
      add("b", lineName(run.route));
      add("span", run.headsign);
      add("strong", clock.format(run.departure));
      add("small", "Arrives " + label(run, run.arrival));
      choices.append(row);
    }
    choose(runs[0]);
  }
  function now() {
    const { day, time } = localFields(Date.now());
    current = day >= data.feed.start && Date.now() <= lastCall;
    input.value = current ? day + "T" + time.slice(0, 5) : data.feed.start + "T08:00";
    $("subwayNow").disabled = !current;
    $("subwayArchive").hidden = current;
    refresh();
  }
  addStations(from, Object.keys(data.stations).sort((a, b) => data.stations[a].name.localeCompare(data.stations[b].name)));
  input.min = data.feed.start + "T00:00";
  const end = localFields(lastCall);
  input.max = end.day + "T" + end.time.slice(0, 5);
  input.onchange = () => { current = false; refresh(); };
  from.onchange = () => { setDestination(to.value); refresh(); };
  to.onchange = refresh;
  $("subwaySwap").onclick = () => {
    const origin = from.value;
    from.value = to.value;
    setDestination(origin);
    refresh();
  };
  $("subwayNow").onclick = now;
  $("subwayBoard").onclick = () => { if (selected) board(selected, false); };
  wait.onclick = () => {
    if (!selected || !current) return;
    if (selected.departure <= Date.now()) {
      now();
      status.textContent = "That departure passed. Choose another train.";
    } else board(selected, true);
  };
  return {
    open(x, y, station) {
      from.value = station && data.stations[station] ? station : nearestStation(data, x, y);
      setDestination();
      now();
      $("subwayForm").hidden = false;
      $("subwayLoading").hidden = true;
      from.focus({ preventScroll: true });
      last = null;
    },
    update(ride, now) {
      const { pose, windowSeat, subway: { run, end } } = ride;
      const tick = Math.floor(now / 1000);
      const rate = ride.subway.clock.rate;
      const key = [tick, pose.index, pose.phase, windowSeat, end, rate].join("/");
      if (key === last) return;
      last = key;
      const waiting = pose.phase === "waiting", arrived = pose.index >= end;
      const c = run.calls[Math.min(pose.index + 1, end)], here = run.calls[pose.index];
      const line = $("subwayLine");
      line.dataset.line = run.route === "Red" ? "red" : "green";
      change(line, lineName(run.route));
      change($("subwayHead"), run.headsign);
      change($("subwayClock"), label(run, now));
      $("subwayNext").setAttribute("role", waiting ? "timer" : "status");
      $("subwayWindow").disabled = waiting;
      $("subwaySpeed").disabled = waiting || arrived;
      if ($("subwaySpeed").value !== String(rate)) $("subwaySpeed").value = String(rate);
      change($("subwayNext"), waiting ? here.name + " · Boards in " + countdown(Math.ceil((run.departure - now) / 1000))
        : arrived ? "Arrived · " + here.name : "Next · " + c.name + " · " + clock.format(c.arrival));
      $("subwayProgress").value = Math.min(1, Math.max(0, (now - run.departure) / (run.calls[end].arrival - run.departure)));
      $("subwaySkip").hidden = !waiting;
      $("subwayGetOff").hidden = waiting;
      const leave = $("subwayGetOff");
      leave.disabled = !arrived && end <= pose.index + 1;
      change(leave, arrived ? "Walk here" : leave.disabled ? "Last stop" : "Off at next stop");
      for (const id of ["subwayFollow", "subwayWindow"])
        $(id).setAttribute("aria-pressed", String((id === "subwayWindow") === windowSeat));
    },
  };
}
