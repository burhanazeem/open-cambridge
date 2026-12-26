"use strict";
const $ = id => document.getElementById(id);
const SCALE = [[0, "#c9c7bb", "None"], [1, "#a5d3c4", "1–4"], [5, "#5fb09d", "5–9"], [10, "#2a8375", "10–19"], [20, "#0d4a48", "20 or more"]];
const AMBER = "#d08a22";
const DEDUCTIONS = [["open_ft", "Open for unmetered parking", "#2a8375"], ["metered_ft", "Metered stalls", "#0d4a48"], ["driveway_ft", "Driveways"],
  ["corner_ft", "Corner clearance"], ["crosswalk_ft", "Crosswalks"], ["hydrant_ft", "Hydrants"], ["bus_stop_ft", "Bus stops"],
  ["loading_or_sight_line_ft", "Loading zones and sight lines"], ["no_parking_ft", "No parking"], ["unlisted_ft", "No public rule found", AMBER]];
const SIDES = {N: "North", S: "South", E: "East", W: "West"};
const canvas = $("map"), pen = canvas.getContext("2d");
const KX = Math.cos(42.375 * Math.PI / 180);
let faces = [], streets = new Map(), view = {x: 0, y: 0, k: 1}, whole, picked, hover, queued;

const spaces = n => `${n.toLocaleString("en-US")} space${n === 1 ? "" : "s"}`;
const color = f => !f.central && f.if_unlisted_allowed ? AMBER : SCALE.findLast(s => f.central >= s[0])[1];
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
  const trace = f => { pen.beginPath(); f.path.forEach(([x, y], i) => i ? pen.lineTo(px(x), py(y)) : pen.moveTo(px(x), py(y))); };
  for (const f of faces) if (seen(f)) { trace(f); pen.strokeStyle = f.color; pen.lineWidth = f.central ? thick : thick * .65; pen.stroke(); }
  for (const [f, ink, extra] of [[hover, "#203752", 2], [picked, "#ad421b", 4]]) if (f) { trace(f); pen.strokeStyle = ink; pen.lineWidth = thick + extra; pen.stroke(); }
  if (view.k > 90000) {
    pen.font = "600 13px Instrument, Arial"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.lineWidth = 4; pen.strokeStyle = "#f3f1e6"; pen.fillStyle = "#203752";
    const used = [];
    for (const f of faces) {
      if (!seen(f) || (f.box[2] - f.box[0] + f.box[3] - f.box[1]) * view.k < 130) continue;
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
  let best = reach / view.k, found = null;
  for (const f of faces) {
    if (x < f.box[0] - best || x > f.box[2] + best || y < f.box[1] - best || y > f.box[3] + best) continue;
    for (let i = 1; i < f.path.length; i++) {
      const [a, b] = [f.path[i - 1], f.path[i]], u = b[0] - a[0], v = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)));
      const d = Math.hypot(x - a[0] - t * u, y - a[1] - t * v);
      if (d < best) { best = d; found = f; }
    }
  }
  return found;
}

