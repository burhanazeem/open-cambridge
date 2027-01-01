// Sidewalk poems and public art in the street view, from data/public-art.json. Walk imports this
// module the first time the layer is turned on, so a visit without it pays nothing.
//
// Each stamped poem is drawn as a concrete panel on its own sidewalk. The words are the City's. The
// panel, lettering and wear are drawn to resemble City photos of the stamps and are not a scan.
// A small set of outdoor works have photo studies. The rest keep their location plaque.
// Walk passes in the few Three.js classes used here, so this file has no copy of the library.
import { CATEGORIES, artLinks, artStyles, drawIcon, existed, filterItems, lead, loadPublicArt, mapItems, showArt } from "./public-art.js?v=20261228-cast";
import { reliefKey, castBronze } from "./valve-reliefs.mjs?v=20261228-foundry";
import { site, studies, approach, makeSculpture, releaseSculpture } from "./public-art-models.mjs?v=20261228-portal";

import { makeSetting } from "./public-art-sites.mjs?v=20261228-portal";

export const RANGE = 300;
// Signs over the markers, nearest first. Plain plaques stay visible for the full range.
const SIGNS = 1, SIGN_RANGE = 148, MERGE_FT = 11;
// Walk's sidewalk sits 0.39 feet above the terrain. The panel lies just proud of it.
const WALK_FT = 0.39, PROUD = 0.009, JOINT_FT = 0.024;
// Feet from the eye. Fine lettering costs a large canvas, so only the nearest panels get it.
const FINE_FT = 46, COARSE_FT = 185, DROP_FT = 240;
const FONT = 'Verdana, "DejaVu Sans", Geneva, Tahoma, sans-serif';
const INK = "#263752", CREAM = "#fcf4e5";
const rad = Math.PI / 180;

// ------------------------------------------------------------------ the stamped panel

// How worn the drawing looks, from the City's condition. 0 is crisp and 1 is nearly gone.
export function wear(poem) {
  const by = { "Excellent Condition": 0.05, "Good Condition": 0.2, "Mild Degradation": 0.42,
    "Poor Stamp Results": 0.55, "Poor Condition": 0.68 };
  return Math.min(0.8, (by[poem.condition] ?? 0.35) + (poem.status === "Retired" ? 0.1 : 0));
}

// The rows of lettering, top to bottom, as the City sets them: title, poem, poet, year. An untitled
// poem carries no title. A null row is a blank line.
export function stampRows(poem, wide = 38) {
  const rows = [];
  if (poem.title.toLowerCase() !== "untitled") {
    const words = poem.title.split(" ");
    while (words.length) {
      let row = words.shift();
      while (words.length && row.length + words[0].length < wide) row += " " + words.shift();
      rows.push(row);
    }
    rows.push(null);
  }
  for (const line of poem.poem_text.split("\n")) rows.push(line.trim() ? line.trimEnd() : null);
  return [...rows, null, poem.author, null, String(poem.contest_year)];
}

// Type size in feet and the lettering's top left corner, so every row fits its panel. measure gives
// a row's width in ems.
export function setType([across, along], rows, measure) {
  const widest = Math.max(...rows.map((r) => (r ? measure(r) : 0)));
  const room = across - 0.86, tall = along - 0.8, leading = 1.32;
  const em = Math.min(0.245, room / widest, tall / (rows.length * leading));
  const block = em * leading * rows.length;
  // City stamps sit left and a little high on the panel.
  return { em, leading: em * leading, left: Math.max(0.43, (across - widest * em) / 2 - 0.12),
    top: Math.max(0.4, (along - block) * 0.42), wide: widest * em, tall: block };
}

// A repeatable random stream, so a panel looks the same on every visit.
export function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), h | 1);
    h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}

const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// Browsers queue canvas drawing until it is read. Reading one pixel now keeps each pause honest.
const settle = (g) => g.getImageData(0, 0, 1, 1);

// Height field and color share one layout, so grooves in the light match grooves in the paint.
function letterMask(poem, w, h, ft) {
  const c = canvasOf(w, h), g = c.getContext("2d", { willReadFrequently: true });
  const rows = stampRows(poem);
  g.font = "500 100px " + FONT;
  const type = setType(poem.slab.size, rows, (r) => g.measureText(r).width / 100);
  g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  g.font = "500 " + (type.em * ft).toFixed(2) + "px " + FONT;
  // The rubber type is a little taller than the screen font at this width.
  g.scale(1,1.08);
  rows.forEach((row, i) => {
    if (row) g.fillText(row, type.left * ft, (type.top + type.leading * (i + 0.82)) * ft/1.08);
  });
  return { mask: c, type };
}

// The faint rectangle left by the rubber mat, plain on stamps through 2019 and barely there after.
const matted = (poem) => {
  const id = poem.poem_id.slice(-3);
  if (["001","009","010","012","015","021","032","037"].includes(id)) return 1;
  return poem.contest_year <= 2019 ? .55 : .18;
};

