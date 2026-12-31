import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readCity } from "./context.js";
import { dimensions } from "./building-geometry.mjs";
import { cityFallback, needsFittedRoof, fittedPeak } from "./summer-fallback.mjs";
import { houseLook } from "./house-models.mjs";
import { districtStudy } from "./districts.mjs";

// Count the covered plan area with courtyards subtracted. Integer tenths
// give the exact reference area even on nearly collinear site boundaries.
function footprint(b) {
  let area=0;
  for (const poly of b[3]) for (const [k,ring] of poly.entries()) {
    let sum=0;
    for (let i=0; i<ring.length; i+=2) {
      const j=(i+2)%ring.length;
      sum+=ring[i]*ring[j+1]-ring[j]*ring[i+1];
    }
    area+=(k ? -1 : 1)*Math.abs(sum)/200;
  }
  return area;
}

function checkCoping(b, m, peak = fittedPeak(b)) {
  const {vertices:v,index:f}=m;
  const gpu=Float32Array.from(v);
  let covered=0, lower=0;
  for (let i=0;i<f.length;i+=3) {
    const [a,c,d]=f.slice(i,i+3).map(j=>j*3);
    if (Math.min(v[a+2],v[c+2],v[d+2])===0) continue; // original vertical walls
    const projected=p=>((p[c]-p[a])*(p[d+1]-p[a+1])-(p[d]-p[a])*(p[c+1]-p[a+1]))/2;
    const area=projected(v);
    assert.ok(projected(gpu)>0,"float32 coping at "+b[4]);
    assert.ok(area>0,"reversed or folded coping at "+b[4]);
    covered+=area;
    lower=Math.max(lower,peak-Math.min(v[a+2],v[c+2],v[d+2]));
  }
  assert.ok(lower>0 && lower<.4,"coping height at "+b[4]);
  assert.ok(Math.abs(covered-footprint(b))<1e-5,"roof area minus courtyards at "+b[4]);
  // A single inner vertex per contour corner. No new draw or extra solid.
  const corners=b[3].flat().reduce((count,ring)=>count+ring.length/2,0);
  assert.equal(v.length,6*corners*3);
}

