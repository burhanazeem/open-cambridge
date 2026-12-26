'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {calculate, roofCheck, example} = require('./cool.js');
const score = (measures, options) => calculate({lotArea: 5000, openPercent: 10, measures, ...options});

test('City of Cambridge March 2024 example, including the single paving credit', () => {
  // City sheet displays 4,556 ft², 2,086 ft² and 2.18, rounding only for display.
  const actual = score({
    A2: [0, 2], A3: [2, 0], A4: [1, 0], A6: [1, 3],
    B1: [1182, 227], B2: [0, 525], B3: [737, 124],
    C1: [150, 0], C3: [0, 56], D2: [407, 0], D3: [0, 34],
  }, {lotArea: 5214, openPercent: 40});
  assert.equal(actual.target.toFixed(1), '2085.6');
  assert.equal(actual.area.toFixed(1), '4556.2');
  assert.equal(actual.score.toFixed(2), '2.18');
  assert.equal(actual.meets, true);
  assert.deepEqual(calculate(example), actual);
});

test('Each §22.94.2 credit in both street bands', () => {
  const outside = {A1:120, A2:150, A3:560, A4:700, A5:840, A6:90, A7:490,
    B1:0.3, B2:0.4, B3:0.5, C1:0.1, C2:0.3, C3:0.3, C4:0.5, C5:0.6, D2:0.1, D3:0.2};
  for (const [id, weight] of Object.entries(outside)) {
    assert.equal(score({[id]:[1, 0]}).area, weight);
    assert.equal(score({[id]:[0, 1]}).area, id === 'D2' ? 0 : 2 * weight);
  }
});

test('20% floor, separate unknown and zero, exact comparisons, preservation option', () => {
  assert.equal(score({}).target, 1000);
  assert.equal(score({}).meets, null);
  assert.equal(score({B3:[0]}).score, 0);
  assert.equal(score({B3:[0, 1000]}).meets, true);
  assert.equal(score({B3:[0, 999.999]}).meets, false);
  assert.equal(score({B3:[0, 500]}, {existingScore:0.5}).meets, true);
  assert.equal(score({B3:[0, 499]}, {existingScore:0.5}).gap, 1);
  assert.equal(score({B3:[0, 1000]}, {existingScore:2}).meets, true);
  assert.equal(score({B3:[0, 0]}, {existingScore:0}).meets, true);
});

test('Reject missing or invalid site inputs and fractional trees', () => {
  for (const opts of [{lotArea:0}, {lotArea:null}, {openPercent:null}, {openPercent:101}, {existingScore:-1}]) {
    assert.throws(() => score({}, opts), RangeError);
  }
  for (const rows of [{A3:[1.5, 0]}, {C3:[-1]}, {B1:[NaN]}, {D2:[Infinity]}]) {
    assert.throws(() => score(rows), RangeError);
  }
});

test('§22.93.1 roof replacement, pitch, solar and initial SRI boundaries', () => {
  const replacement = {mode:'replacement', replaced:50, rise:1, sri:81};
  assert.match(roofCheck(replacement), /No §/);
  assert.match(roofCheck({...replacement, replaced:50.01}), /Below/);
  assert.match(roofCheck({...replacement, replaced:51, rise:2}), /No minimum/);
  assert.match(roofCheck({mode:'new', rise:1.99, sri:82}), /Meets/);
  assert.match(roofCheck({mode:'new', rise:1.99}), /Enter/);
  assert.match(roofCheck({mode:'solar'}), /No §/);
  assert.match(roofCheck({mode:'replacement', replaced:-1}), /Enter/);
});
