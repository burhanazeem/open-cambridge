import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { permitLines, permitNamed, permitsFor, permitURL } from "./permits.mjs";
import { openingsOf, permitShape, wallsOf } from "./permit-shape.mjs";

const at = (name) => new URL("../" + name, import.meta.url);
const permits = JSON.parse(gunzipSync(readFileSync(at("walk/permits.json.gz"))));
const { P, B } = JSON.parse(gunzipSync(readFileSync(at("walk/sites.dat"))));
const models = readdirSync(at("data/permit-models")).map((f) => JSON.parse(readFileSync(at("data/permit-models/" + f))));
const third = models.find((m) => m.id === "1406551");

test("a parcel lists its permits with plain labels", () => {
  const [r] = permitsFor(permits, "F_769180_2959123");
  const lines = Object.fromEntries(permitLines(r));
  assert.equal(lines.Issued, "December 7, 2026");
  assert.equal(lines.Height, "66.85 ft");
  assert.equal(lines.Homes, "55");
  assert.equal(permitURL(r), "https://cambridgema.portal.opengov.com/records/1406551");
  assert.deepEqual(permitsFor(permits, "missing"), []);
  assert.deepEqual(permitsFor(permits, "constructor"), []);
});

test("a permit without a height or home count leaves those lines out", () => {
  assert.deepEqual(permitLines({ status: "Active", issued: "", stories: null, height: null, homes: 0 }), [["Status", "Active"]]);
});

test("only a permit with a measured model opens from a link", () => {
  assert.equal(permitNamed(permits, "1406551").parcel, "F_769180_2959123");
  assert.equal(permitNamed(permits, "1357880"), undefined);
  assert.equal(permitNamed(permits, "../x"), undefined);
});

for (const model of models) {
  test(`${model.title}: the model matches its permit, lot and the footprints it replaces`, () => {
    const permit = permitNamed(permits, model.id), lot = P.findIndex((p) => p[2] === model.parcel);
    assert.equal(permit.parcel, model.parcel);
    assert.ok(Math.abs(model.roof - model.grade - permit.height) < 0.01);
    assert.equal(Object.keys(model.levels).length, permit.stories);
    assert.deepEqual(B.filter((b) => b[5][0]?.[0] === lot).map((b) => b[4]).sort(), [...model.replaces].sort());
  });

  test(`${model.title}: every window and door fits on its wall without touching another`, () => {
    const openings = openingsOf(model);
    assert.equal(openings.length, model.windows.reduce((n, w) => n + w.levels.length, 0) + model.doors.length);
    for (const [i, a] of openings.entries()) for (const b of openings.slice(i + 1))
      if (a.wall.name === b.wall.name && a.wall.a[0] === b.wall.a[0] && a.wall.a[1] === b.wall.a[1])
        assert.ok(a.right <= b.left || b.right <= a.left || a.top <= b.bottom || b.top <= a.bottom);
  });

  test(`${model.title}: outlines run counterclockwise and the building stays on its lot`, () => {
    const turn = (model.placement.turn * Math.PI) / 180, ring = P.find((p) => p[2] === model.parcel)[8][0][0];
    const lot = Array.from({ length: ring.length / 2 }, (_, i) => [ring[2 * i] / 10, ring[2 * i + 1] / 10]);
    const outside = ([x, y]) => {
      let inside = false, gap = Infinity;
      lot.forEach(([a, b], i) => {
        const [c, d] = lot[(i + 1) % lot.length], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
        gap = Math.min(gap, Math.hypot(x - a - t * (c - a), y - b - t * (d - b)));
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
      });
      return inside ? 0 : gap;
    };
    for (const v of model.volumes) {
      const area = v.outline.reduce((n, a, i) => {
        const b = v.outline[(i + 1) % v.outline.length];
        return n + a[0] * b[1] - b[0] * a[1];
      }, 0);
      assert.ok(area > 0, v.name);
      for (const [x, y] of v.outline)
        assert.ok(outside([model.placement.east + x * Math.cos(turn) - y * Math.sin(turn),
          model.placement.north + x * Math.sin(turn) + y * Math.cos(turn)]) < 2, `${v.name} ${x},${y}`);
    }
  });

  test(`${model.title}: the shape is finite and wall faces point outward`, () => {
    for (const [finish, { positions, uvs }] of permitShape(model)) {
      assert.ok(positions.length && positions.length % 9 === 0, finish);
      assert.equal(positions.length / 3, uvs.length / 2);
      assert.ok([...positions, ...uvs].every(Number.isFinite), finish);
    }
    for (const w of wallsOf(model)) assert.ok(Math.abs(w.along[0] * w.out[1] - w.along[1] * w.out[0] + 1) < 1e-9);
  });
}

test("235 Third St keeps the lengths written on the drawings", () => {
  const walls = wallsOf(third), corner = (volume, i) => third.volumes[volume].outline[i];
  // Sheet A1.2 writes 92'-6 1/2" along the north side from grid A and 11'-0" between floors.
  assert.ok(Math.abs(corner(3, 8)[0] - 0.25 - 92.54) < 0.6);
  const levels = Object.values(third.levels);
  levels.slice(2).forEach((z, i) => assert.ok(Math.abs(z - levels[i + 1] - 11) < 0.01));
  // The Third St wall is one straight line on every floor above the ground.
  const south = walls.find((w) => w.name === "east-south"), north = walls.find((w) => w.name === "east-north");
  assert.ok(Math.abs(south.along[0] * north.along[1] - south.along[1] * north.along[0]) < 0.01);
});
