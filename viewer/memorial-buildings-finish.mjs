// Original, repeatable wall studies. One array slice per style keeps every
// sector to one draw, including the pitched roofs and the projecting trim.
import * as T from "three";
import { terraceProfiles, paintTerrace } from "./memorial-terrace.mjs";

// name: [bay width (ft), typical floor (ft), opening width and height
// as a share of the bay, frame color, vertical and horizontal divisions]
export const profiles = {
  collegiate: [9.1, 11.8, 0.405, 0.59, "#efe7d5", 3, 4],
  brick: [10, 10.8, 0.64, 0.53, "#d6cabc", 3, 2],
  courtyard: [10, 11.8, 0.61, 0.56, "#efdfbf", 2, 2],
  tenTen: [10.2, 9.7, 0.54, 0.61, "#dcc9a8", 2, 2],
  dorm: [10.4, 11, 0.37, 0.52, "#faf5e4", 1, 2],
  mather: [10.2, 10.7, 0.54, 0.61, "#604739", 2, 1],
  rivermark: [10.2, 10.1, 0.58, 0.87, "#373a3d", 2, 2],
  baker: [10.5, 10.5, 0.53, 0.55, "#d7aa77", 2, 1],
  mill: [14.4, 16, 0.715, 0.72, "#424344", 5, 5],
  stone: [12.7, 15.5, 0.61, 0.685, "#646662", 3, 4],
  ribbon: [10.8, 11.4, 0.84, 0.6, "#c6beb3", 3, 2],
  glass: [10, 13.1, 0.969, 0.911, "#606a70", 2, 2],
  boards: [8.3, 10.3, 0.406, 0.54, "#fcf6e7", 2, 3],
  shop: [14.5, 17, 0.861, 0.72, "#74726c", 3, 2],
  plain: [9, 11, 0, 0],
  slate: [10, 10, 0, 0],
  membrane: [12, 12, 0, 0],
  paint: [0, 0, 0, 0],
  // Append to keep the deterministic palettes of the rest of the city.
  ...terraceProfiles,
  oneMain: [14.8, 12.8, 0.988, 0.456, "#3f404a", 4, 1],
  brickGrid: [17.7, 13.6, 0.795, 0.621, "#dadbd3", 3, 2],
  frame: [19.4, 13.4, 0.914, 0.697, "#323539", 6, 1],
  panels: [12.6, 11.8, 0.754, 0.82, "#7e8990", 2, 2],
  library: [14.9, 19.1, 0.81, 0.846, "#b7b2a4", 2, 2],
  cage: [12.2, 24, 0.957, 0.954, "#e1e0d6", 4, 6],
  ashlar: [13.4, 13.2, 0.66, 0.631, "#57544e", 3, 2],
  buff: [12, 13, 0.55, 0.54, "#e3d8c5", 2, 2],
  arch: [12.6, 18, 0.622, 0.746, "#3f4548", 3, 3],
  arcade: [13.4, 17, 0.69, 0.706, "#474849", 4, 4],
  millTop: [14.4, 16, 0.715, 0.72, "#424344", 5, 5],
  shutters: [10.4, 11.8, 0.37, 0.572, "#fcf6ed", 3, 4],
  clapboard: [10.1, 10.2, 0.335, 0.569, "#faf8eb", 2, 3],
  whiteSash: [9.4, 11.8, 0.437, 0.59, "#fffcf5", 4, 6],
  green: [9.6, 12.9, 0.82, 0.68, "#373b39", 1, 1],
  fins: [6.1, 11, 0.685, 0.78, "#4a453f", 1, 1],
  first: [10.7, 11.7, 0.55, 0.855, "#653732", 2, 1],
  plinth: [11.6, 9, 0.47, 0.391, "#8a877e", 3, 1],
};
const names = Object.keys(profiles);
export const layers = Object.fromEntries(names.map((key, i) => [key, i]));