// Paints one panel. It pauses often, so a large canvas can be spread over many frames.
function* drawPanel(poem, width, fine) {
  const [across, along] = poem.slab.size, w = width, h = Math.round((width * along) / across), ft = w / across;
  const random = seeded(poem.poem_id), worn = wear(poem);
  const { mask, type } = letterMask(poem, w, h, ft);
  const base = canvasOf(w, h), b = base.getContext("2d", { willReadFrequently: true });
  // The City pours a fresh panel for each stamp, so it is a little paler than the walk around it.
  // Large soft stains first, since concrete is never one flat gray.
  b.fillStyle = "#c9c4bb";
  b.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = random() * w, y = random() * h, r = (0.35 + random() * 1.5) * ft, dark = random() < 0.45 + worn * 0.25;
    const stain = b.createRadialGradient(x, y, 0, x, y, r), a = (0.05 + random() * (0.06 + worn * 0.09)).toFixed(3);
    stain.addColorStop(0, dark ? "rgba(112,108,98," + a + ")" : "rgba(246,243,235," + a + ")");
    stain.addColorStop(1, dark ? "rgba(112,108,98,0)" : "rgba(246,243,235,0)");
    b.fillStyle = stain;
    b.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Then the cement's own mottling, from coarse clouds to a sandy grain.
  for (const [cell, strength] of fine ? [[0.42, 0.36], [0.11, 0.32], [0.026, 0.56]] : [[0.42, 0.26]]) {
    const gw = Math.ceil(across / cell), gh = Math.ceil(along / cell), small = canvasOf(gw, gh), n = small.getContext("2d");
    const noise = n.createImageData(gw, gh);
    for (let i = 0; i < noise.data.length; i += 4) {
      noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = 60 + random() * 135;
      noise.data[i + 3] = 255;
    }
    n.putImageData(noise, 0, 0);
    b.globalCompositeOperation = "soft-light";
    b.globalAlpha = strength * (1 + worn * 0.5);
    b.drawImage(small, 0, 0, w, h);
    yield;
  }
  b.globalCompositeOperation = "source-over";
  b.globalAlpha = 1;
  // Broom finish: fine strokes across the walking direction.
  const strokes = Math.round(along * (fine ? 520 : 40));
  for (let i = 0; i < strokes; i++) {
    if (i % 150 === 149) yield settle(b);
    const y = random() * h, x = random() * w, length = (0.22 + random() * 1.65) * ft;
    b.strokeStyle = random() < 0.5 ? "rgba(78,74,68,.19)" : "rgba(250,248,242,.24)";
    b.lineWidth = Math.max(0.5, ft * 0.004);
    b.beginPath();
    b.moveTo(x - length / 2, y);
    b.lineTo(x + length / 2, y + (random() - 0.5) * ft * 0.02);
    b.stroke();
  }
  // Depth in 0 to 1. Joints and the mat are drawn, then the letters, worn away in patches.
  const depth = canvasOf(w, h), d = depth.getContext("2d", { willReadFrequently: true });
  d.fillStyle = "#000";
  d.fillRect(0, 0, w, h);
  const pad = 0.2 * ft;
  d.fillStyle = "rgba(255,255,255," + (0.13 * matted(poem) * (1 - worn * 0.6)).toFixed(3) + ")";
  const matX = type.left * ft - pad, matY = type.top * ft - pad;
  const matWidth = Math.min(w - matX - 0.2 * ft, type.wide * ft + 2 * pad);
  const matHeight = Math.min(h - matY - 0.2 * ft, type.tall * ft + 2 * pad);
  d.fillRect(matX, matY, matWidth, matHeight);
  d.lineWidth = Math.max(1,ft*.012);
  d.strokeStyle = "rgba(255,255,255," + .44*matted(poem) + ")";
  d.strokeRect(matX,matY,matWidth,matHeight);
  d.filter = fine ? "blur(" + (ft * 0.0025).toFixed(2) + "px)" : "none";
  d.drawImage(mask, 0, 0);
  d.filter = "none";
  yield settle(d);
  if (fine) {
    for (let i = 0; i < 90 * worn * across; i++) {
      if (i % 40 === 39) yield settle(d);
      const x = random() * w, y = random() * h, r = (0.03 + random() * 0.3) * ft;
      const rub = d.createRadialGradient(x, y, 0, x, y, r), a = (random() * worn * 0.85).toFixed(3);
      rub.addColorStop(0, "rgba(0,0,0," + a + ")");
      rub.addColorStop(1, "rgba(0,0,0,0)");
      d.fillStyle = rub;
      d.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  const field = d.getImageData(0, 0, w, h).data;
  // Taper the stamp towards the bottom of each stroke. Keep the original
  // coverage in red for the chipped rim and the V section in green.
  const row = w*4;
  if (fine) for (let y=2; y<h-2; y++) {
    if (y%64===63) yield;
    for (let x=2,i=y*row+8; x<w-2; x++,i+=4) if (field[i]) {
      const corners=(field[i-8]+field[i+8]+field[i-row*2]+field[i+row*2])*.25;
      const core=Math.min(field[i-4],field[i+4],field[i-row],field[i+row]);
      field[i+1]=.42*field[i]+.32*core+.26*corners;
    }
  }
  yield;
  // Depth increases into the concrete. Keep the two gradients in tangent space,
  // with canvas rows inverted relative to texture v. No baked light direction.
  const cement = b.getImageData(0, 0, w, h).data;
  // Angular chips as in paving-grain. Write into the binder channel before
  // taking differences so the same flecks scatter light along their edges.
  const pits = fine ? Math.round(across*along*(1850 + worn*1000)) : 0;
  for (let k = 0; k < pits; k++) {
    if (k % 1500 === 1499) yield;
    const cx = random()*w, cy = random()*h, skew = random()-0.5;
    const rx = ft*(0.003 + random()**4*0.011), ry = rx*(0.43 + random()*0.57);
    const chip = 36 + 216*random()**0.69;
    for (let y = Math.max(0, Math.floor(cy-ry)); y <= cy+ry && y < h; y++) {
      const v = (y-cy)/ry;
      for (let x = Math.max(0, Math.floor(cx-1.5*rx)); x <= cx+1.5*rx && x < w; x++) {
        const u = (x-cx)/rx + v*skew;
        const r = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u)+Math.abs(v))*0.68);
        if (r >= 1) continue;
        const i = y*row+4*x+1;
        cement[i] += (chip-cement[i])*(1-r*r)*0.84;
      }
    }
  }
  const pixels = new Uint8ClampedArray(row*h);
  const hold = 1 - worn*0.42, roll = ft*0.055;
  for (let y = 0, i = 0; y < h; y++) {
    if (y % 24 === 23) yield;
    for (let x = 0; x < w; x++, i += 4) {
      const v = field[i+1]/255;
      const left = x ? i-4 : i, right = x+1 < w ? i+4 : i;
      const north = y ? i-row : i, south = y+1 < h ? i+row : i;
      const edgeX = Math.min(x, w-1-x), edgeY = Math.min(y, h-1-y);
      const rim = Math.min(edgeX, edgeY);
      const bevel = Math.max(0, 1-rim/roll), tooled = rim < ft*0.135;
      const grain = random()-0.5;
      const amplitude = fine ? 0.021*ft*hold*(1+0.64*grain) : 0;
      const grit = tooled ? 0.003 : 0.009;
      let dx = amplitude*(field[right+1]-field[left+1])/255 + grit*(cement[left]-cement[right]);
      let dy = amplitude*(field[north+1]-field[south+1])/255 + grit*(cement[south]-cement[north]);
      if (edgeX < edgeY) dx += bevel*(x < w/2 ? -1 : 1);
      else dy += bevel*(y < h/2 ? 1 : -1);
      const norm = 127/Math.sqrt(1 + dx*dx + dy*dy);
      // The recess holds dust and receives less skylight. Smooth tooling at the
      // edges exposes less aggregate. Match paving-stone's lip and broom scale.
      const stain = Math.max(0, 1-rim/(ft*.29));
      const dirt = stain*stain*(.14 + grain*.14 + (215-cement[i])*.003);
      const tone = (cement[i+1] + grain*(tooled ? 32 : 60))/255 - dirt;
      // Crumbled, pale lip around the darker pressed floor.
      const wall = fine && x>1 && y>1 && x<w-2 && y<h-2 ?
        Math.max(0,(field[i-8]+field[i+8]+field[i-2*row]+field[i+2*row])/1020-field[i]/255) : 0;
      const occlusion = 1 + (.87+grain*.66)*wall - (fine ? .77 + .36*grain : .61)*hold*v;
      pixels[i] = 128 + norm*dx;
      pixels[i+1] = 128 + norm*dy;
      pixels[i+2] = 255*tone*tone*occlusion*occlusion*(1-0.64*bevel*bevel);
      pixels[i+3] = 225 + grain*27 + v*29 - (tooled ? 36 : 0) - 0.6*(cement[i+1]-195);
    }
  }
  return { pixels: new Uint8Array(pixels.buffer), w, h, fine };
}

