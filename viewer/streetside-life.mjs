// Moving, entirely illustrative street life. Only the pre-fitted lines use GIS.
// Never insert this group into a building, parcel, traffic or navigation layer.
import * as T from "three";
import tracks from "../walk/streetside-life.json" with { type: "json" };
import { streetFigure, sequence } from "./streetside-figure.mjs";

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const lanes = tracks.routes.map(([area, role, base, xy], id) => {
  const rng = sequence(1170 + id);
  const points = [];
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity,
    length = 0;
  for (let i = 0; i < xy.length; i += 2) {
    const x = xy[i] / 10,
      y = xy[i + 1] / 10;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    const prev = points.at(-1);
    if (prev) {
      const d = Math.hypot(x - prev.x, y - prev.y);
      if (d < 0.01) continue;
      length += d;
      prev.u = (x - prev.x) / d;
      prev.v = (y - prev.y) / d;
    }
    points.push({ x, y, d: length });
  }
  const speed = (role === "bike" ? 16.2 : role === "jog" ? 8.67 : 4.27) * (0.887 + 0.23 * rng());
  const rest = role === "jog" ? 0.66 : role === "walk" ? 2.5 + rng() * 3 : 0;
  const offset = ((0.12 + 0.76 * rng()) * length) / speed + (rng() < 0.49 ? 0 : length / speed + rest);
  return { points, area, role, base, x0, x1, y0, y1, speed, length, rest, offset, id };
});

// One full traversal, a short pause to turn, then a return. Ease the
// stride to a stop before turning. Bikes keep to the oncoming side.
export function streetPose(index, seconds) {
  const { points, length, role, speed, base, offset, rest } = lanes[index];
  // One half ease interval per end compensates for the slower stride.
  const ease = role === "bike" ? 0 : 0.54;
  const duration = length / speed + ease,
    cycle = duration + rest;
  const t = (seconds + offset) % (2 * cycle);
  const reverse = t >= cycle;
  const local = reverse ? t - cycle : t;
  let distance = speed * (local - 0.5 * ease);
  let effort = 1,
    turn = reverse ? Math.PI : 0;
  if (role === "bike") {
    distance = length - distance;
    turn = Math.PI;
  } else {
    const dt = Math.min(local, duration - local);
    if (dt < ease) {
      const u = clamp(dt / ease);
      effort = smooth(u);
      // Integrate smoothstep exactly to keep the planted foot still.
      const fromEnd = speed * ease * u * u * u * (1 - 0.5 * u);
      distance = local < ease ? fromEnd : length - fromEnd;
    }
    if (reverse) distance = length - distance;
    if (local > duration) turn += Math.PI * smooth(clamp((local - duration) / Math.min(1.04, rest)));
  }
  // Avoid mechanical snaps where sparse polyline bearings change.
  let i = 0;
  while (i < points.length - 2 && points[i + 1].d < distance) i++;
  const p = points[i],
    next = points[i + 1],
    f = distance - p.d;
  const previous = points[i - 1] ?? p;
  const blend = Math.min(4, (next.d - p.d) * 0.5);
  const before = 0.5 * clamp(1 - f / blend),
    after = 0.5 * clamp(1 - (next.d - distance) / blend);
  const middle = 1 - before - after;
  const yaw = Math.atan2(
    middle * p.v + before * previous.v + after * (next.v ?? p.v),
    middle * p.u + before * previous.u + after * (next.u ?? p.u),
  );
  return {
    x: p.x + p.u * f,
    y: p.y + p.v * f,
    h: base,
    yaw: yaw + turn - Math.PI / 2,
    role,
    effort,
    travel: (seconds + offset) * speed,
    fade: role === "bike" ? clamp(Math.min(distance, length - distance) / 35) : 1,
  };
}