function patternedWall(kind, surface, mask, random) {
  const [width, height, fw, fh, frame, cols, rows] = profiles[kind];
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  const glass = mask.getContext("2d", { willReadFrequently: true });
  const size = surface.width,
    tile = size / 3;
  function paint(x, y, w, h, color, reflective = false) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    glass.fillStyle = reflective ? "#fff" : "#000";
    glass.fillRect(x, y, w, h);
  }
  function fade(y, h, start, end) {
    const fill = ctx.createLinearGradient(0, y, 0, y + h);
    fill.addColorStop(0, start);
    fill.addColorStop(1, end);
    return fill;
  }
  const pick = (list) => list[Math.floor(random() * list.length)];
  if (paintTerrace(kind, ctx, glass, size)) return;
  const arched = ["millTop", "arch", "arcade"].includes(kind);
  const screened = kind === "clapboard" || kind === "shutters";
  const wood = kind === "boards" || kind === "clapboard",
    masonry = [
      "brick",
      "mill",
      "collegiate",
      "baker",
      "plain",
      "dorm",
      "tenTen",
      "courtyard",
      "brickGrid",
      "oneMain",
      "millTop",
      "shutters",
      "whiteSash",
      "arcade",
      "buff",
      "first",
      "arch",
    ].includes(kind);
  const lime = ["stone", "green", "fins", "ashlar", "library", "plinth", "mather"].includes(kind),
    slate = kind === "slate",
    shingles = slate || wood;
  const flat = kind === "membrane",
    modern = ["glass", "shop", "ribbon", "rivermark", "frame", "oneMain", "panels", "brickGrid"].includes(
      kind,
    );
  const mortar = ["buff", "first", "arch"].includes(kind)
    ? "#bdb4a7"
    : masonry
      ? "#b48f77"
      : shingles
        ? "#635f59"
        : modern
          ? "#656975"
          : "#b9b1a1";
  paint(0, 0, size, size, kind === "paint" ? "#ffffff" : mortar);
  if (kind === "paint") return;
  const localTone = {
    first: [209, 191, 159],
    green: [193, 183, 163],
    fins: [198, 184, 159],
    arch: [223, 206, 174],
    buff: [166, 153, 140],
    millTop: [159, 89, 58],
    panels: [220, 222, 217],
    brickGrid: [150, 81, 61],
    frame: [195, 185, 166],
    ashlar: [226, 215, 191],
    plinth: [169, 156, 138],
    library: [235, 227, 209],
    clapboard: [246, 243, 230],
    oneMain: [154, 72, 49],
  };
  const base =
    localTone[kind] ||
    (kind === "rivermark"
      ? [188, 89, 52]
      : kind === "mather"
        ? [146, 97, 77]
        : masonry
          ? kind === "mill"
            ? [159, 89, 58]
            : kind === "baker"
              ? [172, 78, 49]
              : [156, 78, 57]
          : lime
            ? [215, 206, 188]
            : modern
              ? [200, 195, 185]
              : flat
                ? [148, 143, 137]
                : slate
                  ? [86, 85, 86]
                  : [217, 209, 193]);
  // Running bond, panel joints and lap boards all close at the repeat seam.
  const ny = Math.round(
    (height * 3) / (masonry ? 0.249 : wood ? 0.4 : slate ? 0.69 : kind === "plinth" ? 1.42 : 3.2),
  );
  const nx = wood ? 1 : Math.round((width * 3) / (masonry ? 0.74 : slate ? 1.18 : 5.9));
  const sx = size / nx,
    sy = size / ny;
  for (let i = 0; i < ny; i++) {
    for (let j = 0; j < nx; j++) {
      const x = (j + ((masonry || slate) && i % 2 ? 0.5 : 0)) * sx,
        y = i * sy;
      const f = 1 + (random() - 0.5) * (masonry ? 0.32 : slate ? 0.27 : 0.072);
      const rgb = base.map((v) => Math.round(v * f));
      const face = "rgb(" + rgb.join(",") + ")";
      const gap = masonry ? 0.52 : 0.83;
      for (const xx of x + sx > size + 0.01 ? [x, x - size] : [x]) {
        paint(xx, y, sx - (wood ? 0 : gap), sy - gap, face);
        if (shingles) paint(xx, y, sx, sy, fade(y, sy, "#1f232839", "#fcf5df25"));
        if (lime || modern) paint(xx, y, sx, 1, "#fff8e863");
      }
    }
  }
  if (!fw) return;
  // A nine-bay repeat with varied interior luminance, curtains, mullions
  // and shadows. Alpha is a glazing mask, never surface transparency.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const w = fw * tile,
        h = fh * tile,
        x = (j + 0.5) * tile - w * 0.5,
        y = (i + 0.49) * tile - h * 0.5;
      const left = j * tile,
        top = i * tile;
      if (kind === "green" || kind === "fins") {
        paint(x - 9, y - 8, w + 18, h + 16, "#514b40");
        paint(x - 9, y + h + 3, w + 18, 6, "#e6dac6");
        paint(x - 6, y - 9, 3, h + 15, "#aa9f8b");
        paint(x - 8, y - 7, w + 17, 10, "#363530");
      }
      if (kind === "panels") {
        paint(left, top, 0.17 * tile, tile, ["#8b9ca7", "#cfd4d3", "#788795"][j]);
        paint(left + 2, top, 3, tile, "#f3f1ed");
        paint(x, y + h, w, tile - h, "#688091");
      }
      if (kind === "brickGrid" || kind === "frame") {
        paint(left, top, tile, 12, "#ded4bf");
        paint(left, top + 12, tile, 8, fade(top + 12, 8, "#453934b0", "#443a3000"));
        paint(left, top, 9, tile, "#e3d9c7");
        paint(left + 9, top + 12, 4, tile - 12, "#1b171948");
        if (kind === "frame") paint(x, y, w, h + 19, "#363940");
      }
      if (screened) {
        const panel = kind === "clapboard" ? "#223534" : "#faf5e6";
        for (const edge of [x - w * 0.51 - 5, x + w + 5]) {
          paint(edge, y - 4, w * 0.51, h + 10, "#372c27");
          paint(edge + 1, y - 3, w * 0.51 - 2, h + 7, panel);
          for (let l = y + 1; l < y + h; l += 3) paint(edge + 4, l, w * 0.51 - 8, 1, "#1c1b225a");
        }
      }
      const trim = modern ? 1.6 : 3.9,
        stone = kind === "collegiate" || kind === "courtyard" || kind === "whiteSash" || lime;
      if (arched) {
        // Clip both the color and the reflection channel at the curved head.
        const rise = kind === "millTop" ? 0.16 * h : 0.43 * w;
        for (const c of [ctx, glass]) {
          c.save();
          c.beginPath();
          c.moveTo(x - 5, y + h + 6);
          c.lineTo(x - 5, y + rise);
          c.ellipse(x + w / 2, y + rise, w / 2 + 5, rise + 4, 0, Math.PI, Math.PI * 2);
          c.lineTo(x + w + 5, y + h + 6);
          c.closePath();
          c.lineWidth = 9;
          c.strokeStyle = c === glass ? "#000" : "#e6d6b8";
          c.stroke();
          c.clip();
        }
      }
      if ((stone && !["green", "fins"].includes(kind)) || wood || kind === "mill") {
        const pad = wood ? 7 : 4;
        paint(x - pad - 2, y + h + 2, w + pad * 2 + 4, 10, fade(y + h + 2, 10, "#170f11a0", "#29232600"));
        paint(x - pad, y - pad, w + pad * 2, h + pad * 2, wood ? "#ebe7d7" : "#665144");
        paint(x - pad - 3, y - pad - 4, w + pad * 2 + 6, 6, lime ? "#e0d7c2" : "#ccb99e");
        paint(x - pad - 3, y + h + pad - 1, w + pad * 2 + 6, 6, "#d6c9b8");
      }
      if (kind === "ribbon") {
        paint(j * tile, y - 5, tile, h + 10, "#4d4e4c");
        paint(j * tile, y + h + 7, tile, 4, "#e5dccb");
        paint(j * tile, y + h + 11, tile, 9, fade(y + h + 11, 9, "#59474175", "#64544900"));
      }
      paint(x - trim - 1, y - trim - 1, w + trim * 2 + 2, h + trim * 2 + 2, "#2c292a");
      paint(x - trim, y - trim, w + trim * 2, h + trim * 2, frame);
      const shade = pick(["#2c3238", "#37373d", "#212b33", "#404245", "#222931", "#42444b"]);
      paint(x, y, w, h, fade(y, h, modern ? "#2a4657" : "#394149", shade), true);
      if (kind === "cage") paint(x, y, w, h, "#8c8a7e", true);
      if (random() < 0.72 && !["oneMain", "frame", "cage", "library", "arch"].includes(kind)) {
        const dh = h * (random() ** 2 * 0.59 + 0.08);
        paint(x, y, w, dh, fade(y, dh, "#534c44", pick(["#8f8b77", "#686761", "#ae9e7f", "#706b66"])), true);
        paint(x, y + dh, w, 1.9, "#363835", true);
      }
      if (random() > 0.47 && !modern && !arched && !["cage", "green", "fins"].includes(kind)) {
        const cw = w * (random() * 0.2 + 0.1);
        paint(x, y, cw, h, "#cbbfac48", true);
        paint(x + w - cw * 0.85, y, cw * 0.85, h, "#e2cdab51", true);
      }
      paint(x, y, w, h * 0.29, fade(y, h * 0.29, "#12152288", "#13141600"), true);
      paint(x, y, 3, h, "#15161481", true);
      const line = kind === "mill" ? 1.7 : 1.28;
      for (let m = 1; m < cols; m++) {
        const u = x + (w * m) / cols,
          g = modern || kind === "baker" || kind === "brick" ? 2.6 : line;
        paint(u - g * 0.5, y, g + 1, h, "#23262d");
        paint(u - g * 0.5, y, g, h, frame);
      }
      for (let m = 1; m < rows; m++) {
        const v = y + h * (modern ? 0.27 : m / rows),
          g = 2 * m === rows ? 3 : line;
        paint(x, v, w, g + 1, "#25282b");
        paint(x, v, w, g, frame);
      }
      if (arched) {
        ctx.restore();
        glass.restore();
        paint(x - 9, y + h + 5, w + 18, 5, "#e5d4b4");
      }
    }
}

