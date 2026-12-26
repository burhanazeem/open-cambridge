// Decorative only. The clipped municipal lines, observation dates, and
// estimated section profiles are described in walk/memorial-fences.md.
import * as T from "three";
import { pavingGrain } from "./paving-grain.mjs";
import lines from "../walk/memorial-fences.json" with { type: "json" };

function hedgeMap() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const c = canvas.getContext("2d");
  c.fillStyle = "#283d1b";
  c.fillRect(0, 0, 256, 256);
  let seed = 844;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 5900; i++) {
    const x = rnd() * 256,
      y = rnd() * 256,
      a = rnd() * Math.PI;
    c.fillStyle = ["#526831", "#394d25", "#354b2c", "#768c42", "#80954d", "#465926"][i % 6];
    c.beginPath();
    c.ellipse(x, y, 1.8 + rnd() * 5, 1.2 + rnd() * 1.6, a, 0, Math.PI * 2);
    c.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Existing instanced blocks include the mortar, granite and continuous
// coping. Fit the weathering to feet so a short return has the same
// grain as a long wall. Leave slim painted metalwork unchanged.
function stoneFinish(shader) {
  shader.uniforms.masonryTile = { value: pavingGrain() };
  shader.vertexShader =
    "varying vec4 brick;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vec3 scaleFt=vec3(length(instanceMatrix[0].xyz),instanceMatrix[1].y,length(instanceMatrix[2].xyz));
      brick=vec4(position.x*scaleFt.x,position.y*scaleFt.y,scaleFt.xy);
    `,
    );
  shader.fragmentShader =
    "uniform sampler2D masonryTile; varying vec4 brick;\n" +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      if(diffuseColor.r>.144 && diffuseColor.r>diffuseColor.b && brick.z>.22){
        vec3 q=cameraPosition-vViewPosition*mat3(viewMatrix);
        vec3 n=abs(vNormal*mat3(viewMatrix));
        vec2 p=n.y>.5 ? q.xz : vec2(n.z>n.x?q.x:q.z,q.y);
        vec4 grain=texture2D(masonryTile,p*.128);
        vec4 age=texture2D(masonryTile,p*.037);
        // The long cap is made from separate stones. Preserve the
        // original running bond and mortar on the lower courses.
        vec2 span=brick.zw*.5-abs(brick.xy);
        bool coping=brick.w<.30;
        float joint=coping?abs(fract(brick.x/4.4)-.5)*4.4:min(span.x,span.y);
        joint+=.037*(grain.g-.5);
        float aa=clamp(length(fwidth(p))*.47,.005,.21);
        float edge=1.-smoothstep(.01,.073+aa,joint);
        float seam=1.-smoothstep(.003,.026+aa,joint);
        float side=sign(brick.y);
        float relief=(coping?.12:.245*side)*edge-.49*seam;
        float stain=1.-smoothstep(.36,1.11,q.y+.71*(age.b-.5));
        float grit=1.+.62*(grain.r-.47)+.56*(grain.b-.5)+.38*(age.b-.5);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.67,.57),stain)
          *max(.16,grit+relief*(1.-smoothstep(.08,.21,aa)));
      }
    `,
    );
}

