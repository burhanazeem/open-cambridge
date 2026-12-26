import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { centralPath, center } from "./central-paths.mjs";
import { ACTOR_SIZE } from "./vehicles.js";

const movements = ["EN", "EW", "NS", "NW", "SE", "SN", "WE", "WS"];

test("the eight recorded movements advance in feet with a smooth forward heading", () => {
  assert.throws(() => centralPath("N", "N", "car"), RangeError);
  for (const pair of movements) {
    for (const kind of ["car", "bike", "bus"]) {
      const path = centralPath(...pair, kind);
      assert.equal(centralPath(...pair, kind), path);
      assert.ok(path.before > 155 && path.after > 155 && path.stop > 0 && path.stop < path.before);
      assert.deepEqual(path.at(-Infinity), path.at(-path.before));
      assert.deepEqual(path.at(Infinity), path.at(path.after));
      for (let s = -path.before; s + 1 <= path.after; s++) {
        const a = path.at(s),
          b = path.at(s + 1);
        assert.ok(Math.abs(Math.hypot(a.dx, a.dy) - 1) < 1e-9);
        assert.ok(Math.abs(Math.hypot(b.x - a.x, b.y - a.y) - 1) < 0.001);
        assert.ok((b.x - a.x) * a.dx + (b.y - a.y) * a.dy > 0.999);
        assert.ok(b.dx * a.dx + b.dy * a.dy > 0.997);
      }
    }
  }
});

test("bike lines are to the right of each motor approach at its stop bar", () => {
  for (const pair of movements) {
    const car = centralPath(...pair, "car"),
      bike = centralPath(...pair, "bike");
    const a = car.at(-car.stop),
      b = bike.at(-bike.stop);
    assert.ok((b.x - a.x) * a.dy - (b.y - a.y) * a.dx > 3);
    assert.ok(Math.abs((b.x - a.x) * a.dx + (b.y - a.y) * a.dy) < 0.1);
  }
});

// Walk stores rings as alternating east/north in tenths of a foot.
function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i + 1],
      b = ring[j + 1];
    if (a > y !== b > y && x < ring[i] + ((ring[j] - ring[i]) * (y - a)) / (b - a)) hit = !hit;
  }
  return hit;
}

test("stop bars meet City markings and sampled vehicle footprints stay on the roadway", () => {
  const streets = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  function layer(polygons) {
    const nearby = polygons.filter(([r]) =>
      r.some(
        (v, i) =>
          i % 2 === 0 && Math.abs(v / 10 - center[0]) < 300 && Math.abs(r[i + 1] / 10 - center[1]) < 300,
      ),
    );
    return (x, y) =>
      nearby.some(
        (rings) => inside(rings[0], x * 10, y * 10) && !rings.some((r, i) => i && inside(r, x * 10, y * 10)),
      );
  }
  const marked = layer(streets.markings),
    road = layer(streets.roads);
  const raised = layer([...streets.walks, ...streets.islands]);
  for (const pair of movements) {
    for (const kind of ["car", "bus", "truck", "bike", "articulated"]) {
      if (pair === "NW" && kind === "articulated") continue; // No such truck turn in this count.
      const path = centralPath(...pair, kind),
        bar = path.at(-path.stop);
      assert.ok(marked(bar.x, bar.y), pair + " " + kind);
      const [length, width] = ACTOR_SIZE[kind];
      for (let s = -path.before; s <= path.after; s += 5) {
        const p = path.at(s);
        for (const a of [-length / 2, 0, length / 2]) {
          for (const b of [-width / 2, width / 2]) {
            const x = p.x + a * p.dx + b * p.dy;
            const y = p.y + a * p.dy - b * p.dx;
            assert.ok(road(x, y) && !raised(x, y), pair + " " + kind + " at " + s + " ft");
          }
        }
      }
    }
  }
});
