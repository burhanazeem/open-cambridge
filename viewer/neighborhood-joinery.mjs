// Furniture and bays in a wall's tangent / outward frame, in local feet.
// A diagonal element has its own reflection normal. Use the original pen
// for every primitive so tilted windows still pick the right parcel.
export function pivot(p, offset, depth, angle, lift = 0) {
  const a = Math.cos(angle),
    b = -Math.sin(angle);
  function point(x, z) {
    return [offset + a * x - b * z, depth + b * x + a * z];
  }
  return {
    box(x, y, z, w, h, d, c, tilt = 0, turn = 0) {
      const [u, v] = point(x, z);
      p.box(u, y + lift, v, w, h, d, c, tilt, angle + turn);
    },
    column(x, y, z, d, h, c) {
      const [u, v] = point(x, z);
      p.column(u, y + lift, v, d, h, c);
    },
    glass(x, y, z, w, h, kind, seed, turn = 0) {
      const [u, v] = point(x, z);
      p.glass(u, y + lift, v, w, h, kind, seed, angle + turn);
    },
    sign(x, y, z, w, h, label, bg, ink, turn = 0) {
      const [u, v] = point(x, z);
      p.sign(u, y + lift, v, w, h, label, bg, ink, angle + turn);
    },
    form(path, z, color, projection = "wall") {
      const edgeOn = Math.abs(b) > Math.abs(a);
      const plane = !edgeOn || projection === "plan" ? projection : projection === "wall" ? "side" : "wall";
      p.form(
        path.map(([x, y, d = 0]) => {
          const [u, v] = point(x, z + d);
          return [u, y + lift, v];
        }),
        0,
        color,
        plane,
      );
    },
    apron(path, color, marking) {
      p.apron(
        path.map(([x, z]) => point(x, z)),
        color,
        marking,
      );
    },
    point,
  };
}

// Short tapered planters and flower spikes. A low count and stable
// locations keep window boxes the same between street and roof views.
export function planter(p, x, y, d, diameter, color, flower = 0xd68d94) {
  const h = diameter * 0.84;
  p.column(x, y, d, diameter * 0.77, h, color);
  p.column(x, y + h * 0.83, d, diameter, h * 0.24, color);
  p.column(x, y + h * 1.05, d, diameter * 0.84, h * 0.04, 0x382f2b);
  for (let j = 0; j < 9; j++) {
    const t = j * 2.4,
      r = ((j % 3) + 1) * diameter * 0.115;
    const a = x + Math.cos(t) * r,
      b = d + Math.sin(t) * r;
    const high = y + h * (1.44 + (j % 4) * 0.113),
      bright = j % 3 === 0;
    p.box(a, y + h, b, 0.099, high - y - h, 0.115, bright ? 0x5d8045 : 0x3b562d, Math.cos(t) * 0.54);
    p.box(
      a,
      high - 0.14,
      b,
      0.17,
      0.23,
      0.162,
      bright ? flower : j % 2 ? 0x60873c : 0x466531,
      Math.sin(t),
      t,
    );
  }
}

// Props that stand away from the building take their own grade. Preserve
// that datum for seating the legs of each bench or rack, even downhill.
export function onGround(f, p, x, z, draw, turn = 0) {
  const saved = f.trimGrade;
  const level = (f.rise?.(x, z) ?? 0) + 0.357;
  f.trimGrade = level;
  try {
    draw(pivot(p, x, z, turn, level));
  } finally {
    f.trimGrade = saved;
  }
}
