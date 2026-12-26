// Illustrative habits. Width and height scale above the trunk, taper is
// positive for vase shapes and negative for conical crowns. Colors are relative.
const forms = {
  vase: [1.04, 1.19, 0.58, 0.98, 1.01, 0.94],
  spreading: [1.23, 0.91, 0.08, 0.79, 0.9, 0.79],
  airy: [1.12, 1.02, 0.24, 1.24, 1.14, 0.78],
  fan: [0.8, 1.18, 0.44, 1.22, 1.16, 0.69],
  cone: [0.73, 1.3, -0.95, 0.54, 0.77, 0.8],
  compact: [0.86, 0.74, -0.09, 1.14, 1.04, 0.95],
  spire: [0.69, 1.14, -0.29, 0.92, 0.91, 0.96],
  rounded: [1, 1.04, -0.15, 1, 0.99, 0.87],
  plane: [1.19, 1.1, 0.07, 0.92, 1.08, 0.96],
};
export function treeForm(label) {
  if (/^(Elm|Japanese Zelkova|Zelkova)$/i.test(label)) return "vase";
  if (/^(Oak|Beech|Horsechestnut)$/i.test(label)) return "spreading";
  if (/^(Honeylocust|Black Locust|Locust|Ash)$/i.test(label)) return "airy";
  if (/ginkgo/i.test(label)) return "fan";
  if (/^(Pine|Spruce|Fir|Cedar|Arborvitae|Hemlock|Juniper)$/i.test(label)) return "cone";
  if (/cherry|serviceberry|lilac|dogwood|crabapple|redbud|magnolia/i.test(label)) return "compact";
  if (/^(Pear|Poplar|Hornbeam)$/i.test(label)) return "spire";
  if (/planetree|sycamore/i.test(label)) return "plane";
  if (/maple|linden/i.test(label)) return "rounded";
  return "";
}
export function shapeCrown(batch, start, x, z, bottom, size, form, foliage) {
  const spec = forms[form];
  if (!spec) return;
  const [width, height, taper, r, g, b] = spec;
  for (let i = start; i < batch.pos.length; i += 3) {
    const y = batch.pos[i + 1];
    // Leave trunk diameters and root collars untouched.
    const rise = Math.max(0, y - bottom + 5),
      blend = Math.min(1, rise / 7);
    const spread =
      1 + blend * (width * (1 + taper * Math.max(-0.53, Math.min(0.65, ((y - bottom) / size) * 0.5 - 0.47))) - 1);
    batch.pos[i] = x + (batch.pos[i] - x) * spread;
    batch.pos[i + 2] = z + (batch.pos[i + 2] - z) * spread;
    batch.pos[i + 1] += rise * (height - 1);
    if (foliage) {
      batch.col[i] *= r;
      batch.col[i + 1] *= g;
      batch.col[i + 2] *= b;
    } else if (form === "plane") {
      for (let j = 0; j < 3; j++) batch.col[i + j] *= 1.43;
    }
  }
}

// Many named records have no short label. Keep the original taxonomy on
// the card even when we use the genus to select an approximate crown.
const byGenus = new Map();
for (const [form, genera] of Object.entries({
  spreading: "Quercus Fagus Aesculus Celtis Catalpa Carya Juglans Salix",
  airy: "Gleditsia Robinia Fraxinus Gymnocladus Styphnolobium Cladrastis Betula",
  spire: "Pyrus Populus Carpinus Liquidambar Ostrya Nyssa Liriodendron",
  cone: "Pinus Picea Abies Thuja Juniperus Tsuga Cedrus Taxus Taxodium Metasequoia",
  vase: "Ulmus Zelkova",
  compact: "Prunus Amelanchier Syringa Cornus Malus Cercis Magnolia Crataegus Hamamelis",
  plane: "Platanus",
  rounded: "Acer Tilia",
  fan: "Ginkgo",
}))
  for (const genus of genera.split(" ")) byGenus.set(genus, form);

// Only identify an exact snapshot match, including diameter, position and
// source order. Coincident stems can have different IDs and species.
export function treeIndex(points, data) {
  const index = new WeakMap();
  if (!Array.isArray(data?.records) || data.records.length !== points.length || !Array.isArray(data.names))
    return index;
  const habits = data.names.map((row) =>
    Array.isArray(row) ? treeForm(row[0]) || byGenus.get(row[2]?.split(" ")[0]) || "" : null,
  );
  for (const [i, p] of points.entries()) {
    const row = data.records[i];
    if (!row || p[0] !== row[0] || p[1] !== row[1] || p[2] !== row[2] || !Array.isArray(data.names[row[3]]))
      continue;
    index.set(p, [habits[row[3]], i]);
  }
  return index;
}
export function treeCard(data, i) {
  const [, , diameter, key, id, row] = data.records[i];
  const [group, name, latin] = data.names[key];
  const title = name || group || latin || "Species unrecorded";
  return {
    title,
    lines: [
      latin === title ? null : latin,
      diameter > 0 ? "Trunk diameter · " + diameter + " in" : null,
      "Cambridge GIS · " + (id ? "Tree " + id : "Row " + row) + " · " + data.date,
      "Illustrated shape and height",
    ].filter(Boolean),
  };
}
const masks = new WeakMap();
function visibleLeaf(hit) {
  const { map, alphaTest } = hit.object.material;
  if (!alphaTest || !map || !hit.uv) return true;
  const { width, height } = map.image;
  if (!masks.has(map)) {
    const pixels = map.image.getContext("2d").getImageData(0, 0, width, height).data;
    masks.set(map, pixels);
  }
  const uv = map.transformUv(hit.uv.clone());
  return masks.get(map)[4 * (Math.floor(uv.y * height) * width + Math.floor(uv.x * width)) + 3] >= 255 * alphaTest;
}
export function treeHit(ray, group, limit = Infinity) {
  if (!group?.visible) return;
  const meshes = group.children.filter((m) => m.userData.treeRanges);
  for (const hit of ray.intersectObjects(meshes, false)) {
    if (hit.distance >= limit) break;
    const ranges = hit.object.userData.treeRanges;
    for (let k = 0; k < ranges.length; k += 3) {
      if (hit.faceIndex < ranges[k]) break;
      if (hit.faceIndex >= ranges[k + 1]) continue;
      if (visibleLeaf(hit)) return ranges[k + 2];
      break;
    }
  }
}
