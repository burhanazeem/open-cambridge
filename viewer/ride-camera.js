// Ride the drawn vehicle, never another trip using the same bus or train.
// All coordinates are in the viewer's local feet. Heading is clockwise from north.
export function riding(target, vehicle) {
  return Boolean(target?.vehicleId && target.tripId && target.route &&
    target.vehicleId === vehicle.id && target.tripId === vehicle.tripId && target.route === vehicle.route);
}

export function rideHeading(yaw, heading, dt) {
  if (yaw == null) return heading;
  const turn = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
  return Math.abs(turn) < 0.001 ? yaw : yaw + turn * (1 - Math.exp(-5 * dt));
}

// Keep the lead car in the open part of the screen, above the phone sheet or
// beside the desktop board. Pitch down for an X-ray and keep the eye above ground.
export function frameRide(cam, { pose, yaw, orbit, elevation, zoom, rail }, panel, width, height) {
  // lift is world Y at the vehicle base. A tunnel can be above sea level.
  const { at: [x, y], lift = 0, depth = 0 } = pose;
  const sheet = panel && panel.width > width * 0.6;
  const dx = panel && !sheet ? panel.right / 2 : 0;
  const dy = sheet ? Math.max(0, height - panel.top - 100) / 2 : 0;
  cam.setViewOffset(width, height, -dx, dy, width, height);
  const range = zoom * (rail ? 125 : 72) * (sheet ? 1.25 : 1);
  const pitch = Math.max(0.18, Math.min(1.48, (depth > 0 ? 1.22 : 0.56) + elevation));
  const back = Math.cos(pitch) * range;
  cam.position.set(
    x - Math.sin(yaw + orbit) * back,
    lift + depth + 6 + Math.sin(pitch) * range,
    -y + Math.cos(yaw + orbit) * back,
  );
  cam.lookAt(x, lift + 6, -y);
}
