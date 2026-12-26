import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sites, findSite, study, describeLegs } from "./traffic-sites.mjs";
import { geometry } from "./traffic-paths.mjs";

const read = meta => JSON.parse(readFileSync(new URL("../" + meta.file, import.meta.url)));

test("legacy and unknown links select Central, and only known files can be opened", () => {
  for (const id of [null, "", "central", "__proto__", "../walk", "https://example.com/"])
    assert.equal(findSite(id).file, "walk/central-counts.json");
  assert.equal(new Set(sites.map(s => s.slug)).size, 19);
  assert.equal(new Set(sites.map(s => s.title)).size, 19);
  for (const s of sites) {
    assert.equal(findSite(s.slug), s);
    if (s.slug !== "central") assert.equal(s.file, "walk/traffic/" + s.slug + ".json");
  }
});

test("each site, interval, class and direction reconciles to the picker and chart", () => {
  const gaps = {};
  let total = 0, bikes = 0, other = 0;
  for (const meta of sites) {
    const site = {...meta, ...geometry(meta.slug), ...study(meta, read(meta))};
    if (site.missing.length) gaps[site.slug] = site.missing;
    const axes = describeLegs(site);
    for (const entry of site.entries) {
      assert.ok(entry.origin && entry.destination && entry.path);
      assert.equal(site.routes.get(entry.key), entry);
      assert.ok(axes.some(a => a.label === entry.origin && a.keys.has(entry.key)));
      assert.ok(axes.some(a => a.label === entry.destination && a.keys.has(entry.key)));
    }
    for (const [i,row] of site.totals.entries()) {
      for (const key of ["all","bike","car","truck","bus","other"]) {
        const sum = site.entries.reduce((n,r) => n + (r.rows[i][key] || 0), 0);
        assert.equal(sum, row[key] || 0, site.slug + " " + i + " " + key);
      }
      total += row.all;
      bikes += row.bike;
      other += row.other || 0;
    }
  }
  assert.deepEqual(gaps, {"first-thorndike": ["08:45"], "garden-huron": ["08:45","09:30"]});
  assert.deepEqual([total,bikes,other], [326931,5541,8]);
});

test("a mismatched file or stale coverage cannot be displayed as a different intersection", () => {
  const site = findSite("garden-huron"), data = read(site);
  assert.throws(() => study(findSite("central"),data), /Unexpected/);
  assert.throws(() => study({...site,bins: 96},data), /Inconsistent/);
  data.bins[0].movements[0][3]++;
  assert.throws(() => study(site,data), /Inconsistent/);
});