function show(f, move) {
  picked = f;
  const panel = $("panel");
  panel.replaceChildren(make("h2", f.street), make("p", [`${SIDES[f.side]} side`, place(f), f.addresses && `numbers ${f.addresses}`].filter(Boolean).join(" · "), "muted"));
  const count = make("div", null, "count");
  count.append(make("b", f.central), make("span", `estimated space${f.central === 1 ? "" : "s"}, range ${f.low || 0} to ${f.high || 0}`));
  panel.append(count);
  if (f.metered_or_marked) panel.append(make("p", `Includes ${f.metered_or_marked} mapped metered or accessible ${f.metered_or_marked === 1 ? "space" : "spaces"}.`));
  if (f.if_unlisted_allowed) panel.append(make("p", `No public list says whether part of this side allows parking. It would fit about ${spaces(f.if_unlisted_allowed)}${f.central ? " more" : ""} if it does.`, "note"));
  if (f.flags) for (const [key, text] of [["set aside", "A 2014 permit rule was set aside because a separated bike lane was added and few recent tickets fall here."],
    ["outweigh", "The 2014 list says no parking, but recent tickets point to legal parking."], ["planned", "A separated bike lane is planned here."],
    ["state road", "A state road. It is outside this estimate."], ["corrected", "Corrected by a person who checked this block."]])
    if (f.flags.includes(key)) panel.append(make("p", text, "note"));
  panel.append(make("h3", `${f.curb_ft.toLocaleString("en-US")} feet of curb`));
  for (const [key, label, ink] of DEDUCTIONS) if (f[key]) {
    const bar = make("div", null, "bar"), track = make("div"), fill = make("i");
    fill.style.width = `${100 * f[key] / f.curb_ft}%`; if (ink) fill.style.setProperty("--c", ink);
    track.append(fill); bar.append(make("span", label), make("span", `${f[key].toLocaleString("en-US")} ft`), track); panel.append(bar);
  }
  const link = make("a", "Correct this block"), body = `Block face: ${f.face_id}\nStreet: ${f.street}, ${SIDES[f.side].toLowerCase()} side, ${place(f)}\nEstimate: ${f.central} (${f.low || 0} to ${f.high || 0})\n\nLegal spaces I counted:\nDate:\nPublic source or photo:\n`;
  link.href = `https://github.com/burhanazeem/open-cambridge/issues/new?${new URLSearchParams({title: `Parking: ${f.street} ${f.face_id}`, body})}`;
  const last = make("p"); last.append(link, make("small", ` · ${f.face_id}`)); panel.append(last);
  panel.scrollTop = 0;
  history.replaceState(null, "", "#" + f.face_id);
  if (move) fit(f.box, 2.2); else redraw();
}
function showStreet(name, move = true) {
  const list = streets.get(name), sum = key => list.reduce((n, f) => n + (f[key] || 0), 0), panel = $("panel");
  picked = null;
  const count = make("div", null, "count");
  count.append(make("b", sum("central").toLocaleString("en-US")), make("span", `estimated spaces, range ${sum("low").toLocaleString("en-US")} to ${sum("high").toLocaleString("en-US")}`));
  panel.replaceChildren(make("h2", name), make("p", `${list.length} block face${list.length === 1 ? "" : "s"}`, "muted"), count);
  const scroll = make("div", null, "scroll"), table = make("table"), head = make("tr");
  ["Block", "Side", "Spaces"].forEach(t => head.append(make("th", t))); table.append(head);
  for (const f of [...list].sort((a, b) => parseInt(a.addresses || 1e9) - parseInt(b.addresses || 1e9))) {
    const row = make("tr"), cell = make("td"), link = make("a", place(f) || f.addresses || f.face_id);
    link.href = "#" + f.face_id; link.onclick = e => { e.preventDefault(); show(f, true); };
    cell.append(link); row.append(cell, make("td", SIDES[f.side]), make("td", f.central)); table.append(row);
  }
  scroll.append(table); panel.append(scroll); panel.scrollTop = 0;
  if (move) fit(union(list)); else redraw();
}
function welcome(total) {
  $("panel").replaceChildren(make("h2", "Choose a block"), make("p", "Tap one side of a street, or search for a street by name. Each line is one block face: one side of a street between two corners."),
    make("p", `Parking is estimated on ${total.faces_with_parking.toLocaleString("en-US")} of ${total.block_faces.toLocaleString("en-US")} block faces. About ${(Math.round(total.metered_or_marked / 100) * 100).toLocaleString("en-US")} of the spaces are mapped meters or accessible spaces.`),
    make("p", `Amber lines are sides that appear in no public list of parking rules and draw few or no tickets. They are counted as zero. If every one allowed parking, about ${(Math.round(total.if_unlisted_allowed / 100) * 100).toLocaleString("en-US")} more spaces would fit. Many look like alleys, private ways and closed curbs.`, "note"));
}

