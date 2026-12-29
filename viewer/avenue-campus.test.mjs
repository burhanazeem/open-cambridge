import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { design } from "./avenue-design.mjs";
import { campusCanopy } from "./avenue-campus.mjs";
import { studyFor, illustrationHeight } from "./avenue-catalog.mjs";
import { photoLinks } from "./avenue-sources.mjs";
const read = (path) => JSON.parse(gunzipSync(readFileSync(new URL("../walk/" + path, import.meta.url))));
const buildings = new Map(read("sites.dat").B.map((b) => [b[4], b]));
function elevation(row, w, h, options = {}) {
  const detail = { box: [], column: [], glass: [], sign: [] };
  const pen = Object.fromEntries(
    Object.keys(detail).map((k) => [
      k,
      (...args) => {
        assert(args.slice(0, k === "box" ? 6 : 5).every(Number.isFinite), k + " at " + row);
        assert(args.slice(3, k === "box" ? 6 : 5).every((n) => n > 0));
        detail[k].push(args);
      },
    ]),
  );
  design({ row, w, h, fine: true, front: true, ...options }, pen, studyFor(buildings.get(row)), true);
  return detail;
}

test("W11 has a low parapet and four roof monitors separate from W1’s sash", () => {
  const b = buildings.get(3800);
  assert.equal(b[1], 48.5);
  assert.equal(b[6], null);
  assert.equal(illustrationHeight(b), 14.5);
  const street = elevation(3800, 80.99, 14.5);
  assert.equal(street.box.filter((v) => v[6] === 0x657c88 && v[7] > 0).length, 4);
  assert.equal(street.glass.length, 0);
  assert.equal(elevation(3800, 4.74, 14.5).column.length, 0);
  assert.equal(elevation(3800, 52.5, 14.5, { front: false, u: 0.91 }).glass.length, 2);
  assert(elevation(3741, 36.86, 78.92).glass.length > 20);
  assert.equal(photoLinks(b).length, 2);
  assert.equal(b[1], 48.5);
});

test("Lobby 7 has four main shafts, three paired doors and a separate wing", () => {
  const portal = elevation(17064, 80.75, 79.01);
  assert.equal(portal.column.filter((v) => v[4] > 40 && v[3] > 5).length, 4);
  assert.equal(portal.glass.filter((v) => v[1] === 11.96).length, 6);
  assert.match(portal.sign[0][5], /TECHNOLOGY/);
  assert.match(portal.sign[1][5], /ROGERS/);
  const wing = elevation(17064, 113.55, 73.1);
  assert.equal(wing.column.length, 0);
  assert.equal(wing.sign.length, 1);
  assert.equal(elevation(17065, 9.32, 73).glass.length, 0);
  assert.equal(elevation(17062, 34.86, 74).sign.length, 0);
});

test("separate permit points on 570-5 give each cafe its own frontage", () => {
  for (const [X, text] of [
    [1783.76, "LIFE ALIVE"],
    [1814.42, "1369 COFFEE HOUSE"],
  ]) {
    const detail = elevation(14536, 25.5, 53.8, { X });
    assert.deepEqual(
      detail.sign.map((v) => v[5]),
      [text],
    );
  }
});

test("additional campus trees stay on mapped lawns, away from traffic and buildings", () => {
  const streets = read("streets.json.gz");
  function inside(r, x, y) {
    let yes = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > y !== r[j + 1] > y && x < r[i] + ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]))
        yes = !yes;
    }
    return yes;
  }
  let count = 0;
  const flora = {
    tree(x, z) {
      const here = ([ring, ...holes]) =>
        inside(ring, x * 10, -z * 10) && !holes.some((r) => inside(r, x * 10, -z * 10));
      assert(streets.lawns.some(here));
      assert(!streets.roads.some(here));
      assert(!streets.walks.some(here));
      for (const b of buildings.values()) assert(!b[3].some(here));
      count++;
    },
  };
  campusCanopy(flora, 1800, -4100, true);
  assert.equal(count, 0);
  campusCanopy(flora, 5000, -6850, false);
  assert.equal(count, 16);
});

test("City Hall has distinct street, side, chamber and court elevations without extra entrances", () => {
  const front = elevation(5030, 65.4, 50.76);
  const side = elevation(5030, 94.67, 50.76, { front: false, u: .62 });
  const back = elevation(5030, 61.5, 50.76, { front: false });
  const court = elevation(5030, 32.26, 50.76, { front: false });
  for (const face of [front, side, back, court]) {
    assert.ok(face.box.some(box => box[6]?.stone === 0x795442));
    assert.ok(face.box.every(box => box[6] !== 0x795442));
  }
  const arches = face => face.glass.filter(([, y, , , h]) => y === 21 && h === 11.5);
  assert.equal(arches(front).length, 5);
  assert.equal(arches(side).length, 3);
  assert.equal(side.glass.filter(([, , , , h]) => h > 16).length, 3);
  assert.equal(back.glass.filter(([, y]) => y > 18 && y < 39).length, 0);
  assert.equal(court.glass.filter(([, y]) => y === 22).length, 2);
  for (const face of [front, side, back, court]) {
    assert.equal(face.sign.length, 0);
    assert.ok(face.glass.every(([, y]) => y >= 6));
  }
  const tower = elevation(5030, 27.71, 127.26);
  const courses = tower.box.filter(([, y,,,,, tint]) => y === 124 && tint?.stone === 0x795442);
  assert.equal(courses.length, 4, "brownstone reaches every face of the clock tower");
  const dials = tower.box.filter(([, y]) => y === 90.96);
  assert.equal(new Set(dials.map(([, , z]) => Math.round(z))).size, 3);
  assert.equal(dials.length, 4 * 32);
});
