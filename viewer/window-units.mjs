// Fictional summer details. The ordinary designation comes from homes.match
// only when a house has no photographic study. Skip other fitted models too.
export function windowUnitCandidate(b, home, special) {
  if (special || !home?.ordinary || home.spec || !b.residential || b.business ||
      b[9] || b[5]?.length !== 1) return false;
  return (Math.imul(b[4] ^ 0x73f4, 0x27d4eb2d) >>> 0) % 100 < 16;
}

// Use the final two panes of an accepted sash, after masking and clipping.
// Reject paired and narrow openings. Measurements are in feet from the glass.
export function windowUnit(parts, panes, first, adjacent) {
  if (panes.length !== first + 2) return false;
  let a = panes[first], b = panes[first + 1];
  if (a[3] > b[3]) [a, b] = [b, a];
  const [row, x, y, center, u, v, width, height] = a, sill = center - height / 2;
  if (sill < 9 || width < 2.24 || width > 3.68 || height < 1.44 ||
      Math.hypot(x - b[1], y - b[2]) > .13 || Math.abs(width - b[6]) > .12 ||
      Math.abs(b[3] - b[7] / 2 - sill - height) > .15) return false;
  if (adjacent?.blocked(x, y, u, v, width, sill, 1.68)) return false;
  const enamel = row % 3 === 1 ? "#d4d1c2" : "#dbdcd5", vent = "#525b5e";
  const box = (side, up, out, w, h, d, color) =>
    parts.push([row, x - v * side + u * out, y + u * side + v * out, sill + up, u, v, w, h, d, color]);
  // A narrow accordion panel fills the opening beside the cabinet. The dark
  // outdoor coil sits behind a pale grille, with vents along both returns.
  box(0, .69, .164, width - .18, 1.19, .12, "#b9b8ad");
  box(0, .69, .74, 1.92, 1.17, 1.18, enamel);
  box(0, .705, 1.341, 1.71, .94, .03, vent);
  for (let i = 0; i < 7; i++) box(0, .329 + .127 * i, 1.37, 1.69, .039, .04, "#aeafa7");
  for (const sign of [-1, 1]) {
    box(sign * .42, .707, 1.392, .047, .95, .046, enamel);
    box(sign * .73, .087, .63, .092, .12, 1.16, "#929690");
    for (let i = 0; i < 5; i++) box(sign * .966, .737, .59 + .126 * i, .02, .7, .068, vent);
  }
  return true;
}

// Use the scene's Cambridge month, including live and Time Machine views.
// The shells and window panes stay fixed when the season changes.
export function seasonalUnits(mesh, rows) {
  mesh.visible = false;
  return {
    rows: new Set(rows),
    show(month) {
      const visible = month >= 6 && month <= 8;
      if (visible === mesh.visible) return false;
      mesh.visible = visible;
      return true;
    },
  };
}
