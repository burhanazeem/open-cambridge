import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { envelopeMesh, envelopeNotes, envelopeSources, volumes } from "./envelope.mjs";

const data = JSON.parse(gunzipSync(readFileSync(new URL("../walk/envelopes.json.gz", import.meta.url))));
const berkshire = "F_766939_2960510";

test("a volume without its own outline repeats the one below", () => {
  const [low, high] = volumes(data.lots[berkshire][0]);
  assert.deepEqual([low.floor, low.top, high.floor, high.top], [0, 45, 45, 74]);
  assert.equal(high.polygons, low.polygons);
});

test("the mesh rises to the limit, and only the comparison is see-through", () => {
  for (const seeThrough of [false, true]) {
    const mesh = envelopeMesh(data.lots[berkshire][0], seeThrough), solids = mesh.children.filter((o) => o.isMesh);
    const heights = solids.map((o) => (o.geometry.computeBoundingBox(), o.geometry.boundingBox.max.y));
    assert.deepEqual(heights, [45, 74]);
    assert.ok(solids.every((o) => o.material.transparent === seeThrough && (o.material.opacity < 1) === seeThrough));
  }
});

test("notes compare today's building only when one district sets the limit", () => {
  const text = (loc, peak) => envelopeNotes(data, loc, peak).lines.join(" ");
  assert.match(text(berkshire, 52), /4 stories, 45 ft base · 6 stories, 74 ft with inclusionary housing/);
  assert.match(text(berkshire, 52), /52 ft, 7 ft above the 45 ft base estimate/);
  assert.match(text(berkshire, 45), /at the 45 ft base estimate/);
  assert.match(text("F_759260_2966390", 102), /peaks near 102 ft\./);
  assert.match(text("F_759260_2966390", 0), /inclusionary housing/);
});

test("lots without a drawing say why", () => {
  const open = Object.entries(data.lots).find(([, [parts]]) => parts.length === 1 && parts[0][0] === "OS")[0];
  assert.equal(envelopeNotes(data, open).drawn, false);
  assert.match(envelopeNotes(data, open).lines[0], /Housing is not allowed/);
  assert.equal(envelopeNotes(data, "F_0_0").drawn, false);
  assert.deepEqual(envelopeSources(data, "F_0_0").links, []);
  for (const [loc, [parts]] of Object.entries(data.lots)) {
    if (!volumes(parts).length) assert.ok(envelopeNotes(data, loc).lines.length, loc);
    for (const [, url] of envelopeSources(data, loc).links) assert.match(url, /^https:\/\/www\.cambridgema\.gov\//);
  }
});

test("2336 Mass Ave colors 85–100 ft as inclusionary before active uses kick in", () => {
  const id = "F_756426_2969462", parts = data.lots[id][0];
  assert.deepEqual(parts[0][4], [[7,85,0,0,0],[8,100,2,0,0],[12,145,3,15,10]]);
  const bands = volumes(parts);
  assert.ok(bands.some(v => v.top === 85 && !v.conditional));
  assert.ok(bands.some(v => v.floor === 85 && v.top === 100 && v.conditional));
  assert.ok(bands.every(v => v.top <= 85 || v.conditional));
  const text = envelopeNotes(data, id).lines.join(" ");
  assert.match(text, /8 stories, 100 ft with inclusionary housing · 12 stories, 145 ft with inclusionary housing and active/);
  assert.match(text, /15%.*9 stories.*10%/);
});

test("all volumes use the card's base threshold, with no claim of approval", () => {
  for (const [id, [parts]] of Object.entries(data.lots)) {
    const note = envelopeNotes(data,id);
    assert.doesNotMatch(note.lines.join(" "), /allowed outright|unconditional/i);
    for (const part of parts) {
      if (part.length === 1) continue;
      const ceiling = part[4][0][1];
      for (const { floor, top, conditional } of volumes([part])) {
        assert.ok(floor >= ceiling || top <= ceiling, id);
        assert.equal(Boolean(conditional), floor >= ceiling, id);
      }
    }
  }
});

import { scenarios, projectChecks } from "./envelope.mjs";
test("base only hides conditional floors and AHO stays a height comparison", () => {
  const loc = "F_756426_2969462";
  const scene = envelopeMesh(data.lots[loc][0], false, true);
  assert.equal(scene.children.filter(o => o.isMesh).length, 1);
  assert.deepEqual(scenarios(data, loc, 5893), {base:85, top:145, aho:[13,150], required:null, tall:[884,590]});
  assert.deepEqual(scenarios(data, berkshire, 7472).aho, [9,100]);
  assert.equal(scenarios(data, "F_759260_2966390", 108636).aho, null);
  assert.equal(scenarios(data, "missing", 0), null);
});

test("story, height, unit count and residential area work independently", () => {
  const check = props => projectChecks(data.rules["MAS-12"], { stories:7, height:85, units:9, residential:9999, ...props });
  assert.deepEqual(check({}), []);
  for (const props of [{ stories:8 }, {height:85.1}, {units:10}, {residential:10000}]) assert.equal(check(props).length, 1);
  assert.equal(check({stories:8, units:10, residential:10001}).length, 3);
});
