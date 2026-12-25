// Draw a permit's simple massing as a see-through block with a line at each floor.
import * as T from "three";
import earcut from "earcut";

export function massingModel(shape, lot) {
  const { ring, height, storyHeight } = shape, group = new T.Group(), xyz = [], lines = [];
  const at = ([x, y], z) => [x, z, -y];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    xyz.push(...at(a, 0), ...at(b, 0), ...at(b, height), ...at(a, 0), ...at(b, height), ...at(a, height));
    lines.push(...at(a, 0), ...at(a, height));
    for (let z = storyHeight; z < height - 1; z += storyHeight) lines.push(...at(a, z), ...at(b, z));
    lines.push(...at(a, height), ...at(b, height));
  });
  for (const i of earcut(ring.flat())) xyz.push(...at(ring[i], height));
  const solid = new T.BufferGeometry();
  solid.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  solid.computeVertexNormals();
  const block = new T.Mesh(solid, new T.MeshLambertMaterial({ color: "#4f8fd0", transparent: true, opacity: 0.42,
    side: T.DoubleSide, depthWrite: false }));
  block.renderOrder = 2;
  block.userData.permitLot = lot;
  block.name = "Permit massing";
  const wires = new T.BufferGeometry();
  wires.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  const edges = new T.LineSegments(wires, new T.LineBasicMaterial({ color: "#1f4e86" }));
  edges.renderOrder = 3;
  group.add(block, edges);
  return group;
}
