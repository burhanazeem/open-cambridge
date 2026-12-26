import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { frameRide, rideHeading, riding } from "./ride-camera.js";

test("an actual vehicle, trip and route are all required", () => {
  const target = { vehicleId: "bus", tripId: "trip", route: "70" };
  const vehicle = { id: "bus", tripId: "trip", route: "70" };
  assert.equal(riding(target, vehicle), true);
  for (const field of ["id", "tripId", "route"]) {
    assert.equal(riding(target, { ...vehicle, [field]: "other" }), false);
  }
  assert.equal(riding({}, {}), false);
  assert.equal(riding(undefined, vehicle), false);
});

test("a ride eases across north by the shorter turn", () => {
  assert.equal(rideHeading(null, 1.2, 0), 1.2);
  const yaw = rideHeading(-Math.PI + 0.1, Math.PI - 0.1, 0.1);
  assert.ok(yaw < -Math.PI + 0.1 && yaw > -Math.PI - 0.1);
});

test("camera frames the drawn center in the visible canvas for bus, elevated and underground rides", () => {
  for (const [width, height, panel] of [[1240, 880, { right: 376, width: 360 }], [390, 844, { top: 510, width: 366 }]]) {
    for (const [lift, depth] of [[-120, 120], [37, 45], [0, 0], [32, 0]]) {
      const camera = new PerspectiveCamera(66, width / height, 0.35, 1450);
      const ride = { pose: { at: [900, 325], lift, depth }, yaw: 0, orbit: 0, elevation: 0, zoom: 1, rail: !!lift };
      frameRide(camera, ride, panel, width, height);
      assert.ok(camera.position.y > lift + depth, "camera above ground and rail");
      assert.ok(camera.position.z > -325, "behind the northbound vehicle");
      if (ride.rail) assert.equal(camera.position.z + 325 < 60, depth > 0, "only tunnels use the steeper view");
      camera.updateMatrixWorld();
      const center = new Vector3(900, lift + 6, -325).project(camera);
      const x = (1 + center.x) * width / 2, y = (1 - center.y) * height / 2;
      assert.ok(Math.abs(x - (width + (panel.right || 0)) / 2) < 1e-6);
      assert.ok(Math.abs(y - (panel.top ? panel.top + 100 : height) / 2) < 1e-6);
      assert.ok(center.z > -1 && center.z < 1);
    }
  }
});
