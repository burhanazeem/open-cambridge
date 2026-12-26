import { createWalls, rejoin } from "./roam.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createNavigator } from "./navigation.mjs";
import { avenuePlace, avenueStops } from "./avenue-route.mjs";
import { onAvenue } from "./avenue.mjs";

const streets = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
const nav = createNavigator(streets.paths);
const start = avenuePlace(nav, "arlington").position;
const end = avenuePlace(nav, "boston").position;
const length = 23812.736;

test("Mass Ave stops and both bridge ends stay on the connected street graph", () => {
  assert.equal(avenuePlace(nav, "unknown"), undefined);
  assert.deepEqual([nav.sample(start).x, nav.sample(start).y], [-6755, 8513.8]);
  assert.deepEqual([nav.sample(end).x, nav.sample(end).y], [6007.3, -9528.2]);
  assert.equal(new Set(avenueStops.map(([id]) => id)).size, avenueStops.length);
  for (const [id, , offset, direction = 1] of avenueStops) {
    const { position } = avenuePlace(nav, id);
    const sample = nav.sample(position);
    assert.equal(sample.name, offset < 21714 ? "Massachusetts Ave" : "Harvard Bridge");
    const to = nav.sample(nav.advance(position, length));
    assert.equal(to.x, nav.sample(direction === 1 ? end : start).x, id);
  }
});

test("a complete walk reaches the opposite border from either direction", () => {
  for (const [from, to] of [
    [start, end],
    [end, start],
  ]) {
    const ids = new Set();
    for (let feet = 0; feet < length; feet += 5) {
      const pos = nav.advance(from, feet);
      const { x, y, name } = nav.sample(pos);
      assert.ok(["Massachusetts Ave", "Harvard Bridge"].includes(name));
      assert.ok(onAvenue(streets, x, y));
      ids.add(pos.i);
    }
    assert.equal(ids.size, 112);
    const finish = nav.sample(nav.advance(from, length));
    assert.equal(finish.x, nav.sample(to).x);
    assert.equal(finish.y, nav.sample(to).y);
  }
});

test("side views have a clear return to the walk line", () => {
  const { B } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
  for (const b of B) {
    const xs = [],
      ys = [];
    for (const [p] of b[3])
      for (let i = 0; i < p.length; i += 2) {
        xs.push(p[i] / 10);
        ys.push(p[i + 1] / 10);
      }
    b.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const walls = createWalls(B);
  for (const [id] of avenueStops) {
    const { position, look } = avenuePlace(nav, id);
    if (!look) continue;
    const returned = rejoin(walls, look.slice(0, 2), nav.sample(position), 70);
    assert.equal(returned.foot, null, id);
    assert.ok(returned.feet > 0);
  }
});
