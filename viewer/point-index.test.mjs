import test from "node:test";
import assert from "node:assert/strict";
import { pointIndex } from "./point-index.mjs";
import { streetDirection } from "./entry.js";

test("roof candidates retain input order on shared edges and negative cell boundaries", () => {
  const cells = pointIndex(24);
  cells.add(-96, -96, 0, 24, "lower");
  cells.add(-24, -48, 24, 24, "upper");
  cells.add(-24, -48, -24, -48, "vertex");
  assert.deepEqual(cells.at(-24, -48), ["lower", "upper", "vertex"]);
  assert.deepEqual(cells.at(0, 24), ["lower", "upper"]);
  assert.deepEqual(cells.at(-48, -48), ["lower"]);
  assert.deepEqual(cells.at(-120, 24), []);
});

test("street buckets preserve ties, address preference and the inclusive search radius", () => {
  function line(name, x) {
    const path = [name, [10*x, -5000, 10*x, 5000]];
    path.box = [x, -500, x, 500];
    return path;
  }
  const west = line("West St", -276), east = line("East St", -236);
  const milesAway = Array.from({ length: 100 }, (_, i) => line("Far St", 6000 + 10*i));
  for (const pair of [[east, west], [west, east]]) {
    const indexed = { paths: [...pair, ...milesAway] };
    for (const x of [-421, -256, -91, -90.9]) {
      for (const address of [undefined, "12 West St", "1 East St"]) {
        const expected = streetDirection({ paths: pair }, x, -256, address);
        assert.deepEqual(streetDirection(indexed, x, -256, address), expected);
      }
    }
  }
  const unboxed = ["Other", [-2560, 200, -2560, 400]];
  assert.equal(streetDirection({ paths: [...milesAway, unboxed] }, -256, 0).d, 20);
});
