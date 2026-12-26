// The Grand Junction story page. The 3D view is the Open Cambridge street view itself, embedded
// (walk.html?embed=1) and steered with window messages: scroll steps fly its rooftop camera and switch
// plans, scenario cards replay each plan, and the "try it" panel drives its clock. Charts read
// data/grand-junction-story.json.
import { measure, along } from "./rail.js";
import { stopTimes, throughTimes, positionAt } from "./gj-sim.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function countUp(el) {
  const target = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now();
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / 1500), e = 1 - Math.pow(1 - k, 3);
    el.textContent = (target * e).toLocaleString(undefined, { maximumFractionDigits: dec, minimumFractionDigits: dec }) + (el.dataset.suffix || "");
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Dollar amounts in millions read as $331M, or $1.25B at a billion and up.
const label = (v, unit) =>
  unit === "M" ? (v >= 1000 ? `$${(v / 1000).toFixed(2).replace(/0$/, "")}B` : `$${v.toLocaleString()}M`) : v.toLocaleString() + unit;
function bars(svg, rows, { unit = "", max } = {}) {
  const W = 820, rowH = 46, left = 270, H = rows.length * rowH + 10;
  const top = max || Math.max(...rows.map((r) => r.value)) * 1.1;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = rows.map((r, i) => {
    const y = i * rowH + 6, w = ((W - left - 100) * r.value) / top;
    return `<g transform="translate(0,${y})">
      <text x="0" y="17" font-size="14" font-weight="600" fill="#1f2328">${r.label}</text>
      <text x="0" y="34" font-size="11.5" fill="#5f6670">${r.note || ""}</text>
      <rect x="${left}" y="4" height="26" width="0" fill="${r.color || "#c8268f"}" rx="2"><animate attributeName="width" from="0" to="${w}" dur="0.9s" fill="freeze" begin="indefinite"/></rect>
      <text x="${left + w + 8}" y="23" font-size="14" font-weight="700" fill="#1f2328">${label(r.value, unit)}</text>
    </g>`;
  }).join("");
}
const play = (svg) => $$("animate", svg).forEach((a) => a.beginElement());

// The route strip: the Grand Junction as a vertical line diagram, Charles River at the bottom and
// Somerville at the top, with the 2024 study's stations, the six street crossings and a train marker.
let routeLength = 1, routeY = (d) => 0;
function drawRoute(story, gj, length) {
  routeLength = length;
  const svg = $("#routeSvg"), x = 78, H = Math.max(420, svg.parentElement.clientHeight || 800);
  svg.setAttribute("viewBox", `0 0 190 ${H}`);
  routeY = (d) => H - 78 - (d / length) * (H - 156);
  // Dashed track to the stops outside Cambridge, which the 3D view does not draw.
  let h = `<line class="track out" x1="${x}" y1="24" x2="${x}" y2="78"/><line class="track out" x1="${x}" y1="${H - 78}" x2="${x}" y2="${H - 24}"/>`;
  h += `<g class="stop outside"><circle cx="${x}" cy="24" r="7"/><text x="${x + 14}" y="22">North Station</text><text class="note" x="${x + 14}" y="35">Boston, not in Cambridge</text></g>`;
  h += `<g class="stop outside"><circle cx="${x}" cy="${H - 24}" r="7"/><text x="${x + 14}" y="${H - 26}">West Station</text><text class="note" x="${x + 14}" y="${H - 13}">Allston, not in Cambridge</text></g>`;
  h += `<line class="track" x1="${x}" y1="78" x2="${x}" y2="${H - 78}"/>`;
  for (let y = 84; y < H - 78; y += 14) h += `<line class="tie" x1="${x - 7}" y1="${y}" x2="${x + 7}" y2="${y}"/>`;
  h += `<g class="end"><text x="${x + 14}" y="${H - 64}">Charles River</text><text x="${x + 14}" y="90">Somerville line</text></g>`;
  for (const c of gj.crossings) {
    const y = routeY(c.at_ft);
    h += `<g class="xing"><line x1="${x - 12}" y1="${y}" x2="${x + 12}" y2="${y}"/><text x="${x - 16}" y="${y + 3.5}" text-anchor="end">${c.street.replace(" Street", " St").replace("Massachusetts Ave", "Mass. Ave").replace("Fort Washington Park", "Ft. Washington")}</text></g>`;
  }
  for (const s of gj.stations) {
    const y = routeY((s.northbound[0] + s.northbound[1]) / 2);
    h += `<g class="stop" data-name="${s.name}"><circle cx="${x}" cy="${y}" r="8"/><text x="${x + 15}" y="${y + 4.5}">${s.name}</text></g>`;
  }
  h += `<g class="train" id="routeTrain"><rect x="${x - 6}" y="-14" width="12" height="28" rx="5"/></g>`;
  svg.innerHTML = h;
}
function moveTrain(d) {
  const y = routeY(d);
  $("#routeTrain").style.transform = `translateY(${y}px)`;
  $$("#routeSvg .stop").forEach((g) => g.classList.toggle("on", Math.abs(+g.querySelector("circle").getAttribute("cy") - y) < 12));
}

