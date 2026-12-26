import {faceHash, mapFace, matchingStreets, nearestFace, selection, streetHash} from "./map.mjs";
const $ = id => document.getElementById(id);
const SCALE = [[0, "#c9c7bb", "0 estimated"], [1, "#a5d3c4", "1–4"], [5, "#5fb09d", "5–9"], [10, "#2a8375", "10–19"], [20, "#0d4a48", "20 or more"]];
const AMBER = "#d08a22", CONFLICT = "#894374";
const conflicts = f => f.central > 0 && f.flags?.includes("tickets outweigh");
const uncertain = f => f.unlisted_ft || f.unconfirmed_ft || conflicts(f);
const DEDUCTIONS = [["open_ft", "Estimated unmetered curb", "#2a8375"], ["metered_ft", "Mapped stalls", "#0d4a48"], ["driveway_ft", "Driveways"],
  ["corner_ft", "Corner clearance"], ["crosswalk_ft", "Crosswalks"], ["hydrant_ft", "Hydrants"], ["bus_stop_ft", "Bus stops"],
  ["loading_or_sight_line_ft", "Loading zones and sight lines"], ["no_parking_ft", "Other exclusions"],
  ["clearance_ft", "Travel lane clearance"], ["unconfirmed_ft", "Unconfirmed schedule", AMBER], ["unlisted_ft", "No matched rule", AMBER]];
const SIDES = {N: "North", S: "South", E: "East", W: "West"};
const canvas = $("map"), pen = canvas.getContext("2d");
let total, faces = [], streets = new Map(), view = {x: 0, y: 0, k: 1}, whole, picked, hover, queued;

const spaces = n => `${n.toLocaleString("en-US")} space${n === 1 ? "" : "s"}`;
function color(f) {
  if (conflicts(f)) return CONFLICT;
  if (!f.central && uncertain(f)) return AMBER;
  return SCALE.findLast(s => f.central >= s[0])[1];
}
const place = f => f.from === "end" && f.to === "end" ? "" : f.to === "end" ? `${f.from} to the end` : f.from === "end" ? `${f.to} to the end`
  : f.from === f.to ? `at ${f.from}` : `${f.from} to ${f.to}`;
const make = (tag, text, className) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (className) e.className = className; return e; };