function match() {
  const words = $("query").value.toLowerCase().trim(), box = $("matches");
  const found = words ? [...streets.keys()].filter(n => n.toLowerCase().includes(words)).sort((a, b) => !a.toLowerCase().startsWith(words) - !b.toLowerCase().startsWith(words) || a.localeCompare(b)).slice(0, 12) : [];
  box.replaceChildren(...found.map(n => {
    const b = make("button", n); b.type = "button";
    b.append(make("small", `about ${spaces(streets.get(n).reduce((t, f) => t + f.central, 0))}`));
    b.onclick = () => { $("query").value = n; box.hidden = true; showStreet(n); };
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
  $("query").oninput = match;
  $("search").onsubmit = e => { e.preventDefault(); $("matches").querySelector("button")?.click(); };
  addEventListener("resize", redraw);
  addEventListener("hashchange", open);
}
function open() {
  const f = faces.find(x => x.face_id === decodeURIComponent(location.hash.slice(1)));
  if (f) show(f, true);
  return f;
}
function tables(total) {
  const round = n => (Math.round(n / 1000) * 1000).toLocaleString("en-US");
  document.querySelectorAll("[data-total]").forEach(e => { e.textContent = round(total[e.dataset.total]); });
  for (const s of total.studies) {
    const row = make("tr"), miss = s.miss_percent;
    [s.area, s.date, s.compared.toLocaleString("en-US"), s.central.toLocaleString("en-US"), `${miss > 0 ? "+" : miss < 0 ? "−" : ""}${Math.abs(miss).toFixed(0)}%`, `${s.low.toLocaleString("en-US")}–${s.high.toLocaleString("en-US")}`, s.role].forEach(t => row.append(make("td", t)));
    $("studies").tBodies[0].append(row);
  }
  const p = total.random_points;
  $("points").append(`Another check: in 2023 Evan Fields looked at imagery for ${p.points} random spots on Cambridge streets and found an average of ${p.hand_labeled} unmetered parking lanes. At the same spots this estimate finds ${p.estimate}, or ${p.estimate_without_corner_hydrant_bus_crosswalk_clearance} before taking out corners, hydrants, crosswalks and bus stops. `,
    Object.assign(make("a", "His estimate"), {href: "https://evanfields.net/Cambridge-Street-Parking/"}), " was 31,474 unmetered spaces. It divided the total length by 18 feet, so it counts stretches too short for a car.");
}

(async () => {
  try {
    const [map, total] = await Promise.all(["block-faces.geojson", "summary.json"].map(async name => { const r = await fetch(name); if (!r.ok) throw Error(name); return r.json(); }));
    faces = map.features.map(({properties, geometry}) => {
      const path = geometry.coordinates.map(([x, y]) => [x * KX, y]), xs = path.map(p => p[0]), ys = path.map(p => p[1]);
      const f = {...properties, path, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]};
      f.color = color(f);
      let most = -1;
      for (let i = 1; i < path.length; i++) {
        const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
        if (d > most) { most = d; f.longest = [path[i - 1], path[i]]; }
      }
      return f;
    }).sort((a, b) => a.central - b.central);
    for (const f of faces) streets.set(f.street, [...(streets.get(f.street) || []), f]);
    $("legend").append(...[...SCALE.map(s => [s[1], s[2]]), [AMBER, "No public rule found"]].map(([c, label]) => { const e = make("span"), i = make("i"); i.style.setProperty("--c", c); e.append(i, label); return e; }));
    tables(total); welcome(total); wire();
    fit(union(faces)); whole = view.k;
    if (!open()) redraw();
    document.fonts?.ready.then(redraw);
  } catch (error) {
    console.error(error);
    $("panel").replaceChildren(make("p", "The block data did not load. If you opened this file directly, serve the folder with python3 -m http.server and open it from there."));
  }
})();
