// Each painted label owns one canvas texture. Trim after placing the whole
// layer so even a stationary bus whose board was not redrawn stays protected.
export function labelMaterials(limit, paint) {
  const cache = new Map();
  function get(key, content = key) {
    let material = cache.get(key);
    if (material) cache.delete(key); // Reuse it as the most recent label.
    else material = paint(content);
    cache.set(key, material);
    return material;
  }
  function trim(pool, capacity = limit) {
    if (cache.size <= capacity) return;
    const active = new Set();
    for (const item of pool) if (item.visible) active.add(item.material);
    for (const [key, material] of cache) {
      if (active.has(material)) continue;
      cache.delete(key);
      material.map.dispose();
      material.map = null; // Hidden slots in the pool can still reference this material.
      material.dispose();
      if (cache.size <= capacity) break;
    }
  }
  return { get, trim, clear: () => trim([], 0) };
}