function draw() {
  queued = 0;
  const ratio = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, w, h);
  pen.lineCap = "round";
  const px = x => (x - view.x) * view.k + w / 2, py = y => h / 2 - (y - view.y) * view.k;
  const thick = Math.max(1.3, Math.min(7, view.k / 34000));
  const seen = f => px(f.box[2]) > -20 && px(f.box[0]) < w + 20 && py(f.box[1]) > -20 && py(f.box[3]) < h + 20;
  const trace = f => {
    pen.beginPath();
    for (const path of f.paths) {
      path.forEach(([x, y], i) => i ? pen.lineTo(px(x), py(y)) : pen.moveTo(px(x), py(y)));
    }
  };
  for (const f of faces) if (seen(f)) { trace(f); pen.strokeStyle = f.color; pen.lineWidth = f.central ? thick : thick * .65; pen.stroke(); }
  for (const [f, ink, extra] of [[hover, "#203752", 2], [picked, "#ad421b", 4]]) if (f) { trace(f); pen.strokeStyle = ink; pen.lineWidth = thick + extra; pen.stroke(); }
  if (view.k > 90000) {
    pen.font = "600 13px Instrument, Arial"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.lineWidth = 4; pen.strokeStyle = "#f3f1e6"; pen.fillStyle = "#203752";
    const used = [];
    for (const f of faces) {
      if (!f.longest || !seen(f) || (f.box[2] - f.box[0] + f.box[3] - f.box[1]) * view.k < 130) continue;
      const [a, b] = f.longest, x = px((a[0] + b[0]) / 2), y = py((a[1] + b[1]) / 2);
      if (x < 0 || y < 0 || x > w || y > h || used.some(u => Math.abs(u[0] - x) < 105 && Math.abs(u[1] - y) < 34 || u[2] === f.street && Math.hypot(u[0] - x, u[1] - y) < 330)) continue;
      used.push([x, y, f.street]);
      let turn = Math.atan2(py(b[1]) - py(a[1]), px(b[0]) - px(a[0]));
      if (Math.abs(turn) > Math.PI / 2) turn += Math.PI;
      pen.save(); pen.translate(x, y); pen.rotate(turn); pen.strokeText(f.street, 0, 15); pen.fillText(f.street, 0, 15); pen.restore();
    }
  }
}
const redraw = () => { queued ||= requestAnimationFrame(draw); };
function fit(box, pad = 1.08) {
  view = {x: (box[0] + box[2]) / 2, y: (box[1] + box[3]) / 2, k: Math.min(canvas.clientWidth / Math.max(box[2] - box[0], .0012) / pad, canvas.clientHeight / Math.max(box[3] - box[1], .0012) / pad)};
  redraw();
}
const union = list => list.reduce((b, f) => [Math.min(b[0], f.box[0]), Math.min(b[1], f.box[1]), Math.max(b[2], f.box[2]), Math.max(b[3], f.box[3])], [9e9, 9e9, -9e9, -9e9]);
function zoom(factor, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) {
  const k = Math.max(whole * .7, Math.min(2.4e6, view.k * factor)), dx = x - canvas.clientWidth / 2, dy = canvas.clientHeight / 2 - y;
  view.x += dx / view.k - dx / k; view.y += dy / view.k - dy / k; view.k = k;
  redraw();
}
function nearest(cx, cy, reach) {
  const x = (cx - canvas.clientWidth / 2) / view.k + view.x, y = (canvas.clientHeight / 2 - cy) / view.k + view.y;
  return nearestFace(faces, x, y, reach / view.k);
}

function select(name, hash) {
  $("query").value = name;
  $("matches").hidden = true;
  $("tip").hidden = true;
  hover = null;
  if (location.hash !== hash) history.replaceState(null, "", hash || location.pathname + location.search);
}

