import * as T from "three";
import { buildIntersection } from "./intersection-scene.js";
import { center, centralPath } from "./central-paths.mjs";
import { clamp } from "./finishes.js";

const [x, y] = center;
const rad = Math.PI / 180;

// A selected movement stays legible even during gaps between vehicles.
function routeRibbon(pair) {
  const path = centralPath(pair[0], pair[1], "car"), points = [];
  function vertex(s, side) {
    const {x, y, dx, dy} = path.at(s);
    points.push(x + dy * side, 0.14, -y + dx * side);
  }
  for (let s = -154; s < 154; s += 2) {
    vertex(s, 1.7); vertex(s, -1.7); vertex(s + 2, 1.7);
    vertex(s, -1.7); vertex(s + 2, -1.7); vertex(s + 2, 1.7);
    if (s % 46 === 0) {
      vertex(s, -5); vertex(s, 5); vertex(s + 8, 0);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  return new T.Mesh(geometry, new T.MeshBasicMaterial({
    color: 0xffb138, side: T.DoubleSide, transparent: true, opacity: 0.85,
  }));
}

export async function centralCamera(canvas, initial, invalidate) {
  const city = new T.Scene();
  const camera = new T.PerspectiveCamera(49, 1, 0.48, 1300);
  const { renderer, displayAgents, skybox, trees, missing } = await buildIntersection(canvas, city, x, y);
  const buttons = document.querySelectorAll("[data-view]");
  let yaw, pitch, zoom, mode, drag, highlight, selected = "";
  function setMode(next) {
    mode = next;
    zoom = 1;
    yaw = mode === "curb" ? -8 * rad : mode === "plan" ? Math.atan2(4,5) : 0;
    pitch = (mode === "curb" ? 4 : mode === "plan" ? 89.95 : 55) * rad;
    for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.view === mode);
    trees.visible = mode !== "plan";
    city.fog.density = mode === "curb" ? 0.0038 : mode === "plan" ? 0.00075 : 0.00145;
    renderer.shadowMap.needsUpdate = true;
    invalidate(mode);
  }
  for (const b of buttons) b.onclick = () => setMode(b.dataset.view);
  setMode(initial);
  function adjust(factor) {
    zoom = clamp(zoom * factor, 0.5, 1.65);
    invalidate();
  }
  function rotate(dx, dy) {
    yaw += dx;
    if (mode === "curb") pitch = clamp(pitch + dy, -0.4, 0.9);
    if (mode === "aerial") pitch = clamp(pitch + dy, 23 * rad, 88 * rad);
    invalidate();
  }
  document.getElementById("in").onclick = () => adjust(0.84);
  document.getElementById("out").onclick = () => adjust(1.19);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  };
  canvas.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    rotate((drag.clientX - e.clientX) * 0.006, (e.clientY - drag.clientY) * 0.005);
    drag = e;
  };
  canvas.onlostpointercapture = () => drag = null;
  canvas.onwheel = (e) => {
    e.preventDefault();
    adjust(Math.exp(e.deltaY * 0.0015));
  };
  canvas.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") rotate(e.key === "ArrowLeft" ? -0.15 : 0.15, 0);
    else adjust(e.key === "ArrowUp" ? 0.88 : 1.14);
  };

  // Project the four sensor legs near the frame edges in overhead view.
  const labels = Object.entries({
    W: ["Mass Ave W", -1, 0], E: ["Mass Ave E", 1, 0],
    N: ["Prospect St", 0, 1], S: ["Square", 0, -1],
  }).map(([key, [name, u, v]]) => {
    const el = document.createElement("span");
    el.className = "street";
    el.textContent = name;
    canvas.parentElement.append(el);
    return { key, el, u, v };
  });
  let width = 0, height = 0;
  function labelStreets(route) {
    const angle = yaw - Math.atan2(4, 5);
    const inset = width < 740 ? 88 : 54;
    for (const {el, u, v, key} of labels) {
      const dx = u * Math.cos(angle) - v * Math.sin(angle);
      const dy = u * Math.sin(angle) + v * Math.cos(angle);
      const r = Math.min((width / 2 - 58) / Math.abs(dx), (height / 2 - inset) / Math.abs(dy));
      const left = width / 2 + r * dx, top = height / 2 - r * dy;
      el.hidden = mode !== "plan" || zoom < 0.68 || r < 80 ||
        (top < 77 && (left < 332 || left > width - 100)) ||
        (top > height - 61 && (left < 202 || route && left > width - 265));
      if (el.hidden) continue;
      el.classList.toggle("highlight", route.includes(key));
      el.style.left = left + "px";
      el.style.top = top + "px";
    }
  }
  function draw(actors, route) {
    if (selected !== route) {
      if (highlight) {
        city.remove(highlight);
        highlight.geometry.dispose();
        highlight.material.dispose();
      }
      selected = route;
      highlight = route ? routeRibbon(route) : null;
      if (highlight) city.add(highlight);
    }
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
    }
    const dx = Math.sin(yaw), dy = Math.cos(yaw);
    if (mode === "curb") {
      // From the plaza sidewalk, between the two marked crossings.
      camera.fov = clamp(67 * zoom, 35, 85);
      camera.position.set(2192.3, 5.5, 4562);
      camera.lookAt(2192.3 + dx, 5.5 + Math.tan(pitch), 4562 - dy);
    } else {
      camera.fov = 49;
      const range = (mode === "plan" ? 244 : 211) * zoom / Math.min(1, camera.aspect ** 0.65);
      const d = Math.cos(pitch) * range;
      camera.position.set(x - dx * d, Math.sin(pitch) * range, -y + dy * d);
      camera.lookAt(x, 0, -y);
    }
    labelStreets(route);
    camera.updateProjectionMatrix();
    skybox.position.copy(camera.position);
    displayAgents(actors);
    renderer.render(city, camera);
  }
  return { draw, missing };
}
