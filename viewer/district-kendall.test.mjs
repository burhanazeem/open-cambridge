import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readCity } from "./context.js";
import { ensureTiles, raiseLink, shellInputs } from "./houses.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { districtFrames } from "./district-frames.mjs";
import { draw, studies } from "./district-kendall.mjs";

// Load the real solids for these streets. Keep every request local.
async function snapshot() {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(readFileSync(new URL("../" + url, import.meta.url)));
  try {
    const { B, streets } = await readCity();
    const selected = B.filter((b) => studies[b[4]]);
    assert.equal(selected.length, Object.keys(studies).length);
    for (const b of selected) if (b[6]) assert.equal(await ensureTiles(...b.box), 0);
    const { houses } = shellInputs(selected, 1e5, 1e5);
    const models = new Map(houses.map((h) => [h.row, h.model]));
    const drawings = new Map();
    for (const b of selected) {
      const row = b[4],
        s = studies[row],
        model = models.get(row);
      assert.equal(b[0], s.id);
      assert.equal(!!model, !!b[6]);
      const shape = model ?? fallback(b, s.height ?? b[1]),
        roof = [];
      const size = dimensions(shape);
      if (!model) raiseLink(shape, s);
      const { faces } = wallPlanes(shape, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, s, streets);
      drawings.set(row, { faces, roof, frames });
    }
    return { drawings, roads: streets.roads };
  } finally {
    globalThis.fetch = original;
  }
}
const { drawings, roads } = await snapshot();

function trace(row, fine = true) {
  const { frames, faces, roof } = drawings.get(row);
  const captured = { glass: [], sign: [], apron: [], form: [], column: [] };
  for (const { f: frame } of frames) {
    const f = { ...frame, fine, mobile: !fine, dist: fine ? 38 : 210 };
    if (f.front) Object.assign(f, { roof, walls: faces });
    const pen = { box() {} };
    for (const key of Object.keys(captured)) pen[key] = (...p) => captured[key].push({ f, p });
    draw(f, pen, studies[row]);
  }
  return captured;
}

function inside([x, y], rim) {
  let hit = false;
  for (let j = rim.length - 1, i = 0; i < rim.length; j = i++) {
    const [a, b] = rim[j],
      [c, d] = rim[i];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}

test("The firehouse sash corners land on the inset dormer and three rear gables", () => {
  const { faces } = drawings.get(14051);
  const panes = trace(14051).glass.filter(({ f, p }) => f.front && p[2] < 0);
  assert.equal(panes.length, 8);
  for (const {
    f,
    p: [cx, cy, z, w, h],
  } of panes) {
    const elevation = faces
      .map(([tri]) =>
        tri.map(([X, Y, y]) => [(X - f.X) * f.u + (Y - f.Y) * f.v, y, (X - f.X) * f.v - (Y - f.Y) * f.u]),
      )
      .filter((t) => t.every(([, , d]) => d < z && d > z - 0.29));
    for (const x of [cx - w / 2, cx + w / 2])
      for (const y of [cy, cy + h]) {
        assert.ok(
          elevation.some((tri) => inside([x, y], tri)),
          `no wall at ${x}, ${y}, ${z}`,
        );
      }
  }
});

test("The green tower caps retain the surveyed vertices", () => {
  for (const row of [14503, 17037]) {
    const caps = trace(row, false).form.filter(({ p }) => p[3] === "plan");
    assert.equal(caps.length, 4);
    const vertices = drawings.get(row).roof.flat();
    for (const {
      f,
      p: [tri],
    } of caps)
      for (const [x, h, z] of tri) {
        const X = f.X + f.u * x + f.v * z,
          Y = f.Y + f.v * x - f.u * z;
        assert.ok(vertices.some(([a, b, c]) => Math.hypot(X - a, Y - b) < 0.005 && h > c && h < c + 0.06));
      }
  }
});

test("Address signs and storefronts occupy the intended street faces", () => {
  for (const [row, label, bearing] of [
    [14252, "PRB  BOULANGERIE", 113.3],
    [14297, "BATIFOL", 112.5],
    [16849, "101  MAIN", 185.4],
    [17773, "245", 185.4],
    [17773, "255 MAIN", 185.4],
    [14384, "1  HAMPSHIRE", 191],
    [14502, "201  BROADWAY", 207.84],
    [17891, "30", 46.11],
    [16857, "CAFE  LUNA", 291.59],
    [16857, "350", 287.9],
  ]) {
    for (const fine of [true, false]) {
      const signs = trace(row, fine).sign.filter(({ p }) => p[5] === label);
      assert.equal(signs.length, 1, label);
      assert.ok(Math.abs(signs[0].f.bearing - bearing) < 0.6, label);
    }
  }
});

function bounds(rim) {
  const x = rim.map((p) => p[0]),
    y = rim.map((p) => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
}
function cross([x, y], [X, Y], [a, b]) {
  return (X - x) * (b - y) - (Y - y) * (a - x);
}
function intersects(a, b, c, d) {
  return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
}
function edges(rim) {
  return rim.map((a, i) => [a, rim[(i + 1) % rim.length]]);
}

test("Mapped road polygons stay clear of illustrated approaches", () => {
  const index = roads.map((poly) => {
    const rings = poly.map((r) =>
      Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i] / 10, r[2 * i + 1] / 10]),
    );
    return { rings, box: bounds(rings[0]) };
  });
  let count = 0;
  for (const row of drawings.keys())
    for (const {
      f,
      p: [path],
    } of trace(row).apron) {
      count++;
      assert.ok(f.front && !f.base);
      const pad = path.map(([x, z]) => [f.X + x * f.u + z * f.v, f.Y + x * f.v - z * f.u]);
      const [l, b, r, t] = bounds(pad);
      for (const {
        rings,
        box: [L, B, R, T],
      } of index) {
        if (l > R || b > T || r < L || t < B) continue;
        assert.ok(
          !pad.some((p) => inside(p, rings[0]) && !rings.slice(1).some((rim) => inside(p, rim))),
          String(row),
        );
        for (const rim of rings) {
          assert.ok(!rim.some((p) => inside(p, pad)), String(row));
          const lines = edges(rim);
          for (const [a, c] of edges(pad))
            assert.ok(!lines.some(([p, q]) => intersects(a, c, p, q)), String(row));
        }
      }
    }
  assert.equal(count, 20);
});

