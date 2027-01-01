// One near patch of cut grass. Walk units are local US survey feet. The GPU
// wraps blade clusters round the eye, but each root is locked to a survey
// coordinate and a triangle on the measured lawn. No camera update jobs.
import * as T from "three";
import { stride } from "./walk-visibility.mjs";
import { dryLawn, lawnShader } from "./memorial-lawn.mjs";
import { summerTime } from "./summer-canopy.mjs";

const name = "Summer lawn blades";
const lawn = "Ground and verges";
const exclude = new Set([
  "Roads, parking and driveways", "Sidewalks and footpaths", "Curbs, paint and water",
  "Roads below bridges", "Paths below bridges", "Curbs and paint below bridges",
  "Illustrative cast iron warning panels", "Charles River", "Open water below bridges",
  "Harvard Square ground", "Charles River paths",
  // These final draped surfaces can cross a mapped lawn. Keep blades
  // off the paving, including the bends at Brattle Circle.
  "Illustrated house walks", "Illustrated entrance paving", "Illustrated gravel",
  "Edward Alden Park paving", "Edward Alden Park brick",
  "Sacramento Field ground", "Sacramento Field pavers",
  "Linear Park terrace, brick", "Linear Park terrace, edge course", "Linear Park path, asphalt", "Linear Park bare ground",
  "Linear Park planting beds", "Linear Park dark mulch", "Linear Park crushed stone", "Linear Park concrete", "Linear Park cobbles", "Linear Park pebbles", "Linear Park brick walk",
]);
const empty = -10000, margin = .35;
const modulo = (i, n) => ((i % n) + n) % n;

// The fractional coordinates are the same on CPU and GPU. Their integer
// parts are the column and row of an instance within this repeating tile.
function lattice(x, z, compact) {
  const period = compact ? 42 : 66, step = compact ? .81 : .64;
  const span = Math.ceil((stride + 32) / step), size = span * 2;
  const west = Math.floor(x / step) - span, south = Math.floor(z / step) - span;
  let seed = 218461;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const tile = new Float32Array(4 * period ** 2);
  for (let j = 0, i = 0; j < period; j++) {
    for (let k = 0; k < period; k++) {
      const a = random() * Math.PI * 2;
      tile[i++] = k + .08 + .84 * random();
      tile[i++] = j + .08 + .84 * random();
      tile[i++] = Math.cos(a);
      tile[i++] = Math.sin(a);
    }
  }
  // Reuse a row of cell coordinates across all static surface batches.
  const columns = new Int32Array(size), rows = new Int32Array(size);
  for (let i = 0; i < size; i++) {
    columns[i] = modulo(i+west,period);
    rows[i] = modulo(i+south,period);
  }
  const heights = new Float32Array(size * size).fill(empty);
  return { period, step, tile, size, west, south, heights, columns, rows };
}

// Ground and verges includes the whole-city floor. Only the +0.31 ft lawn
// layer from ground.js is eligible. Interpolate each final draped face, so
// even a root at the terrain lattice diagonal sits on the visible grass.
function project(geometry, field, land, soil) {
  return projectTriangles(geometry.attributes.position.array, geometry.index?.array, field, land, soil);
}