function show(f, move) {
  select(f.street, faceHash(f.face_id));
  picked = f;
  const panel = $("panel");
  panel.replaceChildren(make("h2", f.street), make("p", [`${SIDES[f.side]} side`, place(f), f.addresses && `numbers ${f.addresses}`].filter(Boolean).join(" · "), "muted"));
  const count = make("div", null, "count");
  count.append(make("b", f.central), make("span", `estimated space${f.central === 1 ? "" : "s"}${(f.low || 0) === (f.high || 0) ? " in all scenarios" : ", range " + (f.low || 0) + " to " + (f.high || 0)}`));
  panel.append(count);
  if (f.metered_or_marked) panel.append(make("p", `Includes ${f.metered_or_marked} mapped metered or accessible ${f.metered_or_marked === 1 ? "space" : "spaces"}.`));
  if (f.unlisted_ft) {
    const extra = f.if_unlisted_allowed ? " It could fit about " + spaces(f.if_unlisted_allowed) + " if parking is allowed." : "";
    panel.append(make("p", "Part of this curb has no matched schedule. We excluded that length from the central estimate." + extra, "note"));
  }
  if (f.unconfirmed_ft) panel.append(make("p", "A 2014 schedule covers part of this curb, but the evidence is inconclusive. We excluded that length from the central estimate.", "note"));
  if (f.clearance_ft) panel.append(make("p", "This stretch may be too narrow. The model reserves 10 feet for traffic and assumes 7 feet per parked car.", "note"));
  if (!conflicts(f) && f.basis?.includes("tickets")) panel.append(make("p", "This estimate relies on where tickets were issued. Check current signs before parking.", "note"));
  if (f.flags) for (const [key, text] of [["set aside", "A 2014 permit rule was set aside because a separated bike lane was added and few recent tickets fall here."],
    ["outweigh", "Ticket activity conflicts with a 2014 no-parking rule here. The model treats some of this curb as usable. Check current signs."], ["planned", "A separated bike lane is planned here."],
    ["boundary clipped", "Only the part within Cambridge counts."],
    ["divided road", "The model follows the outer curb around the median."],
    ["state road", "State road segments fall outside this estimate."], ["corrected", "Corrected by a person who checked this block."]])
    if (f.flags.includes(key)) panel.append(make("p", text, "note"));
  panel.append(make("h3", `${(f.curb_ft || 0).toLocaleString("en-US")} feet of curb`));
  for (const [key, label, ink] of DEDUCTIONS) if (f[key]) {
    const bar = make("div", null, "bar"), track = make("div"), fill = make("i");
    fill.style.width = `${100 * f[key] / f.curb_ft}%`; if (ink) fill.style.setProperty("--c", ink);
    track.append(fill); bar.append(make("span", label), make("span", `${f[key].toLocaleString("en-US")} ft`), track); panel.append(bar);
  }
  const link = make("a", "Correct this block"), body = `Block face: ${f.face_id}\nStreet: ${f.street}, ${SIDES[f.side].toLowerCase()} side, ${place(f)}\nEstimate: ${f.central} (${f.low || 0} to ${f.high || 0})\n\nLegal spaces I counted:\nDate:\nPublic source or photo:\n`;
  link.href = `https://github.com/burhanazeem/open-cambridge/issues/new?${new URLSearchParams({title: `Parking: ${f.street} ${f.face_id}`, body})}`;
  const last = make("p"); last.append(link, make("small", ` · ${f.face_id}`)); panel.append(last);
  panel.scrollTop = 0;
  const back = make("button", "See all of " + f.street, "back");
  back.onclick = () => { showStreet(f.street); focusPanel(); };
  panel.prepend(back);
  if (move) fit(f.box, 2.2); else redraw();
}
function showStreet(name, move = true) {
  select(name, streetHash(name));
  const list = streets.get(name), sum = key => list.reduce((n, f) => n + (f[key] || 0), 0), panel = $("panel");
  picked = null;
  const count = make("div", null, "count");
  count.append(make("b", sum("central").toLocaleString("en-US")), make("span", `estimated spaces, range ${sum("low").toLocaleString("en-US")} to ${sum("high").toLocaleString("en-US")}`));
  panel.replaceChildren(make("h2", name), make("p", `${list.length} block face${list.length === 1 ? "" : "s"}`, "muted"), count);
  const scroll = make("div", null, "scroll"), table = make("table"), head = make("tr");
  ["Block", "Side", "Spaces"].forEach(t => head.append(make("th", t))); table.append(head);
  for (const f of [...list].sort((a, b) => parseInt(a.addresses || 1e9) - parseInt(b.addresses || 1e9))) {
    const row = make("tr"), cell = make("td"), link = make("a", place(f) || f.addresses || f.face_id);
    link.href = faceHash(f.face_id);
    link.onclick = e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(f, true);
      focusPanel();
    };
    cell.append(link); row.append(cell, make("td", SIDES[f.side]), make("td", f.central + (uncertain(f) ? "*" : ""))); table.append(row);
  }
  if (list.some(uncertain)) panel.append(make("p", "* Some curb has missing or conflicting evidence. Select a block for details.", "note"));
  scroll.append(table); panel.append(scroll); panel.scrollTop = 0;
  if (move) fit(union(list)); else redraw();
}
function welcome(total, invalid = false) {
  picked = null;
  $("panel").replaceChildren(make("h2", invalid ? "Block or street unavailable" : "Choose a block"),
    make("p", "Tap one side of a street or search by street name. Each line represents one side of one block."),
    make("p", `The central estimate includes parking on ${total.faces_with_parking.toLocaleString("en-US")} of ${total.block_faces.toLocaleString("en-US")} sides. About ${(Math.round(total.metered_or_marked / 100) * 100).toLocaleString("en-US")} spaces are mapped meters or accessible spaces.`),
    make("p", "Amber marks sides with zero estimated spaces where some rules are uncertain. Purple marks estimates where tickets conflict with a 2014 no-parking rule. Check the block details and current signs.", "note"));
}
function focusPanel() {
  const panel = $("panel");
  panel.focus({preventScroll: true});
  panel.scrollIntoView({block: "nearest"});
}

