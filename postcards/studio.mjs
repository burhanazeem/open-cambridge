import { loadCity, starts, preset } from "./city.mjs";
import { palettes, move } from "./ink.mjs";
import { history as loadHistory, stories, distance, when } from "./stories.mjs";
import { postmark, paint, printCard, width, artWidth } from "./card.mjs";

const $ = id => document.getElementById(id);
const canvas = $("card");
const q = $("q");
const title = $("title");
const save = $("save");
const ready = "2400 × 1600 PNG · Made on your device";
const buttons = [];
let city, home, view, art, block, loadedFor, request = 0, palette = 0, drag;
let matches = [], selected = -1;
let notes = [], index = 0;

function front() {
  $("back").hidden = true;
  canvas.hidden = false;
  $("flip").textContent = "Flip for a story ↻";
  $("flip").setAttribute("aria-expanded", "false");
  $("drag").textContent = "Drag or use arrow keys to reframe.";
  save.textContent = "Save postcard ↓";
  $("problem").hidden = true;
}

function showStory() {
  const { record, place, feet } = notes[index];
  $("number").textContent = "Cambridge  /  " + (index + 1) + " of " + notes.length;
  $("address").textContent = record.address;
  $("miles").textContent = distance(feet);
  $("spoken").textContent = record.address + ". " + distance(feet) + ".";
  $("date").textContent = record.kind + " · " + when(record.event_date);
  $("story").textContent = record.description;
  $("limits").textContent = record.qualification;
  $("publisher").textContent = record.publisher + " ↗";
  $("publisher").href = record.source;
  $("record").href = "../verify/?q=%23" + record.row;
  $("center").onclick = () => {
    choose(place);
    canvas.focus({ preventScroll:true });
  };
  $("another").hidden = notes.length < 2;
  $("another").setAttribute("aria-label", "Next story after " + record.address);
  postmark($("postmark"), palettes[palette]);
  canvas.hidden = true;
  $("back").hidden = false;
  $("flip").textContent = "Back to the print ↻";
  $("flip").setAttribute("aria-expanded", "true");
  $("drag").textContent = "The PNG includes the front only.";
  save.textContent = "Save the front ↓";
  $("back").scrollIntoView({ block: "nearest" });
}

$("another").onclick = () => {
  index = (index + 1) % notes.length;
  showStory();
};
$("flip").onclick = async () => {
  if (!$("back").hidden) { front(); return; }
  const ticket = request;
  $("flip").disabled = true;
  $("problem").hidden = true;
  try {
    const records = await loadHistory();
    if (ticket !== request) return;
    notes = stories(records, view, city.locate);
    if (!notes.length) throw Error("No stories");
    index = 0;
    showStory();
    $("address").focus({ preventScroll: true });
  } catch {
    if (ticket !== request) return;
    $("problem").textContent = "Couldn’t load stories. Try flipping again.";
    $("problem").hidden = false;
    $("flip").disabled = false;
    $("flip").focus({ preventScroll:true });
  } finally {
    if (ticket === request) $("flip").disabled = false;
  }
};

function button(label, parent, action) {
  const node = document.createElement("button");
  node.textContent = label;
  node.onclick = action;
  parent.append(node);
  return node;
}

function display(dx = 0, dy = 0) {
  if (art) printCard(canvas, art, title.value, palettes[palette], dx, dy);
}

async function draw(reload = true) {
  const ticket = ++request;
  front();
  $("flip").disabled = true;
  drag = null;
  save.disabled = true;
  $("in").disabled = view.span <= 280;
  $("out").disabled = view.span >= 1300;
  buttons.forEach((node, i) => node.setAttribute("aria-pressed", String(i === palette)));
  $("busy").textContent = "Drawing Cambridge…";
  $("busy").hidden = false;
  try {
    const stamp = [view.x,view.y,view.span].join(",");
    const local = reload || !block || stamp !== loadedFor ? await city.nearby(view.x, view.y, view.span) : block;
    if (ticket !== request) return;
    block = local;
    loadedFor = stamp;
    art = paint(block, view, palettes[palette]);
    display();
    canvas.setAttribute("aria-label", palettes[palette].name + " illustration near " + home.label +
      " titled " + (title.value.trim() || "Cambridge"));
    $("status").textContent = block.missing ? "Some 3D models didn’t load. The print uses their footprint outlines." : ready;
    $("busy").hidden = true;
    save.disabled = false;
    $("flip").disabled = false;
  } catch (err) {
    if (ticket !== request) return;
    block = null;
    art = null;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    $("busy").textContent = "Couldn’t draw this view. Try another place.";
    console.error(err);
  }
}

function choose(place) {
  close();
  q.value = "";
  // Keep public tour links current. Never put searches, coordinates or titles in a URL.
  const hash = place.walk.startsWith("district=") ? "#" + place.walk : "";
  if (location.hash !== hash) history.replaceState(null, "", location.pathname + location.search + hash);
  home = { angle: 30, span: 555, ...place };
  title.value = home.title;
  $("place").textContent = place.label;
  $("walk").href = "../walk.html#" + place.walk;
  $("lot").hidden = !place.loc;
  if (place.loc) $("lot").href = "../lots/#" + encodeURIComponent(place.loc);
  const row = place.row;
  $("records").hidden = !row;
  if (row) $("records").href = "../verify/?q=%23" + row;
  $("links").hidden = false;
  view = { ...home };
  draw();
}

function shift(dx, dy) {
  const moved = move(view, dx, dy, artWidth);
  if (Math.hypot(moved.x - home.x, moved.y - home.y) > home.span * 1.4) {
    display();
    $("status").textContent = "Pick another starting place to go farther.";
    return;
  }
  view = moved;
  draw();
}

