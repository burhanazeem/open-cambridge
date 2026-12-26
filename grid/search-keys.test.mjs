import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}`);
  assert.notEqual(start, -1, `${name} is defined in the Street Atlas script`);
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

const atlas = readFileSync(new URL("./atlas.js", import.meta.url), "utf8");
const bindSearchKeys = vm.runInNewContext(`${extractFunction(atlas, "bindSearchKeys")}; bindSearchKeys;`);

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
    this.onclick?.();
  }
}

function setup({ hidden = false, labels = ["Massachusetts Ave (12,4)", "Mass Ave Bridge (13,4)", "Grid 4,8"] } = {}) {
  const input = new El("input");
  const list = new El("div");
  list.hidden = hidden;
  const buttons = labels.map((label) => {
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

test("ArrowDown from the Street Atlas search field focuses the first suggestion", () => {
  const { input, list, buttons } = setup();
  const event = press(input, "ArrowDown", input);
  assert.equal(event.defaultPrevented, true);
  assert.equal(El.active, buttons[0]);
  assert.equal(list.hidden, false);
});

test("ArrowDown and ArrowUp move through Street Atlas suggestions and ArrowUp from the first returns to the field", () => {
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

test("Escape closes Street Atlas suggestions and returns focus to the search field", () => {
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

test("ArrowDown does nothing when the Street Atlas suggestion list is closed or empty", () => {
  const closed = setup({ hidden: true });
  press(closed.input, "ArrowDown", closed.input);
  assert.equal(El.active, closed.input);
  const empty = setup({ labels: [] });
  press(empty.input, "ArrowDown", empty.input);
  assert.equal(El.active, empty.input);
});

test("Enter on a focused Street Atlas suggestion is left to the button", () => {
  const { list, buttons } = setup();
  const event = press(buttons[0], "Enter", list);
  assert.equal(event.defaultPrevented, false);
});

test("Street Atlas keeps submit, pointer dismissal and suggestion-key wiring", () => {
  assert.match(atlas, /bindSearchKeys\(term,results,\{close:\(\)=>\{results\.hidden=true;\},open:\(\)=>!results\.hidden\}\)/);
  assert.match(atlas, /\$\("search"\)\.onsubmit=e=>\{e\.preventDefault\(\);results\.querySelector\("button"\)\?\.click\(\);\}/);
  assert.match(atlas, /document\.addEventListener\("pointerdown",e=>\{if\(!e\.target\.closest\("#search"\)\)results\.hidden=true;\}\)/);
  assert.match(atlas, /button\(results,/);
});
