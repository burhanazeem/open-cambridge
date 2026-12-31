// The elevation drawings use the real tile reader. No photographs, network
// requests or private local measurements are needed to run these tests.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Group } from "three";
import { recordsFor } from "./walk-records.js";
import { drawnOnFootprint } from "./shared-peak.mjs";
import { commercialRoofs, useCityRoof } from "./commercial-roofs.mjs";
import survey from "./commercial-roofs.json" with { type: "json" };
import { buildingSite, createTerrain } from "./terrain.js";
import { readCity } from "./context.js";
import { createNavigator } from "./navigation.mjs";
import { createWalls, rejoin } from "./roam.mjs";
import { ensureTiles, hasModel, shellInputs } from "./houses.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { insidePolygon } from "./footprint.mjs";
import { districtLayer, districtStudy, districtSeats, districtSites, districtHeight, openPorch } from "./districts.mjs";
import { studies, draw } from "./shopfronts/index.mjs";
import { gateOpenings, gates } from "./neighborhood-gates.mjs";
import { coversRoof } from "./shopfronts/flat-roof.mjs";
import { roofAt } from "./shopfronts/shed-parts.mjs";
import snapshot from "./shopfronts/snapshot.json" with { type: "json" };

async function fixture(plain = false, onlyRow) {
  const original = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { P, B, streets } = await readCity();
    const nav = createNavigator(streets.paths);
    const terrain = createTerrain(JSON.parse(readFileSync(new URL("../data/terrain.json", import.meta.url))));
    const rows = B.filter((b) => Object.hasOwn(snapshot, b[4]) && (!onlyRow || b[4] === onlyRow));
    const peers = new Map();
    const near = new Set(rows);
    for (const b of rows) {
      const [x, y, u, v] = b.box;
      const others = B.filter((other) => {
        const [a, c, d, e] = other.box;
        return b !== other && a < u + 10 && c < v + 10 && d > x - 10 && e > y - 10;
      });
      peers.set(b, others);
      for (const other of others) near.add(other);
    }
    await Promise.all([...near].map((b) => ensureTiles(b.box[0], b.box[1])));
    const { houses } = shellInputs([...near], 1e5, 1e5, undefined, undefined, plain);
    const shapes = new Map(houses.map((h) => [h.row, h.model]));
    // Illustrated keeps a drawing made for the footprint over a shared-peak model.
    for (const b of near) if (!plain && drawnOnFootprint(b, districtStudy(b))) shapes.delete(b[4]);
    const byRow = new Map(rows.map(b => [b[4],b]));
    const standard = b => buildingSite(b,terrain,streets);
    const seats = districtSeats(new Map(rows.map(b => [b[4],studies[b[4]]])),null,byRow,standard);
    const placement = b => seats?.get(b) ?? standard(b);
    const obstructions = new Map();
    for (const b of near) {
      const shape = shapes.get(b[4]) ?? studies[b[4]]?.fittedFallback?.(b) ?? fallback(b);
      const { base } = placement(b);
      const roof = [];
      const size = dimensions(shape);
      const display = studies[b[4]]?.displayShape?.(shape, size) ?? shape;
      wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => {
        roof.push(t.map(([x, y, z]) => [x, y, base + z]));
      });
      obstructions.set(b, roof);
    }
    const result = new Map();
    for (const b of rows) {
      const row = b[4],
        s = studies[row],
        shape = shapes.get(row) ?? s.fittedFallback?.(b) ?? fallback(b);
      const roof = [];
      const size = dimensions(shape);
      const display = s.displayShape?.(shape, size) ?? shape;
      const { faces } = wallPlanes(display, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, s, streets).map(({ f, tris }) => {
        // The north and east tower faces at 10 Fawcett overlap a lower
        // shell. Test the exact single layer left after the Illustrated cut.
        const backing = tris.slice();
        if (row === 12126 && f.base + f.h > 97) {
          const { drawn } = trace(f, s, { fine: true, mobile: false, dist: 40 });
          openPorch(backing, new Map(tris.map((face) => [face, drawn])));
        }
        const triangles = backing.map(([tri]) =>
          tri.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z - f.base]),
        );
        return { ...f, triangles, roof: f.front && s.seams ? roof : null };
      });
      const site = placement(b),
        lot = P[b[5][0][0]];
      for (const f of frames)
        f.rise = (a, d = 0) => terrain.elevationAt(f.X + a * f.u + d * f.v, f.Y + a * f.v - d * f.u) - site.base;
      const neighbors = peers
        .get(b)
        .map((other) => ({ row: other[4], roof: obstructions.get(other), box: other.box }));
      result.set(row, {
        b,
        lot,
        nav,
        roof,
        faces,
        frames,
        s,
        shape,
        neighbors,
        perimeters: streets.perimeters,
        parking: streets.parking,
        walks: streets.walks,
        courtWalls: s.courtView ? createWalls(B) : null,
        ordinary: standard(b),
        base: site.base,
        notes: await recordsFor(b, lot),
      });
    }
    return result;
  } finally {
    globalThis.fetch = original;
  }
}
const cases = await fixture();

// The largest bounding box on a parcel is a selection default. For a
// photo of the smaller frontage, pin both identities to this snapshot.
const companions = new Map([
  [717, [6338, "999-3482"]],
  [6415, [6338, "999-3482"]],
  [6496, [6338, "999-3482"]],
  [725, [6263, "385-56"]],
  [6063, [6053, "451-9"]],
  [663, [6142, "418-14"]],
  [2874, [12802, "62-2"]],
  [6850, [6819, "373-16"]],
  [3465, [10706, "189-8"]],
  [4645, [16596, "638-4"]],
  [6378, [6333, "415-10"]],
  [6842, [17123, "999-5022"]],
  [6911, [6856, "382-34"]],
  [16718, [6963, "382-24"]],
  [16803, [10392, "209-7"]],
]);

// These existing canopies have their own solids on each service lot.
// Two are OUTBLDG features and two are secondary BLDGs.
const stations = new Map([
  [2408, 11618],
  [2411, 11618],
  [7117, 7175],
  [11773, 11809],
]);
const canopyRows = new Set([6897, ...stations.keys()]);

// A yard can have several independent studies. These are the secondary
// footprints and the exact primary building they accompany.
const workshops = new Map([
  [12729, [12682, "69-5"]],
  [15587, [12682, "69-5"]],
  [12911, [12963, "999-3783"]],
  [12890, [12963, "999-3783"]],
  [12807, [12963, "999-3783"]],
  [12958, [12864, "48-21"]],
]);
const solidShops = new Set([725, 6063, 12864, 12890, 12911, 12923, 12958, 12963, 15587]);

test("each commercial elevation belongs to the matched building and all its parcel overlaps", () => {
  assert.deepEqual(Object.keys(studies), Object.keys(snapshot));
  assert.equal(cases.size, Object.keys(studies).length);
  for (const [row, { b, lot, s }] of cases) {
    const id = String(row);
    const lock = [b[0], b.address, b[1], b[6]?.[0] ?? null, b[6]?.[4] ?? null, b[5], lot[2]];
    if (!b[6]) {
      assert.ok(row === 6415 || row === 12807 || row === 16835);
      lock.push(b[3]);
      assert.equal(s.ring, JSON.stringify(b[3]));
    }
    assert.deepEqual(snapshot[row], lock, id);
    assert.ok(!b.sharedSite, id);
    if (row === 12958) {
      // Both parcels carry the same continuous rear gable. Never infer
      // its form or its door from a street number or a majority share.
      assert.equal(b[0], "48-17");
      assert.deepEqual(b[5], [[7061, 70.97], [7708, 29.03]]);
      assert.equal(lot[2], "F_750992_2968675");
      assert.equal(districtStudy(b.with(5, [b[5][0]])), undefined);
    } else assert.ok(b[5][0][1] >= 85, id);
    const station = stations.get(row);
    if (row === 2408 || row === 2411) {
      assert.equal(s.type, "OUTBLDG");
      assert.equal(b[2], "OUTBLDG");
      assert.equal(b.use, "Commercial");
      assert.ok(!b.housing && b[5][0][1] > 99);
    } else if (row === 5134) {
      // Lot 119-114 has no display address after consolidation.
      // The three City address points remain on the same solid.
      assert.deepEqual([lot[0], lot[1], b[0], b[2]], ["", "119-114", "539-7", "BLDG"]);
      assert.ok(!b.business && !b.address);
      const points = readFileSync(new URL("../data/addresses.csv", import.meta.url), "utf8");
      for (const [pin, number] of [[13622, "896"], [13623, "896-A"], [10719, "898"]])
        assert.ok(points.includes(`\n${pin},${number} Massachusetts Ave,119-114,539-7,BUILDING,`));
    } else assert.ok(b.business, id);
    const other = companions.get(row);
    if (station) {
      assert.equal(lot.main, cases.get(station).b);
      assert.equal(lot.main.business.kind, "service");
      assert.equal(lot.main.address, b.address);
      assert.equal(districtStudy(lot.main), studies[station]);
      assert.notEqual(s, studies[station]);
    } else if (workshops.has(row)) {
      const [host, building] = workshops.get(row);
      assert.equal(lot.main, cases.get(host).b);
      assert.equal(lot.main[0], building);
      assert.equal(lot.main.business.kind, "industrial");
      assert.equal(lot.main.address, b.address);
      assert.equal(lot.main[5][0][0], b[5][0][0]);
      assert.equal(districtStudy(lot.main), studies[host]);
      assert.notEqual(studies[host], s);
    } else if (other) {
      assert.deepEqual([lot.main[4], lot.main[0]], other, id);
      assert.equal(lot.main.address, b.address, id);
      assert.equal(lot.main[5][0][0], b[5][0][0], id);
      assert.notEqual(lot.main[0], b[0], id);
      if (row === 6850) {
        assert.equal(districtStudy(lot.main), studies[6819]);
        assert.equal(cases.get(6819).b, lot.main);
        assert.notEqual(s, studies[6819]);
      } else {
        if (row === 2874) assert.equal(districtStudy(lot.main)?.id, "62-2");
        else assert.equal(districtStudy(lot.main), undefined, id);
        assert.equal(studies[other[0]], undefined, id);
      }
    } else assert.equal(lot.main, b, id);
    assert.equal(districtStudy(b), s, id);
    assert.equal(s.name, row === 5134 ? "896–898 Massachusetts Ave" : lot[0], id);
    for (const key of ["height", "soffit", "canopy", "supported", "dependsOn"])
      assert.equal(s[key], undefined, id);
    assert.equal(s.peak, row === 16835 ? 31 : row === 6415 ? 99.29 : undefined, id);
    // A new survey, missing mesh, split parcel, or a site-specific
    // treatment must take the building back out of this layer.
    const changed = [
      b.with(1, b[1] + 1),
      ...(b[6] ? [
        b.with(6, null),
        b.with(6, b[6].with(0, "new")),
        b.with(6, b[6].with(4, b[6][4] + 0.1)),
      ] : [
        b.with(6, ["new",100,"id+overlap","D-1",b[1]]),
        b.with(3, [[b[3][0][0].with(0,b[3][0][0][0] + 1)]]),
      ]),
      b.with(5, [...b[5], [1, 0.1]]),
      b.with(9, true),
    ];
    for (const replacement of changed) assert.equal(districtStudy(replacement), undefined, id);
    const [x, y] = b.box,
      distant = new Map();
    const active = districtSites([b], x, y, true, hasModel);
    assert.equal(active.get(row), s, id);
    assert.equal(districtHeight(b, active), districtHeight(b), id);
    assert.equal(districtSites([b], x - 1800, y, false, hasModel, null, distant).size, 0);
    assert.equal(distant.get(row), b[2] === "BLDG" ? s : undefined, id);
  }
});

test("wall studies keep the existing roof surveys and site notes available", () => {
  const kit = commercialRoofs(new Group());
  const records = (file) => JSON.parse(readFileSync(new URL("../data/" + file, import.meta.url)));
  const events = records("site-history.json"),
    profiles = records("assessment-notes.json");
  for (const [row, { b, shape, s, notes }] of cases) {
    assert.deepEqual(notes.unavailable, []);
    assert.deepEqual(
      notes.events,
      events.filter((v) => v.row === row),
      String(row),
    );
    assert.deepEqual(
      notes.profiles,
      profiles.filter((v) => v.row === row),
      String(row),
    );
    if (!survey[row]) continue;
    assert.ok(useCityRoof(b, s), String(row));
    const display = s.displayShape?.(shape, dimensions(shape)) ?? shape;
    assert.equal(useCityRoof(b, s, display), ![10541, 4588, 14799].includes(row), String(row));
    const counts = kit.building(b, shape, dimensions(shape), 0);
    const fitted = counts.fans + counts.generators + counts.housings + counts.arrays;
    assert.equal(fitted, survey[row][2].length, String(row));
  }
});

test("the evidence link reaches the section containing this exact building and any separate door matches a City address", () => {
  const doc = readFileSync(new URL("../walk/SHOPFRONTS.md", import.meta.url), "utf8");
  const groups = new Map(doc.split(/^### /m).slice(1).map(part => [
    part.split("\n")[0].toLowerCase().replaceAll(" ", "-"), part,
  ]));
  const addresses = readFileSync(new URL("../data/addresses.csv", import.meta.url), "utf8");
  for (const [row, { s, b, lot }] of cases) {
    const section = groups.get(s.shopSources);
    assert.ok(section?.includes(") · " + row + " | " + b[0] + " |"), String(row));
    if (s.address)
      assert.ok(addresses.includes("," + s.address + "," + lot[1] + "," + b[0] + ",BUILDING,"), String(row));
  }
});

test("each special street view starts on a mapped road and aims into the selected roof", () => {
  for (const [row, { nav, roof, frames: [f], s }] of cases) {
    if (!s.streetView) continue;
    const [x,y,e,n] = s.streetView;
    const road = nav.nearest(x,y,{maxDist:4});
    assert.ok(road,String(row));
    if ([6990, 7140, 7282, 7290, 16715].includes(row)) assert.equal(nav.sample(road).name, "Cambridge St");
    else if (row === 4588) assert.equal(nav.sample(road).name, "River St");
    else if (row === 5006) assert.equal(nav.sample(road).name, "Green St");
    else if (row === 14799) assert.equal(nav.sample(road).name, "Prospect St");
    else if (row === 5155) assert.equal(nav.sample(road).name, "Hancock St");
    else if (row === 5134) assert.equal(nav.sample(road).name, "Massachusetts Ave");
    else if (row === 14907) assert.equal(nav.sample(road).name, "Charles St");
    else if (row === 15020) assert.equal(nav.sample(road).name, "Hurley St");
    else if ([12401,12470,12522,12548].includes(row)) assert.equal(nav.sample(road).name, "Spinelli Pl");
    else if (row === 12450) assert.equal(nav.sample(road).name, "Moulton St");
    else if (row === 663) assert.equal(nav.sample(road).name, "Webster Ave");
    else if (row === 6063) assert.equal(nav.sample(road).name, "Lincoln St");
    else if (row === 6850) assert.equal(nav.sample(road).name, "Warren St");
    else if (row === 4767) assert.equal(nav.sample(road).name, "Franklin St");
    else if (row === 14374) assert.equal(nav.sample(road).name, "Columbia St");
    else if (row === 14152 || row === 14155) assert.equal(nav.sample(road).name, "Main St");
    else if (row === 10288 || row === 10444) assert.equal(nav.sample(road).name, "Huron Ave");
    else if (row === 16803 || row === 10541) assert.equal(nav.sample(road).name, "Concord Ave");
    else if (row === 17038) assert.equal(nav.sample(road).name, "Broadway");
    else assert.match(nav.sample(road).name,/^(Smith Pl|Fawcett St)$/);
    const at = roofAt({...f,roof});
    const u = (e-f.X)*f.u + (n-f.Y)*f.v, d = (n-f.Y)*f.u - (e-f.X)*f.v;
    assert.ok(Number.isFinite(at(u,d)),String(row));
  }
});

function trace(frame, s, settings) {
  const f = { ...frame, ...settings };
  const panes = [],
    signs = [],
    boxes = [],
    columns = [],
    forms = [],
    aprons = [];
  const pen = {
    glass(...args) {
      panes.push(args);
    },
    sign(...args) {
      signs.push(args);
    },
    box(...args) {
      boxes.push(args);
    },
    form(...args) {
      forms.push(args);
    },
    apron(...args) {
      aprons.push(args);
    },
    column(...args) {
      columns.push(args);
    },
  };
  assert.equal(draw(f, pen, s), true);
  return { panes, signs, boxes, columns, forms, aprons, drawn: f };
}

function clip(triangle, left, right, lower, upper) {
  let poly = triangle;
  for (const [axis, sign, line] of [
    [0, -1, left],
    [0, 1, right],
    [1, -1, lower],
    [1, 1, upper],
  ]) {
    const input = poly;
    poly = [];
    for (let i = 0; i < input.length; i++) {
      const a = input[i],
        b = input[(i + 1) % input.length];
      const da = sign * (a[axis] - line),
        db = sign * (b[axis] - line);
      if (da <= 0) poly.push(a);
      if (da <= 0 !== db <= 0) poly.push(a.map((v, j) => v + ((b[j] - v) * da) / (da - db)));
    }
    if (!poly.length) break;
  }
  return poly;
}

// The rectangular span can include a cutout. Clip every wall triangle
// to the pane, including slivers between its corners and the triangles
// above the eaves. Reject gaps and doubled faces at party walls.
function covers(f, x, y, half, height) {
  let area = 0;
  for (const triangle of f.triangles) {
    const poly = clip(triangle, x - half, x + half, y, y + height);
    for (let i = 1; i < poly.length - 1; i++) {
      const [a, b] = poly[0],
        [c, d] = poly[i],
        [u, v] = poly[i + 1];
      area += Math.abs((c - a) * (v - b) - (d - b) * (u - a)) / 2;
    }
  }
  const total = 2 * half * height;
  return Math.abs(total - area) <= total * 0.001;
}

const close = { fine: true, mobile: false, dist: 40 };

