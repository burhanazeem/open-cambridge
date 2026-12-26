import { canopyLight, autumnVerge } from "./avenue-verge.mjs";
// Race and Walk share the same local coordinate system and rendering layers.
// Generate the next stretch ahead in small stages, then swap it in one frame.
import * as T from "three";
import { drawGround } from "./ground.js";
import { streetscape } from "./intersection.js";
import { courtPlantings } from "./neighborhood-gardens.mjs";
import { materials, sky } from "./finishes.js";
import { streetMaterials } from "./surfaces.js";
import { greenery } from "./green.js";
import { districtSites, districtLayer, districtHeight } from "./districts.mjs";
import { houses, ensureTiles, hasModel } from "./houses.js";
import { addLandmarks } from "./campus/landmarks.mjs";
import { avenueLayer, onAvenue } from "./avenue.mjs";
import { studyFor } from "./avenue-catalog.mjs";
import { campusCanopy } from "./avenue-campus.mjs";
import { reflectSky } from "./window-sky.js";
import { dispose, disposeMaterials } from "./dispose.js";
import { createLighting } from "./lighting.js";
import { plaza, plazaHeight } from "./circuit-plaza.mjs";
import { circuitWest, westHeight, westCanopy } from "./circuit-west.mjs";
import { riverPark, bankFinish, localStreets, illustrateBank, nearMemorial, memorialRecords } from "./memorial-layer.mjs";
import { readCity } from "./context.js";
import { roofField, streetShade } from "./avenue-light.mjs";
import { wrap } from "./circuit-course.mjs";