export function addFences(scene, route) {
  if (!route?.length) return;
  const blocks = new Map(),
    group = new T.Group();
  group.name = "Parkway walls, railings and hedges";
  const yAxis = new T.Vector3(0, 1, 0),
    q = new T.Quaternion();
  const scale = new T.Vector3(),
    pos = new T.Vector3();
  const stone = [0x978f82, 0xa99f8e, 0x998f84, 0xa59f94, 0xb1a89b, 0x968f85];
  for (const [kind, width, row, path] of lines) {
    const shade = (row % 4) * 0.13;
    const iron = row % 3 === 0 ? 0x273d3a : 0x273135;
    for (let j = 2; j < path.length; j += 2) {
      const x = path[j - 2] * 0.1,
        y = path[j - 1] * 0.1;
      const dx = path[j] * 0.1 - x,
        dy = path[j + 1] * 0.1 - y;
      const len = Math.hypot(dx, dy);
      if (len < 0.15) continue;
      const u = dx / len,
        v = dy / len;
      const key = Math.floor(x / 650) + "/" + Math.floor(y / 650) + "/" + (kind === 2);
      if (!blocks.has(key)) blocks.set(key, { items: [], hedge: kind === 2 });
      const { items } = blocks.get(key);
      const yaw = Math.atan2(v, u);
      function box(at, h, w, t, d, col, a = 0) {
        pos.set(x + at * u, h, -y - at * v);
        scale.set(w, t, d);
        q.setFromAxisAngle(yAxis, yaw + a);
        items.push([new T.Matrix4().compose(pos, q, scale), col]);
      }
      if (kind === 2) {
        const count = Math.ceil(len / 3),
          step = len / count;
        for (let k = 0; k < count; k++) {
          const mid = step * (k + 0.5),
            height = 2.38 + shade + 0.12 * Math.sin(k + row);
          box(mid, height * 0.43, step + 0.13, height * 1.22, 2.04, 0xb9c2af);
          box(mid, height, step + 0.07, 0.43, 1.92, 0xf3efce, 0.04 * Math.sin(k + row));
        }
      } else if (kind < 2) {
        const guard = kind === 1;
        const top = guard ? 2.65 : 3.65 + shade;
        const n = Math.ceil(len / 8),
          gap = len / n;
        for (let k = 0; k <= n; k++) {
          if (k === n && j < path.length - 2) continue;
          box(k * gap, top * 0.5 - 0.15, 0.26, top + 0.7, 0.26, guard ? 0x726657 : iron);
          if (!guard) box(k * gap, top + 0.19, 0.34, 0.11, 0.34, 0x52605b);
        }
        if (guard) {
          box(len / 2, top - 0.39, len + 0.03, 0.66, 0.15, 0x7e8684);
          box(len / 2, top - 0.06, len + 0.03, 0.16, 0.29, 0xa2aaa7);
          box(len / 2, top - 0.75, len + 0.03, 0.16, 0.26, 0x939b99);
        } else {
          box(len / 2, top, len + 0.04, 0.16, 0.21, iron);
          box(len / 2, 0.81, len + 0.04, 0.115, 0.13, iron);
          const pickets = Math.max(1, Math.round(gap / 0.66));
          for (let k = 0; k < n; k++)
            for (let s = 1; s < pickets; s++)
              box(gap * (k + s / pickets), 0.5 * (top + 0.65), 0.066, top - 0.52, 0.066, iron);
        }
      } else {
        const d = T.MathUtils.clamp(width * 0.1, 0.52, 1.78),
          top = kind === 3 ? 1.79 + shade : 2.75 + shade;
        box(len / 2, top * 0.5 - 0.17, len + 0.09, top + 0.34, d * 0.95, 0x736f69);
        const courses = kind === 3 ? 2 : 3,
          step = top / courses;
        for (let k = 0; k < courses; k++) {
          const n = Math.ceil(len / 3.25),
            span = len / n;
          for (let b = 0; b < n + (k % 2); b++) {
            const start = (b - (k % 2) * 0.5) * span;
            const a = Math.max(0, start),
              end = Math.min(len, start + span);
            if (end - a > 0.08)
              box(
                (a + end) / 2,
                (k + 0.5) * step,
                end - a - 0.031,
                step - 0.032,
                d,
                stone[(row + 2 * k + b * 7) % stone.length],
              );
          }
        }
        box(len / 2, top + 0.118, len + 0.14, 0.236, d + 0.22, 0xc4bcac);
      }
    }
  }
  const block = new T.BoxGeometry(),
    solid = new T.MeshLambertMaterial(),
    hedges = new T.MeshLambertMaterial({ map: hedgeMap() });
  solid.onBeforeCompile = stoneFinish;
  const color = new T.Color();
  for (const { items, hedge } of blocks.values()) {
    if (!items.length) continue;
    const mesh = new T.InstancedMesh(block, hedge ? hedges : solid, items.length);
    items.forEach(([mat, c], i) => {
      mesh.setMatrixAt(i, mat);
      mesh.setColorAt(i, color.setHex(c));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  scene.add(group);
  return group;
}
