// Check the fitted decoration using Walk's records and City solids.
// These tests also run without a WebGL context.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readCity } from "./context.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { ensureTiles, shellInputs, raiseLink } from "./houses.js";
import { districtFrames } from "./district-frames.mjs";
import { districtHeight, districtStudy } from "./districts.mjs";
import { frontage } from "./district-frontage.mjs";
import { draw, studies } from "./neighborhood-tech.mjs";

async function groundTruth() {
  const request = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { B, streets } = await readCity();
    const rows = B.filter((b) => Object.hasOwn(studies, b[4]));
    await Promise.all(rows.filter((b) => b[6]).map((b) => ensureTiles(b.box[0], b.box[1])));
    const { houses } = shellInputs(rows, 1e5, 1e5);
    const models = new Map(houses.map((h) => [h.row, h.model]));
    return new Map(
      rows.map((b) => {
        const row = b[4],
          s = studies[row],
          roof = [];
        const model = b[6] ? models.get(row) : fallback(b, s.height);
        const size = dimensions(model, s.supported);
        if (s.soffit) raiseLink(model, s);
        const { faces } = wallPlanes(model, size, b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
        const frames = districtFrames(b, faces, s, streets).map((a) => a.f);
        if (s.seams) Object.assign(frames[0], { roof, walls: faces });
        return [row, { frames, roof, b, s }];
      }),
    );
  } finally {
    globalThis.fetch = request;
  }
}
const sites = await groundTruth();

function trace(row, dist = 32, mobile = false) {
  const { frames, s } = sites.get(row);
  const commands = [];
  for (const frame of frames) {
    const f = { ...frame, dist, mobile, fine: dist < (mobile ? 105 : 195) };
    const pen = {};
    for (const op of ["apron", "column", "box", "glass", "sign", "form"])
      pen[op] = (...args) => commands.push({ frame, op, args });
    assert.ok(draw(f, pen, s) || frontage(f, pen, s), String(row));
  }
  return commands;
}

test("A new survey or supplied peak retires the W88 drawing", () => {
  const { b, s } = sites.get(17913);
  assert.equal(b[1], null);
  assert.equal(b[6][0], "2023-04-08");
  assert.equal(b[6][4], 21.662);
  assert.equal(districtStudy(b), s);
  assert.equal(districtHeight(b), 100);
  const newer = b[6].with(0, "2025-01-01");
  for (const next of [b.with(1, 100), b.with(6, newer), b.with(6, b[6].with(4, 60)), b.with(6, null)])
    assert.equal(districtStudy(next), undefined);
});

function planArea(path) {
  let twice = 0;
  path.forEach(([x, z], i) => {
    const next = path[(i + 1) % path.length];
    twice += x * next[1] - z * next[0];
  });
  return Math.abs(twice) / 2;
}

test("The two W88 roofs close the actual plan and the distant shell retains every edge", () => {
  const { frames, roof } = sites.get(17913);
  assert.equal(frames.length, 15);
  const full = trace(17913),
    far = trace(17913, 603);
  const area = roof.reduce((sum, t) => sum + planArea(t), 0);
  const caps = (commands, y) =>
    commands
      .filter(({ op, args }) => op === "form" && args[3] === "plan" && args[0][0][1] === y)
      .reduce((sum, { args }) => sum + planArea(args[0].map(([x, , z]) => [x, z])), 0);
  assert.ok(area > 19000 && area < 25500);
  assert.ok(Math.abs(caps(full, 60) - area) < 0.05);
  assert.ok(caps(full, 100) > 0.4 * area && caps(full, 100) < 0.49 * area);
  assert.equal(caps(full, 60), caps(far, 60));
  assert.equal(caps(full, 100), caps(far, 100));
  assert.ok(far.length < 105 && !far.some((c) => c.op === "glass" || c.op === "sign"));
  for (const edge of frames)
    assert.ok(
      far.some(
        ({ frame, op, args }) =>
          frame === edge &&
          op === "box" &&
          args[3] >= frame.w &&
          args[1] <= frame.h &&
          args[1] + args[4] >= 59.99,
      ),
    );
  assert.deepEqual(full, trace(17913));
});

