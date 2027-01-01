import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { lightName } from "./lighting.js";
import { createSkyMenu } from "./sky-menu.mjs";
import { skyURL } from "./sky-clock.mjs";
import { walkSettings } from "./links.mjs";

const markup = readFileSync(new URL("walk.html", import.meta.url), "utf8");
const looks = Array.from(
  markup.matchAll(/role="option"[^>]*data-value="(\w+)"[^>]*><i [^>]*><\/i>([^<]+)</g),
  (m) => ({ value: m[1], label: m[2] }),
);

// Just enough of the DOM for the menu: attributes, focus and bubbling events.
class El {
  constructor(doc, attrs = {}, text = "") {
    Object.assign(this, { ownerDocument: doc, attrs, textContent: text, dataset: {}, children: [] });
    this.listeners = {};
    this.parent = null;
    this.hidden = false;
  }
  append(...items) {
    for (const item of items) {
      item.parent = this;
      this.children.push(item);
    }
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  contains(other) {
    for (let el = other; el; el = el.parent) if (el === this) return true;
    return false;
  }
  matches(selector) {
    const [, name, value] = /^\[([\w-]+)(?:=(\w+))?\]$/.exec(selector);
    return value ? this.attrs[name] === value : name in this.attrs;
  }
  closest(selector) {
    for (let el = this; el; el = el.parent) if (el.attrs && el.matches(selector)) return el;
    return null;
  }
  querySelectorAll(selector) {
    return this.children.flatMap((c) => [...(c.matches(selector) ? [c] : []), ...c.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  scrollIntoView(options) { this.lastScroll = options; }
  focus() {
    const before = this.ownerDocument.activeElement;
    this.ownerDocument.activeElement = this;
    if (before && before !== this) before.fire("focusout", { relatedTarget: this });
  }
  fire(type, init = {}) {
    const event = {
      target: this, defaultPrevented: false, stopped: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.stopped = true; },
      ...init,
    };
    for (let el = this; el && !event.stopped; el = el.parent) for (const fn of el.listeners[type] ?? []) fn(event);
    return event;
  }
  press(key, init) { return this.fire("keydown", { key, ...init }); }
}

function setup(value = "springAfterRain") {
  const doc = new El(null);
  doc.ownerDocument = doc;
  doc.defaultView = new El(doc);
  const root = new El(doc);
  const button = new El(doc, { "aria-haspopup": "listbox", "aria-expanded": "false" });
  const label = new El(doc, { "data-sky-label": "" });
  const list = new El(doc, { role: "listbox" });
  list.hidden = true;
  const options = looks.map((look) => {
    const option = new El(doc, { role: "option", "aria-selected": "false" }, look.label);
    option.dataset.value = look.value;
    return option;
  });
  button.append(label);
  list.append(...options);
  root.append(button, list);
  const outside = new El(doc);
  doc.append(root, outside);
  const changes = [];
  let opened = 0;
  const menu = createSkyMenu(root, { onChange: (v) => changes.push(v), onOpen: () => opened++ });
  menu.show(value);
  const option = (name) => options.find((o) => o.dataset.value === name);
  const focused = () => doc.activeElement?.dataset.value;
  return { doc, root, button, label, list, options, outside, menu, changes, option, focused, opened: () => opened };
}

const state = (s) => [s.menu.isOpen, s.list.hidden, s.button.getAttribute("aria-expanded")];
const OPEN = [true, false, "true"], SHUT = [false, true, "false"];

test("the Walk menu lists the ten looks, each one a known light", () => {
  assert.deepEqual(looks.map((l) => l.label),
    ["Morning", "Spring mist", "Daylight", "Autumn sun", "Golden hour", "Blue hour", "Late night", "After rain", "Time Machine", "Live Cambridge"]);
  for (const { value } of looks) assert.equal(lightName(value), value);
  assert.match(markup, /id="light" aria-haspopup="listbox" aria-expanded="false" aria-controls="lightMenu"/);
  assert.match(markup, /id="lightMenu" class="card" role="listbox" aria-label="[^"]+" hidden/);
  assert.ok(!markup.includes('<select id="light"'));
});

test("the shown look sets the label, the accessible name and one selected option", () => {
  const s = setup("golden");
  assert.equal(s.label.textContent, "Golden hour");
  assert.equal(s.button.getAttribute("aria-label"), "Illustrative sunlight: Golden hour");
  assert.equal(s.root.dataset.value, "golden");
  assert.deepEqual(s.options.filter((o) => o.getAttribute("aria-selected") === "true"), [s.option("golden")]);
  s.menu.show("nonsense");
  assert.equal(s.label.textContent, "Golden hour");
  assert.deepEqual(s.changes, []);
});

test("a click opens on the selected look and choosing reports it once", () => {
  const s = setup();
  s.button.fire("click");
  assert.deepEqual(state(s), OPEN);
  assert.equal(s.focused(), "springAfterRain");
  assert.equal(s.opened(), 1);
  s.option("live").fire("click");
  assert.deepEqual(state(s), SHUT);
  assert.equal(s.doc.activeElement, s.button);
  assert.equal(s.label.textContent, "Live Cambridge");
  assert.deepEqual(s.changes, ["live"]);
  s.button.fire("click");
  s.option("live").fire("click");
  assert.deepEqual(s.changes, ["live"], "the same look again changes nothing");
  s.button.fire("click");
  s.button.fire("click");
  assert.deepEqual(state(s), SHUT);
});

test("arrow keys, Home and End open and move without wrapping or choosing", () => {
  const s = setup("day");
  s.button.focus();
  for (const key of ["ArrowDown", "ArrowUp", "Enter", " "]) {
    assert.equal(s.button.press(key).defaultPrevented, true);
    assert.deepEqual(state(s), OPEN);
    assert.equal(s.focused(), "day");
    s.doc.activeElement.press("Escape");
  }
  s.button.press("End");
  assert.equal(s.focused(), "live");
  s.doc.activeElement.press("ArrowDown");
  assert.equal(s.focused(), "live");
  s.doc.activeElement.press("Home");
  assert.equal(s.focused(), "morning");
  s.doc.activeElement.press("ArrowUp");
  assert.equal(s.focused(), "morning");
  s.doc.activeElement.press("ArrowDown");
  assert.equal(s.focused(), "springAfterRain");
  s.doc.activeElement.press("b");
  assert.equal(s.focused(), "blueHourEmber");
  assert.deepEqual(s.changes, []);
});

test("Late night is keyboard selectable and reopens at the same street without a running clock", () => {
  const s = setup("blueHourEmber");
  s.button.press("Enter");
  s.doc.activeElement.press("ArrowDown");
  assert.equal(s.focused(), "lateNight");
  s.doc.activeElement.press("Enter");
  assert.deepEqual(s.changes, ["lateNight"]);
  assert.equal(s.label.textContent, "Late night");
  const base = "https://example.com/walk.html?bike=1&light=time&sky=2026-12-25T03:30:00Z&skyView=100,42#street=central";
  const link = skyURL(base, s.root.dataset.value);
  assert.equal(link.search, "?bike=1&light=lateNight");
  assert.equal(link.hash, "#street=central");
  assert.equal(walkSettings(link.searchParams).light, "lateNight");
  s.button.press("Enter");
  s.doc.activeElement.press("l");
  assert.equal(s.focused(), "live");
  s.doc.activeElement.press("l");
  assert.equal(s.focused(), "lateNight");
});

test("Enter and Space choose the focused look and return to the button", () => {
  const s = setup();
  for (const [key, value] of [["Enter", "golden"], [" ", "rain"]]) {
    s.button.press("ArrowDown");
    s.option(value).focus();
    assert.equal(s.doc.activeElement.press(key).defaultPrevented, true);
    assert.deepEqual(state(s), SHUT);
    assert.equal(s.doc.activeElement, s.button);
    assert.equal(s.root.dataset.value, value);
  }
  assert.equal(s.button.fire("keyup", { key: " " }).defaultPrevented, true, "no extra click from Space");
  assert.deepEqual(s.changes, ["golden", "rain"]);
});

test("Escape, Tab, an outside press and leaving focus all close without a change", () => {
  const s = setup();
  s.button.press("ArrowDown");
  const escape = s.doc.activeElement.press("Escape");
  assert.deepEqual([escape.defaultPrevented, escape.stopped], [true, true]);
  assert.deepEqual(state(s), SHUT);
  assert.equal(s.doc.activeElement, s.button);
  assert.equal(s.button.press("Escape").defaultPrevented, false, "a closed menu leaves Escape to the page");

  s.button.press("ArrowDown");
  assert.equal(s.doc.activeElement.press("Tab").defaultPrevented, false, "Tab still moves on");
  assert.deepEqual(state(s), SHUT);

  s.button.press("ArrowDown");
  s.option("day").fire("pointerdown");
  assert.deepEqual(state(s), OPEN, "a press inside keeps it open");
  s.outside.fire("pointerdown");
  assert.deepEqual(state(s), SHUT);

  s.button.press("ArrowDown");
  s.outside.focus();
  assert.deepEqual(state(s), SHUT);
  assert.equal(s.doc.activeElement, s.outside, "focus is not pulled back");
  assert.deepEqual(s.changes, []);
});

test("keyboard shortcuts with a modifier are left alone", () => {
  const s = setup();
  s.button.focus();
  for (const modifier of ["ctrlKey", "metaKey", "altKey"])
    assert.equal(s.button.press("ArrowDown", { [modifier]: true }).defaultPrevented, false);
  assert.deepEqual(state(s), SHUT);
});

test("rotation and a repeated End reveal the focused option without changing the selection", () => {
  const s = setup("day");
  const last = s.option("live");
  s.button.press("End");
  for (const reveal of [() => s.doc.defaultView.fire("resize"), () => last.press("End")]) {
    last.lastScroll = null;
    reveal();
    assert.equal(last.lastScroll?.block, "nearest");
    assert.equal(s.focused(), "live");
    assert.equal(s.root.dataset.value, "day");
  }
  s.menu.close();
  last.lastScroll = null;
  s.doc.defaultView.fire("resize");
  assert.equal(last.lastScroll, null);
  assert.deepEqual(s.changes, []);
});
