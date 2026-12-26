import traffic from "../walk/parkway-traffic.json" with { type: "json" };
// Only for the illustrative street layer. This snapshot does not modify the
// navigation graph, camera, parking inventory or live transportation feeds.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";
import { streetFigure } from "./streetside-figure.mjs";
import { drawFurniture } from "./furniture.js";
import avenue from "../walk/avenue-life.json" with { type: "json" };
import { finishNow } from "./slices.mjs";
import { station } from "./avenue-subway.mjs";

const actors = new Map();
function portrait(kind, id, detail) {
  // Keep only a small set of CPU templates. Release the original actor and
  // material normally, and give the merged mesh to the block's disposer.
  const variant = id % (kind === "car" ? 11 : 41);
  const key = kind + variant + detail;
  if (kind === "ped" && !actors.has(key)) {
    const { geometry, scale } = streetFigure("stand", variant, detail);
    actors.set(key, geometry.scale(scale, scale, scale));
  }
  if (!actors.has(key)) {
    const actor = createActor(kind, variant + 113);
    poseActor(actor, 0, 0, 0, (variant * 0.382 + 0.09) % 1);
    actor.updateMatrix();
    const geometry = actor.children[0].geometry.clone().applyMatrix4(actor.matrix);
    actors.set(key, geometry);
    disposeActor(actor);
  }
  return actors.get(key);
}

export function selectFigures(x, y, mobile = false) {
  const near = (points, maxDistance, count) =>
    points
      .map(([a, b, bearing, key], i) => ({
        a,
        b,
        bearing,
        id: key ?? i,
        range: Math.hypot(x - a, y - b),
      }))
      .filter((p) => p.range < maxDistance)
      .sort((a, b) => a.range - b.range)
      .slice(0, count);
  return {
    people: near(avenue.people, mobile ? 260 : 385, mobile ? 18 : 44),
    cars: near(avenue.cars.filter((car) => !traffic.omit.includes(car[3])), mobile ? 345 : 455, mobile ? 5 : 10),
  };
}

