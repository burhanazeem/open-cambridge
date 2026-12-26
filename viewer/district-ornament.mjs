// Inlaid panels and carved profiles. Keep tracery, dials, voussoirs and
// fanlights together in one lit mesh. Each triangle retains its source row.
import * as T from "three";
import earcut from "earcut";

export function ornaments(group) {
  const positions = [],
    colors = [],
    owners = [];
  const tint = new T.Color();
  function writer({ X, Y, u, v, row, base = 0 }) {
    return (path, z, hex, projection = "wall") => {
      // Offsets fold fabric, metal sills and dome facets into depth.
      // Roof caps instead have nonzero area in the horizontal projection.
      const triangles = earcut(
        path.flatMap(([x, y, offset = 0]) => [
          projection === "side" ? offset : x,
          projection === "plan" ? offset : y,
        ]),
      );
      tint.setHex(hex);
      for (let i = 0; i < triangles.length; i++) {
        const [x, y, offset = 0] = path[triangles[i]];
        const depth = z + offset;
        positions.push(X + u * x + v * depth, y + base, -Y - v * x + u * depth);
        colors.push(tint.r, tint.g, tint.b);
        if (i % 3 === 0) owners.push(row);
      }
    };
  }
  function finish() {
    if (!owners.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    m.name = "District stonework and tracery";
    m.userData.rows = new Uint32Array(owners);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return { writer, finish };
}
