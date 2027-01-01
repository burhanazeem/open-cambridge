// Shared scene preparation for a parcel walk and the intersection study.
import { sharedSite, businessFor } from "./commercial.mjs";
import { housingShare } from "./residential.mjs";
import { unpackLines } from "./compact-lines.mjs";

export async function dataFile(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw Error("Missing " + url);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes[0] !== 31) return unpackLines(JSON.parse(new TextDecoder().decode(bytes)));
  return unpackLines(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json());
}
function bounds(polys) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const poly of polys) {
    const r = poly[0];
    for (let i = 0; i < r.length; i += 2) {
      b[0] = Math.min(b[0], r[i] / 10);
      b[1] = Math.min(b[1], r[i + 1] / 10);
      b[2] = Math.max(b[2], r[i] / 10);
      b[3] = Math.max(b[3], r[i + 1] / 10);
    }
  }
  return b;
}
export async function readCity() {
  const [streets, { P, B, water }, porches, perimeters] = await Promise.all(
    [
      "walk/compact/streets.json.gz",
      "walk/compact/sites.json.gz?v=@@SITES_MAP@@",
      "walk/compact/porches.json.gz",
      "walk/compact/ancillaries.json.gz",
    ].map(url => dataFile(url)),
  );
  for (const p of P) p.box = bounds(p[8]);
  for (const b of B) {
    b.box = bounds(b[3]);
    const p = P[b[5][0]?.[0]];
    const score = (b[2] === "BLDG" ? 1e7 : 0) + (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]);
    if (p && (!p.main || score > p.score)) {
      p.main = b;
      p.score = score;
    }
  }
  for (const b of B) {
    const p = P[b[5][0]?.[0]];
    b.residential = p?.[7] === "Residential" && p.main === b && b[5][0][1] >= 85;
    b.address = p?.[0];
    b.use = p?.[7];
    b.sharedSite = sharedSite(b, p);
    b.business = businessFor(b, p);
    // Keep the strict entrance match above. Wing and mixed-use facades
    // can receive exterior finishes without assigning a dwelling or door.
    b.housingShare = housingShare(b, P);
    b.housing = b.housingShare > 50 && !b.sharedSite && !b[9];
    b.entryFeatures = porches[b[4]];
  }
  for (const r of streets.paths) r.box = bounds([[r[1]]]);
  streets.perimeters = perimeters;
  return { P, B, water, streets };
}
