// The circuit shares Walk’s local GIS and waterfront cache. Build only the race page and entry point.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(resolve(root, file), "utf8");
const digest = (b) => createHash("sha256").update(b).digest("hex").slice(0, 12);
const bundle = await build({
  absWorkingDir: root,
  entryPoints: ["viewer/circuit.mjs"],
  bundle: true,
  write: false,
  minify: true,
  platform: "browser",
  banner: {
    js: ["BOSTON-DRIVE", "THREE", "EARCUT"]
      .map((n) => "/*! " + read("viewer/" + n + "-LICENSE").trim() + " */")
      .join("\n"),
  },
});
const js = bundle.outputFiles[0].text
  .replaceAll("@@SITES_MAP@@", digest(readFileSync(resolve(root, "walk/compact/sites.json.gz"))))
  .replaceAll("@@SITES@@", digest(readFileSync(resolve(root, "walk/sites.dat"))))
  .replaceAll("@@MEMORIAL@@", digest(readFileSync(resolve(root, "walk/memorial-buildings.json"))));
writeFileSync(resolve(root, "walk/circuit.js"), js);
writeFileSync(
  resolve(root, "circuit.html"),
  read("viewer/circuit.html").replace("@@GAME@@", "walk/circuit.js?v=" + digest(js)),
);
console.log("Charles Circuit · " + digest(js));
