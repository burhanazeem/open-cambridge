import { clearing as union } from "./union-boathouse.mjs";
import { pavingGrain } from "./paving-grain.mjs";
import { lawnShader } from "./memorial-lawn.mjs";
// Hand-painted plant forms drawn locally with seeded strokes. Sizes and
// species are illustrative. Each clump is fixed to the bank in world space.
import * as T from "three";
import riding from "../walk/memorial-paths.json" with { type: "json" };
import { clearing as hatchShell } from "./hatch-shell.mjs";

let atlas;
function* plants() {
  if (typeof document === "undefined") return null;
  if (atlas) return atlas;
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 640;
  const g = canvas.getContext("2d");
  let seed = 184557;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function blade(x, y, dx, dy, bend, width, color) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    const mx = x + dx * 0.41 + bend,
      my = y + dy * 0.64;
    g.quadraticCurveTo(mx - width, my, x + dx, y + dy);
    g.quadraticCurveTo(mx + width, my, x, y);
    g.fill();
  }
  function line(x, y, u, v, bend, color, width) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + u) / 2 + bend, (y + v) / 2, u, v);
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(320 * (i % 4), i < 4 ? 0 : 320);
    g.beginPath();
    g.rect(3, 3, 314, 314);
    g.clip();
    const hue = [71, 80, 96, 81, 76, 62, 88, 106][i];
    if (i === 2 || i === 3 || i >= 6) {
      // Splayed stems and clusters of opposed leaflets. Draw the
      // light-catching edges on the upper tips of the widest sprays.
      for (let k = 0; k < 78; k++) {
        if (!(k % 16)) yield;
        const x = 160 + (rand() - 0.5) * 135,
          y = 326;
        const s = rand() - 0.5,
          u = 160 + s * 243;
        const v = 42 + rand() * 187 + 162 * s * s;
        const l = 11 + rand() * 22 + (208 - v) * 0.08;
        line(x, y, u, v, 0, "#574834", 1.7);
        for (let m = 1; m <= 7; m++) {
          const f = m / 7;
          const a = x + (u - x) * f,
            b = y + (v - y) * f;
          for (const sign of [-1, 1]) {
            const dx = sign * (6 + rand() * 21),
              dy = -5 - rand() * 19;
            line(a, b, a + dx, b + dy, 0, "#41442b", 1.3);
            for (let j = 1; j < 5; j++) {
              const e = j * 0.25;
              const tone = l + rand() * 13 + e * 6 - (b - v) * 0.06;
              const d = 5 + rand() * 8;
              g.fillStyle = `hsl(${hue + rand() * 17 - 12},${34 + rand() * 14}%,${tone}%)`;
              g.beginPath();
              g.ellipse(
                a + dx * e,
                b + dy * e,
                d,
                d * (0.29 + 0.34 * rand()),
                sign * (rand() - 0.94),
                0,
                Math.PI * 2,
              );
              g.fill();
            }
          }
        }
      }
    } else {
      // Soft seed panicles above overlapping tufts. No camera-facing
      // quads and no separate stem meshes in the moving scene.
      const wild = i < 2;
      for (let j = 0; j < 360; j++) {
        const x = 160 + (rand() - 0.5) * 191;
        const h = 43 + (225 - Math.abs(x - 160)) * rand() ** 1.4;
        const dx = (x - 160) * 0.37 + (rand() - 0.5) * 65;
        const dry = rand() < (wild ? 0.14 : 0.24);
        const swatch = `hsl(${dry ? 44 : hue + rand() * 15},${dry ? 39 : 46}%,${(dry ? 36 : 15) + rand() * 27 + h * 0.033}%)`;
        blade(x, 328, dx, -h, dx * -0.43, 1.3 + rand() * 5.5, swatch);
      }
      if (wild)
        for (let k = 0; k < (i ? 4 : 17); k++) {
          const x = 80 + rand() * 152,
            u = x + rand() * 64 - 20;
          const y = 36 + rand() * 128;
          line(x, 320, u, y, -8, "#a49752", 1.5);
          for (let b = 0; b < 22; b++) {
            const s = (b % 2 ? -1 : 1) * rand();
            line(
              u,
              y + b * 1.4,
              u + s * (4 + b * 0.41),
              y + b * 1.2 - 7,
              0,
              rand() < 0.55 ? "#ddc487" : "#c2a965",
              1.5,
            );
          }
        }
    }
    g.restore();
  }
  atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 2;
  return atlas;
}

