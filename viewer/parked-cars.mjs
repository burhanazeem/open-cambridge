// Illustrations on estimated curb spaces. No car here is an observation.
import * as T from "three";
import { vehicleRandom } from "./vehicles.js";
import clearance from "./curb-clearance.json" with { type: "json" };

// Guesses for the street illustration, after checking where a whole car fits.
export const RESIDENTIAL_FILL = .70;
const OTHER_FILL = .45;
const PAINTS = [0xf3f1e9, 0xe1e5e8, 0x1e2226, 0x26292d, 0x44494f, 0x787e85, 0xa6aeb1, 0xc7cbce, 0x304763, 0x813639];
// Include the longest half-bodies plus the 8 ft fade at cell boundaries.
const CELL = 64, REACH = 34;
const cell = x => Math.floor(x / CELL), key = (i, j) => i + j * 4096;
const empty = [];

// Point on the centerline and its unit tangent, in local feet.
function beside(s, d) {
  let i = 1;
  while (i < s.along.length - 1 && s.along[i] < d) i++;
  const [ax, ay] = s.points[i - 1], [bx, by] = s.points[i], size = s.along[i] - s.along[i - 1] || 1, t = (d - s.along[i - 1]) / size;
  return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / size, (by - ay) / size];
}

// Test on the parked car's axes. Projecting both dimensions leaves room
// for the end of a longer or angled vehicle before it can clip the car.
function gap(c, x, y, dx, dy, half, width, moving = false) {
  const a = x - c.x, b = y - c.y;
  const dot = Math.abs(c.dx * dx + c.dy * dy), turn = Math.abs(c.dy * dx - c.dx * dy);
  const side = Math.abs(a * c.dy - b * c.dx) - (3.5 + width * dot + half * turn);
  if (side >= 0 && !moving) return Infinity;
  const along = Math.abs(a * c.dx + b * c.dy) - (c.size / 2 + half * dot + width * turn);
  // A turn can clear the side of the body before its end. Fade in
  // proportion to the distance the passing vehicle would travel to clear it.
  return side > 0 ? Math.max(along, 2 + side / Math.max(.05, turn)) : along;
}

// The simulation can reserve a space well before it comes into view.
// Query its cell, including neighboring bodies near the edge. Check the
// final adjusted position too. Keep the Mass Ave callback's original radius.
export function reserved(parked, s, d, off) {
  const [ax, ay, dx, dy] = beside(s, d), x = ax + dy * off, y = ay - dx * off;
  for (const c of parked(x, y)) {
    if (c.illustration ? gap(c, x, y, dx, dy, 12.5, 4.1) < 1 : (c.x - x) ** 2 + (c.y - y) ** 2 < 17 ** 2) return true;
  }
  return false;
}

export function curbInventory(streets, table = clearance) {
  const bits = atob(table.bits), cells = new Map();
  const at = (x, y) => cells.get(key(cell(x), cell(y))) ?? empty;
  let total = 0, slot = 0;
  if (streets.reduce((n, s) => n + s.spaces.length, 0) === table.spaces) {
    streets.forEach((s, k) => s.spaces.forEach(([d, off], n) => {
      const code = (bits.charCodeAt(slot >> 1) >> (4 * (slot & 1))) & 15;
      slot++;
      if (!code) return;
      const next = vehicleRandom(["parked", s.street, s.from, s.to, d, off].join("/"));
      if (next() >= (s.major === "0" ? RESIDENTIAL_FILL : OTHER_FILL)) return;
      const draw = next();
      const kind = draw < .42 ? "sedan" : draw < .78 ? "suv" : draw >= .94 && !(code & 1) ? "van" : "wagon";
      const color = PAINTS[Math.floor(next() * PAINTS.length)], size = kind === "van" ? 20 : 16;
      const [ax, ay, dx, dy] = beside(s, d + table.shifts[(code - 1) >> 1]);
      const along = next() - .5, side = off + (next() - .5) * .2;
      const x = ax + along * dx + side * dy, y = ay + along * dy - side * dx;
      if (at(x, y).some(c => gap(c, x, y, dx, dy, size / 2, 3.5) < 2)) return;
      const car = { x, y, dx, dy, heading: Math.atan2(dx, dy), size, kind, color, id: "parked/" + k + "/" + n, illustration: true };
      for (let i = cell(x - REACH); i <= cell(x + REACH); i++) for (let j = cell(y - REACH); j <= cell(y + REACH); j++) {
        const id = key(i, j);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(car);
      }
      total++;
    }));
  }

  function within(x, y, range, limit) {
    const group = new Set(), distance = c => (c.x - x) ** 2 + (c.y - y) ** 2;
    for (let i = cell(x - range); i <= cell(x + range); i++) for (let j = cell(y - range); j <= cell(y + range); j++)
      for (const c of cells.get(key(i, j)) ?? empty) if (distance(c) <= range ** 2) group.add(c);
    return [...group].sort((a, b) => distance(a) - distance(b)).slice(0, limit);
  }
  return { at, within, total };
}