test("Theater Arts address and W92 canopy are attached to the appropriate return", () => {
  assert.ok(
    trace(16560).some(
      ({ frame, op, args }) => op === "sign" && args[5] === "345" && frame.w > 89 && frame.w < 90,
    ),
  );
  assert.ok(
    trace(3480).some(
      ({ frame, op, args }) => op === "sign" && args[5] === "W92" && frame.w > 16 && frame.w < 17,
    ),
  );
  assert.ok(
    trace(3482).some(
      ({ frame, op, args }) =>
        op === "sign" && args[5] === "325" && frame.w > 288 && Math.abs(args[0] - 160) < 6,
    ),
  );
});

test("New windows fit their hosts, including narrow returns, and simplify with distance", () => {
  let failures = [];
  for (const [row, { frames, s }] of sites) {
    try {
      assert.ok(frames.length);
      assert.equal(draw({ ...frames[0], w: 2.1 }, {}, s), false);
      const first = trace(row);
      assert.ok(first.length < 8000, "excessive detail " + first.length);
      for (const list of [first, trace(row, 38, true), trace(row, 390, true)]) {
        assert.ok(first.length >= list.length);
        for (const { op, frame: f, args: a } of list) {
          if (op !== "glass") continue;
          const [x, y, z, w, h] = a;
          assert.ok(w >= 0.25 && h >= 0.25 && Number.isFinite(z));
          if (row === 4543 && f.front && h > 11) {
            // Single door, two wall planes. Project the neighboring tower
            // back to this wall rather than splitting the glass at a seam.
            const left = x < f.w / 2;
            const frame = frames.find(
              (q) => !q.front && Math.abs(q.bearing - f.bearing) < 0.2 && q.X > f.X === left,
            );
            assert.ok(frame);
            const start = (frame.X - f.X) * f.u + (frame.Y - f.Y) * f.v;
            assert.ok(left ? Math.abs(start + frame.w) < 0.4 : Math.abs(start - f.w) < 0.4);
            assert.ok(x - w / 2 >= Math.min(start, 0) && x + w / 2 <= Math.max(f.w, start + frame.w));
            assert.ok(y + h < Math.min(frame.h, f.h));
          } else if (row === 3543 && f.front && a[7]) {
            // These panes land on the back of the upper bar over the
            // lower wing. The ground-level frame supplies the local axes.
            assert.ok(x - w / 2 > 31 && x + w / 2 < 81.3 && y > 33.1);
            const rear = -61.4 + ((x - 31) * 1.4) / 50.3;
            assert.ok(rear - z > 0.16 && rear - z < 0.27 && Math.abs(a[7] - (Math.PI + 0.028)) < 0.001);
          } else assert.ok(x - w / 2 >= -0.14 && x + w / 2 <= f.w + 0.14, "span " + [f.w, x, w]);
          if (row === 3819 && f.front && y > 16) {
            // The top window is below the ridge on the gable end,
            // above the common origin of the two side eaves.
            assert.ok(Math.abs(x - 11.13) < 0.04 && y + h < 25 && w < 4.8);
            continue;
          }
          if (row === 3687 && z < 0) {
            // Two short frames share the visible dormers on the mansard.
            assert.ok(Math.abs(f.bearing - 127.6) < 0.2 && Math.abs(z + 0.51) < 0.01);
            const a = x + (f.base > 15 ? 13.1 : 29.8);
            assert.ok([21.9, 27.7, 41.3, 49.1].some((c) => Math.abs(a - c) < 0.07));
            assert.ok(y + f.base > 26.1 && y + h + f.base < 31.89);
            continue;
          }
          if (row === 4213 && z < 0) {
            // The two dormers occupy the roof above this eave. Their
            // faces sit nearly two feet behind the main facade.
            assert.ok(f.w > 145 && f.w < 146 && Math.min(Math.abs(x - 39), Math.abs(x - 81)) + w / 2 < 10.23);
            assert.ok(y >= 38.16 && y + h < 43.24 && z < -1.2 && z > -1.94);
            continue;
          }
          const limit = s.peak ?? Math.max(f.left, f.right);
          assert.ok(y >= -0.2 && y + h <= limit + 0.18, "rise " + [limit, y, h]);
        }
      }
    } catch (e) {
      failures.push([row, s.name, e.message]);
    }
  }
  assert.deepEqual(failures, []);
});