// A single mip chain for the diffuse, normal and roughness maps. RG holds
// tangent normal xy, B is linear gray and A is roughness. Reconstruct z after
// filtering, leaving Three's lights, shadows, fog and wet pass intact.
function concreteMaps(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <map_fragment>", `
      vec4 stampTexel = texture2D(map, vMapUv);
      diffuseColor.rgb *= stampTexel.b;`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * stampTexel.a;")
    .replace("#include <normal_fragment_maps>", `
      vec2 slope = (stampTexel.rg * 255. - 128.) / 127.;
      normal = normalize(tbn * vec3(slope * normalScale, sqrt(max(.001, 1.-dot(slope,slope)))));`);
}

// Pack normal xyz and roughness into one map alongside the sRGB metal color.
function bronzeMaps(shader) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>",
    "float roughnessFactor = texture2D(normalMap, vNormalMapUv).a;")
    .replace("#include <metalnessmap_fragment>",
      "float metalnessFactor = metalness - .36*smoothstep(.38,.76,roughnessFactor);")
    .replace("#include <opaque_fragment>", `
      // Broad patch of sky and soft reflected horizon, following the eye.
      vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float worn = 1.-smoothstep(.26,.64,roughnessFactor);
      float sky = smoothstep(-.15,.84,r.y);
      float windowLight = pow(max(0.,dot(r,normalize(vec3(-.5,.76,.35)))),mix(4.,13.,worn));
      float sheen = (.18 + .44*sky + .82*windowLight)*(.66+.68*worn);
      outgoingLight += sheen*(diffuseColor.rgb + vec3(.24,.25,.27)*worn*windowLight);
      #include <opaque_fragment>`);
}

function valveFacing(item) {
  const [x,y] = item.record.plate.at;
  return Math.atan2(item.stand[0]-x,item.stand[1]-y);
}

export function plateShape({ at, diameter_in }, level, yaw = 0, collar = false) {
  const position = [], uv = [], index = [], segments = 64;
  const section = collar ? [[1,.003],[1.025,.006],[1.13,.005],[1.16,.003]]
    : [[0,.007],[.78,.007],[.81,.01],[.89,.004],[.91,.011],[.965,.013],[1,.003]];
  for (const [k,h] of section) {
    const start = position.length/3, radius = k*diameter_in/24;
    for (let i = 0; i < segments; i++) {
      const a = i*2*Math.PI/segments, x = Math.cos(a), y = Math.sin(a);
      const r = collar && k>1.1 ? radius*(1+.013*Math.sin(i*17)+.008*Math.cos(i*13)) : radius;
      const point = [at[0]+r*Math.cos(a-yaw), at[1]+r*Math.sin(a-yaw)];
      position.push(point[0], level(point)+WALK_FT+h, -point[1]);
      uv.push((1+k*x)/2, (1+k*y)/2);
      if (start) {
        const b = start+i, c = start+(i+1)%segments;
        index.push(b-segments, b, c);
        if (collar || start > segments) index.push(b-segments, c, c-segments);
      }
    }
  }
  return { position, uv, index };
}


// Points on the panel in the City's grid. u runs across the lettering and v from its foot to its head.
export function slabPoint({ at, up, size }, u, v) {
  const s = Math.sin(up * rad), c = Math.cos(up * rad), a = (u - 0.5) * size[0], b = (v - 0.5) * size[1];
  return [at[0] + c * a + s * b, at[1] - s * a + c * b];
}

// A panel laid over the terrain: a fine grid, since a hill bends under it, and a dark joint around.
export function slabShape(slab, level, columns = 8, rows = 8, grow = 0, lift = PROUD) {
  const position = [], uv = [], index = [], [ax, ay] = slab.size;
  const gu = grow / ax, gv = grow / ay;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns, v = j / rows, p = slabPoint(slab, u * (1 + 2 * gu) - gu, v * (1 + 2 * gv) - gv);
      position.push(p[0], level(p) + WALK_FT + lift, -p[1]);
      uv.push(u, v);
      if (i < columns && j < rows) {
        const a = j * (columns + 1) + i, b = a + 1, c = a + columns + 1, e = c + 1;
        index.push(a, b, e, a, e, c);
      }
    }
  }
  return { position, uv, index };
}

// ------------------------------------------------------------------ where to stand

