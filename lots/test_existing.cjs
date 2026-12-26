/* node --test lots/test_existing.cjs */
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {assess, addMonths} = require('./existing.js');
const original = {lawful: true, neverFixed: true};
const findings = result => result.findings.map(x => x.label + ' ' + x.detail + ' ' + x.citation).join('\n');
const row = (result, label) => result.findings.find(x => x.label === label);
const run = (facts, zone = 'C-1') => assess({...original, ...facts}, {zone});
const build = (facts, zone) => run({scenario: 'work', project: 'addition',
  activity: 'same', home: false, only: 'check', ...facts}, zone);
const limits = {stateCause: false, stable: true, exempt: false, areaBase: 1000, areaAfter: 1100,
  volumeBase: 10000, volumeAfter: 11000, dimension: true};

test('Local calendar arithmetic across leap days and short months', () => {
  assert.equal(addMonths('2024-02-29', 24), '2026-02-28');
  assert.equal(addMonths('2023-08-31', 6), '2024-02-29');
  assert.equal(addMonths('2025-10-31', 6), '2026-04-30');
  assert.equal(addMonths('2025-02-29', 6), null);
  assert.equal(addMonths(null, 36), null);
  assert.equal(addMonths('2026-12-31', 0), '2026-12-31');
});

test('No answer is guessed from a date, a GIS label or earlier branches', () => {
  const p = {zone: 'C-1', year: 1870, units: 1, use: 'Residential'};
  const start = assess({}, p);
  assert.equal(start.question.key, 'scenario');
  assert.equal(assess({scenario: 'keep'}, p).question.key, 'lawful');
  assert.throws(() => assess({scenario: null}, p), RangeError);
  assert.throws(() => assess({scenario: 'work', lawful: 'true'}, p), RangeError);
  assert.equal(run({scenario: 'keep', lawful: null, useHistory: false}).title, 'Verify the original rights first');
  assert.equal(run({scenario: 'keep', neverFixed: false, useHistory: false}).findings[0].kind, 'limit');
  const known = run({scenario: 'keep', useHistory: false, event: 'unrelated'});
  assert.equal(known.question, null);
  assert.equal(known.history.length, 4);
  assert.match(known.title, /continued use/);
});

test('Nonuse distinguishes local 30-day, two-year and new state four-year markers', () => {
  const activity = {scenario: 'keep', useHistory: true, abandon: false, pause: true, stopped: '2024-02-01'};
  assert.match(run({...activity, returned: '2024-03-01'}).title, /continued use/);
  assert.match(run({...activity, returned: '2024-03-02'}).title, /continuity/);
  assert.match(findings(run({...activity, returned: '2026-02-01'})), /only the local mark/);
  assert.match(findings(run({...activity, returned: '2028-02-01'})), /both marks/);
  assert.match(run({...activity, abandon: true, pause: false}).title, /continuity/);
  assert.throws(() => run({...activity, returned: '2024-01-31'}), RangeError);
});

test('Catastrophe and taking clocks use the later of April 24, 2017 and the event', () => {
  const fire = {scenario: 'casualty', event: '2016-11-12', start: '2019-04-24', finish: '2020-04-24',
    intentional: false, formerUse: true, size: true, noWorse: true};
  assert.match(run(fire).title, /exception/);
  assert.match(findings(run(fire)), /Apr 24, 2019/);
  assert.match(run({...fire, start: '2019-04-25'}).title, /limits/);
  assert.match(run({...fire, finish: '2020-04-25'}).title, /limits/);
  assert.match(run({...fire, intentional: true}).title, /limits/);
  assert.ok(!run({...fire, lawful: null}).findings.some(x => x.kind === 'possible'));
  for (const field of ['formerUse', 'size', 'noWorse']) {
    assert.match(run({...fire, [field]: false}).title, /limits/);
  }
  assert.throws(() => run({...fire, finish: '2018-01-01'}), RangeError);
  const taking = {...fire, scenario: 'taking', location: true, event: '2024-02-29',
    start: '2026-02-28', finish: '2027-02-28'};
  assert.match(run(taking).title, /exception/);
  assert.match(run({...taking, location: false}).title, /limits/);
  assert.equal(row(run({...taking, finish: null}), 'Start and completion').kind, 'check');
});

test('Building permit and site approval comparisons keep state and local clocks separate', () => {
  const permit = {scenario: 'permit', approval: 'building', application: '2026-06-01',
    notice: '2026-08-31', issued: '2026-08-31', last: '2027-01-01', tolling: true,
    start: '2027-03-01', continued: true};
  const r = run(permit);
  assert.equal(row(r, 'Cambridge’s six-month mark').kind, 'limit');
  assert.match(findings(r), /Feb 28, 2027/);
  assert.match(findings(r), /Jan 1, 2029/);
  assert.match(findings(r), /No pause has been added/);
  assert.match(findings(r), /Earlier dates/);
  assert.equal(row(run({...permit, start: '2027-02-28'}), 'Cambridge’s six-month mark').kind, 'possible');
  assert.match(findings(run({...permit, approval: 'special'})), /Aug 31, 2029/);
  assert.doesNotMatch(findings(run({...permit, approval: 'site'})), /six-month/);
  assert.throws(() => run({...permit, last: '2026-08-30'}), RangeError);
});

