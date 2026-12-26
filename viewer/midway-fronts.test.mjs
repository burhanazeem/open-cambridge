import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { studyFor } from "./avenue-catalog.mjs";
import { design } from "./avenue-design.mjs";
import { avenueStops } from "./avenue-route.mjs";
import { photoLinks } from "./avenue-sources.mjs";
import { fittings, mcdonough, shopWindow, windowScene } from "./midway-fronts.mjs";

const { B, P } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat", import.meta.url))));
const records = new Map(B.map((b) => [b[4], b]));

// Frames in feet from the December wall planes. Test the same writer contract as Walk.
function draw(row, X, w, h, shops = true, fine = true) {
  const parts = { box: [], sign: [], glass: [], column: [] };
  const pen = Object.fromEntries(
    Object.keys(parts).map((name) => [
      name,
      (...args) => {
        const sizes = args.slice(3, name === "box" ? 6 : 5);
        assert(args.slice(0, 3).every(Number.isFinite), name + " position at " + row);
        assert(
          sizes.every((v) => Number.isFinite(v) && v > 0),
          name + " dimensions at " + row,
        );
        if (name === "box") {
          assert.ok(Number.isInteger(args[6]), "missing paint at " + row);
          assert.ok(args[5] < 30, "unexpected depth at " + row);
        }
        parts[name].push(args);
      },
    ]),
  );
  const study = studyFor(records.get(row)).slice();
  if (!shops) study[4] = "";
  design({ row, X, w, h, front: true, fine }, pen, study, shops);
  return parts;
}

