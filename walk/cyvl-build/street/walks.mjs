import { readFileSync, writeFileSync } from "node:fs";
const R = process.argv[2]; const { readCity } = await import(R + "/viewer/context.js");
globalThis.fetch = async (p) => new Response(readFileSync(R + "/" + String(p).split("?")[0]));
const { streets } = await readCity(); console.log(Object.entries(streets).map(([k, v]) => k + ":" + (v?.length ?? typeof v)).join(" "));
const near = (r) => r[0] > 13000 && r[0] < 37000 && r[1] < -36000 && r[1] > -62000;
const out = []; for (const k of ["walks", "islands"]) for (const p of streets[k] ?? []) { const ring = Array.isArray(p[0]) ? p[0] : p; if (near(ring)) out.push(ring); }
console.log(out.length, JSON.stringify(streets.markings[0]).slice(0, 120)); writeFileSync(process.argv[3], JSON.stringify(out));
writeFileSync(process.argv[3].replace("walks", "marks"), JSON.stringify(streets.markings.filter((m) => near(m[0]))));