function match() {
  const words = $("query").value.toLowerCase().trim(), box = $("matches");
  const found = matchingStreets(streets.keys(), words);
  box.replaceChildren(...found.map(n => {
    const b = make("button", n); b.type = "button";
    b.append(make("small", `about ${spaces(streets.get(n).reduce((t, f) => t + f.central, 0))}`));
    b.onclick = () => { showStreet(n); focusPanel(); };
    return b;
  }));
  if (words && !found.length) box.append(make("p", "No street by that name", "muted"));
  box.hidden = !words;
}
function wire() {
  const touches = new Map(); let moved = 0, gap = 0;
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, at(e)); moved = 0; gap = 0; };
  canvas.onpointermove = e => {
    const now = at(e), before = touches.get(e.pointerId), tip = $("tip");
    if (!before) {
      const f = nearest(...now, 9);
      if (f !== hover) { hover = f; redraw(); }
      tip.hidden = !f; canvas.style.cursor = f ? "pointer" : "grab";
      if (f) { tip.textContent = `${f.street}, ${SIDES[f.side].toLowerCase()} side: ${spaces(f.central)}`; tip.style.left = `${Math.min(now[0] + 14, canvas.clientWidth - 190)}px`; tip.style.top = `${now[1] + 16}px`; }
      return;
    }
    touches.set(e.pointerId, now);
    if (touches.size === 1) {
      const dx = now[0] - before[0], dy = now[1] - before[1];
      moved += Math.abs(dx) + Math.abs(dy); view.x -= dx / view.k; view.y += dy / view.k; redraw();
    } else {
      const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      gap = d; moved = 99;
    }
  };
  canvas.onpointerup = e => { touches.delete(e.pointerId); if (moved < 6) { const f = nearest(...at(e), e.pointerType === "touch" ? 22 : 10); if (f) show(f); } };
  canvas.onpointercancel = e => touches.delete(e.pointerId);
  canvas.onpointerleave = () => { hover = null; $("tip").hidden = true; redraw(); };
  canvas.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) / 170), ...at(e)); }, {passive: false});
  canvas.onkeydown = e => {
    const step = {ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60]}[e.key];
    if (step) { view.x += step[0] / view.k; view.y += step[1] / view.k; redraw(); }
    else if (e.key === "+" || e.key === "=") zoom(1.5); else if (e.key === "-") zoom(1 / 1.5); else return;
    e.preventDefault();
  };
  $("plus").onclick = () => zoom(1.7); $("minus").onclick = () => zoom(1 / 1.7); $("home").onclick = () => fit(union(faces));
  const search = $("search"), input = $("query"), matches = $("matches");
  input.oninput = match;
  input.onfocus = match;
  input.onclick = () => { if (matches.hidden) match(); };
  search.onkeydown = e => {
    if (e.key === "Escape") {
      e.preventDefault();
      input.focus();
      matches.hidden = true;
      return;
    }
    if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
    if (matches.hidden) match();
    const options = [...matches.querySelectorAll("button")];
    if (!options.length) return;
    e.preventDefault();
    const i = options.indexOf(document.activeElement);
    if (e.key === "ArrowDown") (options[i + 1] || input).focus();
    else (i < 0 ? options.at(-1) : options[i - 1] || input).focus();
  };
  document.addEventListener("pointerdown", e => { if (!search.contains(e.target)) matches.hidden = true; });
  document.addEventListener("focusin", e => { if (!search.contains(e.target)) matches.hidden = true; });
  $("search").onsubmit = e => { e.preventDefault(); match(); matches.querySelector("button")?.click(); };
  addEventListener("resize", () => {
    const city = union(faces), scale = view.k / whole;
    const {x, y} = view;
    fit(city);
    whole = view.k;
    view = {x, y, k: Math.min(2.4e6, whole * scale)};
  });
  addEventListener("hashchange", restore);
}
function restore() {
  const {kind, key} = selection(location.hash);
  if (kind === "section") return;
  if (kind === "street" && streets.has(key)) return showStreet(key);
  const face = kind === "face" && faces.find(f => f.face_id === key);
  if (face) return show(face, true);
  select("", "");
  welcome(total, kind !== "home");
  fit(union(faces));
}
function tables(total) {
  const round = n => (Math.round(n / 1000) * 1000).toLocaleString("en-US");
  document.querySelectorAll("[data-total]").forEach(e => { e.textContent = round(total[e.dataset.total]); });
  for (const s of total.studies) {
    const row = make("tr"), miss = s.miss_percent;
    [s.area, s.date, s.compared.toLocaleString("en-US"), s.central.toLocaleString("en-US"), `${miss > 0 ? "+" : miss < 0 ? "−" : ""}${Math.abs(miss).toFixed(1)}%`, `${s.low.toLocaleString("en-US")}–${s.high.toLocaleString("en-US")}`, s.role].forEach(t => row.append(make("td", t)));
    $("studies").tBodies[0].append(row);
  }
  const flagged = faces.filter(conflicts).length;
  $("conflicts").textContent = "On " + flagged + " sides with estimated parking, ticket activity conflicts with a 2014 no-parking rule. We flag those estimates in purple for review.";
  const gap = total.held_out_miss_percent;
  $("comparison").textContent = "Across the three areas originally held out, the central estimate is " +
    Math.abs(gap).toFixed(1) + "% " + (gap < 0 ? "below" : "above") + " the combined comparable counts. The range shows how assumptions affect the estimate.";
  const p = total.random_points;
  $("points").append(`In 2023 Evan Fields looked at imagery for ${p.points} random spots on Cambridge streets and found an average of ${p.hand_labeled} unmetered parking lanes. At the same spots this estimate finds ${p.estimate}, or ${p.estimate_without_corner_hydrant_bus_crosswalk_clearance} before taking out corners, hydrants, crosswalks and bus stops. `,
    Object.assign(make("a", "His estimate"), {href: "https://evanfields.net/Cambridge-Street-Parking/"}), " was 31,474 unmetered spaces. It divided the total length by 18 feet, so it counts stretches too short for a car.");
}