test("all summer estimates keep survey rows, footprints, peaks and authored buildings separate", async t => {
  t.mock.method(globalThis, "fetch", async url => new Response(readFileSync(new URL("../"+url.split("?")[0],import.meta.url))));
  const { B }=await readCity();
  const counts={};
  for (const b of B) {
    const study=districtStudy(b);
    const m=cityFallback(b,study);
    if (b[6] || houseLook(b)) {
      assert.equal(m, null, "preserve the supplied building at "+b[4]);
      assert.equal(fittedPeak(b), undefined);
    }
    if (!m) continue;
    assert.equal(b[2],"BLDG");
    assert.ok(!b[6]);
    assert.ok(m.vertices.every(Number.isFinite));
    assert.ok(m.index.every(i=>i>=0 && i*3<m.vertices.length));
    const form = m.form ?? "study";
    counts[form]=(counts[form]||0)+1;
    if (form==="inset") checkCoping(b,m);
    if (!needsFittedRoof(b)) continue;
    assert.ok(!study, "Estimated roof conflicts with an authored exterior at row " + b[4] +
      ". Regenerate with node viewer/summer-fit-roofs.mjs --write and check the affected forms.");
    assert.ok(Math.abs(dimensions(m).h-(b[1]||fittedPeak(b)))<.02, "peak "+b[4]);
    const [w,s,e,n]=b.box;
    for (let i=0;i<m.vertices.length;i+=3) {
      const x=m.vertices[i],y=m.vertices[i+1];
      assert.ok(x>=w-.001 && x<=e+.001 && y>=s-.001 && y<=n+.001,"outline "+b[4]);
    }
    const changed=b.slice();
    changed[6]=["new survey"];
    assert.equal(cityFallback(changed),null);
  }
  // The Cogswell, Montgomery, Pemberton and Bellis Court homes replace estimated gables.
  // The split house on Mt Pleasant (18185) also has a City solid.
  for (const row of [3258,5000,5054,5123,5140,5913,6390,6912,18042,18049,18066,18067,18068,18071,18078,18079,18095,18096,18097,18098,18107,18112,18185,18226]) {
    const b = B.find(candidate => candidate[4] === row);
    assert.ok(houseLook(b), "loaded model for " + row);
    assert.equal(cityFallback(b, districtStudy(b)), null);
  }
  // These outlines have authored exteriors and no City mesh. The
  // estimated gables and insets must stay out of the summer roof pass.
  for (const row of [15609, 6415, 5866, 1037, 18011, 4703, 5903, 18000, 18001, 18018, 18019, 18123, 8273, 8498, 18125, 18126, 16929, 9168, 9690, 17012]) {
    const b = B.find(candidate => candidate[4] === row);
    const study = districtStudy(b);
    assert.ok(study, "authored exterior at " + row);
    assert.equal(needsFittedRoof(b), false, "preserve the study at " + row);
    assert.equal(fittedPeak(b), study.height ?? b[1]);
    assert.ok(cityFallback(b, study));
  }
  // Keep the original roof when the right-of-way structures or
  // River Street hood lose their drawings. The hood also falls back
  // when the adjoining wall is unavailable.
  for (const [row,peak] of [[1037,8.6],[18011,9.2],[4703,10.3],[8273,94.2]]) {
    const b=B.find(b=>b[4]===row);
    assert.equal(needsFittedRoof(b,true),true);
    assert.equal(fittedPeak(b,true),peak);
    const bare=cityFallback(b);
    assert.equal(bare.form,"inset");
    checkCoping(b,bare,peak);
    assert.ok(Math.abs(dimensions(bare).h-peak)<.001);
    assert.equal(dimensions(cityFallback(b,districtStudy(b))).h,fittedPeak(b));
    const changed=b.slice();
    changed[6]=["new survey"];
    assert.equal(cityFallback(changed),null);
    assert.equal(fittedPeak(changed,true),undefined);
    assert.equal(needsFittedRoof(changed,true),false);
  }
  // Building 5 has a separate parapet above the 42.115 ft deck.
  // With the drawing off, restore the original 86.6 ft coping.
  const five = B.find(b => b[4] === 18014);
  assert.equal(needsFittedRoof(five,true),true);
  assert.equal(fittedPeak(five,true),86.6);
  assert.equal(cityFallback(five).form,"inset");
  checkCoping(five,cityFallback(five),86.6);
  assert.equal(fittedPeak(five),46);
  assert.equal(dimensions(cityFallback(five,districtStudy(five))).h,42.115);
  // At 14 Antrim the original estimate was a gable. Preserve it when
  // the courtyard drawing is off, including its old 30.7 ft peak.
  const rear = B.find(b => b[4] === 5903);
  assert.equal(needsFittedRoof(rear,true),true);
  assert.equal(fittedPeak(rear,true),30.7);
  assert.equal(cityFallback(rear).form,"gable");
  assert.ok(Math.abs(dimensions(cityFallback(rear)).h-30.7)<.001);
  assert.equal(dimensions(cityFallback(rear,districtStudy(rear))).h,fittedPeak(rear));
  // The street and rear Griswold houses shared one estimated height.
  // The original two Holworthy gables have different heights.
  for (const [row, height] of [[18001, 25.9], [18000, 25.9], [18125, 28.25], [18126, 23]]) {
    const b = B.find(b => b[4] === row);
    assert.equal(needsFittedRoof(b, true), true);
    assert.equal(fittedPeak(b, true), height);
    assert.equal(cityFallback(b).form, "gable");
    assert.ok(Math.abs(dimensions(cityFallback(b)).h - height) < .001);
  }
  // Keep the inset roof on the City footprint beside 289 Elm.
  const elmNeighbor = B.find(b => b[4] === 18128);
  assert.equal(cityFallback(elmNeighbor, districtStudy(elmNeighbor))?.form, "inset");
  assert.deepEqual(counts,{gable:557, inset:515, study:86, mansard:4, shed:1, gambrel:2});
});
