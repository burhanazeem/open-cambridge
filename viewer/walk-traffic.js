// Simulated traffic in Walk: the same simulated cars as the map in traffic/, drawn on the street.
// Nothing here is live. The trips come from traffic/model.mjs, and traffic/drive.mjs keeps the
// cars in lanes, apart from each other and at the curb. A car never affects walking or loading.
import * as T from "three";
import { appearance, clockText, crashes, details, read, story, traffic } from "../traffic/model.mjs";
import { drivers, LENGTH, rides } from "../traffic/drive.mjs";
import { MPH, PLAID_NAME } from "./plaid.mjs";
import { plaidGeometry } from "./plaid-model.mjs";
import { bodyGeometry, PAINT_MARK } from "./vehicles.js";
import { services, responseRates } from "./response-rates.mjs";
import { responderGeometry, signalPart } from "./response-vehicles.mjs";
import { drive, pavement, roadway, takeWheel } from "./take-wheel.mjs";
import { parkedPose } from "./vehicle-sweep.mjs";
import { trafficContact } from "./street-physics.mjs";
import { underBridge } from "./commute.mjs";
import { initDamage, writeDamage } from "./car-damage.mjs";
import { parkingLayer, reserved } from "./parked-cars.mjs";
export { DAY_NAMES, readCars } from "./cars-link.mjs";

const RANGE = { street: 950, phone: 620, above: 1500 }, MAX = 220, HOLD = 20;
// Plain paints for the colors in the City's tow log. No badges, plates or logos.
const PAINTS = { Gray: 0x7d848a, Black: 0x1e2226, White: 0xe6e7e3, Blue: 0x2c5078, Red: 0x8c2b2c, Green: 0x2f5243, Brown: 0x5f4a3b, Silver: 0xb4babd, Yellow: 0xd9b23c, Orange: 0xc4622d, Purple: 0x51406b, Maroon: 0x5e2230, Tan: 0xb5a27f };
const STRETCH = { sedan: 1, suv: 1.02, wagon: 0.98, pickup: 1.2, van: 1.24, truck: 1 };
function paintwork() {
  const material = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 56, specular: 0x43444a });
  const night = (material.userData.night = { value: 0 });
  const pulse = (material.userData.pulse = { value: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.night = night;
    shader.uniforms.pulse = pulse;
    shader.vertexShader = `
      attribute float part; attribute vec2 hub; attribute vec4 tint; attribute vec2 roll;
      varying float vPart; varying float vFade; varying float vBrake;
    ` + shader.vertexShader
      .replace("#include <color_vertex>", "#include <color_vertex>\nif (part > .5 && part < 1.5) vColor.rgb = tint.rgb;\nvPart = part; vFade = tint.a; vBrake = roll.y;")
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        mat2 spin = mat2(1.);
        if (hub.x > 0.) { float a = -roll.x / hub.x; spin = mat2(cos(a), sin(a), -sin(a), cos(a)); objectNormal.yz = spin * objectNormal.yz; }`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.yz = hub + spin * (transformed.yz - hub);");
    shader.fragmentShader = "uniform float night; uniform float pulse; varying float vPart; varying float vFade; varying float vBrake;\n" +
      shader.fragmentShader.replace("#include <opaque_fragment>", `
        if (vFade < .999 && fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > vFade) discard;
        if (vPart > .5 && vPart < 1.5) {
          vec3 viewDir = normalize(vViewPosition);
          vec3 reflected = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
          float fresnel = pow(1. - clamp(dot(viewDir, normal), 0., 1.), 4.);
          vec3 horizon = mix(vec3(.038,.043,.05),vec3(.49,.62,.75),smoothstep(.03,.28,reflected.y));
          outgoingLight = outgoingLight*.87 + horizon*(.085 + .54*fresnel)*(1. - .92*night);
        }
        if (vPart > 4.5) {
          float glow = vBrake < 0. ? 0. : smoothstep(.15,.9, vPart < 5.5 ? pulse : -pulse);
          outgoingLight += diffuseColor.rgb * (.18 + glow*(2.4 + 1.4*night));
        }
        else if (vPart > 3.5) outgoingLight += diffuseColor.rgb * (.3 + 1.1*max(0.,vBrake) + .7*night);
        else if (vPart > 2.5) outgoingLight += diffuseColor.rgb * (.45 + 1.6*night);
        else if (vPart > 1.5) {
          vec3 eye = normalize(vViewPosition);
          vec3 r = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
          vec3 sky = mix(vec3(.47,.61,.74), vec3(.13,.25,.38), smoothstep(.11,.87,r.y)) * (1. - .85*night);
          outgoingLight = outgoingLight*.5 + mix(vec3(.028,.04,.051), sky, smoothstep(.12,.19,r.y)) * (.28 + .62*pow(1.-max(0.,dot(eye,normal)),3.));
        }
        #include <opaque_fragment>`);
  };
  return material;
}

