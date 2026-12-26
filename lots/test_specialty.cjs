'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {evaluate} = require('./specialty.js');
const quick = facts => evaluate('C-1', '4.35.o', facts).join(' ');
const store = (facts, zone = 'BA-1') => evaluate(zone, '4.35.s', facts).join(' ');

test('Special checks attach only to the six activity rows', () => {
  for (const section of ['4.35.o', '4.36.b', '4.35.s', '4.37.n', '4.37.o', '4.32.l']) {
    assert.ok(evaluate('SD-8A', section).length);
  }
  for (const section of ['4.35.f-1', '4.35.f-4', '4.36.c', '4.34.f', '4.33.c', '4.35.other', null]) {
    assert.equal(evaluate('BA', section), null);
  }
  assert.match(evaluate('BA', '4.36.b').join(' '), /11.31 includes drive-in/);
});

test('§11.32 relocation needs a confirmed common district, at most 500 ft and no floor-area growth', () => {
  const move = {relocating:true, sameDistrict:true, distance:500, oldArea:850, newArea:850};
  assert.match(quick(move), /fits the same-district/);
  assert.match(quick({...move, distance:500.1}), /exceeds 500/);
  assert.match(quick({...move, newArea:850.1}), /larger/);
  assert.match(quick({...move, sameDistrict:false}), /across the district/);
  assert.doesNotMatch(quick({...move, sameDistrict:null}), /fits/);
  assert.doesNotMatch(quick({...move, oldArea:null}), /fits/);
  assert.doesNotMatch(quick({...move, relocating:false}), /fits/);
  assert.throws(() => quick({...move, newArea:0}), RangeError);
});

test('§11.803.1 separates the BA-1 condition from the retail proximity exception', () => {
  assert.match(store({equity:false, other:1900}), /BA-1 requires/);
  assert.doesNotMatch(store({equity:false, other:1900}, 'BA-2'), /BA-1 requires/);
  assert.match(store({other:1800}), /Exactly 1,800/);
  assert.match(store({other:1799}), /closer than 1,800/);
  const exempt = store({equity:true, other:120, school:285, youth:400});
  assert.doesNotMatch(exempt, /closer than 1,800/);
  assert.match(exempt, /School is closer/);
  assert.match(exempt, /special permit/);
});

test('§11.803.4 treats both buffers separately and flags equality for verification', () => {
  assert.match(store({school:300, youth:301}), /exactly 300/);
  assert.match(store({school:301, youth:0}), /Public youth facility is closer/);
  assert.equal(store({school:299, youth:299}).match(/reduced distance/g).length, 1);
  assert.match(store({school:null, youth:301}), /School distance needs confirmation/);
  assert.throws(() => store({school:-1}), RangeError);
  assert.throws(() => store({youth:NaN}), RangeError);
});

test('§11.803.2–3 area limits apply to production and delivery, with distinct permit rules', () => {
  const production = evaluate('IB-2', '4.37.n', {area:10000, school:200, youth:350}).join(' ');
  assert.match(production, /within the 10,000/);
  assert.match(production, /closer than 300/);
  assert.match(production, /requires a Planning Board/);
  const delivery = evaluate('IB-2', '4.37.o', {area:10000.1, school:200, changed:true}).join(' ');
  assert.match(delivery, /exceeds 10,000/);
  assert.match(delivery, /new permits/);
  assert.doesNotMatch(delivery, /300 ft/);
  assert.doesNotMatch(evaluate('BA', '4.32.l', {area:20000, school:0}).join(' '), /10,000|300 ft/);
});
