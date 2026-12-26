// Keep a full stride of overlap. Even a walker at the edge of the current
// block should still see projecting windows and entrances across the street.
export const stride = 155;
export const walkDetail = {
  entry: stride + 170,
  windows: stride + 155,
  // Keep openings, shutters and gable windows together. Mouldings can
  // step down independently without changing the shape of an opening.
  residential: stride + 145,
  shop: stride + 125,
  trim: stride + 85,
  // The large-building and decorative passes have their own distance
  // checks. Include overlap there, too, so a new anchor cannot replace
  // a storefront or switch the sash at the curb.
  apartments: stride + 95,
  commercial: stride + 115,
  finish: stride + 55,
};
export const avenueRange = 545;

// Separate the camera's atmosphere from the anchor used to load geometry.
// Finish the blend before an approaching or receding corridor can unload.
export function streetDensity(base, distance, spring) {
  const t = Math.min(1, Math.max(0, (distance - 90) / 210));
  const corridor = spring ? .00094 : .00056;
  const neighborhood = Math.min(base, .0026);
  return corridor + (neighborhood - corridor) * t * t * (3 - 2 * t);
}

// Quantize the shadow camera in world space. A block swap at a stationary
// eye should not also move the sun's depth map by half a block.
export function shadowTile(x, y) {
  return [Math.round(x / 112) * 112, Math.round(y / 112) * 112];
}

// The active block covers a full stride plus overlap. A distant transit
// report can land well outside it. Hold the last frame while assembling
// that destination, but do not restart the job for every small GPS change.
export function outsideOverlap([x, y], center) {
  return Math.hypot(x - center[0], y - center[1]) > 2 * stride;
}
export function needsBlock(point, anchor, pending) {
  if (pending) return outsideOverlap(point, pending);
  return Math.hypot(point[0] - anchor[0], point[1] - anchor[1]) >= stride;
}
