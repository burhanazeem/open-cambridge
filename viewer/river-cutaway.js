import * as T from "three";
import { grid, onBlock } from "./river-route.mjs";
import { makeUnderground, depthText, layers } from "./river-utilities.js";

const $ = (id) => document.getElementById(id);
const views = ["underground", "below", "block"];
const point = (u, v, h) => {
  const [x, y] = grid(u, v);
  return new T.Vector3(x, h, -y);
};
const titleFor = (item) => {
  if (item.status === "capped") return "Capped gas stub";
  if (item.kind === "irrigationBox") return "Irrigation fittings";
  if (item.kind === "handhole" && item.layer === "signal") return "Fire alarm handhole";
  if (item.layer === "telecom" && item.kind) return "Communications manhole";
  if (!item.kind) return layers[item.layer].title;
  if (item.layer === "legacy")
    return item.kind === "manhole" ? "Earlier electric manhole" : "Earlier electric handhole";
  return (
    {
      basin: "Catch basin",
      manhole: "Manhole",
      inlet: "Drain inlet",
      valve: "Gate valve",
      handhole: "Pull box",
      hydrant: "Hydrant connection",
      light: "Light base",
      pole: "Light base",
      pullbox: "Pull box",
    }[item.kind] || item.kind
  );
};

// Fade only the horizontal surfaces and keep street furniture opaque. Never
// mutate the materials shared by buildings, other tiles or the train overlay.
export function transparentStreet(group, alpha) {
  if (!group) return;
  for (const mesh of group.children) {
    if (
      !mesh.isMesh ||
      ![
        "Ground and verges",
        "Roads, parking and driveways",
        "Sidewalks and footpaths",
        "Curbs, paint and water",
      ].includes(mesh.name)
    )
      continue;
    const data = mesh.userData;
    if (alpha === null || alpha >= 1) {
      if (data.riverBase) {
        mesh.material.dispose();
        mesh.material = data.riverBase;
        delete data.riverBase;
      }
      continue;
    }
    if (!data.riverBase) {
      data.riverBase = mesh.material;
      const copy = mesh.material.clone();
      copy.transparent = true;
      copy.depthWrite = false;
      copy.forceSinglePass = true;
      copy.side = T.DoubleSide;
      mesh.material = copy;
    }
    const strength =
      mesh.name === "Ground and verges" ? 0.18 : mesh.name === "Curbs, paint and water" ? 1.65 : 1;
    mesh.material.opacity = Math.min(1, alpha * strength);
  }
}