// Dynamic geometry and index buffers are allocated once. Upload only the
// occupied prefix. All moving figures use one lit draw plus one contact pass.
function batch(group, mobile) {
  const max = mobile ? 12288 : 24576;
  const geometry = new T.BufferGeometry();
  const attribute = (a, size) => new T.BufferAttribute(a, size).setUsage(T.DynamicDrawUsage);
  const p = new Float32Array(max * 3),
    n = new Float32Array(max * 3),
    c = new Float32Array(max * 3),
    ix = new Uint16Array(max * 6);
  geometry.setAttribute("position", attribute(p, 3));
  geometry.setAttribute("normal", attribute(n, 3));
  geometry.setAttribute("color", attribute(c, 3));
  geometry.setIndex(attribute(ix, 1));
  const coverage = attribute(new Float32Array(max), 1);
  geometry.setAttribute("coverage", coverage);
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Dissolve close camera intersections and the ends of long cycle runs
  // without depth sorting translucent limbs against one another.
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float coverage; varying float amount;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n amount=coverage;");
    shader.fragmentShader =
      "varying float amount;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      if(amount < 1. && fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>amount)discard;
    `,
      );
  };
  const mesh = new T.Mesh(geometry, cloth);
  mesh.name = "Cambridge sidewalk and trail users";
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);

  // Cached sun maps cannot contain a moving person. Project soft silhouettes
  // onto the path with measured foot separation from the current stride.
  const drop = new T.Vector2(),
    shadow = new T.PlaneGeometry(1, 1);
  const feet = new T.InstancedBufferAttribute(new Float32Array((mobile ? 15 : 32) * 4), 4);
  shadow.setAttribute("feet", feet);
  const footprints = new T.InstancedMesh(
    shadow,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { drop: { value: drop } },
      vertexShader: `
      uniform vec2 drop;
      attribute vec4 feet;
      varying vec2 p, rightFoot, leftFoot, hip, head;
      varying float strength;
      void main(){
        vec2 right=instanceMatrix[0].xz, forward=-instanceMatrix[2].xz;
        float height=length(right);
        vec2 fall=drop*height;
        vec2 axle=forward*feet.z;
        rightFoot=forward*feet.y+right*.225;
        leftFoot=forward*feet.x-right*.225;
        hip=fall*2.97+axle;
        head=fall*5.16+forward*.17;
        strength=feet.w;
        p=position.xy*(vec2(6.3)+5.72*abs(fall))+2.86*fall;
        gl_Position=projectionMatrix*modelViewMatrix*(instanceMatrix[3]+vec4(p.x,0.,p.y,0.));
      }`,
      fragmentShader: `
      varying vec2 p,rightFoot,leftFoot,hip,head;
      varying float strength;
      float stroke(vec2 a,vec2 b) {
        vec2 ab=b-a;
        return length(p-a-ab*clamp(dot(p-a,ab)/max(.001,dot(ab,ab)),0.,1.));
      }
      void main(){
        float depth=min(stroke(leftFoot,hip),stroke(rightFoot,hip))-.18;
        depth=min(depth,stroke(hip,mix(hip,head,.68))-.55);
        depth=min(depth,length(p-head)-.374);
        float shade=.33*(1.-smoothstep(-.11,.24,depth));
        float contact=.44*(1.-smoothstep(.03,.95,stroke(leftFoot,rightFoot)));
        gl_FragColor=vec4(.014,.022,.036,max(contact,shade)*strength);
      }`,
    }),
    feet.count,
  );
  footprints.frustumCulled = false;
  footprints.name = "Moving contact shade";
  group.add(footprints);
  const matrix = new T.Matrix4(),
    scale = new T.Vector3(),
    templates = new Map();
  let vertices, indices, count;
  const begin = (sun) => {
    vertices = indices = count = 0;
    if (sun && sun.intensity > 0.28) {
      const a = sun.position,
        b = sun.target.position;
      drop
        .set(b.x - a.x, b.z - a.z)
        .divideScalar(Math.max(1, a.y - b.y))
        .clampLength(0, 1.98);
    } else drop.set(0, 0);
  };
  function add(point, id, detail) {
    const { x, y, h, yaw, role, travel, effort } = point;
    const seed = (id * 37) % 31,
      key = role + seed + detail;
    if (!templates.has(key)) templates.set(key, streetFigure(role, seed + 97, detail));
    const model = templates.get(key),
      g = model.geometry;
    if (vertices + g.attributes.position.count > max || count >= feet.count) return;
    model.pose(travel / model.stride, effort);
    const pos = g.attributes.position.array,
      nor = g.attributes.normal.array;
    const u = Math.cos(yaw),
      v = Math.sin(yaw),
      r = model.scale;
    let j = vertices * 3;
    c.set(g.attributes.color.array, j);
    coverage.array.fill(point.fade, vertices, vertices + g.attributes.position.count);
    for (let i = 0; i < pos.length; i += 3, j += 3) {
      p[j] = x + (u * pos[i] + v * pos[i + 2]) * r;
      p[j + 1] = point.ground + h + 0.008 + pos[i + 1] * r;
      p[j + 2] = -y + (u * pos[i + 2] - v * pos[i]) * r;
      n[j] = u * nor[i] + v * nor[i + 2];
      n[j + 1] = nor[i + 1];
      n[j + 2] = u * nor[i + 2] - v * nor[i];
    }
    const index = g.index.array;
    for (let i = 0; i < index.length; i++) ix[indices++] = vertices + index[i];
    vertices += pos.length / 3;
    // The worn shoulder sits just below the asphalt. A projected shadow
    // cast across the seam must still reach the raised path.
    const shadowHeight = point.ground + (h === 0.359 ? 0.516 : h + 0.035);
    matrix.makeRotationY(yaw).scale(scale.setScalar(r)).setPosition(x, shadowHeight, -y);
    const bike = role === "bike";
    feet.setXYZW(
      count,
      bike ? -1.84 : model.contacts[0],
      bike ? 1.77 : model.contacts[1],
      bike ? -0.54 : 0,
      point.fade,
    );
    footprints.setMatrixAt(count++, matrix);
  }
  const upload = (attr, size) => {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, size);
    attr.needsUpdate = true;
  };
  function finish() {
    if (vertices) {
      for (const attr of Object.values(geometry.attributes)) upload(attr, vertices * attr.itemSize);
      upload(geometry.index, indices);
      feet.needsUpdate = true;
      footprints.instanceMatrix.needsUpdate = true;
    }
    geometry.setDrawRange(0, indices);
    footprints.count = count;
  }
  return { begin, add, finish };
}

export function streetsideLife(scene, mobile = false) {
  const group = new T.Group();
  group.name = "Illustrated street life";
  group.visible = false;
  scene.add(group);
  const draws = batch(group, mobile),
    view = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere();
  const range2 = (mobile ? 274 : 418) ** 2;
  const max = mobile ? 6 : 12;
  let active = false;
  function update(cam, seconds = 0, layers = {}) {
    const a = cam.position.x,
      b = -cam.position.z;
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const seen = [],
      spectators = [];
    function include(p, id, list, limit) {
      const d2 = (p.x - a) ** 2 + (p.y - b) ** 2;
      if (d2 > limit || d2 < 3.6) return;
      p.ground = layers.terrain?.elevationAt(p.x, p.y) ?? 0;
      sphere.center.set(p.x, p.ground + p.h + 2.8, -p.y);
      sphere.radius = p.role === "bike" ? 4.51 : 3.61;
      if (!frustum.intersectsSphere(sphere)) return;
      const d = Math.sqrt(d2);
      p.fade *= clamp((d - 1.9) / 1.36) * clamp((Math.sqrt(limit) - d) / 47);
      if (p.fade > 0) list.push({ p, id, d2 });
    }
    for (const l of lanes) {
      if (!layers[l.area]) continue;
      const dx = Math.max(0, l.x0 - a, a - l.x1),
        dy = Math.max(0, l.y0 - b, b - l.y1);
      if (dx * dx + dy * dy > range2) continue;
      include(streetPose(l.id, seconds), l.id, seen, range2);
      // Two cyclists on long runs stay half a length apart.
      if (l.role === "bike" && l.length > 800) {
        include(streetPose(l.id, seconds + (0.5 * l.length) / l.speed), l.id + 83, seen, range2);
      }
    }
    if (layers.west)
      for (let i = 0; i < tracks.watch.length; i++) {
        const [x, y, radians] = tracks.watch[i];
        if (Math.abs(x - a) > 340 || Math.abs(y - b) > 340) continue;
        include(
          {
            x,
            y,
            yaw: radians - Math.PI / 2,
            h: 0.39,
            travel: seconds * 1.96 + i,
            effort: 0,
            role: "watch",
            fade: 1,
          },
          i + 231,
          spectators,
          (mobile ? 212 : 332) ** 2,
        );
      }
    draws.begin(scene.children.find((o) => o.isDirectionalLight));
    function draw(items, cap, close) {
      items.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < Math.min(cap, items.length); i++) {
        const { p, id, d2 } = items[i];
        draws.add(p, id, d2 < close * close);
      }
    }
    draw(seen, max, mobile ? 56 : 105);
    draw(spectators, mobile ? 9 : 20, mobile ? 35 : 68);
    draws.finish();
    group.visible = active = seen.length + spectators.length > 0;
    return active;
  }
  return {
    group,
    update,
    get active() {
      return active && group.visible;
    },
  };
}