// The view that opens a poem or work from a link. A reader stands below the last line and looks
// down at the panel. On a phone the card covers the lower half, so the panel is framed above it. For a work, stand back toward the street with the marker ahead.
export function artStop(item, { street, clear = () => true, phone = false } = {}) {
  if (item.record.plate && reliefKey(item.key)) {
    const [x, y] = item.record.plate.at, yaw = valveFacing(item);
    return { x: x-4.1*Math.sin(yaw), y: y-4.1*Math.cos(yaw), yaw, tilt: phone ? -1.12 : -0.85, focus: [x, y] };
  }
  if (item.poem && item.record.slab) {
    const { slab } = item.record, up = slab.up * rad;
    // At 73 degrees on a portrait phone the near corners set the width.
    // Aim the bottom edge above the sheet, shortening the approach at walls.
    const reach = phone ? Math.max(5.5, 1.47*slab.size[0]) : 3.4;
    for (let gap = reach; ; gap = Math.max(3.4, gap-0.5)) {
      const back = slab.size[1]/2 + gap;
      const x = slab.at[0] - Math.sin(up)*back, y = slab.at[1] - Math.cos(up)*back;
      if (gap > 3.4 && !clear([x,y], slab.at)) continue;
      const tilt = phone ? -Math.atan2(5.75-WALK_FT, gap)-0.17 : -0.68;
      return { x, y, yaw: up, tilt, focus: slab.at };
    }
  }
  const [mx, my] = item.stand, near = item.poem ? 9 : 15;
  const toward = street ? Math.atan2(street[0] - mx, street[1] - my) : Math.PI;
  for (const reach of [near, near * 0.65]) {
    for (const turn of [0.45, -0.45, 0, 0.95, -0.95, 1.5, -1.5, 2.2, -2.2, Math.PI]) {
      const a = toward + turn, x = mx + Math.sin(a) * reach, y = my + Math.cos(a) * reach;
      if (clear([x, y], [mx, my])) return { x, y, yaw: a + Math.PI, tilt: phone ? -0.34 : -0.17, focus: [mx, my] };
    }
  }
  return { x: mx + Math.sin(toward) * near, y: my + Math.cos(toward) * near, yaw: toward + Math.PI, tilt: -0.2, focus: [mx, my] };
}

// Neighbors closer than a sidewalk's width share one marker, at the spot of the first one listed.
export function groupMarkers(items) {
  const groups = [];
  for (const item of items) {
    const near = !item.record.plate && groups.find((g) => !g.items[0].record.plate &&
      Math.hypot(g.at[0] - item.stand[0], g.at[1] - item.stand[1]) < MERGE_FT);
    if (near) near.items.push(item);
    else groups.push({ at: item.stand, items: [item] });
  }
  for (const g of groups) g.items.sort(lead);
  return groups;
}

// ------------------------------------------------------------------ markers

export function short(g, text, wide) {
  if (g.measureText(text).width <= wide) return text;
  const words = text.replace(/^Untitled \((.+)\)$/, "$1").split(/\s+/);
  if (g.measureText(words.join(" ")).width <= wide) return words.join(" ");
  while (words.length) {
    const title = words.join(" ").replace(/[,.:]$/, "");
    if (g.measureText(title + "…").width <= wide && !title.includes("(")) return title + "…";
    words.pop();
  }
  return "…";
}

// A cream board with the category, title and maker, like the signs on local places.
function paintSign(T, { category, name, by, more }) {
  const c = canvasOf(8, 8), g = c.getContext("2d"), poem = category === "poem";
  const big = poem ? "400 40px Georgia, serif" : "700 37px Instrument, system-ui, sans-serif";
  const small = "500 27px Instrument, system-ui, sans-serif", suffix = more ? "  +" + more : "";
  g.font = big;
  const title = short(g, name, 360 - g.measureText(suffix).width) + suffix, first = g.measureText(title).width;
  g.font = small;
  const maker = short(g, by, 360), second = g.measureText(maker).width;
  c.width = 118 + Math.ceil(Math.max(first, second)) + 34;
  c.height = 162;
  g.strokeStyle = g.fillStyle = INK;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(c.width / 2, 126);
  g.lineTo(c.width / 2, c.height);
  g.stroke();
  g.beginPath();
  g.roundRect(4, 4, c.width - 8, 124, 24);
  g.fillStyle = CREAM;
  g.fill();
  g.lineWidth = 3.5;
  g.stroke();
  g.save();
  g.translate(62, 66);
  drawIcon(g, category, 37);
  g.restore();
  g.textBaseline = "middle";
  g.fillStyle = INK;
  g.font = big;
  g.fillText(title, 118, 48);
  g.font = small;
  g.fillStyle = "#4a5a70";
  g.fillText(maker, 118, 92);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  // Drawn over leaves and wires, yet still recorded in the depth buffer. Otherwise Walk's contact
  // shading, which reads depth, prints the leaves behind a sign onto its face.
  const material = new T.SpriteMaterial({ map, fog: false, toneMapped: false, depthFunc: T.AlwaysDepth, alphaTest: 0.35 });
  material.userData.size = [c.width * 0.0245, c.height * 0.0245];
  return material;
}

// The face of a marker: cream enamel in a bronze frame. A poem's shows ruled lines of verse.
function paintFace(category) {
  const c = canvasOf(256, 192), g = c.getContext("2d"), { color } = CATEGORIES[category];
  g.fillStyle = "#6d5236";
  g.fillRect(0, 0, 256, 192);
  g.fillStyle = CREAM;
  g.beginPath();
  g.roundRect(11, 11, 234, 170, 8);
  g.fill();
  g.save();
  g.translate(68, 96);
  drawIcon(g, category, 40);
  g.restore();
  g.fillStyle = color;
  for (const [y, wide] of [[62, 96], [84, 112], [106, 82], [128, 58]]) {
    g.globalAlpha = y === 62 ? 0.95 : 0.5;
    g.fillRect(124, y, wide, y === 62 ? 9 : 6);
  }
  return c;
}

