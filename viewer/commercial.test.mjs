import test from "node:test";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { sharedSite, businessFor, kendallTiers, projectSources } from "./commercial.mjs";
import { dimensions, fallback } from "./building-geometry.mjs";
import { shellInputs } from "./houses.js";
import records from "./commercial.json" with {type:"json"};

const {B,P} = JSON.parse(gunzipSync(readFileSync(new URL("../walk/sites.dat",import.meta.url))));
const city = new Map(B.map(b=>[b[4], b]));
function sample(row) {
    const b=city.get(row).slice();
    const r=b[3][0][0], x=r.filter((_,i)=>!(i%2)), y=r.filter((_,i)=>i%2);
    b.box=[Math.min(...x)/10,Math.min(...y)/10,Math.max(...x)/10,Math.max(...y)/10];
    return [b, P[b[5][0]?.[0]]];
}
test("workplaces are keyed to the snapshot row and ID and yield to shared sites and landmarks", ()=>{
  assert.equal(new Set(records.map(r=>r[0])).size, records.length);
  for (const [row,id,kind,code,permit] of records) {
    const [b,p]=sample(row);
    assert.equal(b[0],id);
    assert.equal(b[2],"BLDG");
    b.sharedSite=sharedSite(b,p);
    const work=businessFor(b,p);
    if (b.sharedSite || b[9]) {
      assert.equal(work,undefined);
      continue;
    }
    assert.equal(work.kind,kind);
    assert.equal(work.code,code);
    assert.equal(work.permit,!!permit);
    if (permit) assert.ok(b[5][0][1]>=85);
    for (const change of [{0:"other"},{2:"OUTBLDG"},{sharedSite:true},{9:{}}])
      assert.equal(businessFor({...b,...change},p),undefined);
  }
});

test("illustrative heights require an exact parcel, a missing mesh and a missing peak", ()=>{
  for (const [row,expected,floors] of [[17891,60,4],[17973,250,16],[17977,250,16]]) {
    const [b,p]=sample(row);
    b.business=businessFor(b,p);
    assert.equal(b.business.peak,expected);
    assert.equal(b.business.stories,floors);
    assert.ok(projectSources(row).length);
    assert.equal(businessFor(b,[]).peak,undefined);
    for (const change of [{1:80},{6:[1]}])
      assert.equal(businessFor({...b,...change},p).peak,undefined);

    const raw=fallback(b);
    const illustrated=kendallTiers(b) ?? fallback(b,b.business.peak);
    assert.equal(dimensions(illustrated).h,expected);
    assert.equal(illustrated.index.length,raw.index.length*(row===17977?3:1));
    assert.ok(illustrated.vertices.every(Number.isFinite));
    assert.deepEqual(fallback(b),raw);
    assert.equal(shellInputs([b],1e5,1e5).houses.length,0);
  }
});
