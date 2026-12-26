import * as T from "three";
import { readCity } from "./context.js";
import { dispose } from "./dispose.js";
import { drawGround } from "./ground.js";
import { materials, sky } from "./finishes.js";
import { houses, ensureTiles } from "./houses.js";
import { greenery } from "./green.js";
import { streetscape } from "./intersection.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";

// Keep the pool, shadows and distance tracking local to each intersection.
function actorDisplay(city) {
  const fleet = new Map(), pool = [];
  // One soft contact patch per moving object. The sun map is cached for stationary geometry.
  const patchMatrix = new T.Matrix4();
  let patches;
  function contactShadows(limit) {
    const surface = document.createElement("canvas");
    surface.width = surface.height = 96;
    const brush = surface.getContext("2d"),
      gradient = brush.createRadialGradient(48, 48, 4, 48, 48, 48);
    gradient.addColorStop(0, "rgba(0,0,0,.85)");
    gradient.addColorStop(0.58, "rgba(0,0,0,.66)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, 96, 96);
    const mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(surface),
        transparent: true,
        depthWrite: false,
        opacity: 0.49,
        side: T.DoubleSide,
      }),
      limit,
    );
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    city.add(mesh);
    return mesh;
  }

  function clearAgents() {
    for (const actor of fleet.values()) disposeActor(actor);
    fleet.clear();
    if (patches) patches.count = 0;
  }

  function displayAgents(agents) {
    if (!patches) patches = contactShadows(256);
    if (agents.length > patches.instanceMatrix.count) {
      const prev = patches;
      patches = contactShadows(agents.length * 2);
      city.remove(prev);
      prev.geometry.dispose();
      prev.material.map.dispose();
      prev.material.dispose();
      prev.dispose();
    }
    patches.count = 0;
    const keep = new Set();
    for (const a of agents) {
      const w = a.width * 1.8,
        l = a.length * 1.38;
      patchMatrix.set(
        a.dy * w,
        a.dx * l,
        0,
        a.x,
        0,
        0,
        1,
        0.085,
        a.dx * w,
        -a.dy * l,
        0,
        -a.y,
        0,
        0,
        0,
        1,
      );
      patches.setMatrixAt(patches.count++, patchMatrix);
      const replay = Number.isFinite(a.cycle);
      let actor = fleet.get(a.id);
      if (actor && actor.userData.kind !== a.kind) {
        disposeActor(actor);
        actor = null;
      }
      if (!actor) {
        // A bounded set of seeded models keeps colors stable across seeks and
        // allows reuse at high playback speeds. Fleet IDs still identify trips.
        const seed = replay ? a.id % 24 : a.id;
        const idx = pool.findIndex(
          (o) => o.userData.kind === a.kind && (!replay || o.userData.id === seed),
        );
        actor = idx >= 0 ? pool.splice(idx, 1)[0] : createActor(a.kind, seed);
        actor.traverse((o) => {
          o.castShadow = false;
        });
        actor.visible = true;
        actor.userData.cycle = 0;
        actor.userData.last = null;
        city.add(actor);
        fleet.set(a.id, actor);
      }
      if (replay) {
        actor.userData.cycle = a.cycle;
        actor.userData.last = null;
      } else {
        const last = actor.userData.last;
        if (last)
          actor.userData.cycle += Math.hypot(a.x - last.x, a.y - last.y) / (a.kind === "ped" ? 5.3 : 16);
        actor.userData.last = { x: a.x, y: a.y };
      }
      poseActor(actor, a, actor.userData.cycle);
      keep.add(a.id);
    }
    patches.instanceMatrix.needsUpdate = true;
    for (const [k, o] of fleet)
      if (!keep.has(k)) {
        o.visible = false;
        fleet.delete(k);
        if (pool.length < 60) pool.push(o);
        else disposeActor(o);
      }
  }

  return { displayAgents, clearAgents };
}

// Local feet, east and north. The caller owns the camera and frame loop.
export async function buildIntersection(canvas, city, x, y) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  city.background = new T.Color("#daebf2");
  city.fog = new T.FogExp2(0xe7e8dc, 0.00195);
  const skybox = sky(city);
  skybox.scale.setScalar(1.34);
  const sun = new T.DirectionalLight(0xfff0db, 2.6);
  city.add(sun, sun.target, new T.HemisphereLight(0xf6fbff, 0xeadac8, 1.66));
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, {
    left: -244,
    right: 244,
    bottom: -220,
    top: 220,
    near: 1,
    far: 680,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00049;
  sun.shadow.normalBias = 0.09;
  const mats = materials();
  // One renderer and one decoded city per page, even when browsing many sites.
  for (const {mat} of Object.values(mats)) mat.userData.shared = true;
  const [{ B, P, streets, water }, missing] = await Promise.all([readCity(), ensureTiles(x,y)]);
  const byRow = new Map(B.map((b) => [b[4], b]));
  const actors = actorDisplay(city);
  let previous;
  function build(x, y) {
    if (previous) {
      actors.clearAgents();
      for (const group of previous) dispose(group);
    }
    sun.position.set(x + 125, 293, -y + 113);
    sun.target.position.set(x, 8, -y);
    renderer.shadowMap.needsUpdate = true;
    const scene = new T.Group();
    const blocks = new T.Group();
    const trees = new T.Group();
    city.add(scene, blocks, trees);
    drawGround(scene, streets, water, x, y, mats);
    const lights = streetscape(scene, streets, x, y, mats);
    const near = B.filter(
      (b) => x > b.box[0] - 690 && x < b.box[2] + 690 && y > b.box[1] - 690 && y < b.box[3] + 690,
    );
    houses(blocks, near, new Set(), mats, false, streets, x, y);
    const flora = greenery(T, trees, 0);
    for (const p of streets.trees)
      if (Math.hypot(p[0] / 10 - x, p[1] / 10 - y) < 295) flora.tree(p[0] / 10, -p[1] / 10, p[2] || 11);
    flora.finish();
    previous = [scene, blocks, trees];
    return {trees, blocks, lights};
  }
  async function move(x,y) {
    const missing = await ensureTiles(x,y);
    return {...build(x,y), missing};
  }
  return {
    renderer, skybox, missing, P, byRow, move, streets, water,
    ...build(x,y), ...actors,
  };
}
