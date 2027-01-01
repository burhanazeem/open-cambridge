// Illustrated runoff on a subset of ordinary homes. Each mark belongs to
// a real pair of rendered sashes or to a footing in the same trim batch.
import * as T from "three";

export function weatheredHome(b, home, special) {
  return !!(home?.ordinary && !home.spec && !special && !b[9] && b.residential &&
    !b.business && (Math.imul(b[4] ^ 0x7a9b, 0x27d4eb2d) >>> 0) % 100 < 56);
}

function finish() {
  // Multiplication keeps the outdoor light and shadow from the wall behind
  // each mark. Fade before grazing angles expose the gap to the surface.
  return new T.ShaderMaterial({
    // Three requires premultiplied alpha for MultiplyBlending. Alpha stays
    // at one, so unmarked white multiplies the existing wall by exactly one.
    transparent: true, depthWrite: false, blending: T.MultiplyBlending, premultipliedAlpha: true,
    vertexShader: `
      attribute vec2 weather;
      varying vec2 st, pattern;
      varying float amount;
      void main() {
        vec4 at = modelMatrix * instanceMatrix * vec4(position,1.);
        vec3 view = cameraPosition-at.xyz;
        float face = dot(normalize(view),normalize(mat3(modelMatrix)*instanceMatrix[2].xyz));
        amount = smoothstep(.24,.7,face)*(1.-smoothstep(84.,178.,length(view)));
        st = uv;
        pattern = weather;
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `
      varying vec2 st, pattern;
      varying float amount;
      void main() {
        float key = pattern.x;
        float x = st.x * abs(pattern.y);
        float edge = smoothstep(0.,.08,min(st.x,1.-st.x));
        float grain = .5+.24*sin(6.73*x+key)+.17*sin(18.9*x-key)+.09*sin(4.5*st.y+key);
        float mark;
        if (pattern.y > 0.) {
          // A short soft band and two uneven trails below the sill ends.
          float down = 1.-st.y;
          float drip = min(abs(st.x-.12),abs(st.x-.88));
          float run = 1.-smoothstep(.008,.087,drip);
          mark = (.032+.028*grain)*(1.-smoothstep(0.,.45,down));
          mark += .092*run*(1.-smoothstep(.03,.49+.48*grain,down));
          mark *= smoothstep(0.,.075,down);
        } else {
          // An irregular, low splash line that tapers off up the foundation.
          float rise = .45+.32*grain+.09*sin(x*1.86+key);
          mark = (.047+.054*grain)*(1.-smoothstep(.07,rise,st.y));
        }
        gl_FragColor = vec4(vec3(1.) - vec3(.87,.94,1.)*min(.12,mark)*amount*edge,1.);
      }`,
  });
}

export function residentialMarks(group, eligible, glass, footings) {
  if (!eligible.size) return;
  const parts = [];
  // Position both size and phase in the wall frame. Changes in draw order,
  // level of detail and the number of adjacent properties leave them fixed.
  const seed = (row, x, y, z) =>
    Math.imul(row ^ Math.round(4*x) ^ (Math.round(4*y) << 12) ^ Math.imul(Math.round(z*2), 281), 0x9e3779b1) >>> 0;
  for (let i = 1; i < glass.length; i++) {
    const [row, x, y, center, u, v, w, h] = glass[i];
    if (!eligible.has(row) || w < 1.9 || w > 3.9 || h < 1.28) continue;
    const upper = glass[i - 1], sill = center - h / 2;
    if (upper[0] !== row || u * upper[4] + v * upper[5] < .998 ||
        Math.hypot(x - upper[1], y - upper[2]) > .13 ||
        Math.abs(w - upper[6]) > .1 || Math.abs(upper[3] - upper[7] / 2 - center - h / 2) > .13) continue;
    const key = seed(row, x, y, center);
    if (key % 100 >= 43) continue;
    const height = .89 + ((key >>> 10) % 9) * .075;
    if (sill - height < 1.8) continue;
    parts.push([row, x, y, sill - .13 - height / 2, u, v, w + .43, height, key]);
  }
  // Two sheets of a bay can describe the same course. One pass keeps
  // the tint bounded even when both strips reach the footing batch.
  const courses = new Map();
  for (const [row, x, y, center, u, v, w, h, d] of footings) {
    if (!eligible.has(row) || w < 4 || w > 72 || h < 1 || Math.abs(center - h / 2) > .03) continue;
    const previous = courses.get(row) ?? [];
    if (previous.some(([a,b,n,m]) => n*u + m*v > .995 && Math.hypot(a-x,b-y) < .5)) continue;
    previous.push([x,y,u,v]);
    courses.set(row, previous);
    const out = d / 2 + .016;
    parts.push([row, x + out*u, y + out*v, center, u, v, -w, h, seed(row, x, y, center)]);
  }
  if (!parts.length) return;
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), finish(), parts.length);
  const owners = mesh.userData.instances = new Uint32Array(parts.length);
  const pattern = new T.InstancedBufferAttribute(new Float32Array(2 * parts.length), 2);
  mesh.geometry.setAttribute("weather", pattern);
  const matrix = new T.Matrix4();
  for (let i = 0; i < parts.length; i++) {
    const [row, x, y, z, u, v, width, h, key] = parts[i], w = Math.abs(width);
    owners[i] = row;
    pattern.setXY(i, (key >>> 8) / 0x1000000 * 6.283185, width);
    mesh.setMatrixAt(i, matrix.set(-v*w,0,u,x, 0,h,0,z, -u*w,0,-v,-y, 0,0,0,1));
  }
  mesh.name = "Illustrated residential weathering";
  mesh.raycast = () => {};
  group.userData.weathered = new Set(owners);
  group.add(mesh);
  return mesh;
}
