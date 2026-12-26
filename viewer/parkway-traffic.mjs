// Scenery only. Traffic never writes nav, race state, bus feeds or the
// municipal layers. Paths are fitted offline in walk/parkway-traffic.py.
import * as T from "three";
import data from "../walk/parkway-traffic.json" with { type: "json" };
import { rollingGeometry } from "./vehicles.js";
import { sample, lane, end } from "./memorial-course.mjs";

const lanes = data.paths.map(({ area, bus, gap, xy }) => {
  let length = 0;
  const nodes = [];
  for (let i = 0; i < xy.length; i += 2) {
    const x = xy[i] / 10,
      y = xy[i + 1] / 10;
    if (i) length += Math.hypot(x - xy[i - 2] / 10, y - xy[i - 1] / 10);
    nodes.push({ x, y, length });
  }
  return { nodes, length, bus, area, gap };
});
// The graded ride reuses the westbound sample from the through course.
// Its nearest approach to the player path is over 30 ft away in plan.
lanes.push({ length: end, area: "memorial", gap: 268 });

function point(nodes, d) {
  let lo = 0,
    hi = nodes.length - 1;
  while (hi > lo + 1) {
    const m = (hi + lo) >> 1;
    if (nodes[m].length > d) hi = m;
    else lo = m;
  }
  const a = nodes[lo],
    b = nodes[hi],
    t = (d - a.length) / (b.length - a.length);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

// Vary gaps within each platoon but advance the whole line together so the
// buses never overtake cars on a bend. Freeze on the simulation clock.
const fleet = lanes.flatMap(({ nodes, area, length, gap, bus }, route) => {
  const count = Math.round(length / gap);
  const velocity = area === "avenue" ? 26 + route * 1.37 : 42 + (route % 3) * 2.5;
  return Array.from({ length: count }, (_, i) => ({
    area,
    length,
    velocity,
    route,
    nodes,
    start: ((i + 0.38 + 0.27 * Math.sin(i * 1.77 + route * 14) + 0.075 * Math.sin(i * 2.4)) * length) / count,
    bus: !!bus && i % 17 === 7,
    paint: (i * 13 + route * 31) % 19,
  }));
});

export function trafficAt(seconds, areas) {
  const list = [];
  for (const f of fleet) {
    if (!areas[f.area]) continue;
    const d = (f.start + seconds * f.velocity) % f.length;
    // Walk uses flat ground. Avoid crossing at grade where the drive has
    // a tunnel or overpass.
    const from = !f.nodes && !areas.graded ? 10420 : 0;
    const fade = T.MathUtils.smoothstep(Math.min(d - from, f.length - d), 24, 122);
    if (!fade) continue;
    let pose;
    if (f.nodes) {
      const a = point(f.nodes, d - 8),
        b = point(f.nodes, d + 8);
      pose = { ...point(f.nodes, d), yaw: Math.atan2(b.x - a.x, b.y - a.y), h: 0, grade: 0 };
    } else {
      pose = sample(d, lane(d));
      if (areas.graded) pose.h += 0.07;
    }
    list.push({ ...pose, bus: f.bus, paint: f.paint, fade, route: f.route, d });
  }
  return list;
}

function template(bus, paint) {
  const g = rollingGeometry(bus, bus ? 1 : paint + 98);
  // Keep the existing street actor's single indexed mesh and palette.
  const c = g.attributes.color,
    gloss = new Uint8Array(c.count);
  const color = new T.Color();
  for (let i = 0; i < c.count; i++) {
    const hex = color.fromBufferAttribute(c, i).getHex();
    if ([0x243e4a, 0x324854, 0x344f60, 0x517382].includes(hex)) gloss[i] = 1;
    else if (hex === 0xffefca || hex === 0xb53428) gloss[i] = 2;
  }
  g.setAttribute("gloss", new T.BufferAttribute(gloss, 1));
  return g;
}

function finish() {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 56,
    specular: 0x43444a,
  });
  const travel = (mat.userData.travel = { value: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.travel = travel;
    shader.vertexShader =
      `
      attribute float gloss;
      attribute vec2 hub;
      uniform float travel;
      varying float coating;
    ` +
      shader.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `
        #include <beginnormal_vertex>
        coating = gloss;
        mat2 spin = mat2(1.);
        if (hub.x > 0.) {
          float a = -travel / hub.x;
          spin = mat2(cos(a), sin(a), -sin(a), cos(a));
          objectNormal.yz = spin * objectNormal.yz;
        }
      `,
        )
        .replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        transformed.yz = hub + spin * (transformed.yz - hub);
      `,
        );
    shader.fragmentShader =
      "varying float coating;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        if(opacity < .999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) > opacity) discard;
        if(coating > 1.5) outgoingLight += diffuseColor.rgb*.77;
        else if(coating > .5) {
          vec3 eye = normalize(vViewPosition);
          vec3 r = inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float band = smoothstep(.12,.19,r.y+.091*sin(14.*r.z)+.067*cos(23.*r.x));
          float gleam = pow(1.-max(0.,dot(eye,normal)),3.);
          vec3 sky = mix(vec3(.47,.61,.74),vec3(.13,.25,.38),smoothstep(.11,.87,r.y));
          outgoingLight = outgoingLight*.5 + mix(vec3(.028,.04,.051),sky,band)*(.28+.62*gleam);
        }
        #include <opaque_fragment>
      `,
      );
  };
  return mat;
}

