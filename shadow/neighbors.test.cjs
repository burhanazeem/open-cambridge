const { test } = require('node:test');
const assert = require('node:assert/strict');
const { gunzipSync } = require('node:zlib');
const E = require('./engine.js');
const neighborScreen = require('./neighbors.js');

test('225 Broadway at 140 ft, including common ground on the site', () => {
  global.window = {};
  require('./city.js');
  const city = JSON.parse(gunzipSync(Buffer.from(window.SHADOW_PACK, 'base64')));
  delete global.window;
  const data = E.dataset(city);
  const cfg = {
    changes: [{ row: 14560, h: 140 }],
    cap: 95,
    target: city.parks.find((p) => p.join === 287),
  };
  const rows = neighborScreen(E, data, city.parcels, cfg);
  assert.equal(rows.length, 23);
  assert.equal(rows.filter((r) => r.addr === '225 Broadway').length, 1);
  assert.ok(
    rows.every(
      (r) =>
        r.n > 0 && r.snaps.length === 16 && r.snaps[15] === null && r.maxAdd > 0 && r.maxRemove === 0,
    ),
  );
  assert.deepEqual(
    rows.slice(0, 3).map((r) => [r.addr, r.n, r.maxAdd, r.peakIndex]),
    [
      ['90 Bristol St', 110, 7000, 13],
      ['11 Market St', 41, 2900, 2],
      ['13 Market St', 44, 2300, 2],
    ],
  );
  // Compare to the engine's receptor analysis without the screen's culling.
  const target = city.parcels.find((p) => p.gid === rows[0].gid);
  const study = E.prepare(data, { ...cfg, target }, 10);
  assert.equal(study.spacing, 10);
  assert.equal(study.pts.length, rows[0].n);
  const checks = E.dates.flatMap((date) =>
    [540, 720, 900, 1080].map((minute) => {
      const counts = E.instant(study, date, minute);
      return counts && [counts[3] * 100, counts[4] * 100];
    }),
  );
  assert.deepEqual(rows[0].snaps, checks);
});

function rect(l, b, r, t) {
  return [l, b, r, b, r, t, l, t].map((v, i) => v + (i % 2 ? 2959000 : 766000));
}
const parcel = { id: 'lot', gid: 'x', addr: 'test', polys: [[rect(0, 0, 20, 700)]] };
const footprint = rect(0, 0, 20, 20);
const unknown = { row: 2, h: null, polys: [[rect(0, 20, 10, 30)]] };

test('clip ground to 600 ft and exclude both removed and unknown footprints', () => {
  const data = E.dataset({ buildings: [{ row: 1, h: 180, polys: [[footprint]] }, unknown] });
  const compare = (h) => neighborScreen(E, data, [parcel], { changes: [{ row: 1, h }], cap: 95 });
  const [r] = compare(0);
  assert.equal(r.n, 2 * 62 - 4 - 1);
  assert.equal(r.maxAdd, 0);
  assert.ok(r.maxRemove > 0);
  assert.equal(
    r.peakIndex,
    r.snaps.findIndex((s) => s && s[1] === r.maxRemove),
  );
  assert.deepEqual(compare(180), []);
});

test('new construction excludes its footprint and empty lots without samples', () => {
  const data = E.dataset({ buildings: [unknown] });
  const cfg = { changes: [{ ring: footprint, h: 180 }], cap: 95 };
  const tiny = { ...parcel, id: 'tiny', polys: [[rect(1, 31, 2, 32)]] };
  const rows = neighborScreen(E, data, [parcel, tiny], cfg);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].n, 2 * 62 - 4 - 1);
  assert.equal(rows[0].maxRemove, 0);
  assert.ok(rows[0].maxAdd > 0);
});

test('zero-height sketches leave common ground available in both analyses', () => {
  const data = E.dataset({ buildings: [unknown] });
  const empty = { ring: rect(10, 25, 20, 55), h: 0 };
  const base = { target: parcel, changes: [{ ring: footprint, h: 180 }], cap: 95 };
  const trial = { ...base, changes: [...base.changes, empty] };
  assert.deepEqual(E.prepare(data, trial).pts, E.prepare(data, base).pts);
  const small = { ...parcel, polys: [[rect(0, 0, 20, 95)]] };
  const compare = (cfg) => neighborScreen(E, data, [small], cfg)[0].n;
  assert.equal(compare(trial), compare(base));
});
