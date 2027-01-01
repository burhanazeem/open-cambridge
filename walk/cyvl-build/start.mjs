// First step for a new stretch of street: what the other scripts need from Walk, written to the folder you run it in.
// usage: node start.mjs /path/to/open-cambridge   writes grid.json (longitude and latitude to Walk's feet) and sites.json (building footprints)
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const project = resolve(process.argv[2]);
const { local } = await import(pathToFileURL(project + "/viewer/rail.js"));

// The scan and photos are in WGS 84, which follows the global frame (ITRF). Cambridge GIS uses NAD83, which moves
// with the North American plate. Here the two are about 4 feet apart. These are the 14 parameters NOAA publishes
// for ITRF2014 to NAD83(2011) in its HTDP software, at the date of the scan.
const RAD = Math.PI / 180, A = 6378137, F = 1 / 298.257222101, E2 = F * (2 - F);
const T = 2026.8 - 2010, MAS = RAD / 3600e3;
const SHIFT = [1.0053 + 0.0008 * T, -1.9092 - 0.0006 * T, -0.5416 - 0.0014 * T];
const [RX, RY, RZ] = [26.7814 + 0.0667 * T, -0.4203 - 0.7574 * T, 10.9321 - 0.0513 * T].map((v) => v * MAS);
const SCALE = 1 + (0.37 - 0.07 * T) * 1e-9;
function toNad83(lon, lat) {
  const p = lat * RAD, l = lon * RAD, n = A / Math.sqrt(1 - E2 * Math.sin(p) ** 2);
  const x = n * Math.cos(p) * Math.cos(l), y = n * Math.cos(p) * Math.sin(l), z = n * (1 - E2) * Math.sin(p);
  const X = SHIFT[0] + SCALE * x + RZ * y - RY * z, Y = SHIFT[1] - RZ * x + SCALE * y + RX * z,
    Z = SHIFT[2] + RY * x - RX * y + SCALE * z;
  const r = Math.hypot(X, Y);
  let q = Math.atan2(Z, r * (1 - E2));
  for (let i = 0; i < 6; i++) q = Math.atan2(Z + E2 * A / Math.sqrt(1 - E2 * Math.sin(q) ** 2) * Math.sin(q), r);
  return [Math.atan2(Y, X) / RAD, q / RAD];
}
// The grid covers Central Square. Move it for another part of the city.
const grid = [];
for (let lat = 42.3625; lat < 42.3682; lat += 0.0006)
  for (let lon = -71.1075; lon < -71.0985; lon += 0.0009) grid.push([lat, lon, ...local(...toNad83(lon, lat)).slice(0, 2)]);
writeFileSync("grid.json", JSON.stringify(grid));
let raw = readFileSync(project + "/walk/sites.dat");
try { raw = gunzipSync(raw); } catch {}
const sites = JSON.parse(raw);
writeFileSync("sites.json", JSON.stringify(sites.B || sites.buildings || sites));
console.log(grid.length, "grid points");
