// Planar contact in feet and seconds. Heading and angular velocity are
// clockwise from north. Mass is relative to a sedan.
const { abs, sin, cos, hypot, max, min, sign } = Math;
const mass = { plaid: 1.36, sedan: 1, wagon: 1.05, suv: 1.3, pickup: 1.6, van: 1.75, truck: 3.6 };
const width = o => o.bike ? 1.2 : o.kind === "plaid" ? 3.26 : o.kind === "truck" ? 4.1 : o.service === "ambulance" ? 3.75 : 3.1;
const inverseMass = o => o.fixed ? 0 : 1 / (mass[o.kind] ?? 1);
const limit = (x, cap) => max(-cap, min(cap, x));

export const undamaged = () => ({ front: 0, rear: 0, left: 0, right: 0 });

function impact(o, nx, ny, change, tangent = 0) {
  if (o.fixed || change < 3) return;
  const s = sin(o.heading), c = cos(o.heading), end = s * nx + c * ny, side = c * nx - s * ny;
  const damage = o.damage ??= undamaged();
  const dent = (panel, scale) => { damage[panel] = min(1, damage[panel] + scale * (change - 3) / 43); };
  const lengthwise = abs(end) > abs(side);
  dent(lengthwise ? (end > 0 ? "front" : "rear") : (side > 0 ? "right" : "left"), 1);
  // Near a corner the dent wraps around to the adjacent panel.
  const reach = abs(tangent) / (lengthwise ? width(o) : o.size / 2);
  if (reach > .6) dent(lengthwise ? (tangent * end > 0 ? "right" : "left") :
    (tangent * side < 0 ? "front" : "rear"), min(.75, (reach - .6) * 2));
  if (o.hit === 0) { o.bumped = true; o.hit = .38; }
}

// Check the full length (including truck overhang) at both flanks and
// along the centre. A car already inside a newly loaded solid may leave.
function obstructed(o, x, y, h, blocked) {
  const s = sin(h), c = cos(h), w = width(o), l = o.size / 2;
  for (let i = -2; i <= 2; i++) {
    const a = x + s * l * i / 2, b = y + c * l * i / 2;
    if (blocked(a, b) || blocked(a + c * w, b - s * w) || blocked(a - c * w, b + s * w)) return true;
  }
  return false;
}

export function move(o, dt, turn, blocked) {
  const x = o.x + o.vx * dt, y = o.y + o.vy * dt, h = o.heading + turn;
  if (!blocked || !obstructed(o, x, y, h, blocked) || obstructed(o, o.x, o.y, o.heading, blocked)) {
    o.x = x; o.y = y; o.heading = h;
    return;
  }
  // Preserve travel along a wall. If only a rotating corner clipped it,
  // cancel the rotation and let the car move clear.
  o.spin = 0;
  if (!obstructed(o, x, o.y, o.heading, blocked)) o.x = x;
  if (!obstructed(o, o.x, y, o.heading, blocked)) o.y = y;
  const dx = o.x === x ? 0 : o.vx, dy = o.y === y ? 0 : o.vy;
  const closing = hypot(dx, dy);
  if (closing) {
    impact(o, dx / closing, dy / closing, closing);
    o.vx -= dx * 1.12;
    o.vy -= dy * 1.12;
  }
}

function shift(o, x, y, blocked) {
  if (o.fixed) return false;
  if (blocked && obstructed(o, o.x + x, o.y + y, o.heading, blocked) &&
      !obstructed(o, o.x, o.y, o.heading, blocked)) return false;
  o.x += x; o.y += y;
  return true;
}

// Find the shortest separating axis of two oriented boxes, then a single
// contact on the overlapping faces. Normal points from a to b. Express
// the lever arms in normal and clockwise tangent coordinates.
export function collide(a, b, blocked) {
  const x = b.x - a.x, y = b.y - a.y;
  if (abs(x) > 28 || abs(y) > 28) return;
  if (a.z > b.z + (b.kind === "truck" ? 11 : 5) || b.z > a.z + (a.kind === "truck" ? 11 : 5)) return;
  const sa = sin(a.heading), ca = cos(a.heading), sb = sin(b.heading), cb = cos(b.heading);
  const la = a.size / 2, lb = b.size / 2, wa = width(a), wb = width(b);
  const u = abs(sa * cb - ca * sb), v = abs(sa * sb + ca * cb);
  let depth = Infinity, nx, ny, an, bn;
  function axis(i, j, ra, rb) {
    const d = x * i + y * j, gap = ra + rb - abs(d);
    if (gap <= 0) return false;
    if (gap < depth) {
      const side = d < 0 ? -1 : 1;
      depth = gap; nx = i * side; ny = j * side;
      an = ra - gap / 2; bn = gap / 2 - rb;
    }
    return true;
  }
  if (!axis(sa, ca, la, v * lb + u * wb) || !axis(ca, -sa, wa, u * lb + v * wb) ||
      !axis(sb, cb, v * la + u * wa, lb) || !axis(cb, -sb, u * la + v * wa, wb)) return;

  const ma = inverseMass(a), mb = inverseMass(b), share = ma / (ma + mb);
  const dx = nx * depth, dy = ny * depth;
  if (!shift(a, -dx * share, -dy * share, blocked)) shift(b, dx, dy, blocked);
  else if (mb && !shift(b, dx * (1 - share), dy * (1 - share), blocked)) shift(a, -dx * (1 - share), -dy * (1 - share), blocked);
  if (!b.fixed) { b.loose = true; b.damage ??= undamaged(); }

  const offset = x * ny - y * nx;
  // A nearly parallel edge shares the load across its overlap. At a
  // steeper angle the incident corner takes the load.
  function face(s, c, l, w, direction) {
    const end = s * nx + c * ny, side = c * nx - s * ny;
    if (abs(end) < .04) return [-l, l];
    if (abs(side) < .04) return [-w, w];
    const t = direction * (-side * sign(end) * l + end * sign(side) * w);
    return [t, t];
  }
  const [al, ar] = face(sa, ca, la, wa, 1), [bl, br] = face(sb, cb, lb, wb, -1);
  const at = (max(al, offset + bl) + min(ar, offset + br)) / 2, bt = at - offset;
  const vx = a.vx - b.vx, vy = a.vy - b.vy;
  const closing = vx * nx + vy * ny - at * a.spin + bt * b.spin;
  if (closing <= 0) return;
  const ia = 3 * ma / (la * la + wa * wa), ib = 3 * mb / (lb * lb + wb * wb);
  const impulse = (closing < 4 || b.bike ? 1 : 1.16) * closing / (ma + mb + at * at * ia + bt * bt * ib);
  // Tangent velocity after the normal impulse has started both bodies turning.
  const slide = vx * ny - vy * nx + an * (a.spin + ia * at * impulse) - bn * (b.spin - ib * bt * impulse);
  const friction = limit(slide / (ma + mb + an * an * ia + bn * bn * ib), impulse * .45);
  const jx = impulse * nx + friction * ny, jy = impulse * ny - friction * nx;
  a.vx -= jx * ma; a.vy -= jy * ma;
  a.spin = limit(a.spin + ia * (at * impulse - an * friction), 2.4);
  if (!b.fixed) {
    b.vx += jx * mb; b.vy += jy * mb;
    b.spin = limit(b.spin - ib * (bt * impulse - bn * friction), 2.4);
    impact(b, -nx, -ny, impulse * mb, -bt);
  }
  if (!b.bike) impact(a, nx, ny, impulse * ma, at);
}

export { width as vehicleWidth, impact as dentVehicle, shift as shiftVehicle };
