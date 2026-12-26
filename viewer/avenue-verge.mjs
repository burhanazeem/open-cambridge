// Local seasonal light on trees. Leaf cards carry baked branch lighting,
// independent of their face normals, so only sample the canopy's exposure.
import * as T from "three";

export function canopyLight(group) {
  for (const tree of group.children) {
    const prev = tree.material,
      foliage = !!prev.userData.crownSun;
    const mat = new T.MeshLambertMaterial({
      map: prev.map,
      vertexColors: true,
      side: prev.side,
      flatShading: !foliage,
      alphaTest: prev.alphaTest,
    });
    mat.userData = prev.userData;
    mat.customProgramCacheKey = () => (foliage ? "canopy" : "bark");
    mat.onBeforeCompile = (shader) => {
      prev.onBeforeCompile(shader);
      if (foliage) {
        shader.vertexShader = shader.vertexShader.replace(
          "#include <beginnormal_vertex>",
          `
          vec3 objectNormal = normalize(vec3(0.,.77,0.) + crownOffset*.36);`,
        );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <opaque_fragment>",
            `
          // Use a softened shadow on both faces. Keep the diffuse light
          // carried through the leaves on the side away from the sun.
          float visibility = getShadowMask();
          vec3 tint = vec3(.79,.87,.98) + vec3(.24,.12,-.09) * visibility;
          float density = dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          vec3 scatter = mix(diffuseColor.rgb,vec3(density),.14);
          outgoingLight = scatter * tint * (.55 + .46*visibility);
          #include <opaque_fragment>
        `,
          )
          .replace(
            "#include <shadowmap_pars_fragment>",
            `
          #include <shadowmap_pars_fragment>
          #include <shadowmask_pars_fragment>
        `,
          );
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec3 p = cameraPosition - vViewPosition * mat3(viewMatrix);
          float root = smoothstep(.19,2.3,p.y);
          outgoingLight = mix(diffuseColor.rgb, outgoingLight,.73);
          outgoingLight *= mix(vec3(.48,.52,.43),vec3(1.07,1.03,1.),root);
          #include <opaque_fragment>
        `,
        );
      }
    };
    tree.material = mat;
    tree.receiveShadow = true;
    prev.dispose();
  }
}

// The same curled, seven-lobed leaf is instanced at every bend. Positions
// come from the measured curb, so clusters stay fixed across block reloads.
function leaf() {
  const points = [0, 0.046, 0],
    colors = [0.94, 0.76, 0.47];
  const side = [
    [0, -0.52],
    [0.08, -0.31],
    [0.2, -0.36],
    [0.175, -0.16],
    [0.4, -0.26],
    [0.36, -0.1],
    [0.54, -0.069],
    [0.29, 0.11],
    [0.38, 0.23],
    [0.16, 0.24],
    [0.17, 0.34],
    [0.02, 0.29],
  ];
  const ring = [
    ...side,
    ...side
      .slice(1)
      .reverse()
      .map(([x, z]) => [-x, z]),
  ];
  const ix = [];
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    points.push(x, 0.004 + 0.031 * x * x + 0.04 * z * z, z);
    const t = x < 0 ? 0.91 : 0.67;
    colors.push(t, t, t * 0.96);
    ix.push(0, 1 + ((i + 1) % ring.length), i + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

const palette = [0xc44d1d, 0xb56c24, 0xffba38, 0xb0842c, 0x83381a, 0x99682b, 0xd78317, 0x8a582c, 0x9b812d];
export function autumnVerge(curbs, x, y, mobile = false) {
  const points = [];
  const reach = mobile ? 157 : 273;
  for (const line of curbs) {
    for (let j = 2; j < line.length; j += 2) {
      const a = line[j - 2] / 10,
        b = line[j - 1] / 10;
      const u = line[j] / 10 - a,
        v = line[j + 1] / 10 - b,
        len = Math.hypot(u, v);
      if (len < 0.07 || Math.hypot(a + u * 0.5 - x, b + v * 0.5 - y) > reach + len * 0.5) continue;
      let seed = (Math.imul(line[j - 2], 1227727) ^ Math.imul(line[j - 1], 812317)) >>> 0;
      const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      for (let d = random() * 12; d < len; d += 12) {
        const count = 1 + Math.floor((mobile ? 18 : 29) * random() ** 2);
        for (let i = 0; i < count; i++) {
          const t = (d + 6 * (random() - 0.5)) / len,
            dist = ((random() < 0.5 ? -1 : 1) * (0.28 + random() ** 4 * 5.2)) / len;
          const east = a + u * t - v * dist,
            north = b + v * t + u * dist;
          const p = {
            east,
            north,
            angle: random() * Math.PI * 2,
            r: 0.26 + random() * 0.38,
            tone: palette[Math.floor(random() * palette.length)],
            offset: random() * 0.014,
          };
          if ((east - x) ** 2 + (north - y) ** 2 < reach * reach) points.push(p);
        }
      }
    }
  }
  if (!points.length) return;
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const mesh = new T.InstancedMesh(leaf(), material, points.length);
  mesh.name = "Curbside autumn leaves";
  mesh.receiveShadow = true;
  const pose = new T.Object3D(),
    color = new T.Color();
  points.forEach(({ east, north, angle, r, tone, offset }, i) => {
    pose.position.set(east, 0.021 + offset, -north);
    pose.scale.set(r * 0.86, r, r);
    pose.rotation.y = angle;
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, color.setHex(tone));
  });
  return mesh;
}
