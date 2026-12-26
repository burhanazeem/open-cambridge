import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}`);
  assert.notEqual(start, -1, `${name} is defined in the Shadow Study script`);
  let i = src.indexOf("(", start);
  let depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "(") depth++;
    else if (src[i] === ")") {
      depth--;
      if (depth === 0) {
        i++;
        break;
      }
    }
  }
  while (src[i] !== "{") i++;
  depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`Could not extract ${name}`);
}

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const bindSearchKeys = vm.runInNewContext(`${extractFunction(app, "bindSearchKeys")}; bindSearchKeys;`);

class El extends EventTarget {
  constructor(tag) {
    super();
    this.tagName = String(tag).toUpperCase();
    this.children = [];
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
    this.onclick?.();
  }
}

function setup({ labels = ["Market Street Park · Open space", "795 Massachusetts Ave · 12-34", "City Hall · 12-35"] } = {}) {
  const input = new El("input");
  const list = new El("div");
  const buttons = labels.map((label) => {
    const button = new El("button");
    button.textContent = label;
    list.append(button);
    return button;
  });
  const close = () => {
    list.replaceChildren();
  };
  bindSearchKeys(input, list, { close, open: () => !!list.querySelector("button") });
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

test("ArrowDown from the Shadow Study search field focuses the first suggestion", () => {
  const { input, list, buttons } = setup();
  const event = press(input, "ArrowDown", input);
  assert.equal(event.defaultPrevented, true);
  assert.equal(El.active, buttons[0]);
  assert.equal(list.querySelectorAll("button").length, 3);
});

test("ArrowDown and ArrowUp move through Shadow Study suggestions and ArrowUp from the first returns to the field", () => {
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

test("Escape closes Shadow Study suggestions and returns focus to the search field", () => {
  const { input, list, buttons } = setup();
  press(input, "ArrowDown", input);
  press(buttons[0], "ArrowDown", list);
  const event = press(buttons[1], "Escape", list);
  assert.equal(event.defaultPrevented, true);
  assert.equal(list.querySelectorAll("button").length, 0);
  assert.equal(El.active, input);
  const again = setup();
  press(again.input, "Escape", again.input);
  assert.equal(again.list.querySelectorAll("button").length, 0);
  assert.equal(El.active, again.input);
});

test("ArrowDown does nothing when the Shadow Study suggestion list is empty", () => {
  const empty = setup({ labels: [] });
  press(empty.input, "ArrowDown", empty.input);
  assert.equal(El.active, empty.input);
});

test("Enter on a focused Shadow Study suggestion is left to the button", () => {
  const { list, buttons } = setup();
  const event = press(buttons[1], "Enter", list);
  assert.equal(event.defaultPrevented, false);
});

test("Shadow Study keeps Enter, click dismissal and suggestion-key wiring", () => {
  assert.match(app, /bindSearchKeys\(\$\('search'\), \$\('suggest'\), \{/);
  assert.match(app, /close: \(\) => \$\('suggest'\)\.replaceChildren\(\)/);
  assert.match(app, /open: \(\) => !!\$\('suggest'\)\.querySelector\('button'\)/);
  assert.match(app, /if \(e\.key === 'Enter'\) \$\('suggest'\)\.firstElementChild\?\.click\(\);/);
  assert.match(app, /if \(!e\.target\.closest\('\.search'\)\) \$\('suggest'\)\.replaceChildren\(\);/);
  assert.match(app, /\$\('suggest'\)\.appendChild\(b\);/);
});