// Use the same body, paint, tire shade and coordinate convention as Walk
// traffic. A stationary row doesn't need its matrices rewritten each frame.
export function parkingLayer(scene, streets, terrain, phone, { paintwork, shape, shading }) {
  const inventory = curbInventory(streets), group = new T.Group(), batches = new Map();
  const limit = phone ? 22 : 50, range = phone ? 210 : 350;
  const material = paintwork(), shade = shading(limit), pose = new T.Object3D(), tint = new T.Color();
  shade.count = 0;
  shade.name = "Parked cars · contact shade";
  group.name = "Illustrative parked cars";
  group.visible = false;
  group.add(shade);
  scene.add(group);
  let lastX = Infinity, lastY = Infinity, lastTerrain, selected = [], shown = [];
  const hidden = new Set(), fades = new Map();
  function batch(kind, detailed) {
    const name = (detailed ? "close-" : "") + kind;
    if (!batches.has(name)) {
      const g = shape(kind, detailed);
      g.setAttribute("tint", new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4));
      g.setAttribute("roll", new T.InstancedBufferAttribute(new Float32Array(limit * 2), 2));
      const mesh = new T.InstancedMesh(g, material, limit);
      mesh.count = 0;
      mesh.name = "Parked " + name;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.raycast = () => {};
      group.add(mesh);
      batches.set(name, mesh);
    }
    return batches.get(name);
  }

  function draw() {
    for (const mesh of batches.values()) mesh.count = 0;
    let details = phone ? 2 : 5;
    for (const [i, c] of shown.entries()) {
      const close = details && (c.kind === "suv" || c.kind === "sedan") &&
        (c.x - lastX) ** 2 + (c.y - lastY) ** 2 < (phone ? 60 : 90) ** 2;
      if (close) details--;
      const mesh = batch(c.kind, !!close), j = mesh.count++;
      const [east, north] = terrain.enabled ? terrain.slopeAt(c.x, c.y) : [0, 0];
      pose.position.set(c.x, terrain.elevationAt(c.x, c.y) + .03, -c.y);
      pose.rotation.set(Math.atan(east * c.dx + north * c.dy), -c.heading, Math.atan(east * c.dy - north * c.dx), "YXZ");
      pose.scale.set(1, 1, 1);
      pose.updateMatrix();
      mesh.setMatrixAt(j, pose.matrix);
      tint.setHex(c.color);
      const distance = Math.hypot(c.x - lastX, c.y - lastY);
      const opacity = (fades.get(c) ?? 1) * (1 - T.MathUtils.smoothstep(distance, .85 * range, range));
      mesh.geometry.attributes.tint.setXYZW(j, tint.r, tint.g, tint.b, opacity);
      shade.instanceColor.setX(i, opacity);
      pose.position.y += .05;
      pose.scale.set(8.4, 1, c.size + 3.5);
      pose.updateMatrix();
      shade.setMatrixAt(i, pose.matrix);
    }
    for (const mesh of batches.values()) if (mesh.count)
      mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.tint.needsUpdate = true;
    shade.count = shown.length;
    shade.instanceMatrix.needsUpdate = shade.instanceColor.needsUpdate = true;
  }

  function update(x, y, visible, traffic = empty) {
    const changed = group.visible !== visible;
    group.visible = visible;
    if (!visible) return changed;
    const moved = changed || lastTerrain !== terrain.enabled || (lastX - x) ** 2 + (lastY - y) ** 2 > 12 ** 2;
    if (moved) {
      lastX = x;
      lastY = y;
      lastTerrain = terrain.enabled;
      selected = inventory.within(x, y, range, limit);
    }
    // Trips already parked when this layer was switched on keep their space.
    // On a narrow street a moving lane can also cross the illustrated strip.
    const wasFading = fades.size;
    hidden.clear();
    fades.clear();
    for (const o of traffic) {
      if (o.away >= 1 || Math.abs(o.pose.x - x) > range + 40 || Math.abs(o.pose.y - y) > range + 40) continue;
      const { x: a, y: b, heading } = o.pose;
      const nearby = inventory.at(a, b);
      if (!nearby.length) continue;
      const dx = Math.sin(heading), dy = Math.cos(heading);
      const width = o.kind === "truck" ? 4.1 : o.car?.service === "ambulance" ? 3.75 : 3.5;
      for (const c of nearby) {
        const feet = gap(c, a, b, dx, dy, o.size / 2, width, !o.parked);
        if (feet >= 8 || !selected.includes(c)) continue;
        // Fade before the bodies could touch. Only traffic does this.
        // Drive keeps the fixed obstacle all the way to impact.
        if (feet <= 2) hidden.add(c);
        else if (!o.parked) fades.set(c, Math.min(fades.get(c) ?? 1, T.MathUtils.smoothstep(feet, 2, 8)));
      }
    }
    const next = hidden.size ? selected.filter(c => !hidden.has(c)) : selected;
    const changedLayout = moved || next.length !== shown.length || (shown !== next && next.some((c, i) => c !== shown[i]));
    shown = next;
    // Reuse traffic's fade on the paint and shade. Only a change of cars
    // or positions needs a fresh shadow map.
    if (changedLayout || wasFading || fades.size) draw();
    return changedLayout;
  }

  function parked(x, y, avenue) {
    if (!group.visible) return avenue;
    // Drive needs only the visible cars. A space query uses a single cell.
    const cars = x === undefined ? shown : inventory.at(x, y);
    return avenue.length ? avenue.concat(cars) : cars;
  }
  return { group, update, parked };
}