test("Skywalks have no decorative parts in the passage below", () => {
  const heights = [
    [3453, 28],
    [3455, 44],
    [3456, 41],
    [3458, 42.5],
    [3459, 16],
    [3460, 18.3],
    [3461, 42.5],
    [3462, 20.6],
    [15689, 17.7],
  ];
  for (const [row, y] of heights) {
    const { frames, s, roof, b } = sites.get(row);
    const calls = trace(row);
    assert.equal(b[2], "OVHD-WALKWAY");
    assert.equal(districtStudy(b), s);
    assert.ok(
      frames.every((f) => Number.isFinite(f.base) && Math.abs(f.base - y) < 0.4),
      String(row),
    );
    const plan = calls.filter((c) => c.op === "form" && c.args[3] === "plan");
    if (!s.supported) {
      assert.ok(roof.length >= 2 && roof.length === plan.length);
      for (const c of plan) assert.ok(c.args[0].every(([, y]) => y === 0));
    } else {
      assert.equal(b[6][0], "2018-04-12");
      assert.equal(b[6][4], 53.66);
      assert.equal(districtStudy(b.with(6, b[6].with(4, 62))), undefined);
    }
    for (const c of calls) if (c.op !== "form") assert.ok(c.args[1] >= 0);
  }
});

test("Fins taper at the Ragon roof and shed return panels on distant walls", () => {
  const close = trace(17905),
    far = trace(17905, 370, true);
  const fins = (list) =>
    list.filter(({ op, args, frame }) => op === "form" && !args[3] && args[0].length === 6 && frame.h > 28);
  const blades = fins(close);
  assert.ok(blades.length > 90);
  assert.equal(blades.length, fins(far).length);
  for (const {
    frame: f,
    args: [points],
  } of blades) {
    const [[a, low], [, mid], [b, high], [center, , ridge]] = points;
    assert.ok(high >= mid && mid >= low && ridge > points[2][2]);
    assert.ok(Math.abs(b - center) > Math.abs(a - center));
    assert.ok(high <= Math.max(f.left, f.right) + 0.15);
  }
  assert.ok(close.some(({ op, args, frame }) => op === "form" && args[3] === "side" && frame.h > 28));
  assert.ok(!far.some(({ op, args, frame }) => op === "form" && args[3] === "side" && frame.h > 28));
});

test("Church and hotel have a single projecting entrance, and the tower lobby follows its low return", () => {
  const vestibule = trace(14120).filter(
    ({ op, args, frame }) => frame.front && op === "form" && args[3] === "plan",
  );
  assert.equal(vestibule.length, 2);
  const signs = (n, label) =>
    trace(n)
      .filter(({ op, args }) => op === "sign" && args[5] === label)
      .map((a) => a.frame);
  assert.equal(signs(17168, "LE MÉRIDIEN").length, 1);
  for (const [row, number] of [
    [14041, "45"],
    [4327, "75"],
  ])
    assert.equal(signs(row, number).length, 1);
  const entry = signs(16948, "100");
  assert.equal(entry.length, 1);
  assert.ok(entry[0].front && entry[0].h < 12 && entry[0].w > 18 && entry[0].w < 20);
});

test("Illustrated garage roofs stay below the parent towers and require the measured source value", () => {
  for (const [row, roof, peak] of [
    [4142, 66, 94],
    [4221, 64, 78],
    [14033, 29, 81],
    [4325, 16.2, 16.2],
  ]) {
    const { b, s } = sites.get(row);
    assert.ok(!b[6] && s.sourceHeight > peak);
    assert.equal(districtStudy(b), s);
    assert.equal(districtStudy(b.with(1, roof)), undefined);
    assert.equal(s.height, roof);
    assert.equal(s.peak ?? s.height, peak);
    if (s.peak)
      for (const distance of [40, 610]) {
        const boxes = trace(row, distance).filter((a) => a.op === "box");
        const top = Math.max(...boxes.map((c) => c.args[1] + c.args[4]));
        assert.ok(Math.abs(top - peak) < 0.35);
      }
  }
});

test("Only double-height Pacific corner terraces get the upper railing slab", () => {
  const commands = trace(4136);
  const notches = commands.filter(({ op, args }) => op === "box" && args[1] === 11.67);
  assert.ok(notches.length);
  assert.ok(notches.every(({ frame: f, args }) => f.base >= 28 && f.h >= 20 && args[4] > 7));
});

