// MIT details are generated from street-level and roof-level measurements
// on both sides of a tile boundary. Run against the local Walk snapshot.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readCity } from "./context.js";
import { dimensions, fallback, wallPlanes } from "./building-geometry.mjs";
import { ensureTiles, shellInputs } from "./houses.js";
import { districtFrames } from "./district-frames.mjs";
import { frontage } from "./district-frontage.mjs";
import { finishes } from "./district-wall.mjs";
import { createWalls } from "./roam.mjs";
import { studies, draw } from "./district-mit.mjs";
import { moorings } from "./memorial-river.mjs";
import { sample } from "./memorial-course.mjs";

async function campus() {
  const request = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL("../" + path, import.meta.url)));
  try {
    const { B, streets, water } = await readCity();
    const selected = B.filter((b) => Object.hasOwn(studies, b[4]));
    for (const b of selected) if (b[6]) assert.equal(await ensureTiles(...b.box.slice(0, 2)), 0);
    const { houses } = shellInputs(selected, 1e5, 1e5);
    const model = new Map(houses.map((h) => [h.row, h.model]));
    const sites = new Map();
    for (const b of selected) {
      const row = b[4],
        study = studies[row];
      const shape = model.get(row) ?? fallback(b, study.height);
      const roof = [];
      const { faces } = wallPlanes(shape, dimensions(shape), b[7]?.[2], b[8]?.[2], null, (t) => roof.push(t));
      const frames = districtFrames(b, faces, study, null).map((item) => item.f);
      assert.equal(frames[0].front, true);
      Object.assign(frames[0], { roof, walls: faces });
      sites.set(row, { b, frames, study });
    }
    return { sites, streets, water };
  } finally {
    globalThis.fetch = request;
  }
}

const { sites, streets, water } = await campus();
function trace(row, dist = 45, mobile = false) {
  const { frames, study } = sites.get(row);
  const list = [];
  for (const ref of frames) {
    const f = { ...ref, mobile, dist, fine: dist < (mobile ? 105 : 195) };
    const p = {};
    for (const name of ["box", "column", "glass", "form", "sign", "apron"]) {
      p[name] = (...args) => list.push({ ref, name, args });
    }
    if (!draw(f, p, study)) frontage(f, p, study);
  }
  return list;
}

const world = ({ X, Y, u, v }, x, z) => [X + x * u + z * v, Y + x * v - z * u];

test("MIT panes clear the minimum writer size and stay on their supporting wall", () => {
  for (const [row, { study, frames }] of sites) {
    if (study.crown) {
      assert.ok(Number.isInteger(study.crown[1]));
      assert.ok(finishes.includes(study.crown[2]));
    }
    assert.equal(draw({ ...frames[0], w: (study.minW ?? 3) - 0.1 }, {}, study), false);
    const close = trace(row),
      far = trace(row, 363, true);
    assert.ok(close.length >= far.length && close.length < 11000, String(row));
    const ring = close.find((op) => op.name === "form" && op.args[3] === "plan")?.args[0];
    for (const { ref: f, name, args } of close) {
      if (name !== "glass") continue;
      const [x, y, z, w, h] = args;
      assert.ok(w >= 0.25 && h >= 0.25, String(row));
      if (row === 16577 && args.length === 8) {
        // A point slightly behind each angled pane must be on the
        // measured polygon edge and the pane must face outwards.
        const turn = args[7],
          ux = Math.cos(turn),
          uz = -Math.sin(turn);
        assert.ok(y >= study.height && y + h <= 137.2);
        const wall = ring.find(([a, , b], i) => {
          const [c, , d] = ring[(i + 1) % ring.length];
          const length = Math.hypot(c - a, d - b);
          const projection = (x - a) * ux + (z - b) * uz;
          const gap = (z - b) * ux - (x - a) * uz;
          return (
            Math.abs((c - a) * ux + (d - b) * uz + length) < 0.01 &&
            projection + w / 2 < 0.1 &&
            projection - w / 2 > -length - 0.1 &&
            gap > 0.2 &&
            gap < 0.5
          );
        });
        assert.ok(wall, "reversed or misaligned upper glazing");
        continue;
      }
      // The inset west court at New Vassar is projected from a
      // separate, parallel wall onto the measured rear face.
      if (row === 17179 && z < 0) {
        const [a, b] = world(f, x, z);
        const s = 0.82904 * (a - 3566.5) + 0.55919 * (b + 7170.3);
        const d = 0.55919 * (a - 3566.5) - 0.82904 * (b + 7170.3);
        assert.ok(s > 133 && s < 203 && Math.abs(d + 47.11) < 0.1);
      } else assert.ok(x >= w / 2 - 0.12 && x + w / 2 <= f.w + 0.12, String(row));
      assert.ok(y >= -0.13 && y + h <= Math.max(f.left, f.right) + 0.32, String(row));
    }
  }
});

