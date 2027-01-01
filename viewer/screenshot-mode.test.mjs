import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { screenshotMode } from "./screenshot-mode.mjs";

const markup = readFileSync(new URL("walk.html", import.meta.url), "utf8");

function page() {
  const classes = new Set(), events = new EventTarget();
  const doc = {
    body: { dataset: {}, classList: {
      toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
      contains: name => classes.has(name),
    } },
    defaultView: events,
    exitPointerLock() { this.pointerLockElement = null; },
  };
  const scene = { ownerDocument: doc, focus() { doc.activeElement = this; } };
  const elements = { scene, placeSettings: { open: true }, screenshotEnter: {}, screenshotExit: { hidden: true } };
  const mode = screenshotMode(id => elements[id]);
  // Walk's usual key listener can leave a vehicle on Escape.
  const received = [];
  events.addEventListener("keydown", event => received.push(event.key));
  function press(key, extra) {
    const e = new Event("keydown", { cancelable: true });
    Object.defineProperty(e, "target", { value: extra?.target ?? scene });
    Object.assign(e, { key, repeat: extra?.repeat, metaKey: extra?.metaKey });
    events.dispatchEvent(e);
    return e.defaultPrevented;
  }
  return { ...elements, doc, mode, press, received };
}

test("the Display action hides the interface and the exit button restores the same scene", () => {
  const { doc, mode, placeSettings, screenshotEnter, screenshotExit, scene } = page();
  assert.equal(mode.active, false);
  doc.pointerLockElement = scene;
  screenshotEnter.onclick();
  assert.equal(doc.pointerLockElement, null);
  assert.equal(mode.active, true);
  assert.equal(screenshotExit.hidden, false);
  assert.equal(doc.body.classList.contains("screenshot"), true);
  assert.equal(placeSettings.open, false);
  assert.equal(doc.activeElement, scene);
  screenshotExit.onclick();
  assert.equal(mode.active, false);
  assert.equal(doc.body.classList.contains("screenshot"), false);
  assert.equal(doc.activeElement, scene);
});

test("one Escape press leaves screenshot mode without leaving the ride", () => {
  const { mode, press, received } = page();
  assert.equal(press("h"), true);
  assert.equal(mode.active, true);
  assert.equal(press("w"), false);
  assert.equal(press("Escape"), true);
  assert.equal(mode.active, false);
  assert.equal(press("Escape", { repeat: true }), true);
  assert.deepEqual(received, ["w"]);
  assert.equal(press("Escape"), false);
  assert.deepEqual(received, ["w", "Escape"]);
});

test("H works over the street and leaves typing and system shortcuts alone", () => {
  const { mode, press, doc } = page();
  assert.equal(press("h", { target: { tagName: "INPUT" } }), false);
  assert.equal(press("h", { metaKey: true }), false);
  assert.equal(mode.active, false);
  press("h", { target: doc.body });
  press("h", { repeat: true });
  assert.equal(mode.active, true);
  press("h");
  assert.equal(mode.active, false);
});

test("H reaches the horn at the wheel while Display can still hide the controls", () => {
  const { mode, doc, received, press, screenshotEnter } = page();
  doc.body.dataset.riding = "car";
  doc.body.dataset.driving = "";
  assert.equal(press("h"), false);
  assert.equal(press("H", { target: doc.body }), false);
  assert.deepEqual(received, ["h", "H"]);
  assert.equal(mode.active, false);
  screenshotEnter.onclick();
  assert.equal(mode.active, true);
  assert.equal(press("h"), false);
  assert.equal(mode.active, true);
  assert.equal(press("Escape"), true);
  assert.equal(mode.active, false);
  delete doc.body.dataset.driving;
  assert.equal(press("h"), true);
  assert.equal(mode.active, true);
});

test("the exit is outside the hidden interface, alongside the scene and its film filter", () => {
  assert.match(markup, /<summary>Display<\/summary>\s*<div id="placeOptions"[^>]*>\s*<button[^>]*id="screenshotEnter"/);
  assert.match(markup, /<\/canvas>\s*<button[^>]*id="screenshotExit"[^>]*hidden>/);
  assert.match(markup, /body\.screenshot > :not\(#scene,#sceneFilters,#screenshotExit\) \* \{visibility:hidden !important\}/);
});
