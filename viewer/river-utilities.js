// Render the design as an inspection aid. Keep unreported depths null in
// the source. All dimensions are in the local L9 frame, in US survey feet.
import * as T from "three";
import { grid, local, c, s } from "./river-route.mjs";
import records from "../examples/river-pleasant/utilities.json" with { type: "json" };

export const layers = {
  electric: { label: "Lighting", title: "Lighting and beacons", color: 0xffa532, depth: 3 },
  legacy: { label: "Power ducts", title: "Preconstruction electrical", color: 0xc197ff, depth: 4 },
  water: { label: "Water", title: "Water main", color: 0x31baff, depth: 5.5 },
  sewer: { label: "Sewer", title: "Sanitary sewer", color: 0xff785e, depth: 9 },
  storm: { label: "Storm", title: "Storm drainage", color: 0x45e0a2, depth: 5 },
  gas: { label: "Gas", title: "Preconstruction gas", color: 0xffdf55, depth: 4.8 },
  telecom: { label: "Fiber / TV", title: "Preconstruction telecom", color: 0xff83e2, depth: 3.5 },
  signal: { label: "Fire alarm", title: "Earlier fire alarm duct", color: 0xe54862, depth: 3 },
  irrigation: { label: "Irrigation", title: "Planned irrigation", color: 0xadf566, depth: 2.4 },
  control: { label: "Control wire", title: "Inferred irrigation control", color: 0x78f7ff, depth: 2.85 },
  proposedGas: { label: "Proposed gas · Tubman Sq", title: "Proposed gas", color: 0xffbb8f, depth: 3.9 },
};
export const evidence = records;
const up = new T.Vector3(0, 1, 0);
const identity = new T.Quaternion();
const P = (u, v, d) => new T.Vector3(u, -d, v);
export function displayPoints(item) {
  const points = item.points || [item.point];
  // An unlabeled end of a lateral takes the neighboring known depth for display
  // only. An entire line without a profile uses the layer's diagram height.
  return points.map(([u, v, d], i) => {
    if (d != null) return [u, v, d];
    if (item.displayEndpoints?.[i]) return [u, v, item.displayEndpoints[i]];
    let best = Infinity,
      fallback = item.displayDepthFt ?? layers[item.layer].depth;
    points.forEach((p, j) => {
      if (p[2] != null && Math.abs(i - j) < best) {
        best = Math.abs(i - j);
        fallback = p[2];
      }
    });
    return [u, v, fallback];
  });
}
export function depthText(item) {
  const points = item.points || [item.point],
    known = points.map((p) => p[2]).filter(Number.isFinite);
  if (!known.length)
    return "Depth unknown · drawn at " + (item.displayDepthFt ?? layers[item.layer].depth) + " ft";
  if (item.layer === "gas" || item.layer === "legacy")
    return (
      (known.length === 1 ? "One test pit · " : "Test pits · ") + known.join(" and ") + " ft below grade"
    );
  const [min, max] = [Math.min(...known), Math.max(...known)].map((d) => d.toFixed(1));
  return (
    (known.length < points.length ? "Partial profile · " : "Approx. ") +
    (min === max ? min : min + "–" + max) +
    " ft below grade"
  );
}

function bed() {
  // A section box below grade. Light grid lines provide spatial scale while
  // walking under the road. Back sides remain open when viewed from outside.
  const group = new T.Group();
  const base = new T.Mesh(
    new T.BoxGeometry(940, 21, 302),
    new T.MeshBasicMaterial({ color: 0x122532, side: T.BackSide, fog: false }),
  );
  base.position.set(300, -10.68, 0);
  // Never draw a box ceiling, including when viewed from underneath.
  const indices = base.geometry.index;
  const keep = [];
  for (let i = 0; i < indices.count; i += 3)
    if (base.geometry.attributes.normal.getY(indices.getX(i)) !== 1)
      keep.push(indices.getX(i), indices.getX(i + 1), indices.getX(i + 2));
  base.geometry.clearGroups();
  base.geometry.setIndex(keep);
  group.add(base);
  const lines = [],
    colors = [];
  const line = (x, y, depth, X, Y, D, color) => {
    lines.push(x, -depth, y, X, -D, Y);
    const v = new T.Color(color);
    colors.push(v.r, v.g, v.b, v.r, v.g, v.b);
  };
  for (let u = -165; u <= 765; u += 5) line(u, -150, 21.12, u, 150, 21.12, u % 25 ? 0x213847 : 0x355364);
  for (let v = -150; v <= 150; v += 5) line(-166, v, 21.12, 766, v, 21.12, v % 25 ? 0x213847 : 0x355364);
  for (const v of [-150.8, 150.8]) {
    for (let h = 0; h < 21; h += 1) line(-169, v, h, 769, v, h, h % 5 ? 0x193140 : 0x315265);
    for (let u = -165; u < 770; u += 10) line(u, v, 0, u, v, 21, 0x233943);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  group.add(new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, fog: false })));
  return group;
}