test("the McDonough sign links to the two restoration slides on the matching lot only", () => {
  const building = records.get(5168);
  assert.equal(building[0], "539-6");
  assert.equal(P[building[5][0][0]][2], "F_761901_2959430");
  const links = photoLinks(building);
  assert.deepEqual(
    links.map((l) => new URL(l.url).hash),
    ["#page=106", "#page=107"],
  );
  for (const { url } of links) assert.match(url, /cambridgema\.gov\/.*awards_2023_slides_sm\.pdf#/);
  const changed = building.slice();
  changed[0] = "other";
  assert.deepEqual(photoLinks(changed), []);
});

test("the blade reads both ways without replacing any of the three fascias", () => {
  const { sign, glass, box } = draw(5168, 952, 81.4, 18);
  const fascia = sign.filter((v) => !v[8]);
  assert.deepEqual(
    fascia.map((v) => v[5]),
    ["MASS AVE DINER", "DANA HILL LIQUORS", "THE PLOUGH AND STARS"],
  );
  for (const turn of [-Math.PI / 2, Math.PI / 2]) {
    const face = sign.filter((v) => v[8] === turn).sort((a, b) => b[1] - a[1]);
    assert.equal(face.map((v) => v[5]).join(""), "BOTTLEDLIQUORS");
    assert(face.every((v) => v[1] > 8 && v[2] > v[3] / 2));
  }
  const doors = glass.filter((v) => v[5] === 7);
  assert.equal(doors.length, 3);
  assert.deepEqual(
    doors.map((v) => Math.floor(4 * v[6])),
    [2, 0, 3],
  );
  for (const [x, y, z] of fascia) {
    assert(
      !box.some(
        ([cx, base, cz, width, h, depth]) =>
          Math.abs(x - cx) < width / 2 && base < y && base + h > y + 1 && cz + depth / 2 > z,
      ),
      "A pier should not obscure the shop name",
    );
  }
  const far = draw(5168, 952, 81.4, 18, true, false);
  assert.deepEqual(far.sign, sign);
  assert(far.box.length < box.length);
});

test("a small or low wall cannot receive the oversized blade, awning or shelf", () => {
  const unexpected = () => assert.fail("unexpected geometry");
  const pen = { box: unexpected, sign: unexpected };
  mcdonough({ w: 54.9, h: 18, fine: true }, pen);
  mcdonough({ w: 81.4, h: 12.9, fine: true }, pen);
  fittings({ fine: true }, pen, "Pammy’s", 4, 7.9, 12, 10, 0, 0);
  shopWindow(pen, "DANA HILL LIQUORS", 1, 2.79, 10, 0);
});

test("the 950 courtyard gets residential glazing while the leading wing gets the only sign", () => {
  const wing = draw(5235, 649, 75.27, 74.9);
  assert.deepEqual(
    wing.sign.map((v) => v[5]),
    ["DUMPLING HOUSE"],
  );
  for (const [X, width] of [
    [615, 10.19],
    [557, 60.26],
    [511, 56.35],
  ]) {
    const court = draw(5235, X, width, 82.61, false);
    assert.equal(court.sign.length, 0);
    assert(court.glass.length >= 7);
    for (const [x, y, , w, h, kind] of court.glass) {
      assert.equal(kind, 0);
      assert(x >= w / 2 && x + w / 2 <= width && y > 0 && y + h <= 82.61);
    }
  }
});

test("Harvard Book Store keeps four reading-room panes and the center entrance clear", () => {
  const frame = draw(16717, -1145, 36.32, 74.89, false);
  assert.deepEqual(
    frame.sign.filter((v) => !v[9]).map((v) => v[5]),
    ["Harvard Book Store"],
  );
  const blade = frame.sign.filter((v) => v[9] && v[8]);
  assert.deepEqual(
    blade.map((v) => v[8]),
    [-Math.PI / 2, Math.PI / 2],
  );
  assert.ok(blade.every((v) => v[5] === "Harvard\nBook Store" && v[1] > 10));
  assert.equal(frame.sign.filter((v) => v[5].startsWith("New in")).length, 2);
  const windows = frame.glass.filter((v) => v[5] >= 8);
  assert.deepEqual(
    windows.map((v) => v[5]),
    [8, 8, 9, 8, 8],
  );
  const [center, , , width] = windows[2];
  const shelves = frame.box.filter(([, y, z, w]) => y < 4 && z > 1.4 && w > 4);
  assert(shelves.length > 0);
  for (const [x, , , w] of shelves) assert(Math.abs(center - x) >= (width + w) / 2);
});

test("two-pane shops keep menus clear of left- and right-hand entrances", () => {
  // Exercise both door positions with a narrow variant of Pammy's and the actual Cantab bay.
  for (const { box, glass } of [draw(16612, 812, 12, 17), draw(16881, 1888, 26.25, 37)]) {
    const door = glass.find((v) => v[5] === 7);
    assert(door);
    for (const [x, y, z, w, h] of box) {
      if (y >= 2 && y + h < 6 && z > door[2] && w > 1)
        assert(Math.abs(door[0] - x) >= (door[3] + w) / 2, "menu overlaps the door");
    }
  }
});

test("the jeweler uses the retail display even though its name includes Market", () => {
  const { sign, glass } = draw(16674, -663, 69.7, 36);
  assert.deepEqual(
    sign.map((v) => v[5]),
    ["Zinneken’s", "MARKET SQUARE JEWELERS", "KUNG FU TEA"],
  );
  const doors = glass.filter((v) => v[5] === 7);
  assert.deepEqual(
    doors.map((v) => Math.floor(v[6] * 4)),
    [2, 0, 2],
  );
  assert.deepEqual(windowScene("", true, 0.23), [3, 0.23]);
});

test("the relief stop faces the decorated wing of 1007 Mass Ave", () => {
  // Three contiguous planes share this building. Only the widest receives the relief.
  const w = 97.15;
  const { box } = draw(5325, 85, w, 25);
  const panels = box.filter((v) => v[6] === 0x989584);
  assert(panels.length > 0);
  for (const [center, base, , width, height] of panels) {
    const inside = box.filter(
      ([x, y, , , , , color]) =>
        color === 0x605c54 && Math.abs(x - center) < width / 2 && y >= base && y < base + height,
    );
    assert.equal(inside.length, 4, "two vertical and two horizontal grooves per panel");
  }
  const [, , , , [x, y, yaw]] = avenueStops.find(([id]) => id === "panels");
  const dx = 85 + (0.902 * w) / 2 - x,
    dy = -3041 - (0.432 * w) / 2 - y;
  assert((dx * Math.sin(yaw) + dy * Math.cos(yaw)) / Math.hypot(dx, dy) > Math.cos(0.22));
});

test("the YMCA doorway has three glazed bays between two projecting sign brackets", () => {
  const { sign, glass, box, column } = draw(4990, 1554.75, 120.73, 77.08);
  assert.equal(sign.filter((v) => v[5] === "Y" && !v[8]).length, 2);
  assert.equal(glass.filter((v) => v[1] === 1.54).length, 3);
  assert.ok(column.length > 0);
  assert.ok(box.every((v) => v[2] + v[5] / 2 < 6));
});