const size = 512;
export const atlasBytes = size * size * 4 * names.length;

function canvas(side) {
  // Use the same rasterizer for a direct visit and a streamed block.
  // Edge antialiasing can differ between DOM and offscreen canvases.
  if (typeof OffscreenCanvas !== "undefined") {
    const offscreen = new OffscreenCanvas(side, side);
    if (offscreen.getContext("2d", { willReadFrequently: true })) return offscreen;
  }
  const c = document.createElement("canvas");
  c.width = c.height = side;
  return c;
}

export function paintAtlas(create = canvas) {
  const surface = create(size), mask = create(size);
  let seed = 991739;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = new Uint8Array(atlasBytes);
  for (const [id, kind] of names.entries()) {
    patternedWall(kind, surface, mask, random);
    const color = surface.getContext("2d").getImageData(0, 0, size, size).data;
    const glass = mask.getContext("2d").getImageData(0, 0, size, size).data;
    for (let j = 0; j < color.length; j += 4) {
      const grain = (random() - 0.5) * (glass[j] > 120 ? 4 : 17);
      for (let k = 0; k < 3; k++) color[j + k] += grain;
      color[j + 3] = glass[j];
    }
    data.set(color, id * size * size * 4);
  }
  return data;
}

function makeAtlas(data) {
  const atlas = new T.DataArrayTexture(data, size, size, names.length);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.magFilter = T.LinearFilter;
  atlas.minFilter = T.LinearMipMapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.needsUpdate = true;
  return atlas;
}

