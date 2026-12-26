import { chaseReflection } from "./circuit-optics.mjs";
import { streetsideLife } from "./streetside-life.mjs";
import { streetContact } from "./street-contact.mjs";
import * as T from "three";
import { createWorld } from "./circuit-world.mjs";
import { makeCircuitCar } from "./circuit-car.mjs";
import { wrap, clamp } from "./circuit-course.mjs";

function banner(scene, course) {
  const line = new T.Group(),
    start = course.sample(0);
  line.position.set(start.x, 0, -start.y);
  line.rotation.y = -start.yaw;
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 192;
  const g = c.getContext("2d");
  g.fillStyle = "#103042";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff8e4";
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      g.fillStyle = (i + j) % 2 ? "#fff5d8" : "#173446";
      g.fillRect(i * 32, j * 32, 32, 32);
      g.fillRect(1344 + i * 32, j * 32, 32, 32);
    }
  g.textAlign = "center";
  g.fillStyle = "#ffedc4";
  g.font = "italic bold 107px sans-serif";
  g.fillText("CHARLES CIRCUIT", 768, 119);
  g.fillStyle = "#ff5b32";
  g.fillRect(0, 161, 1536, 31);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const gantry = new T.Group();
  const steel = new T.MeshStandardMaterial({ color: 0x1b303e });
  const printed = new T.MeshBasicMaterial({ map: tex });
  const strip = new T.Mesh(new T.BoxGeometry(40, 5, 0.94), [steel, steel, steel, steel, printed, printed]);
  strip.position.set(0, 23.5, 0);
  gantry.add(strip);
  line.add(gantry);
  for (const sign of [-1, 1]) {
    const post = new T.Mesh(new T.BoxGeometry(0.6, 23.5, 0.92), steel);
    post.position.set(19.5 * sign, 11.75, 0);
    post.castShadow = true;
    gantry.add(post);
  }
  const tiles = new T.InstancedMesh(new T.PlaneGeometry(1.8, 1.8), new T.MeshBasicMaterial(), 60);
  const mat = new T.Matrix4().makeRotationX(-Math.PI / 2);
  for (let i = 0; i < 60; i++) {
    tiles.setMatrixAt(i, mat.setPosition(((i % 20) - 9.5) * 1.8, 0.122, (Math.floor(i / 20) - 1) * 1.8));
    tiles.setColorAt(i, new T.Color((i + Math.floor(i / 20)) % 2 ? 0xfef3dc : 0x253341));
  }
  line.add(tiles);
  scene.add(line);
  return { line, gantry };
}
// Short, floating arrows over the pavement are part of the game only. They
// mark the turn-in line without overwriting any GIS paint or wayfinding.
function racingLine(scene, course) {
  const geom = new T.BufferGeometry();
  geom.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -2.65, 0, 1.8, 0, 0, 0, 0, 0, -1.8, -2.65, 0, 1.8, 0, 0, -1.8, -2.65, 0, 0, 2.65, 0, 1.8, 0, 0, 0, 0, 0,
        -1.8, 2.65, 0, 1.8, 0, 0, -1.8, 2.65, 0, 0,
      ],
      3,
    ),
  );
  const arrows = new T.InstancedMesh(
    geom,
    new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: 0.86, depthWrite: false }),
    24,
  );
  arrows.frustumCulled = false;
  const m = new T.Matrix4(),
    tint = new T.Color();
  scene.add(arrows);
  let last = -1;
  return (s, visible) => {
    arrows.visible = visible;
    const from = Math.floor(s / 19);
    if (!visible || from === last) return;
    last = from;
    for (let i = 0; i < 24; i++) {
      const d = (from + i + 2) * 19,
        q = course.sample(d);
      const shift = clamp(course.sample(d + 18).bend * 570, -q.left * 0.73, q.right * 0.73);
      m.makeRotationY(-q.yaw).setPosition(q.x + q.v * shift, 0.18, -q.y + q.u * shift);
      arrows.setMatrixAt(i, m);
      arrows.setColorAt(i, tint.setHex(q.target < 68 ? 0xff522a : q.target < 110 ? 0xffca33 : 0x71ffed));
    }
    arrows.instanceMatrix.needsUpdate = true;
    arrows.instanceColor.needsUpdate = true;
  };
}

