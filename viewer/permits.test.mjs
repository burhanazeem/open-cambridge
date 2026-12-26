import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { planStatus, groupPins, permitCard, permitLines, permitNamed, permitSites, permitSteps, permitSummary, permitURL, permitsFor } from "./permits.mjs";
import { massingFor, massingNotes, outside } from "./massing.mjs";
import { groundSite, groundWalls, modelSite, onLot } from "./permit-ground.mjs";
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
  assert.equal(permitNamed(permits, "1406551").model, "1406551");
  // Three permits cover the buildings at 35 Cherry St, and one model shows them all.
  assert.equal(permitNamed(permits, "1410348").model, "1409168");
  assert.equal(permitNamed(permits, "1357880").model, false);
  assert.equal(permitNamed(permits, "0"), undefined);
  assert.equal(permitNamed(permits, "../x"), undefined);
});

for (const model of models) {
  test(`${model.title}: the model matches its permit, lot and the footprints it replaces`, () => {
    const permit = permitNamed(permits, model.id), lot = P.findIndex((p) => p[2] === model.parcel);
    for (const record of [model.id, ...(model.records || [])]) {
      const found = permitNamed(permits, record);
      assert.equal(found.parcel, model.parcel);
      assert.equal(found.model, model.id);
    }
    // Applicants measure height to a roof, a parapet or a roof room, so a model that differs has to say why.
    const roof = model.roof - model.grade, top = Math.max(...model.volumes.map((v) => v.top),
      ...(model.slopes || []).flatMap((p) => p.corners.map((c) => c[2]))) - model.grade;
    // A roof with an overhang is drawn as a slab on top of the walls.
    const slab = Math.max(...(model.canopies || []).map((c) => c.top)) - model.grade;
    assert.ok(roof > 0 && Math.max(top, slab) >= roof - 0.01);
    if (permit.height && Math.min(Math.abs(roof - permit.height), Math.abs(top - permit.height)) > 1.5)
      assert.ok(model.notes.some((n) => /permit|City/.test(n) && /\bft\b|feet/.test(n)), `${roof.toFixed(2)} ft, permit ${permit.height} ft`);
    // Some applicants count a raised basement or a roof room as a story.
    if (permit.stories) assert.ok(Math.abs(Object.keys(model.levels).length - permit.stories) <= 1);
    const here = B.filter((b) => b[5][0]?.[0] === lot).map((b) => b[4]);
    assert.ok(model.replaces.every((row) => here.includes(row)));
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

test("the card names the project in one line and never adds up homes", () => {
  const r = { status: "Active", issued: "2026-05-01", homes: 55, stories: 6 };
  assert.deepEqual(permitSummary([r]), { title: "New construction coming", line: "55 homes · Permitted 2026" });
  assert.equal(permitSummary([r, r]).line, "55 homes · Permitted 2026");
  assert.equal(permitSummary([r, { ...r, homes: 3 }]).line, "Permitted 2026 · 2 permits");
  assert.equal(permitSummary([{ ...r, homes: 1 }, { ...r, homes: 1 }]).line, "Permitted 2026 · 2 permits");
  assert.equal(permitSummary([{ ...r, homes: 0 }]).line, "Permitted 2026");
  // Earlier permits can stay active after the building is finished.
  assert.equal(permitSummary([{ ...r, issued: "2022-05-01" }]).title, "New construction permit");
  assert.equal(permitSummary([{ ...r, status: "Complete" }]).title, "New construction permit");
});

test("an active permit speaks for its lot before a completed one", () => {
  const done = { record: "2", address: "117 Walden St", status: "Complete", issued: "2021-06-21", homes: 1 };
  const open = { record: "1", address: "121 Walden St", status: "Active", issued: "2026-03-09", homes: 4 };
  assert.deepEqual(permitSummary([done, open]), { title: "New construction coming", line: "4 homes · Permitted 2026" });
  assert.deepEqual(permitsFor({ A: [done, open] }, "A").map((r) => r.record), ["1", "2"]);
  assert.equal(permitSites({ A: [done, open] }, ["A"])[0].address, "121 Walden St");
  // 121 Walden St is active and shares its lot with 117 Walden St, which is complete.
  const { parcel } = permitNamed(permits, "154043");
  assert.deepEqual(permitsFor(permits, parcel).map((r) => r.record), ["154043", "186502"]);
  assert.equal(permitSites(permits, [parcel])[0].address, "121 Walden St");
});

test("the card shows the plans' own label, any approved change and any disclaimer", () => {
  const card = (record) => permitCard(permitsFor(permits, permitNamed(permits, record).parcel));
  assert.match(card("1469041"), /<p class="permitPlans"><span>[^<]+<\/span><\/p>/);
  assert.doesNotMatch(card("1469041"), /permitDisclaimer|Revised/);
  assert.match(card("1441923"), /<span>Permit set<\/span><span>Revised<\/span>.*The City approved a smaller rear house on October 6, 2026\./);
  assert.match(card("1441923"), /permitDisclaimer.*schematic design.*not for construction/);
  assert.match(card("1412115"), /<span>Draft<\/span><span>Revised<\/span>.*permitDisclaimer.*draft/);
  assert.match(card("1406551"), /permitDisclaimer.*not for construction/);
  assert.equal(planStatus(undefined), "");
  for (const m of models) {
    const { stage, revision, disclaimer } = m.source.status, r = permitNamed(permits, m.id);
    assert.deepEqual([r.plans, r.change, r.changed, r.disclaimer], [stage, revision?.change, revision?.approved, disclaimer], m.title);
    // Only a change that the City approved may say so.
    assert.equal(/approved/i.test(planStatus({ ...r, disclaimer: "" })), !!revision, m.title);
  }
});

test("the card leads with the picture and the 3D view, and keeps the details in a disclosure", () => {
  const list = [{ status: "Active", issued: "2026-05-01", homes: 2 }];
  const card = permitCard(list, { picture: "a.webp", action: "<button>See it in 3D</button>", body: "BODY" });
  const order = ['src="a.webp"', "New construction coming", "See it in 3D", "<details", "BODY"].map((part) => card.indexOf(part));
  assert.ok(order.every((n, i) => n >= 0 && (!i || n > order[i - 1])), order.join());
  assert.match(card, /<details id="permitDetails"><summary>Permit details<\/summary>/);
  assert.match(permitCard(list, { open: true }), /<details id="permitDetails" open>/);
  assert.doesNotMatch(permitCard(list), /<img/);
});

test("the site list holds every active lot, with the 3D models first and the largest on top", () => {
  const parcels = P.map((p) => p[2]), sites = permitSites(permits, parcels), all = permitSites(permits, parcels, true);
  assert.equal(sites.filter((s) => s.model).length, models.length);
  assert.deepEqual(new Set(sites.filter((s) => s.model).map((s) => s.model)), new Set(models.map((m) => m.id)));
  assert.ok(sites.slice(0, models.length).every((s) => s.model));
  assert.ok(sites.slice(1, models.length).every((s, i) => s.homes <= sites[i].homes));
  assert.ok(sites.every((s) => s.list.some((r) => r.status === "Active")));
  assert.equal(all.length, Object.keys(permits).length);
  assert.equal(new Set(all.map((s) => s.lot)).size, all.length);
  // 32 Wendell St is on the same lot. The modeled building names the site.
  assert.equal(sites.find((s) => s.model === "1412115").address, "34 Wendell St");
  assert.match(permitSteps(0, 53), /1 of 53/);
});

test("pins that would touch share one pin and none are lost", () => {
  const pins = [{ u: 0, v: 0 }, { u: 5, v: 0 }, { u: 100, v: 0 }, { u: 100, v: 30 }], groups = groupPins(pins, 17);
  assert.deepEqual(groups.map((g) => g.pins.length), [2, 1, 1]);
  assert.deepEqual(groupPins([], 17), []);
});

test("a building sits at its average ground and its footing reaches the lowest", () => {
  const slope = { enabled: true, elevationAt: (x) => 20 + x / 10 }, ring = [[0, 0], [100, 0], [100, 50], [0, 50]];
  const { base, bottom } = groundSite([ring], slope);
  assert.ok(Math.abs(base - 25) < 0.01);
  assert.ok(Math.abs(base + bottom - 18.5) < 0.01);
  assert.deepEqual(groundSite([ring], { enabled: false }), { base: 0, bottom: 0 });
  assert.deepEqual(groundSite([ring]), { base: 0, bottom: 0 });
});

test("every model has walls to carry down to the ground, on its own lot", () => {
  const flat = { enabled: true, elevationAt: () => 12 };
  for (const model of models) {
    assert.ok(groundWalls(model).length >= 3, model.title);
    assert.ok(Math.abs(modelSite(model, flat).base - 12) < 1e-6, model.title);
    const lot = P.find((p) => p[2] === model.parcel);
    for (const { a } of groundWalls(model)) {
      const [x, y] = onLot(model.placement, a);
      assert.ok(Math.hypot(x - lot[3], y - lot[4]) < 400, model.title);
    }
  }
});