// Keep Lambert lighting, shadow maps, fog and color management intact. The
// small view-dependent glint is an illustrated horizon, not a captured scene.
export function buildingFinish(renderer, pixels) {
  const atlas = makeAtlas(pixels ?? paintAtlas());
  renderer?.initTexture(atlas);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.facadeAtlas = { value: atlas };
    shader.vertexShader =
      "attribute float surfaceIndex; varying vec3 wallUV;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\nwallUV = vec3(uv,surfaceIndex);",
      );
    shader.fragmentShader =
      `uniform highp sampler2DArray facadeAtlas;
      varying vec3 wallUV;
      ` +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
      vec4 panel = texture(facadeAtlas, wallUV);
      diffuseColor.rgb *= panel.rgb;
      `,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `
      if (panel.a > 0.005) {
        vec3 eye = normalize(vViewPosition);
        vec3 ray = inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float u = ray.x*8.+ray.z*10.;
        float edge = .064 + .048*sin(u*2.4)+.026*sin(u*6.)+.012*sin(u*14.);
        float top = smoothstep(edge-.022,edge+.028,ray.y);
        vec3 sky = mix(vec3(.68,.775,.84), vec3(.20,.43,.68),smoothstep(.08,.78,ray.y));
        vec3 reflection = mix(vec3(.057,.095,.083), sky, top);
        float glint = pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        // A shallow room behind each frame. The back wall slides at an
        // angle to the glass, with a few shades and warm lights left on.
        vec2 cell = wallUV.xy*3.;
        vec2 bay = floor(cell);
        vec2 rear = fract(cell)-.5+vec2(ray.x+ray.z,-ray.y)*.15;
        float seed = fract(dot(bay,vec2(.633,.429))+.034*bay.x*bay.y);
        float room = (1.-smoothstep(.23,.28,abs(rear.x)))*
                     (1.-smoothstep(.16,.23,abs(rear.y)));
        float lit = smoothstep(.864,.928,seed);
        vec3 glow = mix(vec3(.019,.025,.032),vec3(.237,.157,.077),lit);
        float bulb = lit*(1.-smoothstep(.009,.027,abs(rear.y+.138)))*
                     (1.-smoothstep(.08,.12,abs(rear.x)));
        float nearGlass = 1.-smoothstep(150.,460.,length(vViewPosition));
        vec3 interior = (room*glow+vec3(.68,.48,.28)*bulb)*nearGlass;
        totalEmissiveRadiance += panel.a*(reflection*(.116+.33*glint)+interior);
      }
      `,
        );
  };
  mat.addEventListener("dispose", () => atlas.dispose());
  return mat;
}