(async () => {
  try {
    const [map, summary] = await Promise.all(["block-faces.geojson", "summary.json"].map(async name => { const r = await fetch(name, {cache: "no-cache"}); if (!r.ok) throw Error(name); return r.json(); }));
    total = summary;
    if (!total.block_faces || map.features.length !== total.block_faces ||
        map.features.reduce((sum, f) => sum + f.properties.central, 0) !== total.central) {
      throw Error("Map and summary are from different builds");
    }
    faces = map.features.map(mapFace).sort((a, b) => a.central - b.central);
    for (const f of faces) {
      f.color = color(f);
      if (!streets.has(f.street)) streets.set(f.street, []);
      streets.get(f.street).push(f);
    }
    $("legend").append(...[...SCALE.map(s => [s[1], s[2]]), [AMBER, "0 estimated · uncertain rules"], [CONFLICT, "Conflicting evidence"]].map(([c, label]) => { const e = make("span"), i = make("i"); i.style.setProperty("--c", c); e.append(i, label); return e; }));
    tables(total); welcome(total); wire();
    fit(union(faces)); whole = view.k;
    restore();
    document.fonts?.ready.then(redraw);
  } catch (error) {
    console.error(error);
    const retry = make("button", "Reload map");
    retry.onclick = () => location.reload();
    $("panel").replaceChildren(make("p", "The block data could not load. Try again or download the block table below."), retry);
  }
})();
