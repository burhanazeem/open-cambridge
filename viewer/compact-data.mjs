// Browser copies of the map files. Coordinates are stored as steps from the
// point before, which gzip packs much smaller, and viewer/context.js adds them
// up again. The originals stay as they are for scripts, tests and other tools.
//   node viewer/compact-data.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { isLine } from "./compact-lines.mjs";

const home = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const COMPACT = Object.fromEntries(["sites.dat", "streets.json.gz", "porches.json.gz",
  "ancillaries.json.gz", "sidewalks.json.gz", "neighborhood-paint.json.gz"]
  .map((file) => ["walk/" + file, "walk/compact/" + file.replace(/\..*/, ".json.gz")]));

const steps = (v) => Array.isArray(v) ? (isLine(v) ? v.map((n, i) => (i < 2 ? n : n - v[i - 2])) : v.map(steps))
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, steps(x)])) : v;

export const compact = (data) => JSON.stringify({ steps: 1, data: steps(data) });

export function writeCompact(root = home) {
  mkdirSync(join(root, "walk/compact"), { recursive: true });
  for (const [from, to] of Object.entries(COMPACT)) {
    const text = compact(JSON.parse(gunzipSync(readFileSync(join(root, from))))), path = join(root, to);
    // Another zlib can pack the same text into different bytes. Keep the file then.
    if (existsSync(path) && gunzipSync(readFileSync(path)).toString() === text) continue;
    writeFileSync(path, gzipSync(text, { level: 9 }));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) writeCompact();
