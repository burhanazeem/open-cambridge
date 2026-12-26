// Only bundle Walk's existing search, decompressor and fallback geometry.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../viewer/", import.meta.url));
const read = name => readFileSync(root + name, "utf8").trim();
const code = execFileSync(root + "node_modules/.bin/esbuild", [
  "--format=esm", "--bundle", "--minify", "--platform=browser", "--legal-comments=none",
], {
  cwd: root,
  input: `export { createMapSearch } from "./baseline-search.mjs";
    export { dataFile } from "./context.js";
    export { dimensions, fallback } from "./building-geometry.mjs";`,
});
const built = "/*! " + read("MINISEARCH-LICENSE") + "\n\n" + read("EARCUT-LICENSE") + " */\n" + code;
const out = new URL("library.mjs", import.meta.url);
if (process.argv.includes("--check")) {
  if (readFileSync(out, "utf8") !== built) throw Error("Run node postcards/build.mjs");
} else writeFileSync(out, built);
