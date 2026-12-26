import test from "node:test";
import assert from "node:assert/strict";
import { createTimeMachine } from "./time-machine.mjs";

// Exercise the controller with the native date/time constraints supplied by the browser.
function panel(t) {
  const elements = {}, copies = [], events = {};
  const root = {
    hidden: true,
    querySelector(selector) {
      return elements[selector] ??= {
        hidden: selector === "#skyError",
        validity: { valid: true },
        style: { setProperty() {} },
        setAttribute(name, value) { this[name] = value; },
        focus() { root.focused = this; },
      };
    },
    addEventListener(type, fn) { events[type] = fn; },
  };
  const url = new URL("https://example.com/walk.html?light=time&sky=2026-12-25T03:30:00Z#street=central");
  const globals = {
    location: url,
    history: { replaceState(_state, _name, next) { url.href = next.href; } },
    navigator: { clipboard: { writeText: async href => copies.push(href) } },
    document: { addEventListener() {} },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const clock = createTimeMachine(root, { change() {}, view: () => [99, 12] });
  t.after(() => clock.show(false));
  clock.show(true);
  const field = name => root.querySelector("#sky" + name);
  const day = field("Date"), time = field("Time");
  function edit(date, hour) {
    day.value = date;
    time.value = hour;
    day.validity.valid = date >= day.min && date <= day.max;
    time.validity.valid = !!hour;
    time.oninput();
  }
  return { clock, url, copies, root, events, edit, day, time, field };
}

test("invalid Cambridge edits pause playback and cannot share the previous sky", async t => {
  const { clock, url, copies, edit, field } = panel(t);
  const initial = clock.instant;
  await field("Copy").onclick();
  assert.equal(field("Copy").textContent, "Copied");
  const link = url.href;
  for (const [date, hour, bad] of [
    ["2026-03-08", "02:30", "Time"], ["2026-03-08", "", "Time"],
    ["", "08:00", "Date"], ["1599-12-31", "23:59", "Date"], ["2201-01-01", "00:00", "Date"],
  ]) {
    edit(date, hour);
    assert.equal(field(bad)["aria-invalid"], "true");
    assert.equal(field("Error").hidden, false);
    assert.equal(field("Copy").textContent, "Copy link");
    for (const name of ["Copy", "Play", "Rail"]) assert.equal(field(name).disabled, true);
    await field("Copy").onclick();
    field("Play").onclick();
    assert.equal(field("Play")["aria-label"], "Play sky");
    assert.equal(clock.instant, initial);
    assert.equal(url.href, link);
    assert.deepEqual(copies, [link]);
  }
  edit("2026-03-08", "03:30");
  assert.equal(field("Time")["aria-invalid"], "false");
  assert.equal(field("Error").hidden, true);
  for (const name of ["Copy", "Play", "Rail"]) assert.equal(field(name).disabled, false);
  await field("Copy").onclick();
  assert.equal(new URL(copies.at(-1)).searchParams.get("sky"), "2026-03-08T07:30:00Z");
});

test("Escape, Restore and history recover valid fields, including the second fall-back hour", t => {
  const { clock, edit, events, day, time, field, root } = panel(t);
  field("Play").onclick();
  edit("2026-03-08", "02:30");
  assert.equal(field("Play")["aria-label"], "Play sky");
  events.keydown({ key: "Escape" });
  assert.equal(root.focused, time);
  assert.deepEqual([day.value, time.value], ["2026-12-24", "22:30:00"]);
  edit("", "01:30");
  field("Restore").onclick();
  assert.equal(root.focused, day);
  edit("2026-03-08", "02:30");
  clock.restore(new URLSearchParams({ sky: "2026-11-01T06:30:00Z" }));
  clock.show(true);
  assert.equal(field("Copy").disabled, false);
  assert.equal(field("Error").hidden, true);
  assert.equal(field("Repeat").hidden, false);
  assert.equal(field("Zone").textContent, "EST");
  field("Repeat").onclick();
  assert.equal(field("Zone").textContent, "EDT");
  assert.equal(clock.instant, Date.parse("2026-11-01T05:30:00Z"));
});

test("a late clipboard success cannot confirm an invalid edit", async t => {
  const { edit, field } = panel(t);
  const pending = Promise.withResolvers();
  navigator.clipboard.writeText = () => pending.promise;
  const copied = field("Copy").onclick();
  edit("2026-03-08", "02:30");
  pending.resolve();
  await copied;
  assert.equal(field("Copy").textContent, "Copy link");
  assert.equal(field("Copy").disabled, true);
});
