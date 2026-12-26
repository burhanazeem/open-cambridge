import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bindSearchKeys } from "./search-keys.mjs";

class El extends EventTarget {
  constructor(tag) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.hidden = false;
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = [...nodes];
  }
  querySelectorAll(sel) {
    if (sel !== "button") return [];
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child.tagName === "BUTTON") out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
  closest(sel) {
    return sel === "button" && this.tagName === "BUTTON" ? this : null;
  }
  focus() {
    El.active = this;
  }
  click() {
    this.clicked = (this.clicked || 0) + 1;
  }
}

function setup({ hidden = false } = {}) {
  const input = new El("input");
  const list = new El("div");
  list.hidden = hidden;
  const buttons = ["112 Berkshire St", "561 Cambridge St", "105 Brattle St"].map((label) => {
    const button = new El("button");
    button.textContent = label;
    list.append(button);
    return button;
  });
  const close = () => {
    list.hidden = true;
  };
  bindSearchKeys(input, list, { close, open: () => !list.hidden });
  input.focus();
  return { input, list, buttons, close };
}

function press(current, key, host) {
  const event = new Event("keydown", { cancelable: true });
  Object.defineProperties(event, {
    key: { value: key },
    target: { value: current },
    isComposing: { value: false },
  });
  host.dispatchEvent(event);
  return event;
}

test("ArrowDown from the search field focuses the first suggestion", () => {
  const { input, list, buttons } = setup();
  const event = press(input, "ArrowDown", input);
  assert.equal(event.defaultPrevented, true);
  assert.equal(El.active, buttons[0]);
  assert.equal(list.hidden, false);
});

test("ArrowDown and ArrowUp move through suggestions and ArrowUp from the first returns to the field", () => {
  const { input, list, buttons } = setup();
  press(input, "ArrowDown", input);
  press(buttons[0], "ArrowDown", list);
  assert.equal(El.active, buttons[1]);
  press(buttons[1], "ArrowDown", list);
  assert.equal(El.active, buttons[2]);
  press(buttons[2], "ArrowDown", list);
  assert.equal(El.active, buttons[2]);
  press(buttons[2], "ArrowUp", list);
  assert.equal(El.active, buttons[1]);
  press(buttons[1], "ArrowUp", list);
  assert.equal(El.active, buttons[0]);
  press(buttons[0], "ArrowUp", list);
  assert.equal(El.active, input);
});

test("Escape closes suggestions and returns focus to the search field", () => {
  const { input, list, buttons } = setup();
  press(input, "ArrowDown", input);
  press(buttons[0], "ArrowDown", list);
  const event = press(buttons[1], "Escape", list);
  assert.equal(event.defaultPrevented, true);
  assert.equal(list.hidden, true);
  assert.equal(El.active, input);
  list.hidden = false;
  press(input, "Escape", input);
  assert.equal(list.hidden, true);
  assert.equal(El.active, input);
});

test("ArrowDown does nothing when the suggestion list is closed or empty", () => {
  const closed = setup({ hidden: true });
  press(closed.input, "ArrowDown", closed.input);
  assert.equal(El.active, closed.input);
  const empty = setup();
  empty.list.replaceChildren();
  press(empty.input, "ArrowDown", empty.input);
  assert.equal(El.active, empty.input);
});

test("Enter on a focused suggestion is left to the button", () => {
  const { list, buttons } = setup();
  const event = press(buttons[0], "Enter", list);
  assert.equal(event.defaultPrevented, false);
});

test("atlas and baseline bind the shared suggestion keys", () => {
  const atlas = readFileSync(new URL("./atlas.js", import.meta.url), "utf8");
  const baseline = readFileSync(new URL("./baseline.js", import.meta.url), "utf8");
  assert.match(atlas, /bindSearchKeys\(\$\("q"\), \$\("list"\)/);
  assert.match(baseline, /bindSearchKeys\(q, list/);
  assert.match(baseline, /open: \(\) => !list\.hidden/);
});
