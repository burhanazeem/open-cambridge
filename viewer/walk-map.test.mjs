import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  COMPASS_MARKS,
  DEFAULT_MINI_ZOOM_INDEX,
  MINI_ZOOMS,
  NEIGHBORHOODS,
  accumulateWheelStep,
  buildStations,
  canvasToWorld,
  cardinalDirection,
  fitBounds,
  formatDistance,
  indexStreets,
  miniToWorld,
  pickLabels,
  pickNearestPin,
  pinchTransform,
  shortStreetName,
  stepMiniZoom,
  visibleSegmentAnchor,
  worldToCanvas,
  worldToMini,
  zoomAtPoint,
} from "./walk-map.mjs";

test("mini-map zoom steps cleanly within bounds, ignores zero, and round-trips screen coordinates", () => {
  assert.equal(MINI_ZOOMS[DEFAULT_MINI_ZOOM_INDEX], 0.49);
  assert.equal(stepMiniZoom(DEFAULT_MINI_ZOOM_INDEX, 0), DEFAULT_MINI_ZOOM_INDEX);
  assert.equal(stepMiniZoom(DEFAULT_MINI_ZOOM_INDEX, 1), 0);
  assert.equal(stepMiniZoom(0, 1), 0);
  assert.equal(stepMiniZoom(DEFAULT_MINI_ZOOM_INDEX, -1), 2);
  assert.equal(stepMiniZoom(MINI_ZOOMS.length - 1, -1), MINI_ZOOMS.length - 1);

  // Trackpad wheel accumulator ignores zero (horizontal swipes) and accumulates gentle ticks
  assert.deepEqual(accumulateWheelStep(0, 0), { acc: 0, step: 0 });
  const r1 = accumulateWheelStep(0, -25);
  assert.equal(r1.step, 0);
  const r2 = accumulateWheelStep(r1.acc, -40);
  assert.equal(r2.step, 1);
  assert.equal(r2.acc, 0);

  const rect = { left: 20, top: 400, width: 155, height: 155 };
  for (const k of MINI_ZOOMS) {
    const [mx, my] = worldToMini(1400, -2100, 1200, -2200, k);
    const clientX = rect.left + (mx / 344) * rect.width;
    const clientY = rect.top + (my / 344) * rect.height;
    const back = miniToWorld(clientX, clientY, rect, 1200, -2200, k);
    assert.ok(Math.abs(back.x - 1400) < 1e-6);
    assert.ok(Math.abs(back.y - -2100) < 1e-6);
  }
});

test("all four cardinal compass marks sit neatly around the circular rim", () => {
  assert.deepEqual(COMPASS_MARKS.map((m) => m.label), ["N", "E", "S", "W"]);
  assert.equal(COMPASS_MARKS[0].primary, true);
  for (const mark of COMPASS_MARKS) {
    assert.ok(mark.x > 10 && mark.x < 334);
    assert.ok(mark.y > 10 && mark.y < 334);
  }
});

test("full-map fitBounds keeps 100% of Cambridge inside desktop AND narrow phone viewports", () => {
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const { bounds } = indexStreets(paths);
  for (const [w, h] of [[880, 560], [355, 620], [308, 520]]) {
    const fitted = fitBounds(bounds, w, h);
    const [leftX, topY] = worldToCanvas(bounds.minX, bounds.maxY, fitted, w, h);
    const [rightX, botY] = worldToCanvas(bounds.maxX, bounds.minY, fitted, w, h);
    assert.ok(leftX >= 0 && rightX <= w, `horizontal fit failed at ${w}x${h}: [${leftX}, ${rightX}]`);
    assert.ok(topY >= 0 && botY <= h, `vertical fit failed at ${w}x${h}: [${topY}, ${botY}]`);
  }
});

test("zoom-at-cursor and two-finger pinch-pan preserve anchored world points", () => {
  const bounds = { minX: -13000, maxX: 11800, minY: -9600, maxY: 9700 };
  const fitted = fitBounds(bounds, 880, 560);
  const [px, py] = worldToCanvas(-1900, -1550, fitted, 880, 560);
  const back = canvasToWorld(px, py, fitted, 880, 560);
  assert.ok(Math.abs(back.x - -1900) < 1e-6);
  assert.ok(Math.abs(back.y - -1550) < 1e-6);

  const zoomed = zoomAtPoint(fitted, 880, 560, px, py, 1.8, bounds);
  assert.ok(zoomed.k > fitted.k);
  const after = canvasToWorld(px, py, zoomed, 880, 560);
  assert.ok(Math.abs(after.x - -1900) < 1e-3);
  assert.ok(Math.abs(after.y - -1550) < 1e-3);

  // Pinch + drag midpoint by (+40, -25) should move the anchored world point to the new midpoint
  const pinched = pinchTransform(fitted, 880, 560, px, py, px + 40, py - 25, 1.5, bounds);
  const atNewMid = canvasToWorld(px + 40, py - 25, pinched, 880, 560);
  assert.ok(Math.abs(atNewMid.x - -1900) < 1e-3);
  assert.ok(Math.abs(atNewMid.y - -1550) < 1e-3);
});

test("nearest pin picker selects whichever station or place is actually closest", () => {
  const stationPins = [{ st: { id: "place-cntsq", name: "Central", x: 2507, y: -4718, line: "red" }, sx: 200, sy: 200 }];
  const placePins = [{ site: { id: "central", title: "Central Square", origin: [2187, -4507] }, px: 189, py: 194 }];
  // Clicking directly on the teal place dot picks the place even though it is within 16px of the station
  const hitPlace = pickNearestPin(189, 194, stationPins, placePins);
  assert.equal(hitPlace?.kind, "place");
  // Clicking directly on the station picks the station
  const hitStation = pickNearestPin(200, 200, stationPins, placePins);
  assert.equal(hitStation?.kind, "station");
});