async function main() {
  const [story, gj] = await Promise.all([
    fetch("../data/grand-junction-story.json").then((r) => r.json()),
    fetch("../data/grand-junction-proposal.json").then((r) => r.json()),
  ]);
  const line = gj.line, cum = measure(line);
  const frame = $("#stage iframe");
  const send = (msg) => frame.contentWindow?.postMessage(msg, location.origin);
  const P = Object.fromEntries(story.proposals.map((p) => [p.id, p]));
  const stationsFor = (p) => (p.stations === "cra2024" ? gj.stations : Array.isArray(p.stations) ? p.stations : []);

  // Views: a fixed point, a distance along the line, or a station, looking along the open corridor.
  const alongView = (m, dist = 500, side = 0.4, pitch = 0.6) => {
    const c = along(line, cum, m), a = along(line, cum, m - 150), b = along(line, cum, m + 150);
    return { x: c[0], y: c[1], range: dist, angle: pitch, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + side };
  };
  const stationMid = (name) => {
    const st = gj.stations.find((s) => s.name === name) ||
      story.proposals.flatMap((p) => (Array.isArray(p.stations) ? p.stations : [])).find((s) => s.name === name);
    return (st.northbound[0] + st.northbound[1]) / 2;
  };
  const viewFor = (name) => {
    if (name.startsWith("station:")) return alongView(stationMid(name.slice(8)), 420, 0.55, 0.72);
    const v = story.views[name];
    if (v.station) return alongView(stationMid(v.station), v.dist, v.side, v.pitch);
    if (v.at != null) return alongView(v.at, v.dist, v.side, v.pitch);
    return { x: v.x, y: v.y, range: v.dist, angle: v.pitch, yaw: v.yaw };
  };
  const fly = (name, ms = 2200) => send({ gj: "view", ...viewFor(name), ms });
  // Feet to slide the camera's pivot so the train sits in the open space to the right of a card on screen.
  // The camera looks from about `range` feet away with a 61 degree vertical field of view.
  const rectShift = (r, range) => {
    if (!r || r.width > innerWidth * 0.8 || r.right < innerWidth * 0.45) return 0;
    const px = (r.right + innerWidth) / 2 - innerWidth / 2;
    return (px * 2 * range * Math.tan((30.5 * Math.PI) / 180)) / innerHeight;
  };
  const nearestStep = (list) => list.reduce((a, b) =>
    Math.abs(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2 - innerHeight / 2) <
    Math.abs(a.getBoundingClientRect().top + a.getBoundingClientRect().height / 2 - innerHeight / 2) ? b : a);
  // How far a step has scrolled through the screen, 0 as its card rises into view and 1 as it leaves.
  const stepK = (el) => {
    const r = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.7)));
  };
  // The opening view: the proposed train running past Cambridgeport in daylight, framed above the headline.
  const heroPass = () => send({ gj: "pass", from: 4500, to: 6100, ms: 30000, kind: "emu", cars: 2,
    cam: { side: 0.85, range: 420, angle: 0.72, up: 120, shift: rectShift($(".hero .title")?.getBoundingClientRect(), 420) } });

  // Wait for the street view to report in. Without WebGL, after an error before its first report, or
  // after 40 seconds, show the article without it and offer to try the 3D view again.
  let status = null, ready3d = false, retry3d = null;
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.data?.gj !== "status") return;
    status = e.data;
    updateReadout();
    if (!ready3d) {
      ready3d = true;
      document.body.classList.remove("no3d");
      $("#no3d")?.remove();
      retry3d?.();
    }
  });
  const waitFor3D = (ms) => new Promise((resolve) => {
    if (!hasWebGL()) return resolve("This browser has WebGL turned off or unavailable.");
    const done = (why) => {
      clearTimeout(timer);
      removeEventListener("message", on);
      resolve(why);
    };
    const on = (e) => {
      if (e.origin !== location.origin) return;
      if (e.data?.gj === "status") done(null);
      if (e.data?.gj === "error") done("The 3D view stopped with an error.");
    };
    const timer = setTimeout(() => done("The 3D view is taking too long to load."), ms);
    addEventListener("message", on);
  });
  const failed = await waitFor3D(40000);
  $("#loading").classList.add("done");
  if (failed) show2D(failed, () => {
    frame.src = frame.src;
    return waitFor3D(40000);
  });
  // When the view starts after all (late, or on a retry), bring it to the step on screen.
  retry3d = () => {
    send({ gj: "clock", minute: 486, rate: 4, play: true });
    if (activeStep) applyStep(activeStep);
    else {
      send({ gj: "plan", id: "cra-core" });
      fly("overview", 10);
      heroPass();
    }
  };
  drawRoute(story, gj, cum.at(-1));
  // Timeline: one event at a time, with the events before and after it at the sides.
  const tl = $("#timeline"), events = story.timeline || [];
  let tlAt = 0;
  const card = (t, cls, i) => t
    ? `<button class="tl-card ${cls}" data-i="${i}" ${cls === "now" ? 'tabindex="-1"' : ""}><b>${t.year}</b><span class="tl-text">${t.text}</span>${cls === "now" ? `<span class="src">${t.src}</span>` : ""}</button>`
    : `<div class="tl-card ${cls} empty"></div>`;
  const showEvent = (i) => {
    tlAt = Math.max(0, Math.min(events.length - 1, i));
    $(".tl-cards", tl).innerHTML = card(events[tlAt - 1], "side prev", tlAt - 1) + card(events[tlAt], "now", tlAt) + card(events[tlAt + 1], "side next", tlAt + 1);
    $(".tl-count", tl).textContent = `${tlAt + 1} of ${events.length}`;
    $(".tl-back", tl).disabled = tlAt === 0;
    $(".tl-fwd", tl).disabled = tlAt === events.length - 1;
    $$(".tl-dots i", tl).forEach((d, k) => d.classList.toggle("on", k === tlAt));
  };
  tl.innerHTML = `<div class="tl-cards" aria-live="polite"></div>
    <div class="tl-nav"><button class="tl-back" aria-label="Earlier event">&larr;</button>
    <span class="tl-dots">${events.map((e) => `<i title="${e.year}"></i>`).join("")}</span><span class="tl-count"></span>
    <button class="tl-fwd" aria-label="Later event">&rarr;</button></div>`;
  $(".tl-back", tl).onclick = () => showEvent(tlAt - 1);
  $(".tl-fwd", tl).onclick = () => showEvent(tlAt + 1);
  $(".tl-cards", tl).onclick = (e) => { const b = e.target.closest(".side[data-i]"); if (b) showEvent(+b.dataset.i); };
  $$(".tl-dots i", tl).forEach((d, k) => (d.onclick = () => showEvent(k)));
  tl.tabIndex = 0;
  tl.onkeydown = (e) => { if (e.key === "ArrowLeft") showEvent(tlAt - 1); if (e.key === "ArrowRight") showEvent(tlAt + 1); };
  if (events.length) showEvent(0);
  $$("[data-count]").forEach(countUp);
  send({ gj: "plan", id: "cra-core" });
  send({ gj: "clock", minute: 486, rate: 4, play: true });
  fly("overview", 10);
  heroPass();
  // Reframe the opening train if the window changes size while the headline is on screen.
  let resizeTick = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeTick);
    resizeTick = setTimeout(() => { if ($(".hero").getBoundingClientRect().bottom > innerHeight * 0.5) heroPass(); }, 250);
  });

  // Scroll steps. The step whose middle is nearest the middle of the screen sets the view; a tall step
  // still half on screen does not override the short one after it.
  let activeStep = null, stepTick = false;
  const applyStep = (el) => {
    const d = el.dataset;
    if (d.plan) send({ gj: "plan", id: d.plan });
    if (d.view) {
      fly(d.view, +(d.ms || 2200));
      setXray(d.xray != null);
    }
    if (d.at) moveTrain(+d.at);
    send({ gj: "night", on: d.night != null });
    // Steps with data-pass show one train that moves as the reader scrolls, past a camera set beside it
    // and slid clear of the step's card.
    if (d.pass) {
      const p = JSON.parse(d.pass);
      send({ gj: "pass", from: p.from, to: p.to, scrub: true, k: stepK(el), kind: p.kind, cars: p.cars,
        cam: { at: p.at, side: p.side, range: p.range, angle: p.angle, shift: cardShift(el, p.range) } });
    } else if (d.view) send({ gj: "pass", off: true });
    send({ gj: "walkshed", on: false });
    if (d.view) document.body.classList.toggle("citymap", d.walkshed != null);
    if (d.time || d.rate) send({ gj: "clock", minute: d.time ? +d.time : undefined, rate: d.rate ? +d.rate : undefined, play: true });
  };
  const pickStep = () => {
    const el = nearestStep($$(".step")), r = el.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.25 || r.top > innerHeight * 0.75 || el === activeStep) return;
    activeStep = el;
    applyStep(el);
  };
  const io = new IntersectionObserver(() => pickStep(), { rootMargin: "-25% 0px -25% 0px" });
  $$(".step").forEach((s) => io.observe(s));
  addEventListener("scroll", () => {
    if (stepTick) return;
    stepTick = true;
    requestAnimationFrame(() => { stepTick = false; pickStep(); });
  }, { passive: true });
  // On the night step, scrolling moves the train: it enters as the sign rises into view and has crossed
  // Massachusetts Avenue by the time the sign leaves.
  addEventListener("scroll", () => {
    if (activeStep?.dataset.pass) send({ gj: "passAt", k: stepK(activeStep) });
  }, { passive: true });
  // Back at the headline, return to the opening view in daylight.
  new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    send({ gj: "night", on: false });
    send({ gj: "walkshed", on: false });
    document.body.classList.remove("citymap");
    activeStep = null;
    send({ gj: "plan", id: "cra-core" });
    send({ gj: "clock", minute: 486, rate: 4, play: true });
    heroPass();
  }, { threshold: 0.6 }).observe($(".hero"));
  // The route strip shows only while the story steps are on screen.
  new IntersectionObserver((es) => es.forEach((e) => document.body.classList.toggle("on-route", e.isIntersecting)),
    { rootMargin: "-8% 0px -92% 0px" }).observe($("#story"));

  let xray = false;
  const setXray = (on) => {
    if (on === xray) return;
    xray = on;
    send({ gj: "xray", on });
    $("#simXray")?.classList.toggle("primary", on);
  };
  // Through the stops, scroll drives one train along the track and the camera rides beside it.
  // Each follow step pins the train's front at a distance along the line; between steps it moves,
  // easing into each platform and pausing while that step's sign is centered.
  const followSteps = $$(".step[data-follow]");
  // How far (in feet) to slide the camera's pivot so the train sits in the open space to the right of
  // the step's sign rather than behind it. The camera looks from about `range` feet away with a 61 degree
  // vertical field of view. Narrow screens, where the sign spans the width, get no slide.
  const cardShift = (el, range) => rectShift($(".sign", el)?.getBoundingClientRect(), range);
  let followTick = false, landmarkOn = false;
  const followAt = () => {
    const y = scrollY + innerHeight / 2;
    const keys = followSteps.map((el) => {
      const r = el.getBoundingClientRect();
      const d = el.dataset;
      // A step can widen or turn the camera: data-range (feet), data-angle (pitch), data-side (turn off the track).
      return { c: r.top + scrollY + r.height / 2, at: +d.at, range: +(d.range || 330), angle: +(d.angle || 0.62), side: +(d.side || 0.85), lead: +(d.lead || 0), shift: +(d.shift || 0), toward: +(d.toward || 0) };
    });
    if (y < keys[0].c - innerHeight * 0.55 || y > keys.at(-1).c + innerHeight * 0.55) return null;
    const pick = (a, b = a, e = 0) => Object.fromEntries(["at", "range", "angle", "side", "lead", "shift", "toward"].map((k) => [k, a[k] + (b[k] - a[k]) * e]));
    if (y <= keys[0].c) return pick(keys[0]);
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (y <= b.c) {
        const k = Math.min(1, Math.max(0, ((y - a.c) / (b.c - a.c) - 0.18) / 0.64)), e = k * k * (3 - 2 * k);
        return pick(a, b, e);
      }
    }
    return pick(keys.at(-1));
  };
  addEventListener("scroll", () => {
    if (followTick) return;
    followTick = true;
    requestAnimationFrame(() => {
      followTick = false;
      const f = followAt();
      if (f == null) {
        if (landmarkOn) send({ gj: "landmark" });
        landmarkOn = false;
        return;
      }
      const at = f.at;
      send({ gj: "plan", id: "cra-core" });
      // At the MIT stop the camera also pulls toward the Stata Center (32 Vassar St.), about 1,200 feet up the line.
      const near = nearestStep(followSteps);
      // Steps that set their own shift (the MIT stop) are framed by hand; the rest slide clear of the sign.
      const shift = f.shift || cardShift(near, f.range);
      send({ gj: "follow", at, side: f.side, range: f.range, angle: f.angle, lead: f.lead, shift, toward: f.toward ? [5790, -5935, f.toward] : null });
      // Near the MIT stop, ring and label the Stata Center, which the camera turns toward.
      const stata = f.toward > 0.25;
      if (stata !== landmarkOn) {
        landmarkOn = stata;
        send(stata ? { gj: "landmark", x: 5790, y: -5935, r: 230, h: 110, top: 250, label: "Stata Center" } : { gj: "landmark" });
      }
      // Through Kendall the towers stand right beside the track: see through them there. At the MIT stop
      // the camera pulls back instead, so the campus buildings stay solid beside the train.
      setXray(at > 9300 && at < 11400);
      moveTrain(at);
    });
  }, { passive: true });

  // A regional route map for each scenario, in the manner of the 2024 study's Figure 36: land, water and
  // town names, with the plan's route drawn from MBTA and MassGIS track geometry
  // (data/grand-junction-region.json) and its Cambridge stations from the line data.
  const region = await fetch("../data/grand-junction-region.json").then((r) => r.json());
  const RED = "#e2574c", GREEN = "#1f8a6e", PURPLE = "#80276C", INK = "#102750";
  const MAPS = {
    "today": { note: "Today: MBTA and Amtrak equipment moves between rail yards. CRA 2024, p. 5-8.",
      draw: [["gj", INK, false]], legend: [[INK, false, "Equipment moves, two or fewer a day"]], ends: [] },
    "ctps-low": { note: "2012 study, lower bound: six Worcester Line trains a day. CTPS 2012, Table 4-1.",
      draw: [["worcester", PURPLE, false], ["gj", PURPLE, false], ["fitchburg", PURPLE, false]],
      legend: [[PURPLE, false, "Worcester Line trains, 6 a day"]], ends: ["North Station"], west: "to Worcester" },
    "ctps-high": { note: "2012 study, upper bound: twelve trains a day and a Kendall stop. CTPS 2012, pp. 50, 56.",
      draw: [["worcester", PURPLE, false], ["gj", PURPLE, false], ["fitchburg", PURPLE, false]],
      legend: [[PURPLE, false, "Worcester Line trains, 12 a day"]], ends: ["North Station"], west: "to Worcester" },
    "cra-core": { note: "2024 study, core route. CRA 2024, pp. 5-13 to 5-15.",
      draw: [["gj", RED, false], ["fitchburg", RED, false]], legend: [[RED, false, "Core route, every 15 minutes"]], ends: ["West Station", "North Station"] },
    "cra-ext": { note: "2024 study, core and extended routes. CRA 2024, pp. 5-13, 5-17; Figure 36.",
      draw: [["gj", RED, false], ["fitchburg", RED, false], ["gjEast", GREEN, true], ["eastern", GREEN, true]],
      legend: [[RED, false, "Core route, every 15 minutes"], [GREEN, true, "Extended route to Lynn, every 30 minutes"]],
      ends: ["West Station", "North Station", "Chelsea"], northeast: "to Revere and Lynn" },
  };
  const [lo0, la0, lo1, la1] = region.bbox, cosLat = Math.cos(((la0 + la1) / 2) * Math.PI / 180);
  const MW = 380, MH = Math.round((MW * (la1 - la0)) / ((lo1 - lo0) * cosLat));
  const mp = ([lon, lat]) => [((lon - lo0) / (lo1 - lo0)) * MW, ((la1 - lat) / (la1 - la0)) * MH];
  const poly = (rings) => rings.map((r) => "M" + r.map((q) => mp(q).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z").join("");
  const pathOf = (lines) => lines.map((l) => "M" + l.map((q) => mp(q).map((v) => v.toFixed(1)).join(" ")).join("L")).join("");
  const toLonLat = (() => {
    // Local feet to longitude and latitude, by a linear fit to the Cambridge line's own ends.
    const a = line[0], b = line.at(-1), A = region.routes.gj[0][0], B = region.routes.gj.at(-1).at(-1);
    return ([x, y]) => [A[0] + ((x - a[0]) * (B[0] - A[0])) / (b[0] - a[0]), A[1] + ((y - a[1]) * (B[1] - A[1])) / (b[1] - a[1])];
  })();
  // The half-mile step: a flat map of all of Cambridge, the line and the land within half a mile of it,
  // shown over the 3D view (which only draws the blocks near its camera).
  (function drawCityMap() {
    const svg = $("#cityMap svg");
    if (!svg || !gj.boundary) return;
    // Local grid feet (x east, y north), drawn directly so the city keeps its true shape.
    const Bd = gj.boundary;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of Bd) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 1800;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const W = 1000, k = W / (x1 - x0), H = Math.round((y1 - y0) * k);
    const pj = ([x, y]) => [(x - x0) * k, (y1 - y) * k];
    const ring = (r) => "M" + r.map((q) => pj(q).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
    const lineD = "M" + line.map((q) => pj(q).map((v) => v.toFixed(1)).join(" ")).join("L");
    const band = 2 * 2640 * k;
    const at = (fx, fy) => [x0 + fx * (x1 - x0), y0 + fy * (y1 - y0)];
    const lab = (p, t, cls) => { const [x, y] = pj(p); return `<text class="${cls}" x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="middle">${t}</text>`; };
    let h = `<defs><clipPath id="cambClip"><path d="${ring(Bd)}"/></clipPath></defs>`;
    h += `<path d="${ring(Bd)}" fill="#fffaf0"/>`;
    h += `<g clip-path="url(#cambClip)"><path d="${lineD}" fill="none" stroke="#ff9600" stroke-width="${(band + 6).toFixed(0)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    h += `<path d="${lineD}" fill="none" stroke="#ffe48f" stroke-width="${band.toFixed(0)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    h += `<path d="${ring(Bd)}" fill="none" stroke="#102750" stroke-width="2.5" stroke-dasharray="7 5"/>`;
    h += `<path d="${lineD}" fill="none" stroke="#c8268f" stroke-width="6" stroke-linecap="round"/>`;
    for (const st of gj.stations) {
      const [x, y] = pj(along(line, cum, (st.northbound[0] + st.northbound[1]) / 2));
      h += `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="#102750" stroke-width="4"/><text class="stop" x="${x + 18}" y="${y + 9}">${st.name}</text>`;
    }
    h += lab(at(0.42, 0.62), "CAMBRIDGE", "town") + lab(at(0.8, 0.93), "SOMERVILLE", "town dim") + lab(at(0.95, 0.15), "BOSTON", "town dim") + lab(at(0.72, 0.04), "Charles River", "water");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = h;
  })();
  function drawPlanMap(id) {
    const m = MAPS[id], p = P[id];
    let h = `<rect width="${MW}" height="${MH}" fill="#c3dbe8"/>`;
    h += `<path d="${poly(region.land.flat ? region.land.flat(1) : region.land)}" fill="#f2eee5" stroke="#d9d3c4" stroke-width="0.6"/>`;
    h += `<path d="${poly(region.rivers.flat(1))}" fill="#c3dbe8"/>`;
    for (const [name, lon, lat] of [["CAMBRIDGE", -71.112, 42.381], ["SOMERVILLE", -71.099, 42.396], ["BOSTON", -71.062, 42.351], ["EVERETT", -71.055, 42.411], ["CHELSEA", -71.031, 42.398], ["ALLSTON", -71.135, 42.357]]) {
      const [x, y] = mp([lon, lat]);
      h += `<text x="${x}" y="${y}" class="town" text-anchor="middle">${name}</text>`;
    }
    for (const [key, color, dashed] of m.draw)
      h += `<path d="${pathOf(region.routes[key])}" fill="none" stroke="${color}" stroke-width="${dashed ? 3 : 3.6}" stroke-linecap="round" stroke-linejoin="round"${dashed ? ' stroke-dasharray="7 5"' : ""}/>`;
    for (const st of stationsFor(p)) {
      const [x, y] = mp(toLonLat(along(line, cum, (st.northbound[0] + st.northbound[1]) / 2)));
      h += `<circle cx="${x}" cy="${y}" r="3.6" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
    }
    for (const name of m.ends) {
      const [x, y] = mp(region.points[name]);
      h += `<circle cx="${x}" cy="${y}" r="6" fill="#f2a531" stroke="${INK}" stroke-width="1.4"/>`;
      h += `<text x="${x}" y="${y + 17}" class="stn" text-anchor="middle">${name.toUpperCase()}</text>`;
    }
    if (m.west) {
      const q = mp(region.routes.worcester[0][0]);
      h += `<text x="${q[0] + 4}" y="${q[1] - 6}" class="dir">← ${m.west}</text>`;
    }
    if (m.northeast) {
      const l = region.routes.eastern.at(-1), q = mp(l.at(-1));
      h += `<text x="${Math.min(q[0], MW - 6)}" y="${Math.max(q[1] + 30, 48)}" class="dir" text-anchor="end">${m.northeast} ↗</text>`;
    }
    // Legend, top left.
    h += `<rect x="8" y="8" width="${m.legend.length > 1 ? 232 : 200}" height="${10 + m.legend.length * 17}" rx="3" fill="#fff" opacity="0.94"/>`;
    m.legend.forEach(([color, dashed, label], i) => {
      const y = 22 + i * 17;
      h += `<line x1="16" y1="${y}" x2="40" y2="${y}" stroke="${color}" stroke-width="3"${dashed ? ' stroke-dasharray="6 4"' : ""}/><text x="46" y="${y + 4}" class="leg">${label}</text>`;
    });
    const svg = $("#planMap");
    svg.setAttribute("viewBox", `0 0 ${MW} ${MH}`);
    svg.innerHTML = h;
    $("#planMapNote").textContent = m.note + " Map: MassGIS, MBTA.";
  }
  drawPlanMap("cra-core");

  // Scenario cards: each plan runs in fast motion with the camera close beside its train.
  for (const card of $$(".scenario")) {
    card.onclick = () => {
    send({ gj: "night", on: false });
    send({ gj: "walkshed", on: false });
      $$(".scenario").forEach((c) => c.classList.toggle("on", c === card));
      drawPlanMap(card.dataset.plan);
      send({ gj: "plan", id: card.dataset.plan });
      send({ gj: "clock", minute: +card.dataset.time, rate: +card.dataset.rate, play: true });
      const cr = +(card.dataset.range || 340);
      send({ gj: "chase", side: 0.9, range: cr, angle: 0.55, shift: rectShift($(".picker").getBoundingClientRect(), cr) });
      setXray(true);
    };
  }
  const firstCard = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting) && !$(".scenario.on")) $(".scenario").click();
  }, { rootMargin: "-40% 0px -40% 0px" });
  firstCard.observe($("#scenarios"));

  // Charts.
  for (const el of $$("[data-chart]")) {
    const spec = story.charts[el.dataset.chart], svg = $("svg", el), tg = $(".toggle", el);
    if (spec.series.length < 2) tg.hidden = true;
    spec.series.forEach((s, i) => {
      const b = document.createElement("button");
      b.textContent = s.name;
      b.onclick = () => {
        $$("button", tg).forEach((x) => x.classList.toggle("on", x === b));
        bars(svg, s.rows, { ...spec, ...s });
        play(svg);
      };
      if (!i) b.classList.add("on");
      tg.append(b);
    });
    bars(svg, spec.series[0].rows, spec);
    const seen = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        play(svg);
        seen.disconnect();
      }
    }, { threshold: 0.4 });
    seen.observe(svg);
  }

  // Ride it yourself: one northbound train through Cambridge on the chosen plan's stops and timetable,
  // placed by this page and followed by the street view's camera.
  // One plan: the 2024 study's core route.
  const sel = { value: "cra-core" };
  const L = cum.at(-1);
  const lengthOf = (kind, cars) => (kind === "freight" ? 60 + (cars || 4) * 53 : kind === "cr" ? 67 + (cars || 5) * 87 : (cars || 2) * 88);
  // Views. The orbit views circle the train; eye views put the camera at a point on or beside it, in feet
  // from the train's front (["len", lat, h, extra] counts from its rear), looking at another point.
  const orbit = { side: 1.15, range: 300, angle: 0.34 };
  const cams = {
    driver: { ...orbit, eye: { from: [-5, 0, 11.5], to: [320, 0, 9] }, frame: "driver" },
    upper: { ...orbit, inside: true, eye: { from: [-55, -2, 12.8], to: [-15, 140, 10] }, frame: "window" },
    lower: { ...orbit, inside: true, eye: { from: [-120, 2, 6.8], to: [-80, -140, 5.5] }, frame: "window" },
    trackside: { ...orbit, eye: { from: [240, 24, 5.5], to: [-20, 0, 9] } },
    behind: { ...orbit, eye: { from: ["len", 0, 24, -95], to: [0, 0, 8] } },
    side: orbit,
    above: { side: 0.45, range: 620, angle: 0.92 },
  };
  let ride = null, cam = "driver", rideSpeed = 2, ridePlaying = false, rideOn = false;
  const showFrame = () => ($("#frame").className = rideOn ? cams[cam].frame || "" : "");
  function setupRide() {
    send({ gj: "night", on: false });
    send({ gj: "walkshed", on: false });
    const p = P[sel.value], sv = p.services[0], stations = stationsFor(p);
    const stops = sv.through ? throughTimes(L, sv.mph) : stopTimes(stations, sv.timetable.northbound, L, "northbound", sv.outsideMph);
    const names = sv.through ? [] : sv.timetable.northbound.map(([n]) => stations.find((x) => x.name === n)).filter(Boolean)
      .map((st) => ({ name: st.name.replace(" (2012 plan)", ""), d: (st.northbound[0] + st.northbound[1]) / 2 }));
    ride = { p, sv, stops, names, kind: sv.kind || "emu", cars: sv.cars, len: lengthOf(sv.kind || "emu", sv.cars), t: stops[0][2] };
    // Start with the train's front at the south end of the Charles River bridge (2,852 ft along the line).
    while (ride.t < stops[1][1]) {
      const q = positionAt(stops, ride.t);
      if (q && q.d + ride.len / 2 >= 2750) break;
      ride.t += 1 / 120;
    }
    const bar = $("#rideBar");
    $$(".tick", bar).forEach((x) => x.remove());
    names.forEach((n, i) => {
      const tk = document.createElement("div");
      // Alternate labels above and below the bar so neighboring stop names do not run together.
      tk.className = i % 2 ? "tick up" : "tick";
      tk.style.left = (100 * n.d) / L + "%";
      tk.innerHTML = `<span>${n.name}</span>`;
      bar.append(tk);
    });
    ridePlaying = true;
    $("#ridePlay").textContent = "Pause";
  }
  setupRide();
  new IntersectionObserver((es) => {
    for (const e of es) {
      rideOn = e.isIntersecting;
      showFrame();
      if (rideOn) {
        send({ gj: "plan", id: sel.value });
        setupRide();
        setXray(true);
      }
    }
  }, { rootMargin: "-40% 0px -40% 0px" }).observe($("#sim"));
  $("#ridePlay").onclick = (e) => {
    if (ride && ride.t >= ride.stops.at(-1)[1]) setupRide();
    else ridePlaying = !ridePlaying;
    e.target.textContent = ridePlaying ? "Pause" : "Play";
  };
  $("#rideRestart").onclick = () => setupRide();
  // The ride panel folds down to its title, progress bar and play buttons.
  $("#simToggle").onclick = () => {
    const panel = $(".sim-panel"), folded = panel.classList.toggle("collapsed");
    $("#simToggle").textContent = folded ? "Show" : "Hide";
    $("#simToggle").setAttribute("aria-expanded", String(!folded));
  };
  $$("[data-speed]").forEach((b) => (b.onclick = () => {
    rideSpeed = +b.dataset.speed;
    $$("[data-speed]").forEach((x) => x.classList.toggle("primary", x === b));
  }));
  $$("[data-cam]").forEach((b) => (b.onclick = () => {
    cam = b.dataset.cam;
    $$("[data-cam]").forEach((x) => x.classList.toggle("primary", x === b));
    showFrame();
  }));
  $("#simXray").onclick = () => setXray(!xray);
  let lastRide = performance.now();
  (function rideFrame(now) {
    const dt = Math.min(0.1, (now - lastRide) / 1000);
    lastRide = now;
    if (rideOn && ride) {
      const end = ride.stops.at(-1)[1];
      if (ridePlaying) ride.t = Math.min(end, ride.t + (dt * rideSpeed) / 60);
      const pos = positionAt(ride.stops, ride.t);
      const head = (pos ? pos.d : L) + ride.len / 2;
      const { frame, ...view } = cams[cam];
      // Orbit views slide the train clear of the ride panel; views from on or beside the train do not.
      const shift = view.eye ? 0 : rectShift($(".sim-panel").getBoundingClientRect(), view.range);
      send({ gj: "follow", at: head, kind: ride.kind, cars: ride.cars, ...view, shift });
      const f = Math.min(1, head / L);
      $("#rideFill").style.width = 100 * f + "%";
      $("#rideDot").style.left = 100 * f + "%";
      const next = ride.names.find((n) => n.d > head - ride.len / 2 - 30);
      const atStop = pos && pos.speed === 0 && ride.t > ride.stops[0][2] && ride.t < end;
      $$(".tick", $("#rideBar")).forEach((tk, i) => tk.classList.toggle("passed", ride.names[i].d < head - ride.len / 2));
      if (ride.t >= end) {
        $("#rideLabel").textContent = "End of the line in Cambridge.";
        $("#rideNext").textContent = "On to " + (ride.p.id === "today" ? "the rail yards" : "North Station");
        ridePlaying = false;
        $("#ridePlay").textContent = "Ride again";
      } else if (atStop) {
        $("#rideLabel").textContent = "Now stopped at";
        $("#rideNext").textContent = ride.names.find((n) => Math.abs(n.d - pos.d) < 5)?.name || next?.name || "";
      } else {
        $("#rideLabel").textContent = next ? "Next stop" : "Next stop";
        $("#rideNext").textContent = next ? next.name : ride.names.length ? "North Station" : "No stops in Cambridge";
      }
    }
    requestAnimationFrame(rideFrame);
  })(performance.now());

  function updateReadout() {}

}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
// Show the article without the 3D view, with a note and, if given, a button that tries again.
function show2D(why, retry) {
  document.body.classList.add("no3d");
  $("#loading").classList.add("done");
  let note = $("#no3d");
  if (!note) {
    note = document.createElement("div");
    note.id = "no3d";
    note.setAttribute("role", "status");
    document.body.append(note);
  }
  note.innerHTML = `<span></span>${retry ? '<button type="button">Try 3D again</button>' : ""}<button type="button" class="x" aria-label="Dismiss">&times;</button>`;
  note.firstChild.textContent = why + " The article and charts still work.";
  $(".x", note).onclick = () => note.remove();
  const b = retry && $("button:not(.x)", note);
  if (b) b.onclick = async () => {
    b.disabled = true;
    b.textContent = "Loading 3D…";
    const again = await retry();
    if (again) show2D(again, retry);
    else note.remove();
  };
}

main().catch((err) => {
  console.error(err);
  show2D("The 3D story could not load (" + err.message + ").");
});