// Pipe barrels, coupling collars, elbows, service risers and chambers share
// one set of instanced geometries per network. Instances retain source IDs.
export function makeUnderground(data = records) {
  const root = new T.Group(),
    groups = {},
    meshes = [],
    byId = new Map();
  const [x, y] = grid(0, 0);
  root.position.set(x, 0, -y);
  root.rotation.y = Math.atan2(s, c);
  root.name = "River • underground study";
  root.add(bed());
  const shapes = {
    round: new T.CylinderGeometry(1, 1, 1, 18),
    ball: new T.SphereGeometry(1, 14, 9),
    box: new T.BoxGeometry(),
  };
  for (const [key, category] of Object.entries(layers)) {
    const sub = new T.Group();
    sub.name = category.title;
    root.add(sub);
    groups[key] = sub;
    const tint = new T.Color(category.color),
      ink = new T.Color(0x1a3344);
    const light = tint.clone().lerp(new T.Color(0xffffff), 0.42);
    const steel = tint.clone().lerp(ink, 0.69);
    const batch = { round: [], ball: [], box: [], planLine: [], planNode: [] };
    const material = new T.MeshPhongMaterial({
      shininess: 38,
      specular: 0x9faeaf,
      fog: false,
      emissive: tint.clone().multiplyScalar(0.092),
    });
    const flat = new T.MeshBasicMaterial({ fog: false });
    for (const item of data.filter((r) => r.layer === key)) {
      byId.set(item.id, item);
      const add = (shape, pos, rot, a, b, d, col = tint) => {
        batch[shape].push([new T.Matrix4().compose(pos, rot, new T.Vector3(a, b, d)), col, item]);
      };
      const block = (u, v, d, w, l, h, col) => add("box", P(u, v, d), identity, w, h, l, col);
      function barrel(a, b, r, col, shape = "round") {
        const delta = b.clone().sub(a),
          len = delta.length();
        if (len < 0.0001) return;
        add(
          shape,
          a.clone().lerp(b, 0.5),
          new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
          r,
          len,
          r,
          col,
        );
      }
      const pts = displayPoints(item);
      if (item.points) {
        const center = pts.map((p) => P(...p));
        // Use one slightly heavier stroke per run for the small-scale plan.
        for (let i = 1; i < center.length; i++) barrel(center[i - 1], center[i], 0.85, tint, "planLine");
        // Draw individual ducts when a bank count is documented. Their
        // arrangement in section is illustrative. Rotate with the route.
        const count = item.ductCount || 1,
          cols = Math.ceil(Math.sqrt(count)),
          rows = Math.ceil(count / cols);
        const minimum = ["water", "sewer", "storm"].includes(key) ? 0.35 : 0.12;
        const radius = Math.max(minimum, (item.diameterInches || 3) / 24);
        const spacing = radius * 2.55;
        for (let n = 0; n < count; n++) {
          const offset = ((n % cols) - (cols - 1) / 2) * spacing;
          const height = (Math.floor(n / cols) - (rows - 1) / 2) * spacing;
          const q = center.map((p, i) => {
            const normal = (center[i + 1] || p)
              .clone()
              .sub(center[i - 1] || p)
              .cross(up)
              .normalize();
            return p.clone().addScaledVector(normal, offset).addScaledVector(up, height);
          });
          for (let i = 1; i < q.length; i++) {
            const start = q[i - 1],
              end = q[i],
              len = start.distanceTo(end);
            barrel(start, end, radius, tint);
            const sleeve = (t, w, r, col) =>
              barrel(start.clone().lerp(end, (t - w) / len), start.clone().lerp(end, (t + w) / len), r, col);
            // Decorative couplings make the direction of each pipe legible.
            for (let t = 5; t < len - 1; t += count > 1 ? 30 : 20) {
              sleeve(t, 0.26, radius * 1.15, steel);
              sleeve(t - 0.19, 0.044, radius * 1.17, light);
              sleeve(t + 0.19, 0.044, radius * 1.17, light);
            }
            if (i < q.length - 1) add("ball", end, identity, radius * 1.03, radius * 1.03, radius * 1.03);
          }
        }
        continue;
      }
      const [u, v, d] = pts[0];
      add("planNode", P(u, v, 1), identity, 2.25, 1.5, 2.25, light);
      const shaft = (a, b, r, col) => barrel(P(u, v, a), P(u, v, b), r, col);
      const kind = item.kind || "";
      if (kind === "cap") {
        // The drawing explicitly ends these stubs below grade. No riser.
        const r = item.diameterInches / 24;
        add("ball", P(u, v, d), identity, r * 1.09, r * 1.09, r * 1.09, steel);
        shaft(d - r * 0.55, d + r * 0.55, r * 0.98, tint);
      } else if (key === "electric" || kind === "handhole" || kind === "irrigationBox") {
        if (kind === "light" || kind === "pole") {
          shaft(0.1, d, 0.17, tint);
          shaft(0.1, 0.96, 0.43, steel);
          shaft(0.1, 0.21, 0.46, light);
        } else {
          block(u, v, (d + 0.09) / 2, 2.05, 1.48, d - 0.09, steel);
          for (const depth of [0.19, d - 0.19]) block(u, v, depth, 2.17, 1.58, 0.22, tint);
          block(u, v, 0.065, 1.72, 1.18, 0.07, ink);
          for (const offset of [-0.51, 0, 0.51]) block(u + offset, v, 0.042, 0.05, 0.95, 0.055, light);
        }
      } else if (key === "water") {
        shaft(0.12, d, 0.16, steel);
        shaft(0.04, 0.36, 0.42, tint);
        shaft(d - 1.25, d, 0.32, tint);
        shaft(d - 1.28, d - 1.13, 0.43, light);
        add("ball", P(u, v, d), identity, 0.72, 0.8, 0.72, tint);
      } else if (/basin|inlet|grate/i.test(kind)) {
        block(u, v, (d + 0.08) / 2, 2.68, 1.88, d - 0.08, steel);
        block(u, v, d - 0.18, 2.79, 2, 0.29, tint);
        block(u, v, 0.22, 2.87, 2.03, 0.35, tint);
        for (let n = -5; n <= 5; n++) block(u + n * 0.233, v, 0.067, 0.122, 1.82, 0.12, ink);
      } else {
        const r = key === "sewer" ? 1.6 : 1.78;
        shaft(0.06, 1.05, 1.03, steel);
        shaft(0.035, 0.17, 1.14, tint);
        shaft(0.78, d, r, steel);
        shaft(0.84, 1.12, r * 1.025, tint);
        shaft(d - 0.27, d, r * 1.04, tint);
        for (let z = 1.65; z < d - 0.55; z += 1.75) shaft(z, z + 0.058, r * 1.01, light);
        shaft(0.015, 0.032, 0.86, ink);
      }
    }
    for (const [shape, rows] of Object.entries(batch)) {
      if (!rows.length) continue;
      const plan = shape.startsWith("plan");
      const geo = plan ? (shape === "planNode" ? shapes.ball : shapes.round) : shapes[shape];
      const mesh = new T.InstancedMesh(geo, plan ? flat : material, rows.length);
      mesh.userData.plan = plan;
      mesh.visible = !plan;
      mesh.name = category.title + " • " + shape;
      mesh.userData.items = rows.map((r) => r[2]);
      mesh.userData.colors = rows.map((r) => r[1]);
      rows.forEach(([m, col], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col);
      });
      sub.add(mesh);
      meshes.push(mesh);
    }
  }
  const marker = new T.Mesh(
    new T.SphereGeometry(2, 16, 12),
    new T.MeshBasicMaterial({ color: 0xfff3c8, depthTest: false, fog: false }),
  );
  marker.visible = false;
  marker.renderOrder = 20;
  root.add(marker);
  const ring = new T.Mesh(
    new T.RingGeometry(4, 5.25, 36),
    new T.MeshBasicMaterial({ color: 0xfff3c8, side: T.DoubleSide, depthTest: false, fog: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 20;
  marker.add(ring);
  function select(active) {
    const white = new T.Color(0xffffff);
    for (const m of meshes) {
      m.userData.items.forEach((r, i) => m.setColorAt(i, r === active ? white : m.userData.colors[i]));
      m.instanceColor.needsUpdate = true;
    }
  }
  function pick(ray) {
    for (const hit of ray.intersectObjects(
      meshes.filter((m) => m.visible && m.parent.visible),
      false,
    )) {
      const item = hit.object.userData.items[hit.instanceId];
      if (item) return item;
    }
    return null;
  }
  function track(point, overview) {
    for (const m of meshes) m.visible = overview === m.userData.plan;
    marker.visible = overview;
    if (overview) marker.position.copy(P(...local(point.x, point.y), -0.7));
  }
  return { root, groups, meshes, byId, track, pick, select };
}