function close() {
  selected = -1;
  matches = [];
  $("results").hidden = true;
  $("results").replaceChildren();
  q.setAttribute("aria-expanded", "false");
  q.removeAttribute("aria-activedescendant");
}

function highlight() {
  for (const [i, node] of [...$("results").children].entries()) {
    node.setAttribute("aria-selected", String(i === selected));
    if (i === selected) {
      q.setAttribute("aria-activedescendant", node.id);
      node.scrollIntoView({ block: "nearest" });
    }
  }
}

function search() {
  close();
  if (!q.value.trim() || !city) return;
  const list = $("results");
  const typed = q.value.trim().toLowerCase();
  matches = city.find(typed);
  matches.forEach((place, i) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.id = "place-" + i;
    const prefix = place.elsewhere ? "Other street" : place.nearby ? "Nearby" : place.corrected ? "Suggested" : "";
    li.textContent = place.label + (place.mapLot ? " · Lot " + place.mapLot : "") + (prefix ? " · " + prefix : "");
    li.onclick = () => { choose(place); q.blur(); };
    list.append(li);
  });
  if (!matches.length) {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.setAttribute("aria-disabled", "true");
    li.textContent = "No match. Try a street name.";
    list.append(li);
  }
  list.hidden = false;
  q.setAttribute("aria-expanded", "true");
}

q.addEventListener("input", search);
q.addEventListener("focus", search);
q.addEventListener("keydown", event => {
  if (event.key === "Escape") { event.preventDefault(); close(); return; }
  if (!matches.length) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    selected = event.key === "ArrowDown" ? (selected + 1) % matches.length :
      selected < 1 ? matches.length - 1 : selected - 1;
    highlight();
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const hit = matches[selected < 0 ? 0 : selected];
    if (selected < 0 && (hit.nearby || hit.corrected)) {
      selected = 0;
      highlight();
      return;
    }
    choose(hit);
    q.blur();
  }
});
$("results").addEventListener("mousedown", event => event.preventDefault());
q.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== q) close(); }, 150));
document.addEventListener("pointerdown", event => { if (!event.target.closest(".search")) close(); });

for (const [i, colors] of palettes.entries()) {
  const swatch = button(colors.name, $("swatches"), () => { palette = i; draw(false); });
  const chip = document.createElement("i");
  chip.style.background = "linear-gradient(130deg," + colors.leaf[1] + " 50%," + colors.walls[1] + " 50%)";
  swatch.prepend(chip);
  buttons.push(swatch);
}
$("left").onclick = () => { view.angle -= 15; draw(false); };
$("right").onclick = () => { view.angle += 15; draw(false); };
$("in").onclick = () => { view.span = Math.max(280, view.span / 1.25); draw(); };
$("out").onclick = () => { view.span = Math.min(1300, view.span * 1.25); draw(); };
$("reset").onclick = () => { view = { ...home }; draw(); };
title.addEventListener("input", () => {
  front();
  display();
  if (home) canvas.setAttribute("aria-label", "Postcard near " + home.label + " titled " + (title.value.trim() || "Cambridge"));
});

canvas.addEventListener("pointerdown", event => {
  if (save.disabled || drag || event.button !== 0) return;
  drag = { x: event.clientX, y: event.clientY, id: event.pointerId, ratio: width / canvas.getBoundingClientRect().width };
  canvas.setPointerCapture(event.pointerId);
});
function offset(event) {
  return [(event.clientX-drag.x)*drag.ratio, (event.clientY-drag.y)*drag.ratio];
}
canvas.addEventListener("pointermove", event => { if (drag?.id === event.pointerId) display(...offset(event)); });
canvas.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  const delta = offset(event);
  drag = null;
  if (Math.hypot(...delta) > 2) shift(...delta);
  else display();
});
canvas.addEventListener("lostpointercapture", () => { if (drag) { drag = null; display(); } });
canvas.addEventListener("keydown", event => {
  const delta = { ArrowLeft: [-110,0], ArrowRight: [110,0], ArrowUp: [0,-110], ArrowDown: [0,110] }[event.key];
  if (delta && !save.disabled) {
    event.preventDefault();
    shift(...delta);
  }
});

save.onclick = () => {
  display();
  canvas.toBlob(blob => {
    if (!blob) { $("status").textContent = "Couldn’t make a PNG. Please try again."; return; }
    const anchor = document.createElement("a");
    anchor.download = "open-cambridge-postcard.png";
    anchor.href = URL.createObjectURL(blob);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 60000);
  });
};
document.querySelector('a[href="#about"]').onclick = event => {
  event.preventDefault();
  $("about").open = true;
  $("about").querySelector("summary").focus();
  $("about").scrollIntoView();
};

async function init() {
  try {
    [city] = await Promise.all([loadCity(), Promise.allSettled([document.fonts.load("700 50px Unbounded"),
      document.fonts.load("600 24px Instrument"), document.fonts.load("500 24px Instrument")])]);
    q.disabled = false;
    $("settings").disabled = false;
    for (const i of [1, 2, 3]) button(starts[i][0], $("picks"), () => choose(preset(i)));
    button("Surprise me", $("picks"), () => {
      const ids = starts.map((_, i) => i).filter(i => starts[i][0] !== home.label);
      choose(preset(ids[Math.floor(Math.random()*ids.length)]));
    });
    function fromURL() {
      const id = new URLSearchParams(location.hash.slice(1)).get("district");
      choose(city.district.get(id) || preset(1));
    }
    window.addEventListener("hashchange", fromURL);
    fromURL();
  } catch (err) {
    $("busy").textContent = "The city didn’t load. Check the connection and reload.";
    console.error(err);
  }
}
init();
