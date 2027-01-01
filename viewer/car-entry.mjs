// Measure from the edge of the body, in street feet. A truck can be within
// reach at its bumper while the middle is still more than ten feet away.
export function nearbyCar(...args) {
  return carCandidate(...args)?.body;
}

export function carCandidate({ x, y }, yaw, traffic, parked, clear) {
  const east = Math.sin(yaw), north = Math.cos(yaw);
  let best = Infinity, found;
  function check(body, point) {
    const dx = point.x - x, dy = point.y - y;
    if (Math.abs(dx) > 25 || Math.abs(dy) > 25) return;
    const s = Math.sin(point.heading), c = Math.cos(point.heading);
    const width = body.kind === "plaid" ? 3.26 : body.kind === "truck" ? 4.1 : body.car?.service === "ambulance" ? 3.75 : 3.1;
    const end = Math.max(0, Math.abs(dx * s + dy * c) - body.size / 2);
    const side = Math.max(0, Math.abs(dx * c - dy * s) - width);
    const gap = Math.hypot(end, side);
    if (gap > 5) return;
    // Turning toward one of two adjacent cars should select it. A car at
    // your shoulder is still reachable when looking along the street.
    const facing = (dx * east + dy * north) / (Math.hypot(dx, dy) || 1);
    const score = gap - 1.8 * facing;
    if (score >= best || !clear(x, y, dx, dy, point.z)) return;
    found = body;
    best = score;
  }
  for (const o of traffic) {
    // Passing traffic shouldn't flash an invitation for a single frame.
    if (!o.away && Math.abs(o.speed) <= 10 * 1.467) check(o, o.pose);
  }
  for (const o of parked) check(o, o);
  return found && { body: found, score: best };
}

// Borrowable illustrations have no scheduled trip. Keep their own body,
// color, bearing and exact parking position when handing them to Drive.
export function curbCar(curb) {
  const { x, y, heading, kind, size, id } = curb;
  return {
    id: kind === "plaid" ? id : "avenue-" + id, curb, kind, size, pose: { x, y, heading }, d: 0,
    car: { service: null }, parked: true, speed: 0, away: 0, age: 1,
  };
}

// Several unrelated rides share the car camera and the ride.car flag.
// Include both passenger and driver views, and the car commute only.
export function inCar(ride) {
  return !!ride?.car && !ride.boat && !ride.rider &&
    (!ride.trip || (ride.trip.mode === "drive" && !ride.route?.bus));
}
