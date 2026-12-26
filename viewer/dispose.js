export function dispose(group, deferred) {
  if (!group) return;
  group.removeFromParent();
  const materials = deferred ?? new Set();
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    o.geometry?.dispose();
    if (o.material && !o.material.userData.shared) materials.add(o.material);
  });
  if (!deferred) disposeMaterials(materials);
}

export function disposeMaterials(materials) {
  for (const m of materials) {
    if (!m.userData.sharedMap) m.map?.dispose();
    m.dispose();
  }
  materials.clear();
}