function* projectTriangles(p, ix, field, land, soil) {
  const { period, step, tile, size, west, south, heights, columns, rows } = field;
  const inset = soil ? 0 : margin;
  let made = 0, work = 0;
  function onLawn(i) {
    return Math.abs(p[i+1] - land.elevationAt(p[i], -p[i+2]) - .31) < .012;
  }
  for (let i = 0; i < (ix?.length ?? p.length / 3); i += 3) {
    if (i && i % 12288 === 0) yield;
    const a = (ix ? ix[i] : i) * 3;
    const b = (ix ? ix[i+1] : i+1) * 3;
    const c = (ix ? ix[i+2] : i+2) * 3;
    const ax = p[a], bx = p[b], cx = p[c];
    const left = Math.max(0, Math.floor((Math.min(ax,bx,cx)-inset)/step)-west);
    const right = Math.min(size-1, Math.floor((Math.max(ax,bx,cx)+inset)/step)-west);
    if (left > right) continue;
    const az = p[a+2], bz = p[b+2], cz = p[c+2];
    const bottom = Math.max(0, Math.floor((Math.min(az,bz,cz)-inset)/step)-south);
    const top = Math.min(size-1, Math.floor((Math.max(az,bz,cz)+inset)/step)-south);
    if (bottom > top || (soil && !(onLawn(a) && onLawn(b) && onLawn(c)))) continue;
    const ux = bx-ax, uz = bz-az, vx = cx-ax, vz = cz-az;
    const area = ux*vz - uz*vx;
    if (Math.abs(area) < 1e-6) continue;
    // Expand all three half planes by the maximum reach of a bent blade.
    const scale = -inset / Math.abs(area);
    const loU = scale * Math.sqrt(vx*vx+vz*vz);
    const loV = scale * Math.sqrt(ux*ux+uz*uz);
    const loW = scale * Math.sqrt((cx-bx)**2+(cz-bz)**2);
    for (let j = bottom; j <= top; j++) {
      work += right-left+1;
      if (work > 96000) { work = 0; yield; }
      const row = rows[j] * period;
      for (let k = left; k <= right; k++) {
        const id = j*size+k;
        if (!soil && heights[id] === empty) continue;
        const col = columns[k], q = (row+col)*4;
        const dx = (k+west+tile[q]-col)*step-ax;
        const dz = (j+south+tile[q+1]-rows[j])*step-az;
        const u = (dx*vz-dz*vx)/area, v = (dz*ux-dx*uz)/area;
        if (u < loU || v < loV || 1-u-v < loW) continue;
        heights[id] = soil ? p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v : empty;
        made++;
      }
    }
  }
  return made;
}