test("The 2018 loft receives one small roof volume inside the measured 2021 limits", () => {
  const { s, b } = sites.get(3903);
  assert.equal(districtStudy(b), s);
  assert.equal(b[6][4], 16.588);
  assert.equal(districtStudy(b.with(6, b[6].with(0, "2024-01-01"))), undefined);
  assert.equal(districtStudy(b.with(6, b[6].with(4, 27))), undefined);
  for (const d of [35, 710]) {
    const records = trace(3903, d).filter(({ op, args }) => op === "box" && args[1] + args[4] > 26.99);
    assert.equal(records.length, 1);
    const {
      frame,
      args: [x, y, z, w, h, depth],
    } = records[0];
    assert.ok(frame.front && frame.w > 92 && frame.w < 94);
    assert.ok(x - w / 2 > 59.5 && x + w / 2 < 84.6 && z - depth / 2 > -69 && z + depth / 2 < -41);
    assert.equal(y + h, 27.1);
  }
});

test("Both gables of 40 Erie and the short entrance at 200 Sidney keep their own glazing", () => {
  const label = (row, message) => trace(row).find(({ op, args }) => op === "sign" && args[5] === message);
  const Erie = label(3721, "40 ERIE");
  const Sidney = label(15801, "200 SIDNEY");
  assert.ok(Erie.frame.front && Erie.frame.w > 84 && Erie.frame.w < 85);
  assert.ok(Sidney.frame.front && Sidney.frame.w > 22 && Sidney.frame.w < 23);
  const peak = trace(3721).find(
    ({ op, args }) => op === "form" && args[0].length === 3 && args[0][1][0] === 56.5,
  );
  assert.equal(peak.frame, Erie.frame);
  assert.equal(peak.args[0][1][1], 27.69);
});

test("Putnam Green steps down behind the street wall and keeps its short entry walks inside Putnam Avenue", () => {
  const { s, b } = sites.get(3543);
  assert.equal(districtStudy(b), s);
  assert.equal(s.height, 33.1);
  assert.equal(s.peak, 42.8);
  const distance = trace(3543, 649);
  const caps = distance.filter((c) => c.op === "form" && c.args[3] === "plan");
  assert.equal(caps.length, 1);
  const area = planArea(caps[0].args[0].map(([x, , z]) => [x, z]));
  assert.ok(area > 6660 && area < 7460);
  for (const [x, y, z] of caps[0].args[0]) {
    assert.ok(x >= -30 && x <= 81.5 && z >= -65.5 && z < 2);
    assert.equal(y, 42.8);
  }
  const full = trace(3543);
  const walks = full.filter((c) => c.op === "apron");
  assert.equal(walks.length, 2);
  for (const { frame: f, args } of walks) {
    const edge = Math.max(
      ...args[0].map(
        ([x, d]) => 0.6077 * (f.X + x * f.u + d * f.v - 1599) + 0.7943 * (f.Y + x * f.v - d * f.u + 7917.3),
      ),
    );
    assert.ok(edge > 13 && edge < 15);
  }
  for (const { op, frame: f, args } of full) {
    if (op !== "glass" || args[1] < 33.1) continue;
    const z = args[2];
    const x = f.X + f.u * args[0] + f.v * z - 1599;
    const y = f.Y + f.v * args[0] - f.u * z + 7917.3;
    const depth = 0.6077 * x + 0.7943 * y;
    const at = -0.7943 * x + 0.6077 * y;
    assert.ok(depth >= (at < 22 ? -65.95 : -62.1), String([at, depth]));
  }
});

test("The paired apparatus doors span three City faces. The arched lights land between the two towers.", () => {
  const calls = trace(4543);
  const signs = calls.filter((c) => c.op === "sign").map((c) => c.args[5]);
  assert.ok(signs.includes("ENGINE CO. NO. 6") && signs.includes("HOSE NO. 6"));
  const panes = calls.filter((c) => c.op === "glass" && c.args[4] > 11);
  assert.equal(panes.length, 8);
  const at = panes.map((c) => c.args[0]).sort((a, b) => a - b);
  assert.ok(at[0] < -6 && at[7] > 18);
  assert.equal(calls.filter((c) => c.op === "glass" && c.frame.front && c.args[1] > 16).length, 3);
});

