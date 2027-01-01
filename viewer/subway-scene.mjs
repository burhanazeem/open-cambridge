import * as T from "three";
import { cabinView, seatMotion } from "./subway-cabin.mjs";
import { railGeometry } from "./fleet-detail.mjs";
import { fleetNumber, fleetPaint } from "./fleet-glass.mjs";
import { yawFor } from "./walk-trains.js";
import { subwayTrack } from "./subway-track.mjs";
import { subwayPlatforms } from "./subway-platforms.mjs";

// Detach this ride from the live layer. A replay never enters the live
// vehicle list, gets a fabricated car number, or becomes a collision body.
export function subwayScene(city, data, depth, run, terrain, environment) {
  const track = subwayTrack(data, depth, run, terrain);
  const scene = new T.Scene(), root = new T.Group();
  root.name = "Scheduled " + run.route;
  scene.background = new T.Color(0x222e39);
  scene.fog = new T.FogExp2(0x222e39, .0029);
  const lamps = new T.HemisphereLight(0xf2f6ff, 0x6a6561, 1.72);
  const edge = new T.DirectionalLight(0xfff7e3, 1.84);
  edge.position.set(4, 5, 2);
  scene.add(lamps, edge);
  const platforms = subwayPlatforms(track, track.cabin.side, root);
  const outside = fleetPaint(environment), inside = new T.MeshLambertMaterial({ vertexColors: true });
  const { spec } = track, sections = [];
  const train = new T.Group();
  root.add(train);
  for (const variant of ["head", "car", "tail"]) {
    const start = variant === "head" ? 0 : variant === "tail" ? spec.cars - 1 : 1;
    const count = variant === "car" ? spec.cars - 2 : 1;
    if (!count) continue;
    const body = railGeometry(spec, variant, run.route, !track.red);
    const meshes = (track.red ? [body] : body).map(g => {
      const mesh = new T.InstancedMesh(g, outside, count);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      fleetNumber(mesh, 0);
      train.add(mesh);
      return mesh;
    });
    sections.push({ start, count, meshes });
  }
  const model = new T.Object3D();
  function place(pose, windowSeat) {
    const parent = pose.underground ? scene : city;
    if (root.parent !== parent) parent.add(root);
    platforms(pose.d, windowSeat, pose.underground);
    for (const { start, count, meshes } of sections) {
      meshes.forEach((mesh, part) => {
        mesh.material = pose.underground ? inside : outside;
        for (let i = 0; i < count; i++) {
          const car = pose.cars[start + i];
          const heading = part ? car.ends[part - 1] : car.heading;
          model.position.set(car.at[0], car.lift, -car.at[1]);
          model.rotation.set(-car.pitch, yawFor(heading), 0, "YXZ");
          model.updateMatrix();
          mesh.setMatrixAt(i, model.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    }
  }
  const step = seatMotion();
  let carriage, offset;
  function drawSeat(renderer, ride, aspect) {
    if (!ride.windowSeat) return;
    carriage ??= cabinView(track.red);
    carriage.draw(renderer, ride, aspect, offset ?? step(ride.pose, 0, true));
  }
  function moveSeat(pose, dt, reduced) {
    offset = step(pose, dt, reduced);
  }
  function dispose() {
    carriage?.dispose();
    root.removeFromParent();
    const materials = new Set([outside, inside]), geometries = new Set();
    root.traverse(m => {
      if (!m.isMesh) return;
      if (m.isInstancedMesh) m.dispose();
      materials.add(m.material);
      geometries.add(m.geometry);
    });
    for (const m of materials) { m.map?.dispose(); m.dispose(); }
    for (const g of geometries) g.dispose();
  }
  return { track, place, root, train, moveSeat, drawSeat, dispose, drawTunnel: (renderer, camera) => renderer.render(scene, camera) };
}