test("The salon awning turns across eight narrow faces and leaves both porch doors clear", () => {
  const { frames, s } = cases.get(7420);
  assert.equal(survey[7420][2].length, 2);
  for (const mode of [close, { fine: false, mobile: true, dist: 336 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const porch = walls.filter((w) => w.drawn.recess);
    assert.equal(porch.length, 1);
    const doors = porch[0].panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(doors.every(([x, y, z]) => x > 1 && x < 9 && z < -1.4 && y > 3.5));
    const panels = walls.filter((w) => w.forms.some((q) => q[2] === 0x242327));
    assert.equal(panels.length, 10);
    assert.equal(panels.filter((w) => w.drawn.w < 3).length, 8);
    // Match every projection at the two ends of each segment in City feet.
    const left = [],
      right = [];
    function end(f, [x, y, z]) {
      return [f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u, y];
    }
    for (const { drawn, forms, panes } of panels) {
      assert.ok(panes.some((q) => q[5] === 6));
      for (const [path, , color, axis] of forms) {
        if (color !== 0x242327 || axis === "side") continue;
        left.push(end(drawn, path[3]));
        right.push(end(drawn, path[2]));
      }
    }
    const unmatched = right.filter(
      ([x, y, h]) => !left.some(([u, v, z]) => z === h && Math.hypot(x - u, y - v) < 0.004),
    );
    assert.equal(unmatched.length, 5);
    assert.equal(new Set(unmatched.map((p) => p[2])).size, 5);
  }
});

test("Hampshire and Windsor meet at the oak door, separate from the inset at 94", () => {
  const { frames, s } = cases.get(15066);
  assert.equal(survey[15066][2].length, 11);
  for (const mode of [close, { fine: false, mobile: true, dist: 336 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const a = walls.find((w) => w.drawn.front);
    const w = walls.find((w) => w.drawn.recess && w.panes.some((q) => q[5] === 2));
    const b = walls.find((w) => w.drawn.recess && w.panes.some((q) => q[5] === 3));
    assert.equal(walls.filter((w) => w.drawn.recess).length, 3);
    assert.deepEqual(
      [a, w].map((w) => w.panes.filter((q) => q[5] === 4).length),
      [7, 2],
    );
    assert.deepEqual(
      [a, w].map((w) => w.panes.filter((q) => q[5] === 6).length),
      [4, 1],
    );
    assert.equal(a.boxes.filter((q) => q[7] === Math.PI / 4 && q[8] < -0.5 && q[3] > 0.7).length, 2);
    const [, [x, , z], [end]] = a.forms.find((q) => q[3] === "plan" && q[0].length === 3)[0];
    const { X, Y, u, v } = a.drawn,
      t = w.drawn;
    assert.ok(
      Math.hypot(X + x * u + z * v - t.X - (t.w - end) * t.u, Y + x * v - z * u - t.Y - (t.w - end) * t.v) < 0.004,
    );
    const [u94, , d94] = b.panes.find((q) => q[5] === 3);
    assert.ok(u94 > 6 && u94 < 7 && d94 < -3);
    const rail = walls.find((w) => w.drawn.base > 13).boxes.find((q) => q[3] === 9.31);
    assert.ok(rail[2] > 2.5 && Math.abs(rail[1] + 13.94 + rail[4] - 26.06) < 0.02);
  }
});

test("The rebuilt 228 Broadway canopy spans both old projections and leaves the roof plant alone", () => {
  const { shape, frames, s } = cases.get(16892);
  const original = structuredClone(shape);
  const display = s.displayShape(shape, dimensions(shape));
  assert.notEqual(display, shape);
  assert.deepEqual(shape, original);
  assert.equal(display.vertices.length, 103 * 3);
  assert.ok(display.index.every((n) => n < 103));
  // All eight rear roof stacks and boxes retain their original faces.
  const high = (mesh) => Array.from(mesh.index).filter((i) => i < 80);
  assert.deepEqual(high(display), high(shape));
  for (const k of ["vertices", "index"]) {
    const other = structuredClone(shape);
    other[k][0]++;
    assert.equal(s.displayShape(other, dimensions(shape)), other);
  }
  const front = frames.find((f) => f.front);
  assert.ok(Math.abs(front.bearing - 28.84) < 0.01 && Math.abs(front.w - 50.565) < 0.005);
  assert.ok(covers(front, front.w / 2, 0, front.w / 2, 16.39));
  for (const mode of [close, { fine: false, mobile: true, dist: 165 }, { fine: false, mobile: false, dist: 336 }]) {
    const { forms, panes } = trace(front, s, mode);
    const stripes = forms.filter((q) => q[3] === "plan");
    assert.ok(stripes.length);
    assert.ok(stripes[0][0][0][0] < 1 && stripes.at(-1)[0][1][0] > front.w - 1);
    for (let i = 1; i < stripes.length; i++) {
      const [a, b] = [stripes[i - 1][0], stripes[i][0]];
      assert.deepEqual(a[1], b[0]);
      assert.deepEqual(a[2], b[3]);
    }
    assert.equal(panes.filter((q) => q[5] === 3).length, 2);
    assert.equal(panes.filter((q) => q[5] === 6).length, 3);
  }
});

test("The Cambridge court stair turns with the survey and both glass slopes bear on the roof", () => {
  const { frames, s } = cases.get(7536);
  const lobby = frames[0],
    at = roofAt(lobby);
  assert.ok(Math.abs(lobby.w - 14.844) < 0.002 && Math.abs(lobby.bearing - 204.91) < 0.01);
  assert.equal(survey[7536][2].length, 21);
  for (const mode of [close, { fine: false, mobile: true, dist: 335 }]) {
    const { panes, forms, aprons } = trace(lobby, s, mode);
    const doors = panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(doors.every(([x, y]) => x > 5 && x < 10 && y > 4 && y < 4.3));
    const runs = forms.filter((q) => q[2] === 0x9b9386);
    assert.equal(runs.length, 12);
    // Neighbouring treads join through the two bends. Each of the
    // three flights finishes on the actual slope of the paving.
    for (let j = 0; j < 3; j++) {
      if (j)
        for (let i = 0; i < 4; i++) {
          const a = runs[(j - 1) * 4 + i][0],
            b = runs[j * 4 + i][0];
          assert.deepEqual(a[1], b[0]);
          assert.deepEqual(a[2], b[3]);
        }
      for (const [x, y, z] of runs[j * 4 + 3][0].slice(2)) assert.ok(Math.abs(y - lobby.rise(x, z) - 0.357) < 0.001);
    }
    assert.ok(aprons.some(([path]) => path.some(([x, d]) => x < -70 && d > 8)));
    const panels = forms.filter((q) => q[2] === 0x344956);
    assert.equal(panels.length, 32);
    for (const [path] of panels) for (const [x, y, z] of path) assert.ok(Math.abs(y - at(x, -z) - 0.23) < 0.002);
    for (const width of [73.16, 75.73]) {
      const { panes } = trace(
        frames.find((f) => Math.abs(f.w - width) < 0.01),
        s,
        mode,
      );
      assert.equal(panes.length, 20);
      assert.equal(panes.filter((q) => q[1] > 17).length, 10);
    }
  }
});

test("877 Cambridge keeps a pair of brick steps at the bar and a single step at the side entry", () => {
  const { frames, s } = cases.get(6990);
  const front = frames[0];
  assert.equal(survey[6990][2].length, 2);
  for (const mode of [close, { fine: false, mobile: true, dist: 330 }]) {
    const { boxes, panes, drawn } = trace(front, s, mode);
    assert.ok(drawn.recess);
    const upper = panes.filter(([, y]) => y > 11);
    assert.equal(upper.length, 6);
    assert.equal(upper.filter(([, , , , h]) => h > 5.75).length, 2);
    for (const [a, b, n] of [
      [10.94, 16.11, 2],
      [17.89, 21.49, 1],
    ]) {
      const x = (a + b) / 2;
      const slabs = boxes.filter(([u, , , , , , c]) => u === x && c === 0x965645);
      const leaf = boxes.find(([u, , , w, , , c]) => u === x && w > b - a - 0.15 && c === 0x192824);
      assert.equal(slabs.length, n);
      assert.ok(leaf && leaf[2] < -1.2);
      const [, , z, w, , ,] = leaf;
      for (let j = 0; j < n; j++) {
        const [, y, d, width, h, depth] = slabs[j];
        assert.ok(width >= w && d - depth / 2 <= z && d + depth / 2 > z + 1.4);
        assert.ok(Math.abs(y + h - (leaf[1] - j * 0.48)) < 0.001);
        if (j) assert.ok(Math.abs(depth - slabs[j - 1][5] - 0.94) < 0.001);
      }
      assert.ok(Math.abs(leaf[1] - front.rise(x, 0) - 0.39 - 0.48 * n) < 0.001);
      const [pane, transom] = panes.filter((q) => q[0] === x);
      assert.ok(pane[1] > leaf[1] + 2.6 && pane[1] + pane[4] < transom[1]);
      assert.ok(pane[2] > z && transom[2] > z);
    }
    assert.ok(boxes.some(([x, y, z, w, h]) => w > 22 && z < 0 && y < front.h && y + h > 32.9));
    assert.ok(frames.filter((f) => Math.abs(f.bearing - 99) < 2).every((f) => !trace(f, s, mode).panes.length));
  }
});

test("The gated 723 entrance and open gallery occupy only the three-bay half of the Cambridge Street pair", () => {
  const { b, s, shape } = cases.get(16715);
  assert.equal(survey[16715][2].length, 2);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  const frames = districtFrames(b, faces, s);
  for (const mode of [close, { fine: false, mobile: true, dist: 330 }]) {
    const walls = frames.map(({ f }) => trace(f, s, mode));
    const front = walls[0];
    assert.equal(front.panes.filter((q) => q[1] > 14).length, 6);
    const doors = front.panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(doors[0][2] < -2.48 && doors[1][2] > -0.59 && doors[1][2] < -0.4);
    assert.ok(front.panes.some(([x, y, z, w]) => Math.abs(x - 11.04) < 0.01 && y > 4 && w > 5.5));
    const rear = walls.find((w) => Math.abs(w.drawn.bearing - 8.26) < 0.01);
    assert.equal(rear.panes.length, 6);
    assert.ok(rear.panes.every((q) => q[2] < -8 && q[1] > 14));
    const sides = walls.filter((w) => w !== front && w !== rear);
    assert.equal(sides.length, 3);
    assert.ok(sides.every((w) => !w.panes.length));
    for (const [i, { tris }] of frames.entries()) {
      const { drawn: f } = walls[i];
      if (!f.recess || f.front) continue;
      const raw = tris.slice();
      openPorch(raw, new Map(tris.map((t) => [t, f])));
      const out = raw.flatMap(([pts]) =>
        pts.map(([x, y, h]) => [(x - f.X) * f.u + (y - f.Y) * f.v, (x - f.X) * f.v - (y - f.Y) * f.u, h]),
      );
      const high = out.filter(([, , h]) => h > 10.62);
      assert.ok(high.length && out.some((q) => q[2] < 1));
      if (f === rear.drawn) {
        assert.ok(high.every((q) => Math.abs(q[1] + 8.42) < 0.01));
        assert.ok(high.some((q) => Math.abs(q[2] - 34.16) < 0.02));
      } else assert.ok(high.every(([x]) => x <= f.w - 8.41));
    }
    const steps = rear.boxes.filter((q) => q[4] === 0.135 && q[5] === 3.11);
    assert.equal(steps.length, 15);
    const landing = rear.boxes.filter((q) => q[4] === 0.41 && q[1] > 20);
    assert.equal(landing.length, 3);
    for (const [i, [u, v, d, w, h, depth]] of steps.entries()) {
      assert.ok(Math.abs(v + h - 13.01 - ((i + 1) * 10.06) / 15) < 0.002);
      // A continuous solid under both railings would bury the upper treads.
      for (const [x, , z, a, , len] of landing)
        assert.ok(Math.abs(x - u) >= (w + a) / 2 - 0.02 || Math.abs(z - d) >= (len + depth) / 2 - 0.02);
    }
  }
  assert.deepEqual(faces, original);
});

test("Broadway meets Columbia without a break in the cloth or an extra stack on the short return", () => {
  const { frames, s } = cases.get(17038);
  assert.equal(survey[17038][2].length, 12);
  for (const mode of [close, { fine: false, mobile: true, dist: 238 }]) {
    const faces = frames.map((f) => trace(f, s, mode));
    const strip = faces.filter((a) => a.forms.some((q) => q[2] === 0x143f3b));
    assert.equal(strip.length, 8);
    const left = [],
      right = [];
    function point(f, [x, y, z]) {
      return [f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u, y];
    }
    for (const { drawn: f, forms } of strip) {
      const [v] = forms.find((q) => q[2] === 0x143f3b);
      const [cloth] = forms.find((q) => q[2] === 0x144f48 && q[3] === "plan" && q[0][0][2] === 0.021);
      left.push([point(f, cloth[0]), point(f, v[0]), point(f, v[3])]);
      right.push([point(f, cloth[1]), point(f, v[1]), point(f, v[2])]);
    }
    const joins = right.map(
      (edge) =>
        left.filter((other) => edge.every((a, i) => Math.hypot(...a.map((v, j) => v - other[i][j])) < 0.012)).length,
    );
    assert.deepEqual(joins.sort(), [0, 1, 1, 1, 1, 1, 1, 1]);
    const short = strip.filter((a) => a.drawn.w < 5);
    assert.equal(short.length, 6);
    assert.deepEqual(short.map((a) => a.panes.filter((q) => q[1] > 12).length).sort(), [0, 0, 0, 3, 3, 3]);
    const grocery = short.find((a) => a.panes.some((q) => q[5] === 3));
    assert.ok(Math.abs(grocery.drawn.bearing - 61.09) < 0.01);
    const { panes, forms, drawn } = faces[0];
    assert.equal(panes.filter((q) => Math.abs(q[7] ?? 0) > 0.25).length, 12);
    assert.equal(panes.filter((q) => q[2] < 0 && q[5] === 3).length, 4);
    const curbs = forms.filter((q) => q[2] === 0x959e9e);
    assert.equal(curbs.length, 5);
    assert.equal(curbs.filter((q) => q[0][0][1] > 56).length, 1);
    const at = roofAt(drawn);
    for (const [poly] of curbs) for (const [x, y, z] of poly) assert.ok(Math.abs(y - at(x, -z) - 0.23) < 0.001);
  }
  const noRoof = trace(frames[0], s, { ...close, roof: [] });
  assert.ok(!noRoof.forms.some((q) => q[2] === 0x959e9e));
});

test("The Norfolk shop turns under the short sashes and keeps three separate fanlight doors", () => {
  const { frames, s } = cases.get(7140),
    front = frames[0],
    corner = frames.find((f) => Math.abs(f.bearing - 61.81) < 0.02);
  assert.equal(survey[7140][2].length, 1);
  for (const mode of [close, { fine: false, mobile: true, dist: 330 }]) {
    const { panes, forms, boxes, drawn } = trace(front, s, mode);
    assert.ok(drawn.recess);
    const upper = panes.filter(([, y]) => y > 12);
    assert.equal(upper.length, 16);
    assert.equal(upper.filter(([, y, , , h]) => h < 4 && y < 18).length, 2);
    assert.equal(trace(corner, s, mode).panes.length, 3);
    assert.equal(panes.filter(([, y, d]) => y < 2 && d < -2).length, 1);
    const leaves = boxes.filter((q) => q[6] === 0x72272a);
    assert.equal(leaves.length, 3);
    assert.ok(leaves.every(([x, y, z]) => z < -0.88 && y - front.rise(x) > 0.9));
    assert.equal(forms.filter((q) => q[2] === 0x302e30).length, 6);
    const roof = roofAt(front),
      lights = forms.filter((q) => q[2] === 0x49555b);
    assert.equal(lights.length, 3);
    for (const [pts] of lights) for (const [x, y, z] of pts) assert.ok(Math.abs(roof(x, -z) + 0.23 - y) < 0.003);
    const strips = forms.filter((q) => q[2] === 0xb2a99c);
    assert.equal(strips.length, 10);
    for (let i = 1; i < strips.length; i++) {
      assert.deepEqual(strips[i][0][0], strips[i - 1][0][1]);
      assert.deepEqual(strips[i][0][3], strips[i - 1][0][2]);
    }
  }
});

test("A paint display returns into the doorway at 1149 and a separate case turns onto Norfolk", () => {
  const { frames, s } = cases.get(7282);
  const front = frames[0],
    side = frames.find((f) => Math.abs(f.bearing - 113.78) < 0.02);
  assert.equal(survey[7282][2].length, 1);
  assert.equal(s.address, "1149 Cambridge St");
  for (const mode of [close, { fine: false, mobile: true, dist: 330 }]) {
    const { panes, boxes, drawn } = trace(front, s, mode);
    assert.ok(drawn.recess);
    const [door] = panes.filter((q) => q[5] === 3);
    const turns = panes.filter((q) => q[7] > 1.4);
    assert.equal(turns.length, 1);
    const [x, , z, w, , , , angle] = turns[0];
    assert.ok(door[2] < -3.37);
    assert.ok(x + (w * Math.cos(angle)) / 2 < door[0] - door[3] / 2);
    assert.ok(z - (w * Math.sin(angle)) / 2 < -3.35 && z + (w * Math.sin(angle)) / 2 < 0);
    assert.equal(panes.filter((q) => q[5] === 2 && q[2] > 0).length, 3);
    const sidePanes = trace(side, s, mode).panes;
    assert.equal(sidePanes.length, 1);
    assert.ok(sidePanes[0][0] < 3);
    const at = roofAt(front);
    const housing = boxes.find((q) => q[6] === 0xbebdb4);
    assert.ok(housing && housing[1] + housing[4] > 19.8);
    const support = boxes.find((q) => q[3] === 4.56 && q[5] === 7.77);
    for (const y of [9.2, 16.91]) {
      const h = at(18.93, y);
      assert.ok(h >= support[1] && h <= support[1] + support[4]);
    }
    assert.equal(boxes.filter((q) => q[6] === 0xdea637).length, mode.fine ? 3 : 0);
  }
});

test("The Faialense panel courses meet below the step between the two entrances", () => {
  const { frames, s } = cases.get(7290),
    a = frames[0],
    b = frames.find((f) => Math.abs(f.w - 25.61) < 0.02);
  assert.equal(survey[7290][2].length, 1);
  assert.ok(a.h > b.h + 8);
  for (const mode of [close, { fine: false, mobile: true, dist: 330 }]) {
    const tall = trace(a, s, mode),
      short = trace(b, s, mode);
    assert.ok(tall.drawn.recess && short.drawn.recess);
    assert.equal(tall.panes.length, 4);
    assert.equal(short.panes.length, 1);
    for (const entry of [tall, short]) assert.equal(entry.panes.filter((q) => q[2] < -0.8).length, 1);
    const end = (q, edge, sign) =>
      q.boxes
        .filter(([x, , z, w, , , c]) => c === 0xb9b9b8 && z === 0.151 && Math.abs(x + (sign * w) / 2 - edge) < 0.01)
        .map(([, y, , , h]) => [y, h]);
    const high = end(tall, a.w, 1);
    assert.equal(high.length, 3);
    assert.deepEqual(high, end(short, 0, -1));
    assert.ok(short.boxes.some((q) => q[6] === 0xeee1c9 && Math.abs(q[1] + q[4] - 17.285) < 0.005));
  }
});

test("Huron has seven open shades, four separate recesses and a diagonal entrance at 135", () => {
  const { shape, frames, s } = cases.get(10549);
  const before = structuredClone(shape);
  const copy = s.displayShape(shape, dimensions(shape));
  assert.deepEqual(shape, before);
  assert.equal(copy.vertices.length, 30);
  // Closed, consistently wound roof and walls. All ten retained corners
  // belong to the survey even after the filled awnings have been removed.
  const edges = new Map();
  for (let i = 0; i < copy.index.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = copy.index[i + j],
        b = copy.index[i + ((1 + j) % 3)];
      const mark = a + ":" + b;
      assert.ok(a !== b && b < 10 && !edges.has(mark));
      edges.set(mark, b + ":" + a);
    }
  }
  for (const reverse of edges.values()) assert.ok(edges.has(reverse));
  for (let i = 0; i < 30; i += 3) {
    const point = copy.vertices.slice(i, i + 3);
    assert.ok(
      shape.vertices.some(
        (v, k) =>
          !(k % 3) && v === point[0] && shape.vertices[k + 1] === point[1] && shape.vertices[k + 2] === point[2],
      ),
    );
  }
  for (const k of ["vertices", "index"]) {
    const stale = structuredClone(shape);
    stale[k][0]++;
    assert.equal(s.displayShape(stale, dimensions(stale)), stale);
  }
  const [front] = frames,
    turn = frames.find((q) => Math.abs(q.bearing - 82.34) < 0.1);
  const rear = frames.find((q) => Math.abs(q.bearing - 310.8) < 0.1);
  assert.ok(Math.abs(front.w - 94.784) < 0.01 && turn && rear);
  for (const mode of [close, { fine: false, mobile: true, dist: 178 }, { fine: false, mobile: false, dist: 333 }]) {
    const street = trace(front, s, mode);
    const shades = street.boxes.filter(([, , , , h, d]) => h === 0.18 && d === 0.225);
    assert.equal(shades.length, 7);
    const doors = street.panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 5);
    assert.ok(doors[0][1] - doors[4][1] > 1.35);
    assert.equal(new Set(doors.map((q) => q[2])).size, 4);
    assert.equal(street.panes.filter((q) => Math.abs(q[7]) > 1.4).length, 12);
    assert.ok(street.forms.some(([q]) => q.some(([, y, d]) => d === 3.55 && y > 9.9 && y < 10.3)));
    const c = trace(turn, s, mode);
    assert.ok(c.panes.some(([x, y, d]) => x > 4.5 && x < 5 && d < -1 && y > 1));
    assert.ok(c.forms.some(([q]) => q.some(([, y, d]) => d === 3.95 && y > 9.7)));
    const yard = trace(rear, s, mode);
    assert.equal(yard.panes.filter((q) => q[5] === 3).length, 4);
    assert.ok(yard.forms.some(([q]) => q.some(([x, , d]) => x > 75 && d > 4 && d < 6)));
    assert.equal(yard.boxes.filter((q) => q[1] > 17 && q[5] === 2.191).length, 4);
  }
});

test("Sarah’s Market has one aligned door across the bend and separate upper and lower roof equipment", () => {
  const { frames, s } = cases.get(10288);
  const front = frames.find((f) => f.front);
  const right = frames.find((f) => Math.abs(f.bearing - 348.09) < 0.05);
  for (const settings of [
    close,
    { fine: false, mobile: true, dist: 174 },
    { fine: false, mobile: false, dist: 333 },
  ]) {
    const [l, r] = [front, right].map((f) => {
      const { panes } = trace(f, s, settings);
      const leaves = panes.filter((q) => q[5] === 3);
      assert.equal(leaves.length, 1);
      const [x, y, d, w, , , , turn] = leaves[0];
      const c = Math.cos(turn),
        t = Math.sin(turn);
      assert.ok(d < -1 && w > 2.8);
      return {
        x: f.X + f.u * x + f.v * d,
        y: f.Y + f.v * x - f.u * d,
        u: f.u * c - f.v * t,
        v: f.v * c + f.u * t,
        sill: y,
      };
    });
    const dx = r.x - l.x,
      dy = r.y - l.y;
    assert.equal(l.sill, r.sill);
    assert.ok(Math.hypot(l.u - r.u, l.v - r.v) < 0.001);
    assert.ok(Math.abs(dx * l.v - dy * l.u) < 0.002);
    assert.ok(Math.abs(dx * l.u + dy * l.v - 3.194) < 0.002);
  }
  const { signs, boxes } = trace(front, s, close);
  assert.ok(signs.some((q) => q[5] === "PUSH"));
  assert.ok(boxes.some(([, , d, w, h]) => d < -40 && w > 6 && h > 1));
  assert.equal(boxes.filter(([, y, d, w, h]) => y > 15 && y < 16 && d < -37 && w > 2 && h > 2).length, 3);
  assert.ok(boxes.some(([, y, d, w, h]) => y > 15 && d < -37 && w < 2 && h > 3));
  const empty = trace({ ...front, roof: [] }, s, close);
  assert.ok(empty.boxes.every(([, , d]) => d > -5));
});

test("Three Observatory Hill entrances follow separate walls of 209-23 on the shared lot", () => {
  const { b, lot, s, frames } = cases.get(16803);
  assert.equal(lot.main[4], 10392);
  assert.equal(b[0], "209-23");
  const addresses = readFileSync(new URL("../data/addresses.csv", import.meta.url), "utf8");
  const shops = [
    [133.59, "163 Huron Ave", 2.94, "Armando’s"],
    [83.64, "161 Huron Ave", 10.95, "IMPERIAL CLEANERS"],
    [31.7, "208 Concord Ave", 38.05, "Hi-Rise"],
  ];
  for (const [bearing, address, centre, name] of shops) {
    assert.ok(addresses.includes("," + address + ",230-71,209-23,BUILDING,"));
    const wall = frames.find((f) => !f.base && Math.abs(f.bearing - bearing) < 0.03);
    for (const view of [close, { fine: false, mobile: true, dist: 152 }, { fine: false, mobile: false, dist: 317 }]) {
      const { panes, signs, drawn } = trace(wall, s, view);
      const doors = panes.filter((p) => p[5] === 3);
      assert.equal(doors.length, 1, address);
      const [x, , d] = doors[0];
      assert.ok(Math.abs(x - centre) < 0.05 && d < -1.4, address);
      assert.equal(typeof drawn.recess, "function");
      if (view.fine) assert.ok(signs.some((q) => q[5] === name));
      if (bearing !== 83.64) assert.ok(panes.some((p) => p[5] === 6 && p[6] >= 0.5 && p[6] < 0.75));
    }
  }
  const front = frames.find((f) => f.front);
  const row = trace(front, s, close);
  assert.ok(row.panes.every(([x, , , w]) => x + w / 2 < 17 || x - w / 2 > 39));
  const corner = trace(
    frames.find((f) => Math.abs(f.bearing - 83.64) < 0.03),
    s,
    close,
  );
  assert.ok(corner.forms.some(([path]) => path.some(([, y, d]) => d > 4.39 && y > 9.65)));
  const extras = (q) => q.boxes.filter(([, y, d]) => Math.abs(y - front.h) < 0.1 && d < -10);
  assert.equal(extras(row).length, 6);
  assert.equal(extras(trace({ ...front, roof: [] }, s, close)).length, 0);
});

test("The 148 Huron shop doors sit behind splayed glass on either side of a paneled entrance", () => {
  const { frames, s } = cases.get(10444);
  assert.equal(survey[10444][2].length, 1);
  for (const mode of [close, { fine: false, dist: 335, mobile: true }]) {
    const { panes, boxes, drawn, columns } = trace(frames[0], s, mode);
    const entries = panes.filter((q) => q[5] === 3);
    assert.equal(entries.length, 2);
    assert.ok(entries[1][1] - entries[0][1] > 0.45);
    for (const [cx, y, z, w] of entries) {
      assert.ok(z < -2.96);
      const returns = panes.filter(
        ([x, , d, , , kind, , angle]) => kind === 6 && angle && Math.abs(x - cx) < 3 && d > z && d < 0,
      );
      assert.equal(returns.length, 2);
      for (const [x, , d, width, , , , a] of returns) {
        const dir = Math.sign(a);
        const offset = (width / 2) * Math.abs(Math.sin(a));
        assert.ok((cx - x) * dir > 0);
        assert.ok(d + offset > -0.2 && Math.abs(d - offset - z) < 0.3);
        assert.ok(Math.abs(x - cx) - (width / 2) * Math.cos(a) > w / 2);
      }
    }
    const sides = panes.filter(([x, y, z]) => x > 14.98 && x < 21.39 && z < 0 && y < 4);
    assert.equal(sides.length, 2);
    assert.ok(sides.every(([x]) => Math.abs(x - 18.187) > 2));
    assert.ok(boxes.some(([x, y, d, w, h]) => x === 18.187 && y < 1 && d < -0.9 && w > 3 && w < 3.4 && h > 6));
    const caps = boxes.filter(([, , d, w]) => d < -55 && w === 1.859);
    assert.equal(caps.length, mode.fine ? 2 : 0);
    for (const [x, , d, w, , l] of caps) assert.ok(coversRoof(drawn, x, d, w, l));
    assert.equal(columns.filter(([, , d]) => d < -15).length, mode.fine ? 2 : 0);
    assert.ok(boxes.some(([, y, , w, h]) => w > 14 && w < 15 && Math.abs(y + h - 35.715) < 0.01));
  }
});

test("The Concord courtyard opens only on the measured commercial solid", () => {
  const { shape, s, b, frames } = cases.get(10541);
  const old = structuredClone(shape);
  const display = s.displayShape(shape, dimensions(shape));
  assert.deepEqual(shape, old);
  assert.notEqual(display, shape);
  assert.ok(useCityRoof(b, s, shape));
  assert.equal(useCityRoof(b, s, display), false);
  assert.deepEqual(
    survey[10541][2].map((q) => q[1]),
    [7206],
  );
  for (const k of ["vertices", "index"]) {
    const other = structuredClone(shape);
    other[k][2]++;
    const stale = s.displayShape(other, dimensions(other));
    assert.equal(stale, other);
    assert.ok(useCityRoof(b, s, stale));
  }
  // Check the steps between roof levels and the underside as well as
  // the outer walls. Every edge is paired with its reverse exactly once.
  const edges = new Map();
  for (let i = 0; i < display.index.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = display.index[i + j],
        b = display.index[i + ((j + 1) % 3)];
      const id = a + ":" + b;
      assert.ok(a !== b && b * 3 < display.vertices.length && !edges.has(id));
      edges.set(id, b + ":" + a);
    }
  }
  for (const reverse of edges.values()) assert.ok(edges.has(reverse));
  const front = frames[0],
    at = roofAt(front);
  assert.equal(at(15, 48), -Infinity);
  assert.ok(Math.abs(at(33.46, 48) - 28.753) < 0.003);
  assert.ok(at(27.58, 37.01) > 25);
  assert.ok(Math.abs(at(40.123, 28) - 15.98) < 0.003);
  const side = frames.find((q) => Math.abs(q.w - 30.234) < 0.01);
  for (const mode of [close, { fine: false, mobile: true, dist: 332 }]) {
    const { panes, boxes, columns } = trace(front, s, mode);
    const returns = panes.filter((q) => Math.abs(q[7]) > 1.46 && q[2] < 0);
    assert.equal(returns.length, 2);
    assert.ok(returns[0][7] * returns[1][7] < 0);
    assert.ok(panes.some((q) => q[5] === 7 && q[2] < -2.17));
    const rear = trace(side, s, mode);
    assert.equal(rear.panes.filter((q) => q[1] > 17).length, 5);
    assert.ok(rear.panes.some((q) => q[3] === 3.028 && q[1] < 11));
    const units = boxes.filter((q) => q[6] === 0x70757a && q[2] === -14.779);
    assert.equal(units.length, mode.fine ? 4 : 0);
    for (const [x, y, d] of units) assert.ok(Math.abs(y + 0.144 - at(x, -d)) < 0.002);
    assert.equal(columns.filter((q) => q[2] === -21.137).length, mode.fine ? 2 : 0);
  }
  const noRoof = trace(front, s, { ...close, roof: [] });
  assert.ok(!noRoof.boxes.some((q) => q[2] === -14.779));
  assert.ok(!noRoof.columns.some((q) => q[2] === -21.137));
});

test("Walden and Concord keep three thresholds at grade and one laser-height fan", () => {
  const { b, s, base, ordinary, frames, shape } = cases.get(10795);
  assert.equal(base, s.surveyBase);
  assert.ok(Math.abs(ordinary.base - base - 3.652) < 0.01);
  assert.equal(districtStudy(b, false), undefined);
  const [front] = frames;
  const corner = frames.find((f) => Math.abs(f.w - 10.615) < 0.01);
  const walden = frames.find((f) => Math.abs(f.w - 38.759) < 0.01);
  const at = roofAt(front);
  for (const mode of [close, { ...close, mobile: true }, { fine: false, dist: 318, mobile: true }]) {
    const main = trace(front, s, mode),
      entry = trace(corner, s, mode);
    const doors = main.panes.concat(entry.panes).filter((v) => v[5] === 3);
    assert.equal(doors.length, 3);
    assert.ok(doors[0][1] > doors[1][1] + 0.55 && doors[1][1] > doors[2][1] + 0.5);
    for (const [j, [x, y, d]] of doors.entries()) {
      const f = j === 2 ? corner : front;
      assert.ok(Math.abs(y - 0.88 - f.rise(x, d + 0.094)) < 0.003);
      const sidelights = (j === 2 ? entry : main).panes.filter(
        (q) => Math.abs(q[7]) > 1.56 && Math.abs(q[0] - x) < 4,
      );
      assert.equal(sidelights.length, 2);
      for (const [u, v, depth, w, h, , , angle] of sidelights) {
        assert.ok(Math.abs(u - x) > 1.445);
        assert.ok(depth + w / 2 < 0.001 && depth - w / 2 > d - 0.027);
        // At 90 degrees to the street the backing is the full-height
        // return inside the lobby. Check both ends and both levels.
        const backed = (j === 2 ? entry : main).boxes.some(([a,b,c,width,height,thickness,,,turn]) =>
          turn === angle && (u-a)*Math.sin(angle) > thickness/2 && Math.abs(u-a) < .25 &&
          Math.abs(depth-c)+w/2 < width/2 && b < v && b+height > v+h);
        assert.ok(backed);
      }
    }
    assert.equal(trace(walden, s, mode).panes.length, 1);
    for (const { forms } of [main, entry]) {
      const tops = forms.flatMap((q) => q[0].map((pt) => pt[1]));
      assert.ok(Math.max(...tops) > 22.39 && Math.max(...tops) < 22.562);
    }
    const caps = main.boxes.filter((q) => q[6] === 0x9d6c50);
    assert.equal(caps.length, mode.fine ? 3 : 0);
    for (const [x, y, d] of caps) assert.ok(Math.abs(y + 0.116 - at(x, -d)) < 0.002);
  }
  assert.ok(Math.abs(at(38.35, 19.13) - 16.66) < 0.01);
  for (const measured of [true, false]) {
    const group = new Group(),
      kit = commercialRoofs(group);
    assert.equal(kit.building(b, shape, dimensions(shape), 0, false, measured ? s.fanTops : undefined).fans, 1);
    kit.flush();
    const heights = [];
    for (const mesh of group.children) {
      const a = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i++) {
        assert.equal(mesh.userData.rooftopFeatures[i], 7235);
        heights.push(a[16 * i + 13] + a[16 * i + 5] / 2);
      }
    }
    assert.ok(Math.abs(Math.max(...heights) - (measured ? 18.86 : 16.86)) < 0.002);
  }
});

test("River keeps the two rental doors outside the four sash pairs and opens both rear bays", () => {
  const { frames, s, b } = cases.get(4767);
  const f = frames[0],
    rear = frames.find((v) => Math.abs(v.bearing - 331.61) < 0.01);
  assert.equal(districtStudy(b, false), s);
  assert.ok(s.paintedYard);
  assert.ok(Math.abs(f.w - 58.39) < 0.01);
  assert.deepEqual(
    survey[4767][2].map((q) => q[1]),
    [3033],
  );
  assert.equal(s.fanTops[3033], 18.17);
  const at = roofAt(f);
  assert.ok(Math.abs(at(27.74, 15.71) - 14.77) < 0.011);
  const stack = (v) => trace(v, s, close).boxes.filter((q) => q[6] === 0xb6afa0);
  assert.equal(stack(f).length, 1);
  assert.ok(coversRoof(f, 23.18, -26.28, 2.53, 2.1, 14.765));
  assert.equal(stack({ ...f, roof: [] }).length, 0);
  for (const mode of [close, { ...close, mobile: true }, { fine: false, mobile: true, dist: 318 }]) {
    const front = trace(f, s, mode),
      garage = trace(rear, s, mode);
    const doors = front.panes.filter((q) => q[5] === 3);
    assert.deepEqual(
      doors.map((q) => q[0]),
      [9.86, 54.12],
    );
    const row = (y) => front.panes.filter((q) => q[1] === y).map((q) => q[0]);
    assert.deepEqual(row(3.69), [17.53, 26.51, 39.15, 48.25]);
    assert.deepEqual(row(11.33), row(3.69));
    assert.equal(front.forms.filter((q) => q[3] === "plan").length, 6);
    assert.equal(front.aprons.filter(([path, , marked]) => marked && path.length === 7).length, mode.fine ? 4 : 0);
    assert.equal(garage.aprons.filter(([, , marked]) => marked).length, mode.fine ? 9 : 0);
    for (const [x, y, d] of doors) assert.ok(Math.abs(y - f.rise(x, d - 0.136) - 0.88) < 0.002);
    for (const face of frames)
      for (const [x, y, , w, h] of trace(face, s, mode).panes) assert.ok(covers(face, x, y, w / 2, h));
    // Sample the same wall above each door and through the post.
    for (const [x, y, depth] of [
      [5, 2, 19.1],
      [5, 11, 0],
      [11.8, 2, 0],
      [17, 8, 19.1],
      [17, 12, 0],
    ]) {
      const pt = (u, v) => [rear.X + u * rear.u, rear.Y + u * rear.v, v];
      const tri = [[pt(x, y), pt(x + 0.22, y), pt(x, y + 0.3)], [], { nx: rear.v, ny: -rear.u }];
      const cut = garage.drawn.recess(tri);
      assert.equal(cut.length, 1);
      for (const [a, c] of cut[0][0])
        assert.ok(Math.abs((a - rear.X) * rear.v - (c - rear.Y) * rear.u + depth) < 0.001);
    }
  }
});

test("Columbia keeps its high display windows on the shop side and the gate to the right of the step", () => {
  const { frames, s } = cases.get(14374);
  const front = frames[0],
    flank = frames.find((v) => Math.abs(v.bearing - 22.5) < 0.01);
  const at = roofAt(front);
  assert.deepEqual(
    survey[14374][2].map((q) => q[1]),
    [1787],
  );
  for (const mode of [close, { ...close, mobile: true }, { fine: false, mobile: true, dist: 323 }]) {
    const { panes, boxes, forms, signs } = trace(front, s, mode);
    assert.deepEqual(
      panes.map((q) => q[0]),
      [17.08, 5.32, 11.67],
    );
    assert.ok(panes.slice(1).every(([x, y, d, w, h, k]) => k === 2 && y > 4.9 && covers(front, x, y, w / 2, h)));
    const sill = boxes.find((q) => q[3] === 3.91 && q[5] === 1.61);
    assert.ok(Math.abs(panes[0][1] - (sill[1] + sill[4]) - 0.49) < 0.002);
    const posts = boxes.filter((q) => q[4] === 7.16);
    assert.deepEqual(
      posts.map((q) => q[0]),
      [19.29, 23.08],
    );
    assert.ok(posts[0][0] - 0.049 > sill[0] + sill[3] / 2);
    assert.ok(posts[1][0] < 24.02 && posts[1][2] > 0.19);
    assert.ok(signs.some((q) => q[5] === "CONVENIENCE") === mode.fine);
    const glass = frames.slice(1).flatMap((v) => trace(v, s, mode).panes);
    assert.equal(glass.length, 0);
    const vents = trace(flank, s, mode).boxes.filter((q) => q[0] === 27.72);
    assert.ok(vents.every((q) => q[2] + q[5] / 2 < 1.4) && vents.length >= 2);
    const slopes = forms.filter(([path]) => path.every((v) => v[2] < -15));
    assert.equal(slopes.length, 5);
    const roof = slopes.filter((q) => q[2] === 0x7c9092);
    assert.equal(roof.length, 2);
    for (const [path] of roof) for (const [x, y, z] of path) assert.ok(Math.abs(y - at(x, -z) - 0.049) < 0.001);
    assert.ok(coversRoof(front, 10.99, -34.27, 4.025, 5.146, 12.86));
  }
  const plain = trace(front, s, { ...close, roof: [] });
  assert.ok(!plain.forms.some(([path]) => path.every((v) => v[2] < -15)));
});

function openEdges({ index }) {
  const seen = new Map();
  for (let j = 0; j < index.length; j++) {
    const a = index[j],
      b = index[j % 3 === 2 ? j - 2 : j + 1];
    assert.notEqual(a, b);
    const k = Math.min(a, b) + ":" + Math.max(a, b);
    seen.set(k, (seen.get(k) ?? 0) + (a < b ? 1 : -1));
  }
  return new Set([...seen].filter(([, v]) => v).map(([k]) => k));
}