test("Three peaked arches at 56 Magazine, four round heads at Magazine and Putnam", () => {
  for (const [row, n, ht] of [
    [4410, 3, 56.74],
    [3867, 4, 49.52],
  ]) {
    const calls = trace(row);
    const arches = calls.filter(
      ({ op, args, frame: f }) =>
        op === "form" && args[0].length === 21 && Math.abs(f.base + args[0][0][1] - ht) < 0.15,
    );
    assert.ok(arches.length >= n * 2);
    assert.equal(
      arches.filter(
        (a) => a.frame.bearing > (row === 4410 ? 308 : 349) && a.frame.bearing < (row === 4410 ? 309 : 351),
      ).length,
      n,
    );
  }
});

test("The curved W92 roof has continuous panels, each with measurable area in plan", () => {
  for (const [distance, count] of [
    [35, 18],
    [235, 9],
  ]) {
    const faces = trace(3480, distance).filter(
      (c) => c.op === "form" && c.frame.front && c.args[3] === "plan",
    );
    assert.equal(faces.length, count);
    const sum = faces.reduce((sum, { args: [points] }) => {
      const area = planArea(points.map(([x, , d]) => [x, d]));
      assert.ok(area > 0);
      return sum + area;
    }, 0);
    assert.ok(Math.abs(sum - 16.4 * (7.45 - 0.06)) < 0.001);
  }
});

test("Gables and sloping roofs attach to the City eaves", () => {
  const forms = (row, fn) => trace(row).filter((c) => c.op === "form" && fn(c.args[0], c));
  const pitched = forms(4448, (_, c) => c.args[3] === "plan" && c.args[2] === studies[4448].roof);
  assert.equal(pitched.length, 2);
  const [a, b] = pitched.map((c) => c.args[0]);
  assert.deepEqual(a.slice(2), b.slice(2));
  assert.ok(a.every(([, y]) => y > 18.7 && y <= studies[4448].peak));
  const dormers = trace(3687).filter((c) => c.op === "glass" && c.args[2] < 0);
  assert.equal(dormers.length, 4);
  const pediment = forms(
    4133,
    (points) => points.length === 3 && points[1][0] === 30.03 && points[1][1] > 68,
  );
  assert.equal(pediment.length, 1);
  assert.ok(pediment[0].frame.front && pediment[0].frame.w > 60 && pediment[0].frame.w < 61);
  const shafts = trace(4133).filter((c) => c.frame.front && c.op === "column" && c.args[4] > 36);
  assert.equal(shafts.length, 4);
  for (const {
    args: [, , z, width],
  } of shafts)
    assert.ok(z - width / 2 > 0 && z + width / 2 < 5);
});

test("Erie entrance meets the existing gap between fences. The three courts use nine distinct door numbers.", () => {
  const path = trace(3951).find((c) => c.frame.front && c.op === "apron").args[0];
  const end = path.filter(([, z]) => z > 20);
  assert.equal(end.length, 2);
  assert.ok(end.every(([x]) => x > 6.7 && x < 22.4));
  const doors = [4254, 4236, 4197].flatMap((row) =>
    trace(row)
      .filter((c) => c.op === "sign")
      .map((c) => Number(c.args[5])),
  );
  assert.deepEqual(doors.sort(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("Each canted bay at the corner market has a closed roof above the walking surface", () => {
  const calls = trace(4070).filter((c) => c.frame.front);
  const caps = calls.filter((c) => c.op === "form" && c.args[3] === "plan" && c.args[0][0][1] > 30);
  assert.equal(caps.length, 3);
  for (const cap of caps) {
    const area = planArea(cap.args[0].map(([x, , z]) => [x, z]));
    assert.ok(area > 26 && area < 28);
  }
  const panes = calls.filter((c) => c.op === "glass" && Math.abs(c.args[7]) > 0.1);
  assert.equal(panes.length, 12);
  assert.ok(panes.every((c) => c.args[1] > 13 && c.args[2] < 3));
  for (const { op, args } of calls)
    if (op === "box" && args[2] + args[5] / 2 > 2.92) assert.ok(args[1] > 8.24);
});
