// Wall-local feet. Profiles face the street in the same frame as the trim.
export const pi = Math.PI;
export function arc(x, y, w, h, steps = 16, start = 0, end = pi) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / steps;
    return [x + w * Math.cos(a), y + h * Math.sin(a)];
  });
}
export function disk(pen, x, y, z, r, color, segments = 32) {
  pen.form(arc(x, y, r, r, segments, 0, 2 * pi).slice(1), z, color);
}
export function stroke(pen, x, y, X, Y, z, width, color) {
  const d = Math.hypot(X - x, Y - y);
  if (d < 0.001) return;
  const u = ((Y - y) * width) / (2 * d),
    v = ((x - X) * width) / (2 * d);
  pen.form(
    [
      [x + u, y + v],
      [X + u, Y + v],
      [X - u, Y - v],
      [x - u, y - v],
    ],
    z,
    color,
  );
}
export function rail({ box }, x, y, X, Y, z, size, depth, color) {
  box(
    (x + X) / 2,
    (y + Y - size) / 2,
    z,
    Math.hypot(X - x, Y - y),
    size,
    depth,
    color,
    Math.atan2(Y - y, X - x),
  );
}

// The head springs from the jambs at y. Fit both sides to the desired rise.
function arch(x, y, r, rise, pointed) {
  if (!pointed) return arc(x, y, r, rise);
  const points = [];
  for (let i = -8; i <= 8; i++) {
    const a = (i * pi) / 24;
    points.push([
      x - Math.sign(i) * r * (2 * Math.cos(pi / 3 - Math.abs(a)) - 1),
      y + (rise * Math.sin(pi / 3 - Math.abs(a))) / Math.sin(pi / 3),
    ]);
  }
  return points;
}
export function arched(pen, x, y, z, radius, rise, bottom, color, pointed = false) {
  pen.form([[x + radius, bottom], ...arch(x, y, radius, rise, pointed), [x - radius, bottom]], z, color);
}
export function archTrim(pen, x, y, z, radius, rise, thick, color, pointed = false) {
  pen.form(
    [...arch(x, y, radius + thick, rise + thick, pointed), ...arch(x, y, radius, rise, pointed).reverse()],
    z,
    color,
  );
}

export function roundHead(pen, x, y, z, radius, rise, thick, stone, accent, pieces = 13) {
  for (let i = 0; i < pieces; i++) {
    const start = (pi * i) / pieces + 0.006,
      end = (pi * (i + 1)) / pieces - 0.006;
    const l = thick * (i === (pieces - 1) / 2 ? 1.22 : 1);
    pen.form(
      [...arc(x, y, radius + l, rise + l, 3, start, end), ...arc(x, y, radius, rise, 3, end, start)],
      z,
      i % 2 ? accent : stone,
    );
  }
}
