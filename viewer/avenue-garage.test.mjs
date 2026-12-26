import test from "node:test";
import assert from "node:assert/strict";
import { design } from "./avenue-design.mjs";
import { garage } from "./avenue-garage.mjs";
import { catalog } from "./avenue-catalog.mjs";

const frame = { row: 438, w: 59.607, h: 16.034, front: true };
const study = catalog[438];

test("975 Mass Ave has two uncovered pumps, a two-sided name and no quoted price", () => {
  for (const fine of [false, true]) {
    const solids = [],
      labels = [];
    const pen = {
      box: (...v) => solids.push(v),
      glass: (...v) => assert.ok(v.every(Number.isFinite)),
      sign: (...v) => labels.push(v),
    };
    design({ ...frame, fine }, pen, study, true);
    // The civic parcel's forward edge is at least 38.72 ft from the wall.
    const forecourt = solids.filter((b) => b[2] > 4);
    for (const [x, y, z, w, h, d] of forecourt) {
      assert.ok(x - w / 2 >= -40 && x + w / 2 <= 59);
      assert.ok(z + d / 2 < 38.72);
      if (y + h > 8) assert.ok(z - d / 2 > 29, "Keep signs off the pump island");
    }
    const dispensers = forecourt.filter((b) => b[2] > 19 && b[2] < 25 && b[1] >= 6 && b[3] > 3 && b[4] > 0.5);
    assert.equal(dispensers.length, 2);
    assert.ok(Math.abs(dispensers[1][0] - dispensers[0][0] - 11) < 0.1);
    const name = labels.filter((s) => s[5] === "JOHN & NICK’S");
    assert.deepEqual(
      name.map((s) => s[8]),
      [-Math.PI / 2, Math.PI / 2],
    );
    assert.ok(labels.every((s) => s[5] === "975" || name.includes(s)));
  }
});

test("the side wall and unrelated garages never get a second forecourt", () => {
  const wall = { box: (_x, _y, z) => assert.ok(z < 1) };
  assert.equal(garage({ ...frame, front: false }, wall, study), true);
  assert.equal(garage({ ...frame, row: 439 }, wall, study), false);
  assert.equal(garage(frame, wall, ["other"]), false);
});