const frame = () => new Promise(requestAnimationFrame);
export async function createWorld(scene, renderer, course, mobile, progress) {
  const city = readCity();
  const spawn = course.sample(90);
  void ensureTiles(spawn.x, spawn.y);
  const sun = new T.DirectionalLight(),
    fill = new T.HemisphereLight(),
    dome = sky(scene);
  scene.add(sun, sun.target, fill);
  scene.background = new T.Color("#cfe6ee");
  scene.fog = new T.FogExp2("#e7e8dc", 0.0022);
  dome.scale.setScalar(1.46);
  const light = createLighting(sun, fill, dome, scene.fog, scene.background);
  light.corridor(true);
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -190, right: 190, bottom: -190, top: 190, near: 1, far: 650 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.08;
  sun.shadow.bias = -0.00039;
  renderer.shadowMap.enabled = light.set("autumn", false, mobile);
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const mats = materials();
  for (const v of Object.values(mats)) v.mat.userData.shared = true;
  reflectSky(mats.glass.mat, light.windowSky);
  const surfaces = [0, 1].map(() => streetMaterials(mats, mobile ? 512 : 768));
  const { B, water, streets } = await city,
    byRow = new Map(B.map((b) => [b[4], b]));
  const local = localStreets(streets);
  const allTrees = [streets, local].map((s) => s.trees.map(([x, y, r]) => [x / 10, y / 10, r || 11]));
  let river,
    slot = 0,
    current,
    waiting,
    next,
    generation = 0,
    shadow = -Infinity;
  const step = course.length / Math.ceil(course.length / 305);
  const parkSectors = [];
  // Fetch Walk's versioned records once on approach. A late or unavailable
  // waterfront file must never stall physics or the next block of City tiles.
  let records,
    approaching = false;
  function mountRiver() {
    river = riverPark(scene, true);
    river.userData.autumn.value = true;
    river.visible = false;
    river.updateMatrixWorld(true);
    river.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.isInstancedMesh ? m : m.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const b = g.boundingSphere.clone().applyMatrix4(m.matrixWorld);
      parkSectors.push([m, b.center, (b.radius + 1270) ** 2]);
    });
  }
  async function build(s, initial = false) {
    const { x, y } = course.sample(s);
    const group = new T.Group(),
      ground = new T.Group(),
      walls = new T.Group(),
      trees = new T.Group();
    group.add(ground, walls, trees);
    const bank = nearMemorial(x, y, 635);
    const distanceToTurn = course.legs[1].s - wrap(s, course.length);
    if (!approaching && (bank || (distanceToTurn >= 0 && distanceToTurn < 2700))) {
      approaching = true;
      memorialRecords().then((data) => {
        records = data;
      });
    }
    const src = bank ? local : streets;
    const ave = onAvenue(streets, x, y, 352);
    const west = wrap(s, course.length) > course.legs[2].s - 390 || wrap(s, course.length) < 340;
    const area = B.filter(
      ({ box: [a, b, c, d] }) => Math.max(a - x, x - c, 0) ** 2 + Math.max(b - y, y - d, 0) ** 2 < 640 ** 2,
    );
    const loading = ensureTiles(x, y);
    const surface = surfaces[slot];
    slot ^= 1;
    drawGround(ground, src, water, x, y, surface.mats, null, ave, bank, true);
    surface.bake(ground, area, x, y);
    if (!initial) await frame();
    streetscape(ground, src, x, y, mats, west ? (id, kind) => id === 4972 && kind === "WALL" : null);
    if (west) plaza(walls, x, y, mobile);
    if (west) circuitWest(walls, x, y, mobile, ave);
    if (!initial) await frame();
    const missing = await loading;
    if (missing) console.warn("Using footprints for " + missing + " unavailable tiles");
    // Use the same ownership order as Walk. Building 1's street face belongs
    // to Mass Ave, while the waterfront draws the other wings of Killian Court.
    const sites = addLandmarks(walls, area, false);
    const reserved = new Set(ave && bank ? area.filter(studyFor).map((b) => b[4]) : []);
    const frontages = districtSites(sites, x, y, mobile, hasModel);
    for (const row of frontages.keys()) reserved.add(row);
    const illustrated = bank && records ? illustrateBank(walls, sites, byRow, records, new Set(), reserved) : null;
    // The court can extend outside this block. Exclude the full study from
    // the distant silhouette pass as well as from the ordinary house pass.
    const loaded = ave && illustrated ? new Set(area) : null;
    if (loaded) for (const row of illustrated) loaded.add(byRow.get(row));
    const street = ave
      ? avenueLayer({
          all: B,
          near: loaded ? [...loaded] : area,
          streets: src,
          x,
          y,
          ground,
          group: walls,
          mats: surface.mats,
          sky: light.windowSky,
          mobile,
          textured: true,
          displayHeight: (b) => districtHeight(b, frontages),
        })
      : null;
    // Continue the Walk asphalt and shadow passes on the connectors,
    // with wheel wear following the fitted circuit instead of the avenue.
    const field = street?.field ?? roofField(area, x, y, mobile, (b) => westHeight(b) ?? frontages.get(b[4])?.height ?? b[1]);
    field.alignment = Array.from({ length: 13 }, (_, i) => {
      const a = course.sample(s + (i - 6) * 66),
        b = course.sample(s + (i - 5) * 66);
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      return { x: a.x, y: a.y, length, u: (b.x - a.x) / length, v: (b.y - a.y) / length };
    });
    if (!street) streetShade(ground, surface.mats, field, mobile);
    if (!initial) await frame();
    const rest = illustrated ? sites.filter((b) => !illustrated.has(b[4])) : sites;
    // Only replace an estimated height on the private display copy.
    const fitted = west
      ? rest.map((b) => {
          const height = plazaHeight(b) ?? westHeight(b);
          return height ? Object.assign(b.slice(), b, { 1: height }) : b;
        })
      : rest;
    const district = districtLayer({
      sites: frontages, group: walls, near: area, streets: src, x, y, ground, walk: surface.mats.walk,
      sky: light.windowSky, field, mobile,
    });
    houses(walls, fitted, new Set(), surface.mats, false, src, x, y, null, street, null, district);
    district?.finish();
    street?.finish();
    if (!initial) await frame();
    const flora = greenery(T, trees, 0, { castShadows: true });
    const distance = (p) => (p[0] - x) ** 2 + (p[1] - y) ** 2;
    const near = allTrees[+bank].filter((p) => distance(p) < 775 ** 2).sort((a, b) => distance(a) - distance(b));
    near.slice(0, mobile ? 110 : 235).forEach(([a, b, r], i) => flora.tree(a, -b, r, i >= (mobile ? 32 : 66)));
    if (west) westCanopy(flora, x, y, mobile);
    courtPlantings(frontages, flora, x, y, mobile);
    if (ave) campusCanopy(flora, x, y, mobile);
    flora.finish();
    canopyLight(trees);
    const leaves = autumnVerge(ground.userData.localCurbs, x, y, mobile);
    if (leaves) ground.add(leaves);
    light.tintTrees(trees);
    if (street?.brookTrees) light.tintTrees(street.brookTrees);
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      o.matrixAutoUpdate = false;
    });
    return {
      s,
      bank,
      group,
      dispose(deferred) {
        field.texture.dispose();
        dispose(group,deferred);
      },
    };
  }
  // Keep matching shader programs alive until the incoming block has drawn.
  // Like Walk, bound the overlap to one set of materials, even on rapid jumps.
  const pending = new Set();
  const afterDraw = () => disposeMaterials(pending);
  function swap(block) {
    afterDraw();
    current?.dispose(pending);
    scene.add(block.group);
    current = block;
    shadow = -Infinity;
    river.visible = block.bank;
  }
  async function jump(s) {
    generation++;
    if (waiting) await waiting;
    next?.dispose();
    next = null;
    swap(await build(s + 80, true));
  }
  // Every lap visits the river. Generate the large, reusable park once
  // before the clock starts, avoiding a long main-thread stall on approach.
  progress("Planting the Charles riverbank");
  await frame();
  mountRiver();
  await frame();
  bankFinish(renderer);
  const waves = local.riverWater().uniforms;
  renderer.initTexture(waves.slopes.value);
  renderer.initTexture(waves.shore.value);
  progress("Setting the starting grid");
  await jump(0);
  function update(d, cam, moving, elapsed) {
    waves.time.value = elapsed;
    dome.position.copy(cam.position);
    if (moving && !waiting && !next) {
      const key = generation;
      waiting = build(current.s + step)
        .then((block) => {
          if (key === generation) next = block;
          else block.dispose();
        })
        .finally(() => (waiting = null));
    }
    if (next && d > current.s + step / 2 - 80) {
      swap(next);
      next = null;
    }
    if (Math.abs(d - shadow) > 66) {
      shadow = d;
      const p = course.sample(d + 86);
      light.aim(p.x, p.y);
      if (river.visible)
        for (const [mesh, center, r2] of parkSectors) mesh.visible = center.distanceToSquared(cam.position) < r2;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  return { jump, update, afterDraw, towardSun: light.windowSky.towardSun.value };
}
