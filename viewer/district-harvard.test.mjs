import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fallback, dimensions, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { buildings } from "./harvard-square-data.mjs";
import { studies, draw } from "./district-harvard.mjs";

const read = (path) => readFileSync(new URL("../walk/" + path, import.meta.url));
const { B } = JSON.parse(gunzipSync(read("sites.dat")));
const rows = Object.keys(studies).map(Number);
const buildingsByRow = new Map(B.filter((b) => Object.hasOwn(studies, b[4])).map((b) => [b[4], b]));

// Read the same E-3 and D-2 vertex and index buffers that Walk uses. Synthetic wall
// rectangles would miss the bow, the small dormers and both stepped towers.
const models = new Map();
for (const path of ["tiles/E-3.bin", "tiles/D-2.bin"]) {
  const binary = read(path);
  const u = new Uint32Array(binary.buffer, binary.byteOffset, binary.length / 4);
  const v = new Float32Array(binary.buffer, binary.byteOffset, binary.length / 4);
  let at = 1;
  for (let i = 0; i < u[0]; i++) {
    const row = u[at],
      floor = v[at + 1],
      split = at + 4 + 3 * u[at + 2],
      end = split + 3 * u[at + 3];
    if (buildingsByRow.has(row))
      models.set(row, { floor, vertices: v.subarray(at + 4, split), index: u.subarray(split, end) });
    at = end;
  }
}

const views = new Map();
function site(row) {
  if (views.has(row)) return views.get(row);
  const study = studies[row],
    b = buildingsByRow.get(row);
  const shape = models.get(row) ?? fallback(b, study.height);
  const roof = [];
  const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
  const frames = districtFrames(b, faces, study).map(({ f }) => f);
  assert.equal(frames.filter((f) => f.front).length, 1, String(row));
  Object.assign(frames[0], { walls: faces, roof });
  views.set(row, frames);
  return frames;
}

function record(frame, dist = 53, mobile = false) {
  const f = { ...frame, dist, mobile, fine: dist < (mobile ? 105 : 195) };
  const ops = [];
  const p = {};
  for (const name of ["box", "column", "glass", "sign", "form", "apron"])
    p[name] = (...args) => ops.push([name, ...args]);
  assert.equal(draw(f, p, studies[f.row]), true, String(f.row));
  return { ops, f };
}

test("Harvard studies use matching City IDs and leave earlier Square artwork alone", () => {
  assert.equal(buildingsByRow.size, rows.length);
  const handled = new Set([
    ...Object.keys(buildings).map(Number),
    7603,
    7604,
    7623,
    16976,
    16977,
    16992,
    7399,
    7428,
  ]);
  const unmeshed = [];
  for (const row of rows) {
    const b = buildingsByRow.get(row),
      study = studies[row];
    assert.equal(study.id, b[0], String(row));
    assert.equal(b[2], study.type ?? "BLDG");
    assert.ok(!handled.has(row) && !b[9], String(row));
    if (study.height) {
      assert.equal(study.sourceHeight, b[1]);
      assert.ok(!b[6] && !models.has(row));
      if (row === 3452) assert.equal(study.height, 0.13);
      else assert.ok(study.height >= 15 && study.height <= 45);
      unmeshed.push(row);
    } else assert.ok(b[6] && models.has(row), String(row));
  }
  assert.deepEqual(
    unmeshed,
    [3452, 7694, 10000, 16755, 16794, 16986, 16987, 16988, 16989, 16993, 16998, 17011, 17098],
  );
});

test("Harvard elevations emit finite, nonempty and bounded detail at each resolution", () => {
  for (const row of rows) {
    for (const [dist, mobile] of [
      [53, false],
      [53, true],
      [420, false],
    ]) {
      let count = 0;
      for (const frame of site(row)) {
        const { ops } = record(frame, dist, mobile);
        count += ops.length;
        for (const [name, ...args] of ops) {
          const ok = args.flat(2).every((n) => typeof n === "string" || n === null || Number.isFinite(n));
          const dims = name === "box" ? 3 : name === "form" || name === "apron" ? 0 : 2;
          if (!ok || args.slice(3, 3 + dims).some((n) => n <= 0.001))
            assert.fail("Invalid " + row + " " + name + " " + JSON.stringify(args));
          if (!dims) {
            const path = args[0];
            assert.ok(path.length >= 3);
            const area = path.reduce((s, [x, y], i) => {
              const [a, b] = path[(i + 1) % path.length];
              return s + x * b - y * a;
            }, 0);
            assert.ok(Math.abs(area) > 0.0001, "degenerate profile at " + row);
          }
        }
      }
      assert.ok(count > 0 && count < 5500, row + " operations " + count);
    }
  }
});

