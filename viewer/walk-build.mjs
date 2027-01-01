// Bundle Walk. street_build.py calls this after it writes the city data. It also
// runs alone, from the checked-in data, when only viewer code has changed:
//   node viewer/walk-build.mjs
//
// walk/app.js holds what every visit needs. Each file in viewer/packs/ becomes a
// script in walk/packs/ that Walk fetches on demand (viewer/walk-packs.mjs). A new
// house or district joins the pack that already imports its registry. Large JSON
// inside a pack stays in its checked-in file and is fetched beside it.
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { buildRiverProfiles } from "./river-profiles-build.mjs";
import { districtStudy } from "./districts.mjs";
import { writeCompact } from "./compact-data.mjs";

const home = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LARGE = 16 * 1024; // bytes of JSON worth a request of its own
// A pack's module may read this file only once the pack named here is in. Until
// then it gets an empty object (viewer/walk-data.mjs).
export const LATER = { "walk/memorial-ground.json": "riverside" };

const digest = (bytes, n = 12) => createHash("sha256").update(bytes).digest("hex").slice(0, n);
const slashes = (path) => path.replaceAll("\\", "/");

// Towns past the city line that Walk can draw as scenery. Each has its own file in neighbors/.
export function neighbors(root = home) {
  return readdirSync(join(root, "neighbors")).filter((f) => f.endsWith(".json")).sort().map((file) => {
    const stem = file.slice(0, -5), town = JSON.parse(readFileSync(join(root, "neighbors", file), "utf8"));
    const [data, picture] = [".json.gz", "-ground.webp"].map((end) => {
      const path = "walk/neighbors/" + stem + end;
      return path + "?v=" + digest(readFileSync(join(root, path)));
    });
    const { near } = JSON.parse(gunzipSync(readFileSync(join(root, "walk/neighbors", stem + ".json.gz"))));
    return { name: town.name, across: town.across ?? false, near, data, picture };
  });
}

// Small tables that the page needs before, or instead of, the files they come from.
export function tables(root = home) {
  const { B } = JSON.parse(gunzipSync(readFileSync(join(root, "walk/sites.dat"))));
  const bank = JSON.parse(readFileSync(join(root, "walk/memorial-buildings.json"), "utf8"));
  // In the illustration the older waterfront studies can have different
  // heights from the catalog. Keep their silhouettes on the horizon too.
  // Limit this to matching IDs with no registered survey mesh.
  const missing = new Map(B.filter((b) => !b[6]).map((b) => [b[4], b[0]]));
  const top = (xyz) => xyz.reduce((h, v, i) => (i % 3 === 2 ? Math.max(h, v) : h), -Infinity) / 10;
  return {
    OC_BANK_PEAKS: bank.filter((b) => missing.get(b[0]) === b[7]).map((b) => [b[0], top(b[5])]),
    OC_NEIGHBORS: neighbors(root),
    // Near a subway entrance, offer boarding without loading the schedule.
    OC_SUBWAY_DOORS: Object.entries(JSON.parse(readFileSync(join(root, "data/subway-timetable.json"))).stations)
      .map(([id, s]) => [id, s.name, Object.values(s.entrances)]),
    OC_BANK_ROWS: bank.map((b) => b[0]),
    // A string define stays in the drawings pack. An object define would
    // load the illustrated profiles on every visit, even in Geometry.
    OC_RIVER_PROFILES: JSON.stringify(buildRiverProfiles(bank)),
    // Reuse the two existing Carleton studies at the Kendall station without
    // loading the whole river inventory inland or duplicating their heights.
    OC_CARLETON: bank.filter((b) => b[0] === 18211 || b[0] === 18213),
    // A district study can give a building on a shared lot its own door number.
    // Geometry shows that number too, without loading the study.
    OC_DOORS: B.map((b) => [b[4], b[0], districtStudy(b)?.address]).filter((d) => d[2]),
  };
}

// Everything a module imports, directly or not. Dynamic imports start a pack, so they do not count.
function reach(inputs, from) {
  const seen = new Set(), queue = [from];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const i of inputs[file].imports) if (!i.external && i.kind !== "dynamic-import") queue.push(i.path);
  }
  return seen;
}