// The small shapes every marker is built from, merged into one geometry per material. Each part is
// a box or cylinder given in feet, with y up and the reader standing toward +z.
function merged(T, parts) {
  const position = [], normal = [], uv = [], index = [];
  for (const part of parts) {
    const start = position.length / 3;
    position.push(...part.attributes.position.array);
    normal.push(...part.attributes.normal.array);
    uv.push(...part.attributes.uv.array);
    for (const i of part.index.array) index.push(i + start);
    part.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  out.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  out.setIndex(index);
  return out;
}

const TILT = 0.92; // The plaque leans back like a museum label.
const FACE_FT = [1.15, 0.86], FACE_AT = 2.82, POEM_SCALE = 0.72;

function markerParts(T) {
  const box = (w, h, d, x, y, z, tilt = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (tilt) g.rotateX(-tilt);
    return g.translate(x, y, z);
  };
  // The stone runs down past the sidewalk's height, to sit in a lawn or a parking lot as well.
  const base = new T.CylinderGeometry(0.34, 0.42, 0.62, 20).translate(0, -0.11, 0);
  const foot = new T.CylinderGeometry(0.26, 0.31, 0.09, 20).translate(0, 0.245, 0);
  const stem = new T.CylinderGeometry(0.052, 0.066, 2.5, 12).translate(0, 1.5, 0);
  const collar = new T.CylinderGeometry(0.1, 0.075, 0.12, 12).translate(0, FACE_AT - 0.16, 0);
  const back = box(FACE_FT[0] + 0.09, FACE_FT[1] + 0.09, 0.07, 0, FACE_AT, 0, TILT);
  const face = new T.PlaneGeometry(...FACE_FT);
  face.translate(0, 0, 0.041).rotateX(-TILT).translate(0, FACE_AT, 0);
  const reach = new T.BoxGeometry(1.5, 3.5, 1.1).translate(0, 1.75, 0);
  return { stone: merged(T, [base]), bronze: merged(T, [foot, stem, collar, back]), face, reach };
}

// ------------------------------------------------------------------ the layer

export async function walkPublicArt(T, scene, options) {
  const { level, street, clear = () => true, inside = () => false, date = () => null, phone = false,
    labels, anisotropy = 8, soften = () => {}, warm = () => {} } = options;
  const [data] = await Promise.all([loadPublicArt(), artStyles()]);
  const all = mapItems(data), outdoors = filterItems(all, { outdoors: true });
  const models = outdoors.filter(i => studies[i.key]);
  for (const item of outdoors) {
    if (item.record.plate && reliefKey(item.key)) {
      item.illustration = "Illustrated relief at the recorded diameter, based on the Cambridge Arts photo. Direction and placement are approximate.";
    }
    const place = site(item);
    if (!place) continue;
    item.stand = place.stand;
    item.illustration = (item.key === "CAC.97.02" ? "Walk shows the boulder with the bronze inlay. " : "") +
      "3D illustration based on Cambridge Arts dimensions and photograph. Placement, angles and finishes are approximate.";
  }
  // Other components of Spiral have pins inside the boulder footprint.
  // Share its lectern there, keeping the individual cards and source points.
  const boulder = site(models.find(i => i.key === "CAC.97.02.1") || {});
  if (boulder) for (const item of outdoors) {
    if (!item.key.startsWith("CAC.97.02.")) continue;
    const dx = item.at[0]-boulder.x, dy = item.at[1]-boulder.y;
    if (Math.abs(dx*boulder.u-dy*boulder.v) < boulder.across+1 &&
        Math.abs(dx*boulder.v+dy*boulder.u) < boulder.back+1) item.stand = boulder.stand;
  }
  const sculptures = new T.Group();
  sculptures.name = "Public art studies";
  const group = new T.Group(), slabs = new T.Group(), plaques = new T.Group(), signs = new T.Group();
  group.name = "Sidewalk poems and public art";
  group.visible = false;
  const settings = new T.Group();
  settings.name = "Public art surroundings";
  group.add(slabs, plaques, signs, sculptures, settings);
  scene.add(group);

  // Plates and panels belong only to the art group, never the walker's
  // ground or solids collections. The terrain cut is the sidewalk's own.
  const panels = outdoors.filter((i) => i.drawn || (i.record.plate && reliefKey(i.key))).map((item) => ({
    item, slab: item.record.slab || item.record.plate, plate: !!item.record.plate, mesh: null, fine: false,
  }));
  const joint = new T.MeshLambertMaterial({ color: "#726855", polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const collar = new T.MeshStandardMaterial({ color:0xb5ab9d, roughness:.92,
    polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
  // Graded aggregate in a narrow mortar repair, dark where it meets the casting.
  collar.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 repair;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nrepair = uv * 2. - 1.;");
    shader.fragmentShader = `varying vec2 repair;
      float grain(vec2 p) {
        vec3 q = fract(vec3(p.xyx)*.1031);
        q += dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }\n`+shader.fragmentShader.replace("#include <color_fragment>", `
        float sand = grain(floor(repair*420.));
        float grit = grain(floor(repair*131.+sand*.4));
        float pebble = grain(floor(repair*59.+.2*grit));
        float d = length(repair);
        float pit = smoothstep(.07,.22,grit+.08*sand);
        float grooves = sin(188.*d+6.*sin(18.*repair.x+3.*repair.y)+sand);
        diffuseColor.rgb *= (.36+.76*sand+.34*grit+.16*pebble+.075*grooves)
          * (.26+.74*pit) * (.13+.87*smoothstep(1.005,1.052,d+.006*sand));`);
  };
  const height = options.drape ? () => 0 : level;
  const geometry = (shape) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(shape.position, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(shape.uv, 2));
    g.setIndex(shape.index);
    g.computeVertexNormals();
    return options.drape ? options.drape(g) : g;
  };
  function texture(canvas) {
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = anisotropy;
    return map;
  }
  function steps(panel, fine) {
    if (panel.plate) {
      const key = reliefKey(panel.item.key);
      return castBronze(key, fine ? 512 : 160, seeded(key), canvasOf);
    }
    const [w, h] = panel.slab.size;
    const edge = fine ? (phone ? 832 : 1088) : 160;
    return drawPanel(panel.item.record, Math.round(edge*w/Math.max(w, h)), fine);
  }
  function finish(steps) {
    let step;
    do step = steps.next(); while (!step.done);
    return step.value;
  }
  function packed({ pixels, w, h }) {
    const map = new T.DataTexture(pixels, w, h);
    map.flipY = true;
    map.generateMipmaps = true;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.anisotropy = anisotropy;
    map.needsUpdate = true;
    return map;
  }
  const flat = packed({ pixels: new Uint8Array([128, 128, 150, 233]), w: 1, h: 1 });
  function dress(panel, surface) {
    if (panel.plate) {
      const {color,normal,w,h} = surface;
      panel.dry.map?.dispose();
      panel.dry.normalMap?.dispose();
      panel.dry.map = packed({pixels:color,w,h});
      panel.dry.map.colorSpace = T.SRGBColorSpace;
      panel.dry.normalMap = packed({pixels:normal,w,h});
      panel.fine = w > 160;
      return;
    }
    const map = packed(surface);
    if (panel.dry.map !== flat) panel.dry.map.dispose();
    for (const mat of new Set([panel.dry, panel.mesh.material])) mat.map = mat.normalMap = mat.roughnessMap = map;
    panel.fine = surface.fine;
  }
  function concrete(poem) {
    // Stay has a sandy binder. Double Walker and Callings read cooler.
    const tint = { "030":"#fff2dc", "031":"#f1f6fc", "036":"#edebe6", "033":"#e7ebf3", "034":"#eceef1" };
    const color = tint[poem?.poem_id.slice(-3)] || "#fffaf2";
    const material = new T.MeshStandardMaterial({ color, roughness: 1, metalness: 0,
      map: flat, normalMap: flat, roughnessMap: flat,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    material.onBeforeCompile = concreteMaps;
    return material;
  }
  let mirror = null;
  function shade(panel) {
    if (panel.plate) return;
    if (panel.mesh.material !== panel.dry) panel.mesh.material.dispose();
    panel.mesh.material = mirror ? mirror.pavement(panel.dry) : panel.dry;
  }
  function lay(panel) {
    const shape = panel.plate ? plateShape(panel.slab, height, valveFacing(panel.item)) : slabShape(panel.slab, height, 1, 1);
    if (panel.plate) {
      panel.dry = new T.MeshStandardMaterial({ metalness:.82, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 });
      panel.dry.onBeforeCompile = bronzeMaps;
      panel.joint = new T.Mesh(geometry(plateShape(panel.slab, height, 0, true)), collar);
    } else {
      panel.dry = concrete(panel.item.record);
      panel.joint = new T.Mesh(geometry(slabShape(panel.slab, height, 1, 1, JOINT_FT, PROUD/3)), joint);
    }
    panel.mesh = new T.Mesh(geometry(shape), panel.dry);
    panel.mesh.receiveShadow = true;
    panel.mesh.userData.item = panel.item;
    panel.joint.receiveShadow = true;
    slabs.add(panel.joint,panel.mesh);
    dress(panel, finish(steps(panel, false)));
    soften(slabs);
    shade(panel);
  }
  function lift(panel) {
    if (!panel.mesh) return;
    slabs.remove(panel.mesh);
    panel.mesh.geometry.dispose();
    slabs.remove(panel.joint);
    panel.joint.geometry.dispose();
    if (panel.dry.map !== flat) panel.dry.map.dispose();
    if (panel.plate) panel.dry.normalMap.dispose();
    if (panel.mesh.material !== panel.dry) panel.mesh.material.dispose();
    panel.dry.map = panel.dry.normalMap = panel.dry.roughnessMap = null;
    panel.dry.dispose();
    panel.dry = panel.mesh = panel.joint = null;
    panel.fine = false;
  }

  const active = new Map(), surroundings = new Map();
  let lanterns = null, intensity = 0;
  const sites = [...models, ...panels.filter(p => !p.plate).map(p => p.item)];
  function tendSettings(x,y,when) {
    let changed = false;
    for (const item of sites) {
      const [a,b] = item.record.slab?.at || item.at;
      const gap = Math.hypot(a-x,b-y);
      const near = gap < (studies[item.key]?.halfPath ? RANGE : 88) && existed(item,when);
      if (near === surroundings.has(item)) continue;
      if (near) {
        const setting = makeSetting(T,item,level,seeded);
        if (setting) {
          if (item.key === "CAC.POEM.031") {
            lanterns = setting.getObjectByName("lamp").material;
            lanterns.emissiveIntensity = intensity;
          }
          soften(setting);
          settings.add(setting);
        }
        surroundings.set(item,setting);
      } else {
        if (item.key === "CAC.POEM.031") lanterns = null;
        const setting = surroundings.get(item);
        if (setting) releaseSculpture(setting);
        surroundings.delete(item);
      }
      changed = true;
    }
    return changed;
  }
  function clearModels() {
    for (const model of active.values()) releaseSculpture(model);
    active.clear();
    for (const setting of surroundings.values()) if (setting) releaseSculpture(setting);
    surroundings.clear();
    lanterns = null;
  }
  function tendModels(x,y,when) {
    let changed = tendSettings(x,y,when);
    for (const item of models) {
      const near = Math.hypot(item.at[0]-x,item.at[1]-y) < RANGE && existed(item,when);
      // Transmission redraws the opaque scene. Use it only at reading range.
      if (near && active.has(item)) {
        const close = Math.hypot(item.at[0]-x,item.at[1]-y)<46;
        for (const {material} of active.get(item).children) {
          if (material.isMeshPhysicalMaterial && close !== (material.transmission>0)) {
            material.transmission = close ? .58 : 0;
            material.needsUpdate = changed = true;
          }
        }
        continue;
      }
      if (!near && !active.has(item)) continue;
      if (near) {
        const model = makeSculpture(T,item,level);
        if (Math.hypot(item.at[0]-x,item.at[1]-y)>=46) for (const {material} of model.children)
          if (material.isMeshPhysicalMaterial) material.transmission = 0;
        soften(model);
        sculptures.add(model);
        active.set(item,model);
      } else {
        releaseSculpture(active.get(item));
        active.delete(item);
      }
      changed = true;
    }
    return changed;
  }

  // Markers share a handful of instanced meshes: stone, bronze, one face per category, and an
  // invisible box that makes a thin post easy to click.
  const parts = markerParts(T), LIMIT = 96;
  const instanced = (g, m) => {
    const mesh = new T.InstancedMesh(g, m, LIMIT);
    mesh.count = 0;
    mesh.frustumCulled = false;
    plaques.add(mesh);
    return mesh;
  };
  const stone = instanced(parts.stone, new T.MeshLambertMaterial({ color: "#a9a498" }));
  const bronze = instanced(parts.bronze, new T.MeshStandardMaterial({ color: "#6a4d30", roughness: 0.46, metalness: 0.45 }));
  const faces = Object.fromEntries(Object.keys(CATEGORIES).map((key) =>
    [key, instanced(parts.face, new T.MeshLambertMaterial({ map: texture(paintFace(key)) }))]));
  const grip = instanced(parts.reach, new T.MeshBasicMaterial());
  grip.visible = false; // Never drawn. Rays still find it.
  const pose = new T.Object3D(), materials = labels(2 * SIGNS, (sign) => paintSign(T, sign)), pool = [];

  // One hidden piece of each kind, compiled in the background before anything is shown. It also keeps
  // the shaders in memory while the layer comes and goes. Without it the first panel stalls the street.
  const samples = new T.Group(), bit = new T.PlaneGeometry(1, 1);
  samples.visible = false;
  samples.add(new T.Mesh(bit, concrete()), new T.Mesh(bit, joint),
    new T.Sprite(paintSign(T, { category: "poem", name: "", by: "", more: 0 })));
  for (const mesh of samples.children) mesh.receiveShadow = !mesh.isSprite;
  soften(samples);
  group.add(samples);
  await warm(group);

  let selected = null, last = null, shown = [], groups = null, groupedFor = null, plain = false;
  const facing = new Map();
  // Which way a marker faces: along the sidewalk beside a poem, toward the street beside a work.
  function turn(g) {
    if (!facing.has(g)) {
      const [first] = g.items, s = street(g.at);
      facing.set(g, first.drawn ? (first.record.slab.up + 180) * rad
        : s && Math.hypot(s[0] - g.at[0], s[1] - g.at[1]) > 1 ? Math.atan2(s[0] - g.at[0], s[1] - g.at[1]) : 0);
    }
    return facing.get(g);
  }
  function grouped() {
    const when = date(), key = when ? when.toISOString().slice(0, 10) : "";
    if (groupedFor !== key) {
      groups = groupMarkers(outdoors.filter((i) => existed(i, when)));
      facing.clear();
      groupedFor = key;
    }
    return groups;
  }

  // One high resolution panel at most, including during a move. Cancel work
  // immediately on a turn, a flight away, a change of era or a geometry view.
  let job = null, candidates = [], camera = null;
  const projected = new T.Vector3(), viewPoint = new T.Vector3();
  function inView([x, y], lift, margin) {
    if (!camera) return true;
    projected.set(x, ground([x, y])+lift, -y).project(camera);
    return Math.abs(projected.x) < margin && Math.abs(projected.y) < margin && Math.abs(projected.z) < 1;
  }
  function tend(x, y, when) {
    if (plain) return false;
    let changed = tendModels(x,y,when), sharp = null, nearest = FINE_FT, next = null, best = COARSE_FT;
    for (const p of panels) {
      const [a, b] = p.slab.at;
      const gap = Math.hypot(a-x, b-y);
      if (gap > DROP_FT || !existed(p.item, when)) {
        if (p.mesh) {
          lift(p);
          changed = true;
        }
        continue;
      }
      if (!p.mesh && gap < best) {
        best = gap;
        next = p;
      }
      if (gap < nearest && (!camera || Math.abs(camera.position.y-ground(p.slab.at)) < FINE_FT)
          && (gap < 5 || inView(p.slab.at, 0, 1.45))) {
        sharp = p;
        nearest = gap;
      }
    }
    if (job && job.panel !== sharp) job = null;
    for (const p of panels) if (p.fine && p !== sharp) {
      dress(p, finish(steps(p, false)));
      changed = true;
    }
    if (next) {
      lay(next);
      return true;
    }
    if (sharp?.mesh && !sharp.fine) {
      job ??= { panel: sharp, steps: steps(sharp, true) };
      const until = performance.now() + 3;
      let step;
      do step = job.steps.next(); while (!step.done && performance.now() < until);
      if (step.done) {
        dress(sharp, step.value);
        job = null;
        return true;
      }
    }
    return changed;
  }


  function place(x, y) {
    const near = grouped().map((g) => ({ g, gap: Math.hypot(g.at[0] - x, g.at[1] - y) }))
      .filter((n) => n.gap <= RANGE).sort((a, b) => a.gap - b.gap).slice(0, LIMIT);
    shown = near.map((n) => n.g);
    const count = Object.fromEntries(Object.keys(faces).map((k) => [k, 0]));
    near.forEach(({ g }, i) => {
      const [first] = g.items, scale = first.poem ? POEM_SCALE : 1;
      pose.position.set(g.at[0], ground(g.at) - 0.02, -g.at[1]);
      pose.rotation.set(0, Math.PI - turn(g), 0);
      pose.scale.setScalar(scale);
      pose.updateMatrix();
      for (const mesh of [stone, bronze, grip]) mesh.setMatrixAt(i, pose.matrix);
      faces[first.category].setMatrixAt(count[first.category]++, pose.matrix);
    });
    for (const mesh of [stone, bronze, grip]) mesh.count = near.length;
    for (const key in faces) faces[key].count = count[key];
    for (const mesh of [stone, bronze, grip, ...Object.values(faces)]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    candidates = near.filter(({ g, gap }) => gap <= SIGN_RANGE && clear([x, y], g.at));
  }
  const ground = (p) => level(p) + WALK_FT;

  // Anchor a single readable sign to the nearest visible lectern. Reproject
  // after camera turns as well as steps. Leave room for the whole sign.
  function frame(cam) {
    camera = cam;
    if (!group.visible) return;
    cam.updateMatrixWorld();
    if (!candidates.length && !pool.length) return;
    const sprite = pool[0] ??= new T.Sprite();
    if (!sprite.parent) {
      sprite.center.set(0.5, 0);
      signs.add(sprite);
    }
    sprite.visible = false;
    // Give the silhouette the full frame when standing at a sculpture.
    if (!plain && [...active.keys()].some(item => {
      const {x,y,high,across} = site(item);
      return Math.hypot(cam.position.x-x,cam.position.z+y) < Math.max(19,high*1.8,across*3);
    })) return;
    for (const { g, gap } of candidates) {
      const [first] = g.items, rise = first.poem ? 2.45 : 3.35;
      if (!inView(g.at, rise, 0.96)) continue;
      if (gap < 12) break;
      const text = { category: first.category, name: first.name, by: first.by, more: g.items.length-1 };
      const material = materials.get([text.category, text.name, text.by, text.more].join("|"), text);
      const [wide, high] = material.userData.size;
      sprite.position.set(g.at[0], ground(g.at)+rise, -g.at[1]);
      const depth = -viewPoint.copy(sprite.position).applyMatrix4(cam.matrixWorldInverse).z;
      const grow = Math.min(1.65, depth/(phone ? 31 : 48));
      if (Math.abs(projected.x)+wide*grow*cam.projectionMatrix.elements[0]/(2*depth) > 0.96 ||
          projected.y+high*grow*cam.projectionMatrix.elements[5]/depth > 0.85) continue;
      sprite.material = material;
      sprite.scale.set(wide*grow, high*grow, 1);
      sprite.userData.items = g.items;
      sprite.visible = true;
      break;
    }
    materials.trim(pool);
  }

  function update(x, y) {
    const when = date(), key = when?.toISOString().slice(0, 10) || "";
    const changed = tend(x, y, when);
    if (last && key === last.key && Math.hypot(x-last.x, y-last.y) < 2) return changed;
    place(x, y);
    last = { x, y, key };
    return true;
  }


  // The works under a ray, or null. Signs are drawn over everything, so they win. Then the nearest
  // marker or stamped panel, unless solid(), the distance to the nearest building, is closer.
  function pick(ray, solid = () => Infinity) {
    if (!group.visible) return null;
    const sign = ray.intersectObjects(pool.filter((s) => s.visible), false)[0];
    if (sign) return sign.object.userData.items;
    const hits = [];
    if (grip.count) for (const h of ray.intersectObject(grip, false)) hits.push({ items: shown[h.instanceId].items, distance: h.distance });
    if (slabs.visible) for (const h of ray.intersectObjects(panels.filter((p) => p.mesh).map((p) => p.mesh), false))
      hits.push({ items: withNeighbors(h.object.userData.item), distance: h.distance });
    for (const hit of ray.intersectObjects(sculptures.children, true))
      hits.push({items:withNeighbors(hit.object.userData.item), distance:hit.distance});
    hits.sort((a, b) => a.distance - b.distance);
    return hits.length && hits[0].distance < (solid() ?? Infinity) ? hits[0].items : null;
  }
  // The item first, then whatever shares its marker.
  function withNeighbors(item) {
    const g = grouped().find((g) => g.items.includes(item));
    return g ? [item, ...g.items.filter((i) => i !== item)] : [item];
  }
  function clearAll() {
    clearModels();
    last = job = mirror = null;
    shown = candidates = [];
    for (const p of panels) lift(p);
    for (const s of pool) s.visible = false;
    for (const mesh of [stone, bronze, grip, ...Object.values(faces)]) mesh.count = 0;
    materials.clear();
  }
  return {
    data, items: all, group, update, frame, pick, withNeighbors,
    find: (key) => all.find((i) => i.key === key),
    // False while the Time Machine is set to a day before the work was there.
    there: (item) => existed(item, date()),
    show: (box, items) => showArt(box, items, data, {
      links: (item) => artLinks(item, false), choose: (item) => { selected = item; },
    }),
    current: () => !selected || existed(selected, date()),
    // An eight-inch casting at eye height would be smaller than its card
    // thumbnail. Lean in only at the linked first-person stop. Walk still
    // owns the feet, yaw and tilt, so a step or turn releases the view.
    inspect(cam, position, state, narrow) {
      if (!group.visible || plain || !selected?.record.plate || !reliefKey(selected.key)) return;
      const stop = artStop(selected,{ phone });
      if (Math.hypot(position.x-stop.x,position.y-stop.y) > .05 ||
          Math.cos(state.yaw-stop.yaw) < .9999 || Math.abs(state.tilt-stop.tilt) > .01) return;
      const [x,y] = stop.focus, h = ground(stop.focus);
      const lift = narrow ? 1.86 : 1.35;
      cam.position.set(x-.54*Math.sin(stop.yaw),h+lift,-y+.54*Math.cos(stop.yaw));
      cam.lookAt(x,h,-y);
      if (narrow) cam.rotateX(-.32);
      else cam.rotateY(.17);
    },
    stop(item) {
      const view = approach(item,phone,(from,to) => !inside(from) && clear(from,to));
      if (view) return view;
      const stand = grouped().find((g) => g.items.includes(item))?.at || item.stand;
      return artStop({ ...item, stand }, { street: street(stand), phone, clear: (from, to) => !inside(from) && clear(from, to) });
    },
    get counts() {
      return { panels: panels.filter((p) => p.mesh).length, fine: panels.filter((p) => p.fine).length,
        markers: shown.length, signs: pool.filter((s) => s.visible).length };
    },
    get libraryGarden() { return !!lanterns; },
    look({ geometry = false, rain = null, light, night = 0 }) {
      intensity = light === "blueHourEmber" || light === "lateNight" || light === "rain" ? 1 : light === "golden" ? .12
        : light === "live" || light === "time" ? Math.min(1, Math.max(0, night)) : 0;
      if (lanterns) lanterns.emissiveIntensity = intensity;
      if (rain !== mirror) {
        mirror = rain;
        for (const p of panels) if (p.mesh) shade(p);
      }
      if (geometry !== plain) {
        plain = geometry;
        slabs.visible = !plain;
        job = null;
        if (plain) {
          clearModels();
          for (const p of panels) lift(p);
        }
      }
    },
    reflect(draw) {
      // The mirror must never sample itself. Signs are screen annotations.
      signs.visible = slabs.visible = false;
      try { draw(); } finally {
        signs.visible = true;
        slabs.visible = !plain;
      }
    },
    // The ground moved: lay everything again on the new surface.
    reground: clearAll,
    set visible(on) {
      if (group.visible && !on) clearAll();
      group.visible = on;
    },
    get visible() { return group.visible; },
  };
}