test("The Wadsworth doorway owns one upper sash and thirteen measured dormers across both buildings", () => {
  const [main, ...others] = site(7300);
  assert.ok(Math.abs(main.w - 9) < 0.1);
  const { ops } = record(main);
  const glass = ops.filter(([name]) => name === "glass");
  assert.equal(glass.filter(([, x, y, z]) => y > 20 && z < -10).length, 8);
  assert.equal(glass.filter(([, x, y, z]) => y > 20 && z > -10).length, 5);
  assert.equal(glass.filter(([, x, y]) => y > 10 && y < 20).length, 1);
  assert.equal(record(others.find((f) => f.w > 70 && f.bearing > 180)).f.kind, "brick");
  assert.equal(studies[7300].kind, "wood");
  assert.deepEqual(record(main).ops, ops);
});

test("Principal details stay on the clock tower, south portico, bow and west arch", () => {
  for (const [row, bearing, width] of [
    [7706, 81, 28],
    [7791, 193, 53.6],
    [7230, 102, 3.48],
    [7695, 283, 30.4],
  ]) {
    const [f] = site(row);
    assert.ok(Math.abs(f.bearing - bearing) < 1 && Math.abs(f.w - width) < 1, String(row));
    const full = record(f).ops;
    assert.ok(full.length > record(f, 300).ops.length);
    assert.ok(full.some(([type]) => type === "form"));
  }
});

test("The gallery ramp stays inside the registered walkway and rises toward the building", () => {
  const [entry, ...others] = site(3452);
  const b = buildingsByRow.get(3452);
  assert.equal(b[2], "OVHD-WALKWAY");
  assert.equal(b[1], 18.3);
  assert.ok(Math.abs(entry.w - 43.682) < 0.04);
  assert.ok(Math.abs(entry.bearing - 284.45) < 0.1);
  const ring = b[3][0][0];
  function contained(a, d) {
    const x = (entry.X + entry.u * a + entry.v * d) * 10;
    const y = (entry.Y + entry.v * a - entry.u * d) * 10;
    let inside = false;
    for (let j = ring.length - 2, i = 0; i < ring.length; j = i, i += 2) {
      if (
        ring[i + 1] > y !== ring[j + 1] > y &&
        x < ring[i] + ((y - ring[i + 1]) * (ring[j] - ring[i])) / (ring[j + 1] - ring[i + 1])
      )
        inside = !inside;
    }
    return inside;
  }
  for (const mobile of [false, true]) {
    const { ops } = record(entry, 39, mobile);
    const columns = ops.filter(([op]) => op === "column");
    assert.equal(columns.length, 4);
    for (const [, x, , z] of columns) assert.ok(contained(x, z));
    const spans = ops.filter(([op, , , , , , depth]) => op === "box" && depth > 10);
    assert.equal(spans.length, mobile ? 13 : 17);
    let height = -Infinity;
    for (const [, x, y, z] of spans) {
      assert.ok(contained(x, z));
      assert.ok(y > height);
      height = y;
    }
    assert.ok(height > 13 && height < 15);
    for (const f of others) assert.equal(record(f, 39, mobile).ops.length, 0);
  }
});

test("Corner lettering and the Mount Auburn shopfronts follow different City planes", () => {
  const words = new Map();
  for (const f of site(7288)) {
    for (const [op, , , , , , label] of record(f).ops) {
      if (op !== "sign") continue;
      assert.ok(!words.has(label), label);
      words.set(label, Math.round(f.bearing));
    }
  }
  assert.equal(words.get("ONE"), 127);
  assert.equal(words.get("BRATTLE"), 103);
  assert.equal(words.get("SQUARE"), 75);
  assert.equal(words.get("Daily Provisions"), 147);
  assert.equal(words.get("ABOUT THYME"), 147);
  assert.equal(words.get("VAN LEEUWEN ICE CREAM"), 57);
});

test("Five apparatus doors sit on the three west walls of Fire Headquarters", () => {
  const doors = [];
  for (const f of site(7936)) {
    const count = record(f).ops.filter(
      ([op, , , , width, height]) => op === "glass" && width > 10 && height > 11,
    ).length;
    if (!count) continue;
    assert.equal(Math.round(f.bearing), 280);
    assert.equal(f.base, 0);
    doors.push(count);
  }
  assert.deepEqual(doors, [3, 1, 1]);
});

test("The two upper ribbons of Gutman are behind their parallel supporting walls", () => {
  const slots = site(7793);
  const main = slots.filter((f) => f.w > 80 && !f.base);
  assert.equal(main.length, 2);
  for (const near of main) {
    const upper = slots.find((f) => f.w > 80 && f.base && Math.abs(f.bearing - near.bearing) < 1);
    assert.ok(upper);
    const retreat = (upper.Y - near.Y) * near.u - (upper.X - near.X) * near.v;
    assert.ok(retreat > 7.5 && retreat < 8.5);
    assert.ok(Math.abs(upper.base - near.h) < 0.1);
    assert.ok(record(upper).ops.filter(([op]) => op === "glass").length > 10);
  }
});

test("Each illustrated Harvard site has a matching documented City ID", () => {
  const notes = read("DISTRICT-HARVARD.md").toString("utf8");
  for (const [row, { id }] of Object.entries(studies))
    assert.ok(notes.includes(row + " · " + id), row + " " + id);
});
