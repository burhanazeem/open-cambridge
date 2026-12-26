// Only for the illustrative street layer. This snapshot does not modify the
// navigation graph, camera, parking inventory or live transportation feeds.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createActor, poseActor, disposeActor } from "./vehicles.js";
import { drawFurniture } from "./furniture.js";
import avenue from "../walk/avenue-life.json" with { type: "json" };
import stationSurvey from "../data/central-transit.json" with { type: "json" };
const { headhouses } = stationSurvey;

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
    for (const { a, b, bearing, id } of items) {
      const heading = bearing - Math.PI / 2;
      const body = portrait(kind, id).clone();
      body.rotateY(heading);
      body.translate(a, walker ? 0.39 : 0, -b);
      bodies.push(body);
      const scale = walker ? new T.Vector3(2.9, 1, 4.2) : new T.Vector3(8.9, 1, 18.8);
      contacts.push(
        new T.Matrix4().compose(
          new T.Vector3(a, walker ? 0.422 : 0.049, -b),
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

// Width and length follow the City's stair outlines. Metalwork, opening
// direction and station signs are interpretations, with no excavation or
// inferred underground connection. Avoid the changed Carl Barron shelters.
function station(group, x, y) {
  const frames = [];
  const dark = 0x323e42,
    steel = 0x899794;
  let map, disc;
  const up = new T.Vector3(0, 1, 0);
  for (const {
    center: [a, b],
    ring,
    objectid,
  } of headhouses) {
    if (Math.hypot(x - a, y - b) > 370 || objectid === 8) continue;
    let longest = 0,
      angle = 0;
    for (let i = 1; i < ring.length; i++) {
      const dx = ring[i][0] - ring[i - 1][0],
        dy = ring[i][1] - ring[i - 1][1];
      const len = Math.hypot(dx, dy);
      if (len > longest) {
        longest = len;
        angle = Math.atan2(dy, dx);
      }
    }
    if (Math.cos(angle) < 0) angle += Math.PI;
    const u = Math.cos(angle),
      v = Math.sin(angle);
    const extent = (dx, dy) => {
      const proj = ring.map(([px, py]) => (px - a) * dx + (py - b) * dy);
      return (Math.max(...proj) - Math.min(...proj)) / 2;
    };
    const w = extent(-v, u) - 0.2,
      l = extent(u, v) - 0.2;
    const location = (t, h, s) => new T.Vector3(a + t * u - s * v, 0.39 + h, -b - t * v - s * u);
    const rotation = new T.Quaternion().setFromAxisAngle(up, angle);
    const box = (t, h, s, length, height, depth, color) =>
      frames.push([
        new T.Matrix4().compose(location(t, h, s), rotation, new T.Vector3(length, height, depth)),
        color,
      ]);
    box(0, 0.04, 0, 2 * l, 0.08, 2 * w, 0x1d2528);
    for (const sign of [-1, 1]) {
      for (const h of [0.5, 3.3]) box(0, h, sign * w, 2 * l, 0.16, 0.15, dark);
      const n = Math.ceil((2 * l) / 0.66);
      for (let i = 0; i <= n; i++) box(-l + (2 * l * i) / n, 1.72, sign * w, 0.062, 3.26, 0.062, steel);
      box(l, 3.15, sign * w, 0.18, 6.3, 0.16, dark);
    }
    box(l, 5.55, 0, 0.14, 1.6, 2 * w, dark);
    if (typeof document === "undefined") continue;
    if (!map) {
      const tile = document.createElement("canvas");
      tile.width = 512;
      tile.height = 128;
      const c = tile.getContext("2d");
      c.fillStyle = "#c82936";
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = "bold 85px Arial";
      c.fillText("Central", 256, 92, 487);
      const texture = new T.CanvasTexture(tile);
      texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = 4;
      map = new T.MeshLambertMaterial({ map: texture });
      const roundel = document.createElement("canvas");
      roundel.width = roundel.height = 192;
      const ink = roundel.getContext("2d");
      ink.fillStyle = "#161d1f";
      ink.fillRect(0, 0, 192, 192);
      ink.beginPath();
      ink.arc(96, 96, 83, 0, 2 * Math.PI);
      ink.fillStyle = "#fffefa";
      ink.fill();
      ink.fillStyle = "#161d1f";
      ink.fillRect(43, 47, 106, 23);
      ink.fillRect(84, 56, 24, 94);
      const coat = new T.CanvasTexture(roundel);
      coat.colorSpace = T.SRGBColorSpace;
      disc = new T.MeshLambertMaterial({ map: coat, side: T.DoubleSide });
    }
    if (objectid === 9 || objectid === 6) {
      box(l, 9.7, -w, 0.29, 7.8, 0.26, dark);
      const marker = new T.Mesh(new T.CircleGeometry(1.67, 24), disc);
      marker.position.copy(location(l + 0.16, 13.62, -w));
      marker.rotation.y = angle + Math.PI / 2;
      marker.name = "Central · illustrated T marker";
      group.add(marker);
    }
    for (const sign of [-1, 1]) {
      const label = new T.Mesh(new T.PlaneGeometry(2 * w - 0.19, 1.47), map);
      label.position.copy(location(l + 0.09 * sign, 5.55, 0));
      label.rotation.y = angle + (sign * Math.PI) / 2;
      label.name = "Central · illustrative station sign";
      group.add(label);
    }
  }
  if (!frames.length) return;
  const rails = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), frames.length);
  frames.forEach(([m, col], i) => {
    rails.setMatrixAt(i, m);
    rails.setColorAt(i, new T.Color(col));
  });
  rails.castShadow = rails.receiveShadow = true;
  rails.name = "Central · entrance interpretation";
  group.add(rails);
}

// Short overhead spans in North Cambridge. Infer a run only between
// consecutive timber poles on the same side with matching crossarms.
// No inference about electrification, service, trolley lines or ownership.
function spans(group, poles) {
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
    for (const offset of [-2.8, 2.8]) {
      const x0 = a / 10 - offset * v,
        z0 = -b / 10 - offset * u;
      const x1 = c / 10 - offset * Math.sin(other) * face,
        z1 = -d / 10 - offset * Math.cos(other) * face;
      const point = (t) => [x0 + (x1 - x0) * t, 29.68 - distance * 0.058 * t * (1 - t), z0 + (z1 - z0) * t];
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
  cables.name = "Mass Ave · illustrative spans on mapped poles";
  group.add(cables);
}

export function avenueLife(group, streets, x, y, mats, mobile = false) {
  // The source features already include the avenue bearing and support
  // points. Skip allocations when looking at a different part of Cambridge.
  const nearby = avenue.fixtures.filter(([kind, a, b]) => {
    const d2 = (a / 10 - x) ** 2 + (b / 10 - y) ** 2;
    const limit = kind === "signal" ? (mobile ? 390 : 610) : mobile ? 260 : 420;
    return d2 < limit * limit;
  });
  if (!nearby.length) return;
  drawFurniture(group, nearby, x, y, mats, { avenue: true, mobile, main: "green", other: "red" });
  snapshot(group, selectFigures(x, y, mobile));
  if (y > 4350)
    spans(
      group,
      nearby.filter(([k, a]) => k === "pole" && a < -29000),
    );
  station(group, x, y);
}