test("Main and Cherry open six shades, retain the two roof records and carry the raised boards on posts", () => {
  const { frames, shape, s } = cases.get(14152);
  const original = structuredClone(shape);
  const display = s.displayShape(shape);
  assert.notEqual(display, shape);
  assert.deepEqual(shape, original);
  for (const key of ["index", "vertices"]) {
    const changed = structuredClone(shape);
    changed[key][0]++;
    assert.equal(s.displayShape(changed), changed);
  }
  assert.deepEqual(
    survey[14152][2].map((q) => q[1]),
    [1426, 1427],
  );
  // The archived tile already contains split coplanar edges at the rear.
  // No cut on the sign, front or corner should leave a new open edge.
  const before = openEdges(shape);
  for (const key of openEdges(display)) assert.ok(before.has(key), key);
  assert.ok(Math.abs(frames[0].w - 93.85) < 0.02);
  assert.ok(covers(frames[0], frames[0].w / 2, 0, frames[0].w / 2, 16.38));
  for (const mode of [close, { fine: false, mobile: true, dist: 254 }, { fine: false, mobile: false, dist: 322 }]) {
    const rendered = frames.map((f) => trace(f, s, mode));
    const { boxes, forms, aprons, panes, drawn } = rendered[0];
    assert.ok(drawn.recess);
    assert.equal(aprons.length, 2);
    assert.equal(boxes.filter((q) => q[4] === 12.18 && q[1] === 20.02).length, 2);
    assert.equal(boxes.filter((q) => q[1] < 17 && q[1] + q[4] > 25).length, 0);
    if (mode.fine) {
      const lights = rendered[0].columns.filter(([x, , z]) => x > 62 && z > 1.5);
      assert.equal(lights.filter(([, , z]) => z > 2).length, 6);
      assert.ok(lights.every(([, y, , , h]) => y + h < 12.84));
    }
    const doors = panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 3);
    assert.ok(doors.slice(0, 2).every(([x, , z]) => x > 38 && x < 47 && z < -2.7));
    assert.ok(doors[2][0] > 78 && doors[2][0] < 82 && doors[2][2] < -1.1);
    const hems = (wall) => wall.forms.filter((q) => q[2] === 0x792030);
    assert.equal(hems(rendered[0]).length, 4);
    assert.equal(rendered.flatMap(hems).length, 8);
    const bends = rendered
      .filter((w) => w.drawn.w < 4 && hems(w).length)
      .sort((a, b) => b.drawn.bearing - a.drawn.bearing);
    assert.equal(bends.length, 3);
    function world({ drawn: f }, [x, y, d]) {
      return [f.X + f.u * x + f.v * d, f.Y + f.v * x - f.u * d, y];
    }
    for (const [i, wall] of bends.entries()) {
      assert.equal(wall.panes.length, 1);
      if (!i) continue;
      const prev = bends[i - 1];
      for (let j = 0; j < 5; j++) {
        const a = world(prev, prev.forms[j][0][1]),
          b = world(wall, wall.forms[j][0][0]);
        assert.ok(Math.hypot(...a.map((x, k) => x - b[k])) < 0.004);
      }
    }
    assert.equal(forms.filter((q) => q[2] === 0xe6ac68).length, 2);
  }
});

test("Main and Bishop Allen preserve the sloping bay between the restaurant and two rear doors", () => {
  const { shape, frames, s, base } = cases.get(14155);
  const original = structuredClone(shape);
  const display = s.displayShape(shape);
  assert.notEqual(display, shape);
  assert.deepEqual(shape, original);
  const before = openEdges(shape);
  for (const key of openEdges(display)) assert.ok(before.has(key), key);
  for (const key of ["index", "vertices"]) {
    const changed = structuredClone(shape);
    changed[key][0]++;
    assert.equal(s.displayShape(changed), changed);
  }
  assert.equal(base, 4.701);
  assert.deepEqual(
    survey[14155][2].map(([, id]) => [id, s.fanTops[id]]),
    [
      [4464, 40.08],
      [4465, 30.49],
      [4466, 40.18],
      [4467, 27.7],
      [4468, 31.62],
    ],
  );
  assert.ok(Math.abs(frames[0].w - 41.98) < 0.01);
  const at = roofAt(frames[0]);
  for (const mode of [close, { fine: false, mobile: true, dist: 239 }, { fine: false, mobile: false, dist: 335 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const { boxes, drawn, forms, panes } = walls[0];
    assert.ok(drawn.recess);
    assert.equal(boxes.filter((q) => q[1] === 4.05 && q[4] === 1.89).length, 4);
    const doors = walls.flatMap((w) => w.panes.filter((p) => p[5] === 3));
    assert.equal(doors.length, 3);
    assert.ok(Math.abs(doors[0][0] - 30.815) < 0.001 && doors[0][2] < -3.9);
    assert.ok(panes.some((q) => q[7] < -1.25 && q[2] < -2 && q[0] > 33));
    for (const [x, height] of [
      [22.17, 9.93],
      [44.2, 10.41],
    ]) {
      const side = walls.find((w) => w.panes.some((p) => p[5] === 3 && p[0] === x));
      assert.ok(side.boxes.some((q) => q[0] === x && q[1] === height - 0.1 && q[5] > 2));
    }
    // Each light straddles a diagonal. Sampling just the outside
    // corners would miss a panel cutting through the middle of a fold.
    const glass = forms.filter((q) => [0x70858c, 0x778b92].includes(q[2]));
    assert.equal(glass.length, 24);
    for (const [path] of glass) {
      const center = [0, 1, 2].map((i) => path.reduce((s, q) => s + q[i], 0) / path.length);
      for (const [x, h, d] of [...path, center]) assert.ok(Math.abs(at(x, -d) + 0.137 - h) < 0.002);
    }
  }
});

test("Green Street fits the long workshop, two screens and six triplets around the covered garage", () => {
  const {
    frames: [f],
    s,
  } = cases.get(5006);
  assert.deepEqual(
    survey[5006][2].map((q) => q[1]),
    [3153, 3154, 3155, 3156],
  );
  assert.deepEqual(s.fanTops, { 3153: 18.56, 3154: 18.66, 3155: 18.5, 3156: 18.5 });
  const at = roofAt(f);
  const skins = (forms) =>
    forms
      .filter(
        ([path, , c, face]) =>
          face === "plan" && path.length === 4 && [0x707173, 0x797a7d, 0x808084, 0x77797d, 0x6b6e72].includes(c),
      )
      .map((q) => q[0]);
  for (const mode of [close, { fine: false, mobile: true, dist: 254 }, { fine: false, mobile: false, dist: 322 }]) {
    const { forms, panes, boxes, aprons, drawn } = trace(f, s, mode);
    const roof = skins(forms);
    assert.equal(roof.length, 5);
    for (const [i, quad] of roof.entries()) {
      for (const [x, y, d] of quad) {
        assert.ok(Math.abs(at(x, -d) - 14.196) < 0.01);
        assert.ok(y > 18.9 && y < 20.01);
      }
      if (i) assert.deepEqual(quad.slice(0, 2), roof[i - 1].slice(2).reverse());
    }
    assert.equal(roof[0][0][2], -18.64);
    assert.equal(roof[4][2][2], -66.97);
    const caps = boxes.filter(([, y, , , h]) => Math.abs(y + h - 20.23) < 1e-6 && h === 0.14);
    assert.equal(caps.length, 4);
    for (const [x, , d, w, , length] of caps) {
      assert.ok(coversRoof(f, x, d, w, length));
      assert.ok(d - length / 2 > -18.64);
    }
    assert.equal(boxes.filter((q) => q[3] === 12.45).length, 6);
    const lights = boxes.filter((q) => q[3] === 3.68);
    assert.equal(lights.length, 18);
    for (const [x, , d] of lights) assert.ok(d < -79 && coversRoof(f, x, d, 3.8, 2.4));
    assert.ok(drawn.recess);
    assert.deepEqual(
      panes
        .filter((q) => q[5] === 3)
        .map((q) => q[0])
        .sort((a, b) => a - b),
      [90.47, 140.524],
    );
    const door = panes.find((q) => q[0] === 140.524);
    assert.ok(door[2] < -1.69 && door[1] > f.rise(door[0], 0) + 0.36);
    assert.equal(panes.filter(([x, , d, w]) => x >= 95.63 && x <= 112.46 && d < 0 && w === 2.281).length, 6);
    assert.equal(panes.filter(([x, y, , w]) => x > 115 && y === 5.755 && w < 3.4).length, 4);
    const soil = aprons.filter(([, color]) => color === 0x65523c);
    assert.equal(soil.length, 2);
    assert.ok(soil[0][0][1][0] < 138.78 && soil[1][0][0][0] > 144.97);
  }
  const blank = trace({ ...f, roof: [] }, s, close);
  assert.equal(skins(blank.forms).length, 0);
  assert.equal(blank.boxes.filter((q) => q[1] > f.h).length, 0);
});

test("River and Pleasant open the shop corner and set the later equipment on the two drainage planes", () => {
  const { b, shape, s, frames, roof } = cases.get(4588);
  assert.equal(s.address, "140 River St");
  const original = structuredClone(shape);
  const display = s.displayShape(shape, dimensions(shape));
  assert.notEqual(display, shape);
  assert.deepEqual(shape, original);
  assert.ok(useCityRoof(b, s, shape));
  assert.equal(useCityRoof(b, s, display), false);
  assert.deepEqual(
    survey[4588][2].map((row) => row[1]),
    [2946, 2947, 2948],
  );
  for (const key of ["vertices", "index"]) {
    const changed = structuredClone(shape);
    changed[key][0]++;
    assert.equal(s.displayShape(changed, dimensions(changed)), changed);
    assert.ok(useCityRoof(b, s, changed));
  }
  assert.equal(openEdges(display).size, 0);
  assert.equal(roof.length, 16);
  const f = frames[0],
    at = roofAt(f);
  for (const [x, y, h] of [
    [32, 32, 15.408],
    [12, 30, 15.874],
    [31, 40, 15.616],
    [45, 19, 15.919],
    [50.44, 36.79, 14.38],
  ])
    assert.ok(Math.abs(at(x, y) - h) < 0.025, "roof at " + x);
  const city = [];
  wallPlanes(shape, dimensions(shape), 0, 1, null, (t) => city.push(t));
  assert.ok(Math.abs(roofAt({ ...f, roof: city })(32, 32) - 16.297) < 0.003);
  const old = trace({ ...f, roof: city }, s, close);
  assert.equal(old.columns.filter((q) => q[1] > 14).length, 0);
  assert.equal(old.boxes.filter((q) => q[1] > 16.1).length, 0);
  for (const mode of [close, { fine: false, mobile: true, dist: 248 }, { fine: false, mobile: false, dist: 334 }]) {
    const walls = frames.map((w) => trace(w, s, mode));
    const { drawn, boxes, columns, panes, aprons } = walls[0];
    const side = walls.find((w) => Math.abs(w.drawn.bearing - 243.67) < 0.01);
    const low = walls.find((w) => Math.abs(w.drawn.bearing - 228.85) < 0.01);
    assert.ok(drawn.recess && side.drawn.recess && low.drawn.recess);
    const tilted = panes.filter((q) => q[7] > 0.3);
    assert.equal(tilted.length, 2);
    assert.ok(tilted[0][2] > tilted[1][2] && tilted[1][2] < -1.91);
    assert.equal(panes.filter((q) => q[5] === 5 && q[0] > 40 && q[0] < 50).length, 3);
    assert.deepEqual(
      panes.filter((q) => q[5] === 3).map((q) => q[0]),
      [25.36],
    );
    assert.ok(panes.find((q) => q[5] === 3)[2] < -2.2);
    for (const [x, d] of aprons[0][0]) assert.ok(d < 1.3 && x <= f.w);
    assert.equal(side.panes.length, 2);
    assert.ok(side.panes.every((q) => q[2] < -2.35 && q[1] === 9.06));
    const soffit = side.forms.find((q) => q[2] === 0x786f60)[0];
    assert.equal(soffit.length, 4);
    assert.ok(soffit[2][2] < -2.1 && soffit[3][2] < -3.45);
    assert.equal(columns.filter((q) => q[3] === 2.16).length, 2);
    const curbs = boxes.filter(([, y, , , h]) => y > 15 && y < 16.01 && h > 0.6);
    assert.equal(curbs.length, 5);
    for (const [x, y, d, w, h, l, , tilt = 0, t = 0] of curbs) {
      for (const a of [-w / 2, w / 2])
        for (const e of [-l / 2, l / 2]) {
          const z = at(x + a * Math.cos(t) + e * Math.sin(t), -d + a * Math.sin(t) - e * Math.cos(t));
          assert.ok(y <= z && z < y + h, "curb at " + x);
        }
    }
  }
});

test("126 Prospect has two supported landings, separate brick reveals and a sunken roof", () => {
  const { frames, s, shape, roof, base, ordinary, b } = cases.get(14799);
  assert.equal(s.address, "126 Prospect St");
  assert.equal(base, 13.61);
  assert.ok(Math.abs(ordinary.base - 15.28) < 0.01);
  const before = structuredClone(shape),
    size = dimensions(shape),
    copy = s.displayShape(shape, size);
  assert.notEqual(copy, shape);
  assert.deepEqual(shape, before);
  assert.deepEqual(copy.vertices.slice(0, shape.vertices.length), shape.vertices);
  assert.equal(openEdges(copy).size, 0);
  assert.equal(useCityRoof(b, s, copy), false);
  const other = structuredClone(shape);
  other.vertices[2] -= 0.18;
  assert.equal(s.displayShape(other, size), other);
  assert.equal(useCityRoof(b, s, other), true);
  const [front] = frames;
  assert.ok(front.front && Math.abs(front.bearing - 297.79) < 0.01);
  const at = roofAt({ ...front, roof });
  assert.ok(Math.abs(at(34, 0.37) - 29.45) < 0.012);
  const near = trace(front, s, close);
  const curbs = near.boxes.filter(([, y]) => Math.abs(y - 26.996) < 0.001);
  assert.equal(curbs.length, 17);
  for (const [x, y, d, w, h, l, , , turn = 0] of curbs) {
    for (const a of [-w / 2, w / 2])
      for (const c of [-l / 2, l / 2]) {
        const z = at(x + a * Math.cos(turn) + c * Math.sin(turn), -d + a * Math.sin(turn) - c * Math.cos(turn));
        assert.ok(z > y && z < y + h && Math.abs(z - 27.04) < 0.002);
      }
  }
  const plain = trace({ ...front, roof: [] }, s, close);
  assert.ok(!plain.boxes.some(([, y]) => Math.abs(y - 26.996) < 0.001));
  assert.ok(near.signs.some((q) => q.includes("126")));
  for (const mode of [close, { fine: false, mobile: true, dist: 285 }]) {
    for (const f of frames) {
      const { panes, drawn, boxes } = trace(f, s, mode);
      const rear = Math.abs(f.bearing - 117.54) < 0.1;
      const panesInRow = (level) => panes.filter(([, h]) => Math.abs(h - level) < 0.01);
      if (f.front) {
        assert.equal(panesInRow(20.93).length, 19);
        assert.equal(panesInRow(18.081).length, 3);
        assert.equal(panesInRow(8.28).length, 10);
        const stairs = boxes.filter((q) => q[4] === 0.124 && q[5] === 1.089);
        assert.equal(stairs.length, 4);
        for (let i = 1; i < stairs.length; i++) {
          assert.ok(stairs[i][3] > stairs[i - 1][3]);
          assert.ok(stairs[i][1] < stairs[i - 1][1]);
        }
        const [bottom] = stairs.slice(-1);
        assert.ok(bottom[1] > f.rise(bottom[0], bottom[2]) + 0.356);
      } else assert.equal(panes.length, rear ? 24 : 6);
      // Reproject the finished, inset masonry. The full pane must see
      // exactly one layer of backing behind it, even across the diagonal.
      const back = [];
      for (const t of f.triangles) {
        const pts = t.map(([x, z]) => [f.X + x * f.u, f.Y + x * f.v, z]);
        for (const [tri] of drawn.recess([pts, [], { nx: f.v, ny: -f.u }])) {
          const local = tri.map(([x, y, z]) => [
            (x - f.X) * f.u + (y - f.Y) * f.v,
            z,
            (x - f.X) * f.v - (y - f.Y) * f.u,
          ]);
          back.push({ plane: local[0][2], t: local.map(([x, z]) => [x, z]) });
        }
      }
      for (const [x, y, z, w, h] of panes) {
        const depth = f.front && y < 7 ? -3.43 : -0.48;
        assert.ok(z > depth);
        const triangles = back.filter((v) => Math.abs(v.plane - depth) < 0.001).map((v) => v.t);
        assert.ok(covers({ triangles }, x, y, w / 2, h), [f.bearing, x, y, z].join(","));
      }
    }
  }
});

test("49 Hancock keeps the fan, three open landings, the gate approach and the recessed rear terrace", () => {
  const { frames, s, shape, roof, b } = cases.get(5155);
  const original = structuredClone(shape),
    size = dimensions(shape);
  const open = s.displayShape(shape, size);
  assert.notEqual(open, shape);
  assert.deepEqual(shape, original);
  const moved = structuredClone(shape);
  moved.vertices[17] -= 0.047;
  assert.equal(s.displayShape(moved, size), moved);
  assert.ok(useCityRoof(b, s, open));
  // All new slopes and both recesses have shared edges, including
  // the valleys that meet the ridge in the middle of its run.
  for (const key of openEdges(open)) {
    for (const k of key.split(":")) assert.ok(Math.abs(open.vertices[3 * Number(k) + 2] - size.base) < 0.001, key);
  }
  const front = frames.find((f) => f.front);
  assert.ok(Math.abs(front.w - 7.956) < 0.003);
  const at = roofAt({ ...front, roof });
  const station = (x, y) => [-4.00842 + 0.9964765 * x - 0.08387238 * y, -7.30061 + 0.08387238 * x + 0.9964765 * y];
  for (const [x, y, h] of [
    [10.91, 5.5, -Infinity],
    [8.947, 33.281, 34.525],
    [6.26, 45.17, 23.646],
    [13.638, 54.511, 23.646],
    [17.74, 61.22, 36.17],
    [9.42, 65.11, 36.21],
    [11.53, 79.85, 36.18],
  ]) {
    const actual = at(...station(x, y));
    assert.ok(actual === h || Math.abs(actual - h) < 0.087, [x, y, actual, h].join(" "));
  }
  const visible = frames.filter((f) => f.front || (f.bearing > 84 && f.bearing < 178 && f.w < 7));
  for (const mode of [close, { fine: false, mobile: true, dist: 320 }]) {
    const { boxes, panes, forms } = trace(front, s, mode);
    assert.equal(
      visible.reduce((n, f) => n + trace(f, s, mode).panes.length, 0),
      24,
    );
    const doors = panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 3);
    for (const [j, [x, y]] of doors.entries()) {
      assert.equal(x, 5.871);
      assert.ok(Math.abs(y - 3.547 - [2.49, 12.34, 23.147][j]) < 0.001);
    }
    const stair = boxes.filter((q) => q[4] === 0.095 && Math.abs(q[5] - 1.151) < 0.001);
    assert.equal(stair.length, 5);
    const [a, d] = station(10.913, -4.668);
    const bottom = front.rise(a, -d) + 0.371;
    for (const [i, [x, y, z, w, h]] of stair.entries()) {
      assert.ok(Math.abs(y + h - (2.49 - ((2.49 - bottom) * (i + 1)) / 6)) < 0.002);
      assert.ok(w > 4.26);
      if (i) assert.ok(Math.abs(Math.hypot(x - stair[i - 1][0], z - stair[i - 1][2]) - 1.068) < 0.001);
    }
    const panesOnRoof = forms.filter(([, , col]) => [0xbbc6cb, 0x9aa9b0, 0x59646c, 0x5e686e].includes(col));
    assert.equal(panesOnRoof.length, 6);
    for (const [path] of panesOnRoof) for (const [x, y, d] of path) assert.ok(Math.abs(y - at(x, -d) - 0.23) < 0.05);
  }
  const withdrawn = trace(front, s, { ...close, roof: [] });
  assert.ok(!withdrawn.forms.some(([, , col]) => col === 0x5e686e));
  assert.equal(frames.filter((f) => Math.abs(f.base - 23.646) < 0.01).length, 2);
  const narrow = frames.find((f) => f.w > 37 && Math.abs(f.bearing - 212.49) < 0.1);
  assert.ok(trace(narrow, s, close).panes.every(([x, , , w]) => x - w / 2 > 27.5));
});

function checkLabFixtures(row, fans, housings, cleared = []) {
  const { s, b, shape, roof } = cases.get(row);
  const size = dimensions(shape),
    original = structuredClone(shape);
  const fitted = s.displayShape(shape, size);
  assert.deepEqual(shape, original);
  assert.notEqual(fitted, shape);
  assert.equal(useCityRoof(b, s, fitted), true);
  const changed = structuredClone(shape);
  changed.vertices[2] += 0.2;
  assert.equal(s.displayShape(changed, size), changed);
  assert.equal(s.displayShape(changed, size).commercialMounts, undefined);
  // The floor is stored separately from the vertex and index buffers.
  const raised = { ...shape, floor: shape.floor + 0.25 };
  assert.ok(s.displayShape(raised, dimensions(raised)) === raised);
  const fixtures = survey[row][2];
  const mounts = fitted.commercialMounts;
  assert.deepEqual(new Set(Object.keys(mounts).map(Number)), new Set(fixtures.map((t) => t[1])));
  for (const [, id, x, y, a, w, d] of fixtures) {
    if (cleared.includes(id)) {
      assert.equal(mounts[id], null);
      continue;
    }
    const [bottom, top] = mounts[id];
    const frame = { X: x / 10, Y: y / 10, u: Math.cos(a / 1000), v: Math.sin(a / 1000), roof, base: 0 };
    assert.ok(coversRoof(frame, 0, 0, w / 10, d / 10, bottom), "complete roof under " + id);
    const at = roofAt(frame);
    for (const dx of [-w / 20, 0, w / 20])
      for (const dy of [-d / 20, 0, d / 20]) assert.ok(Math.abs(at(dx, dy) - bottom) < 0.002, "top plane at " + id);
    assert.ok(top > bottom + 0.4);
  }
  const group = new Group(),
    kit = commercialRoofs(group);
  assert.deepEqual(kit.building(b, shape, size, 10, false, undefined, fitted), {
    fans,
    generators: 0,
    housings,
    arrays: 0,
    modules: 0,
  });
  kit.flush();
  const limits = new Map();
  for (const mesh of group.children) {
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count; i++) {
      assert.equal(mesh.userData.instances[i], row);
      const id = mesh.userData.rooftopFeatures[i],
        k = i * 16;
      const [lo, hi] = limits.get(id) ?? [Infinity, -Infinity];
      limits.set(id, [Math.min(lo, m[k + 13] - m[k + 5] / 2), Math.max(hi, m[k + 13] + m[k + 5] / 2)]);
    }
  }
  assert.equal(limits.size, fans + housings);
  if (cleared.length) {
    for (const id of cleared) assert.ok(!limits.has(id));
    // The original fan is still present if the drawing is off or
    // the signature changes. A missing override is not a removal.
    const fallback = { ...fitted, commercialMounts: { ...mounts } };
    for (const id of cleared) delete fallback.commercialMounts[id];
    for (const copy of [undefined, s.displayShape(changed, size), fallback]) {
      const ordinary = new Group();
      const originalKit = commercialRoofs(ordinary);
      const counts = originalKit.building(b, shape, size, 10, false, undefined, copy);
      originalKit.flush();
      assert.equal(counts.fans, fans + cleared.length);
      for (const id of cleared) assert.ok(ordinary.children.some((m) => m.userData.rooftopFeatures.includes(id)));
    }
  }
  for (const [id, [lo, hi]] of limits) {
    const [bottom, top] = mounts[id];
    assert.ok(Math.abs(lo - (bottom - 0.04)) < 0.001 && Math.abs(hi - top) < 0.041, "rendered curb and lid " + id);
  }
  return fitted;
}

test("320 Charles keeps two separate approaches and seats all 22 fixtures on the adjusted roofs", () => {
  const { frames, s, shape, roof } = cases.get(14907);
  const fitted = checkLabFixtures(14907, 11, 11);
  assert.deepEqual(openEdges(fitted), openEdges(shape));
  const front = frames[0],
    east = frames.find((f) => Math.abs(f.bearing - 99.24) < 0.05 && f.w > 92 && !f.base);
  for (const mode of [close, { fine: false, mobile: true, dist: 66 }]) {
    const charles = trace(front, s, mode),
      sixth = trace(east, s, mode);
    const doors = (wall) => wall.panes.filter((q) => q[5] === 3);
    for (const [wall, x, y] of [
      [charles, 324.81, 1.61],
      [sixth, 50.01, 4.44],
    ]) {
      assert.ok(wall.drawn.recess);
      const pair = doors(wall);
      assert.equal(pair.length, 2);
      assert.ok(pair.every((q) => q[6] >= 0.75), "both leaves look into the same lobby");
      assert.ok(Math.abs((pair[0][0] + pair[1][0]) / 2 - x) < 0.002);
      for (const p of pair) assert.ok(Math.abs(p[1] - y - 0.81) < 0.002);
      assert.ok(wall.boxes.flat().every(Number.isFinite));
    }
    assert.equal(charles.forms.filter(([q]) => q.every(([, y]) => y > 11 && y < 17)).length, 6);
    const flues = charles.columns.filter(([, y, , , h]) => y + h > 57 && h > 15);
    assert.equal(flues.length, 8);
    assert.deepEqual(
      flues.map(([x]) => x),
      [26.8, 68.94, 89.08, 43.15, 61.16, 298.69, 301.74, 306.78],
    );
    assert.equal(sixth.panes.filter(([, y]) => y === 21.02).length, 20);
    const steps = sixth.boxes.filter(([, y, , , h, d]) => y === 0 && h < 4.44 && Math.abs(d - 0.792) < 0.002);
    assert.equal(steps.length, 7);
    assert.ok(steps.every((q, i) => !i || q[4] < steps[i - 1][4]));
    assert.ok(sixth.aprons.some(([path]) => path.some(([x, d]) => x > 49 && x < 54 && d > 28)));
    assert.ok(!sixth.panes.some(([x, y]) => x > 46.86 && x < 53.17 && y === 12.134));
  }
});

test("11 Hurley wraps the lobby and keeps the two surveyed units separate from the fan banks", () => {
  const { frames, s, shape } = cases.get(15020);
  const fitted = checkLabFixtures(15020, 0, 2);
  const shell = [];
  for (let i = 0; i < shape.index.length; i += 3) {
    const t = shape.index.slice(i, i + 3);
    const old = t.filter((n) => n >= 32 && n < 320).length;
    assert.ok(!old || old === 3, "the old equipment uses disjoint faces");
    if (old) continue;
    for (const n of t) {
      const k = n >= 320 ? n - 288 : n;
      shell.push(k);
      assert.equal(fitted.vertices[k * 3], shape.vertices[n * 3]);
      assert.equal(fitted.vertices[k * 3 + 1], shape.vertices[n * 3 + 1]);
      if (shape.vertices[n * 3 + 2] < dimensions(shape).base + 1)
        assert.equal(fitted.vertices[k * 3 + 2], shape.vertices[n * 3 + 2]);
    }
  }
  assert.equal(shell.length, 195 * 3);
  assert.deepEqual(Array.from(fitted.index), shell);
  const courtyard = frames.find((f) => Math.abs(f.w - 107.8) < 0.02 && !f.base);
  const side = frames.find((f) => Math.abs(f.w - 34.72) < 0.02 && !f.base);
  for (const mode of [close, { fine: false, mobile: true, dist: 188 }]) {
    const wall = trace(courtyard, s, mode);
    const { panes, boxes } = wall;
    assert.equal(typeof wall.drawn.recess, "function");
    assert.equal(trace(side, s, mode).panes.length, 8);
    const leaves = panes.filter((q) => q[5] === 3 && !q[7]);
    assert.deepEqual(
      leaves.map((q) => +q[0].toFixed(2)),
      [50.3, 61.9],
    );
    const curve = panes.filter((q) => q[5] === 3 && q[7]);
    assert.equal(curve.length, 10);
    for (const [x, , d, w, , , , angle] of curve) {
      assert.ok(Math.abs(Math.hypot(x - 56.1, d + 1.05) - 4.14 * Math.cos(Math.PI / 20)) < 0.0001);
      assert.ok(Math.abs(angle - Math.atan2(x - 56.1, d + 1.05)) < 0.0001);
      assert.ok(x - 0.5 * w * Math.cos(angle) > 51.93 && x + 0.5 * w * Math.cos(angle) < 60.26);
    }
    const shade = boxes.filter((q) => q[2] === 7.756);
    assert.equal(shade.length, 2);
    for (const [i, [x, y, , w]] of shade.entries()) {
      assert.ok(Math.abs(x - w / 2 - [1.05, 28.46][i]) < 0.001);
      assert.ok(Math.abs(x + w / 2 - [88.56, 98.55][i]) < 0.001);
      assert.ok(y > 12.2 && leaves.every(([u]) => u > x - w / 2 && u < x + w / 2));
    }
    const { columns, boxes: equipment } = trace(frames[0], s, mode);
    const fans = columns.filter((q) => q[3] === 3.49);
    assert.equal(fans.length, 32);
    for (const [x, y, d, w, h] of fans) {
      assert.ok(
        y + h < 43.16 && x - w / 2 > 111.02 && x + w / 2 < 161.24 && -d - w / 2 > 88.82 && -d + w / 2 < 130.1,
      );
      assert.ok(
        equipment.some(
          ([u, v, z, a, b, c]) =>
            Math.abs(x - u) + w / 2 < a / 2 && Math.abs(d - z) + w / 2 < c / 2 && Math.abs(v + b - y) < 0.025,
        ),
      );
    }
  }
  assert.equal(trace(frames[0], s, { ...close, roof: [] }).columns.length, 0);
});