test('Recorded area and frontage require distinct evidence for each ownership path', () => {
  const lot = {scenario: 'lot', common: false, then: true, increased: true, lotArea: 5000, lotFront: 50};
  assert.equal(run(lot).findings[0].kind, 'possible');
  assert.equal(run({...lot, lotArea: 4999}).findings[0].kind, 'limit');
  assert.equal(run({...lot, lotFront: null}).findings[0].kind, 'check');
  const common = {...lot, common: true, oldPlan: true, amendment: '1973-04-27', lotArea: 7500, lotFront: 75};
  assert.equal(run(common).findings[0].kind, 'possible');
  assert.match(findings(run(common)), /Jan 1, 1981/);
  assert.equal(run(common).findings[1].kind, 'limit');
  assert.equal(run({...common, lotArea: 10000}).findings[1].kind, 'possible');
});

test('Local building permit alternatives distinguish §8.22.1(a–e) and a stale cross-reference', () => {
  for (const [project, extras, paragraph] of [
    ['other', {only:'lot', limitedWork:true}, 'a'],
    ['other', {only:'parking', limitedWork:true}, 'b'],
    ['inside', {interior:true}, 'c'],
    ['openings', {facade:true}, 'd'],
    ['remove', {demolition:true}, 'e']
  ]) {
    const r = build({project, ...extras});
    assert.match(r.title, /building permit route/);
    assert.ok(row(r, 'Building permit route').citation.includes('(' + paragraph + ')'));
  }
  assert.match(findings(build({only:'multiple', project:'inside', interior:true})), /deleted/);
  assert.match(build({activity:'different'}).title, /use change/);
});

test('Both cumulative area and volume face separate 10% and 25% comparisons', () => {
  assert.match(build(limits).title, /building permit/);
  assert.match(build({...limits, volumeAfter: 11001}).title, /special permit/);
  assert.match(build({...limits, volumeAfter: 12500}).title, /special permit/);
  assert.match(build({...limits, areaAfter: 1251}).title, /other relief/);
  assert.match(build({...limits, areaAfter: 1600, exempt: true}).title, /building permit/);
  assert.equal(build({...limits, areaAfter: null}).findings[1].kind, 'check');
  assert.match(build({...limits, areaAfter: 1500, exempt: null}).title, /missing/);
  assert.equal(build({...limits, areaAfter: 1250}, 'SD-2').title, 'Check the district and approvals');
  assert.throws(() => build({...limits, areaBase: 0}), RangeError);
  assert.throws(() => build({...limits, areaAfter: NaN}), RangeError);
});

test('An original porch and a second story use different permit conditions', () => {
  const porch = {project:'repair', original:true, partArea:25, partVolume:25};
  assert.match(build(porch).title, /building permit/);
  assert.equal(row(build({...porch, partVolume:25.1}), 'Portion being replaced').kind, 'limit');
  assert.equal(row(build({...porch, original:false}), 'Portion being replaced').kind, 'limit');
  const story = {project:'second', home:true, walls:true, yards:true};
  assert.match(findings(build(story)), /8.22.1\(h\)/);
  assert.equal(build({...story, walls:false}).question.key, 'dimension');
  assert.equal(build({...story, home:false}).question.key, 'dimension');
});

test('A dormer requires every test, including 3 feet 6 inches and 30 percent clear windows', () => {
  const d = {project:'dormer', home:true, dormerShape:true, face:true, ridge:true, gable:3.5,
    glass:30, windowFree:true, eave:true, dormerLimits:true};
  assert.match(build(d).title, /building permit/);
  for (const field of ['dormerShape', 'face', 'ridge', 'windowFree', 'eave', 'dormerLimits']) {
    assert.equal(build({...d, [field]:false}).question.key, 'dimension');
  }
  assert.equal(build({...d, glass:29.99}).question.key, 'dimension');
  assert.equal(build({...d, gable:3.49}).question.key, 'dimension');
  assert.throws(() => build({...d, glass:101}), RangeError);
});

test('State and detached-home routes precede local fallback relief', () => {
  const work = {project:'other', home:true, stateCause:true, stateHeight:true, noIncrease:false};
  assert.match(build(work).title, /state protection/);
  assert.match(build({...work, stateHeight:false, noIncrease:true}).title, /state protection/);
  assert.match(build({...work, stateHeight:false, detached:true, noNew:true}, 'SD-2').title, /detached-home/);
  assert.match(build({...work, stateHeight:false, detached:true, noNew:false, stable:false}).title, /other relief/);
});

test('Business occupancy, enlargement, altered operations and district restrictions', () => {
  const change = {scenario:'change', newUse:'replace', parkingOK:true, designed:true, byRight:true, indoors:true};
  for (const zone of ['BA-1', 'BB', 'O-2A', 'IB-1']) {
    assert.match(run(change, zone).title, /occupancy permit/);
    assert.match(run({...change, parkingOK:false}, zone).title, /alternatives/);
    assert.match(run({...change, newUse:'alter'}, zone).title, /other relief/);
    assert.match(run({...change, ...limits, newUse:'enlarge', useAddition:false, dimsOK:true}, zone).title, /special permit/);
  }
  assert.match(run(change).title, /other relief/);
  assert.match(run(change, 'CAM-6').title, /district rules/);
  assert.match(assess({...original, ...change}, {zone:'BB', zones:['BB','C-1']}).title, /district rules/);
  assert.match(run({...change, newUse:'conform'}).title, /new occupancy/);
});

test('Every branch has a terminating unknown-evidence path with a complete citation', () => {
  for (const [scenario] of assess().question.choices) {
    const data = {scenario};
    for (let round = 0; round < 30; round++) {
      const r = assess(data, {zone:'C-1'});
      if (!r.question) {
        assert.ok(r.title && r.findings.length);
        for (const f of r.findings) assert.ok(f.detail && f.citation && f.source);
        break;
      }
      assert.ok(round < 29 && !Object.hasOwn(data, r.question.key));
      data[r.question.key] = r.question.required ? r.question.choices[0][0] : null;
    }
  }
});