export function utilityViewer({ scene, redraw, switchMode, stopWalk }) {
  const top = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1800);
  const modes = [...document.querySelectorAll("[data-cut]")];
  const labels = [...document.querySelectorAll("[data-station]")];
  const filters = Object.entries(layers).map(([key, layer]) => {
    const button = document.createElement("button");
    button.dataset.line = key;
    button.title = layer.title;
    button.textContent = layer.label;
    button.setAttribute("aria-pressed", "true");
    $("lineButtons").appendChild(button);
    return button;
  });
  let field = null,
    mode = "",
    selection,
    opacity = 0.23,
    depth = 6.8;
  function select(item) {
    selection = item;
    field?.select(item);
    $("pipeRecord").hidden = !item;
    if (!item) return;
    const key = layers[item.layer];
    $("pipeRecord").style.setProperty("--hue", "#" + key.color.toString(16).padStart(6, "0"));
    const count = item.ductCount > 1 ? item.ductCount + " × " : "";
    $("pipeTitle").textContent =
      titleFor(item) + (item.diameterInches ? " · " + count + item.diameterInches + " in" : "");
    $("pipeMeasure").textContent = depthText(item);
    const era = ["legacy", "gas", "telecom", "signal"].includes(item.layer) ? "Before reconstruction. " : "";
    $("pipeDescription").textContent = era + item.description;
    $("pipeBasis").textContent = item.depthBasis;
    const ref = $("pipeSource");
    ref.textContent = item.source + " ↗";
    ref.href = item.sourceUrl;
    const more = $("pipeRelated");
    more.hidden = !item.relatedUrl;
    if (item.relatedUrl) {
      const page = item.relatedUrl.split("#page=")[1];
      more.textContent =
        ({
          5: "Symbols",
          6: "Mapping quality",
          40: "West sheet",
          41: "Earlier plan",
          42: "East sheet",
          48: "Test pits",
          50: "Test pits",
          66: "Original plan",
          150: "Conduit detail",
          219: "Legend and notes",
          227: "Trench details",
          229: "Supply detail",
        }[page] || (page ? "Page " + page : "2024 revision")) + " ↗";
      more.href = item.relatedUrl;
    }
  }
  function setView(next) {
    if (!views.includes(next)) next = "";
    if (!field && next) {
      field = makeUnderground();
      scene.add(field.root);
    }
    if (next !== mode) select(null);
    mode = next;
    if (mode === "block" && innerWidth < innerHeight) fold(true);
    else if (mode) fold(false);
    if (field) field.root.visible = !!mode;

    document.body.dataset.subsurface = mode;
    $("utilityPanel").hidden = !mode;
    $("underStreet").setAttribute("aria-pressed", String(!!mode));
    $("underStreet").textContent = mode ? "Surface" : "Underground";
    $("depthRow").hidden = mode !== "below";
    $("stationLabels").hidden = mode !== "block";
    for (const button of modes) button.setAttribute("aria-pressed", String(button.dataset.cut === mode));
    redraw();
  }
  $("underStreet").onclick = () => switchMode(mode ? "" : "underground");
  $("cutClose").onclick = () => switchMode("");
  $("cutFold").onclick = () => fold(!$("utilityFields").hidden);
  function fold(closed) {
    const open = !closed;
    $("utilityFields").hidden = !open;
    $("cutFold").setAttribute("aria-expanded", String(open));
    redraw();
  }
  for (const b of modes) b.onclick = () => switchMode(b.dataset.cut);
  const all = $("showNetworks");
  function visibility(button, visible) {
    const key = button.dataset.line;
    field.groups[key].visible = visible;
    button.setAttribute("aria-pressed", String(visible));
    if (!visible && selection?.layer === key) select(null);
  }
  function syncFilters() {
    all.textContent = filters.every((b) => field.groups[b.dataset.line].visible) ? "Hide all" : "Show all";
    redraw();
  }
  all.onclick = () => {
    const show = filters.some((b) => !field.groups[b.dataset.line].visible);
    for (const b of filters) visibility(b, show);
    syncFilters();
  };
  for (const b of filters) {
    const key = b.dataset.line;
    b.style.setProperty("--hue", "#" + layers[key].color.toString(16).padStart(6, "0"));
    b.onclick = () => {
      visibility(b, !field.groups[key].visible);
      syncFilters();
    };
  }
  $("pipeClose").onclick = () => {
    select(null);
    redraw();
  };
  $("paving").oninput = (e) => {
    opacity = Number(e.target.value) / 100;
    $("pavingValue").textContent = e.target.value + "%";
    redraw();
  };
  $("belowDepth").oninput = (e) => {
    depth = Number(e.target.value);
    $("depthValue").textContent = depth + " ft";
    redraw();
  };

  function aim(camera, position, state) {
    field.track(position, mode === "block");
    if (mode === "block") {
      // North-west side up in landscape, increasing stations up in portrait.
      const vertical = innerWidth < innerHeight * 0.96;
      // Leave room for the panel, the crossing selector and walk controls.
      const left = vertical ? 14 : innerWidth <= 760 ? 256 : 290;
      const margin = vertical ? 14 : 24;
      const upper = vertical ? Math.min(innerHeight * 0.34, 250) : Math.min(147, innerHeight * 0.22);
      const lower = vertical ? 125 : 92;
      const areaW = Math.max(100, innerWidth - left - margin);
      const areaH = Math.max(120, innerHeight - upper - lower);
      const unit = Math.max((vertical ? 260 : 630) / areaW, (vertical ? 624 : 238) / areaH);
      const width = innerWidth * unit,
        height = innerHeight * unit;
      const dx = ((left - margin) * unit) / 2,
        dy = ((lower - upper) * unit) / 2;
      const target = point(300, 22, -5);
      Object.assign(top, {
        left: -width / 2 - dx,
        right: width / 2 - dx,
        bottom: -height / 2 - dy,
        top: height / 2 - dy,
      });
      top.position.copy(vertical ? point(178, 22, 435) : point(300, 190, 435));
      top.up.set(0, 1, 0);
      top.lookAt(target);
      top.updateProjectionMatrix();
      top.updateMatrixWorld(true);
      for (const tag of labels) {
        const projected = point(Number(tag.dataset.station), vertical ? -43 : -62, 0).project(top);
        tag.style.left = (projected.x + 1) * 50 + "%";
        tag.style.top = (1 - projected.y) * 50 + "%";
      }
      return top;
    }
    if (state.roof) return camera;
    const { x, y } = position;
    const eye = mode === "below" ? -depth : camera.position.y;
    const tilt = T.MathUtils.clamp(state.tilt + (mode === "below" ? 0.07 : -0.29), -1.48, 1.48);
    camera.position.set(x, eye, -y);
    camera.lookAt(x + Math.sin(state.yaw), eye + Math.tan(tilt), -y - Math.cos(state.yaw));
    return camera;
  }
  function render(renderer, cam, position, state, ground, buildings, trees, sky) {
    const camera = aim(cam, position, state);
    const overview = camera === top;
    transparentStreet(ground, opacity);
    const hidden = [];
    if (overview) {
      for (const part of [
        sky,
        buildings,
        trees,
        ...ground.children.filter(
          (o) =>
            !o.userData.riverBase &&
            ![
              "Ground and verges",
              "Roads, parking and driveways",
              "Sidewalks and footpaths",
              "Curbs, paint and water",
            ].includes(o.name),
        ),
      ]) {
        if (part?.visible) {
          hidden.push(part);
          part.visible = false;
        }
      }
    }
    const fog = scene.fog,
      back = scene.background;
    if (overview) {
      scene.fog = null;
      scene.background = new T.Color(0x112737);
    }
    try {
      renderer.render(scene, camera);
    } finally {
      scene.fog = fog;
      scene.background = back;
      for (const o of hidden) o.visible = true;
    }
  }
  function pick(ray, x, y, cam) {
    if (!mode) return false;
    ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      mode === "block" ? top : cam,
    );
    const item = field.pick(ray);
    select(item);
    if (item) stopWalk();
    redraw();
    return true;
  }
  return {
    setView,
    render,
    pick,
    clear: () => select(null),
    get mode() {
      return mode;
    },
    get selected() {
      return selection;
    },
    valid: (point) => onBlock(point.x, point.y),
  };
}
