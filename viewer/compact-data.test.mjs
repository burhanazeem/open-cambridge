import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { COMPACT, compact } from "./compact-data.mjs";
import { unpackLines } from "./compact-lines.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url));
const json = (file) => JSON.parse(gunzipSync(read(file)));

test("the browser's map files hold exactly what the originals hold", () => {
  for (const [from, to] of Object.entries(COMPACT)) {
    assert.deepEqual(unpackLines(json(to)), json(from), to + " is out of date. Run node viewer/compact-data.mjs");
    assert.ok(read(to).length < read(from).length * 0.9, to);
  }
});

test("only runs of whole-number pairs are packed", () => {
  const data = { line: [10, 20, 13, 18, -5, 0], floats: [1.5, 2, 3, 4, 5, 6], odd: [1, 2, 3, 4, 5, 6, 7], short: [9, 9, 9, 9],
    mixed: [1, "a", null, [7, 7, 8, 8, 9, 9], 5, 6], text: "x", none: null };
  const packed = JSON.parse(compact(data));
  assert.deepEqual(packed.data.line, [10, 20, 3, -2, -18, -18]);
  assert.deepEqual(packed.data.floats, data.floats);
  assert.deepEqual(unpackLines(packed), data);
  assert.equal(unpackLines(data), data);
  assert.equal(unpackLines(null), null);
});
