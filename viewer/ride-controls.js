// Thumb controls for riding and driving on a phone: steer with the left thumb, go and stop with the
// right, and one menu for the rest. walk.js still moves the bike and the car. This file only feeds
// `held`, and its menu presses Walk's own buttons, so both layouts do the same things.
const REACH = 0.05; // the middle of the slider that still goes straight

// Where the slider's knob is, from -1 (left) to 1 (right), as a turn. Small moves turn gently.
export function turnFrom(x) {
  const far = Math.max(0, Math.min(1, (Math.abs(x) - REACH) / (1 - REACH)));
  return Math.sign(x) * far * (0.45 + 0.55 * far) || 0;
}

// The keys and buttons held now, and how far the slider is turned.
export class Held extends Set {
  turn = 0;
  clear() {
    super.clear();
    this.turn = 0;
  }
}

export function rideControls({ $, held, act }) {
  const small = matchMedia("(pointer:coarse), (max-width:790px)");
  const root = $("rideUI"), menu = $("rideMenu"), steer = $("rideSteer"), knob = steer.querySelector("i"), body = document.body;
  let mode = "", finger = null, panel = "";
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  const reach = () => (steer.clientWidth - knob.offsetWidth) / 2 - 6;
  function turn(x) {
    held.turn = turnFrom(x);
    knob.style.transform = `translateX(${(x * reach()).toFixed(1)}px)`;
    steer.setAttribute("aria-valuenow", Math.round(x * 100));
  }
  const aim = (e) => {
    const box = steer.getBoundingClientRect();
    turn(Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / reach())));
  };
  const letGo = () => { finger = null; steer.classList.remove("held"); turn(0); };
  steer.onpointerdown = (e) => {
    e.preventDefault();
    if (finger !== null) return;
    finger = e.pointerId;
    steer.setPointerCapture(finger);
    steer.classList.add("held");
    aim(e);
  };
  steer.onpointermove = (e) => { if (e.pointerId === finger) aim(e); };
  steer.onpointerup = steer.onpointercancel = steer.onlostpointercapture = (e) => { if (e.pointerId === finger) letGo(); };
  steer.onkeydown = (e) => {
    const x = { ArrowLeft: -0.6, ArrowRight: 0.6 }[e.key];
    if (!x) return;
    e.preventDefault();
    e.stopPropagation();
    turn(x);
  };
  steer.onkeyup = steer.onblur = () => { if (finger === null) turn(0); };

  for (const [id, keys] of [["rideGo", { bike: "pedal", car: " " }], ["rideBrake", { bike: "brake", car: "s" }]]) {
    const button = $(id), release = () => { for (const k of Object.values(keys)) held.delete(k); button.classList.remove("held"); };
    const press = () => { held.add(keys[mode]); button.classList.add("held"); };
    button.onpointerdown = (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      press();
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = button.onblur = release;
    button.onkeydown = (e) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      press();
    };
    button.onkeyup = release;
  }
  root.oncontextmenu = (e) => e.preventDefault();

  // One of Walk's own panels, opened from the menu while the rest of the header stays away.
  function show(name) {
    panel = name;
    if (name) body.dataset.ridePanel = name;
    else delete body.dataset.ridePanel;
  }
  const folds = { views: $("views"), display: $("placeSettings"), meet: $("meet") };
  for (const [name, fold] of Object.entries(folds)) fold.addEventListener("toggle", () => { if (!fold.open && panel === name) show(""); });
  new MutationObserver(() => { if ($("lightMenu").hidden && panel === "light") show(""); }).observe($("lightMenu"), { attributeFilter: ["hidden"] });
  function open(name) {
    show(name);
    if (name === "light") $("light").click();
    else folds[name].open = true;
  }

  $("rideOut").onclick = () => act.out();
  $("rideMore").onclick = () => {
    if (panel) {
      if (folds[panel]) folds[panel].open = false;
      else if (!$("lightMenu").hidden) $("light").click();
      return show("");
    }
    letGo();
    held.clear();
    for (const b of menu.querySelectorAll("[data-go]")) b.setAttribute("aria-pressed", String(b.dataset.go === mode));
    put($("rideCamera"), act.camera());
    put($("rideLight"), $("light").textContent.trim());
    put($("rideMusic"), $("music").muted ? "Off" : "On");
    menu.showModal();
  };
  // A tap outside the sheet closes it.
  menu.onclick = (e) => {
    if (e.target === menu) return menu.close();
    const b = e.target.closest("button");
    if (!b) return;
    menu.close();
    const { go, panel: name, act: what } = b.dataset;
    if (go && go !== mode) act.go(go);
    else if (name) open(name);
    else if (what) act[what]();
  };

  return {
    get paused() { return menu.open || !!panel; },
    wants: () => small.matches,
    // Called every frame. now is {mode, name, mph, waiting}, or null on foot.
    update(now) {
      const next = small.matches && now ? now.mode : "";
      if (next !== mode) {
        letGo();
        held.clear();
        if (menu.open) menu.close();
        show("");
        mode = next;
        root.hidden = !mode;
        if (mode) body.dataset.rideUi = mode;
        else delete body.dataset.rideUi;
        $("rideOut").setAttribute("aria-label", mode === "car" ? "Get out of the car" : "Get off the bike");
      }
      if (!mode) return;
      put($("rideStreet"), now.name);
      put($("rideMph"), Math.abs(Math.round(now.mph)) + " mph");
      put($("rideGo"), mode === "bike" ? "Pedal" : now.waiting || now.plaid ? "Go" : "Boost");
    },
  };
}
