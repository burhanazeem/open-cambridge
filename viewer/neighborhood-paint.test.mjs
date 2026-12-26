import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Batch } from "./ground.js";
import { neighborhoodPaint, pairedMarkings } from "./neighborhood-paint.mjs";
import avenue from "../walk/avenue-paint.json" with { type: "json" };

const load = (name) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + name + ".json.gz", import.meta.url))));
const data = load("neighborhood-paint");
const { markings } = load("streets");

test("Short strokes have source rows, correct tile bounds and no duplicate Avenue geometry", () => {
  const seen = new Set([...avenue.bikes, ...avenue.letters].map(([, p]) => p.join()));
  let n = 0, m = 0;
  for (const [i, j, bikes, letters] of data.tiles) {
    n += bikes.length;
    m += letters.length;
    for (const [oid, p] of [...bikes, ...letters]) {
      assert.ok(Number.isInteger(oid) && oid > 0 && oid <= 95791);
      assert.ok(p.length >= 4 && p.length % 2 === 0 && p.every(Number.isInteger));
      for (let k = 2; k < p.length; k += 2) assert.ok(p[k] !== p[k-2] || p[k+1] !== p[k-1]);
      assert.equal(Math.floor(p[0] / (data.tile * 10)), i);
      assert.equal(Math.floor(p[1] / (data.tile * 10)), j);
      assert.ok(!seen.has(p.join()));
      seen.add(p.join());
    }
  }
  assert.deepEqual([n, m, data.green.length], [15564, 1553, 26]);
});

test("Recolor complete pairs only, using the original polygon identities", () => {
  const paired = pairedMarkings(data, markings, false);
  const independent = pairedMarkings(data, markings, true);
  assert.equal(paired.size, 2 * 662);
  assert.equal(independent, pairedMarkings(data, markings, true));
  const mass = new Set(avenue.pairs.map(([oid]) => oid));
  for (const pair of data.pairs) {
    assert.equal(pair.length, 2);
    const shared = pair.some(([oid]) => mass.has(oid));
    for (const [oid, index] of pair) {
      assert.ok(![83423, 83424, 83564, 83577].includes(oid)); // Hampshire pilot
      assert.ok(paired.has(markings[index]));
      assert.equal(independent.has(markings[index]), !shared);
    }
  }
  // A mismatched first coordinate invalidates both lines.
  const changed = markings.slice();
  const [[, i], [, j]] = data.pairs[0];
  changed[i] = [[0, 0, 2, 2, 3, 1]];
  const safe = pairedMarkings(data, changed, false);
  assert.ok(!safe.has(changed[i]) && !safe.has(changed[j]));
  assert.equal(pairedMarkings(null, markings, true), undefined);
});

function draw(x, y, along = false, source = data) {
  const batch = new Batch({ w: 1, h: 1 });
  batch.ink = batch.paint = true;
  neighborhoodPaint(batch, source, x, y, along);
  return batch;
}

test("Local paint loads at both ends of the city and leaves the Avenue to its existing layer", () => {
  for (const [x, y, green] of [
    [3924, -2516, true], [7508, -5541, true], [-3363, -756, true],
    [1320, -7233, true], [-8356, 837, false], [5262, -1911, false],
  ]) {
    const { ix, pos } = draw(x, y);
    assert.ok(ix.length > 0 && ix.length < 12000);
    assert.ok(ix.every((i) => i >= 0 && i < pos.length / 3));
    assert.ok(pos.every(Number.isFinite));
    let band = false;
    for (let i = 0; i < pos.length; i += 3) {
      assert.ok(Math.hypot(pos[i] - x, -pos[i + 2] - y) < 420);
      assert.ok(pos[i + 1] === .016 || pos[i + 1] === .032);
      if (pos[i + 1] === .016) band = true;
    }
    assert.equal(band, green);
  }
  assert.ok(draw(2187, -4507, true).ix.length < draw(2187, -4507).ix.length);
  assert.equal(draw(80000, -80000).ix.length, 0);
  assert.equal(draw(2187, -4507, false, null).ix.length, 0);
  assert.deepEqual(draw(3924, -2516).pos, draw(3924, -2516).pos);
});

test("Closed strokes keep open interiors and short turns avoid inverted triangles", () => {
  const loop = [0, 0, 10, 0, 10, 10, 0, 10, 0, 0];
  const bend = [15, 0, 20, 0, 20, 1, 15, 1];
  const { ix, pos } = draw(0, 0, true, { tile: 256, tiles: [[0, 0, [[1, loop]], [[2, bend]]]], green: [] });
  assert.equal(ix.length, 7 * 6);
  let loopArea = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [[a, b], [c, d], [e, f]] = ix.slice(i, i+3).map((j) => [pos[j*3], -pos[j*3+2]]);
    const area = ((c-a)*(f-b) - (e-a)*(d-b)) / 2;
    assert.ok(area > 0);
    if (i < 24) loopArea += area;
  }
  assert.ok(Math.abs(loopArea - 4 * .21) < 1e-8);
});
