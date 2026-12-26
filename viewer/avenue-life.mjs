// Only for the illustrative street layer. This snapshot does not modify the
// navigation graph, camera, parking inventory or live transportation feeds.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";
import { drawFurniture } from "./furniture.js";
import avenue from "../walk/avenue-life.json" with { type: "json" };
import { station } from "./avenue-subway.mjs";

const actors = new Map();
function portrait(kind, id) {
  // Keep only a small set of CPU templates. Release the original actor and
  // material normally, and give the merged mesh to the block's disposer.
  const variant = id % (kind === "car" ? 11 : 23);
  const key = kind + variant;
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
    cars: near(avenue.cars, mobile ? 345 : 455, mobile ? 5 : 10),
  };
}

function snapshot(group, figures) {
  const bodies = [],
    contacts = [];
  const up = new T.Vector3(0, 1, 0);
  for (const [kind, items] of [
    ["ped", figures.people],
    ["car", figures.cars],
  ]) {
    const walker = kind === "ped";
    for (const { a, b, bearing, id, step = 0.39 } of items) {
      const heading = bearing - Math.PI / 2;
      const body = portrait(kind, id).clone();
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

export function avenueLife(group, streets, x, y, mats, mobile = false) {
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
  snapshot(group, figures);
  station(group, x, y, mobile);
}