// Keep every corner of a tuft off the paved riding surface. The bank
// comes within a few feet of the path between River and Western.
// The gravel landing beside the Riverside Boat Club has no reeds. See
// walk/DISTRICT-RIVERSIDE.md. Values are east, north and radius in feet.
const landing = [-1056, -7209, 7];
function clearOfPath() {
  const { bikePath, widths } = riding;
  const grid = new Map();
  for (let i = 1; i < bikePath.length; i++) {
    const [x, y] = bikePath[i - 1],
      [a, b] = bikePath[i];
    const edge = Math.max(widths[i - 1], widths[i]) * 0.5 + 0.25;
    const dx = a - x,
      dy = b - y,
      pad = edge + 6;
    const section = { x, y, dx, dy, edge };
    for (let u = Math.floor((Math.min(x, a) - pad) / 32); u <= (Math.max(x, a) + pad) / 32; u++)
      for (let v = Math.floor((Math.min(y, b) - pad) / 32); v <= (Math.max(y, b) + pad) / 32; v++) {
        const key = u * 10000 + v;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(section);
      }
  }
  return (x, y, r) => {
    if (Math.hypot(x - landing[0], y - landing[1]) < landing[2] + r) return false;
    const local = grid.get(Math.floor(x / 32) * 10000 + Math.floor(y / 32));
    if (!local) return true;
    for (const { x: a, y: b, dx, dy, edge } of local) {
      const t = T.MathUtils.clamp(((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy), 0, 1);
      if ((x - a - t * dx) ** 2 + (y - b - t * dy) ** 2 <= (r + edge) ** 2) return false;
    }
    return true;
  };
}

// Sample the clipped lawn polygons on either side of the riding line.
// The lawn filler is cut around roads and water. Exclude walks, secondary
// paving and parking explicitly before planting any small grass tufts.
function lawnMask(data) {
  const cells = new Map();
  function register(rings, lawn, step = 2) {
    const p = rings[0];
    let l = Infinity,
      b = Infinity,
      r = -Infinity,
      t = -Infinity;
    for (let i = 0; i < p.length; i += step) {
      l = Math.min(l, p[i]);
      r = Math.max(r, p[i]);
      b = Math.min(b, p[i + 1]);
      t = Math.max(t, p[i + 1]);
    }
    const entry = { l, b, r, t, rings, step, lawn };
    for (let x = Math.floor(l / 1280); x <= r / 1280; x++)
      for (let y = Math.floor(b / 1280); y <= t / 1280; y++) {
        const id = x * 10000 + y;
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(entry);
      }
  }
  for (const key of ["walks", "footpaths", "drives", "parking", "islands", "lawns"])
    for (const rings of data[key]) register(rings, key === "lawns");
  for (const [, , p] of riding.paving) register([p], false, 3);
  return (u, v) => {
    const list = cells.get(Math.floor(u / 128) * 10000 + Math.floor(v / 128));
    if (!list) return false;
    const x = u * 10,
      y = v * 10;
    let turf = false;
    for (const { l, b, r, t, rings, step, lawn } of list) {
      if (x < l || x > r || y < b || y > t) continue;
      let inside = false;
      for (const p of rings)
        for (let i = 0, j = p.length - step; i < p.length; j = i, i += step)
          if (
            p[i + 1] > y !== p[j + 1] > y &&
            x < p[i] + ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1])
          )
            inside = !inside;
      if (inside && !lawn) return false;
      turf ||= inside;
    }
    return turf;
  };
}

export function verge(spray, data, rand) {
  const onLawn = lawnMask(data);
  const { bikePath, widths } = riding;
  for (let i = 250; i < bikePath.length - 1; i++) {
    const [x, y] = bikePath[i],
      [a, b] = bikePath[i + 1];
    const f = Math.atan2(b - y, a - x),
      u = Math.cos(f),
      v = Math.sin(f);
    for (const sign of [1, -1]) {
      if (rand() > 0.65) continue;
      const offset = sign * (widths[i] * 0.5 + (i > 3470 ? 2.4 : 1.15) + 3.8 * rand() ** 3);
      const w = 0.48 + rand() * 0.86,
        d = 4 * rand();
      const px = x - offset * v + d * u,
        py = y + offset * u + d * v;
      if (!onLawn(px, py) || !onLawn(px + u * w, py + v * w) || !onLawn(px - u * w, py - v * w)) continue;
      const hue = rand() < 0.8 ? 4 : 5;
      for (let j = 0; j < 3; j++) {
        const h = 0.24 + rand() * 0.21;
        const along = (rand() - 0.5) * w;
        const root = [px + along * u, py + along * v, 0.164];
        spray(root, f + j * 1.2 + rand() * 0.45, 0.44 + rand() * 0.4, h, hue, 0.76 + rand() * 0.51);
      }
    }
  }
}