test("visibleSegmentAnchor labels nearby streets at Harvard Square on default mini-map zoom", () => {
  const longAve = { name: "Massachusetts Ave", shortName: "Mass Ave", coords: [-10000, 0, 10000, 0] };
  const hit = visibleSegmentAnchor(longAve, 200, 0, 300);
  assert.ok(hit);
  assert.ok(Math.hypot(hit.x - 200, hit.y) >= 90 && Math.hypot(hit.x - 200, hit.y) <= 270);

  // Verify real Harvard Square streets produce >= 2 non-overlapping labels on the default 0.49 mini-map
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const { namedSegments } = indexStreets(paths);
  const k = 0.49, sx = -1880, sy = -1620, reach = 148 / k;
  const cands = [];
  for (const seg of namedSegments) {
    const [minX, minY, maxX, maxY] = seg.box;
    if (maxX < sx - reach || minX > sx + reach || maxY < sy - reach || minY > sy + reach) continue;
    const a = visibleSegmentAnchor(seg, sx, sy, reach);
    if (!a) continue;
    const [lx, ly] = worldToMini(a.x, a.y, sx, sy, k);
    cands.push({ text: seg.shortName, dedupeKey: seg.name, x: lx, y: ly, angle: a.angle, width: seg.shortName.length * 10, height: 20 });
  }
  const placed = pickLabels(cands, {
    maxLabels: 3,
    pad: 3,
    minSameNameDist: 165,
    blocked: [{ x: 172, y: 172, r: 24 }, { x: 172, y: 24, r: 22 }, { x: 320, y: 172, r: 22 }, { x: 172, y: 321, r: 22 }, { x: 24, y: 172, r: 22 }],
    clip: { cx: 172, cy: 172, radius: 150 },
  });
  assert.ok(placed.length >= 2, `Expected >=2 mini-map labels at Harvard Sq, got: ${placed.map((p) => p.text).join(", ")}`);
});

test("label culling rejects overlaps (including rotated boxes and full blockedBoxes), blocked circles, and tight duplicate street names", () => {
  const picked = pickLabels(
    [
      { text: "Mass Ave", dedupeKey: "Massachusetts Ave", x: 172, y: 172, width: 60, height: 16 },
      { text: "Mass Ave", dedupeKey: "Massachusetts Ave", x: 110, y: 120, width: 60, height: 16 },
      { text: "Mass Ave", dedupeKey: "Massachusetts Ave", x: 140, y: 125, width: 60, height: 16 },
      { text: "Brattle St", dedupeKey: "Brattle St", x: 112, y: 122, width: 58, height: 16 },
      // Sits near the right edge of a wide neighborhood label rectangle (must be rejected!)
      { text: "Rindge Ave", dedupeKey: "Rindge Ave", x: 248, y: 110, width: 60, height: 14 },
      { text: "Garden St", dedupeKey: "Garden St", x: 245, y: 230, width: 58, height: 16 },
    ],
    {
      maxLabels: 5,
      pad: 5,
      minSameNameDist: 140,
      blocked: [{ x: 172, y: 172, r: 34 }],
      blockedBoxes: [{ x: 205, y: 110, hw: 60, hh: 12 }],
      clip: { cx: 172, cy: 172, radius: 140 },
    },
  );
  assert.deepEqual(picked.map((l) => l.text), ["Mass Ave", "Garden St"]);
});

test("real Cambridge streets, Riverside placement, and 6 Cambridge T stations index cleanly", () => {
  const { paths } = JSON.parse(gunzipSync(readFileSync(new URL("../walk/streets.json.gz", import.meta.url))));
  const { bounds, segments, anchors } = indexStreets(paths);
  assert.ok(segments.length > 2000);
  assert.ok(anchors.length > 1000);
  assert.ok(anchors.some((a) => a.name === "Massachusetts Ave" && a.major && a.shortName === "Mass Ave"));
  const riverside = NEIGHBORHOODS.find((n) => n.name === "Riverside");
  assert.ok(riverside && riverside.x > -400 && riverside.x < 1000 && riverside.y > -4600 && riverside.y < -3400, "Riverside sits inland between Putnam Ave and Western Ave");
  for (const hood of NEIGHBORHOODS) {
    assert.ok(hood.x >= bounds.minX && hood.x <= bounds.maxX, hood.name);
    assert.ok(hood.y >= bounds.minY && hood.y <= bounds.maxY, hood.name);
  }

  const sub = JSON.parse(readFileSync(new URL("../data/subway-timetable.json", import.meta.url), "utf8"));
  const doors = Object.entries(sub.stations).map(([id, s]) => [id, s.name, Object.values(s.entrances)]);
  const stations = buildStations(doors);
  assert.equal(stations.length, 6);
  assert.equal(stations.find((s) => s.id === "place-harsq")?.line, "red");
  assert.equal(stations.find((s) => s.id === "place-lech")?.line, "green");
  assert.equal(stations.find((s) => s.id === "place-davis"), undefined);
});

test("street names, cardinal bearings, and distances format clearly", () => {
  assert.equal(shortStreetName("Massachusetts Ave"), "Mass Ave");
  assert.equal(shortStreetName("Mount Auburn St"), "Mt Auburn St");
  assert.equal(cardinalDirection(0, 100), "N");
  assert.equal(cardinalDirection(100, 0), "E");
  assert.equal(cardinalDirection(-100, -100), "SW");
  assert.equal(formatDistance(3), "here");
  assert.equal(formatDistance(423), "420 ft");
  assert.equal(formatDistance(5280), "1.0 mi");
});
