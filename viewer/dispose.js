export function dispose(group) {
  if (!group) return;
  group.removeFromParent();
  const materials = new Set();
  group.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    o.geometry?.dispose();
    if (o.material && !o.material.userData.shared) materials.add(o.material);
  });
  for (const m of materials) {
    if (!m.userData.sharedMap) m.map?.dispose();
    m.dispose();
  }
}