export function parkwayTraffic(scene, mobile, sun = new T.Vector3(0, 1, 0)) {
  const group = new T.Group();
  group.name = "Illustrative passing traffic";
  group.visible = false;
  scene.add(group);
  const models = new Map(),
    pool = [];
  const limit = mobile ? 4 : 8,
    range = mobile ? 421 : 610;
  const view = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere();
  const pose = new T.Object3D();
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { towardSun: { value: sun } },
      vertexShader: `varying vec2 p, offset;
      varying float fade, strength;
      uniform vec3 towardSun;
      void main(){
        // Convert the sun to local road axes, accounting for road grade.
        vec3 right = instanceMatrix[0].xyz, back = instanceMatrix[2].xyz;
        float height = mix(4.2,9.6,instanceColor.g);
        float altitude = dot(towardSun,instanceMatrix[1].xyz);
        offset = -height / max(.46,altitude) *
          vec2(dot(towardSun,right)/dot(right,right),dot(towardSun,back)/dot(back,back));
        strength = smoothstep(.06,.35,altitude);
        fade = instanceColor.r;
        // Extend the quad only on the side opposite the light.
        p = position.xz + abs(offset)*position.xz + .5*offset;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p.x,0.,p.y,1.);
      }`,
      fragmentShader: `varying vec2 p, offset;
      varying float fade, strength;
      float footprint(vec2 a) {
        vec2 d = a*a*a;
        return dot(d,d);
      }
      void main(){
        float t = clamp(dot(p,offset)/max(.0001,dot(offset,offset)),0.,1.);
        float shape = min(footprint(p-offset*t),min(footprint(p-.28*offset),footprint(p-.8*offset)));
        float sunShade = strength*.47*(1.-smoothstep(.0012,.0035,shape));
        float floorShade = .76*(1.-smoothstep(.00033,.0096,footprint(p)));
        gl_FragColor = vec4(.006,.012,.023,max(sunShade,floorShade)*fade);
      }`,
    }),
    limit,
  );
  shade.name = "Passing wheel shade";
  shade.frustumCulled = false;
  group.add(shade);
  const alpha = new T.Color();
  function update(cam, seconds, areas) {
    const a = cam.position.x,
      b = -cam.position.z;
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const near = [];
    for (const p of trafficAt(seconds, areas)) {
      const dx = p.x - a,
        dy = p.y - b,
        distance = Math.hypot(dx, dy);
      if (distance > range) continue;
      if (areas.terrain?.enabled) {
        p.h += areas.terrain.elevationAt(p.x, p.y);
        const [east, north] = areas.terrain.slopeAt(p.x, p.y);
        p.grade += Math.atan(east * Math.sin(p.yaw) + north * Math.cos(p.yaw));
      }
      sphere.center.set(p.x, p.h + 3, -p.y);
      sphere.radius = p.bus ? 22 : 9;
      if (!frustum.intersectsSphere(sphere)) continue;
      // The user can roam anywhere on foot. Keep a clear personal space
      // even for a camera deliberately placed in the path of a vehicle.
      const along = Math.abs(dx * Math.sin(p.yaw) + dy * Math.cos(p.yaw));
      const side = Math.abs(dx * Math.cos(p.yaw) - dy * Math.sin(p.yaw));
      const clearance = Math.max(along - (p.bus ? 20 : 8), side - (p.bus ? 5 : 3.45));
      p.fade *=
        T.MathUtils.smoothstep(clearance, 0.42, 1.95) *
        (1 - T.MathUtils.smoothstep(distance, range * 0.76, range));
      if (p.fade > 0) near.push({ p, distance });
    }
    near.sort((a, b) => a.distance - b.distance);
    shade.count = Math.min(near.length, limit);
    for (let i = 0; i < shade.count; i++) {
      const { p } = near[i],
        key = p.bus ? -1 : p.paint;
      if (!models.has(key)) models.set(key, template(p.bus, p.paint));
      const geo = models.get(key);
      if (!pool[i]) {
        const mesh = new T.Mesh(geo, finish());
        mesh.receiveShadow = true;
        pool.push(mesh);
        group.add(mesh);
      }
      const m = pool[i];
      m.visible = true;
      m.geometry = geo;
      m.material.opacity = p.fade;
      m.material.userData.travel.value = p.d;
      m.position.set(p.x, p.h + 0.027, -p.y);
      m.rotation.set(p.grade, -p.yaw, 0, "YXZ");
      pose.position.set(p.x, p.h + 0.061, -p.y);
      pose.rotation.copy(m.rotation);
      pose.scale.set(p.bus ? 12.6 : 9.3, 1, p.bus ? 48 : 19.7);
      pose.updateMatrix();
      shade.setMatrixAt(i, pose.matrix);
      shade.setColorAt(i, alpha.setRGB(p.fade, Number(p.bus), 0));
    }
    for (let i = shade.count; i < pool.length; i++) pool[i].visible = false;
    if (shade.count) {
      shade.instanceMatrix.needsUpdate = shade.instanceColor.needsUpdate = true;
    }
    group.visible = !!shade.count;
  }
  return { group, update };
}
