// See walk/SKY.md for coordinates, time standards and how to check the sky.
import { BaryState, Body, C_AUDAY, Equator, MakeTime, Observer, Rotation_EQJ_HOR } from "astronomy-engine";
import { Matrix3, Vector3 } from "three";
import { gridHeading, latLng } from "./streetlinks.mjs";

const rad = Math.PI / 180, auKm = 149597870.7;

// Astronomy Engine's columns are north, west, zenith components of each
// J2000 basis vector. Walk uses grid east, up, grid south. Grid north is a
// little clockwise of true north here, which matters even at street scale.
export function skyAt(ms, x, y) {
  const { lat, lng } = latLng(x, y);
  const observer = new Observer(lat, lng, 0);
  const time = MakeTime(new Date(ms));
  const convergence = gridHeading(x, y, 0, 1) * rad;
  const c = Math.cos(convergence), s = Math.sin(convergence);
  const rotation = new Matrix3().fromArray(Rotation_EQJ_HOR(time, observer).rot.flatMap(
    ([north, west, up]) => [-west * c - north * s, up, west * s - north * c],
  ));
  function body(which, radiusKm) {
    // Use topocentric J2000 coordinates. The same rotation accounts for
    // precession, nutation and the Earth's rotation exactly once.
    const { vec, dist } = Equator(which, time, observer, false, true);
    const direction = new Vector3(vec.x, vec.y, vec.z).applyMatrix3(rotation).normalize();
    const altitude = Math.asin(direction.y) / rad;
    const azimuth = (Math.atan2(direction.x, -direction.z) / rad + convergence / rad + 360) % 360;
    return { direction, altitude, azimuth, radius: Math.asin(radiusKm / (auKm * dist)), dist };
  }
  const sun = body(Body.Sun, 695700);
  const moon = body(Body.Moon, 1737.4);
  // The light source as seen from the Moon. Using both distances also
  // orients a thin crescent correctly near conjunction.
  moon.light = sun.direction.clone().multiplyScalar(sun.dist)
    .addScaledVector(moon.direction, -moon.dist).normalize();
  moon.fraction = (1 - moon.light.dot(moon.direction)) / 2;
  const right = moon.direction.clone().cross(new Vector3(0, 1, 0)).normalize();
  const up = right.clone().cross(moon.direction);
  moon.limb = Math.atan2(-up.dot(moon.light), right.dot(moon.light)) / rad;
  // Earth's barycentric velocity in units of c gives first-order annual
  // aberration for distant stars. Equator already handles the solar system.
  const earth = BaryState(Body.Earth, time);
  const aberration = new Vector3(earth.vx, earth.vy, earth.vz).divideScalar(C_AUDAY);
  return { sun, moon, rotation, years: time.tt / 365.25, aberration, x, y };
}