export async function createRenderer(canvas, course, progress) {
  const mobile = matchMedia("(max-width:760px), (pointer:coarse)").matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const finishView = streetContact(renderer, { film: true });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.37, 1800);
  const optics = mobile ? null : chaseReflection();
  const sunlight = { value: new T.Vector3() };
  const cars = Array.from({ length: 4 }, (_, i) => makeCircuitCar(i, sunlight, !i && optics));
  // The block shadow map is cached. Dynamic cars use their own contact
  // shadow so a cached silhouette never hangs back after a pass.
  for (const car of cars) {
    car.group.traverse((o) => {
      o.castShadow = false;
    });
    scene.add(car.group);
  }
  const { line, gantry } = banner(scene, course);
  const arrows = racingLine(scene, course);
  let scale = 1;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt((mobile ? 1.1e6 : 2.65e6) / (w * h))) * scale,
    );
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  const world = await createWorld(scene, renderer, course, mobile, progress);
  sunlight.value = world.towardSun;
  const life = streetsideLife(scene, mobile);
  function render(state, mode, view) {
    const p = state.player,
      d = p.d;
    const preview = mode === "grid",
      nose = view === 1 && !preview;
    gantry.visible = !preview && mode !== "finished";
    line.visible = Math.min(wrap(d, course.length), wrap(-d, course.length)) < 830;
    arrows(d, !preview && mode !== "finished" && view !== 2);
    state.racers.forEach((r, i) => {
      const car = cars[i],
        s = course.sample(r.d, r.offset);
      const gap = wrap(r.d - d + course.length / 2, course.length) - course.length / 2;
      car.group.visible = i === 0 ? !nose : gap > -50 && gap < 810;
      if (!car.group.visible) return;
      car.group.position.set(s.x, 0.135, -s.y);
      car.group.rotation.y =
        -s.yaw -
        Math.atan2(r.side, Math.max(35, r.speed)) *
          0.83 *
          clamp(Math.min(s.left + r.offset, s.right - r.offset) * 0.2, 0, 1);
      car.animate(r.speed, r.steer, r.braking, r.d);
    });
    const q = course.sample(d, p.offset);
    const portrait = cam.aspect < 0.88;
    const zoom = clamp(p.speed / 191, 0, 1);
    const distance = nose ? -3 : preview ? (portrait ? 28 : 20.5) : 23 + 2.5 * zoom;
    const back = course.sample(d - distance, p.offset * (preview ? 1 : 0.85));
    const h = nose ? 4.4 : preview ? (portrait ? 7.2 : 6.6) : 9.45;
    const side = preview ? (portrait ? 5 : 9) : 0;
    cam.position.set(back.x + q.v * side, h, -back.y + q.u * side);
    // Look only a short distance ahead on hairpins. The driver and chase
    // camera follow separate samples to avoid rotating through buildings.
    const target = course.sample(d + (nose ? 18 : 6 + zoom * 7), p.offset * 0.85);
    const yaw = Math.atan2(target.x - cam.position.x, target.y + cam.position.z);
    const tilt = nose ? -0.051 : preview ? (portrait ? 0.022 : -0.048) : -0.156;
    cam.rotation.set(
      tilt,
      -yaw + (preview && !portrait ? clamp(cam.aspect * 0.152, 0.145, 0.39) : 0),
      -0.008 * p.steer,
      "YXZ",
    );
    cam.fov = preview ? (portrait ? 70 : 49) : (portrait ? 74 : 56) + zoom * 7 + (state.boost ? 4 : 0);
    cam.updateProjectionMatrix();
    world.update(d, cam, mode === "running" || mode === "count", state.time);
    life.update(cam, state.time, { memorial: true, avenue: true, west: true });
    optics?.update(renderer, scene, cars, scale === 1 && !nose);
    finishView.draw(scene, cam, !mobile && scale === 1);
    world.afterDraw();
  }
  return {
    render,
    resize,
    jump: world.jump,
    quality(v) {
      scale = v;
      resize();
    },
  };
}
