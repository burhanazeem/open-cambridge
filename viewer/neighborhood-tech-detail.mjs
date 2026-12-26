// Common construction details in survey feet. Every site supplies its own
// dimensions. Narrow piers and service returns can deliberately stay blank.
export const iron = 0x373d3f;
export const cement = 0xaaa398;

export const faces = (f, bearing, tolerance = 5) =>
  Math.abs(((f.bearing - bearing + 540) % 360) - 180) < tolerance;
export const near = (f) => f.dist < (f.mobile ? 205 : 350);

// Mullions and transoms divide a continuous dark window. Use at a
// storefront or for a large factory light. Smaller lights occupy one pane.
export function sash(f, p, x, y, w, h, nx = 1, ny = 1, trim = iron, glass = 1, z = 0.15) {
  if (Math.min(w, h) < 0.4) return;
  p.glass(x, y, z, w, h, glass);
  if (!near(f)) return;
  p.box(x, y - 0.19, z - 0.09, w + 0.45, h + 0.4, 0.119, trim);
  if (!f.fine && w < 7) return;
  for (let i = 1; i < nx; i++)
    p.box(x + w * (i / nx - 0.5), y, z + 0.074, nx < 4 ? 0.138 : 0.102, h, 0.12, trim);
  if (f.fine)
    for (let j = 1; j < ny; j++) p.box(x, y + (h * j) / ny, z + 0.084, w, ny < 4 ? 0.138 : 0.098, 0.12, trim);
}

// Pair of outward-facing doors within a shop or lobby. The mounting
// height follows the local terrain at the threshold if known.
export function portal(f, p, x, width, top, frame = iron, label = null, z = 0.68) {
  if (width < 5 || top < 7) return;
  const floor = Math.max(-1.5, Math.min(top - 7, f.rise?.(x, z) ?? 0)) + 0.14;
  const gap = Math.min(width - 0.32, 6.74),
    pane = gap / 2;
  const high = Math.min(7.4, top - floor - 0.22);
  p.box(x, floor - 0.24, z - 0.19, width, top - floor + 0.24, 0.34, frame);
  p.box(x, floor - 0.22, z + 0.18, width, 0.25, 0.54, cement);
  for (const side of [-1, 1]) {
    const a = x + side * pane * 0.5;
    p.glass(a, floor + 0.53, z + 0.014, pane - 0.22, high - 0.58, 3, 0.9);
    if (width - gap > 1.34)
      p.glass(
        x + (side * (width + gap)) / 4,
        floor + 0.28,
        z + 0.027,
        (width - gap) / 2 - 0.33,
        high - 0.34,
        1,
      );
    if (!f.fine) continue;
    p.box(a, floor + 0.09, z + 0.06, pane - 0.14, 0.37, 0.12, frame);
    p.box(x + side * 0.38, floor + 2.39, z + 0.21, 0.091, 2.14, 0.14, 0xc2bfb2);
    p.box(a, floor + 3.2, z + 0.085, pane - 0.19, 0.18, 0.095, frame);
  }
  if (floor + high + 0.72 < top) {
    p.glass(x, floor + high + 0.16, z + 0.019, width - 0.32, top - high - floor - 0.32, 5, 0.27);
    if (label)
      p.sign(
        x,
        floor + high + 0.25,
        z + 0.075,
        Math.min(width - 0.64, 4.9),
        Math.min(1.5, top - high - floor - 0.36),
        label,
        null,
        0xf1ede2,
      );
  }
}

// Roll-up doors. Recess is suggested with an inset colour and projecting
// jambs. They remain parts of the solid wall.
export function shutter(f, p, x, w, h, slat = 0x8f9390, trim = iron) {
  p.box(x, 0.15, 0.63, w, h, 0.49, trim);
  p.box(x, 0.26, 0.95, w - 0.86, h - 0.74, 0.16, slat);
  if (!f.fine) return;
  for (let y = 0.84; y < h - 0.65; y += 0.72) p.box(x, y, 1.072, w - 0.96, 0.064, 0.08, 0x666965);
  for (const s of [-1, 1]) {
    p.box(x + s * (w / 2 - 0.12), 0, 0.85, 0.26, h, 0.82, trim);
    p.column(x + s * (w / 2 + 0.67), 0, 1.63, 0.43, 3.23, 0xe5a633);
  }
}
