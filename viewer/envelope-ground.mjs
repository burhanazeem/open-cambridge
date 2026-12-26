import { BufferGeometry, Float32BufferAttribute, Mesh } from "three";
import { MARGIN } from "./terrain.js";

// Keep all height tiers relative to the parcel center. On a slope, continue
// exposed walls below that plane without changing the modeled envelope.
export function seatEnvelopeGround(envelope, terrain, [w, s, e, n]) {
  const base = terrain.enabled ? terrain.elevationAt((w + e) / 2, (s + n) / 2) : 0;
  envelope.position.y = base;
  for (const mesh of envelope.children) {
    if (!mesh.isMesh) continue;
    const old = mesh.getObjectByName("Envelope footing");
    if (old) {
      old.removeFromParent();
      old.geometry.dispose(); // The material belongs to the tier.
    }
    if (!terrain.enabled) continue;
    const p = mesh.geometry.attributes.position, faces = [];
    // envelopeMesh starts each wall's first triangle with its lower edge.
    // Include courtyard rings, skipping roofs and stepped upper tiers.
    for (let i = 0; i < p.count; i += 3) {
      if (p.getY(i) !== 0 || p.getY(i + 1) !== 0) continue;
      const x = p.getX(i), z = p.getZ(i), X = p.getX(i + 1), Z = p.getZ(i + 1);
      // Long edges can span a dip even when both corners meet the ground.
      const steps = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 4));
      let low = Infinity;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        low = Math.min(low, terrain.elevationAt(x + t * (X - x), -z - t * (Z - z)));
      }
      const bottom = low - base - MARGIN;
      if (bottom >= 0) continue;
      faces.push(x, bottom, z, X, bottom, Z, X, 0, Z, X, 0, Z, x, 0, z, x, bottom, z);
    }
    if (!faces.length) continue;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(faces, 3));
    g.computeVertexNormals();
    const footing = new Mesh(g, mesh.material);
    footing.name = "Envelope footing";
    mesh.add(footing);
  }
}