test("Surveyed stepped roofs stay inside the original City footprints", () => {
  const raised = [];
  for (const [row, { b, study }] of sites) {
    if (!study.peak) continue;
    raised.push(row);
    const source = fallback(b);
    const original = dimensions(source).h;
    const shell = dimensions(fallback(b, study.height)).h;
    assert.equal(original, study.sourceHeight);
    assert.ok(shell < study.peak && study.peak < original);
    const lot = createWalls([b]);
    for (const mobile of [false, true]) {
      const tops = trace(row, mobile ? 435 : 32, mobile).filter(
        ({ name, args: [, y, , , h] }) => name === "box" && Math.abs(y + h - study.peak) < 1e-3,
      );
      assert.ok(tops.length > 0);
      for (const {
        ref,
        args: [x, , z, w, , d, , , turn = 0],
      } of tops) {
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            const c = Math.cos(turn),
              a = Math.sin(turn);
            const cx = x + (c * s * w + a * t * d) * 0.5,
              cz = z + (-a * s * w + c * t * d) * 0.5;
            assert.ok(lot.inside(...world(ref, cx, cz)), String(row));
          }
      }
    }
  }
  assert.deepEqual(
    raised.sort((a, b) => a - b),
    [16577, 16586, 16949, 17486],
  );
  const main = createWalls([sites.get(16577).b]);
  const plan = trace(16577).find((op) => op.name === "form" && op.args[3] === "plan");
  for (const [x, , z] of plan.args[0]) assert.ok(main.inside(...world(plan.ref, x, z)));
});

function polygons(polys) {
  return createWalls(
    polys.map((poly) => {
      const bounds = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < poly[0].length; i += 2) {
        for (const j of [0, 1]) {
          const x = poly[0][i + j] * 0.1;
          bounds[j] = Math.min(bounds[j], x);
          bounds[j + 2] = Math.max(bounds[j + 2], x);
        }
      }
      return Object.assign([null, null, "BLDG", [poly]], { box: bounds });
    }),
  );
}

test("Short approach paving reaches a public path and stays out of the roadway", () => {
  const road = polygons(streets.roads);
  const sidewalk = polygons([...streets.walks, ...streets.footpaths]);
  let count = 0;
  for (const row of sites.keys()) {
    for (const {
      ref,
      name,
      args: [ring],
    } of trace(row)) {
      if (name !== "apron") continue;
      count++;
      const q = ring.map(([x, z]) => world(ref, x, z));
      assert.ok(
        q.every((p) => !road.inside(...p)),
        String(row),
      );
      assert.ok(
        q.some((p) => sidewalk.inside(...p)),
        String(row),
      );
    }
  }
  assert.ok(count >= 10);
});

test("Roof seams, the bell and the separate Edgerton entry survive a second visit", () => {
  const seams = trace(3795).filter(({ name, args }) => name === "box" && args[6] === 0x5d8780);
  assert.ok(seams.length > 100);
  const bell = trace(3798).filter(({ name, args }) => name === "column" && args[5] === 0x627570);
  assert.equal(bell.length, 5);
  const labels = (row) =>
    trace(row)
      .filter((op) => op.name === "sign")
      .map((op) => op.args[5]);
  assert.ok(!labels(17510).includes("143"));
  assert.deepEqual(labels(15695), ["143"]);
  for (const row of [3659, 3795, 3798, 15695, 17906]) {
    const sample = () => trace(row).map(({ name, args }) => [name, ...args]);
    const first = sample();
    trace(row, 353, true);
    assert.deepEqual(sample(), first);
  }
});

