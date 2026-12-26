import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { volumes } from "./envelope.mjs";
import { scenarioPanel, wireProposal } from "./scenarios.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/envelopes.json.gz", import.meta.url))));
const berkshire = "F_766939_2960510", small = "F_768563_2960914", split = "F_756831_2963478";
const cam = "F_765775_2961577", mass = "F_756426_2969462";

test("every drawn conditional volume can be toggled, including below another district's base", () => {
  const panel = scenarioPanel(data, split, 5000, false);
  assert.match(panel, /id="extraHeight" checked/);
  assert.match(panel, /Base<\/span>.*85 ft/);
  assert.match(panel, /Conditional<\/span>.*74 ft/);
  assert.match(panel, /different districts/);
  assert.doesNotMatch(panel, /100% affordable|Estimated open space/);
  assert.doesNotMatch(scenarioPanel(data, split, 5000, true), /id="extraHeight" checked/);
  for (const [loc, [parts]] of Object.entries(data.lots)) {
    const html = scenarioPanel(data, loc, null, false);
    assert.equal(html.includes('id="extraHeight"'), volumes(parts).some(v => v.conditional), loc);
    assert.doesNotMatch(html, /NaN|Infinity|undefined/);
  }
});

test("CAM and MAS have distinct open-space starting stories and the same nine-story public portion", () => {
  for (const [loc, start] of [[cam, 7], [mass, 9]]) {
    const panel = scenarioPanel(data, loc, 5893, false);
    assert.ok(panel.includes(start + "+ stories is 884 ft²"));
    assert.match(panel, /9\+ stories, that includes 590 ft² for public or publicly beneficial use/);
    assert.doesNotMatch(scenarioPanel(data, loc, 0, false), /Estimated open space/);
  }
  assert.match(scenarioPanel(data, berkshire, 7472, false), /2,242 ft²/);
  assert.equal(scenarioPanel(data, "missing", 0, false), "");
});

// Exercise the actual input listeners without a browser dependency.
function proposal(loc) {
  const out = {};
  const fields = ["stories", "height", "units", "residential"].map(name => ({
    name, value: "", valueAsNumber: NaN, validity: { valid: true },
    addEventListener(type, fn) { this[type] = fn; },
  }));
  wireProposal({
    querySelectorAll: selector => selector === ".proposal input" ? fields : [],
    querySelector: selector => selector === ".scenario output" ? out : null,
  }, data, loc);
  return (values = {}, invalid) => {
    for (const f of fields) {
      const value = values[f.name];
      f.value = value == null ? "" : String(value);
      f.valueAsNumber = value ?? NaN;
      f.validity.valid = invalid !== f.name;
    }
    fields[0].input();
    return out.textContent;
  };
}

test("C-1 depends on the packed lot-specific tier, independently of the two project size checks", () => {
  const check = proposal(berkshire);
  const base = { stories: 4, height: 45, units: 9, residential: 9999.9 };
  assert.match(check(base), /No modeled inclusionary/);
  for (const over of [{ stories: 5 }, { height: 45.1 }]) {
    assert.match(check({ ...base, ...over }), /C-1 conditional height/);
    assert.doesNotMatch(proposal(small)({ ...base, ...over }), /conditional height/);
  }
  assert.match(check({ ...base, units: 10 }), /10\+/);
  assert.match(check({ ...base, residential: 10000 }), /10,000/);
  assert.match(proposal(split)({ ...base, stories: 5 }), /C-1 conditional height.*which district/);
});

test("active-use thresholds alone do not trigger the corridor inclusionary check", () => {
  for (const [loc, stories, height] of [[cam, 6, 75], [mass, 7, 85], ["F_759260_2966390", 7, 85]]) {
    const check = proposal(loc);
    const base = { stories, height, units: 8, residential: 7500 };
    assert.doesNotMatch(check(base), /corridor height|conditional height/);
    assert.match(check({ ...base, height: height + 0.01 }), /corridor height/);
    assert.match(check({ ...base, stories: stories + 1 }), /corridor height/);
  }
});

test("partial and invalid entries never produce a completed negative result", () => {
  const check = proposal(mass);
  assert.match(check(), /Complete all four/);
  assert.match(check({ units: 10 }), /10\+.*Complete all four/);
  assert.match(check({ units: 10, stories: 1.5 }, "stories"), /whole numbers/);
  assert.match(check({ stories: 1, height: 12, units: 0, residential: 0 }), /No modeled inclusionary/);
  const html = scenarioPanel(data, mass, 5893, true);
  assert.match(html, /ihpplanform.pdf#page=2/);
  assert.match(html, /lines 5d and 6d/);
  assert.match(html, /step="1" name="units"/);
  assert.match(html, /step="any" name="residential"/);
});
