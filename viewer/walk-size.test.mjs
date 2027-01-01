import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url));
const page = read("walk.html").toString();

// Pages serves scripts and JSON with gzip. Files that are packed already go as they are.
const wire = (file) => /\.(gz|dat|webp|png|jpg)$/.test(file) ? read(file).length : gzipSync(read(file)).length;
const files = (urls) => [...new Set(urls.map((url) => url.split("?")[0]))];
const opening = JSON.parse(/const files = (\{.*?\}), plain = /.exec(page)[1]);
const hints = [...page.matchAll(/<link\b[^>]*rel="preload"[^>]*as="fetch"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
const app = /walk\/app\.js\?v=\w+/.exec(page)[0];

// Megabytes that each view asks for before it opens, as listed in walk.html.
// Elevation, survey tiles and pictures come later and are not counted. If a
// change is worth more, raise its limit in the same pull request and say why.
const LIMITS = { geometry: 11.3, illustrated: 14.4 };

for (const [view, limit] of Object.entries(LIMITS)) test("the " + view + " view keeps its opening download under " + limit + " MB", () => {
  const list = files([app, ...hints, ...opening.geometry, ...(view === "illustrated" ? opening.illustrated : [])]);
  assert.ok(list.length > 5);
  const sizes = list.map((file) => [wire(file) / 1e6, file]).sort((a, b) => b[0] - a[0]);
  const total = sizes.reduce((n, [mb]) => n + mb, 0);
  assert.ok(total <= limit, total.toFixed(2) + " MB. Largest: " + sizes.slice(0, 6).map(([mb, f]) => f + " " + mb.toFixed(2)).join(", "));
});
