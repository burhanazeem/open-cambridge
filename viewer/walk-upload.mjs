import * as T from "three";

// Three updates the vertex buffers of visible meshes before deciding whether
// their material draws. Use an empty render list to upload large attributes
// while the old block is on screen, without drawing or clearing a pixel.
// Geometry stays owned by the block, including on cancellation.
export function* uploadSteps(renderer, groups) {
  if (renderer.getRenderTarget() || renderer.xr.isPresenting) return;
  const geometries = new Set();
  for (const root of groups) root.traverseVisible(o => {
    const p = o.geometry?.attributes.position;
    if (o.isMesh && p?.count >= 8192) geometries.add(o.geometry);
  });
  if (!geometries.size) return;
  const scene = new T.Scene(), camera = new T.Camera();
  const hidden = new T.MeshBasicMaterial({ visible: false });
  const proxy = new T.Mesh(geometries.values().next().value, hidden);
  proxy.frustumCulled = false;
  scene.add(proxy);
  try {
    for (const geometry of geometries) {
      proxy.geometry = geometry;
      const { autoClear, sortObjects } = renderer, { autoReset } = renderer.info;
      try {
        renderer.autoClear = renderer.sortObjects = renderer.info.autoReset = false;
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = autoClear;
        renderer.sortObjects = sortObjects;
        renderer.info.autoReset = autoReset;
      }
      yield;
    }
  } finally {
    hidden.dispose();
  }
}
