// Decorative only. The clipped municipal lines, observation dates, and
// estimated section profiles are described in walk/memorial-fences.md.
import * as T from "three";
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
