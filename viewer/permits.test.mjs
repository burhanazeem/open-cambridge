import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { permitLines, permitNamed, permitsFor, permitURL } from "./permits.mjs";
import { massingFor, massingNotes, outside } from "./massing.mjs";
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

test("a link names a known permit and nothing else", () => {
  assert.equal(permitNamed(permits, "1406551").parcel, "F_769180_2959123");
  assert.equal(permitNamed(permits, "1406551").model, true);
  assert.equal(permitNamed(permits, "1357880").model, false);
  assert.equal(permitNamed(permits, "0"), undefined);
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

const square = [[[0, 0, 1000, 0, 1000, 1000, 0, 1000]]];
const plain = { model: false, issued: "2026-05-01", height: 40, stories: 4, area: 10000 };

test("a massing holds the listed floor area at the listed height", () => {
  const { shape } = massingFor(plain, square);
  assert.deepEqual(shape.ring.map((p) => p.map(Math.round)), [[25, 25], [75, 25], [75, 75], [25, 75]]);
  assert.equal(shape.height, 40);
  assert.equal(shape.storyHeight, 10);
  assert.equal(massingFor({ ...plain, area: 60000 }, square).shape.capped, true);
});

test("a massing needs a 2026 permit, a height, a floor area and a clear place on the lot", () => {
  for (const off of [{ model: true }, { issued: "2025-12-31" }, { issued: "" }, { height: null }])
    assert.deepEqual(massingFor({ ...plain, ...off }, square), {});
  for (const off of [{ area: null }, { stories: null }, { area: 1000 }]) {
    const { shape, reason } = massingFor({ ...plain, ...off }, square);
    assert.ok(!shape && reason);
  }
  assert.ok(massingFor(plain, [square[0], square[0]]).reason);
});

test("every 2026 permit with a height has a model, a massing or a reason, and stays on its lot", () => {
  const lots = new Map(P.map((p) => [p[2], p])), tally = { model: 0, shape: 0, reason: 0 };
  for (const [parcel, list] of Object.entries(permits)) for (const r of list) {
    if (!(r.issued >= "2026") || !r.height) continue;
    const polygons = lots.get(parcel)[8], { shape, reason } = massingFor(r, polygons);
    tally[r.model ? "model" : shape ? "shape" : "reason"]++;
    assert.ok(r.model || shape || reason, r.record);
    if (!shape) continue;
    const flat = polygons[0][0], lot = Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i] / 10, flat[2 * i + 1] / 10]);
    const size = Math.abs(shape.ring.reduce((n, [a, b], i) => {
      const [c, d] = shape.ring[(i + 1) % shape.ring.length];
      return n + (a - lot[0][0]) * (d - lot[0][1]) - (c - lot[0][0]) * (b - lot[0][1]);
    }, 0)) / 2;
    if (!shape.capped) assert.ok(Math.abs(size * r.stories - r.area) < 1, r.address);
    for (const p of shape.ring) assert.ok(outside(lot, p) < 0.06, r.address);
    assert.equal(massingNotes(shape).some((n) => n.includes("near the middle")), !shape.capped);
  }
  assert.ok(tally.model >= 1 && tally.shape > tally.reason, JSON.stringify(tally));
});