test("51 Moulton faces its paved court and connects the stair and ramp at the same landing", () => {
  const { nav, frames, s, shape, parking, courtWalls } = cases.get(12324);
  const fitted = checkLabFixtures(12324, 2, 1);
  assert.deepEqual(openEdges(fitted), openEdges(shape));
  assert.deepEqual([...cases].filter(([, c]) => c.s.courtView).map(([id]) => id), [717, 725, 777, 2874, 6415, 6496, 12324]);
  const [x, y, e, n] = s.courtView;
  for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3])
    assert.ok(parking.some((rings) => insidePolygon(rings, 10 * (x + dx), 10 * (y + dy))));
  const road = nav.sample(nav.nearest(x, y, { dx: e - x, dy: n - y }));
  assert.equal(road.name, "Wilson Rd");
  assert.equal(courtWalls.inside(x, y), false);
  const back = rejoin(courtWalls, [x, y], road, 300);
  assert.equal(back.foot, null);
  assert.ok(back.feet > 10 && back.feet < 30);
  const [front, dock, side] = frames;
  const at = roofAt(front);
  const height = (a, b) => at((a - front.X) * front.u + (b - front.Y) * front.v,
    (b - front.Y) * front.u - (a - front.X) * front.v);
  assert.ok(!Number.isFinite(height(x, y)));
  assert.ok(Math.abs(height(e, n) - 14.93) < 0.01);
  for (const mode of [close, { fine: false, mobile: true, dist: 88 }]) {
    const { boxes, panes, signs, columns, aprons } = trace(front, s, mode);
    assert.deepEqual(signs.map((t) => t[5]), ["51"]);
    assert.equal(aprons.filter((a) => a[3] === "bed").length, 2);
    assert.equal(aprons.filter((a) => a[3] === "stripe").length, 11);
    assert.ok(columns.some(([x, , d, , h]) => x === 26.83 && d === 19.21 && h > 12));
    assert.equal(panes.length, 4);
    assert.equal(trace(side, s, mode).panes.length, 2);
    assert.equal(trace(dock, s, mode).aprons.length, 2);
    assert.equal(columns.filter(([, , , d]) => d === 2.41).length, 3);
    const stairs = boxes.filter(([u, , , w, h]) => u === 6.86 && w > 6.6 && h === 0.12);
    assert.equal(stairs.length, 4);
    const grade = front.rise(6.86, 8.38) + 0.357;
    for (const [i, [, y, , , h]] of stairs.entries())
      assert.ok(Math.abs(y + h - (grade + ((2.5 - grade) * (i + 1)) / 5)) < 0.001);
    const runs = boxes.filter(([, , , , h, , , tilt]) => h === 0.273 && tilt);
    assert.equal(runs.length, 2);
    assert.ok(runs[0][7] < 0 && runs[1][7] > 0);
    for (const [, y, , length, h, , , tilt] of runs)
      assert.ok(Math.abs(y + h + Math.sin(tilt) * length / 2 - 0.743) < 0.01);
  }
});

test("59 Moulton leaves the numbered entrance open and carries two six-fan banks on the low wing", () => {
  const { frames, shape, s } = cases.get(12450);
  const copy = checkLabFixtures(12450, 2, 2, [8347]);
  assert.ok(openEdges(shape).size > 0);
  assert.equal(openEdges(copy).size, 0);
  const [front, side] = frames;
  const at = roofAt(front);
  for (const [u, d, h] of [[55, 4, 31.48], [116, 38, 18.77], [140, 39, 13.99]])
    assert.ok(Math.abs(at(u, d) - h) < 0.01);
  assert.ok(!Number.isFinite(at(55, -1)));
  for (const mode of [close, { fine: false, mobile: true, dist: 88 }]) {
    const { signs, columns, panes, forms } = trace(front, s, mode);
    assert.deepEqual(signs.map((t) => t[5]), ["61"]);
    assert.equal(panes.length, 16);
    assert.equal(trace(side, s, mode).panes.length, 7);
    assert.deepEqual(panes.slice(-3).map(([u]) => u), [55.319, 52.92, 57.83]);
    const ramp = forms.find(([, , , kind]) => kind === "plan");
    const low = front.rise(76.914, 6.1) + 0.412;
    const near = ramp[0][0][2], far = ramp[0][3][2];
    assert.ok(near - far > 0.45 && ramp[0][2][2] - ramp[0][1][2] > 0.44);
    assert.deepEqual(ramp[0].map(([u, h]) => [u, +h.toFixed(4)]),
      [[59.25, 2.86], [59.25, 2.86], [76.914, +low.toFixed(4)], [76.914, +low.toFixed(4)]]);
    const banks = columns.filter(([, , , d]) => d === 3.11);
    assert.equal(banks.length, 12);
    for (const [u, z, d] of banks) {
      assert.ok(Math.abs(at(u, -d) - 18.77) < 0.01);
      assert.equal(z, copy.commercialMounts[d > -60 ? 1013 : 1014][1] - 0.04);
    }
  }
});

test("733 Concord turns its two doors into opposite courts and keeps two folded roof ridges", () => {
  const { frames, s, shape } = cases.get(12401);
  const fitted = checkLabFixtures(12401, 4, 0);
  assert.ok(openEdges(fitted).size < openEdges(shape).size);
  // All new vertices lie on closed surfaces. Older equipment includes
  // open-bottomed boxes, so the original building is not a closed mesh.
  const firstNew = shape.vertices.length / 3 - (48 - 36) - (153 - 56);
  const open = [...openEdges(fitted)].filter((key) => key.split(":").some((id) => Number(id) >= firstNew));
  assert.deepEqual(open, []);
  const [front] = frames;
  const at = roofAt(front);
  const unchanged = trace(front, s, { ...close, w: 129.05 });
  assert.ok(!unchanged.boxes.some(([, , depth]) => depth < -10));
  for (const [x, y, z] of [
    [133, 57.65, 24.34],
    [133, 60.9, 17.04],
    [133, 77.86, 24.33],
    [133, 81.16, 17.04],
    [133, 99, 17.04],
    [25, 58, 14.91],
    [136, -8, 17.09],
  ]) {
    assert.ok(Math.abs(at(x, y) - z) < 0.07, "roof at " + x + ", " + y);
  }
  for (const mode of [close, { fine: false, mobile: true, dist: 88 }]) {
    const side = (a, w) =>
      trace(
        frames.find((f) => Math.abs(f.bearing - a) < 0.12 && Math.abs(f.w - w) < 0.1),
        s,
        mode,
      );
    const long = side(192.38, 99.29),
      west = side(281.99, 15.43),
      east = side(101.42, 19.81),
      face = side(191.96, 9.98);
    assert.equal(trace(front, s, mode).panes.length, 16);
    assert.equal(long.panes.length, 22);
    for (let j = 0; j < 22; j += 2) {
      const [a, b] = long.panes.slice(j, j + 2);
      assert.equal(a[0], b[0]);
      assert.ok(a[1] + a[4] < b[1]);
      assert.ok(a[0] > 3 && a[0] + 3 < long.drawn.w);
    }
    for (const wall of [west, east]) {
      const doors = wall.panes.filter((p) => p[5] === 3);
      assert.equal(doors.length, 2);
      assert.ok(wall.signs.some((p) => p[5] === "733"));
    }
    assert.ok(west.panes.some(([x, y, , w, h]) => Math.abs(x - 8.96) < 0.01 && y > 9 && w > 5.6 && h > 2));
    assert.equal(face.panes.filter((p) => p[5] === 3).length, 0);
    assert.equal(face.panes.length, 6);
  }
});

test("Spinelli seats eleven surveyed fans on three decks and leaves the low wings alone", () => {
  for (const [row, fans, h] of [
    [12470, 3, 20.46],
    [12522, 7, 22.04],
    [12548, 1, 20.717],
  ]) {
    const { shape, frames, s } = cases.get(row);
    const fitted = checkLabFixtures(row, fans, 0);
    assert.equal(fitted.index, shape.index);
    assert.notEqual(fitted.vertices, shape.vertices);
    assert.ok(Math.abs(frames[0].h - h) < 0.001);
    const floor = dimensions(shape).base;
    for (let i = 2; i < fitted.vertices.length; i += 3)
      if (shape.vertices[i] - floor < 20) assert.equal(fitted.vertices[i], shape.vertices[i]);
    for (const [base] of Object.values(fitted.commercialMounts)) assert.equal(base, h);
    if (row === 12522) assert.ok(h > dimensions(shape).h + 1);
    for (const f of frames)
      for (const [x, y, z, w, height, d] of trace(f, s, close).boxes)
        assert.ok(w > 0 && height > 0 && d > 0, [row, x, y, z, w, height, d].join("/"));
  }
  const { base, ordinary, b, s } = cases.get(12548);
  assert.ok(Math.abs(ordinary.base - base - 2.467) < 0.01);
  const rows = new Map([[12548, b]]),
    study = new Map([[12548, s]]);
  assert.equal(districtSeats(new Map(), study, rows, () => ordinary).get(b).base, base);
  assert.equal(
    districtSeats(null, study, rows, () => ordinary),
    undefined,
  );
  assert.equal(districtStudy(b, false), undefined);
});

test("Spinelli separates the two numbered faces, the double entrance and the seven flights", () => {
  for (const mode of [close, { fine: false, mobile: true, dist: 79 }]) {
    function at(row, w) {
      const { frames, s } = cases.get(row);
      const f = frames.find((q) => !q.base && Math.abs(q.w - w) < 0.08);
      assert.ok(f, [row, w].join("/"));
      const t = trace(f, s, mode);
      return { ...t, f, doors: t.panes.filter((q) => q[5] === 3), names: t.signs.map((a) => a[5]) };
    }
    function lateral(t, from, to, n, top, d) {
      const steps = t.boxes.filter(
        ([x, , z, , , depth]) =>
          x > Math.min(from, to) &&
          x < Math.max(from, to) &&
          Math.abs(z - d / 2) < 0.01 &&
          Math.abs(depth - d - 0.077) < 0.005,
      );
      assert.equal(steps.length, n);
      const ground = t.f.rise(to, d / 2) + 0.357;
      const rise = (top - ground) / (n + 1);
      assert.ok(rise > 0.3 && rise < 0.79, String(rise));
      for (const [j, [x, y, , w, h]] of steps.entries()) {
        assert.ok(Math.abs(x - from - ((to - from) * (j + 0.5)) / n) < 0.001);
        assert.ok(Math.abs(y + h - top + (j + 1) * rise) < 0.001);
        assert.ok(Math.abs(w - 0.052 - Math.abs(to - from) / n) < 0.001);
      }
    }
    const main = at(12470, 60.19),
      entry = at(12470, 12.71);
    assert.equal(main.doors.length, 0);
    assert.deepEqual(
      main.panes.map((a) => a[0]),
      [14.29, 29.82, 40.08, 47.02, 56.08],
    );
    assert.deepEqual(
      entry.doors.map((a) => a[0]),
      [4.87, 7.88],
    );
    assert.ok(entry.names.includes("30"));
    const projection = (entry.f.X - main.f.X) * main.f.v - (entry.f.Y - main.f.Y) * main.f.u;
    assert.ok(Math.abs(projection - 2.04) < 0.03);
    const terrace = at(12470, 134.37);
    lateral(terrace, 38.04, 32.41, 5, 3.04, 4.53);
    lateral(terrace, 57.84, 61.23, 4, 3.04, 4.53);
    assert.ok(terrace.boxes.some(([, y, z, w, h]) => w > 19 && z > 7 && Math.abs(y + h / 2 - 6.58) < 0.01));
    lateral(at(12470, 53.1), 44.69, 49.4, 5, 3.75, 4.17);
    const hall = at(12522, 74.68);
    assert.deepEqual(
      hall.doors.map((a) => a[0]),
      [50.32],
    );
    assert.ok(hall.names.includes("36"));
    lateral(hall, 46.38, 41.78, 5, 3.18, 3.78);
    assert.equal(hall.forms.filter(([, , , kind]) => kind === "plan").length, 3);
    const { frames, s } = cases.get(12522);
    const north = frames.find((f) => Math.abs(f.bearing - 12.65) < 0.09 && f.w > 133);
    assert.equal(trace(north, s, mode).panes.length, 0);
    const south = frames.find((f) => Math.abs(f.bearing - 192.65) < 0.09 && f.w > 133);
    lateral({ ...trace(south, s, mode), f: south }, 78.6, 83.53, 5, 3.48, 4.94);
    const near = at(12548, 40.77),
      far = at(12548, 42.22),
      side = at(12548, 24.87);
    assert.ok(near.names.includes("35") && far.names.includes("37"));
    assert.equal(near.doors.length, 1);
    assert.equal(far.doors.length, 1);
    assert.ok(Math.abs((near.f.X - far.f.X) * far.f.v - (near.f.Y - far.f.Y) * far.f.u - 24.84) < 0.03);
    lateral(side, 21.12, 16.67, 4, 3.59, 4.03);
    assert.equal(side.columns.length, 4);
    const flight = far.boxes.filter(([x, , z, , h]) => x === 38.06 && h === 0.12 && z > 4.88);
    assert.equal(flight.length, 5);
    const low = far.f.rise(38.06, 9.86) + 0.357;
    for (const [j, [, y, , , h]] of flight.entries())
      assert.ok(Math.abs(y + h - low - ((3.61 - low) * (j + 1)) / 6) < 0.001);
  }
});

