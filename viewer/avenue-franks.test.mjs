import test from "node:test";
import assert from "node:assert/strict";
import { northCatalog, northDesign } from "./avenue-north.mjs";

// Dimensions measured from the 2010 and 2018 walls in walk/tiles.
function draw(row, w, h, shops = true, front = true) {
  const boxes = [],
    panes = [],
    signs = [];
  const finite = (...values) => assert(values.every(Number.isFinite));
  const pen = {
    box(...args) {
      finite(...args);
      boxes.push(args);
    },
    glass(...args) {
      finite(...args);
      panes.push(args);
    },
    sign(x, y, z, w, h, label) {
      finite(x, y, z, w, h);
      signs.push({ x, y, z, w, h, label });
    },
  };
  const frame = { row, w, h, front, fine: true };
  const study = northCatalog[row];
  assert(northDesign(frame, pen, study, shops, {}));
  return { boxes, panes, signs };
}

test("Frank’s main and corner profiles retain the two mesh crests and the separate entrance at 2310", () => {
  const { boxes, panes, signs } = draw(13270, 94.687, 14.546);
  const crest = (discard) => Math.max(...boxes.filter(([x]) => !discard(x)).map(([, y, , , h]) => y + h));
  assert(Math.abs(crest((x) => x < 0) - 21.22) < 0.48);
  assert(Math.abs(crest((x) => x >= 0) - 20.55) < 0.48);
  assert(signs.some((s) => s.label === "2310" && s.x > 80 && s.z > 3.78));
  assert(signs.some((s) => s.label === "STEAKHOUSE" && Math.abs(s.x - 75.95) < 1));
  assert(panes.some(([x, y]) => x > 80 && y < 2));
  assert(boxes.some(([x, y, z, , , , , , turn]) => x < 0 && y < 1 && z < 0 && Math.abs(turn + 0.804) < 0.01));
  for (const side of [true, false]) {
    const other = draw(13270, 27.44, 13.74, false, side);
    assert.equal(other.signs.length, 0);
    assert.equal(other.panes.length, 0);
  }
});

test("the southern unit at 2322 and the grocery at the Rice Street corner face opposite ends of their rows", () => {
  const wine = draw(16838, 58.93, 28.403);
  assert(wine.signs.find((s) => s.label === "Zusammen").x < 19);
  const shops = draw(13202, 81.66, 13.88);
  const x = (label) => shops.signs.find((s) => s.label === label).x;
  assert(x("momma’s") > x("RASPBERRY BERET"));
  assert(x("momma’s") > 61);
  assert(shops.panes.some(([, y, z]) => y > 24 && z < -10));
});
