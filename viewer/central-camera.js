import * as T from "three";
import { buildIntersection } from "./intersection-scene.js";

import { clamp } from "./finishes.js";


const rad = Math.PI / 180;

// A selected movement stays legible even during gaps between vehicles.
function routeRibbon(path) {
  const points = [];
  function vertex(s, side) {
    const {x, y, dx, dy} = path.at(s);
    points.push(x + dy * side, 0.14, -y + dx * side);
  }
  for (let s = -Math.min(154, Math.floor(path.before)); s + 2 <= Math.min(154, path.after); s += 2) {
    vertex(s, 1.7); vertex(s, -1.7); vertex(s + 2, 1.7);
    vertex(s, -1.7); vertex(s + 2, -1.7); vertex(s + 2, 1.7);
    if (Math.abs(s % 46) < 2 && s + 8 <= path.after) {
      vertex(s, -5); vertex(s, 5); vertex(s + 8, 0);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  return new T.Mesh(geometry, new T.MeshBasicMaterial({
    color: 0xffb138, side: T.DoubleSide, transparent: true, opacity: 0.85,
  }));
}

export async function replayCamera(canvas, site, initial, invalidate) {
  const city = new T.Scene();
  const camera = new T.PerspectiveCamera(49, 1, 0.48, 1300);
  const world = await buildIntersection(canvas, city, ...site.center);
  const {renderer, displayAgents, skybox} = world;
  let trees = world.trees;
  const buttons = document.querySelectorAll("[data-view]");
  let yaw, pitch, zoom, mode, drag, highlight, selected = "";
  function setMode(next) {
    mode = next;
    zoom = 1;
    const [x,y] = site.center, [cx,cy] = site.curb;
    yaw = mode === "curb" ? Math.atan2(x - cx, y - cy) : mode === "plan" ? site.yaw : site.aerial ?? 0;
    pitch = (mode === "curb" ? 4 : mode === "plan" ? 89.95 : 55) * rad;
    for (const b of buttons) b.setAttribute("aria-pressed", b.dataset.view === mode);
    trees.visible = mode !== "plan";
    city.fog.density = mode === "curb" ? 0.0038 : mode === "plan" ? 0.00075 : 0.00145;
    renderer.shadowMap.needsUpdate = true;
    invalidate(mode);
  }
  for (const b of buttons) b.onclick = () => setMode(b.dataset.view);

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

  let width = 0, height = 0, labels = [];
  function prepare(next, preset) {
    site = next;
    selected = null;
    for (const {el} of labels) el.remove();
    labels = site.axes.map(axis => {
      const el = document.createElement("span");
      el.className = "street";
      el.textContent = axis.label;
      canvas.parentElement.append(el);
      return {...axis, el};
    });
    setMode(preset);
  }
  async function move(next, preset) {
    const block = await world.move(...next.center);
    trees = block.trees;
    prepare(next, preset);
    return block.missing;
  }
  prepare(site, initial);
  function labelStreets(route) {
    const inset = width < 740 ? 88 : 54;
    const occupied = [];
    for (const {el, angle, keys} of labels) {
      const dx = Math.sin(angle - yaw), dy = Math.cos(angle - yaw);
      const r = Math.min((width / 2 - 64) / Math.abs(dx), (height / 2 - inset) / Math.abs(dy));
      const left = width / 2 + r * dx, top = height / 2 - r * dy;
      el.hidden = mode !== "plan" || zoom < 0.68 || r < 80 ||
        (top < 77 && (left < 332 || left > width - 100)) ||
        (top > height - 61 && (left < 202 || route && left > width - 265)) ||
        occupied.some(([x,y]) => Math.abs(left-x) < 115 && Math.abs(top-y) < 35);
      if (el.hidden) continue;
      occupied.push([left,top]);
      el.classList.toggle("highlight", keys.has(route));
      el.style.left = left + "px";
      el.style.top = top + "px";
    }
  }
  function draw(actors, route) {
    const [x,y] = site.center;
    if (selected !== route) {
      if (highlight) {
        city.remove(highlight);
        highlight.geometry.dispose();
        highlight.material.dispose();
      }
      selected = route;
      highlight = route ? routeRibbon(site.routes.get(route).path) : null;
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
      const [cx,cy] = site.curb;
      camera.fov = clamp(67 * zoom, 35, 85);
      camera.position.set(cx, 5.5, -cy);
      camera.lookAt(cx + dx, 5.5 + Math.tan(pitch), -cy - dy);
    } else {
      camera.fov = 49;
      const range = (mode === "plan" ? 244 : 211) * (site.scale || 1) * zoom / Math.min(1, camera.aspect ** 0.65);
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
  return {draw, move, setMode, missing: world.missing, streets: world.streets, water: world.water};
}