test("1175 joins only the two measured triangles and keeps 1167 off the adjoining shop", () => {
  const { frames, b, shape, s } = cases.get(7320);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  const pair = faces.filter(([t]) => s.pairedWall(t));
  assert.equal(pair.length, 2);
  const isPanel = ({ f }) => Math.abs(f.w - 43.74) < 0.01;
  for (const order of [faces, faces.toReversed()]) {
    const match = districtFrames(b, order, s).filter(isPanel);
    assert.equal(match.length, 1);
    assert.equal(match[0].tris.length, 2);
    assert.ok(match[0].tris.every((t) => pair.includes(t)));
  }
  for (const t of pair) {
    const changed = structuredClone(t);
    changed[0][0][0] += 0.06;
    assert.ok(!s.pairedWall(changed[0]));
    assert.ok(
      !districtFrames(
        b,
        faces.filter((face) => face !== t),
        s,
      ).some(isPanel),
    );
  }
  for (const mode of [close, { fine: false, mobile: true, dist: 349 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const panel = walls.find((q) => isPanel({ f: q.drawn }));
    assert.equal(panel.panes.length, 17);
    assert.ok(panel.panes.every((q) => q[2] > 0.32));
    const doors = walls.flatMap((q) => q.panes.filter((p) => p[5] === 3));
    assert.deepEqual(
      doors.map((a) => a[0]).sort((a, b) => a - b),
      [3.32, 8.53, 11.55],
    );
    assert.ok(doors.find((a) => a[0] === 11.55)[2] < -5.7);
    const turn = walls.find((q) => Math.abs(q.drawn.w - 3.97) < 0.01);
    assert.ok(turn.drawn.omit);
    const sign = walls.find((q) => Math.abs(q.drawn.w - 13.01) < 0.02);
    assert.ok(sign.drawn.recess && sign.panes.every((q) => q[2] < -5.7));
    assert.equal(sign.boxes.filter((a) => a[4] === 2.62).length, 2);
  }
  assert.deepEqual(faces, original);
});

test("1030 Cambridge turns at the clipped corner and shares a door line across the 1034 and 1036 wings", () => {
  const { frames, s } = cases.get(6996);
  assert.equal(survey[6996][2].length, 2);
  for (const mode of [close, { fine: false, mobile: true, dist: 347 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const high = walls.find((q) => Math.abs(q.drawn.w - 24.85) < 0.02);
    const returnWall = walls.find((q) => Math.abs(q.drawn.w - 1.635) < 0.02);
    const corner = walls.find((q) => Math.abs(q.drawn.w - 13.85) < 0.02);
    const doors = (q) => q.panes.filter((a) => a[5] === 3);
    assert.equal(doors(corner).length, 2);
    const columbia = walls.find((q) => Math.abs(q.drawn.w - 79.88) < 0.02);
    assert.equal(doors(columbia)[0][0], 39.09);
    assert.ok(columbia.boxes.some(([x, y, , w, h]) => x === 37.59 && w > 14 && Math.abs(y + h - 25.02) < 0.01));
    assert.equal(walls.find((q) => Math.abs(q.drawn.w - 35.72) < 0.02).panes.length, 5);
    assert.equal(walls.filter((q) => q.drawn.recess).length, 4);
    assert.ok(returnWall.drawn.recess && !returnWall.panes.length);
    for (const y of [15.01, 25.05, 34.98]) {
      const panes = high.panes.filter((a) => a[1] === y);
      assert.equal(panes.length, 6);
      assert.equal(panes.filter((a) => Math.abs(a[7]) > 0.4).length, 4);
    }
    const front = walls[0].drawn;
    const plane = (q) => {
      const { X, Y, u, v } = q.drawn;
      assert.equal(doors(q).length, 1);
      const [[x, , z]] = doors(q);
      return (X + u * x + v * z - front.X) * front.v - (Y + v * x - u * z - front.Y) * front.u;
    };
    assert.ok(plane(walls[0]) < -1 && Math.abs(plane(walls[0]) - plane(high)) < 0.05);
  }
});

test("966 Cambridge keeps the street corner clear and the garage on the side wing", () => {
  const { frames, s } = cases.get(6909);
  assert.equal(survey[6909][2].length, 1);
  for (const mode of [close, { fine: false, mobile: true, dist: 340 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const shop = walls.find((q) => q.drawn.front);
    assert.equal(shop.panes.length, 6);
    assert.ok(shop.signs.every((a) => a[5] === "966"));
    const service = walls.find((q) => Math.abs(q.drawn.w - 54.54) < 0.02);
    assert.ok(service.boxes.some(([x, , , w, h]) => x > 40 && w > 12 && h > 11));
    assert.equal(service.panes.length, 1);
    assert.equal(walls.find((q) => Math.abs(q.drawn.w - 16.4) < 0.1).panes.length, 2);
    assert.equal(walls.find((q) => Math.abs(q.drawn.w - 19.81) < 0.1).panes.length, 0);
  }
});

test("the IDEAL VIEW cap sits along the leading roof edge at 801 Cambridge", () => {
  const { frames, s } = cases.get(6916);
  assert.equal(survey[6916][2].length, 5);
  for (const mode of [close, { fine: false, mobile: true, dist: 345 }]) {
    const q = trace(frames[0], s, mode);
    const { w, h } = q.drawn;
    assert.equal(q.panes.length, 12);
    assert.equal(q.panes.filter((a) => a[5] === 3).length, 1);
    assert.ok(q.panes.every(([x, y, , width, height]) => x > width / 2 && x + width / 2 < w && y + height < h));
    const high = q.boxes.filter(([x, y]) => y > h);
    assert.ok(high.length && high.every(([x, y, z, width, , depth]) => z - depth / 2 > -2));
    assert.ok(Math.abs(Math.max(...high.map((q) => q[1] + q[4])) - 40.98) < 0.01);
    assert.ok(!trace(frames[0], s, { ...mode, roof: [] }).boxes.some(([x, y]) => y > h));
    assert.ok(frames.slice(1).every((f) => trace(f, s, mode).panes.length === 0));
  }
});

test("Royal Pastry has a flat display across a splayed upper bay and a separate recessed door", () => {
  const { frames, s } = cases.get(6666);
  assert.equal(survey[6666][2].length, 1);
  for (const mode of [close, { fine: false, mobile: true, dist: 301 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const bow = walls.filter((q) => q.drawn.recess);
    assert.equal(bow.length, 3);
    const left = bow.find((q) => q.drawn.bearing > 40 && q.drawn.bearing < 50);
    const pane = left.panes.find((q) => q[5] === 6);
    assert.ok(Math.abs(left.drawn.bearing - (pane[7] * 180) / Math.PI - walls[0].drawn.bearing) < 0.03);
    assert.equal(walls.filter((q) => q.panes.some((a) => a[5] === 0)).length, 4);
    const doors = walls.flatMap((q) => q.panes.filter((a) => a[5] === 3));
    assert.equal(doors.length, 1);
    assert.ok(doors[0][2] < -4.5);
    const shop = bow.find((q) => q.drawn.bearing < 12);
    assert.ok(
      shop.forms.some(
        ([path]) => path.some(([, , d]) => d < doors[0][2]) && path.some(([, , d]) => d > doors[0][2] + 2),
      ),
    );
  }
});

test("380 Cambridge keeps the porch, six-window floor and dormer on separate planes", () => {
  const { frames, s, base, ordinary } = cases.get(6222);
  assert.equal(base, 26.705);
  assert.ok(ordinary.base - base > 3.2 && ordinary.base - base < 3.25);
  assert.equal(survey[6222][2].length, 2);
  for (const mode of [close, { fine: false, mobile: true, dist: 353 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const tiers = walls
      .filter((q) => Math.abs(q.drawn.bearing - 9.54) < 0.1 && q.panes.length)
      .sort((a, b) => a.drawn.base - b.drawn.base);
    assert.deepEqual(
      tiers.map((q) => q.panes.length),
      [7, 6, 4],
    );
    assert.ok(tiers[0].panes.every(([x, , , w]) => x - w / 2 > 4.07));
    assert.equal(walls.filter((q) => q.drawn.recess).length, 2);
    const doors = walls.filter((q) => q.panes.some((a) => a[5] === 3));
    assert.equal(doors.length, 1);
    assert.ok(doors[0].drawn.recess && Math.abs(doors[0].drawn.bearing - 99.54) < 0.1);
    assert.ok(doors[0].panes[0][0] + doors[0].panes[0][3] / 2 < doors[0].drawn.w - 3.72);
  }
});

test("the 315 Broadway stair turns along the short wall on the 166 Prospect parcel", () => {
  const { frames, s } = cases.get(5389);
  assert.equal(s.address, "315 Broadway");
  assert.equal(survey[5389][2].length, 3);
  for (const mode of [close, { fine: false, mobile: true, dist: 359 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const front = walls.find((q) => q.drawn.front);
    assert.ok(Math.abs(front.drawn.w - 31.14) < 0.02);
    assert.deepEqual(
      front.panes.map((q) => q[0]),
      [13.27, 28.47, 16.51, 28.62],
    );
    const stair = front.boxes.filter((q) => q[3] === 1.21);
    assert.equal(stair.length, 2);
    assert.ok(stair[0][0] > stair[1][0] && stair[0][1] > stair[1][1]);
    assert.ok(walls.find((q) => q.drawn.w > 52).panes.every((q) => q[5] !== 3));
    assert.equal(walls.find((q) => Math.abs(q.drawn.w - 33.16) < 0.02).boxes.filter((q) => q[5] > 2).length, 6);
  }
});

test("699 Mt Auburn opens both canopies, with doors only behind the short one", () => {
  const { frames, base, ordinary, s } = cases.get(8058);
  assert.equal(s.address, "699 Mt Auburn St");
  assert.equal(base, 26.18);
  assert.ok(ordinary.base - base > 4.82 && ordinary.base - base < 4.85);
  assert.equal(survey[8058][2].length, 8);
  for (const mode of [close, { fine: false, mobile: true, dist: 357 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const shop = walls.find((q) => q.drawn.front),
      entry = walls.find((q) => Math.abs(q.drawn.w - 21.47) < 0.02);
    assert.equal(walls.filter((q) => q.drawn.recess).length, 9);
    assert.equal(shop.panes.length, 5);
    assert.ok(shop.panes.every(([x, y, z]) => z < -8 && x > 118 && y > 11));
    assert.ok(entry.panes.every(([x, y, z]) => z < -7 && x < 8 && Math.abs(y - 9.45) < 0.01));
    const doors = walls.flatMap((q) => q.panes).filter((a) => a[5] === 3);
    assert.equal(doors.length, 2);
    assert.deepEqual(doors, entry.panes.slice(0, 2));
    if (mode.fine) {
      const lines = entry.forms.filter(([points]) => points.every(([, , z]) => z > 17.8));
      assert.equal(lines.length, 24);
      for (const [points] of lines)
        for (const [x, y, d] of points) {
          const lift = y - entry.drawn.rise(x, d);
          assert.ok(lift > 0.43 && lift < 0.44);
        }
    }
    const ends = walls.filter((q) => !q.drawn.base && q.drawn.w > 7 && q.drawn.w < 8.4);
    assert.equal(ends.length, 4);
    assert.ok(ends.every((q) => q.drawn.recess && !q.panes.length));
    const low = walls.find((q) => Math.abs(q.drawn.w - 119.72) < 0.02);
    assert.equal(low.panes.length, 8);
    assert.ok(low.panes.every(([, y, , , h]) => y + h < 6.13));
    assert.ok(low.panes[0][1] > low.panes.at(-1)[1] + 1.38);
  }
});

test("625 Mt Auburn separates the elevated bridge and the open parking entrance", () => {
  const { frames, base, ordinary, s } = cases.get(8198);
  assert.equal(s.address, "625 Mt Auburn St");
  assert.equal(base, 16.938);
  assert.ok(ordinary.base - base > 5.62 && ordinary.base - base < 5.64);
  assert.equal(survey[8198][2].length, 3);
  for (const mode of [close, { fine: false, mobile: true, dist: 357 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const front = walls.find((q) => Math.abs(q.drawn.w - 12.51) < 0.03 && !q.drawn.base);
    const rear = walls.find((q) => Math.abs(q.drawn.w - 14.2) < 0.03);
    const end = walls.find((q) => Math.abs(q.drawn.w - 8.25) < 0.03 && q.drawn.h < 13);
    assert.deepEqual(walls.filter((q) => q.drawn.recess).length, 3);
    for (const entry of [front, rear]) {
      assert.equal(entry.panes.length, 2);
      assert.ok(entry.panes.every((q) => q[5] === 3));
    }
    assert.ok(front.panes.every(([, y, z]) => y > 13.4 && y < 13.6 && z < -1.4));
    assert.ok(rear.panes.every(([, y, z, , , , , turn]) => y > 2 && y < 3 && z > 5.9 && turn > 2.96));
    // The footprint test reverses the short face at the lower door.
    // No sliver of either end may remain between the door and apron.
    for (const { drawn: f } of [rear, end]) {
      const at = (x, y) => [f.X + x * f.u, f.Y + x * f.v, y];
      const tri = (y) => [[at(0, y), at(f.w, y), at(0, y + 1)], [], { nx: f.v, ny: -f.u }];
      assert.deepEqual(f.recess(tri(8)), []);
      assert.equal(f.recess(tri(11)).length, 1);
    }
    const bridge = walls[0].forms.filter((q) => q[2] === 0xc3bbae).flatMap((q) => q[0]);
    assert.ok(bridge.some(([, y, d]) => d < -36 && Math.abs(y - 12.855) < 0.001));
    const toe = bridge.filter(([, , d]) => d > 18);
    assert.equal(toe.length, 2);
    for (const [x, y, d] of toe) assert.ok(Math.abs(y - frames[0].rise(x, d) - 0.39) < 0.001);
    const slots = (w) => walls.find((q) => Math.abs(q.drawn.w - w) < 0.05).panes;
    assert.equal(slots(49.92).length, 14);
    assert.equal(slots(86.71).length, 24);
    assert.equal(slots(92.59).filter((q) => q[1] === 14.07).length, 6);
    assert.ok(walls[0].panes.every((q) => q[1] > 8.9));
  }
});

test("the old school keeps both sill courses, the lower wing windows and the covered approach", () => {
  const { frames, base, ordinary, s } = cases.get(10157);
  assert.equal(base, 53.591);
  assert.ok(ordinary.base - base > 3.04 && ordinary.base - base < 3.07);
  assert.equal(survey[10157][2].length, 1);
  for (const mode of [close, { fine: false, mobile: true, dist: 350 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    const court = walls[0];
    for (const y of [16.04, 29.03]) {
      const row = court.panes.filter((q) => q[1] === y);
      assert.equal(row.length, 17);
      assert.ok(row.every((q) => q[4] > 8));
    }
    assert.equal(court.panes.filter((q) => q[1] < 12).length, 16);
    assert.ok(court.panes.every(([x, y]) => y > 12 || x < 7.7 || x > 16.18));
    const cover = walls.find((q) => Math.abs(q.drawn.w - 80.45) < 0.1 && q.drawn.bearing < 140);
    const arch = cover.forms.filter((q) => [0x9d3731, 0x9a3530].includes(q[2])).flatMap((q) => q[0]);
    assert.ok(arch.length > 0 && arch.every(([x, y, z]) => x > 37.25 && x < 43.7 && y >= 8.97 && z <= 10.73));
    assert.ok(arch.some(([, y, z]) => y > 10.8 && z > 10));
    const door = cover.panes.find((q) => q[5] === 3);
    assert.ok(door && door[0] > 40 && door[0] < 41);
    const wing = walls.find((q) => Math.abs(q.drawn.w - 28.85) < 0.1);
    const trio = wing.panes.filter((q) => q[1] < 10);
    assert.equal(trio.length, 3);
    assert.ok(trio.every((q) => q[1] === 6.66));
    assert.ok(trio[1][3] > 1.6 * Math.max(trio[0][3], trio[2][3]));
  }
});

test("the 181 Concord door is recessed between the three shades on the 183 parcel", () => {
  const { s, frames } = cases.get(10318);
  assert.equal(s.address, "181 Concord Ave");
  assert.equal(s.name, "183 Concord Ave");
  assert.equal(survey[10318][2].length, 1);
  for (const mode of [close, { fine: false, mobile: true, dist: 320 }]) {
    const [front, ...other] = frames.map((f) => trace(f, s, mode));
    assert.equal(other.flatMap((q) => q.panes).length, 0);
    const shades = front.forms.filter((q) => q[2] === 0x71808a);
    assert.equal(shades.length, 3);
    const windows = front.panes.filter((q) => q[2] > 0);
    assert.equal(windows.length, 3);
    for (const [i, [path]] of shades.entries()) {
      const [[a, y, d], [b], [, top, edge]] = path;
      const [x, sill, , w, h] = windows[i];
      assert.ok(Math.abs(x - (a + b) / 2) < 1.4 && b - a > w && d > edge + 0.6);
      assert.ok(y > sill + h - 0.1 && top > y + 2.7);
    }
    const pane = front.panes.find((q) => q[2] < 0);
    assert.ok(pane[0] - pane[3] / 2 < 20.46 && pane[0] + pane[3] / 2 > 20.46);
    assert.equal(
      front.signs.some((q) => q[5] === "181"),
      mode.fine,
    );
  }
});

test("61–67 Smith separates the loading recesses from the office windows and the two open shelters", () => {
  const { b, s, shape, frames } = cases.get(12897);
  assert.equal(survey[12897][2].length, 8);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const source = structuredClone(faces);
  const raw = districtFrames(b, faces, s);
  for (const mode of [close, { fine: false, mobile: true, dist: 324 }]) {
    const runs = frames.map((f) => trace(f, s, mode));
    const front = runs[0];
    assert.equal(front.panes.length, 3);
    assert.ok(front.panes.every(([x, y]) => x > 130 && y > 7));
    assert.equal(front.boxes.filter((q) => q[6] === 0xd1d2cc && q[2] < -0.8).length, 3);
    const upper = runs.filter((q) => q.panes.some(([, y]) => q.drawn.base + y > 17));
    assert.deepEqual(upper.map((q) => q.panes.length).sort(), [1, 2, 4]);
    for (const { drawn: f, panes } of upper)
      for (const [, y] of panes) assert.ok(Math.abs(f.base + y - 18.12) < 0.01);
    const porch = runs.find((q) => Math.abs(q.drawn.w - 41.65) < 0.1);
    assert.equal(porch.panes.length, 1);
    assert.ok(porch.panes[0][2] < -10.5);
    const side = runs.find((q) => Math.abs(q.drawn.w - 57.23) < 0.1);
    assert.equal(side.panes.length, 0);
    const filled = new Map();
    for (const [i, { tris }] of raw.entries()) {
      const { drawn } = runs[i];
      if (drawn.recess) for (const t of tris) filled.set(t, drawn);
    }
    const copy = faces.slice();
    openPorch(copy, filled);
    const { X, Y, u, v } = side.drawn;
    // At pedestrian height the two measured canopies should be clear
    // to the office alignment, including their narrow return faces.
    for (const [triangle] of copy)
      for (const [x, y, h] of triangle) {
        if (h >= 10.8) continue;
        const a = (x - X) * u + (y - Y) * v,
          d = (x - X) * v - (y - Y) * u;
        if ((a > 77.32 && a < 120) || (a > 131.9 && a < 166.1)) assert.ok(d < 0.22);
      }
    assert.deepEqual(faces, source);
  }
});

test("40 Smith has a level vestibule, a sloping return to the walk and a separate side porch", () => {
  const { s, frames } = cases.get(12612);
  assert.equal(survey[12612][2].length, 6);
  for (const settings of [close, { fine: false, mobile: true, dist: 332 }]) {
    const views = frames.map((f) => trace(f, s, settings));
    const { panes, boxes, forms, drawn } = views[0];
    const doors = panes.filter((q) => q[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(doors.every((q) => q[2] > 10.6 && q[2] < 11));
    const pads = forms.filter((q) => q[2] === 0x5988a8);
    assert.equal(pads.length, settings.fine ? 3 : 0);
    assert.ok(forms.some(([path]) => path.some(([x, , d]) => x > 100 && d > 79)));
    assert.equal(panes.filter((q) => q[2] < 1).length, 4);
    const slab = boxes.find((q) => q[5] === 15.31);
    const top = slab[1] + slab[4];
    const [ramp] = forms.find((q) => q[2] === 0xc6bfae);
    for (const [x, y, d] of ramp) {
      if (x > 100) {
        assert.ok(Math.abs(x - (slab[0] - slab[3] / 2)) < 0.01 && Math.abs(top - y) < 0.001);
        assert.ok(d > 10.61 && d <= slab[5]);
      } else {
        assert.ok(y < top - 0.7 && Math.abs(y - drawn.rise(x, d) - 0.41) < 0.14);
      }
    }
    const stair = boxes.filter((q) => q[4] === 0.12 && q[3] > 6);
    assert.equal(stair.length, 2);
    assert.ok(stair[0][1] < stair[1][1] && stair[1][1] + 0.12 < top);
    const side = views.filter((q) => q.drawn.recess);
    assert.equal(side.length, 3);
    const porch = side.find((q) => q.panes.length);
    assert.equal(porch.panes.length, 1);
    assert.ok(porch.panes[0][2] < -3 && porch.panes[0][1] > 0.03);
  }
});

test("31R Smith keeps the gable, the raised door and the two ground flights separate", () => {
  const { s, frames } = cases.get(12542);
  assert.equal(survey[12542][2].length, 5);
  for (const mode of [close, { fine: false, mobile: true, dist: 329 }]) {
    const runs = frames.map((f) => trace(f, s, mode));
    assert.equal(runs[0].panes.length, 4);
    const open = runs.filter((q) => q.drawn.recess);
    assert.equal(open.length, 8);
    const gable = open.find((q) => q.drawn.w > 60);
    assert.equal(gable.panes.length, 0);
    assert.ok(gable.boxes.some((q) => q[2] < -5 && q[3] > 12 && q[4] > 11));
    const covers = open.filter((q) => q.drawn.w > 5 && q.drawn.w < 7);
    assert.equal(covers.length, 2);
    for (const { drawn: f, boxes } of covers) {
      const door = boxes.find((q) => q[2] < -3.3 && q[3] === 3.16);
      const floor = boxes.find((q) => q[3] === f.w && q[4] === 0.36);
      assert.ok(door && floor);
      assert.ok(Math.abs(floor[1] + floor[4] - door[1]) < 0.01);
      assert.ok(floor[2] - floor[5] / 2 < door[2] && floor[2] + floor[5] / 2 > 0);
    }
    const stair = runs.find((q) => Math.abs(q.drawn.w - 26.07) < 0.09);
    const treads = stair.boxes.filter((q) => q[4] === 0.13 && q[5] === 2.91);
    assert.equal(treads.length, 14);
    const { drawn: a } = stair;
    const b = covers.find((q) => q.drawn.h > 13).drawn;
    const lower = covers.find((q) => q.drawn === b).boxes.filter((q) => q[4] === 0.12 && q[3] === 3.61);
    assert.equal(lower.length, 7);
    for (const [x, , z, w, , d] of lower) {
      for (const side of [-1, 1])
        for (const end of [-1, 1]) {
          const X = b.X + (x + (side * w) / 2) * b.u + (z + (end * d) / 2) * b.v;
          const Y = b.Y + (x + (side * w) / 2) * b.v - (z + (end * d) / 2) * b.u;
          assert.ok((X - a.X) * a.v - (Y - a.Y) * a.u > 2.97);
        }
    }
  }
});

test("10 Fawcett opens the court and leaves a single wall on both tower faces", () => {
  const { b, s, shape, frames: seated, base, ordinary } = cases.get(12126);
  assert.equal(base, 6.077);
  assert.ok(Math.abs(ordinary.base - base - 3.78) < 0.01);
  assert.equal(survey[12126][2].length, 2);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  const frames = districtFrames(b, faces, s);
  assert.equal(frames.length, 53);
  for (const mode of [close, { fine: false, mobile: true, dist: 395 }]) {
    const drawings = seated.map((f) => trace(f, s, mode));
    const court = drawings[0];
    assert.equal(court.drawn.bearing.toFixed(), "358");
    const tiles = court.forms.filter((q) => [0xb2a999, 0xb5ab9c].includes(q[2]));
    assert.equal(tiles.length, 28);
    for (const [path] of tiles)
      for (const [x, y, d] of path)
        assert.ok(Math.abs(y - court.drawn.rise(x, d) - 0.41) < 0.001);
    assert.equal(court.boxes.filter(([, y, , w, h]) => y < 0 && w === 2.61 && h > 27).length, 3);
    assert.equal(court.panes.filter((q) => q[2] < -10 && q[5] === 3).length, 2);
    const north = drawings.filter(({ drawn: f }) => f.bearing > 357 && f.h > 60);
    assert.equal(north.length, 3);
    assert.equal(north.flatMap(({ drawn: f, panes }) => panes.filter((q) => q[1] + f.base > 70)).length, 15);
    const opened = new Map();
    frames.forEach(({ tris }, i) => {
      const { drawn } = drawings[i];
      if (drawn.recess) for (const t of tris) opened.set(t, drawn);
    });
    const project = (f, faces) => ({
      triangles: faces.map(([t]) => t.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z])),
    });
    const towers = frames.filter(({ f }) => f.base + f.h > 97);
    assert.equal(towers.length, 2);
    for (const { f, tris } of towers) {
      const panels = tris.slice();
      assert.ok(!covers(project(f, panels), f.w / 2, 36, 10, 41));
      openPorch(panels, opened);
      assert.ok(covers(project(f, panels), f.w / 2, 36, 10, 41));
      assert.ok(covers(project(f, panels), f.w / 2, 81, 10, 15));
    }
    const { f, tris } = frames[0];
    const panels = tris.slice();
    openPorch(panels, opened);
    for (const [d, y, h] of [
      [-10.8, 1, 25],
      [0, 26.31, 56],
    ]) {
      const part = panels.filter(([tri]) =>
        tri.every(([x, y]) => Math.abs((x - f.X) * f.v - (y - f.Y) * f.u - d) < 0.01),
      );
      assert.ok(covers(project(f, part), 39, y, 37, h));
    }
  }
  assert.deepEqual(faces, original);
});

test("545 Concord clears the covered parking on all three sides and keeps the office roof", () => {
  const { b, s, shape, frames: seated } = cases.get(11897);
  const roof = [];
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
  const source = structuredClone(faces);
  const frames = districtFrames(b, faces, s);
  assert.deepEqual(frames.map(({ f }) => f.X), seated.map((f) => f.X));
  frames.forEach(({ f }, i) => { f.rise = seated[i].rise; });
  const low = s.openRoof(frames, roof);
  assert.equal(low.length, 8);
  assert.ok(low.every((t) => t.every((q) => q[2] < 18)));
  assert.equal(survey[11897][2].length, 29);
  assert.equal(
    s.openRoof(
      frames,
      roof.filter((t) => t !== low[3]),
    ),
    undefined,
  );
  assert.equal(s.openRoof(frames, [...roof, low[3]]), undefined);
  assert.equal(
    s.openRoof(
      frames.filter(({ f }) => f.w > 5),
      roof,
    ),
    undefined,
  );
  const shift = structuredClone(roof);
  shift[roof.indexOf(low[5])][0][0] += 0.09;
  assert.equal(s.openRoof(frames, shift), undefined);
  for (const mode of [close, { fine: false, mobile: true, dist: 391 }]) {
    const runs = frames.map(({ f }) => trace(f, s, mode));
    assert.equal(runs.filter((t) => t.drawn.omit).length, 6);
    assert.equal(runs.filter((t) => t.drawn.base).length, 3);
    const pair = runs.filter((t) => !t.drawn.base && t.drawn.w > 32 && t.drawn.w < 33);
    assert.equal(pair.length, 2);
    assert.equal(pair[0].panes.length, 16);
    assert.equal(pair[1].panes.length, 16);
    assert.equal(pair[0].panes.filter((t) => t[2] < -11).length, 0);
    assert.equal(pair[1].panes.filter((t) => t[2] < -11).length, 4);
    for (const row of pair)
      for (const y of [13.08, 24.15, 35.14, 46.14]) assert.equal(row.panes.filter((t) => t[1] === y).length, 4);
    const columns = pair[0].boxes.filter((q) => q[3] === 1.29);
    assert.deepEqual(
      columns.map((q) => Math.round((q[1] + q[4]) * 10)),
      [79, 79, 187, 187],
    );
    const fabric = pair[0].forms.filter((q) => q[2] === 0x24756c);
    assert.equal(fabric.length, 6);
    const floor = pair[0].forms.filter((q) => q[2] === 0x716f6a);
    assert.equal(floor.length, 13);
    for (const [path] of floor)
      for (const [x, y, d] of path) {
        assert.ok(d <= 0 && d >= -73.86 && x >= -30 && x <= 93.77);
        assert.ok(Math.abs(y - pair[0].drawn.rise(x, d) - 0.41) < 0.011);
      }
    assert.ok(floor.flatMap((q) => q[0]).some(([, , d]) => d < -73.8));
    assert.equal(runs.flatMap((q) => q.boxes).filter((q) => q[6] === 0x744d47).length, mode.fine ? 12 : 0);
    assert.equal(pair[0].boxes.filter((q) => q[6] === 0x3f5653).length, 11);
    const opening = new Map();
    for (const [i, { tris }] of frames.entries()) {
      const { drawn } = runs[i];
      if (drawn.recess || drawn.omit) for (const tri of tris) opening.set(tri, drawn);
    }
    const kept = faces.slice();
    openPorch(kept, opening);
    const { X, Y, u, v } = frames[0].f;
    for (const [t] of kept)
      for (const [x, y, z] of t) {
        const a = (x - X) * u + (y - Y) * v,
          d = (y - Y) * u - (x - X) * v;
        assert.ok(a > -0.02 && a < 80.82 && d > -0.02 && d < 65.1);
        if (z < 18.63 && a > 47.88) assert.ok(d > 12.2);
        if (z < 7.85) assert.ok(d > 8.9);
      }
    assert.deepEqual(faces, source);
  }
});

test("the two faces above 495 Concord have daylight under them without opening the shop below", () => {
  const { b, s, shape, frames } = cases.get(11702);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  for (const mode of [close, { fine: false, mobile: true, dist: 320 }]) {
    const walls = frames.map((f) => trace(f, s, mode));
    assert.deepEqual(
      walls
        .filter((w) => w.panes.length)
        .map((w) => Math.round(w.drawn.bearing))
        .sort((a, b) => a - b),
      [211, 241, 272, 300, 335],
    );
    assert.equal(walls[0].panes.filter((q) => q[5] === 3).length, 1);
    const cuts = new Map();
    for (const { f, tris } of districtFrames(b, faces, s)) {
      const { drawn, boxes } = trace(f, s, mode);
      if (!drawn.recess) continue;
      if (f.base) assert.ok(boxes.some(([x, y, d, w, h]) => w > 38 && Math.abs(y + h + f.base - 30.87) < 0.001));
      for (const tri of tris) cuts.set(tri, drawn);
    }
    assert.equal(new Set(cuts.values()).size, 4);
    const kept = faces.slice();
    openPorch(kept, cuts);
    // Compare actual triangle areas below the cut, including the back
    // panel that extends much farther than the sign on the same plane.
    const area = (fs) =>
      fs.reduce(
        (sum, [[[a, b, c], [d, e, g], [h, i, j]]]) =>
          sum + Math.hypot((d - a) * (j - c) - (h - a) * (g - c), (e - b) * (j - c) - (i - b) * (g - c)) / 2,
        0,
      );
    const low = ([t]) => t.every((q) => q[2] < 24.03);
    assert.ok(area(faces.filter(low)) > 4000);
    assert.ok(Math.abs(area(kept.filter(low)) - area(faces.filter(low))) < 0.003);
    assert.ok(kept.every((q) => low(q) || q[0].every((p) => p[2] >= 32.609)));
    assert.ok(kept.some((q) => q[0].some((p) => p[2] > 46.98)));
    assert.deepEqual(faces, original);
  }
});

test("the two flights at 763 follow separate City stair polygons with a full landing over each grade", () => {
  const { s, frames, base, shape } = cases.get(12690);
  assert.ok(Math.abs(dimensions(shape).base - base) < 0.001);
  for (const [frame, x, w, depth, landing, top] of [
    [frames[0], 100.19, 5.33, 15.51, 6.91, 5.27],
    [frames.find((q) => Math.abs(q.w - 52.7) < 0.1), 38.96, 8.03, 13.78, 5.07, 4.63],
  ]) {
    const { boxes, panes } = trace(frame, s, close);
    const stairs = boxes.filter((q) => q[3] === w + 0.1 && q[4] === 0.12);
    const slab = boxes.find((q) => q[3] === w && q[5] === landing);
    const leaf = panes.find((q) => q[5] === 3 && Math.abs(q[0] - x) < 1.6);
    assert.ok(Math.abs(slab[1] + slab[4] - top) < 0.001 && leaf[1] > top);
    const foot = frame.rise(x, depth) + 0.357;
    assert.equal(stairs.length, 7);
    for (const [j, q] of stairs.entries()) {
      assert.ok(q[2] > landing && q[2] < depth);
      assert.ok(Math.abs(q[1] + q[4] - foot - ((j + 1) * (top - foot)) / 8) < 0.001);
    }
    const rails = boxes.filter((q) => q[8] === -Math.PI / 2);
    assert.equal(rails.length, 2);
    for (const [u, y, d, length, height, , , tilt] of rails) {
      assert.ok(Math.abs(u - x) < w / 2 && Math.abs(u - x) > w / 2 - 0.2);
      assert.ok(Math.abs(d - (Math.cos(tilt) * length) / 2 - landing) < 0.001);
      assert.ok(Math.abs(y - (Math.sin(tilt) * length) / 2 - top - 2.91) < 0.001);
      assert.ok(y + height + (Math.sin(tilt) * length) / 2 > foot + 2.9);
    }
  }
});

test("53 Smith keeps the lid of the projecting awning and opens the two east service bays", () => {
  const { s, frames, roof } = cases.get(12604);
  const soffit = roof.filter((t) => t.every((q) => Math.abs(q[2] - 12.096) < 0.02));
  assert.equal(soffit.length, 3);
  assert.equal(s.openRoof, undefined);
  for (const mode of [close, { fine: false, mobile: true, dist: 290 }]) {
    const [east, ...others] = frames.map((f) => trace(f, s, mode));
    assert.equal(Math.round(east.drawn.bearing), 99);
    assert.equal(others.filter((q) => q.drawn.omit).length, 4);
    assert.ok(others.filter((q) => q.drawn.omit).every((q) => q.drawn.w < 9 && Math.abs(q.drawn.h - 12.096) < 0.02));
    assert.equal(typeof east.drawn.recess, "function");
    const floors = east.forms.filter((q) => q[2] === 0x777674);
    assert.deepEqual(
      floors.map((q) => q[0][2][2]),
      [-17.2, -12.31],
    );
    assert.ok(east.panes.every(([x, , , w]) => x - w / 2 > 14.73 && x + w / 2 < 35.89));
    assert.ok(east.panes.some((q) => q[5] === 3 && q[0] > 25.76 && q[0] < 34.4));
  }
});

test("the sign at 679 Concord stands apart from the entry on the short diagonal", () => {
  const { s, frames } = cases.get(12229);
  const walls = frames.map((f) => trace(f, s, close));
  const door = walls.find((q) => q.drawn.w < 4);
  assert.equal(door.panes.filter((q) => q[5] === 3).length, 1);
  const sign = walls.find((q) => q.drawn.h < 9 && q.drawn.w > 20);
  assert.equal(sign.panes.length, 0);
  assert.equal(sign.boxes.filter((q) => q[3] === 5.18).length, 3);
  assert.ok(sign.forms.some(([path]) => path.some((q) => q[1] === 18.23)));
  const seams = walls[0].forms.filter((q) => q[2] === 0x788087);
  assert.equal(seams.length, 68);
  const at = roofAt(walls[0].drawn);
  for (const [path] of seams) for (const [x, y, z] of path) assert.ok(Math.abs(y - at(x, -z) - 0.118) < 0.001);
});

test("665 Concord seats both roof levels on the same survey datum in near and distant Illustrated blocks", () => {
  const { b, s, ordinary, frames, base, shape } = cases.get(12190);
  assert.ok(Math.abs(dimensions(shape).base - base) < 0.001);
  assert.ok(ordinary.base - base > 6.1 && ordinary.base - base < 6.3);
  assert.ok(Math.abs(frames[0].h + base - 26.07) < 0.02);
  assert.ok(Math.abs(dimensions(shape).h + base - 31.53) < 0.02);
  const rows = new Map([[12190, b]]);
  const [x, y] = b.box;
  for (const dist of [0, 1800]) {
    const distant = new Map();
    const near = districtSites([b], x - dist, y, false, hasModel, null, distant);
    const seats = districtSeats(near, distant, rows, () => ordinary);
    assert.equal(seats.get(b).base, base);
    assert.equal(seats.get(b).low, ordinary.low);
    assert.equal(seats.get(b).bottom, ordinary.bottom);
    assert.notEqual(seats.get(b), ordinary);
    assert.equal(near.has(12190), !dist);
    assert.equal(
      districtSeats(null, distant, rows, () => ordinary),
      undefined,
    );
    const moved = new Map([[12190, b.with(1, 27)]]);
    assert.equal(
      districtSeats(near, distant, moved, () => ordinary),
      undefined,
    );
  }
  assert.equal(districtSites([b], x, y, false, hasModel, null, null, false).size, 0);
  const reveal = trace(
    frames.find((f) => Math.abs(f.w - 16.53) < 0.05),
    s,
    close,
  );
  assert.equal(typeof reveal.drawn.recess, "function");
  assert.equal(reveal.panes.length, 2);
  assert.ok(reveal.panes.every((q) => q[2] < -1.2 && q[2] > -1.3));
});

test("701 Concord keeps 27 bays on the street, 23 toward parking and only one raised entrance", () => {
  const { frames, s } = cases.get(12231);
  for (const mode of [close, { fine: false, mobile: true, dist: 285 }]) {
    const front = trace(frames[0], s, mode);
    const parking = trace(
      frames.find((f) => f.bearing > 279 && f.bearing < 281 && !f.base),
      s,
      mode,
    );
    for (const [side, count] of [
      [front, 27],
      [parking, 23],
    ]) {
      const fins = side.boxes.filter((q) => q[3] === 0.295 || q[3] === 0.93);
      assert.equal(fins.length, count + 1);
      assert.equal(side.panes.filter((q) => q[1] === 17.22).length, 1);
      assert.equal(side.panes.filter((q) => q[5] === 3).length, side === front ? 2 : 0);
    }
    const hood = front.boxes.find((q) => q[5] === 6.26);
    assert.ok(Math.abs(hood[1] + hood[4] - 14.23) < 0.001);
    const treads = front.boxes.filter((q) => q[4] === 0.12 && q[3] > 15);
    assert.equal(treads.length, 4);
    assert.ok(treads.every((q) => q[2] > 3.55 && q[1] + q[4] < 3.13));
  }
});

test("155 Fawcett fits the ridge to one wing and retains the footprint of the flat City extrusion", () => {
  const { b, shape, frames: [f], s } = cases.get(16835);
  const before = structuredClone(b[3]), city = fallback(b);
  assert.equal(dimensions(city).h, b[1]);
  assert.ok(Math.abs(dimensions(shape).h - districtHeight(b)) < 0.01);
  const ring = b[3][0][0], polygon = [];
  for (let i = 0; i < ring.length; i += 2) polygon.push([ring[i]/10,ring[i+1]/10]);
  const area = points => Math.abs(points.reduce((sum,[x,y],i) => {
    const [u,v] = points[(i+1)%points.length];
    return sum + x*v - u*y;
  },0))/2;
  assert.ok(Math.abs(f.roof.reduce((sum,t) => sum + area(t),0) - area(polygon)) < 0.001);
  // Sample both sides of the valley where the pitched roof meets the
  // wall. The hall stays level even beside the higher part of the ridge.
  const at = roofAt(f);
  assert.ok(at(-42,85.6) < 18 && at(-42,165) < 19);
  assert.ok(at(-42,126.6) > 30.8 && at(-42,131) < 30);
  assert.equal(at(2,126.6), b[1]);
  assert.equal(at(-42,70), -Infinity);
  for (const changed of [
    b.with(0,"new"), b.with(4,0), b.with(1,b[1]+0.1), b.with(6,["matched"]),
    b.with(3,[[ring.with(21,ring[21]+1)]]),
  ]) assert.equal(s.fittedFallback(changed), undefined);
  assert.deepEqual(b[3],before);
});

test("the nine staggered lights stay on their individual pitches and the solar rows clear the roof boxes", () => {
  const { frames:[f], s } = cases.get(16835), at = roofAt(f);
  const { boxes, forms, panes } = trace(f,s,close);
  const lights = forms.filter(([, , color]) => color === 0x93a4a3);
  assert.equal(lights.length,9);
  for (const [face] of lights) {
    for (const [x,y,z] of face) {
      assert.ok(x < 0 && Math.abs(y-at(x,-z)-0.23) < 0.001);
    }
  }
  const groups = boxes.filter(a => a[6] === 0x9fa9ac);
  assert.equal(groups.length,36);
  const curbs = boxes.filter(a => a[6] === 0x777b78);
  assert.equal(curbs.length,5);
  for (const [x,,d,w,,l] of groups) {
    assert.ok(x - w/2 > 0 && coversRoof(f,x,d,w,l));
    for (const [u,,v,a,,b] of curbs)
      assert.ok(Math.abs(u-x) >= (a+w)/2 || Math.abs(v-d) >= (l+b)/2);
  }
  assert.equal(panes.filter(a => a[1] === 16.35).length,10);
  assert.equal(panes.filter(a => a[1] === 5.6).length,7);
  assert.equal(trace({...f,roof:[]},s,close).forms.length,0);
});

test("the lumber office has a two-sided stair at the raised door and four stacks on its own roof", () => {
  const { frames, s } = cases.get(12807);
  const porch = frames.find(f => Math.abs(f.w - 7.09) < 0.1);
  const { panes, boxes, forms } = trace(porch,s,close);
  assert.equal(panes.length,1);
  assert.equal(panes[0][5],3);
  const steps = boxes.filter(a => a[4] === 0.13 && a[5] === 4.23);
  assert.equal(steps.length,6);
  for (const side of [-1,1]) {
    const end = side > 0 ? porch.w : 0;
    const tops = steps.filter(a => side*(a[0]-end) > 0).map(a => a[1]+a[4]);
    const bottom = porch.rise(end+3.72*side,4.65)+0.39;
    for (const [i,h] of tops.entries())
      assert.ok(Math.abs(h - (2.64-(i+1)*(2.64-bottom)/4)) < 0.001);
    assert.equal(tops.length,3);
  }
  assert.equal(forms.length,5);
  assert.equal(trace(frames[0],s,close).columns.length,8);
  assert.equal(trace({...frames[0],roof:[]},s,close).columns.length,0);
});

test("100 Smith turns the ribbons onto two streets and keeps the loading reveal and office portal separate", () => {
  const { frames, s } = cases.get(12779);
  assert.equal(survey[12779][2].length,1);
  const face = width => trace(frames.find(f => Math.abs(f.w-width)<0.1),s,close);
  assert.equal(face(27.13).panes.length,2);
  assert.equal(face(55.32).panes.length,2);
  const port = face(16.32), drive = face(218.83);
  assert.equal(typeof port.drawn.recess,"function");
  assert.equal(typeof drive.drawn.recess,"function");
  assert.ok(port.panes.length === 3 && port.panes.every(a => a[2] < -1.5));
  assert.equal(drive.panes.length,1);
  assert.equal(drive.boxes.filter(a => a[6] === 0xd5d2c9).length,2);
  assert.ok(face(163.83).panes.length === 0, "party wall with 155 Fawcett");
});

test("the loading frame at 125 opens only the two complete matching roof panels and three yard faces", () => {
  const { b, shape, s } = cases.get(12682);
  const vertices = shape.vertices.slice();
  function layout() {
    const roof = [];
    const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, t => roof.push(t));
    const frames = districtFrames(b, faces, s);
    const side = frames.find(({ f }) => f.w > 200 && f.h < 19);
    return { faces, roof, frames, side };
  }
  const { roof, frames, side } = layout();
  const span = s.openRoof(frames, roof);
  assert.equal(span.length, 2);
  assert.ok(span.every(t => t.every(p => p[2] > 18.6 && p[2] < 20.3)));
  assert.equal(s.openRoof(frames.filter(o => o !== side), roof), undefined);
  assert.equal(s.openRoof(frames, roof.filter(t => t !== span[1])), undefined);
  assert.equal(s.openRoof(frames, [...roof, span[1]]), undefined);
  const shifted = structuredClone(roof);
  shifted[roof.indexOf(span[0])][0][2] += 0.16;
  assert.equal(s.openRoof(frames, shifted), undefined);
  for (const opts of [close, { mobile: true, fine: false, dist: 422 }]) {
    const { boxes, drawn } = trace(side.f, s, opts);
    assert.equal(drawn.recess, 24.46);
    const beams = boxes.filter(([,,, w,h,d]) => w > 23 && w < 24 && h === 0.61 && d === 0.37);
    assert.equal(beams.length, 21);
    for (let j = 1; j < beams.length; j++)
      assert.ok(Math.abs(beams[j-1][0] - beams[j][0] - 12.49) < 0.01);
    assert.equal(boxes.filter(([,,, w,h]) => h > 16 && w === 0.44).length, 11);
  }
  // Use the actual district drawing path with a distant phone camera.
  // Both ends must still open even if one would normally be culled.
  for (const complete of [false, true]) {
    const { faces, roof } = layout();
    const original = structuredClone(faces);
    const pending = new Map(roof.map(t => [t, 1]));
    const panels = s.openRoof(frames, roof);
    if (!complete) pending.delete(panels[0]);
    const layer = districtLayer({
      sites: new Map([[12682, s]]), group: new Group(), field: {}, mobile: true,
      x: b.box[0] - 410, y: b.box[1], near: [b],
    });
    const painted = layer.draw(b,faces,roof,pending);
    if (!complete) {
      assert.equal(painted, undefined);
      assert.deepEqual(faces, original);
      assert.equal(pending.size, roof.length - 1);
      continue;
    }
    assert.equal(painted, true);
    assert.equal(pending.size, roof.length - 2);
    assert.deepEqual(roof.filter(t => !pending.has(t)), panels);
    const { X,Y,u,v } = side.f;
    const depth = ([x,y]) => (y-Y)*u - (x-X)*v;
    assert.ok(faces.every(([tri]) => tri.every(pt => depth(pt) > 24.44)));
    assert.ok(faces.some(([tri]) => tri.every(pt => Math.abs(depth(pt) - 24.46) < 0.012)));
  }
  assert.deepEqual(shape.vertices, vertices);
});

test("the showroom, utility unit and painted twin gables keep three distinct sets of fittings", () => {
  const office = cases.get(12682);
  const walls = office.frames.map(f => trace(f, office.s, close));
  assert.equal(walls[0].panes.length, 4);
  assert.equal(walls.flatMap(r => r.panes).length, 14);
  const hoods = walls.filter(r => typeof r.drawn.recess === "number" && r.drawn.recess < 3);
  assert.equal(hoods.length, 2);
  for (const { boxes, drawn } of hoods) {
    const slab = boxes.find(([,,z,w]) => w === 6.05 && z < 0);
    const door = boxes.find(([,,z,w]) => w === 3.42 && z < -1.7);
    assert.ok(slab && door);
    assert.ok(Math.abs(slab[1] + slab[4] - door[1]) < 0.01);
    assert.ok(slab[2] + slab[5]/2 > door[2] + 2);
    const steps = boxes.filter(([,,,w]) => w === 4.34);
    const toe = steps.at(-1);
    const rise = toe[1] + toe[4] - drawn.rise(toe[0],toe[2]) - 0.356;
    assert.ok(rise > 0 && rise < 0.7, String(rise));
  }
  const unit = cases.get(15587);
  const caps = trace(unit.frames[0],unit.s,close).columns.filter(([,,,d]) => d === 1.58);
  assert.equal(caps.length, 3);
  const pair = cases.get(12729), front = pair.frames[0], at = roofAt(front);
  const { boxes, signs, forms } = trace(front, pair.s, close);
  assert.deepEqual(signs.map(a => a[5]), ["D12", "ALEWIFE"]);
  assert.equal(boxes.filter(([,,,w,h]) => w > 15 && h > 15 && h < 17).length, 4);
  const lights = forms.filter(([, , c, proj]) => proj === "plan" && (c === 0x909c9b || c === 0xd8dbd3));
  assert.equal(lights.length,39);
  for (const [path] of lights) for (const [x,y,d] of path) assert.ok(Math.abs(y - at(x,-d) - 0.23) < 0.01);
  assert.equal(trace(front, pair.s, { ...close, roof: [] }).forms.filter(q => q[3] === "plan").length, 0);
});

test("176 Fawcett opens six full bays only on the long east wall of the single-pitch shed", () => {
  const { b, shape, s } = cases.get(12911);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const source = structuredClone(faces);
  for (const distance of [close, { mobile: true, fine: false, dist: 290 }]) {
    for (const { f, tris } of districtFrames(b, faces, s)) {
      const { drawn, boxes } = trace(f, s, distance);
      if (Math.abs(f.bearing - 100) > 3) {
        assert.ok(!drawn.recess);
        continue;
      }
      const panels = tris.slice(), inner = { triangles: [] }, outer = { triangles: [] };
      openPorch(panels, new Map(tris.map(t => [t, drawn])));
      for (const [points] of panels) {
        const depths = points.map(([x,y]) => (y-f.Y)*f.u - (x-f.X)*f.v);
        const inset = depths[0] > 1;
        assert.ok(depths.every(d => Math.abs(d-(inset ? 15.8 : 0)) < 0.002));
        (inset ? inner : outer).triangles.push(points.map(([x,y,z]) => [(x-f.X)*f.u+(y-f.Y)*f.v,z]));
      }
      const pitch = f.w / 6;
      assert.ok(covers(outer, f.w/2, 18.45, f.w/2 - 0.02, 7.3));
      for (let i = 0; i < 6; i++) {
        const x = (i + 0.5) * pitch;
        assert.ok(covers(inner, x, 0.405, 9.998, 18));
        assert.ok(!covers(outer, x, 0.405, 9.99, 18));
        assert.ok(covers(outer, x - 11, 0.4, 0.93, 18));
        assert.ok(boxes.some(([u,y,z,w,h,d]) => Math.abs(x-u)+w/2<10 && y>0 && h>2 && z+d/2<0 && z-d/2>-15.8));
      }
    }
  }
  assert.deepEqual(faces, source);
  const rear = cases.get(12963);
  for (const f of rear.frames) assert.ok(!trace(f, rear.s, close).drawn.recess);
});

test("the shed across the drive has four wide doors and one narrow end bay on its west side", () => {
  const { b, shape, s } = cases.get(12890);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const frames = districtFrames(b, faces, s);
  for (const mode of [close, { mobile:true, fine:false, dist:280 }]) {
    const cut = frames.filter(({f}) => trace(f,s,mode).drawn.recess);
    assert.equal(cut.length, 1);
    const [{ f,tris }] = cut;
    assert.ok(Math.abs(f.bearing-280) < 1);
    const { drawn } = trace(f,s,mode), panels = tris.slice();
    openPorch(panels, new Map(tris.map(t => [t,drawn])));
    const planes = [0,1.68,13.85].map(depth => {
      const triangles = panels.filter(([points]) => points.every(([x,y]) =>
        Math.abs((y-f.Y)*f.u - (x-f.X)*f.v - depth) < 0.002))
        .map(([points]) => points.map(([x,y,z]) => [(x-f.X)*f.u + (y-f.Y)*f.v,z]));
      return { triangles };
    });
    assert.equal(planes.reduce((n,q) => n+q.triangles.length,0), panels.length);
    for (const [x,w,index] of [[11.2,19.7,1],[33.06,20.1,1],[56.54,19.98,2],[80.22,20,1],[99.14,14,2]]) {
      assert.ok(covers(planes[index],x,0.51,w/2,15.49));
      assert.ok(!covers(planes[0],x,0.51,w/2,15.49));
    }
    for (const x of [0.6,22,44.8,68,91.2,106.64]) assert.ok(covers(planes[0],x,0.51,0.22,16));
    assert.ok(covers(planes[0],f.w/2,16.33,f.w/2 - 0.02,3.4));
  }
});

test("the twelve paired roof panels behind the yard follow both slopes with no gap at the eaves", () => {
  const { frames: [f], s } = cases.get(12963);
  const height = roofAt(f);
  const tops = trace(f, s, close).forms.filter(([, , color]) => color === 0x969c96);
  assert.equal(tops.length, 12);
  const inside = new Set();
  for (const [path] of tops) {
    assert.equal(path.length, 4);
    const y = -path[0][2];
    inside.add(y < 31);
    for (const [x,h,z] of path) assert.ok(Math.abs(h - height(x, -z) - 0.23) < 0.01);
  }
  assert.equal(inside.size, 2);
  assert.equal(trace(f, s, { ...close, roof: [] }).forms.length, 0);
});

test("at 170 Fawcett the ducts stay on the curved shop and the threshold stays on the rear gable", () => {
  const { frames: [front], s } = cases.get(12864);
  const actual = trace(front, s, close);
  const missing = trace(front, s, { ...close, roof: [] });
  assert.ok(actual.forms.length > 100);
  assert.equal(missing.forms.length, 0);
  assert.equal(actual.columns.filter(([x,y,d,w]) => x === 34 && w === 3.15 && d < -50 && y > 19).length, 2);
  const yard = cases.get(12958);
  const { forms, boxes, signs } = trace(yard.frames[0], yard.s, close);
  const slab = boxes.find(([,,, w, , d]) => w > 30 && d === 3.64);
  const panel = boxes.find(([,,, w,h]) => w === 3.42 && h > 7);
  assert.ok(slab && panel);
  assert.ok(Math.abs(slab[1]+slab[4]-panel[1]) < 0.01);
  assert.ok(slab[0]-slab[3]/2 < panel[0]-panel[3]/2 && slab[0]+slab[3]/2 > panel[0]+panel[3]/2);
  assert.ok(signs.some(q => q[5] === "P ↑"));
  assert.equal(forms.filter(q => q[3] === "plan").length, 1);
});

test("the factory gable has four high lights clear of its lobby and 110 keeps its seven small openings", () => {
  const factory = cases.get(12960);
  const { panes, boxes, columns, drawn } = trace(factory.frames[0], factory.s, close);
  assert.equal(panes.filter(q => q[1] > 12).length, 4);
  assert.equal(panes.filter(q => q[5] === 3 && q[2] < -3).length, 2);
  assert.equal(panes.filter(q => q[2] < -3).length, 4);
  assert.equal(typeof drawn.recess, "function");
  assert.ok(boxes.every(q => q[5] > 0));
  assert.equal(columns.filter(([,,, d]) => d === 2.53).length, 2);
  const at = roofAt(factory.frames[0]);
  const legs = boxes.filter(([,,, w,, d]) => w === 0.26 && d === 0.31);
  assert.equal(legs.length, 4);
  for (const [x, y, z, , h] of legs) {
    assert.ok(y < at(x, -z) && y + h > at(x, -z));
    assert.ok(Math.abs(y + h - 19.33) < 0.01);
  }
  const rear = factory.frames.find(f => f.bearing > 350 && f.w > 55);
  assert.equal(trace(rear, factory.s, close).panes.length, 3);
  const shop = cases.get(12709);
  const wall = trace(shop.frames[0], shop.s, close);
  assert.equal(wall.panes.length, 7);
  assert.ok(wall.panes.every(([x, y, , w, h]) => x < 76 && y > 11 && w < 3 && h < 3));
  assert.deepEqual([...new Set(wall.signs.map(q => q[5]))], ["110", "LOVE", "HERE", "CAMBRIDGE", "BROUGHT YOU"]);
  for (const [x, , , w] of wall.signs.slice(1)) assert.ok(x - w / 2 > 88 && x + w / 2 < wall.drawn.w);
});

test("25 Smith keeps wire glass on the low bay and three shallow reveals on the taller bay", () => {
  const { frames, s } = cases.get(12322);
  const near = frames.map(f => trace(f, s, close));
  assert.equal(near.flatMap(t => t.panes).length, 4);
  const [tall, low] = near;
  assert.deepEqual(tall.panes.map(q => q[0]), [28.49,36.52,44.61]);
  assert.ok(tall.panes.every(([, y, z, , h]) => z < -0.3 && z > -0.45 && y > 5 && y + h < 12.56));
  assert.equal(low.panes.length, 1);
  assert.ok(low.panes[0][0] > 16 && low.panes[0][3] > 9 && low.panes[0][2] > 0);
  for (const wall of [low, tall]) assert.equal(typeof wall.drawn.recess, "function");
});

test("57 Smith sets the transom behind the dock and runs the ramp from the landing to grade", () => {
  const { frames, s } = cases.get(12676);
  for (const mode of [close, { fine: false, mobile: true, dist: 245 }]) {
    const walls = frames.map(f => trace(f,s,mode));
    const panes = walls.flatMap(wall => wall.panes);
    assert.equal(panes.length, 8);
    assert.equal(panes.filter(q => q[2] < 0).length, 1);
    const dock = walls.find(wall => wall.panes.some(q => q[2] < -9.6));
    const side = walls.find(wall => wall.panes.some(q => q[1] > 13));
    const top = dock.boxes.find(([,,, w, h, depth]) => w > 32 && h === 0.28 && depth > 10);
    const [x,y,z,w,h,depth,,angle] = side.boxes.find(q => q[5] > 4 && q[7] < 0);
    const run = w * Math.cos(angle) / 2, fall = -w * Math.sin(angle) / 2;
    assert.ok(Math.abs(x - run) < 0.001 && Math.abs(z - depth/2) < 0.001);
    assert.ok(Math.abs(y + h + fall - (top[1] + top[4])) < 0.001);
    assert.ok(Math.abs(y + h - fall - (side.drawn.rise(x + run, z) + 0.39)) < 0.001);
    assert.ok(Math.abs(side.drawn.X - dock.drawn.X - dock.drawn.w * dock.drawn.u) < 0.05);
    assert.ok(Math.abs(side.drawn.Y - dock.drawn.Y - dock.drawn.w * dock.drawn.v) < 0.05);
  }
});

test("77 Fawcett has one door beside the divided light and a clear floor for the whole open bay", () => {
  const { frames: [f], s } = cases.get(12471);
  assert.equal(survey[12471][2].length, 4);
  for (const mode of [close, { fine:false, mobile:true, dist:250 }]) {
    const { panes, forms, drawn } = trace(f,s,mode);
    assert.equal(typeof drawn.recess, "function");
    assert.equal(panes.filter(q => q[5] === 3).length, 1);
    assert.equal(panes.filter(q => q[0] > 80).length, 7);
    assert.equal(panes.filter(q => q[0] > 80 && q[1] < 6).length, 2);
    assert.equal(panes.filter(q => q[0] > 30 && q[0] < 55).length, 4);
    const floor = forms.find(q => q[2] === 0x777067)[0];
    assert.equal(floor.length, 4);
    for (const [x,y,d] of floor) {
      const gap = y - f.rise(x,d) - 0.356;
      assert.ok(gap >= 0.03 && gap < 0.08);
    }
    assert.ok(floor[0][2] >= 0 && floor[2][2] <= -18.6);
    assert.ok(floor[1][0] - floor[0][0] > 19.5);
    const slope = forms.filter(q => q[2] === 0x8e877a && q[3] === "plan");
    assert.equal(slope.length, 10);
    for (const [path] of slope) for (const [x,y,d] of path)
      if (d > 15) assert.ok(Math.abs(y - f.rise(x,d) - 0.39) < 0.001);
  }
});

test("130 Fawcett leaves the nine surveyed rows alone and supports two separate sloping arrays", () => {
  const { frames, s } = cases.get(12923);
  const f = frames[0];
  assert.equal(survey[12923][2].filter(q => q[0] === 0).length, 9);
  assert.equal(survey[12923][2].length, 13);
  for (const mode of [close, { fine:false, mobile:true, dist:250 }]) {
    const { forms, boxes } = trace(f,s,mode);
    const sheets = forms.filter(q => q[2] === 0x24354c);
    const legs = boxes.filter(q => q[3] === 0.59 && q[5] === 0.59);
    assert.equal(sheets.length, 2);
    assert.equal(legs.length, 14);
    const at = roofAt(f);
    for (const [i,[path]] of sheets.entries()) {
      const [[a,low,z],[b], [,high,v]] = path;
      assert.ok(a > f.w && v < z && high > low + 4);
      if (i) assert.ok(a > sheets[0][0][1][0]);
      // No overlap with the three low shop roofs, even at the back.
      for (const [x,,d] of path) assert.equal(at(x,-d), -Infinity);
      const inside = legs.filter(([x,,d]) => x > a && x < b && d < z && d > v);
      assert.equal(inside.length, i ? 6 : 8);
      for (const [x,y,d,,h] of inside) {
        assert.ok(y < f.rise(x,d));
        const level = low + (high - low) * (d - z) / (v - z);
        const beam = boxes.find(q => q[2] === d && q[3] > b - a - 1 && q[4] === 0.58);
        assert.ok(beam && y + h > beam[1] && y + h < beam[1] + beam[4]);
        assert.ok(level - beam[1] < 1.37 && level - beam[1] > 1.35);
      }
    }
    const caps = forms.filter(q => q[2] === 0x718595);
    assert.equal(caps.length, 19);
    for (const [path] of caps) for (const [x,h,d] of path)
      assert.ok(Math.abs(h - at(x,-d) - 0.23) < 0.001 && -d > 68);
  }
  const without = trace(f,s,{ ...close,roof:[] });
  assert.ok(!without.forms.some(q => q[2] === 0x718595));
  assert.equal(frames.filter(w => trace(w,s,close).drawn.recess).length, 2);
});

test("187 Webster keeps the two low lights outside the screened entry", () => {
  const {
    b,
    s,
    frames: [f, ...sides],
  } = cases.get(663);
  assert.equal(b[0], "418-25");
  assert.equal(districtStudy(b, false), undefined);
  for (const mode of [close, { fine: false, mobile: true, dist: 112 }]) {
    const { drawn, panes, boxes, signs, aprons } = trace(f, s, mode);
    assert.equal(panes.length, 7);
    assert.equal(panes.filter(([, y]) => y < 1.1).length, 2);
    assert.equal(panes.filter(([, , z]) => z < -3.7).length, 2);
    assert.equal(panes.filter((a) => a[7] === Math.PI / 2).length, 1);
    assert.deepEqual(
      signs.map((a) => a[5]),
      mode.fine ? ["187"] : [],
    );
    assert.ok(boxes.some(([x, , z, , , depth]) => x === 10.875 && z < 0 && depth >= 4));
    // Test the actual top, side walls and the back of the recess.
    const walls = f.triangles.flatMap((triangle) =>
      drawn.recess([triangle.map(([x, y]) => [f.X + x * f.u, f.Y + x * f.v, y]), null, { nx: f.v, ny: -f.u }]),
    );
    const layers = (x, y) =>
      walls.flatMap(([tri]) => {
        const points = tri.map(([X, Y, z]) => [(X - f.X) * f.u + (Y - f.Y) * f.v, z]);
        const clipped = clip(points, x - 0.035, x + 0.035, y - 0.036, y + 0.036);
        if (clipped.length < 3) return [];
        const [X, Y] = tri[0];
        return [Math.round(((X - f.X) * f.v - (Y - f.Y) * f.u) * 100) || 0];
      });
    assert.deepEqual([...new Set(layers(10.7, 4.94))], [-403]);
    for (const a of [
      [10.7, 8.85],
      [6.9, 4],
      [14.75, 4],
    ])
      assert.deepEqual([...new Set(layers(...a))], [0]);
    const [[path]] = aprons;
    for (const [u, d] of path.slice(-2)) assert.ok(Math.abs(d - (12.9 - ((u - 1.3) * 13.6) / 19.6)) < 0.07);
    for (const side of sides) {
      const { panes } = trace(side, s, mode);
      if (Math.abs(side.bearing - 203.46) > 0.15) assert.equal(panes.length, 0);
      else {
        assert.equal(panes.length, 1);
        assert.ok(panes[0][0] < 4 && panes[0][1] > 3.6);
      }
    }
  }
});

test("the court link faces the carriage house and can rejoin Massachusetts Avenue", () => {
  const { b, s, shape, nav, courtWalls, frames } = cases.get(2874);
  assert.equal(b[0], "62-5");
  assert.equal(districtStudy(b, false), undefined);
  const [x, y, e, n] = s.courtView;
  assert.equal(courtWalls.inside(x, y), false);
  assert.ok(b[3].some((rings) => insidePolygon(rings, e * 10, n * 10)));
  const road = nav.sample(nav.nearest(x, y, { dx: e - x, dy: n - y }));
  assert.equal(road.name, "Massachusetts Ave");
  let foot = [x, y];
  for (let i = 0; i < 12 && foot; i++) foot = rejoin(courtWalls, foot, road, 12).foot;
  assert.equal(foot, null);
  const original = shape.vertices.slice(),
    size = dimensions(shape);
  const display = s.displayShape(shape, size);
  assert.notEqual(display.vertices, shape.vertices);
  assert.deepEqual(shape.vertices, original);
  assert.deepEqual(openEdges(display), openEdges(shape));
  const changed = { ...shape, vertices: original.slice() };
  changed.vertices[2] += 0.5;
  assert.equal(s.displayShape(changed, size), changed);
  const loft = frames.find((f) => Math.abs(f.base - 11.237) < 0.01);
  assert.ok(loft && Math.abs(loft.w - 10.447) < 0.01);
  for (const mode of [close, { fine: false, mobile: true, dist: 133 }]) {
    const { panes, boxes, forms, aprons } = trace(frames[0], s, mode);
    assert.equal(panes.length, 3);
    assert.equal(aprons.length, 1);
    assert.ok(boxes.some(([x, y, , w, h]) => Math.abs(x - 13.99) < 0.01 && y < 0.65 && w > 3 && h > 8));
    const cap = forms.filter(([, , color]) => color === 0x155858 || color === 0x185c5b);
    assert.equal(cap.length, mode.fine ? 16 : 8);
    for (const [path] of cap)
      for (const [a, h, d] of path)
        assert.ok(Math.abs(h - (11.902 - 0.502 * Math.hypot(a - 13.93, d - 0.16))) < 0.01);
    const upper = trace(loft, s, mode);
    assert.equal(upper.panes.length, 2);
    assert.ok(upper.columns.length >= 11);
    assert.ok(upper.panes.every(([a, h]) => h > 2 && (a < 2 || a > 8)));
  }
});

test("10 Warren keeps both entry planes under the two upper bays on 373-14", () => {
  const { b, s, shape, frames } = cases.get(6850);
  assert.equal(b[0], "373-14");
  assert.equal(s.address, "10 Warren St");
  assert.equal(districtStudy(b, false), undefined);
  const original = shape.vertices.slice(),
    size = dimensions(shape);
  const drawn = s.displayShape(shape, size);
  assert.notEqual(drawn.vertices, shape.vertices);
  assert.deepEqual(shape.vertices, original);
  assert.deepEqual(openEdges(drawn), openEdges(shape));
  const changed = { ...shape, vertices: original.slice() };
  changed.vertices[5] += 0.6;
  assert.equal(s.displayShape(changed, size), changed);
  for (const mode of [close, { fine: false, mobile: true, dist: 113 }]) {
    const traced = frames.map((f) => trace(f, s, mode));
    const windows = traced.flatMap((t) => t.panes);
    assert.equal(windows.length, 13);
    assert.equal(traced.filter((t) => t.panes.length).length, 6);
    assert.deepEqual(
      traced.filter((t) => t.drawn.base > 12 && t.panes.length).map((t) => t.panes.length),
      [2, 2],
    );
    assert.deepEqual(
      traced.flatMap((t) => t.signs),
      [],
    );
    const entries = traced.flatMap(({ panes, drawn, boxes, aprons }) =>
      panes
        .filter((a) => a[5] === 3)
        .map(([x, y, z]) => {
          assert.equal(drawn.base, 0);
          assert.ok(drawn.recess);
          const [[walk]] = aprons;
          const offset = drawn.front ? 0 : frames[0].w;
          for (const [u, d] of walk.slice(0, 2)) {
            assert.ok(d < z && d > z - 0.31);
            assert.ok(u < 0.03 || u > drawn.w - 0.03);
          }
          for (const [u, d] of walk.slice(-2)) {
            const edge = -0.8246 - (offset + u) * 0.024425;
            assert.ok(d > edge && d - edge < 0.05);
          }
          assert.ok(
            boxes.some(
              ([a, b, d, w, h, depth]) =>
                a === x && w >= 3.5 && b + h < y && d + depth / 2 > 0 && d - depth / 2 < z,
            ),
          );
          return z;
        }),
    );
    assert.equal(entries.length, 2);
    assert.ok(Math.abs(entries[0] + 1.102) < 0.001 && Math.abs(entries[1] + 2.149) < 0.001);
    const stacks = traced[0].boxes.filter((box) => box[6] === 0x825542);
    assert.equal(stacks.length, 2);
    const at = roofAt(frames[0]);
    for (const [x, y, z, w, h, d] of stacks)
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const base = at(x + (i * w) / 2, -z + (j * d) / 2);
          assert.ok(y < base && y + h > base + 3, String(base));
        }
  }
});

test("the Norfolk, Windsor, O’Brien and Industrial Park roof copies follow the scan on their own solids", () => {
  for (const [id, name, checks] of [
    [
      717,
      "413-1",
      [
        [6, 13, 30.28],
        [16, 12, 33.69],
        [38, 18, 11.04],
      ],
    ],
    [
      6496,
      "999-3488",
      [
        [0.1, 0.1, 18.41],
        [15, 26.1, 28.73],
        [45.14, 21.98, 37.68],
        [24.72, 7.35, 35.81],
      ],
    ],
    [
      725,
      "385-53",
      [
        [14, 0.1, 16.08],
        [14, 8.71, 16.93],
        [14, 24, 15.51],
      ],
    ],
    [
      777,
      "406-13",
      [
        [0.1, 5, 7.58],
        [3.46, 5, 10.07],
        [10.57, 5, 7.44],
      ],
    ],
    [
      6063,
      "999-3477",
      [
        [1, 1, 8.35],
        [5, 20, 8.35],
      ],
    ],
  ]) {
    const {
      b,
      s,
      frames: [f],
      shape,
      roof,
    } = cases.get(id);
    assert.equal(b[0], name);
    assert.equal(districtStudy(b, false), undefined);
    const saved = structuredClone(shape),
      size = dimensions(shape);
    const display = s.displayShape(shape, size);
    assert.notEqual(display.vertices, shape.vertices);
    assert.deepEqual(shape, saved);
    assert.deepEqual(openEdges(display), openEdges(shape));
    const at = roofAt({ ...f, roof });
    for (const [x, y, z] of checks) assert.ok(Math.abs(at(x, y) - z) < 0.029, name + " roof at " + x + ", " + y);
    saved.vertices[0] += 0.25;
    assert.equal(s.displayShape(saved, size), saved);
  }
});

test("the industrial courts and the sidewalk opposite 186 lead back to a street", () => {
  for (const [row, name, place, steps = 10] of [
    [725, "Norfolk St", "parking"],
    [777, "Monsignor OBrien Hwy", "walks"],
    [717, "Education St", "parking", 48],
    [6415, "Education St", "parking", 54],
    [6496, "Education St", "parking", 47],
  ]) {
    const site = cases.get(row);
    const { b, s, courtWalls, nav } = site;
    const [x, y, e, n] = s.courtView;
    assert.ok(!s.streetView && !courtWalls.inside(x, y));
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1])
        assert.ok(site[place].some((r) => insidePolygon(r, 10 * (x + dx), 10 * (y + dy))));
    assert.ok(b[3].some((r) => insidePolygon(r, e * 10, n * 10)));
    const road = nav.sample(nav.nearest(x, y, { dx: e - x, dy: n - y }));
    assert.equal(road.name, name);
    let foot = [x, y];
    for (let i = 0; foot && i < steps; i++) {
      const step = rejoin(courtWalls, foot, road, 12);
      assert.ok(!step.blocked);
      foot = step.foot;
    }
    assert.equal(foot, null);
  }
});

test("the five loading bays share a raised dock with a right-hand return stair on Norfolk", () => {
  const {
    s,
    frames: [f],
  } = cases.get(725);
  for (const mode of [close, { fine: false, mobile: true, dist: 195 }]) {
    const { drawn, boxes, panes } = trace(f, s, mode);
    assert.equal(panes.length, 0);
    assert.equal(typeof drawn.recess, "function");
    const backs = boxes.filter(([, , d, w, h]) => d < -2 && w > 6 && h > 6);
    assert.equal(backs.length, 5);
    assert.ok(
      backs.every(
        ([x, y, , w, h], i) =>
          x - w / 2 > 9 &&
          x + w / 2 < 48 &&
          y < 4.195 &&
          y + h > 11 &&
          (!i || x - w / 2 > backs[i - 1][0] + backs[i - 1][3] / 2),
      ),
    );
    assert.equal(
      boxes.filter(([, y, d, , , depth, , turn]) => y > 10 && d < 0.1 && depth > 0.5 && turn).length,
      10,
    );
    const treads = boxes.filter(([, , d, w, h, r]) => d > 2.9 && w < 1.21 && h > 0.2 && r > 4);
    assert.equal(treads.length, 7);
    let level = f.rise(33.159, 2.968) + 0.39;
    for (const [x, y, , w, h] of treads) {
      const next = y + h + (mode.fine ? 0.117 : 0);
      assert.ok(x - w / 2 > 33 && x + w / 2 < 41.5 && next - level > 0.44 && next - level < 0.64);
      level = next;
    }
    const top = boxes.find(([x, , , w, , d]) => x > 44 && w > 6 && d > 4);
    assert.ok(top && Math.abs(top[1] + top[4] - level) < 0.001);
  }
});
test("186 keeps one dark door, a numbered plate and the twin lamps clear of the shortened wall", () => {
  const {
    s,
    frames: [f],
  } = cases.get(777);
  assert.equal(s.address, "186 Monsignor Obrien Hwy");
  const { path, id, kind } = gates.find((g) => g.row === 777);
  const [cut] = gateOpenings(new Map([[777, s]]), gates)(id, kind, path);
  const end = (run) => (run.at(-2) / 10 - f.X) * f.u + (run.at(-1) / 10 - f.Y) * f.v;
  for (const mode of [close, { fine: false, mobile: true, dist: 104 }]) {
    const { panes, boxes, signs, aprons } = trace(f, s, mode);
    assert.equal(panes.length, 1);
    const [[x, y, , w, h, kind]] = panes;
    assert.ok(w > 2.4 && w < 2.55 && h > 5.2 && y + h < 6.42 && kind === 3);
    assert.ok(end(path) < x - w / 2 && end(cut) > x + w / 2 + 0.95);
    assert.equal(signs[0][5], "186");
    assert.ok(aprons[0][0].some(([u, d]) => u > x + w / 2 && d > 1.31));
    const post = boxes.find(([, , , w, h]) => h > 14 && w < 0.5);
    assert.ok(post && post[0] > end(cut) && Math.abs(post[1] + post[4] - 14.98) < 0.01);
    assert.equal(boxes.filter(([, y, , , h, , , angle]) => angle && y > 13 && h > 0.52).length, 2);
  }
});

test("the Lincoln overhead door stays beside the two gate leaves on the Windsor lot", () => {
  const {
    s,
    frames: [f],
  } = cases.get(6063);
  assert.ok(Math.abs(f.bearing - 21.89) < 0.05);
  for (const mode of [close, { fine: false, mobile: true, dist: 116 }]) {
    const { panes, boxes, aprons, drawn } = trace(f, s, mode);
    assert.equal(panes.length, 0);
    assert.equal(typeof drawn.recess, "function");
    const door = boxes.find(([, , d, w, h]) => d < -0.4 && w > 7.95 && h > 7);
    assert.ok(door && door[0] - door[3] / 2 > 2 && door[0] + door[3] / 2 < 10.4);
    const cells = boxes.filter(([, , d, w, h]) => d === -0.337 && w > 1 && h > 1);
    assert.equal(cells.length, mode.fine ? 16 : 0);
    const leaves = boxes.filter(([, y, d, w, h]) => d > 5 && w > 4 && w < 5.3 && y < 1 && h < 0.12);
    assert.equal(leaves.length, 2);
    assert.ok(leaves[0][0] + leaves[0][3] / 2 < leaves[1][0] - leaves[1][3] / 2);
    assert.ok(leaves[1][0] + leaves[1][3] / 2 < door[0] - door[3] / 2 - 1);
    assert.ok(aprons[0][0].some(([x, d]) => x > 10.3 && d > 6.25));
  }
});

test("the plant office keeps both doors on their landings with only the five upper lights sloped", () => {
  const {
    frames: [f],
    s,
    neighbors,
  } = cases.get(717);
  assert.ok(neighbors.some(({ row }) => row === 6338));
  for (const mode of [close, { fine: false, mobile: true, dist: 146 }]) {
    const { panes, boxes, aprons } = trace(f, s, mode);
    const inclined = panes.filter((q) => q[8]);
    assert.equal(panes.length, 11);
    assert.equal(inclined.length, 5);
    for (const [x, y, d, w, h, , , , lean] of inclined) {
      assert.ok(x - w / 2 > 6 && x + w / 2 < f.w);
      assert.ok(y > 22 && h > 3.5 && d < 0.25 && d + lean > 1.85);
      assert.ok(
        boxes.some(
          ([, z, a, b, , depth]) => b > 24 && Math.abs(z - y - h) < 0.02 && a + depth / 2 > d + lean - 0.02,
        ),
      );
    }
    assert.deepEqual(
      panes.filter((q) => q[5] === 3).map((q) => +(q[1] - 3.107).toFixed(3)),
      [19.42, 9.105],
    );
    const treads = boxes.filter((q) => q[4] === 0.129);
    assert.equal(treads.length, 31);
    // Check the ends in the front frame. The side axis reverses the depth.
    const braces = boxes.filter((q) => q[8] === Math.PI / 2 && (q[4] === 0.177 || q[4] === 0.143));
    assert.equal(braces.length, 3);
    for (const [x, y, d, w, h, , , angle] of braces) {
      const end = (t) => [d - t * w * Math.cos(angle), y + h / 2 + t * w * Math.sin(angle)];
      const [foot, low] = end(-0.5);
      const [tip, high] = end(0.5);
      assert.ok(
        boxes.some(
          ([u, v, z, length, height, depth]) =>
            height === 0.41 &&
            Math.abs(x - u) <= length / 2 &&
            Math.abs(tip - z) <= depth / 2 &&
            high >= v &&
            high <= v + height,
        ),
        "brace meets the underside of the landing",
      );
      if (low < 8) {
        assert.ok(
          boxes.some(
            ([u, v, z, , height]) => Math.abs(u - x) < 0.005 && Math.abs(foot - z) < 0.005 && v < low && v + height >= low,
          ),
          "lower brace starts on its post",
        );
      } else assert.ok(Math.abs(foot) < 0.05, "balcony brace starts on the wall");
    }
    for (const [first, count, level] of [
      [0, 14, 9.105],
      [14, 17, 19.882],
    ]) {
      const flight = treads.slice(first, first + count);
      assert.ok(flight.every((q, i) => !i || (q[1] > flight[i - 1][1] && q[1] - flight[i - 1][1] < 0.72)));
      assert.ok(Math.abs(flight.at(-1)[1] + 0.129 - level) < 0.001);
    }
    assert.equal(aprons.length, 1);
  }
});

test("two flues stay over the 118R gable and three high windows stop clear of the louver", () => {
  const {
    frames: [f],
    s,
    roof,
  } = cases.get(6496);
  const at = roofAt({ ...f, roof });
  for (const mode of [close, { fine: false, mobile: true, dist: 157 }]) {
    const { panes, columns, boxes } = trace(f, s, mode);
    assert.equal(panes.length, 3);
    assert.ok(panes.every((q) => q[1] > 10 && (q[0] + q[3] / 2 < 21.2 || q[0] - q[3] / 2 > 28)));
    assert.equal(boxes.filter((q) => q[0] === 24.545 && q[4] === 0.143).length, 11);
    const rims = columns.filter((q) => q[1] > 35 && q[4] === 0.048);
    assert.equal(rims.length, 2);
    for (const [x, h, d] of rims) assert.ok(Math.abs(h - at(x, -d) - 0.025) < 0.001);
    const fans = columns.filter((q) => q[3] === 3.054);
    assert.equal(fans.length, 6);
    assert.ok(fans.every(([x, , d]) => x > f.w && d < -7 && d > -20));
  }
});

test("the two painted elevations and monitor use just the single unmeshed plant ring", () => {
  const { b, s, shape, frames, roof } = cases.get(6415);
  const ring = b[3][0][0],
    before = structuredClone(b[3]);
  const points = [];
  for (let i = 0; i < ring.length; i += 2) points.push([ring[i] / 10, ring[i + 1] / 10]);
  const area = (poly) =>
    Math.abs(
      poly.reduce((sum, [x, y], i) => {
        const [u, v] = poly[(i + 1) % poly.length];
        return sum + x * v - y * u;
      }, 0),
    ) / 2;
  assert.ok(Math.abs(area(points) - roof.reduce((sum, t) => sum + area(t), 0)) < 0.001);
  assert.equal(dimensions(fallback(b)).h, 98.9);
  assert.equal(dimensions(shape).h, districtHeight(b));
  const at = roofAt(frames[0]);
  assert.ok(at(-11, 7) > 45 && at(-11, 7) < 46);
  assert.ok(at(12.92, 3) > 95.9 && at(12.92, 3) < 96.1);
  assert.ok(at(12.92, 18) > 99.27 && at(12.92, 18) < 99.3);
  assert.ok(at(35, 16) > 79 && at(35, 16) < 81);
  assert.equal(at(35, 3), -Infinity);
  const signed = frames.filter((f) => trace(f, s, close).signs.some((q) => q[5] === "BOSTON"));
  assert.equal(signed.length, 2);
  assert.ok(signed[0].front && Math.abs(signed[1].bearing - 43.11) < 0.05);
  for (const f of signed) {
    const { signs } = trace(f, s, close);
    assert.equal(signs.length, 8);
    assert.ok(signs.every(([, z, , , h, label]) => z + h / 2 + f.base > 55 && !/\d/.test(label)));
  }
  for (const changed of [
    b.with(0, "new"),
    b.with(4, 717),
    b.with(1, 99.29),
    b.with(6, ["matched"]),
    b.with(3, [[ring.with(9, ring[9] + 1)]]),
  ])
    assert.equal(s.fittedFallback(changed), undefined);
  assert.deepEqual(b[3], before);
});

// Across the Mass Ave gable, one triangle belongs to two runs and the
// 1.92 ft strip over the low parapet is too narrow to get its own run.
// Project the original faces once each. A parallel wall cannot back glass.
function massGableWall(f, faces) {
  const triangles = faces
    .map(([tri]) => tri)
    .filter((tri) => tri.every(([x, y]) => Math.abs((x - f.X) * f.v - (y - f.Y) * f.u) < 0.012))
    .map((tri) => tri.map(([x, y, h]) => [(x - f.X) * f.u + (y - f.Y) * f.v, h - f.base]));
  assert.equal(triangles.length, 15);
  return { triangles };
}

// Measure below the glass to the top of the actual supporting slab.
// The inset shop doors have different lower panels and recess depths.
function checkMassThreshold(f, gable, boxes, [x, y, z, , h], half) {
  const [top, clearance, run] = f.front
    ? x < 20
      ? [0.418, 0.622, 2]
      : [0.334, 1.652, 0.89]
    : gable
      ? [24.412, 0.659, 2]
      : [2.65, 2.106, 2];
  assert.ok(Math.abs(y - top - clearance) < 0.004);
  assert.ok(
    boxes.some(
      ([a, b, d, width, height, depth, , tilt, angle]) =>
        !tilt &&
        !angle &&
        Math.abs(b + height - top) < 0.004 &&
        height > 0.3 &&
        width / 2 >= Math.abs(a - x) + half + 0.19 &&
        d - depth / 2 <= z &&
        d + depth / 2 >= z + run,
    ),
  );
  assert.ok(
    boxes.some(
      ([a, b, d, width, height]) =>
        Math.abs(a - x) < 0.01 && Math.abs(b - top) < 0.04 && width > 2.9 && d < z && height >= y + h - b,
    ),
  );
}

test("the three address points on 539-7 share a shop roof, a hipped porch and three different ridges", () => {
  const { b, frames, s, shape } = cases.get(5134);
  assert.equal(districtStudy(b, false), undefined);
  const original = structuredClone(shape);
  const display = s.displayShape(shape, dimensions(shape));
  assert.notEqual(display, shape);
  assert.deepEqual(shape, original);
  assert.deepEqual(openEdges(display), openEdges(shape));
  const drift = structuredClone(shape);
  drift.vertices[0] += 0.11;
  assert.equal(s.displayShape(drift, dimensions(drift)), drift);
  const roof = roofAt(frames[0]);
  for (const [x, y, top] of [
    [19, 4, 13.81],
    [40, 25, 12.63],
    [36.8, 43, 37.35],
    [36.64, 83, 29.1],
    [36.85, 107, 18.43],
  ]) {
    assert.ok(Math.abs(roof(x, y) - top) < 0.16, [x, y, roof(x, y)]);
  }
  assert.ok(Math.abs(roof(33.5, 5) - 17.59) < 0.001);
  assert.ok(Math.abs(roof(33.5, 8) - 14.98) < 0.001);
  for (const mode of [close, { fine: false, mobile: true, dist: 335 }]) {
    const [shop, house, porch] = frames.map((f) => trace(f, s, mode));
    assert.equal(shop.drawn.kind, "painted brick");
    assert.equal(shop.panes.length, 9);
    assert.equal(house.panes.length, 7);
    assert.equal(porch.panes.length, 3);
    assert.equal(shop.panes.filter((q) => Math.abs(q[7]) === Math.PI / 2).length, 2);
    assert.equal(shop.forms.filter((q) => q[2] === 0xd8d7cb && q[3] === "plan").length, 5);
    const bands = shop.forms.filter((q) => q[3] === "wall");
    assert.equal(bands.length, 3);
    for (const [band] of bands) {
      assert.deepEqual(
        band.map(([x]) => x),
        [0, shop.drawn.w, shop.drawn.w, 0],
      );
      assert.ok(band.every(([, , z]) => z > 0.1 && z < 0.2));
    }
    assert.equal(shop.aprons.length, 1);
    assert.equal(porch.aprons.length, 1);
    if (mode.fine)
      assert.deepEqual(
        shop.signs.map((q) => q[5]),
        ["896", "896A"],
      );
    for (const [x, depth] of [
      [10.57, 3.43],
      [23.71, 1.32],
    ]) {
      const f = shop.drawn;
      const point = (a, h) => [f.X + a * f.u, f.Y + a * f.v, h];
      // Both the lintel and the ends of the wall must remain flush.
      for (const [a, h, d] of [
        [x, 1, depth],
        [x, 11, 0],
        [x - 3, 2, 0],
        [x + 3, 2, 0],
      ]) {
        const tri = [point(a - 0.01, h), point(a + 0.01, h), point(a, h + 0.02)];
        const cut = f.recess([tri, null, { nx: f.v, ny: -f.u }]);
        assert.equal(cut.length, 1);
        for (const [u, v] of cut[0][0]) assert.ok(Math.abs((u - f.X) * f.v - (v - f.Y) * f.u + d) < 1e-6);
      }
    }
    const walk = porch.aprons[0][0];
    assert.ok(walk[2][1] > 22.85 && walk[3][1] > 23.1);
    const stairs = porch.boxes.filter((q) => q[4] === 0.12 && q[3] > 4).sort((a, b) => b[2] - a[2]);
    assert.equal(stairs.length, 4);
    let top = porch.drawn.rise(5.816, 6.49) + 0.357;
    for (const step of stairs) {
      const next = step[1] + step[4];
      assert.ok(next - top > 0.52 && next - top < 0.74);
      top = next;
    }
    assert.ok(2.65 - top > 0.52 && 2.65 - top < 0.74);
  }
});

test("Western and Hews leaves the corner open below the red awning with two distinct lobbies to the west", () => {
  const { frames, s, b, lot } = cases.get(4727);
  assert.equal(b[0], "609-18");
  assert.equal(s.address, "317 Western Ave");
  assert.equal(lot[0], "323 Western Ave");
  const section = (f, x, y) => [
    [[x, y], [x + 0.1, y], [x, y + 0.1]].map(([t, h]) => [f.X + t * f.u, f.Y + t * f.v, h]),
    null, { nx: f.v, ny: -f.u },
  ];
  for (const mode of [close, { mobile: true, fine: false, dist: 330 }]) {
    const { panes, drawn: f, aprons } = trace(frames[0], s, mode);
    const { drawn: side, panes: grille } = trace(frames[1], s, mode);
    assert.equal(grille.length, 1);
    assert.equal(panes.length, 14);
    assert.equal(aprons.length, 2);
    const door = panes.find(p => p[5] === 3 && p[7]);
    assert.ok(door[2] < -1.4 && Math.abs(door[7] - Math.PI * 35.23 / 180) < 1e-6);
    for (const [wall, x] of [[f, f.w - 1], [side, 1]]) {
      assert.equal(wall.recess(section(wall, x, 4)).length, 0);
      assert.equal(wall.recess(section(wall, x, 11)).length, 1);
    }
    for (const [x, expected] of [[20.45, 2.01], [33.68, 3.52]]) {
      const [[[a]]] = f.recess(section(f, x, 4));
      assert.ok(Math.abs((a[1] - f.Y) * f.u - (a[0] - f.X) * f.v - expected) < 1e-5);
    }
  }
});

test("The two sides of Dodge keep the angled entry opposite the gable and the downpipe clear of three high lights", () => {
  const shop = cases.get(4732), gable = cases.get(4744);
  for (const mode of [close, { mobile: true, dist: 320, fine: false }]) {
    const corner = shop.frames.find(f => Math.abs(f.w - 9.78) < 0.02);
    const { panes } = trace(corner, shop.s, mode);
    assert.equal(panes.length, 4);
    assert.equal(panes.filter(p => p[5] === 3).length, 1);
    for (const [x, , z, w, , , , angle] of panes) {
      assert.ok(z < -1 && Math.abs(z) > Math.abs(Math.sin(angle) * w / 2));
      assert.ok(x < 5.43 ? angle > 0 : angle < 0);
    }
    const side = gable.frames.find(f => Math.abs(f.bearing - 269.01) < 0.14 && f.w > 24);
    const lights = trace(side, gable.s, mode);
    assert.equal(lights.panes.length, 3);
    const [pipe] = lights.boxes.filter(b => b[4] > 14);
    for (const [x, y, , w] of lights.panes) {
      assert.ok(y > 7 && Math.abs(x - pipe[0]) > (w + pipe[3]) / 2 + 0.2);
    }
    assert.equal(trace(gable.frames[0], gable.s, mode).panes.length, 2);
  }
});

test("The Putnam café has glazed returns, a clear landing and four openings above the fabric", () => {
  const { frames: [f], s } = cases.get(5263);
  for (const mode of [close, { mobile: true, fine: false, dist: 250 }]) {
    const { panes, boxes, aprons } = trace(f, s, mode);
    assert.equal(panes.filter(p => p[1] > 14).length, 4);
    const returns = panes.filter(p => Math.abs(p[7]) === Math.PI / 2);
    assert.deepEqual(returns.map(p => p[7]), [Math.PI / 2, -Math.PI / 2]);
    const door = panes.find(p => p[5] === 3);
    const [x, y, z, width] = boxes.find(b => b[3] > 8 && b[2] < 0 && b[5] === 3.95);
    for (const p of returns) assert.ok(p[2] < 0 && Math.abs(p[0] - x) < width / 2);
    for (const u of [x - width / 2, x + width / 2]) for (const d of [z - 1.975, z + 1.975]) {
      const clearance = y + 0.737 - f.rise(u, d);
      assert.ok(clearance > 0.36 && clearance < 0.72);
    }
    assert.ok(door[2] < -3 && Math.abs(door[1] - 0.53 - y - 0.735) < 0.001);
    assert.ok(aprons[0][0].some(([, d]) => d > 2));
  }
});

test("The 2021 Western and Putnam slopes retain every plan vertex, triangle and ground level", () => {
  for (const [row, count] of [[4727, 8], [5263, 12]]) {
    const { s, shape } = cases.get(row), original = structuredClone(shape);
    const size = dimensions(shape), display = s.displayShape(shape, size);
    assert.notEqual(display, shape);
    assert.deepEqual(shape, original);
    assert.equal(display.index, shape.index);
    const changed = Array.from(display.vertices.keys()).filter(i => display.vertices[i] !== original.vertices[i]);
    assert.equal(changed.length, count);
    assert.ok(changed.every(i => i % 3 === 2 && display.vertices[i] > size.base + 9));
    for (const k of ["vertices", "index"]) {
      const other = structuredClone(shape);
      other[k][0]++;
      assert.equal(s.displayShape(other, size), other);
    }
  }
});

test("the selected wall receives its own storefront and panes stay on the original wall runs", () => {
  const failures = [];
  for (const [row, { frames, s }] of cases) {
    assert.ok(frames[0].front && (canopyRows.has(row) ? frames[0].base > 10 : !frames[0].base), String(row));
    const empty = { glass() {}, box() {}, form() {}, sign() {}, apron() {}, column() {} };
    assert.equal(s.paint({ ...frames[0], ...close }, empty, s), true, String(row));
    for (const f of frames) {
      const { panes, boxes } = trace(f, s, close);
      if (solidShops.has(row)) {
        assert.equal(panes.length, 0, "glazing on a solid wall or open bay at " + row);
        if (f.front) assert.ok(boxes.length >= 3, String(row));
      } else if (row === 12729) {
        assert.equal(panes.length, f.bearing > 275 ? 1 : 0, "only the west glass block belongs at 135");
      } else if (row === 6415) {
        const bin = Math.abs(f.bearing - 313.25) < 0.04 && Math.abs(f.w - 16.2) < 0.05;
        assert.equal(panes.length, bin ? 3 : 0, "only the recessed wing carries the hooded windows");
      } else if (f.front && !canopyRows.has(row)) assert.ok(panes.length, String(row));
      const far = trace(f, s, { fine: false, mobile: true, dist: 335 });
      assert.equal(far.signs.length, 0, String(row));
      const gable = row === 5134 && !f.base && Math.abs(f.w - 15.043) < 0.01;
      const wall = gable ? massGableWall(f, cases.get(row).faces) : f;
      const left = gable ? 13.173 - 46.814 : 0;
      for (const [i, [x, y, z, w, h, kind, , turn]] of panes.entries()) {
        // Inclined returns are measured along their own plane.
        const half = (Math.abs(Math.cos(turn ?? 0)) * w) / 2;
        // A perpendicular return projects to a line. Test at least
        // an inch of backing around its center to avoid zero area.
        if (x - half < left - 0.02 || x + half > f.w + 0.02 || !covers(wall, x, y, Math.max(half, 1/24), h)) {
          failures.push([row, f.bearing, f.w, f.h, x, y, w, h]);
        }
        // The trim and threshold are below the door glass. A shared
        // threshold should clear the grade at both leaves of a double door.
        if (row === 5134 && kind === 3) {
          checkMassThreshold(f, gable, boxes, panes[i], half);
        } else if (kind === 3 || kind === 7 || kind === 9) {
          let support = f.rise(x, z);
          const stairDoor = (row === 12690 && (f.front ? x > 97 : Math.abs(f.w - 52.7) < 0.12)) ||
            (row === 7536 && (f.front || (Math.abs(f.w - 101.99) < 0.02 && x < 5)));
          const lobby = f.front && ((row === 12316 && z < -4) || [12471, 12231, 12612].includes(row));
          const auburnLanding = row === 8198 && (f.front || f.h > 44 || (f.h > 24 && f.h < 25));
          const marketLanding = row === 8058 && Math.abs(f.w - 21.47) < 0.02 && z < -7;
          const cornerLanding = ((row === 5389 || row === 7320) && f.front) || (row === 7420 && z < -1.4);
          const officeLanding = row === 14799 && (f.front || Math.abs(f.bearing - 117.54) < 0.1);
          const labLanding = ((row === 12324 || row === 12450) && f.front) ||
            (row === 14907 && (f.front || Math.abs(f.bearing - 99.24) < 0.1)) ||
            (row === 12522 && f.front) || (row === 12548 && (f.front || Math.abs(f.w - 40.77) < 0.08));
          // At 49 Hancock the glass is in the upper half of a panelled
          // timber door. Match the full leaf to its own porch floor.
          const timber = f.front && ((row === 5155 && Math.abs(x-5.871)<0.01) ||
            (row === 663 && Math.abs(x-10.71)<0.01));
          const plant = row === 717 && f.front && (x === 3.758 || x === 29.563);
          const panelHeight = plant ? 3.107 : timber ? 3.547 : 0;
          if (lobby || row === 12807 || stairDoor || auburnLanding || marketLanding || cornerLanding || officeLanding || labLanding || panelHeight) {
            // The lobbies, raised workshops and steel flights have
            // separate landing heights above their local sidewalks.
            // Both jambs and the first two feet outside must have a floor.
            const slab = boxes.find(([u, v, d, a, b, depth, , tilt, angle]) =>
              !tilt && !angle && b >= 0.3 && v + b > 0 && v + b < y &&
              (!panelHeight || (Math.abs(y-(v+b)-panelHeight)<0.001 && a >= 3.6)) &&
              u - a/2 <= x - half - 0.15 && u + a/2 >= x + half + 0.15 &&
              d - depth/2 <= z && d + depth/2 >= z + 2);
            assert.ok(slab, "door needs a full landing at " + row);
            support = slab[1] + slab[4];
          }
          const above = y - support;
          if (panelHeight) {
            assert.ok(!f.base && Math.abs(above-panelHeight)<0.001);
            const clearance = plant ? 0.072 : 0.124;
            assert.ok(boxes.some(([u,v,d,w,h]) => u===x && Math.abs(v-support-clearance)<0.001 && d<z && w>2.9 && h>6.9));
          } else assert.ok(!f.base && above > 0.58 && above < 1.18, row + " door at " + x);
        }
        for (const [u, v, d, a, b, , , angled] of panes.slice(0, i)) {
          if (Math.abs(z - d) > 1) continue;
          const other = (Math.abs(Math.cos(angled ?? 0)) * a) / 2;
          const dx = Math.min(x + half, u + other) - Math.max(x - half, u - other);
          const dy = Math.min(y + h, v + b) - Math.max(y, v);
          assert.ok(dx < 0.02 || dy < 0.02, row + " overlapping panes at " + x + ", " + y);
        }
      }
    }
  }
  assert.deepEqual(failures.slice(0, 8), []);
});

// Account for the neighboring roof's own slope and grade. A parcel line,
// centroid or mid-span ray misses adjoining corners and short returns.
// Compare the sill and the length of the turned pane in plan, including
// the 0.315 ft ends and 0.33 ft projection of the standard stone sill.
test("street glass and its clearances stay out of adjoining City buildings", () => {
  const hits = [];
  for (const [row, { frames, s, neighbors, base }] of cases) {
    for (const f of frames) {
      const { panes } = trace(f, s, close);
      for (const [x, y, z, w, , , , turn = 0, lean = 0] of panes) {
        const cx = f.X + f.u * x + f.v * z,
          cy = f.Y + f.v * x - f.u * z;
        const a = f.u * Math.cos(turn) - f.v * Math.sin(turn),
          b = f.v * Math.cos(turn) + f.u * Math.sin(turn);
        const half = w / 2 + 0.315,
          r = half + 0.5 + Math.abs(lean);
        for (const other of neighbors) {
          const [l, t, u, v] = other.box;
          if (cx + r < l - 4 || cx - r > u + 4 || cy + r < t - 4 || cy - r > v + 4) continue;
          for (const tri of other.roof) {
            const sill = base + f.base + y - 0.29;
            if (
              tri.every(([, , height]) => height < sill) ||
              tri.every(([X]) => X < cx - r) ||
              tri.every(([X]) => X > cx + r) ||
              tri.every(([, Y]) => Y < cy - r) ||
              tri.every(([, Y]) => Y > cy + r)
            )
              continue;
            const local = tri.map(([X, Y, H]) => [(X - cx) * a + (Y - cy) * b, (X - cx) * b - (Y - cy) * a, H]);
            // Include the whole horizontal sweep of inclined glass.
            const poly = clip(local, -half, half, -0.24 + Math.min(0, lean), 0.33 + Math.max(0, lean));
            if (poly.some(([, , h]) => h > sill + 0.02)) {
              hits.push([row, other.row, +f.bearing.toFixed(1), +x.toFixed(2), +y.toFixed(2)]);
              break;
            }
          }
        }
      }
    }
  }
  assert.deepEqual(hits.slice(0, 10), []);
});

test("the loading bay, hall gateway and gable do not acquire extra shop doors", () => {
  const { frames, s } = cases.get(6740);
  const fronts = frames.filter((f) => !f.base && Math.abs(f.bearing - 190) < 3);
  assert.equal(fronts.length, 2);
  const [low, high] = fronts.map((f) => trace(f, s, close));
  assert.ok(low.boxes.some(([, , , w, h]) => w > 12 && w < 13 && h > 13));
  assert.ok(high.panes.some(([, y, , w, h]) => y > 16 && w > 5 && w < 6 && h > 9));
  const hall = cases.get(6698);
  const gate = hall.frames.find((f) => !f.front && !f.base && Math.abs(f.bearing - 190) < 3);
  assert.ok(trace(gate, hall.s, close).panes.every(([, y]) => y > 11));
});

test("a change in grade moves door sills without moving the upstairs windows", () => {
  const { frames, s } = cases.get(6404);
  const panes = (z) => trace(frames[0], s, { ...close, rise: () => z }).panes;
  const flat = panes(0),
    hill = panes(0.63);
  const doors = (group) => group.filter((p) => p[5] === 3);
  const upper = (group) => group.filter((p) => p[1] > 13);
  assert.equal(upper(hill).length, 6);
  assert.deepEqual(upper(flat), upper(hill));
  assert.equal(doors(flat).length, 3);
  assert.equal(doors(hill).length, 3);
  for (const [i, door] of doors(hill).entries()) assert.ok(Math.abs(door[1] - doors(flat)[i][1] - 0.63) < 0.001);
});

test("the market dormers need the supporting roof, and the bakery faces Cambridge Street", () => {
  const { frames, s } = cases.get(16682);
  const west = frames[0];
  const dormers = (settings) => trace(west, s, settings).boxes.filter(([, y, z]) => y > west.h && z < 0);
  assert.ok(dormers(close).length >= 15);
  assert.equal(dormers({ ...close, roof: [] }).length, 0);
  const bakery = cases.get(6658).frames[0];
  assert.ok(bakery.w < 11 && bakery.h > 34 && bakery.Y > -2110);
});

test("the nursery elevation uses the stair, three display runs and a single shop entrance", () => {
  const { frames, s } = cases.get(6833);
  const rendered = frames.map((f) => trace(f, s, close));
  const lights = rendered.flatMap((d) => d.panes);
  assert.equal(lights.filter((a) => a[5] === 3 || a[5] === 7).length, 1);
  assert.equal(lights.filter((a) => a[5] === 1 && a[1] < 2).length, 3);
  assert.ok(rendered[0].signs.some((a) => a[5] === "PANDA BILINGUAL"));
  const bevel = frames.find((f) => f.base > 12 && f.w > 2 && f.w < 2.1 && Math.abs(f.bearing - 146) < 2);
  assert.equal(trace(bevel, s, close).panes.length, 2);
});

test("the office corner keeps its returns, and the shuttered side at 889 stays distinct", () => {
  const yard = cases.get(6980);
  const sides = yard.frames.filter((f) => f.w > 51);
  const count = (f) => trace(f, yard.s, close).panes.length;
  assert.equal(count(sides.find((f) => Math.abs(f.bearing - 280) < 2)), 6);
  assert.equal(count(sides.find((f) => Math.abs(f.bearing - 100) < 2)), 0);
  const { frames, s } = cases.get(7098);
  const street = frames.filter((f) => !f.base && (f.bearing >= 320 || f.bearing < 61));
  assert.equal(street.length, 8);
  assert.equal(street.filter((f) => trace(f, s, close).panes.some((a) => a[1] > 16)).length, 7);
  const rear = frames.find((f) => Math.abs(f.bearing - 293) < 2 && !f.base);
  assert.equal(trace(rear, s, close).panes.length, 0);
});

test("the high Broadway bays have two splayed returns per level on the street side", () => {
  for (const [id, n] of [
    [16907, 4],
    [14874, 2],
  ]) {
    const { frames, s } = cases.get(id);
    const panes = trace(frames[0], s, close).panes.filter((a) => a[7]);
    assert.equal(panes.length, n * 4);
    for (const [x, y, z, w, , , , angle] of panes) {
      const extent = (Math.abs(Math.sin(angle)) * w) / 2;
      assert.ok(y > 12 && z > extent && z + extent < 2.43, String(id));
      const dir = angle > 0 ? -1 : 1;
      assert.ok(
        panes.some(([u, v, , , , , , a]) => v === y && dir * (u - x) > 4 && dir * (u - x) < 9 && a * angle < 0),
      );
    }
  }
});

test("the station fascia and soffit sit above the original open sides", () => {
  const { frames, s } = cases.get(6897);
  const edges = frames.filter((f) => f.base > 15);
  assert.equal(edges.length, 4);
  const supporting = frames.filter((f) => f.w < 3);
  assert.equal(supporting.length, 16);
  for (const f of [...edges, ...supporting]) {
    const d = trace(f, s, close);
    assert.equal(d.panes.length, 0);
    assert.ok(d.boxes.length > 2);
    if (f.base) assert.ok(d.boxes.every(([, y]) => y > -0.21));
  }
});

test("the Prospect roof lights, stack and shop corners use separate planes", () => {
  const { frames, s } = cases.get(6462);
  const roof = frames[0];
  const tall = (settings) => trace(roof, s, settings).boxes.filter(([, y]) => y > 25);
  assert.ok(tall(close).length > 4);
  assert.equal(tall({ ...close, roof: [] }).length, 0);
  const gable = cases.get(5920);
  const upper = gable.frames.find((f) => f.base > 13 && f.w > 30);
  const panes = trace(upper, gable.s, close).panes;
  assert.equal(panes.length, 4);
  assert.equal(panes.filter(([, y]) => y > 10).length, 2);
});

test("the River and Auburn solar banks stay on the lower roof and out of the rooftop additions", () => {
  const { frames, s } = cases.get(4745);
  const f = frames[0];
  const bases = (settings) =>
    trace(f, s, settings).boxes.filter(
      ([, y, z, w, h]) => Math.abs(y - f.h + 0.02) < 0.001 && z < 0 && h === 0.19 && w > 5,
    );
  const banks = bases(close);
  assert.equal(banks.length, 17);
  assert.equal(bases({ ...close, roof: [] }).length, 0);
  assert.equal(bases({ ...close, dist: 240 }).length, 0);
  assert.equal(survey[4745], undefined, "Retire the illustration if a separate roof survey is fitted");
  for (const [i, [x, , z, w, , d, , , turn]] of banks.entries()) {
    const a = Math.cos(turn),
      b = Math.sin(turn);
    const local = (X, Z) => [(X - x) * a - (Z - z) * b, (Z - z) * a + (X - x) * b];
    const triangles = f.roof
      .filter((t) => t.every((v) => Math.abs(v[2] - f.h) < 0.02))
      .map((t) =>
        t.map(([X, Y]) => {
          const u = (X - f.X) * f.u + (Y - f.Y) * f.v,
            v = (X - f.X) * f.v - (Y - f.Y) * f.u;
          return local(u, v);
        }),
      );
    assert.ok(covers({ triangles }, 0, -d / 2, w / 2, d), String(i));
    for (const [X, , Z, W, , D, , , angle] of banks.slice(0, i)) {
      const [u, v] = local(X, Z);
      const c = Math.abs(Math.cos(turn - angle)),
        q = Math.abs(Math.sin(turn - angle));
      assert.ok(Math.abs(u) * 2 > w + W * c + D * q || Math.abs(v) * 2 > d + D * c + W * q, String(i));
    }
  }
});

test("River Street wraps the City corner and checks the support for both flat-topped dormers", () => {
  const { frames, s } = cases.get(16598);
  const upper = (f) => trace(f, s, close).panes.filter(([, y]) => y > 12);
  assert.equal(upper(frames[0]).filter((a) => a[7]).length, 8);
  const tower = frames.find((f) => Math.abs(f.bearing - 218) < 2);
  assert.equal(upper(tower).length, 3);
  assert.ok(trace(tower, s, close).signs.some((q) => q[5] === "91"));
  assert.equal(upper(frames.find((f) => Math.abs(f.bearing - 43) < 1)).length, 0);
  const deli = cases.get(16595);
  const dormers = (opts) =>
    trace(deli.frames[0], deli.s, opts).boxes.filter(([, y, z, w]) => y > deli.frames[0].h && z < 0 && w > 4.5);
  assert.equal(dormers(close).length, 4);
  assert.equal(dormers({ ...close, roof: [] }).length, 0);
});

test("the paired bays on River have two angled lights each and stay off the abutting wall", () => {
  const { frames, s } = cases.get(16594);
  const { panes } = trace(frames[0], s, close);
  assert.equal(panes.filter((p) => p[7] > 0).length, 2);
  assert.equal(panes.filter((p) => p[7] < 0).length, 2);
  assert.equal(panes.filter((p) => p[5] === 3).length, 4);
  const party = frames.find((f) => Math.abs(f.bearing - 39) < 1);
  assert.equal(trace(party, s, close).panes.length, 0);
  const shop = cases.get(4632);
  const joint = shop.frames.find((f) => f.w < 1.7 && f.h > 16);
  assert.ok(joint);
  const { boxes } = trace(joint, shop.s, close);
  assert.ok(boxes.some(([, y, , w]) => w > 1.5 && y > 4.7 && y < 5.4));
});

test("the six sash openings face Mt Auburn and the boarded return stays opaque", () => {
  const { frames, s } = cases.get(7944);
  const streetside = frames.filter((f) => Math.abs(f.bearing - 171) < 2);
  assert.equal(streetside.flatMap((f) => trace(f, s, close).panes.filter((a) => a[5] === 0)).length, 6);
  const east = frames.find((f) => f.w > 30 && Math.abs(f.bearing - 81) < 2);
  assert.equal(trace(east, s, close).panes.length, 0);
  const stack = (opts) => trace(frames[0], s, opts).boxes.filter(([, y, z]) => z < -16 && y > 24.4);
  assert.ok(stack(close).length >= 15);
  assert.equal(stack({ ...close, roof: [] }).length, 0);
});

test("the three service doors at 605 face the street and two more face the crossing", () => {
  const { frames, s } = cases.get(7928);
  const count = (bearing) =>
    frames
      .filter((f) => Math.abs(f.bearing - bearing) < 2)
      .flatMap((f) => trace(f, s, close).panes.filter((a) => a[5] === 4 && a[3] > 8)).length;
  assert.equal(count(169), 3);
  assert.equal(count(79), 2);
});

test("the rear house on the 777 lot has two dormers and a recessed double landing in Illustrated only", () => {
  const { shape, b, s } = cases.get(6911);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = faces.map(([t]) => t.map((q) => q.slice()));
  const frames = districtFrames(b, faces, s);
  const plain = districtFrames(b, faces, { ...s, groundSection: false });
  assert.equal(frames.length - plain.length, 2);
  const opened = new Map();
  let doors = 0,
    dormers = 0;
  for (const { f, tris } of frames) {
    const { drawn, panes } = trace(f, s, close);
    if (drawn.omit || drawn.recess) for (const t of tris) opened.set(t, drawn);
    if (drawn.recess) {
      assert.ok(Math.abs(f.w - 16.13) < 0.05);
      assert.ok(panes.every(([, , z]) => z < -3));
      doors += panes.length;
    }
    if (f.base > 17 && Math.abs(f.bearing - 189) < 3) dormers += panes.length;
  }
  assert.equal(doors, 2);
  assert.equal(dormers, 4); // Two halves on each gable.
  assert.equal([...opened.values()].filter((f) => f.omit).length, 4);
  const copy = faces.slice();
  openPorch(copy, opened);
  assert.equal(copy.length, faces.length - 4);
  const front = frames[0].f;
  const depth = ([x, y]) => (x - front.X) * front.v - (y - front.Y) * front.u;
  assert.ok(original.flat().some((v) => depth(v) > 3.6));
  assert.ok(copy.every(([t]) => t.every((v) => depth(v) < 0.02)));
  assert.deepEqual(
    faces.map(([t]) => t),
    original,
  );
});

test("the Huron corner joins three glazed runs below two separate sets of balconies", () => {
  const { frames, s } = cases.get(10375);
  const views = frames.map((f) => trace(f, s, close));
  const windows = views.flatMap((v) => v.panes.filter((a) => a[1] < 2 && a[3] > 7 && a[5] === 1));
  assert.equal(windows.length, 3);
  const balconies = views.flatMap((v) => v.boxes.filter((a) => a[1] > 14 && a[5] === 2.41 && a[3] > 10));
  assert.equal(balconies.length, 4);
  assert.equal(views[0].signs.length, 2);
  assert.equal(views.flatMap((v) => v.signs).length, 2);
});

test("the deep service bays on Concord stop below their headers and are separate from the shop", () => {
  const { frames, s } = cases.get(10491);
  const [a, b] = frames.filter((f) => Math.abs(f.bearing - 211) < 1).map((f) => trace(f, s, close));
  assert.equal(a.panes.length, 2);
  assert.ok(a.panes.every(([, y, , w, h, k]) => k === 4 && w > 13 && y + h < 12.04));
  assert.equal(b.panes.filter((a) => a[5] === 3).length, 1);
  assert.equal(b.signs[0][5], "199");
});

// In the tread's own frame, clip the nearby mapped segments against its
// full span, including the cap of a stone wall. A centre ray misses the
// last few inches at the edge of a flight, especially on a turn.
test("ground floor doors and projecting steps clear the mapped walls and fences", () => {
  const paths = [];
  const { walls, fences } = cases.get(10421).perimeters;
  const sources = [...walls, ...fences];
  for (const [id, kind, width, path] of sources) {
    if (kind === "PLAZA-STRUCT") continue;
    const margin = ["WALL", "STONEWALL", "RETWALL"].includes(kind)
      ? Math.max(0.58, Math.min(1.6, width || 0.84)) / 2 + 0.07
      : 0.15;
    for (let i = 2; i < path.length; i += 2) {
      const a = path[i - 2] / 10,
        b = path[i - 1] / 10,
        c = path[i] / 10,
        d = path[i + 1] / 10;
      paths.push({ id, margin, a, b, c, d, kind, path });
    }
  }
  const failures = [];
  for (const [row, { frames, s, b }] of cases) {
    const [l, t, r, u] = b.box;
    const near = paths.filter(
      (p) =>
        Math.min(p.a, p.c) < r + 20 &&
        Math.max(p.a, p.c) > l - 20 &&
        Math.min(p.b, p.d) < u + 20 &&
        Math.max(p.b, p.d) > t - 20,
    );
    // Measure clearance against the same runs as the renderer. The
    // end of a retaining wall can stop beside a door, while all its
    // other segments still count. A stale path keeps the entire run.
    const split = gateOpenings(new Map([[row, s]]), gates);
    const atGrade = [], visited = new Set();
    for (const p of near) {
      const { id, kind, path, margin } = p;
      if (visited.has(path)) continue;
      const parts = split?.(id, kind, path);
      if (!parts) {
        atGrade.push(p);
        continue;
      }
      visited.add(path);
      for (const run of parts)
        for (let i = 2; i < run.length; i += 2)
          atGrade.push({ id, margin, a: run[i - 2] / 10, b: run[i - 1] / 10, c: run[i] / 10, d: run[i + 1] / 10 });
    }
    for (const f of frames) {
      if (f.base) continue;
      function check(x, z, w, d, turn = 0) {
        const ca = Math.cos(turn),
          sa = Math.sin(turn);
        const local = (X, Y) => {
          const dx = X - f.X,
            dy = Y - f.Y;
          const a = dx * f.u + dy * f.v - x,
            v = dx * f.v - dy * f.u - z;
          return [a * ca - v * sa, a * sa + v * ca];
        };
        for (const p of atGrade) {
          const half = w / 2 + p.margin,
            depth = d / 2 + p.margin;
          if (clip([local(p.a, p.b), local(p.c, p.d)], -half, half, -depth, depth).length)
            failures.push([row, p.id, f.bearing, x, z]);
        }
      }
      const { boxes, panes } = trace(f, s, close);
      for (const [x, y, z, w, h, d, , , turn] of boxes) {
        if (y <= 3.7 && z > 0.65 && y + h > 0.45 && w >= 0.95 && d >= 0.42) check(x, z, w, d, turn);
      }
      for (const [x, y, z, w, , kind, , turn = 0] of panes) {
        if ([3, 7, 9].includes(kind) && y <= 3)
          check(x + 1.5 * Math.sin(turn), z + 1.5 * Math.cos(turn), w, 3.4, turn);
      }
    }
  }
  assert.deepEqual(failures.slice(0, 7), []);
});

test("both flights and the front landings on Concord retain their measured direction", () => {
  const { frames, s } = cases.get(10421);
  const treads = trace(frames[0], s, close).boxes.filter(
    ([, y, z, w, h]) => h === 0.12 && w > 5 && z > 5 && y < 5.24,
  );
  assert.equal(treads.length, 8);
  assert.ok(treads.every((a) => a[8] === -Math.PI / 4));
  for (let i = 1; i < treads.length; i++) {
    assert.ok(
      treads[i][0] > treads[i - 1][0] && treads[i][1] > treads[i - 1][1] && treads[i][2] < treads[i - 1][2],
    );
  }
  const decks = cases.get(10528);
  const parts = decks.frames.map((f) => trace(f, decks.s, close));
  assert.equal(parts.filter(({ drawn }) => drawn.omit).length, 2);
  assert.equal(parts[0].drawn.recess, 5.076);
  assert.equal(parts[0].panes.length, 4);
  assert.ok(parts[0].panes.every(([, , z]) => z < -4.5));
  const site = cases.get(10632);
  const { boxes, panes } = trace(site.frames[0], site.s, close);
  assert.equal(panes.filter((a) => a[7]).length, 4);
  const step = boxes.find(([x, y, z, w, h]) => x > 10 && z > 4.5 && w > 4 && h === 0.12);
  assert.ok(step && step[0] - step[3] / 2 >= 8.7 && step[0] + step[3] / 2 <= 14.1);
});

test("the two Appleton corners retain different returns and entrance directions", () => {
  const narrow = cases.get(2069);
  const views = narrow.frames
    .map((f) => [Math.round(f.bearing), trace(f, narrow.s, close).panes])
    .filter(([, a]) => a.length);
  assert.deepEqual(
    views.map(([angle, a]) => [angle, a.length]),
    [
      [30, 2],
      [295, 3],
    ],
  );
  const side = views[1][1];
  assert.ok(side[0][4] > 2 * side[1][4] && side[2][4] > side[1][4]);
  const { frames, s } = cases.get(10690);
  const doors = frames.flatMap((f) =>
    trace(f, s, close)
      .panes.filter((a) => a[5] === 3)
      .map(() => Math.round(f.bearing)),
  );
  assert.deepEqual(doors, [30, 69]);
});

test("the three Appleton roof caps require continuous roof backing at the measured head", () => {
  const { frames, s } = cases.get(10690);
  const f = frames[0];
  assert.ok(coversRoof(f, 22.61, -18.53, 3.97, 1.79));
  assert.equal(coversRoof(f, 28, -0.1, 4, 3), false);
  assert.equal(coversRoof(f, 22.61, -18.53, 3.97, 1.79, f.h + 1), false);
  const caps = (f) => trace(f, s, close).boxes.filter((a) => a[2] < -10);
  assert.equal(caps(f).length, 9);
  assert.equal(caps({ ...f, roof: [] }).length, 0);
});

test("both doors face the bakery court and the tables stay off their approaches", () => {
  const { frames, s } = cases.get(11501);
  const { panes, boxes } = trace(frames[0], s, close);
  const doors = panes.filter((a) => a[5] === 3);
  assert.equal(Math.round(frames[0].bearing), 211);
  assert.deepEqual(
    doors.map((a) => a[0]),
    [9.8, 22.32],
  );
  const furniture = boxes.filter(([, y, z, w]) => z > 4 && y < 4 && w > 1);
  assert.ok(furniture.length > 15);
  for (const [a] of doors)
    for (const [x, , , w, , d, , , turn = 0] of furniture) {
      const halfWidth = (Math.abs(w * Math.cos(turn)) + Math.abs(d * Math.sin(turn))) / 2;
      assert.ok(Math.abs(x - a) > 1.5 + halfWidth);
    }
});
test("the Concord sign continues over a lower entrance and stays clear of the three upper frames", () => {
  const { frames, s } = cases.get(11693);
  const [left, right] = frames.filter((f) => Math.abs(f.bearing - 211) < 2).map((f) => trace(f, s, close));
  const upper = left.panes.filter((a) => a[1] > 12);
  assert.equal(upper.length, 3);
  assert.ok(upper[1][3] < upper[0][3] / 2);
  assert.ok(right.panes.some((a) => a[5] === 3));
  assert.ok(right.panes.every((a) => a[1] + a[4] < 8.82));
  for (const side of [left, right]) assert.ok(side.boxes.some((a) => a[1] === 8.82));
});

test("corner glazing faces both streets and roof fans only appear on the three modeled lids", () => {
  const { frames, s } = cases.get(11822);
  const entries = frames
    .filter((f) => f.h > 30)
    .map((f) => trace(f, s, close).panes.filter((a) => a[5] === 3).length)
    .sort();
  assert.deepEqual(entries, [1, 2]);
  const covers = (f) => trace(f, s, close).boxes.filter((a) => a[1] > 29 && a[2] < -20 && a[3] > 4);
  assert.equal(covers(frames[0]).length, 3);
  assert.equal(covers({ ...frames[0], roof: [] }).length, 0);
});

test("1001 Cambridge puts its louver on the ridge and the shop door behind the canopy", () => {
  const { frames, s } = cases.get(7175);
  assert.equal(survey[7175][2].length, 1);
  const vent = ([x, y, d]) => x === 28.21 && y > 20 && d === -17.99;
  const fascia = cases.get(7117);
  for (const mode of [close, { fine: false, mobile: true, dist: 347 }]) {
    const { panes, boxes } = trace(frames[0], s, mode);
    const doors = panes.filter((a) => a[5] === 3);
    assert.equal(doors.length, 2);
    assert.ok(Math.abs((doors[0][0] + doors[1][0]) / 2 - 26.43) < 0.01);
    assert.ok(boxes.some(vent));
    assert.ok(!trace(frames[0], s, { ...mode, roof: [] }).boxes.some(vent));
    const beams = trace(fascia.frames[0], fascia.s, mode).boxes.filter((a) => a[3] === 20.98);
    assert.equal(beams.length, mode.fine ? 2 : 0);
    const { X, Y, u, v } = frames[0];
    const roof = fascia.frames[0];
    const along = (roof.X - X) * u + (roof.Y - Y) * v;
    assert.ok(along > 23 && along < 24 && doors.every(([x]) => x > along && x < along + roof.w));
  }
});

test("forecourts retain the City soffits and replace only the surveyed pier blocks in Illustrated", () => {
  for (const [row, posts, pumps] of [
    [2408, 2, 2],
    [2411, 2, 1],
    [7117, 4, 4],
    [11773, 4, 4],
  ]) {
    const { shape, b, s } = cases.get(row);
    const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
    const original = structuredClone(faces);
    const frames = districtFrames(b, faces, s);
    const panels = frames.filter(({ f }) => f.base);
    const ground = frames.length - panels.length;
    const underside = frames[0].f.base;
    assert.equal(ground, 4 * posts);
    assert.ok(underside > 10 && panels.every(({ f }) => Math.abs(f.base - underside) < 0.02));
    for (const view of [close, { fine: false, mobile: true, dist: 350 }]) {
      const opened = new Map();
      let count = 0,
        dials = 0,
        slabs = 0;
      for (const { f, tris } of frames) {
        const { drawn, panes, boxes, aprons } = trace(f, s, view);
        assert.equal(panes.length, 0);
        assert.equal(!!drawn.omit, !f.base);
        if (f.base) {
          assert.ok(boxes.every(([, y]) => y >= -0.2));
          continue;
        }
        for (const t of tris) opened.set(t, drawn);
        slabs += aprons.length;
        for (const [x, y, z, w, h, d] of boxes) {
          if (w === 2.58 && h === 2.16) dials++;
          if (h < 8) continue;
          count++;
          assert.ok(Math.abs(x - f.w / 2) < 0.02);
          assert.ok(Math.abs(y + h - underside) < 0.1);
          assert.ok(w < 1.2 && d < 1.2);
          // The same centre must sit midway between opposite post faces.
          const X = f.X + x * f.u + z * f.v,
            Y = f.Y + x * f.v - z * f.u;
          assert.ok(
            frames.some(
              ({ f: g }) =>
                !g.base &&
                f.u * g.u + f.v * g.v < -0.999 &&
                Math.hypot(g.X + (g.w / 2) * g.u + z * g.v - X, g.Y + (g.w / 2) * g.v - z * g.u - Y) < 0.03,
            ),
          );
        }
      }
      assert.equal(count, posts);
      assert.equal(dials, 2 * pumps);
      assert.equal(slabs, 1);
      const illustrated = faces.slice();
      openPorch(illustrated, opened);
      assert.equal(illustrated.length, faces.length - opened.size);
      assert.deepEqual(faces, original);
    }
  }
});

test("725 Concord steps the office wall back three times and retains a continuous parapet", () => {
  const { b, shape, s } = cases.get(12285);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  const parts = districtFrames(b, faces, s);
  const opened = new Map();
  for (const { f, tris } of parts) {
    const { drawn } = trace(f, s, close);
    if (drawn.recess) for (const t of tris) opened.set(t, drawn);
  }
  assert.equal(new Set(opened.values()).size, 2);
  const { f, tris } = parts[0];
  const panels = tris.slice();
  openPorch(panels, opened);
  const area = new Map(),
    walls = new Map();
  for (const [pts, , reg] of panels) {
    assert.ok(tris.some((t) => t[2] === reg));
    const offsets = pts.map(([x, y]) => (y - f.Y) * f.u - (x - f.X) * f.v);
    const d = Number(offsets[0].toFixed(1)) || 0;
    assert.ok(offsets.every((a) => Math.abs(a - d) < 0.01));
    const triangle = pts.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z]);
    const [[a, b], [c, e], [h, j]] = triangle;
    const m = Math.abs((c - a) * (j - b) - (h - a) * (e - b)) / 2;
    assert.ok(m > 1e-7);
    area.set(d, (area.get(d) ?? 0) + m);
    if (!walls.has(d)) walls.set(d, { triangles: [] });
    walls.get(d).triangles.push(triangle);
  }
  assert.deepEqual(
    [...area.keys()].sort((a, b) => a - b),
    [0, 6.9, 15.3, 30.3],
  );
  // This mesh starts a fraction of an inch below zero. Compare with the
  // actual lower vertices, then check the net area across every plane.
  const lo = Math.min(...tris.flatMap(([t]) => t.map((point) => point[2])));
  for (const [d, width, head] of [
    [6.9, 75.9, 9.08],
    [15.3, 14.3, 44.13],
    [30.3, f.w - 107.6, 9.08],
  ]) {
    const expected = (head - lo) * width;
    assert.ok(Math.abs(area.get(d) - expected) < 0.03, d + " area " + area.get(d) + " expected " + expected);
  }
  const total = tris.reduce((sum, [pts]) => {
    const [[a, b], [c, e], [h, j]] = pts.map(([x, y, z]) => [(x - f.X) * f.u + (y - f.Y) * f.v, z]);
    return sum + Math.abs((c - a) * (j - b) - (h - a) * (e - b)) / 2;
  }, 0);
  assert.ok(Math.abs(total - [...area.values()].reduce((a, b) => a + b, 0)) < 0.001);
  assert.ok(covers(walls.get(0), f.w / 2, 44.14, f.w / 2 - 0.01, 7.72));
  for (const [x, y, z, w, h] of trace(f, s, close).panes) {
    const wall = walls.get(Number((0.19 - z).toFixed(1)) || 0);
    assert.ok(wall && covers(wall, x, y, w / 2, h), "backing at " + x);
  }
  const copy = faces.slice();
  openPorch(copy, opened);
  assert.ok(copy.length > faces.length);
  assert.deepEqual(faces, original);
});

test("the glass at 725 wraps the rear steps and the two upper setbacks, leaving the office core opaque", () => {
  const { frames, s } = cases.get(12285);
  const mirrors = frames.map((f) => trace(f, s, close)).filter(({ drawn }) => drawn.kind === "glass");
  assert.equal(mirrors.length, 10);
  assert.equal(mirrors.filter(({ drawn, panes }) => !drawn.base && panes.length === 3).length, 2);
  for (const { drawn: f, panes } of mirrors) {
    assert.ok(panes.length && panes.every((a) => a[5] === 5));
    const head = Math.max(...panes.map(([, y, , , h]) => f.base + y + h));
    assert.ok(Math.abs(head - Math.min(69.37, f.base + f.h - 0.16)) < 0.01);
  }
  const core = frames.find((f) => f.h > 86 && f.w > 90);
  assert.equal(trace(core, s, close).panes.length, 0);
});

test("the 769 display, upper sashes and chimney stay on their three original supports", () => {
  const { frames, s } = cases.get(12273);
  const shop = frames[0],
    upper = frames.find((f) => f.base > 13 && Math.abs(f.bearing - shop.bearing) < 1);
  assert.equal(trace(shop, s, close).panes.length, 4);
  assert.equal(trace(upper, s, close).panes.length, 4);
  assert.ok(Math.abs((upper.Y - shop.Y) * shop.u - (upper.X - shop.X) * shop.v - 7.805) < 0.01);
  const chimney = (f) => trace(f, s, close).boxes.filter(([, y]) => y > 33);
  assert.ok(chimney(shop).some(([, y, , , h]) => Math.abs(y + h - 34.32) < 0.01));
  assert.equal(chimney({ ...shop, roof: [] }).length, 0);
});


test("883 Cambridge keeps one fitted front on the packed roof and the City fallback", async () => {
  const { fitsModel, customRows } = await import("./custom-rows.mjs");
  const custom = await customRows();
  const row = 6984, paired = cases.get(row), city = (await fixture(true, row)).get(row);
  assert.ok(fitsModel(row, paired.s));
  assert.ok(!fitsModel(row, { ...paired.s, fittedModel: "changed" }));
  assert.ok(!custom.has(row));
  for (const other of [6673, 6718]) assert.equal(custom.get(other), "district");
  const coordinates = ({ frames, s }, width) => {
    const f = frames.find(f => f.front);
    assert.ok(Math.abs(f.w - width) < 0.01);
    const { panes } = trace(f, s, close);
    assert.equal(panes.length, 12);
    assert.equal(panes.filter(p => p[5] === 3).length, 2);
    // Ground-level doors are seated independently in each version.
    return panes.filter(p => p[5] !== 3).flatMap(([x,y,,w,h]) => [x/f.w, y/f.h, w/f.w, h/f.h]);
  };
  const source = coordinates(city, 23.16);
  coordinates(paired, 22.80).forEach((q,i) => assert.ok(Math.abs(q - source[i]) < 0.00001));
});

test("625 Concord recesses three top bays without shifting the brick base, sill or parapet", () => {
  const { b, shape, s } = cases.get(12118);
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, () => {});
  const original = structuredClone(faces);
  const { f, tris } = districtFrames(b, faces, s).find(({ f }) => f.h > 91 && f.w > 80);
  for (const distance of [close, { fine: false, mobile: true, dist: 300 }]) {
    const { drawn, panes } = trace(f, s, distance);
    const panels = tris.slice();
    openPorch(panels, new Map(tris.map(t => [t, drawn])));
    const outer = { triangles: [] }, back = { triangles: [] };
    for (const [points] of panels) {
      const depths = points.map(([x, y]) => (y-f.Y)*f.u - (x-f.X)*f.v);
      const inset = depths[0] > 1;
      assert.ok(depths.every(d => Math.abs(d-(inset ? 6.38 : 0)) < .002));
      (inset ? back : outer).triangles.push(points.map(([x,y,z]) => [(x-f.X)*f.u+(y-f.Y)*f.v,z]));
    }
    assert.equal(panes.length, 18);
    assert.equal(panes.filter(q => q[2] < 0).length, 3);
    for (const [x,y,z,w,h] of panes) assert.ok(y>19 && covers(z < 0 ? back : outer, x,y,w/2,h));
    for (const [y,h] of [[0.1,19], [71,5], [86.2,5.7]])
      assert.ok(covers(outer,f.w/2,y,f.w/2-0.02,h));
    for (const x of [f.w/3,2*f.w/3]) assert.ok(covers(outer,x,76,0.95,10.5));
    assert.deepEqual(faces, original);
  }
});

test("689 Concord has wire glass on the short end and the steel flight on the inset return", () => {
  const { frames, s } = cases.get(12214);
  const returns = frames.filter(f => Math.abs(f.bearing-100)<1 && f.w>20);
  assert.equal(returns.length, 2);
  const short = trace(returns.find(f => f.w<25), s, close);
  const long = trace(returns.find(f => f.w>35), s, close);
  assert.equal(short.panes.length, 2);
  assert.equal(short.panes.filter(q => q[5]===4).length, 2);
  assert.equal(long.boxes.filter(q => q[5]===3.28 && q[3]===0.78).length, 15);
  assert.equal(long.boxes.filter(q => q[6]===0x9b403a).length, 2);
  assert.equal(trace(frames[0],s,close).panes.filter(q => q[5]===3 && q[2]<-3).length, 1);
});

test("777 Concord connects both recessed doors to the downhill walk with supported rails", () => {
  const { frames, s } = cases.get(12316);
  const f = frames[0];
  for (const mode of [close, { fine: false, mobile: true, dist: 205 }]) {
    const { panes, boxes, drawn } = trace(f,s,mode);
    assert.equal(drawn.trimGrade, undefined);
    assert.equal(panes.filter(q => q[5]===3 && q[2]<-4).length,2);
    const flight = boxes.filter(q=>q[3]>10 && q[4]===0.12 && q[2]>4);
    assert.ok(flight.length>=7 && flight.length<=10);
    const levels = [f.rise(49.32,12.8)+0.357, ...flight.map(q=>q[1]+q[4]), 0.56];
    for (let i=1; i<levels.length; i++)
      assert.ok(levels[i]-levels[i-1]>0.45 && levels[i]-levels[i-1]<0.66);
    const posts = boxes.filter(q => q[4]===3.08 && q[5]===0.085);
    for (const side of [-1, 1])
      assert.equal(posts.filter(q => (q[0]-49.32)*side>0).length,flight.length+1);
    const top = boxes.filter(q=>q[3]>10 && q[2]<4 && Math.abs(q[1]+q[4]-0.56)<.01);
    assert.equal(top.length,2);
    assert.ok(top[0][2]+top[0][5]/2 >= top[1][2]-top[1][5]/2);
  }
});

test("a block change on Fawcett keeps the concrete under the solar canopy", () => {
  const { b, s, shape } = cases.get(12923);
  function pavement(x, y) {
    const roof = [];
    const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, t => roof.push(t));
    const layer = districtLayer({
      sites: new Map([[b[4], s]]), group: new Group(), field: {}, sky: {}, mobile: true,
      x, y, near: [b], overlap: 280, drawRange: 610, fineRange: 485,
      ground: new Group(), walk: { w: 9, h: 9 },
    });
    assert.ok(layer.draw(b, faces, roof));
    const apron = layer.finish();
    assert.ok(apron, "missing entrance paving");
    layer.dispose();
    return apron.geometry.attributes.position.array;
  }
  // The phone can see the same canopy from both of these loading points.
  const first = pavement(-9567.5, 5463.8);
  assert.ok(first.length);
  assert.deepEqual(first, pavement(-9721.1, 5490.8));
});
