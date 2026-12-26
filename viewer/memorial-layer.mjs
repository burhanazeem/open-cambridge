// The park, paths, river, buildings and architectural studies have one
// implementation. Only the time trial needs a graded roadway and race gates.
import * as T from "three";
import route from "../walk/memorial-route.json" with { type: "json" };
import inventory from "../walk/memorial-park.json" with { type: "json" };
import { addPark } from "./memorial-park.mjs";
import { addRiver } from "./memorial-river.mjs";
import { riverWater, isCharles } from "./memorial-water.mjs";
import { addLandmarks } from "./memorial-landmarks.mjs";
import { finishNow } from "./slices.mjs";
import { oneShotWorker } from "./one-shot-worker.mjs";
import { atlasBytes, buildingFinish } from "./memorial-buildings-finish.mjs";
import { buildingSectors } from "./memorial-buildings.mjs";
import { addPaths, walkExclusions } from "./memorial-paths.mjs";
import { addWaterfront } from "./memorial-waterfront.mjs";

export function riverPark(scene, flat = false) {
  const bank = new T.Group();
  bank.name = "Cambridge waterfront";
  bank.userData.autumn = addPark(bank, route).userData.autumn;
  addPaths(bank, route, undefined, flat);
  addRiver(bank, route);
  addWaterfront(bank, route, { flat });
  scene.add(bank);
  return bank;
}
const contains = (table) => {
  const set = new Set(table.map(([x, y]) => x + "/" + y));
  return ([x, y]) => set.has(x + "/" + y);
};
const planted = contains([...inventory.trees, ...walkExclusions]),
  lit = contains([...inventory.lamps, ...walkExclusions]);
export function localStreets(streets) {
  return {
    ...streets,
    riverWater,
    isCharles,
    lights: (streets.lights || []).filter((p) => !lit(p)),
    trees: streets.trees.filter((p) => !planted(p)),
  };
}
export function nearMemorial(x, y, radius = 525) {
  return memorialDistance(x, y) < radius;
}
export function memorialDistance(x, y) {
  let best = Infinity;
  for (let i = 1; i < route.length; i++) {
    const [a, b] = route[i - 1],
      dx = route[i][0] - a,
      dy = route[i][1] - b;
    const k = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (x - a - dx * k) ** 2 + (y - b - dy * k) ** 2);
  }
  return Math.sqrt(best);
}

// Load the detailed mesh cache only when entering the corridor. Walk can
// always show the original tiles, including if the optional layer is offline.
let loading, finish;
export function memorialRecords() {
  return (loading ??= fetch("walk/memorial-buildings.json?v=@@MEMORIAL@@", { signal: AbortSignal.timeout?.(8000) })
    .then((r) => {
      if (!r.ok) throw Error("Could not load the Memorial Drive buildings");
      return r.json();
    })
    .then((data) => new Map(data.map((b) => [b[0], b])))
    .catch((e) => {
      console.warn(e);
      loading = null;
      return null;
    }));
}
// The full circuit can prepare this shared texture while the clock is stopped.
// Walk continues to allocate it only after a successful waterfront lookup.
export function bankFinish(renderer, pixels) {
  if (!finish) {
    finish = buildingFinish(renderer, pixels);
    finish.userData.shared = true;
  }
  return finish;
}

const mit = new Map([
  [17066, "668-1"],
  [17068, "668-2"],
  [17067, "668-3"],
  [17172, "668-4"],
  [17173, "668-10"],
]);
const requestPaint = oneShotWorker(data => data instanceof Uint8Array && data.byteLength === atlasBytes);

export function illustrateBank(group, nearby, byRow, records, skip, reserved) {
  return finishNow(illustrateBankSteps(group, nearby, byRow, records, skip, reserved));
}

export function* illustrateBankSteps(group, nearby, byRow, records, skip, reserved = new Set(), renderer, launch) {
  const rows = new Set(),
    selection = [];
  const eligible = (b) => b && !skip.has(b[0]) && !reserved.has(b[4]);
  for (const b of nearby) {
    const data = records.get(b[4]);
    if (!data || data[7] !== b[0] || !eligible(b)) continue;
    rows.add(b[4]);
    selection.push(data);
  }
  if (selection.length) {
    // Only allocate after a real match. Approaching Carleton can bring in
    // just two buildings but they use the entire waterfront texture array.
    if (!finish && launch && typeof OffscreenCanvas !== "undefined") {
      const pending = requestPaint(launch);
      if (pending) {
        const pixels = yield pending;
        bankFinish(renderer, pixels);
        yield;
      }
    }
    const material = bankFinish();
    for (const sector of buildingSectors(route, selection).values()) {
      const mesh = sector.finish(material);
      const ids = (mesh.userData.rows = new Uint32Array(mesh.geometry.index.count / 3));
      sector.rows.forEach(([start, id], i) => ids.fill(id, start, sector.rows[i + 1]?.[0] ?? ids.length));
      group.add(mesh);
    }
  }
  // Building 1 has a separate Mass Ave facade. In the overlap keep the
  // other four wings, including the dome, with the waterfront model.
  const avenueFront = reserved.has(17066);
  const court =
    nearby.some((b) => mit.has(b[4])) &&
    [...mit].every(([id, key]) => {
      const b = byRow.get(id);
      return b?.[0] === key && !skip.has(key) && (id === 17066 || !reserved.has(id));
    });
  if (court) for (const row of mit.keys()) if (!reserved.has(row)) rows.add(row);
  const walker = rows.has(3970) && byRow.get(3970)?.[0] === "668-50";
  if (court || walker) addLandmarks(group, { court, walker, avenueFront });
  return rows;
}
