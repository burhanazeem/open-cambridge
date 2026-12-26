// The footprint records explicitly say OVHD-WALKWAY. Ordinary extrusions
// put a wall across the street or courtyard. Only dress the raised section
// generated for this row. The City footprint and peak stay in place.
import { near, sash } from "./neighborhood-tech-detail.mjs";
const link = (id, name, sourceHeight, soffit, bearing, tone, kind = "metal", floors = 1) => ({
  id,
  name,
  type: "OVHD-WALKWAY",
  sourceHeight,
  soffit,
  bearing,
  tone,
  kind,
  floors,
  blank: true,
  upper: true,
  seams: true,
  roof: 0x808382,
  use: "academic",
});
export const links = {
  3453: link("999-3380", "Central Utilities crossing", 40.9, 28, 56, 0x94958d),
  3455: link("999-3382", "Landau link", 55.8, 44, 155.4, 0xc4bca7, "concrete"),
  3456: {
    id: "999-3383",
    name: "Sidney laboratory link",
    type: "OVHD-WALKWAY",
    sourcePeak: 53.66,
    sourceDate: "2018-04-12",
    sourceHeight: 54.6,
    supported: true,
    upper: true,
    frontBase: 50,
    bearing: 128.3,
    blank: true,
    kind: "metal",
    tone: 0x9b9184,
    floors: 1,
    roof: 0x868383,
    use: "lab",
  },
  3458: link("999-3385", "Vassar court link", 55.5, 42.5, 333, 0xabaead),
  3459: link("999-3387", "Albany rear link", 36.5, 16, 137, 0x887566),
  3460: link("999-3388", "Albany Street bridge", 29.5, 18.3, 56.3, 0xaaaea7),
  3461: link("999-3389", "Main campus court link", 55.5, 42.5, 155.5, 0xb3ae9d, "concrete"),
  3462: link("999-3390", "Ashdown court link", 33.8, 20.6, 326, 0x9c5640, "brick"),
  15689: link("999-5291", "Sidney Street link", 69.3, 17.7, 128.6, 0x9b614d, "brick", 4),
};

function underside(f, p) {
  // Use the roof triangulation directly so stepped ends stop at the
  // footprint of each wing. Every new underside triangle is pickable.
  for (const tri of f.roof) {
    const local = tri.map(([x, y]) => [
      f.u * (x - f.X) + f.v * (y - f.Y),
      0,
      f.v * (x - f.X) - f.u * (y - f.Y),
    ]);
    p.form(local, 0, 0x777b79, "plan");
  }
}

export function crossing(f, p, s) {
  const { w, h, row } = f;
  if (f.front && f.roof?.length) underside(f, p);
  if (!near(f) && !f.front) return true;
  const light = s.kind === "concrete",
    neutral = light ? 0xbfb7a3 : 0x8b8c86;
  const beam = light ? 0x655d51 : 0x525657;
  p.box(w / 2, 0.03, 0.24, w, 0.64, 0.54, beam);
  p.box(w / 2, h - 0.34, 0.17, w, 0.43, 0.44, neutral);
  if (w < 11.7) return true;
  if (row === 3453) {
    // The high utility crossing joins N16A and the Vassar plant over
    // the railway. Treat this as a dark framed conduit enclosure.
    p.box(w / 2, 2.62, 0.2, w, 5.23, 0.43, 0x606563);
    for (let j = 0; j < 3; j++) p.box(w / 2, 3.04 + j * 1.43, 0.44, w, 0.71, 0.68, 0xc2bfad);
    const posts = Math.ceil(w / 9);
    for (let i = 0; i < posts; i++) p.box((w * (i + 0.5)) / posts, 0.34, 0.69, 0.45, h - 0.43, 0.54, beam);
    return true;
  }
  if (row === 3460 || row === 3459) {
    // Narrow panel joints on the bridge, with a heavier steel frame
    // above the roadway. Keep the sill well above the travel surface.
    const n = Math.max(2, Math.round(w / 6.8));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      p.box(x - w / (2 * n), 0.6, 0.29, 0.17, h - 0.88, 0.49, beam);
      if (row === 3459 || i % 3 !== 1) sash(f, p, x, h * 0.36, w / n - 0.78, h * 0.335, 1, 1, beam, 4);
    }
    p.box(w / 2, 1.44, 0.31, w, 0.57, 0.74, neutral);
    return true;
  }
  const n = Math.max(1, Math.round(w / (row === 15689 ? 8.7 : 5.4)));
  const dx = (w - 1.7) / n,
    dy = (h - 0.88) / s.floors;
  for (let j = 0; j < s.floors; j++) {
    const y = 0.56 + dy * j;
    for (let i = 0; i < n; i++) {
      const b = dx * (row === 15689 ? 0.65 : 0.81);
      const x = 0.85 + dx * (i + 0.5);
      sash(f, p, x, y + dy * 0.18, b, dy * 0.61, row === 15689 ? 2 : 1, 2, beam, light ? 4 : 5);
    }
    p.box(w / 2, y + 0.54, 0.23, w, 0.31, 0.63, neutral);
  }
  return true;
}
