import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { centralPath } from "./central-paths.mjs";
import { geometry } from "./traffic-paths.mjs";
import { ACTOR_SIZE } from "./vehicles.js";
import index from "../walk/traffic/index.json" with { type: "json" };

const kinds = {
  Light: "car",
  MotorizedVehicle: "car",
  Bus: "bus",
  SingleUnitTruck: "truck",
  ArticulatedTruck: "articulated",
  Bicycle: "bike",
};

function turns(slug) {
  const src = slug === "central" ? "central-counts" : "traffic/" + slug;
  const { bins } = JSON.parse(readFileSync(new URL("../walk/" + src + ".json", import.meta.url)));
  const found = new Map();
  for (const { movements } of bins)
    for (const [from, to, kind] of movements) found.set([from, to, kind].join("/"), [from, to, kind]);
  return [...found.values()];
}

test("the mapped legs agree with the reported day, including offsets, diagonals and returns", () => {
  assert.equal(geometry("central").path, centralPath);
  assert.throws(() => geometry("unknown"), RangeError);
  assert.throws(() => geometry("first-thorndike").path("E", "N", "car"), RangeError);
  const garden = geometry("garden-mass");
  assert.notEqual(garden.legs.N, garden.exits.N);
  for (const { slug } of index) {
    const site = geometry(slug),
      active = new Set();
    assert.ok(Number.isFinite(site.yaw));
    for (const [from, to, kind] of turns(slug)) {
      active.add(from);
      active.add(to);
      const path = site.path(from, to, kind);
      assert.equal(path, site.path(from, to, kinds[kind]));
      assert.ok(path.before >= 145 && path.after >= 150 && path.stop > 0 && path.stop < path.before);
      assert.deepEqual(path.at(Infinity), path.at(path.after));
      assert.deepEqual(path.at(-Infinity), path.at(-path.before));
      for (let s = -path.before; s + 1 <= path.after; s += 1) {
        const p = path.at(s),
          q = path.at(s + 1);
        assert.ok(Math.abs(Math.hypot(p.dx, p.dy) - 1) < 1e-9);
        assert.ok(Math.abs(Math.hypot(q.x - p.x, q.y - p.y) - 1) < 0.004);
        assert.ok(p.dx * q.dx + p.dy * q.dy > 0.97);
      }
    }
    assert.deepEqual(new Set(Object.keys(site.legs)), active);
  }
});

// Index the nearby edges by northing band to make dense footprint checks inexpensive.
// Walk coordinates alternate east/north in tenths of a local survey foot.
function layer(polygons, [cx, cy]) {
  const edges = new Map();
  for (const rings of polygons) {
    if (
      !rings[0].some(
        (x, i) => i % 2 === 0 && Math.abs(x / 10 - cx) < 450 && Math.abs(rings[0][i + 1] / 10 - cy) < 450,
      )
    )
      continue;
    const bands = new Map();
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const y1 = ring[i + 1],
          y2 = ring[j + 1];
        if (y1 === y2) continue;
        const edge = [ring[i], y1, y2, (ring[j] - ring[i]) / (y2 - y1)];
        for (let y = Math.floor(Math.min(y1, y2) / 100); y <= Math.floor(Math.max(y1, y2) / 100); y++) {
          if (!bands.has(y)) bands.set(y, []);
          bands.get(y).push(edge);
        }
      }
    }
    for (const [y, band] of bands) {
      if (!edges.has(y)) edges.set(y, []);
      edges.get(y).push(band);
    }
  }
  return (x, y) => {
    const row = edges.get(Math.floor(y / 10));
    return row?.some((edges) => {
      let hit = false;
      for (const [x1, y1, y2, slope] of edges) {
        if (y1 > y * 10 !== y2 > y * 10 && x * 10 < x1 + (y * 10 - y1) * slope) hit = !hit;
      }
      return hit;
    });
  };
}

test("street cameras stand on sidewalks and each recorded class fits the mapped pavement", () => {
  const streets = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const step = process.env.CHECK_TRAFFIC_PATHS === "1" ? 0.5 : 5;
  for (const { slug } of index) {
    const { center, curb, path } = geometry(slug);
    const road = layer(streets.roads, center),
      walk = layer(streets.walks, center),
      island = layer(streets.islands, center);
    assert.ok(road(...center) && walk(...curb), slug);
    for (const [from, to, kind] of turns(slug)) {
      const [length, width] = ACTOR_SIZE[kinds[kind]];
      const line = path(from, to, kind);
      for (let s = -line.before; s <= line.after; s += step) {
        const p = line.at(s);
        for (const a of [-length / 2, 0, length / 2]) {
          for (const b of [-width / 2, width / 2]) {
            const x = p.x + a * p.dx + b * p.dy,
              y = p.y + a * p.dy - b * p.dx;
            if (!road(x, y) || walk(x, y) || island(x, y))
              assert.fail([slug, from, to, kind, s].join(" ") + " leaves the road");
          }
        }
      }
    }
  }
});