// Three illustrative cool-season grasses, not a site-by-site species
// inventory. Kentucky bluegrass has a short, boat-shaped tip. Creeping
// red fescue is fine and arching. Perennial ryegrass has a broad, upright
// blade. All three fit one topology and stay inside the pavement margin.
function blades(compact, field) {
  const pos = [], fescue = [], rye = [], normals = [], colors = [], ix = [];
  // Trade one folded leaf for two straight ones. Spread the bases so the
  // taller sward fills in between tufts at the same triangle count.
  for (let j = 0; j < (compact ? 9 : 13); j++) {
    const a = j*2.39996, u = Math.cos(a), v = Math.sin(a);
    const length = .202 + .074*Math.cos(j*1.51);
    const root = .024 + .121*(j%4)/3;
    const end = root + .085 + .037*Math.sin(j*1.89);
    const width = .013 + .005*Math.cos(j*2.09);
    const tint = .85 + .14*Math.sin(j*2.71);
    const base = pos.length/3;
    function point(level, side, value) {
      function place(list, run, high, wide) {
        const r = root + (end-root)*run;
        const w = width*wide*side;
        list.push(u*r-v*w, level ? high*length : -.033, v*r+u*w);
      }
      if (level===0) {
        place(pos,0,0,1); place(fescue,0,0,.48); place(rye,0,0,1.18);
      } else if (level===1) {
        place(pos,.61,.78,.85); place(fescue,.36,1.19,.36); place(rye,.17,.68,1.04);
      } else {
        place(pos,.82,.90,0); place(fescue,1.18,1.11,0); place(rye,.46,1.28,0);
      }
      // Opposing edges pick up different light along the blade's fold.
      const fold = side*.34;
      normals.push(.52*u-v*fold,.8,.52*v+u*fold);
      colors.push(value*tint, value, value*.87);
    }
    point(0,-1,.31);
    point(0,1,.31);
    if (j%3 === 0) {
      point(1,-1,.91);
      point(1,1,1.02);
      ix.push(base,base+1,base+2, base+2,base+1,base+3);
    }
    point(2,0,1.48);
    const tip = pos.length/3-1;
    ix.push(tip-2,tip-1,tip);
  }
  const g = new T.InstancedBufferGeometry();
  g.instanceCount = field.period**2;
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("redFescue", new T.Float32BufferAttribute(fescue, 3));
  g.setAttribute("ryegrass", new T.Float32BufferAttribute(rye, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("turfRoot", new T.InstancedBufferAttribute(field.tile, 4));
  g.setIndex(ix);
  g.boundingSphere = new T.Sphere(new T.Vector3(), stride+70);
  return g;
}

function finish(geometry, field) {
  const { heights, west, south, step, size, period } = field;
  const map = new T.DataTexture(heights, size, size, T.RedFormat, T.FloatType);
  map.needsUpdate = true;
  geometry.addEventListener("dispose", () => map.dispose());
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => "summer-turf";
  mat.onBeforeCompile = shader => {
    // Match the growth pattern used by summer-ground.mjs with the existing
    // park texture, including its mipmaps. Each stem samples at its root.
    lawnShader(shader);
    shader.uniforms.turfClock = summerTime;
    shader.uniforms.turfBase = { value: map };
    shader.uniforms.turfGrid = { value: new T.Vector4(west,south,step,period) };
    shader.vertexShader = `
      attribute vec4 turfRoot;
      attribute vec3 redFescue, ryegrass;
      uniform vec4 turfGrid;
      uniform sampler2D turfBase, turfTile;
      uniform float turfClock;
    ` + shader.vertexShader
      .replace("#include <beginnormal_vertex>", `
        #include <beginnormal_vertex>
        mat2 spin = mat2(turfRoot.z,turfRoot.w,-turfRoot.w,turfRoot.z);
        objectNormal.xz = spin * objectNormal.xz;
      `)
      .replace("#include <begin_vertex>", `
        #include <begin_vertex>
        float stepFt = turfGrid.z, period = turfGrid.w;
        vec2 lo = floor(cameraPosition.xz/stepFt) - .5*period;
        vec2 root = lo + mod(turfRoot.xy-lo,period);
        vec2 uvBase = (floor(root)-turfGrid.xy+.5) / vec2(textureSize(turfBase,0));
        float grade = texture2D(turfBase,uvBase).r;
        vec3 foot = vec3(root.x*stepFt,grade,root.y*stepFt);
        float reach = (.5*period-2.)*stepFt;
        float scale = 1.-smoothstep(.61*reach,reach,distance(foot,cameraPosition));
        if (grade < -9000. || scale <= 0. || any(greaterThan(abs(uvBase-.5),vec2(.5)))) {
          transformed = vec3(0.);
        } else {
          vec4 growth = texture2D(turfTile,foot.xz/47.);
          float lush = smoothstep(.30,.69,growth.g*.73+growth.b*.27);
          float phase = dot(foot.xz,vec2(.57,.31));
          float breeze = sin(phase+turfClock*1.36)*.074;
          float height = .80+.44*lush+.14*sin(phase*4.1)+.08*turfRoot.z;
          ${dryLawn("foot.xz")}
          height *= 1.-.24*straw;
          // The same mipmapped patches that colour the ground determine
          // where each species thrives. The stable root breaks up borders.
          float patchTone = growth.b + .082*turfRoot.w;
          bool fine = patchTone<.407, flatBlade = patchTone>.585;
          vec3 blade = fine ? redFescue : (flatBlade ? ryegrass : position);
          vec3 hue = fine ? vec3(1.16,1.07,.92) :
            (flatBlade ? vec3(.87,.97,.91) : vec3(.84,.99,1.28));
          transformed.xz = spin * blade.xz + vec2(.059+breeze,.027)*max(blade.y,0.);
          // Keep the bases buried even on short, recently cut patches.
          transformed.y = blade.y < 0. ? blade.y : blade.y * height;
          vColor.rgb *= hue*mix(vec3(1.),vec3(1.28,.87,1.08),straw);
          transformed = foot - modelMatrix[3].xyz + transformed*scale;
          vColor.rgb *= mix(vec3(.195,.255,.059),vec3(.062,.169,.032),lush)
            * (.85+.27*growth.r+.076*cos(phase));
        }
      `);
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\n normal *= faceDirection;");
  };
  return mat;
}

export function* summerTurfSteps(group, terrain, x, y, compact = false, paving) {
  if (group.children.some(mesh => mesh.name === name)) return;
  const surface = group.children.find(mesh => mesh.name === lawn);
  if (!surface) return;
  const field = lattice(x,-y,compact);
  const land = terrain.land ?? terrain;
  if (!(yield* project(surface.geometry, field, land, true))) return;
  for (const mesh of group.children) if (exclude.has(mesh.name)) {
    yield;
    yield* project(mesh.geometry, field, land, false);
  }
  if (paving) yield* projectTriangles(paving, null, field, land, false);
  if (!field.heights.some(h => h !== empty)) return;
  const geometry = blades(compact,field);
  const mesh = new T.Mesh(geometry, finish(geometry,field));
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  // Place the unmodified geometry below grade in cutaway material clones.
  mesh.position.set(x,land.elevationAt(x,y)-3,-y);
  group.add(mesh);
}
