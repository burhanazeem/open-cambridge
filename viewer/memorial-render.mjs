import { parkwayTraffic } from "./parkway-traffic.mjs";
import { streetsideLife } from "./streetside-life.mjs";
import { streetContact } from "./street-contact.mjs";
import { addFences } from "./memorial-fences.mjs";
import { addCrossings } from "./memorial-crossings.mjs";
import { riverPark } from "./memorial-layer.mjs";
import { streetRider } from "./streetside-figure.mjs";
import { makeSweeper } from "./memorial-sweeper.mjs";
import { travel, routePoint, turn } from "./memorial-mobility.mjs";
import records from "../walk/memorial-buildings.json" with { type: "json" };
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import vehicle from "../tour/traffic/fastback24.glb";
import { driver, probe, tread, sill, fascia } from "../tour/traffic/details.mjs";
import { finish, roadLight, registration } from "../tour/traffic.mjs";
import { addSky, noise } from "./memorial-sky.mjs";
import { addRoad } from "./memorial-road.mjs";
import { addLandmarks } from "./memorial-landmarks.mjs";

import { addBuildings } from "./memorial-buildings.mjs";
import route from "../walk/memorial-route.json" with { type: "json" };
import { bend, clamp, mix } from "./memorial-course.mjs";

async function fastback() {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(vehicle.buffer, "");
  const car = gltf.scene,
    env = probe(T),
    wheels = [];
  finish(T, car, false, env, tread(T));
  let lamp;
  car.traverse((o) => {
    if (!o.isMesh) {
      if (/wheel(front|rear)(left|right)$/.test(o.name)) wheels.push(o);
      return;
    }
    if (o.material.name === "paint") o.material.color.set(0xd13622);
    if (o.material.name === "whitewall") o.material = registration(T, 617);
    if (o.material.emissive?.getHex() === 0xff1605) lamp = o.material;
  });
  car.add(driver(T, 2, 0));
  sill(T, car);
  fascia(T, car, true, env);
  const contact = new T.Mesh(new T.PlaneGeometry(3.4, 6.2), roadLight(T, false));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.016;
  contact.renderOrder = 2;
  car.scale.setScalar(3937 / 1200);
  car.add(contact);
  return { car, wheels, lamp };
}