export async function bundleWalk(root = home) {
  const define = Object.fromEntries(Object.entries(tables(root)).map(([k, v]) => [k, JSON.stringify(v)]));
  const options = {
    absWorkingDir: root, entryPoints: { app: "viewer/walk.js" }, outdir: "walk", chunkNames: "packs/[name]-[hash]",
    bundle: true, splitting: true, format: "esm", platform: "browser", minify: true, write: false, metafile: true,
    logLevel: "warning", define,
  };
  // District gravel borrows only the river paths' surface. Point it at that
  // module so an inland block does not carry every path along the river.
  const gravel = {
    name: "gravel",
    setup: (b) => b.onResolve({ filter: /^\.\/memorial-paths\.mjs$/ }, ({ importer }) =>
      /[\\/]district-gravel\.mjs$/.test(importer) ? { path: join(root, "viewer/memorial-surface.mjs") } : undefined),
  };
  // First pass: find what every visit needs, and what each pack adds.
  const { inputs } = (await build({ ...options, plugins: [gravel] })).metafile;
  const always = reach(inputs, "viewer/walk.js");
  const packs = Object.keys(inputs).filter((f) => f.startsWith("viewer/packs/")).sort();
  const reached = new Map(packs.map((f) => [f, reach(inputs, f)]));
  const slots = new Set(Object.keys(inputs).filter((f) => f.endsWith(".json") && !always.has(f) && !f.includes("node_modules")
    && (f in LATER || statSync(join(root, f)).size >= LARGE)));
  for (const file of Object.keys(LATER)) if (!slots.has(file)) throw Error(file + " no longer waits for a pack");

  // Second pass. Every pack also names the shared part of the first view, so
  // esbuild writes that part as one script instead of one per combination.
  const shared = [...always].filter((f) => packs.some((p) => reached.get(p).has(f))).sort();
  const split = {
    name: "split",
    setup(b) {
      b.onLoad({ filter: /\.json$/ }, ({ path }) => {
        const file = slashes(relative(root, path));
        if (!slots.has(file)) return;
        const from = JSON.stringify(slashes(join(root, "viewer/walk-data.mjs")));
        return { loader: "js", resolveDir: dirname(path),
          contents: `import { slot } from ${from};\nexport default slot(${JSON.stringify(file)}${file in LATER ? ", true" : ""});` };
      });
      b.onLoad({ filter: /[\\/]viewer[\\/]packs[\\/][^\\/]+\.mjs$/ }, ({ path }) => ({
        loader: "js", resolveDir: dirname(path), contents: readFileSync(path, "utf8") +
          '\nimport "walk:shared";\nexport { supply } from "../walk-data.mjs"; // names the shared code this pack runs on\n' }));
      b.onResolve({ filter: /^walk:shared$/ }, () => ({ path: "shared", namespace: "walk" }));
      b.onLoad({ filter: /.*/, namespace: "walk" }, () => ({ loader: "js", resolveDir: root,
        contents: shared.map((f) => "import " + JSON.stringify("./" + f) + ";").join("\n") }));
    },
  };
  // Three and plain JSON have no side effects, so listing them does nothing. That is harmless.
  const { outputFiles, metafile } = await build({ ...options, plugins: [gravel, split], logOverride: { "ignored-bare-import": "silent" } });
  const text = new Map(outputFiles.map((f) => [slashes(relative(root, f.path)), f.text]));

  // Give each script a name that lasts from one build to the next. A script that
  // several packs share is named for them. Its version goes in the query.
  const outputs = metafile.outputs, name = new Map();
  const scripts = (file, seen = new Set()) => {
    if (!seen.has(file)) {
      seen.add(file);
      for (const i of outputs[file].imports) if (i.kind !== "dynamic-import" && !i.external) scripts(i.path, seen);
    }
    return seen;
  };
  const entry = new Map(Object.entries(outputs).filter(([, o]) => o.entryPoint).map(([f, o]) => [o.entryPoint, f]));
  const app = entry.get("viewer/walk.js"), first = scripts(app);
  const title = (pack) => pack.slice("viewer/packs/".length, -".mjs".length);
  name.set(app, "walk/app.js");
  for (const pack of packs) name.set(entry.get(pack), "walk/packs/" + title(pack) + ".js");
  for (const file of Object.keys(outputs)) {
    if (name.has(file)) continue;
    const users = packs.filter((p) => scripts(entry.get(p)).has(file)).map(title);
    const base = first.has(file) ? (users.length === packs.length ? "core" : "core-" + users.join("-")) : users.join("-");
    let path = "walk/packs/" + base + ".js";
    for (let n = 2; [...name.values()].includes(path); n++) path = "walk/packs/" + base + "-" + n + ".js";
    name.set(file, path);
  }

  const versions = new Map();
  const version = (file) => {
    if (!versions.has(file)) versions.set(file, digest(readFileSync(join(root, file))));
    return versions.get(file);
  };
  // The survey tiles are cut with the city data and share its version.
  const dated = (s) => s.replace(/([\w./-]+)\?v=@@[A-Z_]+@@/g, (_, file) => file + "?v=" + version(file))
    .replaceAll("@@SITES@@", () => version("walk/sites.dat"));
  const notice = readFileSync(join(root, "viewer/BOSTON-DRIVE-LICENSE"), "utf8").trim();
  const done = new Map(), href = (file) => name.get(file) + "?v=" + digest(done.get(file));
  let manifest;
  function finish(file, chain = []) {
    if (done.has(file)) return;
    if (chain.includes(file)) throw Error("These scripts import each other: " + [...chain, file].join(" → "));
    let js = text.get(file);
    for (const i of outputs[file].imports) {
      if (i.external) continue;
      finish(i.path, [...chain, file]);
      const from = "./" + slashes(relative(dirname(file), i.path)), to = "./" + slashes(relative(dirname(name.get(file)), name.get(i.path)));
      if (!js.includes('"' + from + '"')) throw Error("Expected " + from + " in " + file);
      js = js.replaceAll('"' + from + '"', () => '"' + to + "?v=" + digest(done.get(i.path)) + '"');
    }
    if (file === app) {
      manifest = Object.fromEntries(packs.map((p) => [title(p), {
        scripts: [...scripts(entry.get(p))].filter((f) => !first.has(f)).map(href),
        data: [...reached.get(p)].filter((f) => slots.has(f) && (LATER[f] ?? title(p)) === title(p)).sort().map((f) => [f, version(f)]),
      }]));
      if (js.split('"@@PACKS@@"').length !== 2) throw Error("Expected one pack list in walk/app.js");
      js = js.replace('"@@PACKS@@"', () => JSON.stringify(manifest));
    }
    done.set(file, "/*! " + (file === app ? notice : "Part of Walk. The notice for code from Boston Drive is in walk/app.js.") + " */\n" + dated(js));
  }
  for (const file of Object.keys(outputs)) finish(file);

  // The page asks for the first view's scripts and data while app.js downloads.
  const opening = (list, ...names) => [...list, ...names.flatMap((n) => [...manifest[n].scripts, ...manifest[n].data.map(([f, v]) => f + "?v=" + v)])];
  const core = [...first].filter((f) => f !== app).map(href);
  const page = dated(readFileSync(join(root, "viewer/walk.html"), "utf8")
    .replace("@@APP@@", () => "walk/app.js?v=" + digest(done.get(app), 10))
    .replace('"@@OPENING@@"', () => JSON.stringify({ geometry: opening(core, "models"), illustrated: opening([], "drawings").filter((f) => !opening(core, "models").includes(f)) })));
  const files = new Map([...done].map(([file, js]) => [name.get(file), js]));
  files.set("walk.html", page);
  for (const [file, s] of files) {
    const left = /@@[A-Z_]+@@/.exec(s);
    if (left) throw Error(left[0] + " is still in " + file);
    if (s.includes("\r")) throw Error(file + " has Windows line endings");
  }
  return { files, manifest, first: [...first].map((f) => name.get(f)), inputs, always };
}

export async function writeWalk(root = home) {
  writeCompact(root);
  const { files, first } = await bundleWalk(root), dir = join(root, "walk/packs");
  mkdirSync(dir, { recursive: true });
  for (const old of readdirSync(dir)) if (!files.has("walk/packs/" + old)) rmSync(join(dir, old));
  for (const [file, s] of files) writeFileSync(join(root, file), s);
  const size = (list) => (list.reduce((n, f) => n + Buffer.byteLength(files.get(f)), 0) / 1e6).toFixed(2) + " MB";
  const rest = [...files.keys()].filter((f) => f.endsWith(".js") && !first.includes(f));
  console.log("Walk · " + size(first) + " of script at the start, " + size(rest) + " in packs");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await writeWalk();
