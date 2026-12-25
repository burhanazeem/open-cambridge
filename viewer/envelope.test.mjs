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
  assert.match(text(berkshire, 52), /4 stories, 45 ft, or 6 stories, 74 ft with inclusionary housing/);
  assert.match(text(berkshire, 52), /52 ft, 7 ft above the 45 ft limit/);
  assert.match(text(berkshire, 45), /at the 45 ft limit/);
  assert.match(text("F_759260_2966390", 102), /peaks near 102 ft\./);
  assert.match(text("F_759260_2966390", 0), /Above 7 stories it must include inclusionary housing/);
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