test("Short corner walls are glazed at Tang Hall and solid at Westgate", () => {
  const corners = (row) => trace(row).filter(({ name, ref }) => name === "glass" && ref.w < 22);
  assert.equal(corners(3474).length, 4 * 23);
  assert.equal(corners(3478).length, 0);
  for (const row of [15775, 15776, 16562, 16563]) {
    const wings = trace(row).filter((op) => op.name === "glass");
    assert.ok(wings.every((op) => op.ref.w > 100));
    const landings = wings.filter((op) => op.args[5] === 3);
    assert.equal(landings.length, row === 15775 || row === 16563 ? 3 : 2);
  }
});

test("Westgate garden shells keep the long walls' brick finish and the closer return colors", () => {
  const pen = { box() {}, glass() {}, column() {} };
  for (const row of [15775, 15776, 16562, 16563]) {
    const { frames, study } = sites.get(row);
    assert.equal(study.kind, "brick");
    assert.equal(study.tone, 0xaa6450);
    for (const frame of frames) {
      const f = { ...frame, dist: 45, mobile: false, fine: true };
      assert.ok(draw(f, pen, study));
      assert.equal(f.kind, "brick");
      assert.equal(f.tone, f.w < 44 ? 0xaa604b : study.tone);
    }
  }
});

test("The boathouse entrance fits the bank opening and the floating docks stay in clear water", () => {
  const ops = trace(3488);
  const entrance = ops.find((op) => op.name === "apron");
  const f = entrance.ref;
  assert.ok(f.bearing > 334 && f.bearing < 336);
  const points = entrance.args[0];
  const toLocal = (x, y) => [(x - f.X) * f.u + (y - f.Y) * f.v, (x - f.X) * f.v - (y - f.Y) * f.u];
  // Check the near end of each retaining wall, in the same wall frame
  // used by the drawing. The seven-foot half-width includes the railings.
  for (const id of [7602, 7603]) {
    const [, kind, width, line] = streets.perimeters.walls.find((a) => a[0] === id);
    assert.equal(kind, "RETWALL");
    const edges = [];
    for (let i = 0; i < line.length; i += 2) {
      const [x, z] = toLocal(line[i] / 10, line[i + 1] / 10);
      if (Math.abs(z - 15) < 1) edges.push(x);
    }
    const near = edges.sort((a, b) => Math.abs(a - f.w / 2) - Math.abs(b - f.w / 2))[0];
    assert.ok(id === 7602 ? near + width / 2 < points[0][0] : near - width / 2 > points[1][0]);
  }
  const { bikePath } = JSON.parse(readFileSync(new URL("../walk/memorial-paths.json", import.meta.url)));
  const riders = bikePath
    .map(([x, y]) => toLocal(x, y))
    .filter(([x]) => x > points[0][0] - 1 && x < points[1][0] + 1);
  assert.ok(riders.length && riders.every(([, z]) => z > points[2][1] + 6));
  const docks = ops.filter(({ name, args: [, y, , w, , d] }) => name === "box" && y < -4 && w > 4 && d > 55);
  assert.equal(docks.length, 4);
  const river = polygons(water);
  for (const {
    ref,
    args: [x, , z, w, , d],
  } of docks) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        assert.ok(river.inside(...world(ref, x + (i * w) / 2, z + (j * d) / 2)));
      }
    const [a, b] = world(ref, x, z);
    for (const [station, offset, length] of moorings) {
      const boat = sample(station, -offset);
      assert.ok(Math.hypot(a - boat.x, b - boat.y) > length + Math.hypot(w, d) / 2);
    }
  }
});