test("Upper storefront returns and towers face away from their own cross section", () => {
  // Surveyed frames above the ground footprint. Bearings were checked by
  // parity rays on either side at three positions and three different heights.
  // Record the true exterior, including the two returns into the Zinc setback.
  const exterior = [
    // Row, midpoint east and north, span, base, expected outward bearing.
    [7303, 9133.8, -1812.4, 98.8, 16.7, 214.2],
    [7303, 9009.8, -1768.7, 99.7, 16.7, 214.2],
    [7303, 9062.2, -1804.3, 25.5, 16.7, 214.2],
    [7303, 9150.7, -1863.1, 66.3, 16.7, 316.3],
    [17783, 9706.5, -1885.1, 25.1, 38.8, 128.1],
    [17783, 9839.8, -1842.7, 69, 38.8, 307.9],
    [14456, 5823.8, -4264.1, 11.6, 83.7, 227.9],
    [15496, 6052.7, -5736.6, 18.5, 14.5, 95.6],
    [15500, 6630, -5461.7, 26.2, 160.6, 185.6],
    [15500, 6631.5, -5522.6, 41.2, 160.6, 5.6],
    [15500, 6635.2, -5511.1, 21.2, 160.6, 5.5],
  ];
  for (const [row, x, y, width, base, bearing] of exterior) {
    const same = ({ f }) =>
      Math.abs(f.w - width) < 0.1 &&
      Math.abs(f.base - base) < 0.1 &&
      Math.hypot(f.X + 0.5 * f.w * f.u - x, f.Y + 0.5 * f.w * f.v - y) < 0.1;
    const frame = drawings.get(row).frames.find(same);
    assert.ok(frame && Math.abs(frame.f.bearing - bearing) < 0.1, `${row} at ${x}, ${y}`);
    if (row === 7303 || row === 17783)
      assert.ok(trace(row).glass.some(same), `no glazing on ${row} at ${x}, ${y}`);
  }
});

test("The southbound Kendall Gateway retains the roof perimeter and all 24 supporting shafts", () => {
  const row = 17920,
    { roof, frames } = drawings.get(row);
  for (const fine of [true, false]) {
    const { column, form, sign } = trace(row, fine);
    const soffit = form.filter(({ p }) => p[3] === "plan" && p[0].length === 23);
    assert.equal(soffit.length, 1);
    const {
      f,
      p: [edge],
    } = soffit[0];
    const plan = edge.map(([x, , z]) => [x, z]);
    for (const [x, h, z] of edge) {
      const X = f.X + x * f.u + z * f.v,
        Y = f.Y + x * f.v - z * f.u;
      assert.ok(
        roof.flat().some(([a, b, eave]) => Math.hypot(a - X, b - Y) < 0.005 && h < eave && eave - h < 1),
      );
    }
    const shafts = column.filter(({ p }) => p[4] > 20);
    assert.equal(shafts.length, 24);
    for (const {
      p: [x, y, z, w, h],
    } of shafts) {
      assert.ok(y < 0 && y + h >= edge[0][1]);
      for (const q of [-1, 1]) {
        assert.ok(inside([x + (q * w) / 2, z], plan));
        assert.ok(inside([x, z + (q * w) / 2], plan));
      }
    }
    assert.equal(sign.filter(({ p }) => p[5].startsWith("RED LINE")).length, 2);
  }
  // If a later model drops or relocates the roof, decline the override.
  const { f } = frames.find(({ f }) => f.front);
  assert.equal(draw({ ...f, roof: [] }, {}, studies[row]), false);
  assert.equal(draw({ ...f, bearing: f.bearing + 1, roof }, {}, studies[row]), false);
});

test("The two City records for the Broadway link both keep the road visible", () => {
  const link = drawings.get(15504),
    study = studies[15504];
  assert.equal(study.type, "OVHD-WALKWAY");
  assert.ok(study.canopy && study.seams);
  assert.ok(link.frames.every(({ f }) => Math.abs(f.base - 26.2) < 0.01));
  assert.ok(link.faces.every(([tri]) => tri.every(([, , h]) => h > 26)));
  const soffit = trace(15504).form;
  assert.equal(soffit.length, link.roof.length);
  for (const {
    f,
    p: [path, d],
  } of soffit)
    for (const [x, y, z] of path) {
      const X = f.X + f.u * x + f.v * (z + d),
        Y = f.Y + f.v * x - f.u * (z + d);
      assert.ok(Math.abs(f.base + y - 26.2) < 0.01);
      assert.ok(link.roof.some((tri) => tri.some(([a, b]) => Math.hypot(a - X, b - Y) < 0.005)));
    }
  const panes = trace(14384).glass.filter(({ f }) => f.w > 100 && Math.abs(f.base - 26.5) < 0.1);
  assert.ok(panes.length > 26);
  for (const {
    f,
    p: [, y],
  } of panes)
    assert.ok(f.base + y > 29);
});