// A cell shares one atlas and one draw call, including seedheads and
// twigs. Normals point up and away from each root, even at the back.
export function* plantingSteps(scene) {
  const material = new T.MeshLambertMaterial({
    map: yield* plants(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.31,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <normal_fragment_begin>",
        "#include <normal_fragment_begin>\nnormal *= faceDirection;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += .094*diffuseColor.rgb;",
      );
  };
  const cells = new Map(),
    clear = clearOfPath();
  function spray([x, y, z], angle, width, height, texture, tint, lean = 0) {
    if (!clear(x, y, Math.hypot(width * 0.5, lean))) return;
    const key = Math.floor(x / 690) * 100 + Math.floor(y / 690);
    if (!cells.has(key)) cells.set(key, { p: [], normal: [], color: [], uv: [], ix: [] });
    const { p, normal, color, uv, ix } = cells.get(key);
    const start = p.length / 3;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const s = texture % 4,
      t = texture < 4 ? 1 : 0;
    for (let j = 0; j < 4; j++) {
      const side = j === 1 || j === 2 ? 1 : -1;
      const top = +(j > 1),
        run = width * side * 0.5;
      p.push(x + run * u + top * lean * v, z + top * height, -y - run * v + top * lean * u);
      normal.push(0.59 * side * u, 0.74, -0.59 * side * v);
      const l = tint * (top ? 1.3 : 0.36);
      color.push(l, l, l);
      uv.push((s + 0.5 + 0.494 * side) * 0.25, (t + 0.006 + 0.988 * top) * 0.5);
    }
    ix.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  function finish() {
    for (const { p, normal, color, uv, ix } of cells.values()) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geometry.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
      geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(ix);
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = "Charles bank · grasses and shrubs";
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
  }
  return { spray, finish };
}

// Blend the bank vertically in feet, so the exposed slope reads as torn
// turf, roots, gravel and a dark wet edge instead of horizontal bands.
export function slopeFinish(shader) {
  shader.uniforms.shoreBed = { value: pavingGrain() };
  shader.fragmentShader =
    lawnShader(shader) +
    "uniform sampler2D shoreBed;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 xyz=cameraPosition - vViewPosition*mat3(viewMatrix);
      vec2 p=xyz.xz;
      vec2 bankUV=p+xyz.y*vec2(.682,.414);
      vec4 rock=texture2D(shoreBed,bankUV*.117);
      vec4 mark=texture2D(shoreBed,p*.043);
      vec4 grain=texture2D(turfTile,bankUV*.072);
      float z=xyz.y+.62*(grain.b-.5)+3.5*(mark.b-.5)+1.9*(rock.b-.5)+.64*(rock.g-.5);
      float grit=1.+.98*(rock.r-.47)+.39*(rock.g-.5)+.74*(grain.b-.5)+.51*(mark.b-.5);
      vec3 mud=mix(vec3(.178,.141,.113),vec3(.084,.069,.042),smoothstep(-3.17,-1.52,z));
      vec3 gravel=mix(mud,diffuseColor.rgb,.29)*max(.27,grit);
      float cover=smoothstep(-2.31,-.26,z);
      vec3 grass=turf(bankUV,vec3(.165,.218,.062));
      vec3 bank=mix(gravel,grass*(.81+.48*grain.g),cover);
      float damp=1.-smoothstep(-4.51,-3.1,z);
      diffuseColor.rgb=bank*mix(vec3(1.),vec3(.37,.46,.41),damp);
    `,
    );
}

// Keep both the survey edge and the illustrated bank clear of the
// Boston University and Harvard bridge approaches, and of the Union
// Boat Club. Units are feet.
export function basinLanding(x, y, r) {
  if (hatchShell(x, y, r)) return true;
  if (Math.abs(x - 390) < 45 + r && y < -9130) return true;
  if (Math.abs(x - 5960 + (y + 9394) * 0.366) < 55 + r && y < -9180) return true;
  return union(x, y, r);
}
