const assert = require('node:assert/strict');
const test = require('node:test');
const {readFileSync} = require('node:fs');
const {gunzipSync} = require('node:zlib');
const {join} = require('node:path');
const {estimate, evaluate, total} = require('./model.js');
const city = JSON.parse(gunzipSync(Buffer.from(readFileSync(join(__dirname,'city.js'),'utf8').split('"')[1], 'base64')));
const byId = new Map(city.lots.map(p=>[p.loc,p]));
const base = {size:900,efficiency:80};
const more = {...base,conditional:true};
const plan = (gross,flags=0,active=0) => ({floors:[gross],flags,active});

test('deduct active area only once and retain affordable area inside the dwelling total',()=>{
  const v=estimate(plan(12000,3,2000),800,80);
  assert.equal(v.homes,10);
  assert.equal(v.net,8000);
  assert.equal(v.affordable,1600);
  assert.equal(v.residential,10000);
  assert.throws(()=>estimate(plan(12000),0,80));
  assert.throws(()=>estimate(plan(12000),900,150));
});
test('unit and gross thresholds operate independently of the height condition',()=>{
  assert.equal(estimate(plan(9999),1000,80).inclusionary,false);
  assert.equal(estimate(plan(10000),1000,80).inclusionary,true);
  assert.equal(estimate(plan(7500),600,80).inclusionary,true);
  assert.equal(estimate(plan(7500,2),900,80).inclusionary,true);
  assert.equal(estimate(plan(12000,1,2500),900,80).inclusionary,false);
});
test('prefer a lower tier when the active-use deduction outweighs extra floors',()=>{
  const lot={units:10,plans:[plan(9000),plan(11000,1,3000)]};
  const result=evaluate(lot,more);
  assert.equal(result.index,0);
  assert.equal(result.delta,-2);
  assert.equal(evaluate(lot,more,1).homes,7);
});
test('both opt-ins are needed on a shared, large site and the thresholds hold across height settings',()=>{
  const lot={crossing:'shared',units:0,plans:[plan(50000),plan(75000,2)]};
  for(const mode of [base,more]) {
    assert.equal(evaluate(lot,{...mode,crossing:true}).included,false);
    assert.equal(evaluate(lot,{...mode,large:true}).included,false);
    assert.equal(evaluate(lot,{...mode,large:true,crossing:true}).included,true);
  }
});
test('missing counts stay unknown and review parcels have no modeled homes',()=>{
  const sites=[{units:null,plans:[plan(3000)]},{units:35,plans:[]}];
  for(const p of sites) p.value=evaluate(p,base);
  assert.equal(sites[0].value.delta,null);
  assert.equal(sites[1].value.homes,undefined);
  assert.equal(total(sites).paired,0);
  assert.equal(total(sites).homes,2);
});
test('112 Berkshire and 2336 Mass Ave use the published Walk tiers',()=>{
  const berk=byId.get('F_766939_2960510'), mass=byId.get('F_756426_2969462');
  assert.deepEqual(evaluate(berk,base).options.map(o=>o.homes),[16,24]);
  assert.equal(evaluate(berk,base).delta,13);
  assert.deepEqual(evaluate(mass,more).options.map(o=>o.homes),[33,38,45]);
  assert.equal(evaluate(mass,more,1).plan.flags,2);
  assert.equal(evaluate(mass,more).plan.flags,3);
  assert.ok(evaluate(mass,more).plan.active>1600);
  assert.equal(evaluate(byId.get('F_767688_2960762'),more).status,'hold');
});
test('every lot has a result at both ends of the sliders, with signed change and stable membership',()=>{
  for (const p of city.lots) {
    const a=evaluate(p,{...base,size:1500,efficiency:65});
    const b=evaluate(p,{...more,size:500,efficiency:90});
    assert.equal(a.included,b.included);
    if (p.plans.length) {
      assert.ok(Number.isInteger(a.homes) && a.homes>=0 && a.homes<=b.homes);
      assert.equal(p.holds.length,0);
    } else assert.ok(p.holds.length && p.holds.every(k=>city.reasons[k]));
  }
});
test('citywide arithmetic reconciles both cohorts and negative changes',()=>{
  for (const [settings,n,listed,modeled] of [[base,5533,13653,56491],[more,5533,13653,75314],
      [{...more,crossing:true,large:true},8973,28516,140897]]) {
    const t=total(city.lots.map(p=>({units:p.units,value:evaluate(p,settings)})));
    assert.deepEqual([t.count,t.listed,t.homes],[n,listed,modeled]);
    assert.equal(t.additions-t.losses,t.delta);
    assert.equal(t.homes-t.listed,t.delta);
    assert.equal(t.count+t.skipped+t.held,12920);
  }
});

test('the direct-link page stays out of site navigation and requests no indexing',()=>{
  const source = file => readFileSync(join(__dirname, '..', file), 'utf8');
  const page = source('capacity/index.html');
  assert.match(page, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(page, /<meta name="referrer" content="no-referrer">/);
  for (const file of ['index.html','README.md','layers/catalog.json','lots/index.html',
                      'lots/app.js','viewer/walk.html','viewer/walk.js','walk.html']) {
    assert.doesNotMatch(source(file), /\bcapacity\/(?:index\.html)?|\bzoned capacity\b/i, file);
  }
});
