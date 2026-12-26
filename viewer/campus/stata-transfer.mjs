// Only the Stata model uses this format. It consists of non-indexed batches
// with standard materials, shared procedural maps and no local transforms.
import * as T from "three";

export function packStata(group) {
  const textures = [], transfer = [], indices = new Map();
  function index(map) {
    if (!map) return null;
    if (indices.has(map)) return indices.get(map);
    const { image, wrapS, wrapT, minFilter, magFilter, generateMipmaps, anisotropy } = map;
    const id = textures.length;
    textures.push({ image, wrapS, wrapT, minFilter, magFilter, generateMipmaps, anisotropy });
    indices.set(map, id);
    transfer.push(image.data.buffer);
    return id;
  }
  const meshes = group.children.map(({ geometry, material, name }) => {
    const attributes = {};
    for (const [key, { array, itemSize }] of Object.entries(geometry.attributes)) {
      attributes[key] = { array, itemSize };
      transfer.push(array.buffer);
    }
    geometry.computeBoundingSphere();
    const { center, radius } = geometry.boundingSphere;
    const { color, metalness, roughness, alphaTest, bumpScale, side, vertexColors } = material;
    return {
      name, attributes, center: center.toArray(), radius,
      map: index(material.map), bumpMap: index(material.bumpMap), color: color.toArray(),
      properties: { name: material.name, metalness, roughness, alphaTest, bumpScale, side, vertexColors },
    };
  });
  return { data: { name: group.name, meshes, textures }, transfer };
}

// Reject incomplete replies before they can displace the visible block.
export function isStataData(data) {
  if (!Array.isArray(data?.textures) || !Array.isArray(data.meshes) || !data.meshes.length) return false;
  const texture = id => id === null || (Number.isInteger(id) && id >= 0 && id < data.textures.length);
  return data.textures.every(t => t?.image?.data instanceof Uint8Array &&
    t.image.data.length === 4 * t.image.width * t.image.height) &&
    data.meshes.every(m => {
      const attrs = m?.attributes;
      const n = attrs?.position?.array?.length / 3;
      if (!n || n % 3 || !m.properties || !texture(m.map) || !texture(m.bumpMap)) return false;
      return Number.isFinite(m.radius) && m.center?.length === 3 && m.color?.length === 3 &&
        ["position", "normal", "color", ...(m.map === null ? [] : ["uv"])].every(key => {
          const a = attrs[key], size = key === "uv" ? 2 : 3;
          return a?.itemSize === size && a.array instanceof Float32Array && a.array.length === n * size;
        });
    });
}

export function unpackStata({ name, meshes, textures }) {
  const maps = textures.map(({ image, ...options }) => {
    const map = new T.DataTexture(image.data, image.width, image.height);
    Object.assign(map, options);
    map.needsUpdate = true;
    return map;
  });
  const group = new T.Group();
  group.name = name;
  for (const batch of meshes) {
    const geometry = new T.BufferGeometry();
    // Keep the transferred storage. Float32BufferAttribute would copy it.
    for (const [key, { array, itemSize }] of Object.entries(batch.attributes))
      geometry.setAttribute(key, new T.BufferAttribute(array, itemSize));
    geometry.boundingSphere = new T.Sphere(new T.Vector3().fromArray(batch.center), batch.radius);
    const material = new T.MeshStandardMaterial({
      ...batch.properties, color: new T.Color().fromArray(batch.color),
      map: maps[batch.map] ?? null, bumpMap: maps[batch.bumpMap] ?? null,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.name = batch.name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