function shape(kind, close = false) {
  const g = kind === "plaid" ? plaidGeometry() : services[kind] ? responderGeometry(kind) : bodyGeometry(kind, close);
  const stretch = STRETCH[kind] ?? 1, c = g.attributes.color, part = new Float32Array(c.count), color = new T.Color();
  for (let i = 0; i < c.count; i++) {
    const hex = color.fromBufferAttribute(c, i).getHex();
    part[i] = signalPart.get(hex) ?? (hex === PAINT_MARK ? 1 : [0x243e4a, 0x324854, 0x344f60, 0x517382].includes(hex) ? 2 : hex === 0xffefca ? 3 : hex === 0xb53428 ? 4 : 0);
  }
  g.setAttribute("part", new T.BufferAttribute(part, 1));
  g.scale(1, 1, stretch);
  const hub = g.attributes.hub;
  for (let i = 0; i < hub.count; i++) hub.setY(i, hub.getY(i) * stretch);
  return g;
}

// Soft shade under a car, so moving cars do not redraw the city's shadows.
function shading(count) {
  const shade = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    vertexShader: "varying vec2 at; varying float fade; void main(){at=uv;fade=instanceColor.r;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 at; varying float fade; void main(){vec2 d=abs(at-.5)*2.;gl_FragColor=vec4(.02,.024,.03,.6*fade*(1.-smoothstep(.55,1.,d.x))*(1.-smoothstep(.8,1.,d.y)));}",
  }), count);
  shade.frustumCulled = false;
  shade.raycast = () => {};
  shade.setColorAt(0, new T.Color(1, 1, 1));
  return shade;
}

// An independent illustration for My commute or the parked fastback.
export function commuteCar(parked) {
  const group = new T.Group(), material = paintwork(), body = new T.InstancedMesh(shape(parked?.kind ?? "sedan", true), material, 1), shade = shading(1);
  const pose = new T.Object3D(), paint = new T.Color(parked?.color ?? PAINTS.Orange);
  const tint = new T.InstancedBufferAttribute(new Float32Array([paint.r, paint.g, paint.b, 1]), 4), roll = new T.InstancedBufferAttribute(new Float32Array(2), 2);
  body.geometry.setAttribute("tint", tint);
  body.geometry.setAttribute("roll", roll);
  body.receiveShadow = true;
  body.frustumCulled = false;
  group.name = parked ? PLAID_NAME : "Your car";
  group.add(body, shade);
  return {
    group,
    // rolled is feet covered, for the wheels. climb is the street's slope along the car.
    place({ at: [x, y], heading, lift, climb }, rolled, braking, night, fade = 1) {
      if (parked && tint.getW(0) !== fade) {
        tint.setW(0, fade);
        tint.needsUpdate = true;
        shade.setColorAt(0, paint.setRGB(fade, fade, fade));
        shade.instanceColor.needsUpdate = true;
      }
      material.userData.night.value = night;
      roll.setXY(0, rolled, +braking);
      roll.needsUpdate = true;
      pose.position.set(x, lift + 0.03, -y);
      pose.rotation.set(climb, -heading, 0, "YXZ");
      pose.scale.set(1, 1, 1);
      pose.updateMatrix();
      body.setMatrixAt(0, pose.matrix);
      pose.position.y += 0.05;
      pose.scale.set(8.4, 1, (parked?.size ?? LENGTH.sedan) + 3.5);
      pose.updateMatrix();
      shade.setMatrixAt(0, pose.matrix);
      body.instanceMatrix.needsUpdate = shade.instanceMatrix.needsUpdate = true;
    },
  };
}