function* snapshot(group, figures, mobile) {
  const bodies = [],
    contacts = [];
  const up = new T.Vector3(0, 1, 0);
  for (const [kind, items] of [
    ["ped", figures.people],
    ["car", figures.cars],
  ]) {
    const walker = kind === "ped";
    for (const { a, b, bearing, id, range = 0, step = 0.39 } of items) {
      // The paired sidewalk samples describe companions. Let them look
      // toward one another, while solo figures watch the street or wait.
      const friend = walker && items.find((p) => p.id !== id && (p.a - a) ** 2 + (p.b - b) ** 2 < 4.1 ** 2);
      const angle = friend ? Math.atan2(friend.b - b, friend.a - a) + 0.17 : bearing;
      const heading = angle - Math.PI / 2;
      if (bodies.length && bodies.length % 4 === 0) yield;
      const body = portrait(kind, id, walker && range < (mobile ? 50 : 87)).clone();
      body.rotateY(heading);
      body.translate(a, walker ? step : 0, -b);
      bodies.push(body);
      const scale = walker ? new T.Vector3(2.9, 1, 4.2) : new T.Vector3(8.9, 1, 18.8);
      contacts.push(
        new T.Matrix4().compose(
          new T.Vector3(a, walker ? step + 0.032 : 0.049, -b),
          new T.Quaternion().setFromAxisAngle(up, heading),
          scale,
        ),
      );
    }
  }
  if (!bodies.length) return;
  yield;
  const mesh = new T.Mesh(
    mergeGeometries(bodies),
    new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );
  mesh.name = "Mass Ave · illustrative pedestrians and parked cars";
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  for (const g of bodies) g.dispose();

  // Soft contact under feet and tires remains when phones drop cast shadows.
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 point;
        void main() {
          point = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0);
        }`,
      fragmentShader: `varying vec2 point;
        void main() {
          vec2 p = abs(point);
          float falloff = 1.0 - smoothstep(.03,1.,dot(p*p,p*p));
          gl_FragColor = vec4(.025, .037, .061, .38*falloff);
        }`,
    }),
    contacts.length,
  );
  contacts.forEach((matrix, i) => shadows.setMatrixAt(i, matrix));
  shadows.name = "Mass Ave · contact shade";
  group.add(shadows);
}

// Short overhead spans in North Cambridge. Infer a run only between
// consecutive timber poles on the same side with matching crossarms.
// No inference about electrification, service, trolley lines or ownership.
export function poleSpans(group, poles, name = "Mass Ave") {
  const coordinates = [];
  for (const [, a, b, , , angle] of poles) {
    const u = Math.cos(angle),
      v = Math.sin(angle);
    let next,
      distance = 146;
    for (const [, c, d, , , other] of poles) {
      const dx = (c - a) / 10,
        dy = (d - b) / 10;
      const len = Math.hypot(dx, dy);
      if (
        len < 35 ||
        len >= distance ||
        dy >= 0 ||
        Math.abs(dx * v - dy * u) > 10 ||
        Math.abs(Math.cos(angle - other)) < 0.97
      )
        continue;
      next = [c, d, other];
      distance = len;
    }
    if (!next) continue;
    const [c, d, other] = next;
    const face = Math.sign(Math.cos(angle - other));
    for (const offset of [-2.8, 2.8, 0]) {
      const x0 = a / 10 - offset * v,
        z0 = -b / 10 - offset * u;
      const x1 = c / 10 - offset * Math.sin(other) * face,
        z1 = -d / 10 - offset * Math.cos(other) * face;
      const height = offset ? 29.68 : 24.08;
      const sag = distance * (offset ? .058 : .097);
      const point = (t) => [x0+(x1-x0)*t, height - sag*t*(1-t), z0+(z1-z0)*t];
      for (let i = 0; i < 6; i++) coordinates.push(...point(i / 6), ...point((i + 1) / 6));
    }
  }
  if (!coordinates.length) return;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(coordinates, 3));
  const cables = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({ color: 0x38342f, transparent: true, opacity: 0.68 }),
  );
  cables.name = name + " · illustrative spans on mapped poles";
  group.add(cables);
}

export function avenueLife(...args) {
  return finishNow(avenueLifeSteps(...args));
}

export function* avenueLifeSteps(group, streets, x, y, mats, mobile = false, square = false) {
  // The source features already include the avenue bearing and support
  // points. Skip allocations when looking at a different part of Cambridge.
  const nearby = avenue.fixtures.filter(([kind, a, b]) => {
    const d2 = (a / 10 - x) ** 2 + (b / 10 - y) ** 2;
    const limit = kind === "signal" ? (mobile ? 390 : 610) : mobile ? 260 : 420;
    return d2 < limit * limit;
  });
  group.userData.avenueFixtures = nearby;
  if (!nearby.length) return;
  drawFurniture(group, nearby, x, y, mats, { avenue: true, mobile, main: "green", other: "red" });
  yield;
  const figures = selectFigures(x, y, mobile);
  if (Math.hypot(x - 5062, y + 6849) < (mobile ? 236 : 360)) {
    // Small illustrative groups on opposite sides of the center stair rail.
    for (const [offset, stair, bearing, id] of [
      [-23, 6, 1.9, 16],
      [-20, 6, 4.9, 21],
      [12, 12, 0.4, 7],
      [17, 2, 3.51, 3],
      [26, 17, 3.52, 8],
      [-9, 0, 0.33, 9],
    ]) {
      const along = 40.375 + offset,
        out = 9.2 + ((stair + 0.5) * 18.5) / 18;
      figures.people.push({
        a: 5059.35 + 0.414 * along - 0.91 * out,
        b: -6807.56 - 0.91 * along - 0.414 * out,
        step: 10.6 * (1 - stair / 18) + 0.02,
        bearing,
        id,
      });
    }
  }
  yield* snapshot(group, figures, mobile);
  yield;
  station(group, x, y, mobile, square);
}
