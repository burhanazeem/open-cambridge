// List every building with its own drawing in Walk. The packed building
// models (house-models.mjs) must never replace one of these.
// node viewer/custom-rows.mjs prints {row: reason}.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { eastBuilding } from "./campus/east-plan.mjs";
import { westBuilding } from "./campus/west-plan.mjs";

const root = new URL("../", import.meta.url);
const { outputFiles: [{ contents }] } = await build({
  stdin: {
    resolveDir: fileURLToPath(new URL(".", import.meta.url)),
    contents: `
      export { readCity } from "./context.js";
      export { isAvenueStudy } from "./avenue.mjs";
      export { districts } from "./districts.mjs";
      export { drawnHere } from "./harvard-square.js";
      export { landmarks } from "./campus/landmarks.mjs";
      export { foundryRow } from "./foundry.mjs";
      export { photographed, selectPilot } from "./pilot.js";`,
  },
  bundle: true, platform: "node", format: "esm", write: false,
});
const api = await import("data:text/javascript;base64," + Buffer.from(contents).toString("base64"));

// A district drawing can opt into one independently checked model. On a
// missing or edited spec, protect the existing drawing on the City walls.
// Other protections (published observations, landmarks, etc.) still win.
export function fitsModel(row, study) {
  if (!study.fittedModel) return false;
  const path = new URL("building-models/specs/" + row + ".json", root);
  if (!existsSync(path)) return false;
  const source = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  return createHash("sha256").update(source).digest("hex") === study.fittedModel;
}

export async function customRows() {
  const request = globalThis.fetch;
  globalThis.fetch = async (path) => new Response(readFileSync(new URL(path.split("?")[0], root)));
  const { B } = await api.readCity().finally(() => { globalThis.fetch = request; });
  const custom = new Map();
  const claim = (row, why) => custom.has(+row) || custom.set(+row, why);
  for (const [row] of JSON.parse(readFileSync(new URL("walk/memorial-buildings.json", root)))) claim(row, "Memorial Drive");
  for (const { studies } of api.districts) for (const [row, study] of Object.entries(studies))
    if (!fitsModel(row, study)) claim(row, "district");
  // Only measured elevations reserve a drawing. The ordinary visual
  // defaults in homes/rows.json can give way to a new building model.
  const homes = JSON.parse(readFileSync(new URL("viewer/homes/links.json", root)));
  for (const row of Object.keys(homes)) claim(row, "residential elevation");
  // The original studies are generated. One reconstructed from photographs
  // of the building itself replaces its study. See photographed in pilot.js.
  const pilot = new Set(api.selectPilot(0, 0, Infinity, api.photographed).map((site) => site.id));
  const landmarks = new Set(api.landmarks.map((l) => l.site.row));
  claim(api.foundryRow, "Foundry");
  for (const b of B) {
    if (pilot.has(b[0])) claim(b[4], "original study");
    if (api.isAvenueStudy(b)) claim(b[4], "Massachusetts Avenue");
    if (api.drawnHere(b)) claim(b[4], "Harvard Square");
    if (landmarks.has(b[4])) claim(b[4], "landmark");
    // A published observation about the outside outranks a model's guess.
    if (b[9]) claim(b[4], "exterior record");
  }
  // Equipment footprints sit on specific City roof planes. A replacement
  // shell skips commercialRoofs in houses.js, even when its height is close.
  const equipment = JSON.parse(readFileSync(new URL("viewer/commercial-roofs.json", root)));
  for (const row of Object.keys(equipment)) claim(row, "surveyed roof");
  // Keep the working surfaces available for residential front drawings.
  // A retained neighboring shell can be a secondary solid with no frontage of its own.
  const neighborWalls = JSON.parse(readFileSync(new URL("viewer/homes/neighbor-walls.json", root)));
  for (const b of B) if (neighborWalls[b[4]] === b[0]) claim(b[4], "Neighbor clearance");
  const cityWalls = JSON.parse(readFileSync(new URL("viewer/homes/city-walls.json", root)));
  for (const b of B) {
    if (Object.hasOwn(cityWalls, b[4]) && cityWalls[b[4]] === b[0]) claim(b[4], "City walls");
    if (eastBuilding(b) || westBuilding(b)) claim(b[4], "MIT area illustration");
  }
  return custom;
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(Object.fromEntries([...await customRows()].sort((a, b) => a[0] - b[0]))));
