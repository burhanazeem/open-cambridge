import * as T from "three";

// Locations are mapped. Dimensions, orientations, signals and equipment are illustrative.
const junctions = {
  149: [3531.8, -2085.4, 0.461, 0.887, "Prospect St"],
  145: [4287.7, -2914.7, 0.385, 0.923, "Columbia St"],
  141: [4668.6, -3332.6, 0.265, 0.964, "Windsor St"],
};
const ham = [0.674, -0.739];
const up = new T.Vector3(0, 1, 0);
const pos = (x, y, h) => new T.Vector3(x, h, -y);
const yaw = (a) => new T.Quaternion().setFromAxisAngle(up, a);
const steel = 0x919997,
  iron = 0x38433e,
  dark = 0x202526,
  yellow = 0xebb83a;
const aspects = ["red", "yellow", "green"];
const luminous = [0xff3823, 0xffc50a, 0x12ff98],
  dim = [0x451d1b, 0x493617, 0x0d3731];

export function drawFurniture(group, objects, x, y, mats, state = {}) {
  const batches = { fittings: [], tubes: [], caps: [], tires: [], lenses: [] };
  const signs = new Map(),
    supports = new Set();
  const add = (kind, p, q, a, b, c, col) => {
    const matrix = new T.Matrix4().compose(p, q, new T.Vector3(a, b, c));
    batches[kind].push([matrix, col]);
  };
  const box = (p, a, b, c, rot, color) => add("fittings", p, yaw(rot), a, b, c, color);
  function rod(a, b, w, color) {
    const d = b.clone().sub(a),
      len = d.length();
    if (len < 0.001) return;
    add(
      "tubes",
      a.clone().lerp(b, 0.5),
      new T.Quaternion().setFromUnitVectors(up, d.normalize()),
      w,
      len,
      w,
      color,
    );
  }
  const ball = (p, a, b, c, col) => add("caps", p, yaw(0), a, b, c, col);
  function sign(name, p, rot) {
    if (typeof document === "undefined") return;
    if (!signs.has(name)) {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 96;
      const c = canvas.getContext("2d");
      c.fillStyle = "#155642";
      c.fillRect(0, 0, 512, 96);
      c.strokeStyle = "#f5f5e8";
      c.lineWidth = 3;
      c.strokeRect(4, 4, 504, 88);
      c.fillStyle = "#fffdf5";
      c.font = "bold 69px Arial, sans-serif";
      c.textAlign = "center";
      c.fillText(name, 256, 72, 480);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      signs.set(name, new T.MeshLambertMaterial({ map }));
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(6.4, 1.2), signs.get(name));
    mesh.position.copy(p);
    mesh.rotation.y = rot;
    mesh.name = "Illustrative street name";
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (const [kind, tx, ty, detail, id, axis] of objects || []) {
    let X = tx / 10,
      Y = ty / 10;
    const dist = Math.hypot(X - x, Y - y);
    if (dist > (kind === "signal" ? 670 : 430) || kind === "metered") continue;
    let [u, v] = axis == null ? ham : [Math.cos(axis), Math.sin(axis)];
    let name;
    let facing = false;
    if (kind === "signal") {
      if (state.avenue) {
        // The avenue bends, so each signal has its own local bearing.
        u = Math.cos(detail[3]);
        v = Math.sin(detail[3]);
        facing = !!detail[4];
        // 215 is the Lobby 7 pedestrian crossing, with no side street.
        name = detail[0] === 215 ? "" : facing ? detail[5] : "Mass Ave";
      } else {
        const j = junctions[detail[0]];
        if (!j) continue;
        const [a, b, q, r] = j;
        const along = (X - a) * u + (Y - b) * v,
          across = (X - a) * q + (Y - b) * r;
        facing = Math.abs(along) > Math.abs(across);
        if (!facing) {
          u = q;
          v = r;
        }
        if ((facing ? along : across) > 0) {
          u = -u;
          v = -v;
        }
        name = facing ? j[4] : "Hampshire St";
      }
      X = detail[1] / 10;
      Y = detail[2] / 10;
    } else if (kind === "ramp") {
      // Detailed Walk draws fitted plates with the pavement. Keep the
      // original markers in the stand-alone studies and fixture view.
      if (mats.fittedStreet || !detail) continue;
      X = detail[0] / 10;
      Y = detail[1] / 10;
      u = Math.cos(detail[2]);
      v = Math.sin(detail[2]);
    } else if (kind === "bench" && Math.hypot(...detail) > 1) {
      [u, v] = detail.map((n) => n / Math.hypot(...detail));
    }
    const rot = Math.atan2(v, u),
      face = rot + Math.PI / 2;
    const P = (a, b, h) => pos(X + u * a - v * b, Y + v * a + u * b, h);
    const post = (a, b, h1, h2, w, c) => rod(P(a, b, h1), P(a, b, h2), w, c);
    if (kind === "signal") {
      const dx = tx / 10 - X,
        dy = ty / 10 - Y;
      const reach = dx * u + dy * v,
        end = dy * u - dx * v;
      const key = detail[1] + "/" + detail[2];
      const shared = supports.has(key);
      supports.add(key);
      if (!shared) {
        post(0, 0, 0.01, 0.8, 1.28, 0x989489);
        post(0, 0, 0.75, 1.55, 1, iron);
        post(0, 0, 1.4, 20.75, 0.51, iron);
        for (const h of [1.58, 8.2, 18.8, 19.7, 20.65]) post(0, 0, h, h + 0.16, 0.67, 0x4b5751);
        ball(P(0, 0, 20.85), 0.54, 0.35, 0.54, iron);
      }
      rod(P(0, 0, 19.25), P(reach, end, 19.7), 0.32, iron);
      rod(P(0, 0, 17.5), P(reach * 0.37, end * 0.37, 19.4), 0.19, iron);
      const head = (d, lateral, h) => {
        const Q = (a, b, h) => P(a + d, b, h);
        rod(Q(0, lateral, h + 1.3), Q(0.44, lateral, h + 1.3), 0.18, iron);
        box(Q(0.32, lateral, h), 1.84, 4.56, 0.12, face, state.avenue ? iron : yellow);
        if (state.avenue && dist < 200) {
          // Rear tie rail, cast lamp backs and clamp hardware. In a
          // street-level view the back of the nearest head fills the sky.
          for (const z of [h - 1.28, h, h + 1.28]) {
            box(Q(.13, lateral, z), 1.21, 1.19, .29, face, 0x293332);
            rod(Q(.05,lateral,z),Q(-.085,lateral,z),.96,0x343f40);
            rod(Q(-.085,lateral,z),Q(-.14,lateral,z),.51,0x293131);
          }
          rod(Q(-.22,lateral,h-1.74),Q(-.22,lateral,h+1.74),.145,0x495753);
          for (const sign of [-1,1]) {
            const z = h+sign*1.69;
            box(Q(-.13,lateral,z),.41,.17,.37,face,0x56615c);
            box(Q(-.32,lateral,z),.19,.19,.05,face,steel);
            box(Q(.249,lateral+sign*.857,h),.06,4.5,.024,face,0x59625b);
          }
        }
        box(Q(0.41, lateral, h), 1.68, 4.38, 0.13, face, 0x171b1c);
        box(Q(0.68, lateral, h), 1.28, 3.95, 0.58, face, iron);
        for (let i = 0; i < 3; i++) {
          const level = h + (1 - i) * 1.27;
          rod(Q(0.9, lateral, level), Q(1.1, lateral, level), 1.1, dark);
          if (state.avenue && dist < 180) {
            const axis = new T.Vector3(u,0,-v);
            for (let i=-3; i<=3; i++) {
              const a = i * Math.PI/7;
              const q = yaw(face).premultiply(new T.Quaternion().setFromAxisAngle(axis,a));
              add("fittings",Q(1.33,lateral+.54*Math.sin(a),level+.54*Math.cos(a)),
                q,.271,.049,.84-.32*Math.abs(Math.sin(a)),0x151e1d);
            }
          } else {
            box(Q(1.32, lateral, level + 0.52), 1.15, 0.07, 0.72, face, dark);
            for (const d of [-1, 1])
              box(Q(1.22, lateral + d * 0.54, level + 0.24), 0.06, 0.49, 0.55, face, dark);
          }
          add("lenses", Q(1.11, lateral, level), yaw(face), 0.94, 0.94, 0.13, [facing, i]);
        }
      };
      head(reach, end, 18.4);
      if (shared) continue;
      if (dist < 390) head(0, 0, 12.2);
      const side = Math.sign(end);
      box(P(0.38, 0, 7.6), 1.53, 1.55, 0.78, face, yellow);
      box(P(0.8, 0, 7.6), 1.36, 1.35, 0.11, face, dark);
      if (state.avenue && dist < 180 && state.main === "green") {
        box(P(1.02,0,8.29),1.52,.079,.54,face,iron);
        // Illustrative static crosswalk icons follow the fixed avenue lights.
        const line = (x,y,a,b,c,w=.092) => rod(P(.90,x,7.6+y),P(.90,a,7.6+b),w,c);
        if (facing) {
          const white=0xfff7dd;
          ball(P(.91,.063,7.98),.17,.18,.17,white);
          line(.01,.24,-.055,-.045,white,.158);
          line(.01,.195,-.18,.132,white);
          line(-.18,.132,-.245,.012,white);
          line(.01,.195,.24,.018,white);
          line(-.055,-.045,-.23,-.39,white,.118);
          line(-.055,-.045,.204,-.39,white,.118);
        } else {
          const orange=0xff5e17;
          box(P(.90,0,7.47),.484,.46,.067,face,orange);
          for (let j=0;j<4;j++) line((j-1.5)*.125,.06,(j-1.5)*.125,.42-Math.abs(j-2)*.052,orange,.10);
          line(-.172,-.098,-.37,.14,orange,.113);
        }
      }
      // Unlit pushbutton housing below the pedestrian display.
      box(P(0.28, 0, 4.1), 0.62, 1.12, 0.24, face, yellow);
      rod(P(0.4, 0, 3.91), P(0.5, 0, 3.91), 0.37, steel);
      if (!name) continue;
      if (dist < 480 && Math.abs(end) > 8.3) {
        const s = side * 3.8,
          a = (reach * s) / end;
        rod(P(a, s, 19.5), P(a, s, 18.88), 0.11, iron);
        box(P(a, s, 18.58), 6.46, 1.27, 0.09, face, iron);
        sign(name, P(a + 0.06, s, 18.58), face);
      } else if (dist < 480) {
        box(P(0.29, 0, 15.73), 6.46, 1.27, 0.09, face, iron);
        sign(name, P(0.35, 0, 15.73), face);
      }
    } else if (kind === "hydrant") {
      post(0, 0, 0.05, 0.66, 0.96, dark);
      post(0, 0, 0.54, 2.78, 0.75, 0xb92f21);
      for (const h of [0.64, 2.58, 2.77]) post(0, 0, h, h + 0.09, 0.99, 0x92281e);
      ball(P(0, 0, 2.84), 0.94, 0.67, 0.94, 0xe1ac37);
      post(0, 0, 3.1, 3.32, 0.19, steel);
      for (const d of [-1, 1]) {
        rod(P(0, 0, 2.03), P(0, d * 0.6, 2.03), 0.34, 0xa72821);
        rod(P(0, d * 0.55, 2.03), P(0, d * 0.69, 2.03), 0.42, 0xd39d31);
      }
      rod(P(0, 0, 1.73), P(0.61, 0, 1.73), 0.49, 0xe7b646);
      rod(P(0.6, 0, 1.73), P(0.74, 0, 1.73), 0.19, steel);
    } else if (kind === "grate") {
      box(P(0, 0, 0.014), 2.15, 0.04, 1.49, rot, dark);
      for (let k = -5; k <= 5; k++) box(P(k * 0.191, 0, 0.04), 0.085, 0.02, 1.4, rot, 0x62645f);
      box(P(0, 0, 0.046), 2.12, 0.02, 0.1, rot, 0x62645f);
    } else if (kind === "ramp") {
      box(P(0, 0, 0.4), 3.3, 0.052, 1.68, rot, 0xb68a49);
      if (dist < 190)
        for (let i = -5; i <= 5; i++)
          for (let j = -2; j <= 2; j++)
            box(P(i * 0.28, j * 0.28, 0.435), 0.085, 0.025, 0.085, rot, 0xdebc75);
    } else if (kind === "pole") {
      post(0, 0, 0, 32, 0.89, 0x796048);
      box(P(0, 0, 29), 0.38, 0.43, 6.6, rot, 0x705740);
      for (const d of [-1, 1]) {
        rod(P(0, d * 2, 28.8), P(0, 0, 26), 0.12, steel);
        post(0, d * 2.8, 29, 29.77, 0.35, 0xb8c5bb);
      }
      for (const h of [12, 21, 24]) post(0, 0, h, h + 0.19, 0.96, dark);
    } else if (kind === "rack") {
      if (detail) {
        post(0, 0, 0.02, 3.1, 0.22, iron);
        add("tires", P(0, 0, 1.94), yaw(rot), 1.93, 1.93, 1.93, iron);
      } else {
        for (const d of [-1, 1]) {
          post(1.07 * d, 0, 0, 2.69, 0.17, iron);
          rod(P(1.07 * d, 0, 2.69), P(0.79 * d, 0, 2.96), 0.17, iron);
        }
        rod(P(-0.79, 0, 2.96), P(0.79, 0, 2.96), 0.17, iron);
      }
      if (dist < (state.mobile ? 120 : 250) && id % 3 === 0) {
        const bike = (a, h) => P(a, 0.32, h),
          paint = [0x24788d, 0xab4729, 0x647247][(id % 5) % 3];
        for (const d of [-1, 1]) {
          const c = d * 1.73;
          add("tires", bike(c, 1.49), yaw(rot), 2.11, 2.11, 2.11, dark);
          for (let k = 0; k < 6; k++) {
            const t = (k * Math.PI) / 6,
              A = Math.cos(t),
              B = Math.sin(t);
            rod(bike(c - A, 1.49 - B), bike(c + A, 1.49 + B), 0.015, steel);
          }
        }
        const frame = [
          [-1.73, 1.49],
          [-0.25, 1.31],
          [-0.57, 2.94],
          [1.09, 2.86],
          [1.73, 1.49],
        ];
        for (const [a, b] of [
          [0, 1],
          [0, 2],
          [1, 2],
          [1, 3],
          [2, 3],
          [3, 4],
        ])
          rod(bike(...frame[a]), bike(...frame[b]), 0.09, paint);
        box(bike(-0.57, 3.01), 0.71, 0.15, 0.36, rot, dark);
        rod(bike(1.09, 2.86), bike(1, 3.52), 0.08, steel);
        rod(P(1, -0.3, 3.52), P(1, 0.94, 3.52), 0.09, dark);
      }
    } else if (kind === "bench") {
      const length = Math.max(4, Math.min(7, Math.hypot(...detail)));
      for (const s of [-1, 1]) {
        box(P(s * length * 0.34, 0, 1), 0.24, 1.67, 1.38, rot, iron);
        post(s * length * 0.34, 0.7, 1.5, 3.51, 0.16, iron);
      }
      for (let k = 0; k < 5; k++) box(P(0, (k - 2) * 0.34, 1.85), length, 0.16, 0.29, rot, 0x916849);
      for (let k = 0; k < 4; k++) box(P(0, 0.72, 2.25 + k * 0.37), length, 0.31, 0.18, rot, 0x976f50);
    } else if (kind === "bin") {
      if (detail) {
        box(P(0, 0, 2.38), 2.08, 4.05, 1.96, rot, iron);
        box(P(0, 0.99, 3.44), 1.73, 0.72, 0.12, rot, dark);
        box(P(0, 0, 4.51), 2.21, 0.22, 2.11, rot, 0x455052);
        if (state.avenue && dist < 180) {
          for (const d of [-1, 1]) {
            box(P(0, d, 3.44), 1.7, .7, .065, rot, dark);
            box(P(0, d, 2.89), 1.44, .16, .07, rot, 0x98a99e);
            box(P(0, d, 1.8), 1.71, 1.72, .06, rot, id % 2 ? 0x304447 : 0x245176);
          }
        }
      } else {
        post(0, 0, 0.31, 3.2, 1.94, 0x35443e);
        for (const h of [0.48, 2.98, 3.25]) post(0, 0, h, h + 0.11, 2.08, iron);
        post(0, 0, 3.33, 3.39, 1.56, dark);
      }
    }
  }
  const lite = state.avenue && state.mobile;
  const make = {
    fittings: () => new T.BoxGeometry(),
    tubes: () => new T.CylinderGeometry(0.5, 0.5, 1, lite ? 6 : state.avenue ? 8 : 9, 1, !!lite),
    caps: () => new T.SphereGeometry(0.5, lite ? 6 : 10, lite ? 4 : 6),
    tires: () => new T.TorusGeometry(0.5, 0.028, lite ? 3 : 5, lite ? 14 : 20),
    lenses: () => new T.SphereGeometry(0.5, lite ? 7 : 14, lite ? 4 : 7),
  };
  let lights;
  for (const [kind, items] of Object.entries(batches)) {
    if (!items.length) continue;
    const geometry = make[kind]();
    const mat = kind === "lenses" ? new T.MeshBasicMaterial() : mats.solid.mat;
    if (kind === "lenses" && state.avenue) {
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = "varying vec2 lens;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
          #include <begin_vertex>
          lens = position.xy*2.;
        `);
        shader.fragmentShader = "varying vec2 lens;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
          vec2 diode=fract(lens*8.)-.5;
          float edge=dot(lens,lens);
          float specular=1.-smoothstep(.02,.20,length(lens-vec2(-.24,.38)));
          float led=1.-smoothstep(.12,.21,dot(diode,diode));
          float detail=1.-smoothstep(.025,.13,length(fwidth(lens)));
          outgoingLight *= 1.15-.5*smoothstep(.56,1.,edge)+.72*detail*(led-.5);
          outgoingLight += vec3(.12,.155,.18)*specular;
          #include <opaque_fragment>
        `);
      };
    }
    if (mat.vertexColors)
      geometry.setAttribute(
        "color",
        new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3),
      );
    const mesh = new T.InstancedMesh(geometry, mat, items.length);
    mesh.name = (state.avenue ? "Mass Ave " : "Hampshire ") + kind;
    geometry.addEventListener("dispose", () => mesh.dispose());
    mesh.receiveShadow = mesh.castShadow = kind !== "lenses";
    items.forEach(([matrix, col], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new T.Color(kind === "lenses" ? dim[col[1]] : col));
    });
    if (kind === "lenses") lights = mesh;
    group.add(mesh);
  }
  function phases(main = "neutral", other = "neutral") {
    if (!lights) return;
    batches.lenses.forEach(([, [isMain, i]], k) => {
      const phase = isMain ? main : other;
      lights.setColorAt(k, new T.Color(aspects[i] === phase ? luminous[i] : dim[i]));
    });
    lights.instanceColor.needsUpdate = true;
  }
  phases(state.main, state.other);
  return phases;
}