// Only two types have close bodies. Keep bounded shortlists instead of sorting
// the entire fleet every frame. Distances follow the camera, which may be
// behind the rider. Trip IDs break exact ties independently of arrival order.
export function closeCars(cars, eye, phone, rider) {
  const limit = phone ? 5 : 14, radius = phone ? 72 : 168;
  const sedans = [], suvs = [];
  for (const o of cars) {
    if (o.away >= 1 || o.car?.service || (o.kind !== "sedan" && o.kind !== "suv")) continue;
    const dx = o.pose.x - eye.x, dy = o.pose.y + eye.z;
    const d = o.id === rider?.id ? -1 : dx * dx + dy * dy;
    if (d >= radius * radius) continue;
    const pool = o.kind === "sedan" ? sedans : suvs;
    let i = pool.length;
    while (i && (pool[i-1].d > d || (pool[i-1].d === d && pool[i-1].car.id > o.id))) i--;
    if (i === limit) continue;
    pool.splice(i, 0, { d, car: o });
    if (pool.length > limit) pool.pop();
  }
  const close = new Set();
  for (const {car} of sedans) close.add(car);
  for (const {car} of suvs) close.add(car);
  return close;
}

export async function walkTraffic(scene, terrain, phone, outlines, parked = () => []) {
  const response = await fetch("traffic/data.json", { cache: "no-cache" });
  if (!response.ok) throw Error("Missing traffic data");
  const city = read(await response.json());
  const rates = responseRates(city), reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  function paintOf(c) {
    const paint = c.appearance ??= appearance(city, c);
    if (c.service === undefined) c.service = rates.choose(c, paint.body);
    return paint;
  }
  const detail = c => c.details ??= details(city, c);
  // Reserve only parked illustrations visible on the active block.
  const crowd = drivers(city, c => paintOf(c).body, (k, n, d, off) => {
    const s = city.streets[k];
    if (d === undefined) [d, off] = s.spaces[n];
    return reserved(parked, s, d, off);
  });

  const group = new T.Group(), material = paintwork(), batches = {};
  group.name = "Simulated traffic";
  group.visible = false;
  function makeBatch(key) {
    const kind = key.replace("close-", "");
    const mesh = (batches[key] = new T.InstancedMesh(shape(kind, key !== kind), material, MAX));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (const [name, size] of [["tint", 4], ["roll", 2]]) mesh.geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(MAX * size), size).setUsage(T.DynamicDrawUsage));
    initDamage(mesh);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.name = "Simulated " + kind;
    mesh.userData.cars = [];
    group.add(mesh);
    return mesh;
  }
  for (const key of [...Object.keys(LENGTH), "close-sedan", "close-suv"]) makeBatch(key);
  const shade = shading(MAX * 2);
  shade.count = 0;
  group.add(shade);
  const marker = new T.Mesh(new T.ConeGeometry(1.5, 2.8, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: 0x1b62c4, fog: false }));
  marker.visible = false;
  marker.raycast = () => {};
  group.add(marker);
  scene.add(group);

  let day = "weekday", minute = 0, seed = 1, carsAt, list, chosen = null, shown = [], held = 0, aboard = null, seated = false, mine = null, road = null, paved = null, traveler = null;
  const pose = new T.Object3D(), paint = new T.Color(), level = new T.Color(), ray = new T.Raycaster();

  // A struck vehicle leaves its scripted route, just like the player's.
  // Keep its original body, paint and identity for the rest of this drive.
  const struck = new Map();
  // Two different roads occupy the same map coordinates at Longfellow.
  // Use the trip's current leg, including through the turns on either bank.
  const streetOf = o => city.streets[o.path?.legs[o.leg]?.k];
  const lowerRoad = { street: "Memorial Dr" };
  function surfaceAt(x, y, street, body) {
    if (!terrain.enabled || !terrain.land || terrain.raised === false) return terrain;
    // A driver who has taken the wheel, or a car knocked off its path, no
    // longer follows the original street. Continue on its last road level.
    if (body?.dynamic && Number.isFinite(body.ground)) {
      if (!underBridge(lowerRoad, x, y)) return terrain;
      const lo = terrain.land.elevationAt(x, y), hi = terrain.elevationAt(x, y);
      return Math.abs(lo - body.ground) < Math.abs(hi - body.ground) ? terrain.land : terrain;
    }
    return street && underBridge(street, x, y) ? terrain.land : terrain;
  }
  function roadPose(o) {
    const { x, y, heading } = o.pose, body = o.wheel ?? struck.get(o);
    const ground = surfaceAt(x, y, streetOf(o), body);
    const lift = ground.elevationAt(x, y) + (o.curb?.lift?.(x, y) ?? 0) + (body?.clearance ?? 0);
    // The upper field's slope follows the bridge. The lower field has a
    // cut through the embankment, so sample both sides on that same road.
    const [east, north] = !terrain.enabled ? [0, 0] : ground === terrain ? terrain.slopeAt(x, y)
      : [(ground.elevationAt(x + 1, y) - ground.elevationAt(x - 1, y)) / 2,
         (ground.elevationAt(x, y + 1) - ground.elevationAt(x, y - 1)) / 2];
    return { lift, grade: Math.atan(east * Math.sin(heading) + north * Math.cos(heading)), below: ground !== terrain };
  }
  const height = (x, y, body) => surfaceAt(x, y, body.street, body).elevationAt(x, y);

  function setTime(nextDay, nextMinute, nextSeed = seed) {
    if (nextDay !== day || nextSeed !== seed || !carsAt) {
      seed = nextSeed;
      day = nextDay;
      list = crashes(city, day, seed);
      carsAt = traffic(city, day, seed, list);
      chosen = null;
    }
    minute = nextMinute;
  }

  // A commute keeps its own time and never waits, so a car it would run into fades out of the way.
  function room(o) {
    if (!traveler) return 1;
    const { x, y, heading } = o.pose, dx = traveler.x - x, dy = traveler.y - y, sin = Math.sin(heading), cos = Math.cos(heading);
    const along = Math.abs(dx * sin + dy * cos) - (o.size + traveler.size) / 2, side = Math.abs(dx * cos - dy * sin) - (traveler.size > 10 ? 6.2 : 4);
    return T.MathUtils.smoothstep(Math.max(along / 6, side), 0, 1);
  }

  // Move every nearby car on by dt seconds and place it. Returns how many are near.
  // A sped-up trip passes more than one step, since the cars brake for things in short steps.
  function update(x, y, dt, above, camera, steps = 1) {
    const range = above ? RANGE.above : phone ? RANGE.phone : RANGE.street;
    // Record actual travel through bends near the visitor. Avoid using
    // a scalar cruising speed to infer movement at a stop or a turn.
    for (const o of shown) {
      const p = o.pose;
      o.previous = dt && Math.abs(p.x - x) < 65 && Math.abs(p.y - y) < 65 ? p : null;
    }
    for (let i = steps - 1; i > 0; i--) crowd.update(carsAt, minute - (i * dt) / steps / 60, x, y, range, dt / steps);
    const nearby = crowd.update(carsAt, minute, x, y, range, dt / steps);
    material.userData.pulse.value = dt && !reduced?.matches ? Math.sin(minute * 60 * 1.25 * Math.PI * 2) : 0;
    shown = [];
    const counts = Object.fromEntries(Object.keys(batches).map((k) => [k, 0]));
    let n = 0, moving = 0;
    marker.visible = false;
    // Reserve the player's place in the batch even on crowded streets.
    if (mine && struck.size) {
      for (const [o, body] of struck) if (Math.hypot(x - body.x, y - body.y) > range + 150) {
        struck.delete(o);
        const i = crowd.inTheWay.indexOf(body);
        if (i >= 0) crowd.inTheWay.splice(i, 1);
      }
    }
    const cars = mine ? [mine, ...struck.keys(), ...nearby] : nearby;
    const close = above ? null : closeCars(cars, camera.position, phone, mine ?? aboard);
    let reserved = close?.size ?? 0;
    for (const o of cars) {
      const { x: cx, y: cy, heading } = o.pose, dx = cx - camera.position.x, dy = cy + camera.position.z, away = Math.hypot(cx - x, cy - y);
      if (o.away >= 1) continue;
      const detailed = close?.has(o);
      if (detailed) reserved--;
      const key = o.car.service ?? (detailed || o.curb ? "close-" + o.kind : o.kind);
      const i = counts[key] ?? 0;
      o.age = Math.min(1, (o.age ?? (dt ? 0 : 1)) + dt * 2);
      if (i >= MAX || n >= MAX * 2 - reserved || away > range) continue;
      if (o !== mine) {
        shown.push(o);
        if (!o.parked) moving++;
      }
      // Keep the walker's own space clear, even for someone standing in the road.
      const along = Math.abs(dx * Math.sin(heading) + dy * Math.cos(heading)), side = Math.abs(dx * Math.cos(heading) - dy * Math.sin(heading));
      const own = o.id === aboard?.id, clear = above || own ? 9 : Math.max(along - o.size / 2 - 0.5, side - (o.kind === "truck" ? 4.6 : 3.5));
      const fade = own ? (seated ? 0 : 1) : room(o) * o.age * (1 - o.away) * T.MathUtils.smoothstep(clear, 0.42, 1.95) * (1 - T.MathUtils.smoothstep(away, range * 0.85, range));
      const { lift, grade } = roadPose(o);
      const flight = o.wheel ?? struck.get(o);
      o.pose.z = lift;
      pose.position.set(cx, o.pose.z + 0.03, -cy);
      pose.rotation.set(flight?.clearance ? flight.pitch : grade, -heading, 0, "YXZ");
      pose.scale.set(1, 1, 1);
      pose.updateMatrix();
      // Service bodies are rare. Build each shared batch on first sight.
      const mesh = batches[key] ?? makeBatch(key);
      mesh.setMatrixAt(i, pose.matrix);
      paint.set(o.curb?.color ?? PAINTS[services[o.car.service]?.color ?? paintOf(o.car).color] ?? PAINTS.Gray);
      mesh.geometry.attributes.tint.setXYZW(i, paint.r, paint.g, paint.b, fade);
      mesh.geometry.attributes.roll.setXY(i, o.d, o.parked && o.car.service ? -1 : o === mine ? +mine.wheel.braking : !o.parked && o.speed < 1 ? 1 : 0);
      writeDamage(mesh, i, o.damage);
      mesh.userData.cars[i] = o;
      if (o.id === chosen?.id && !own) {
        marker.visible = true;
        marker.position.set(cx, pose.position.y + (o.kind === "truck" ? 14 : 10), -cy);
      }
      // The shadow stays on the ground when the car leaves it.
      pose.position.y = o.pose.z - (flight?.clearance ?? 0) + .08;
      pose.rotation.set(grade, -heading, 0, "YXZ");
      pose.scale.set(o.kind === "truck" ? 11 : 8.4, 1, o.size + 3.5);
      pose.updateMatrix();
      shade.setMatrixAt(n, pose.matrix);
      shade.setColorAt(n, level.setRGB(fade, fade, fade));
      counts[key] = i + 1;
      n++;
    }
    for (const [kind, mesh] of Object.entries(batches)) {
      mesh.count = counts[kind];
      mesh.userData.cars.length = mesh.count;
      mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.tint.needsUpdate = mesh.geometry.attributes.roll.needsUpdate = true;
    }
    shade.count = n;
    shade.instanceMatrix.needsUpdate = shade.instanceColor.needsUpdate = true;
    held = moving;
    return n;
  }

  // The car under a point on the screen, unless a building hides it.
  function pick(at, camera, solids) {
    ray.setFromCamera(at, camera);
    const meshes = Object.values(batches).filter((b) => b.count);
    for (const b of meshes) b.boundingSphere = b.boundingBox = null;
    const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit || ray.intersectObject(solids, true)[0]?.distance < hit.distance - 1) return null;
    return hit.object.userData.cars[hit.instanceId] ?? null;
  }

  // Nearby cars to get into, described for a list.
  const offers = (x, y) => rides(shown, minute, x, y).map(({ o, feet, minutes }) => {
    const service = services[o.car.service];
    if (service) return { o, name: service.name, color: service.color, to: "a simulated call", feet, minutes };
    const d = detail(o.car);
    return { o, name: `${d.year} ${d.make} ${d.model}`, color: d.color, to: d.destination, feet, minutes };
  });

  const boarded = () => aboard?.curb ? aboard : aboard && crowd.cars.get(aboard.id);
  // Hand the car you are in over to you. It leaves the simulation, and other cars stop for it.
  function takeOver() {
    const o = boarded();
    if (!o || mine) return false;
    road ??= roadway(city.streets);
    paved ??= pavement(outlines);
    mine = { ...o, pose: { ...o.pose }, parked: false, away: 0, age: 1, wheel: takeWheel(o.pose, o.speed, o.size, o.kind, o.car.service) };
    mine.wheel.street = streetOf(o);
    mine.damage = mine.wheel.damage;
    if (!o.curb) crowd.release(o.id);
    mine.wheel.dynamic = true;
    crowd.inTheWay.push(mine.wheel);
    aboard = chosen = mine;
    return true;
  }
  function steer(input, dt, blocked, rails) {
    const w = mine.wheel;
    // Riders advance after cars. Test their two paths together there,
    // instead of treating a moving cyclist as a fixed wall here.
    mine.previous = { x: w.x, y: w.y, z: mine.pose.z ?? terrain.elevationAt(w.x, w.y) };
    const loose = [...struck.values()], obstacles = loose.slice();
    const close = ({ x, y }) => Math.hypot(x - w.x, y - w.y) < 85 ||
      loose.some(b => Math.hypot(x - b.x, y - b.y) < 55);
    for (const o of parked()) if ((!mine.curb || o.id !== mine.curb.id) && close(o)) obstacles.push({ ...o, fixed: true });
    const candidates = [];
    for (const o of shown) {
      if (o.id === mine.id || struck.has(o) || !close(o.pose)) continue;
      const body = { ...o.pose, street: streetOf(o), size: o.size, kind: o.kind, service: o.car.service, speed: o.speed, rolled: o.d };
      candidates.push([o, body]);
      obstacles.push(body);
    }
    const surface = mine.kind === "plaid" ? (x, y) => mine.curb.lift(x, y) > 0 || paved(x, y) : paved;
    drive(w, input, dt, road, obstacles, surface, blocked, height, rails);
    for (const body of [w, ...obstacles]) if (body.clearance) {
      const forward = body.vx * Math.sin(body.heading) + body.vy * Math.cos(body.heading);
      const pitch = Math.atan(body.vz * Math.sign(forward) / Math.max(20, Math.abs(forward)));
      body.pitch = T.MathUtils.clamp(pitch * .45, -.22, .22);
    }
    for (const [o, body] of candidates) if (body.loose) {
      crowd.release(o.id);
      body.dynamic = true;
      crowd.inTheWay.push(body);
      struck.set(o, body);
      o.parked = true;
    }
    for (const [o, body] of struck) {
      Object.assign(o.pose, { x: body.x, y: body.y, heading: body.heading });
      o.damage = body.damage;
      o.speed = Math.hypot(body.vx, body.vy);
      o.d = body.rolled;
    }
    Object.assign(mine.pose, { x: w.x, y: w.y, heading: w.heading });
    mine.d = w.rolled;
    mine.speed = w.speed;
    return w;
  }

  // Where the car you are in is now, or null once it has left the map.
  function ridden() {
    const o = mine ?? boarded();
    if (!o) return null;
    const { x, y, heading } = o.pose, { lift, grade, below } = roadPose(o);
    return {
      at: [x, y], heading, lift, below,
      climb: o.wheel?.clearance ? o.wheel.pitch : grade,
      service: o.car.service,
      eye: o.kind === "truck" ? 7.4 : ["suv", "pickup", "van"].includes(o.kind) ? 5 : 4.1, mph: o.speed / (o.kind === "plaid" ? MPH : 1.467),
      street: mine || o.curb ? "" : city.streets[o.path.legs[o.leg].k].street, arrived: !mine && o.parked && minute >= o.car.end, hidden: !mine && o.away >= 1 && minute >= o.car.end,
    };
  }

  // Rows for the panel about the selected car.
  function card() {
    if (!chosen) return null;
    if (chosen.kind === "plaid") return {
      status: mine ? "You're driving" : "Parked",
      rows: [["Car", PLAID_NAME], ["Color", "Black"], ["0–60 mph", "1.99 s"], ["Top speed", "200 mph"],
        ["Origin", "Somewhere in Huron Village"], ["Trip", "Up to you"]],
    };
    if (chosen.curb) return {
      status: mine ? "You're driving" : "Parked",
      rows: [["Car", chosen.kind === "suv" ? "SUV" : chosen.kind], ["Origin", "Massachusetts Ave"], ["Trip", "Up to you"]],
    };
    const c = chosen.car, service = services[c.service];
    if (service) return {
      status: mine ? "You're driving" : chosen.parked ? "Parked" : "Simulated response",
      rows: [
        ["Vehicle", service.name], ["Route", mine ? "Up to you" : "Fictional trip"],
        ["Activity", "Based on hourly totals from Cambridge’s public 2025 calls. No actual incident."],
      ],
    };
    const d = detail(c), s = story(city, c), over = minute >= c.end, left = Math.round(c.end - minute);
    const waiting = c.trip.startsParked && minute < c.start;
    if (chosen.spots[1] && chosen.spots[1].n === null) { s.to = "Parks in a lot, garage or driveway"; s.done = "Parked in a lot, garage or driveway"; }
    return {
      status: mine ? `You're driving, ${Math.round(Math.abs(mine.speed) / 1.467)} mph${mine.speed < -0.5 ? " in reverse" : ""}` : waiting ? `Parked, leaves at ${clockText(c.start)}` : over ? (chosen.parked ? s.done : s.to) : chosen.speed < 1 ? "Stopped in traffic" : `Driving, about ${Math.max(5, Math.round(chosen.speed / 1.467 / 5) * 5)} mph`,
      rows: [
        ["Car", `${d.year} ${d.make} ${d.model}`], ["Color", d.color],
        ["Passengers", d.passengers ? `${d.passengers}, plus the driver` : "None, just the driver"],
        ["Origin", d.origin], ["Destination", d.destination],
        mine ? ["Trip", "Up to you"] : ["Trip", over ? s.done : `${s.miles.toFixed(1)} miles on this map, ${left > 1 ? `${left} minutes` : "under a minute"} to go`],
      ],
    };
  }

  // The curb illustration can stay on after the traffic clock is hidden.
  // Riders still meet visible fixed cars. Ignore the last hidden traffic frame.
  function contact(from, to, dt, options) {
    const active = group.visible ? shown : [];
    const fixed = options.bike && parked();
    if (!fixed?.length) return trafficContact(from, to, dt, active, options);
    const bodies = fixed.filter(o => Math.abs(to.x - o.x) <= 32 && Math.abs(to.y - o.y) <= 32)
      .map(o => ({ ...o, pose: parkedPose(o, terrain), parked: true }));
    return trafficContact(from, to, dt, active.concat(bodies), options);
  }

  const [x0, y0, x1, y1] = city.view;
  return {
    group, setTime, update, pick, card,
    // This layer shares the street data and models but has its own switch.
    parking: () => ({ ...parkingLayer(scene, city.streets, terrain, phone, { paintwork, shape, shading }), contact }),
    advance(seconds) {
      // Wrapping at midnight would clear the active route mid-ride.
      minute += seconds / 60;
      if (!aboard) minute %= 1440;
    },
    get day() { return day; },
    get seed() { return seed; },
    get minute() { return minute; },
    get moving() { return held; },
    get chosen() { return chosen; },
    get streetCars() { return shown; },
    set night(v) { material.userData.night.value = v; },
    choose(o) { chosen = o; },
    offers, ridden,
    board(o, seat) {
      aboard = o;
      seated = seat;
      if (o) chosen = o;
      else if (mine) { mine = null; struck.clear(); crowd.inTheWay.length = 0; }
    },
    takeOver, steer,
    contact,
    // Someone on a commute, as {x, y, size}, or null. The caller moves it, and cars behind it brake.
    yieldTo(o) {
      crowd.inTheWay.length = 0;
      if (o) crowd.inTheWay.push(o);
      traveler = o;
    },
    // Simulated bikes and cars make room for each other. Bikes are {x, y, size}.
    makeRoom(bikes) { crowd.bikes.splice(0, Infinity, ...bikes); },
    get bodies() {
      const bodies = shown.map((o) => ({ ...o.pose, size: o.size, parked: o.parked }));
      if (mine) bodies.unshift({ ...mine.pose, size: mine.size, kind: mine.kind, service: mine.car.service,
        parked: false, wheel: mine.wheel, previous: mine.previous });
      return bodies;
    },
    ended: () => !!chosen && !mine && minute >= chosen.car.end,
    // A selected car that has left the area is forgotten.
    settle() { if (chosen && !aboard && !shown.includes(chosen)) chosen = null; },
    covers: (x, y) => x > x0 - HOLD && x < x1 + HOLD && y > y0 - HOLD && y < y1 + HOLD,
    clock: () => clockText(minute),
  };
}