export async function makeRenderer(canvas, progress = () => {}) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const finishView = streetContact(renderer, { stencil: true, film: true });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(57, 1, 0.42, 3200);
  scene.fog = new T.Fog(0xc7dae8, 315, 1770);
  const compact = matchMedia("(max-width: 740px)").matches;
  const sun = new T.DirectionalLight(0xffedcf, 2.32),
    hemi = new T.HemisphereLight(0xe1efff, 0xd6bfab, 1.98);
  const dir = new T.Vector3(-0.52, 0.77, 0.53).normalize();
  sun.castShadow = true;
  const res = compact ? 1536 : 3072;
  sun.shadow.mapSize.set(res, res);
  Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 40, far: 1650 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00014;
  sun.shadow.normalBias = 0.12;
  scene.add(sun, sun.target, hemi);
  const grain = noise(),
    { sky, water, uniforms, daylight } = addSky(scene, dir);
  const mirror = new T.PerspectiveCamera();
  const reflectionMap = new T.WebGLRenderTarget(720, 405);
  uniforms.mirrored.value = reflectionMap.texture;
  let reflections = true, contacts = true;
  const models = fastback();
  addRoad(scene, grain, water);
  addCrossings(scene);
  addFences(scene, route);
  await progress("Planting the riverbank");
  riverPark(scene);
  await progress("Drawing the Cambridge skyline");
  addBuildings(scene, route, records);
  addLandmarks(scene);
  // Fog hides entirely distant blocks. Exclude them before shadow and
  // color passes, using world-space spheres for instanced vegetation.
  const sectors = [];
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (!m.isMesh || m === sky) return;
    const source = m.isInstancedMesh ? m : m.geometry;
    if (!source.boundingSphere) source.computeBoundingSphere();
    const sphere = source.boundingSphere.clone().applyMatrix4(m.matrixWorld);
    sectors.push({ m, center: sphere.center, r2: (sphere.radius + 1780) ** 2 });
  });
  const life = streetsideLife(scene, compact);
  const traffic = parkwayTraffic(scene, compact, dir);
  const { car, wheels, lamp } = await models;
  const { rider, pose: pedal } = streetRider(),
    bicycle = new T.Group(),
    sweeper = makeSweeper();
  bicycle.add(rider);
  // Static shadow maps refresh by block. Keep moving vehicles out of
  // those maps so a rider never leaves a second silhouette on the path.
  for (const actor of [bicycle, sweeper.body, car]) actor.traverse((o) => (o.castShadow = false));
  const contact = new T.Mesh(new T.PlaneGeometry(10.4, 18.2), roadLight(T, true));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.013;
  sweeper.body.add(contact);
  // Project the animated spokes, pedals and rider onto the local path.
  // A stencil bit makes each pixel translucent only once.
  const ink = new T.ShaderMaterial({
    uniforms: { light: { value: dir }, floorY: { value: 0 } },
    vertexShader: `uniform vec3 light;uniform float floorY;
    void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      p-=light*((p.y-floorY)/light.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `void main(){gl_FragColor=vec4(.045,.085,.13,.39);}`,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilRef: 0,
    stencilZPass: T.IncrementStencilOp,
  });
  const shade = new T.Mesh(rider.children[0].geometry, ink);
  shade.frustumCulled = false;
  rider.add(shade);
  scene.add(car, bicycle, sweeper.body);
  let previousX = Infinity,
    previousZ = Infinity,
    boost = 1;
  function resize(quality = "auto") {
    contacts = !compact && quality !== "fast";
    reflections = quality !== "fast" && (!compact || quality === "fine");
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const limit = quality === "fine" ? 8.4e6 : quality === "fast" ? 1.15e6 : compact ? 1.5e6 : 3.45e6;
    boost = quality === "fine" ? 2 : quality === "fast" ? 1 : Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(Math.max(0.5, Math.min(boost, Math.sqrt(limit / (w * h)))));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  function light(mode) {
    const amber = mode === "gold",
      morning = mode === "am";
    daylight.set(amber ? "golden" : morning ? "morning" : "day", compact);
    dir.set(morning ? 0.72 : -0.52, amber ? 0.39 : 0.77, amber ? 0.68 : 0.53).normalize();
    sun.color.set(amber ? 0xffca83 : morning ? 0xfff6eb : 0xffedcf);
    sun.intensity = amber ? 2.92 : 2.32;
    hemi.color.set(amber ? 0xc6daf9 : 0xe1efff);
    hemi.intensity = amber ? 1.76 : 1.98;
    scene.fog.color.set(amber ? 0xe8ccb4 : 0xc7dae8);
    previousX = Infinity;
  }
  function render(state, view, t) {
    const { offset, d, speed, steer, side } = state;
    const kind = state.vehicle || "car",
      bike = kind === "bike",
      truck = kind === "sweeper";
    const s = routePoint(kind, d, offset, bike ? 6 : 12);
    const distance = travel(kind, d);
    const chase = view.camera === 0,
      sidewalk = view.camera === 2,
      preview = !!view.preview;
    // Keep the following camera well below the Massachusetts Ave deck.
    const clearance = bike ? 1 : clamp((Math.abs(d - 4345) - 55) / 195, 0, 1);
    const dist = preview
      ? bike
        ? 13
        : truck
          ? 27
          : 29
      : chase
        ? (bike ? 12.2 : truck ? 26 : 23) + speed * 0.019
        : 0;
    const h = preview
      ? bike
        ? 5.1
        : truck
          ? 10.7
          : 9.3
      : chase
        ? bike
          ? 6.75
          : truck
            ? mix(9.7, 12, clearance)
            : mix(6.7, 9.3, clearance)
        : truck
          ? 6.1
          : 5.75;
    const rear = routePoint(kind, d - dist, offset * 0.84, bike ? 10 : 23);
    const ahead = routePoint(kind, d + Math.min(bike ? 8 : 22, speed * 0.16), offset, bike ? 13 : 35);
    const free = view.look || 0;
    const tour = view.camera === 3;
    let tilt = preview
      ? cam.aspect < 1
        ? -0.185
        : -0.028
      : chase
        ? bike
          ? -0.139
          : truck
            ? -0.172
            : -0.143
        : sidewalk
          ? 0.105
          : tour
            ? 0.045
            : 0.01;
    const angle = preview
      ? bike
        ? 0.417
        : truck
          ? 0.365
          : 0.31
      : sidewalk
        ? 1.12
        : tour
          ? 0.29 * clearance
          : 0;
    let a = preview
      ? s.yaw + angle - (cam.aspect > 1 ? 0.082 : bike ? -0.14 : truck ? -0.143 : -0.21)
      : (chase ? Math.atan2(ahead.x - rear.x, ahead.y - rear.y) : ahead.yaw) + angle;
    let zoom = 0;
    if (tour) {
      // A short pan to the court and the clock tower. Stay on the through
      // lane and return to the roadway before entering the underpass.
      for (const [inD, start, stop, outD, x, y, z, narrow] of [
        [3360, 3710, 3850, 4140, 5420, -6613, 57, 26],
        [14890, 15240, 15365, 15690, -1047, -3383, 64, 14],
      ]) {
        const along = d - (bike ? (d < 10000 ? 150 : 100) : 0);
        if (along < inD || along > outD) continue;
        const f = clamp(Math.min((along - inD) / (start - inD), (outD - along) / (outD - stop)), 0, 1);
        const k = f * f * (3 - 2 * f);
        const yaw = Math.atan2(x - rear.x, y - rear.y) - a;
        a += k * Math.atan2(Math.sin(yaw), Math.cos(yaw));
        tilt = mix(tilt, Math.atan2(z - h, Math.hypot(x - rear.x, y - rear.y)), k);
        zoom = narrow * k;
      }
    }
    a += free;
    const actor = bike ? bicycle : truck ? sweeper.body : car;
    for (const o of [car, bicycle, sweeper.body]) o.visible = o === actor && (chase || preview);
    ink.uniforms.floorY.value = s.h + 0.055;
    if (bike) pedal(distance);
    if (truck) sweeper.animate(d, t, view.brake);
    actor.position.set(s.x, s.h + (bike ? 0.01 : truck ? 0.09 : 0.127), -s.y);
    actor.rotation.set(
      s.grade,
      -s.yaw - Math.atan2(side, Math.max(24, speed)) * 0.82,
      bike
        ? -clamp(turn(d) * speed * speed * 0.006 + steer * 0.07, -0.36, 0.36)
        : -clamp(bend(d) * speed * speed * 0.0008, -0.043, 0.043),
      "YXZ",
    );
    for (const wheel of wheels) wheel.rotation.x = -d / 1.327;
    if (lamp) lamp.emissiveIntensity = view.brake ? 2.7 : 0.78;
    cam.position.set(rear.x, rear.h + h, -rear.y);
    if (preview) {
      const lateral = bike ? 8 : 15;
      cam.position.set(s.x - s.u * dist - s.v * lateral, s.h + h, -s.y + s.v * dist - s.u * lateral);
    }
    cam.fov =
      view.fov ||
      (preview ? 49 : sidewalk ? 55 : chase ? 55 + speed * 0.044 : tour ? 58 - zoom : 60 + speed * 0.042);
    if (cam.aspect < 1 && !view.fov) cam.fov += 16;
    if (view.pose) {
      const [x, y, ang, pitch, height] = view.pose;
      cam.position.set(x, height || 5.75, -y);
      cam.rotation.set((pitch * Math.PI) / 180 + (view.pitch || 0), (-ang * Math.PI) / 180 - free, 0, "YXZ");
    } else {
      cam.rotation.set(
        tilt + (view.pitch || 0) + (chase ? rear.grade * 0.8 : sidewalk ? 0 : s.grade * 0.76),
        -a,
        chase ? -0.011 * steer : 0,
        "YXZ",
      );
    }
    cam.updateProjectionMatrix();
    sky.position.copy(cam.position);
    const dx = cam.position.x - previousX,
      dz = cam.position.z - previousZ;
    if (dx * dx + dz * dz > 72 * 72) {
      previousX = cam.position.x;
      previousZ = cam.position.z;
      sun.target.position.set(previousX + s.u * 115, 0, previousZ - s.v * 115);
      sun.position.copy(sun.target.position).addScaledVector(dir, 810);
      renderer.shadowMap.needsUpdate = true;
    }
    for (const { m, center, r2 } of sectors) m.visible = cam.position.distanceToSquared(center) < r2;
    life.update(cam, state.seconds ?? 0, { memorial: true });
    if (bike) traffic.update(cam, state.seconds ?? 0, { memorial: true, graded: true });
    else traffic.group.visible = false;
    uniforms.time.value = t;
    // Reflect the actual bank and bridge silhouettes across the Charles.
    // No recursion, bias or moving-camera lag. The small offscreen pass
    // is optional on phones and omitted in performance mode.
    const reflect = (reflections || !!view.pose) && cam.position.y > -4.5;
    uniforms.reflection.value = reflect ? 1 : 0;
    if (reflect) {
      mirror.copy(cam, false);
      mirror.position.y = -9 - cam.position.y;
      mirror.rotation.set(-cam.rotation.x, cam.rotation.y, -cam.rotation.z, "YXZ");
      mirror.updateMatrixWorld();
      uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      sky.position.copy(mirror.position);
      water.visible = false;
      renderer.setRenderTarget(reflectionMap);
      renderer.render(scene, mirror);
      renderer.setRenderTarget(null);
      water.visible = true;
      sky.position.copy(cam.position);
    }
    finishView.draw(scene, cam, contacts);
  }
  resize();
  return { render, resize, light, renderer, scene, cam };
}
